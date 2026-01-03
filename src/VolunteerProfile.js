import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import { auth, db } from "./firebase";
import { useUser } from "./UserContext";

import {
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
} from "firebase/firestore";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

import "./VolunteerProfile.css";

const VolunteerProfile = () => {
  const { uid } = useParams();

  // ======================================================
  // ROLE / AUTH
  // ======================================================
  const { role, currentUser } = useUser();
  const isAdmin = role === "admin";

  // ======================================================
  // STATE
  // ======================================================
  const [profile, setProfile] = useState({
    name: "",
    dob: "",
    phone: "",
    email: "",
    parentName: "",
    parentPhone: "",
    interestArea: "",
    address: "",
  });

  const [logs, setLogs] = useState([]);
  const [logForm, setLogForm] = useState({
    date: "",
    start: "",
    end: "",
    area: "",
    contact: "",
  });

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [addingLog, setAddingLog] = useState(false);
  const [error, setError] = useState("");

  // Collapsible sections
  const [profileOpen, setProfileOpen] = useState(true);
  const [hoursOpen, setHoursOpen] = useState(true);

  // Certificate
  const [selectedLog, setSelectedLog] = useState(null);
  const certificateRef = useRef(null);

  // ======================================================
  // HELPERS
  // ======================================================
  const getLogYear = (log) => {
    if (!log?.date) return null;
    // date stored as yyyy-mm-dd in your UI
    const d = new Date(log.date);
    if (Number.isNaN(d.getTime())) return null;
    return d.getFullYear();
  };

  const yearlyTotals = useMemo(() => {
    const totals = {};
    (logs || [])
      .filter((l) => l?.approved)
      .forEach((l) => {
        const y = getLogYear(l);
        if (!y || y < 2025) return;
        const hrs = Number(l.hours ?? 0) || 0;
        totals[y] = (totals[y] || 0) + hrs;
      });

    const years = Object.keys(totals)
      .map((y) => Number(y))
      .sort((a, b) => b - a);

    return { totals, years };
  }, [logs]);

  // ======================================================
  // LOAD PROFILE + LOGS
  // ======================================================
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setError("");

        // Non-admin: only allow current user to view own profile
        const authed = auth.currentUser;
        if (!isAdmin) {
          if (!authed || authed.uid !== uid) {
            if (!cancelled) {
              setError("You are not authorized to view this profile.");
              setLoadingProfile(false);
            }
            return;
          }
        }

        // Profile
        const profileRef = doc(db, "volunteers", uid);
        const profileSnap = await getDoc(profileRef);

        if (!cancelled) {
          if (profileSnap.exists()) {
            setProfile((prev) => ({ ...prev, ...profileSnap.data() }));
          }
        }

        // Logs
        const logsSnap = await getDocs(collection(db, "volunteers", uid, "hourLogs"));
        if (!cancelled) {
          setLogs(logsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setError("Failed to load profile/logs.");
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [uid, isAdmin]);

  // ======================================================
  // HANDLERS
  // ======================================================
  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfile((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      setError("");
      await setDoc(doc(db, "volunteers", uid), profile, { merge: true });
      alert("Profile saved!");
    } catch (err) {
      console.error(err);
      setError("Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogChange = (e) => {
    const { name, value } = e.target;
    setLogForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddLog = async () => {
    try {
      setAddingLog(true);
      setError("");

      // compute hours (same logic you had)
      const start = new Date(`2000-01-01T${logForm.start}:00`);
      const end = new Date(`2000-01-01T${logForm.end}:00`);
      const diffHrs = (end - start) / (1000 * 60 * 60);

      await addDoc(collection(db, "volunteers", uid, "hourLogs"), {
        ...logForm,
        hours: diffHrs,
        approved: false,
      });

      const snap = await getDocs(collection(db, "volunteers", uid, "hourLogs"));
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));

      setLogForm({ date: "", start: "", end: "", area: "", contact: "" });
      alert("Hours submitted!");
    } catch (err) {
      console.error(err);
      setError("Failed to submit hours.");
    } finally {
      setAddingLog(false);
    }
  };

  const approveLog = async (log) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, "volunteers", uid, "hourLogs", log.id), {
        approved: true,
      });
      setLogs((prev) =>
        prev.map((l) => (l.id === log.id ? { ...l, approved: true } : l))
      );
    } catch (err) {
      console.error(err);
      setError("Failed to approve log.");
    }
  };

  // ======================================================
  // CERTIFICATE
  // ======================================================
  const downloadCertificate = async (log) => {
    setSelectedLog(log);

    // wait for DOM to update
    await new Promise((r) => setTimeout(r, 150));

    const certEl = certificateRef.current;
    if (!certEl) return;

    try {
      const canvas = await html2canvas(certEl, { scale: 3 });
      const img = canvas.toDataURL("image/png");

      const pdf = new jsPDF("landscape", "pt", "a4");
      pdf.addImage(
        img,
        "PNG",
        0,
        0,
        pdf.internal.pageSize.getWidth(),
        pdf.internal.pageSize.getHeight()
      );

      const safeName = (profile.name || "volunteer").replace(/\s+/g, "_");
      pdf.save(`certificate_${safeName}_${log.date}.pdf`);
    } catch (err) {
      console.error(err);
      setError("Failed to generate certificate.");
    }
  };

  const downloadYearCertificate = async (year) => {
    const total = yearlyTotals.totals?.[year] ?? 0;

    // pseudo-log so we can reuse the same certificate renderer
    const pseudo = {
      id: `year-${year}`,
      approved: true,
      date: `${year}-12-31`,
      hours: total,
      _certificateScope: "YEAR",
      _certificateYear: year,
    };

    await downloadCertificate(pseudo);
  };

  // ======================================================
  // RENDER
  // ======================================================
  if (loadingProfile) return <p>Loading...</p>;

  if (error && error.toLowerCase().includes("not authorized")) {
    return <p style={{ padding: 16 }}>{error}</p>;
  }

  return (
    <div className="vp-container">
      <h2 className="vp-title">Volunteer Profile</h2>
      <button
  className="vp-secondary"
  style={{ marginBottom: 16 }}
  onClick={() => window.location.href = "/dashboard"}
>
  ← Back to Dashboard
</button>


      {error && <div className="vp-error">{error}</div>}

      {/* PROFILE SECTION */}
      <div className="vp-section">
        <div className="vp-section-header">
          <h3 className="vp-section-title">Profile Information</h3>
          <button
            type="button"
            className="vp-collapse-btn"
            onClick={() => setProfileOpen((v) => !v)}
            aria-label="Toggle Profile Information"
          >
            {profileOpen ? "▾" : "▸"}
          </button>
        </div>

        {profileOpen && (
          <>
            <div className="vp-grid">
              <div>
                <label>Name</label>
                <input
                  name="name"
                  value={profile.name}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="dob"
                  value={profile.dob}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <label>Phone</label>
                <input
                  name="phone"
                  value={profile.phone}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <label>Email</label>
                <input
                  name="email"
                  value={profile.email}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <label>Parent Name</label>
                <input
                  name="parentName"
                  value={profile.parentName}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <label>Parent Phone</label>
                <input
                  name="parentPhone"
                  value={profile.parentPhone}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div className="vp-full">
                <label>Interest Area</label>
                <input
                  name="interestArea"
                  value={profile.interestArea}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>

              <div className="vp-full">
                <label>Address</label>
                <textarea
                  rows={3}
                  name="address"
                  value={profile.address}
                  className="vp-input"
                  onChange={handleProfileChange}
                />
              </div>
            </div>

            <button
              className="vp-primary"
              disabled={savingProfile}
              onClick={handleSaveProfile}
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </>
        )}
      </div>

      {/* VOLUNTEER HOURS */}
      <div className="vp-section">
        <div className="vp-section-header">
          <h3 className="vp-section-title">Volunteer Hours</h3>
          <button
            type="button"
            className="vp-collapse-btn"
            onClick={() => setHoursOpen((v) => !v)}
            aria-label="Toggle Volunteer Hours"
          >
            {hoursOpen ? "▾" : "▸"}
          </button>
        </div>

        {hoursOpen && (
          <>
            <div className="vp-grid">
              <div>
                <label>Date</label>
                <input
                  type="date"
                  name="date"
                  className="vp-input"
                  value={logForm.date}
                  onChange={handleLogChange}
                />
              </div>

              <div>
                <label>Area / Seva</label>
                <input
                  name="area"
                  className="vp-input"
                  value={logForm.area}
                  onChange={handleLogChange}
                />
              </div>

              <div>
                <label>Start</label>
                <input
                  type="time"
                  name="start"
                  className="vp-input"
                  value={logForm.start}
                  onChange={handleLogChange}
                />
              </div>

              <div>
                <label>End</label>
                <input
                  type="time"
                  name="end"
                  className="vp-input"
                  value={logForm.end}
                  onChange={handleLogChange}
                />
              </div>

              <div className="vp-full">
                <label>Contact Person</label>
                <input
                  name="contact"
                  className="vp-input"
                  value={logForm.contact}
                  onChange={handleLogChange}
                />
              </div>
            </div>

            <button
              className="vp-primary"
              disabled={addingLog}
              onClick={handleAddLog}
            >
              {addingLog ? "Submitting..." : "Submit Hours"}
            </button>

            {/* SUBMITTED HOURS */}
            <div className="vp-section" style={{ marginTop: 18 }}>
              <h3 className="vp-section-title">Submitted Hours</h3>

              <table className="vp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Area</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Hours</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: "center" }}>
                        No logs submitted yet.
                      </td>
                    </tr>
                  ) : (
                    logs
                      .slice()
                      .sort((a, b) => (a.date < b.date ? 1 : -1))
                      .map((log) => (
                        <tr key={log.id}>
                          <td>{log.date}</td>
                          <td>{log.area}</td>
                          <td>{log.start}</td>
                          <td>{log.end}</td>
                          <td>{(Number(log.hours || 0)).toFixed(2)}</td>
                          <td>{log.approved ? "Approved" : "Pending"}</td>
                          <td> <div className="vp-actions">

                            {isAdmin && !log.approved && (
                              <button
                                type="button"
                                className="vp-btn-download"
                                onClick={() => approveLog(log)}
                              >
                                Approve
                              </button>
                            )}

                            {log.approved && (
                              <button
                                type="button"
                                className="vp-btn-download"
                                onClick={() => downloadCertificate(log)}
                              >
                                Download Certificate
                              </button>
                            )}
                          </div>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            {/* TOTAL HOURS BY YEAR */}
            <h3 className="vp-section-title" style={{ marginTop: 16 }}>
              Total Hours by Year
            </h3>

            <div className="vp-yearly">
              {yearlyTotals.years.length === 0 ? (
                <p className="vp-muted">No approved hours recorded since 2025.</p>
              ) : (
                <table className="vp-table">
                  <thead>
                    <tr>
                      <th>Year</th>
                      <th>Total Hours</th>
                      <th>Certificate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yearlyTotals.years.map((y) => (
                      <tr key={y}>
                        <td>{y}</td>
                        <td>{(yearlyTotals.totals[y] ?? 0).toFixed(2)}</td>
                        <td>
                          <button
                            type="button"
                            className="vp-btn-download"
                            onClick={() => downloadYearCertificate(y)}
                          >
                            Download
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>

 {/* ======================================================
   CERTIFICATE TEMPLATE (HIDDEN – FOR PDF GENERATION)
   ====================================================== */}
<div style={{ position: "absolute", left: "-9999px", top: 0 }}>
  <div ref={certificateRef} className="cert-wrapper">
    <div className="cert-border">
      <div className="cert-inner">
        <div className="cert-om-watermark">ॐ</div>

        {/* HEADER */}
        <div className="cert-title-block">
          <h1>Shiv Mandir of Atlanta</h1>
          <h2>Certificate of Volunteer Service</h2>
        </div>

        {/* BODY */}
        <div className="cert-body">
          <p className="cert-line">
            This certificate is respectfully presented to
          </p>

          <h3 className="cert-name">
            {profile.name || "Volunteer Name"}
          </h3>

          <p className="cert-line">
            in recognition of their dedicated <em>seva</em> (selfless service) to
          </p>

          <p className="cert-org">
            Shiv Mandir of Atlanta.
          </p>

          <div className="cert-hours">
            <p>
              <strong>
                {selectedLog?._certificateScope === "YEAR"
                  ? `Total Hours Served in ${selectedLog._certificateYear}:`
                  : "Hours Served for This Task:"}
              </strong>{" "}
              <span className="cert-hours-value">
                {selectedLog?.hours != null
                  ? Number(selectedLog.hours).toFixed(2)
                  : "0.00"}{" "}
                hours
              </span>
            </p>

            <p className="cert-date">
              Date of Issue: {new Date().toLocaleDateString()}
            </p>

            <p className="cert-id">
              Certificate ID: CERT-
              {Math.random().toString(36).substring(2, 8).toUpperCase()}
            </p>
          </div>
        </div>

        {/* SIGNATURES */}
        <div className="cert-signatures">
          <div>
            <p className="cert-sign-name cert-italic">Mr. B. K. Singh</p>
            <p className="cert-sign-title">Temple President</p>
          </div>

          <div>
            <p className="cert-sign-name cert-italic">Aagnya Pathak</p>
            <p className="cert-sign-title">Volunteer Coordinator</p>
          </div>
        </div>

        {/* BOTTOM LOGO */}
        <div className="cert-bottom-logo-wrapper">
          <img
            src="/logo.png"
            alt="Shiv Mandir of Atlanta Logo"
            className="cert-bottom-logo"
          />
        </div>

        {/* FOOTER */}
        <div className="cert-footer">
          Shiv Mandir of Atlanta • 890 Peachtree Industrial Blvd, Sugar Hill, GA 30518
        </div>

      </div> {/* cert-inner */}
    </div> {/* cert-border */}
  </div> {/* cert-wrapper */}
</div>
{/* ======================================================
   CERTIFICATE TEMPLATE (HIDDEN – FOR PDF GENERATION)
   ====================================================== */}
<div style={{ position: "absolute", left: "-9999px", top: 0 }}>
  <div ref={certificateRef} className="cert-wrapper">
    <div className="cert-border">
      <div className="cert-inner">

        {/* HEADER */}
        <div className="cert-title-block">
          <h1>Shiv Mandir of Atlanta</h1>
          <h2>Certificate of Volunteer Service</h2>
        </div>

        {/* BODY */}
        <div className="cert-body">
          <p className="cert-line">
            This certificate is respectfully presented to
          </p>

          <h3 className="cert-name">
            {profile.name || "Volunteer Name"}
          </h3>

          <p className="cert-line">
            in recognition of their dedicated <em>seva</em> (selfless service) to
          </p>

          <p className="cert-org">
            Shiv Mandir of Atlanta.
          </p>

          <div className="cert-hours">
            <p>
              <strong>
                {selectedLog?._certificateScope === "YEAR"
                  ? `Total Hours Served in ${selectedLog._certificateYear}:`
                  : "Hours Served for This Task:"}
              </strong>{" "}
              <span className="cert-hours-value">
                {selectedLog?.hours != null
                  ? Number(selectedLog.hours).toFixed(2)
                  : "0.00"}{" "}
                hours
              </span>
            </p>

            <p className="cert-date">
              Date of Issue: {new Date().toLocaleDateString()}
            </p>

            <p className="cert-id">
              Certificate ID: CERT-
              {Math.random().toString(36).substring(2, 8).toUpperCase()}
            </p>
          </div>
        </div>

        {/* SIGNATURES */}
        <div className="cert-signatures">
          <div>
            <p className="cert-sign-name cert-italic">Mr. B. K. Singh</p>
            <p className="cert-sign-title">Temple President</p>
          </div>

          <div>
            <p className="cert-sign-name cert-italic">Aagnya Pathak</p>
            <p className="cert-sign-title">Volunteer Coordinator</p>
          </div>
        </div>

        {/* BOTTOM LOGO */}
        <div className="cert-bottom-logo-wrapper">
          <img
            src="/logo.png"
            alt="Shiv Mandir of Atlanta Logo"
            className="cert-bottom-logo"
          />
        </div>

        {/* FOOTER */}
        <div className="cert-footer">
          Shiv Mandir of Atlanta • 890 Peachtree Industrial Blvd, Sugar Hill, GA 30518
        </div>

      </div> {/* cert-inner */}
    </div> {/* cert-border */}
  </div> {/* cert-wrapper */}
</div>
</div>);
};

export default VolunteerProfile;