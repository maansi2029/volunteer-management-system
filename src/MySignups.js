// src/MySignups.js
import React, { useEffect, useState } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  deleteDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { useUser } from "./UserContext";
import { useNavigate } from "react-router-dom";

const MySignups = () => {
  const { currentUser } = useUser();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSignups = async () => {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      const q = query(
        collection(db, "volunteerSignups"),
        where("userId", "==", currentUser.uid)
      );

      const snap = await getDocs(q);
      const results = [];

      for (const s of snap.docs) {
        const signup = s.data();
        if (!signup.activityId) continue;

        const aSnap = await getDoc(
          doc(db, "volunteerActivities", signup.activityId)
        );

        if (!aSnap.exists()) continue;

        results.push({
          signupId: s.id,
          activity: aSnap.data(),
        });
      }

      setItems(results);
      setLoading(false);
    };

    loadSignups();
  }, [currentUser]);

  const cancelSignup = async (signupId) => {
    const ok = window.confirm("Cancel this signup?");
    if (!ok) return;

    await deleteDoc(doc(db, "volunteerSignups", signupId));
    setItems((prev) => prev.filter((i) => i.signupId !== signupId));
  };

  const formatDateTime = (ts) =>
    ts?.toDate ? ts.toDate().toLocaleString() : "Date unavailable";

  if (loading) return <p style={{ padding: 20 }}>Loading…</p>;

  return (
    <div style={{ padding: 20 }}>
      <button onClick={() => navigate("/dashboard")}>← Back to Dashboard</button>

      <h2>My Volunteer Signups</h2>

      {items.length === 0 && <p>No signups yet.</p>}

      {items.map(({ signupId, activity }) => (
        <div key={signupId} style={{ borderBottom: "1px solid #ccc", padding: 12 }}>
          <h3>{activity.title}</h3>
          <p>{formatDateTime(activity.startDate)}</p>
          <p>{activity.location}</p>

          <button
            onClick={() => cancelSignup(signupId)}
            style={{
              background: "#e76f51",
              color: "white",
              border: "none",
              padding: "6px 10px",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            Cancel Signup
          </button>
        </div>
      ))}
    </div>
  );
};

export default MySignups;
