// src/Volunteer.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db, auth } from "./firebase";
import { useUser } from "./UserContext";

export default function Volunteer() {
  const navigate = useNavigate();
  const { user: ctxUser } = useUser() || {};
  const user = ctxUser || auth?.currentUser || null;

  const [activities, setActivities] = useState([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showUpcomingOnly, setShowUpcomingOnly] = useState(true);
  const [capacityByActivityId, setCapacityByActivityId] = useState({});
  const [signedUpActivityIds, setSignedUpActivityIds] = useState(new Set());
  const [signingUpId, setSigningUpId] = useState(null);

  const [volunteerProfile, setVolunteerProfile] = useState(null);

  const didInitRef = useRef(false);
  const nowMs = Date.now();

  /* ---------- LOAD VOLUNTEER PROFILE ---------- */
  useEffect(() => {
    if (!user?.uid) return;

    const loadProfile = async () => {
      try {
        const ref = doc(db, "volunteers", user.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setVolunteerProfile(snap.data());
        }
      } catch (e) {
        console.error("Failed to load volunteer profile", e);
      }
    };

    loadProfile();
  }, [user?.uid]);

  /* ---------- MOBILE DETECTION ---------- */
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const parseFirestoreDate = (val) => {
    if (val && typeof val.toDate === "function") return val.toDate();
    if (typeof val === "string") {
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    }
    if (val instanceof Date) return val;
    return null;
  };

  const formatRange = (start, end) => {
    if (!start || !end) return "";
    const optsDate = {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    };
    const optsTime = { hour: "numeric", minute: "2-digit" };

    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();

    const leftDate = start.toLocaleDateString(undefined, optsDate);
    const leftTime = start.toLocaleTimeString(undefined, optsTime);
    const rightTime = end.toLocaleTimeString(undefined, optsTime);
    const rightDate = end.toLocaleDateString(undefined, optsDate);

    return sameDay
      ? `${leftDate}, ${leftTime} – ${rightTime}`
      : `${leftDate}, ${leftTime} – ${rightDate}, ${rightTime}`;
  };

  /* ---------- LOAD ACTIVITIES ---------- */
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;

    const load = async () => {
      try {
        const q = query(
          collection(db, "volunteerActivities"),
          where("active", "==", true),
          orderBy("startDate", "asc")
        );
        const snap = await getDocs(q);
        setActivities(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error(e);
        setLoadError("Unable to load volunteer opportunities.");
      } finally {
        setLoadingActivities(false);
      }
    };

    load();
  }, []);

  /* ---------- USER SIGNUPS ---------- */
  useEffect(() => {
    if (!user?.uid) return;
    const load = async () => {
      const q = query(
        collection(db, "volunteerSignups"),
        where("userId", "==", user.uid)
      );
      const snap = await getDocs(q);
      setSignedUpActivityIds(
        new Set(snap.docs.map((d) => d.data().activityId))
      );
    };
    load();
  }, [user?.uid]);

  /* ---------- CAPACITY (CONFIRMED ONLY) ---------- */
  useEffect(() => {
    if (!activities.length) return;
    const load = async () => {
      const signupsRef = collection(db, "volunteerSignups");
      const pairs = await Promise.all(
        activities.map(async (a) => {
          const q = query(
            signupsRef,
            where("activityId", "==", a.id),
            where("status", "==", "CONFIRMED")
          );
          const snap = await getDocs(q);
          return [a.id, snap.size];
        })
      );
      const next = {};
      pairs.forEach(([id, count]) => (next[id] = count));
      setCapacityByActivityId(next);
    };
    load();
  }, [activities]);

  const normalizedActivities = useMemo(() => {
    return activities.map((a) => {
      const s = parseFirestoreDate(a.startDate);
      const e = parseFirestoreDate(a.endDate);
      return {
        ...a,
        _start: s,
        _end: e,
        _startMs: s?.getTime() ?? null,
        _endMs: e?.getTime() ?? null,
        eventType: (a.eventType || "").toUpperCase(),
      };
    });
  }, [activities]);

  const filteredActivities = useMemo(() => {
    let list = normalizedActivities;
    if (showUpcomingOnly) {
      list = list.filter(
        (a) => (a._endMs ?? a._startMs ?? nowMs) >= nowMs
      );
    }
    return list.sort((a, b) => (a._startMs ?? 0) - (b._startMs ?? 0));
  }, [normalizedActivities, showUpcomingOnly, nowMs]);

  const recurringEvents = filteredActivities.filter(
    (a) => a.eventType === "RECURRING"
  );
  const specialEvents = filteredActivities.filter(
    (a) => a.eventType === "SPECIAL"
  );

  /* ---------- SIGN UP ---------- */
  const handleSignUp = async (a) => {
    if (!user?.uid) return alert("Please log in.");
    if (signedUpActivityIds.has(a.id)) return;

    setSigningUpId(a.id);

    try {
      const q = query(
        collection(db, "volunteerSignups"),
        where("activityId", "==", a.id),
        where("status", "==", "CONFIRMED")
      );
      const snap = await getDocs(q);

      const status =
        a.maxAllowed && snap.size >= a.maxAllowed
          ? "WAITLIST"
          : "CONFIRMED";

      await addDoc(collection(db, "volunteerSignups"), {
        activityId: a.id,
        userId: user.uid,
        name: volunteerProfile?.name || "",
        phone: volunteerProfile?.phone || "",
        email: user.email || "",
        status,
        source: "USER",
        timestamp: serverTimestamp(),
      });

      setSignedUpActivityIds((prev) => new Set(prev).add(a.id));

      if (status === "CONFIRMED") {
        setCapacityByActivityId((prev) => ({
          ...prev,
          [a.id]: (prev[a.id] ?? 0) + 1,
        }));
      }

      alert(
        status === "CONFIRMED"
          ? "You are confirmed!"
          : "Event is full. You are on the waitlist."
      );
    } finally {
      setSigningUpId(null);
    }
  };

  /* ---------- STYLES ---------- */
  const styles = {
    page: { padding: isMobile ? "14px" : "24px", background: "#fbf6ea" },
    card: {
      background: "#fffaf0",
      borderRadius: "16px",
      padding: isMobile ? "16px" : "22px",
    },
    headerRow: {
      display: "flex",
      flexDirection: isMobile ? "column" : "row",
      justifyContent: "space-between",
      alignItems: isMobile ? "flex-start" : "center",
      gap: "12px",
      marginBottom: "12px",
    },
    h1: { fontSize: isMobile ? "28px" : "40px", color: "#6b1b1b", margin: 0 },
    backBtn: {
      background: "#6b1b1b",
      color: "#fff",
      border: "none",
      padding: "8px 14px",
      borderRadius: "10px",
      fontWeight: 700,
      cursor: "pointer",
    },
    columns: {
      display: "grid",
      gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
      gap: "20px",
      marginTop: "20px",
    },
    row: {
      display: "flex",
      flexDirection: isMobile ? "column" : "row",
      gap: "12px",
      padding: "14px 0",
      borderBottom: "1px solid #e7cfa7",
    },
    title: { fontSize: isMobile ? "18px" : "20px", fontWeight: 800 },
    btn: {
      alignSelf: isMobile ? "stretch" : "center",
      background: "#ff7a1a",
      color: "#fff",
      border: "none",
      padding: "10px",
      borderRadius: "10px",
      fontWeight: 800,
      cursor: "pointer",
    },
  };

  const renderRow = (a) => {
    const count = capacityByActivityId[a.id] ?? 0;
    const full = a.maxAllowed && count >= a.maxAllowed;
    const signed = signedUpActivityIds.has(a.id);

    return (
      <div key={a.id} style={styles.row}>
        <div>
          <div style={styles.title}>{a.title}</div>
          <div>{formatRange(a._start, a._end)}</div>
          <div>Location: {a.location}</div>
          {a.maxAllowed && <div>Capacity: {count}/{a.maxAllowed}</div>}
        </div>
        <button
          style={styles.btn}
          disabled={signed || signingUpId === a.id}
          onClick={() => handleSignUp(a)}
        >
          {signed ? "Signed Up" : full ? "Join Waitlist" : "Sign Up"}
        </button>
      </div>
    );
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.headerRow}>
          <h1 style={styles.h1}>Volunteer Opportunities</h1>
          <button
            style={styles.backBtn}
            onClick={() => navigate("/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </div>

        <label>
          <input
            type="checkbox"
            checked={showUpcomingOnly}
            onChange={(e) => setShowUpcomingOnly(e.target.checked)}
          />{" "}
          Show upcoming events only
        </label>

        {loadingActivities ? (
          <p>Loading…</p>
        ) : (
          <div style={styles.columns}>
            <div>
              <h3>Recurring Events</h3>
              {recurringEvents.map(renderRow)}
            </div>
            <div>
              <h3>Special Events</h3>
              {specialEvents.map(renderRow)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
