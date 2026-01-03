import React, { useEffect, useState } from "react";
import { db } from "./firebase";
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  doc,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";

function AdminSignups() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [confirmed, setConfirmed] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);

  // ➕ add-by-phone state
  const [phoneInput, setPhoneInput] = useState("");
  const [addingByPhone, setAddingByPhone] = useState(false);

  const navigate = useNavigate();

  /* ---------- LOAD EVENTS ---------- */
  useEffect(() => {
    const loadEvents = async () => {
      setLoading(true);
      const snap = await getDocs(collection(db, "volunteerActivities"));
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    };
    loadEvents();
  }, []);

  /* ---------- TIME FILTER ---------- */
  const now = new Date();
  const isFutureEvent = (event) =>
    event.startDate && event.startDate.toDate() >= now;

  const sortByDateTime = (a, b) =>
    a.startDate.toDate() - b.startDate.toDate();

  const recurringEvents = events
    .filter(e => e.eventType === "RECURRING")
    .filter(isFutureEvent)
    .sort(sortByDateTime);

  const specialEvents = events
    .filter(e => e.eventType === "SPECIAL")
    .filter(isFutureEvent)
    .sort(sortByDateTime);

  /* ---------- LOAD SIGNUPS ---------- */
  const loadSignups = async (event) => {
    setSelectedEvent(event);

    const snap = await getDocs(
      query(
        collection(db, "volunteerSignups"),
        where("activityId", "==", event.id)
      )
    );

    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    setConfirmed(all.filter(s => s.status === "CONFIRMED"));
    setWaitlist(all.filter(s => s.status === "WAITLIST"));
  };

  /* ---------- ADMIN ACTIONS ---------- */
  const maxAllowed =
    selectedEvent?.maxAllowed || selectedEvent?.maxSignups;

  const approveSignup = async (signup) => {
    if (maxAllowed && confirmed.length >= maxAllowed) {
      alert("Event is already full.");
      return;
    }
    await updateDoc(doc(db, "volunteerSignups", signup.id), {
      status: "CONFIRMED",
    });
    loadSignups(selectedEvent);
  };

  const removeSignup = async (signup) => {
    if (!window.confirm("Remove this volunteer?")) return;
    await deleteDoc(doc(db, "volunteerSignups", signup.id));
    loadSignups(selectedEvent);
  };

  /* ---------- ADD VOLUNTEER BY PHONE ---------- */
  const addVolunteerByPhone = async () => {
    if (!phoneInput.trim()) return;
    setAddingByPhone(true);

    try {
      // 1️⃣ find volunteer profile
      const volSnap = await getDocs(
        query(
          collection(db, "volunteers"),
          where("phone", "==", phoneInput.trim())
        )
      );

      if (volSnap.empty) {
        alert("No volunteer found with that phone number.");
        return;
      }

      const volunteer = volSnap.docs[0].data();

      // 2️⃣ check existing signup
      const existingSnap = await getDocs(
        query(
          collection(db, "volunteerSignups"),
          where("activityId", "==", selectedEvent.id),
          where("phone", "==", phoneInput.trim())
        )
      );

      if (!existingSnap.empty) {
        alert("Volunteer already signed up for this event.");
        return;
      }

      // 3️⃣ determine status
      const status =
        maxAllowed && confirmed.length >= maxAllowed
          ? "WAITLIST"
          : "CONFIRMED";

      // 4️⃣ create signup
      await addDoc(collection(db, "volunteerSignups"), {
        activityId: selectedEvent.id,
        userId: volSnap.docs[0].id,
        name: volunteer.name || "",
        phone: volunteer.phone || "",
        email: volunteer.email || "",
        status,
        source: "ADMIN",
        timestamp: serverTimestamp(),
      });

      setPhoneInput("");
      loadSignups(selectedEvent);
    } finally {
      setAddingByPhone(false);
    }
  };

  /* ---------- UI ---------- */
  return (
    <div className="page-center">
      <button className="btn-ghost" onClick={() => navigate("/dashboard")}>
        ⬅ Back to Dashboard
      </button>

      <div className="card">
        <h2 style={{ color: "#7a0010" }}>Manage Event Signups</h2>

        {!selectedEvent ? (
          <>
            <p>Select an event to manage signups:</p>

            {loading ? (
              <p>Loading events...</p>
            ) : (
              <div style={{ display: "flex", gap: 32, marginTop: 16 }}>
                <div style={{ flex: 1 }}>
                  <h3>Recurring Events</h3>
                  {recurringEvents.map(evt => (
                    <EventRow key={evt.id} evt={evt} onView={loadSignups} />
                  ))}
                </div>

                <div style={{ flex: 1 }}>
                  <h3>Special Events</h3>
                  {specialEvents.map(evt => (
                    <EventRow key={evt.id} evt={evt} onView={loadSignups} />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <button className="btn-ghost" onClick={() => setSelectedEvent(null)}>
              ← Back to Events
            </button>

            <h3 style={{ marginTop: 16 }}>{selectedEvent.title}</h3>

            {/* ➕ ADD BY PHONE */}
            <div style={{ marginTop: 16 }}>
              <strong>Add Volunteer by Phone</strong>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <input
                  value={phoneInput}
                  onChange={e => setPhoneInput(e.target.value)}
                  placeholder="Phone number"
                />
                <button
                  className="btn-primary"
                  disabled={addingByPhone}
                  onClick={addVolunteerByPhone}
                >
                  Add
                </button>
              </div>
            </div>

            <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
              <div style={{ flex: 1 }}>
                <h4>Confirmed ({confirmed.length})</h4>
                {confirmed.length === 0
                  ? <p>No confirmed signups</p>
                  : confirmed.map(c => (
                      <SignupRow
                        key={c.id}
                        s={c}
                        onRemove={removeSignup}
                      />
                    ))}
              </div>

              <div style={{ flex: 1 }}>
                <h4>Waitlist ({waitlist.length})</h4>
                {waitlist.length === 0
                  ? <p>No waitlisted volunteers</p>
                  : waitlist.map(w => (
                      <SignupRow
                        key={w.id}
                        s={w}
                        onRemove={removeSignup}
                        onApprove={approveSignup}
                      />
                    ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- EVENT ROW ---------- */
function EventRow({ evt, onView }) {
  return (
    <div style={{ borderBottom: "1px solid #e0c9a9", padding: "10px 0" }}>
      <strong>{evt.title}</strong>
      <br />
      <small>{evt.startDate.toDate().toLocaleString()}</small>
      <br />
      <button className="btn-secondary" onClick={() => onView(evt)}>
        View
      </button>
    </div>
  );
}

/* ---------- SIGNUP ROW ---------- */
function SignupRow({ s, onRemove, onApprove }) {
  return (
    <div style={{ borderBottom: "1px solid #e0c9a9", padding: "8px 0" }}>
      <strong>{s.name || "—"}</strong>
      <br />
      📧 {s.email || "—"} | 📞 {s.phone || "—"}
      <br />
      {onApprove && (
        <button className="btn-primary" onClick={() => onApprove(s)}>
          Approve
        </button>
      )}
      <button
        className="btn-danger"
        style={{ marginLeft: 8 }}
        onClick={() => onRemove(s)}
      >
        Remove
      </button>
    </div>
  );
}

export default AdminSignups;
