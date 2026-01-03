// AdminEvents.js
import React, { useEffect, useState } from "react";
import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  Timestamp,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";

function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [showUpcomingOnly, setShowUpcomingOnly] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    eventType: "RECURRING",
    startDate: "",
    endDate: "",
  });

  /* ---------- LOAD EVENTS ---------- */
  useEffect(() => {
    const loadEvents = async () => {
      const snap = await getDocs(collection(db, "volunteerActivities"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

      const unique = Array.from(
        new Map(list.map((e) => [e.id, e])).values()
      );

      setEvents(unique);
    };
    loadEvents();
  }, []);

  /* ---------- ADD EVENT ---------- */
  const handleAddEvent = async (e) => {
    e.preventDefault();
    if (!form.title || !form.startDate || !form.endDate) return;

    setSaving(true);

    await addDoc(collection(db, "volunteerActivities"), {
      title: form.title,
      description: form.description,
      location: form.location,
      eventType: form.eventType,
      startDate: Timestamp.fromDate(new Date(form.startDate)),
      endDate: Timestamp.fromDate(new Date(form.endDate)),
      active: true,
      createdAt: Timestamp.now(),
    });

    setForm({
      title: "",
      description: "",
      location: "",
      eventType: "RECURRING",
      startDate: "",
      endDate: "",
    });

    setShowForm(false);
    setSaving(false);

    const snap = await getDocs(collection(db, "volunteerActivities"));
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const unique = Array.from(
      new Map(list.map((e) => [e.id, e])).values()
    );

    setEvents(unique);
  };

  /* ---------- DELETE EVENT ---------- */
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this event?")) return;
    await deleteDoc(doc(db, "volunteerActivities", id));
    setEvents(events.filter((e) => e.id !== id));
  };

  /* ---------- FILTER & SORT ---------- */
  const now = new Date();

  const filteredEvents = events.filter((evt) => {
    if (!showUpcomingOnly) return true;
    return evt.endDate?.toDate() >= now;
  });

  const recurringEvents = filteredEvents
    .filter((e) => e.eventType === "RECURRING")
    .sort((a, b) => a.startDate.toDate() - b.startDate.toDate());

  const specialEvents = filteredEvents
    .filter((e) => e.eventType === "SPECIAL")
    .sort((a, b) => a.startDate.toDate() - b.startDate.toDate());

  return (
    <div className="page-center">

      {/* 🔙 RETURN TO MAIN DASHBOARD (WHITE BUTTON) */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-start",
          marginBottom: 16,
        }}
      >
        <button
          onClick={() => navigate("/dashboard")}
          style={{
            background: "transparent",
            color: "#7a0010",
            border: "1px solid #7a0010",
            padding: "8px 16px",
            borderRadius: 20,
            fontWeight: 600,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          ← Return to Dashboard
        </button>
      </div>

      {/* ADD EVENT */}
      <div className="card" style={{ maxWidth: 520 }}>
        <button
          className="btn-primary"
          onClick={() => setShowForm(!showForm)}
          style={{ marginBottom: 8 }}
        >
          {showForm ? "✖ Hide Event Form" : "➕ Add New Event"}
        </button>

        {showForm && (
          <form
            onSubmit={handleAddEvent}
            style={{ display: "flex", flexDirection: "column", gap: 10 }}
          >
            <label>Title</label>
            <input
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
            />

            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />

            <label>Location</label>
            <input
              value={form.location}
              onChange={(e) =>
                setForm({ ...form, location: e.target.value })
              }
            />

            <label>Event Type</label>
            <select
              value={form.eventType}
              onChange={(e) =>
                setForm({ ...form, eventType: e.target.value })
              }
            >
              <option value="RECURRING">Recurring</option>
              <option value="SPECIAL">Special</option>
            </select>

            <label>Start</label>
            <input
              type="datetime-local"
              value={form.startDate}
              onChange={(e) =>
                setForm({ ...form, startDate: e.target.value })
              }
            />

            <label>End</label>
            <input
              type="datetime-local"
              value={form.endDate}
              onChange={(e) =>
                setForm({ ...form, endDate: e.target.value })
              }
            />

            <button className="btn-primary" disabled={saving}>
              Add Event
            </button>
          </form>
        )}
      </div>

      {/* EXISTING EVENTS */}
      <div className="card">
        <h3>Existing Events</h3>

        <label>
          <input
            type="checkbox"
            checked={showUpcomingOnly}
            onChange={() => setShowUpcomingOnly(!showUpcomingOnly)}
          />
          &nbsp; Show upcoming events only
        </label>

        <div style={{ display: "flex", gap: 32, marginTop: 16, flexWrap: "wrap" }}>
          <div style={{ flex: 1 }}>
            <h4>Recurring Events</h4>
            {recurringEvents.map((evt) => (
              <EventRow key={evt.id} evt={evt} onDelete={handleDelete} />
            ))}
          </div>

          <div style={{ flex: 1 }}>
            <h4>⭐ Special Events</h4>
            {specialEvents.map((evt) => (
              <EventRow key={evt.id} evt={evt} onDelete={handleDelete} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EventRow({ evt, onDelete }) {
  return (
    <div style={{ borderBottom: "1px solid #e0c9a9", padding: "8px 0" }}>
      <strong>{evt.title}</strong> — {evt.location}
      <br />
      <small>
        {evt.startDate.toDate().toLocaleString()} –{" "}
        {evt.endDate.toDate().toLocaleString()}
      </small>
      <br />
      <button
        onClick={() => onDelete(evt.id)}
        style={{
          marginTop: 4,
          background: "#7a0010",
          color: "white",
          border: "none",
          padding: "4px 8px",
          borderRadius: 4,
          fontSize: 12,
        }}
      >
        Delete
      </button>
    </div>
  );
}

export default AdminEvents;
