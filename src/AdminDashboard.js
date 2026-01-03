// src/AdminDashboard.js
import React, { useEffect, useState } from "react";
import { db } from "./firebase";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
} from "firebase/firestore";
import { Link } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard({ adminName = "Admin" }) {
  const [volunteers, setVolunteers] = useState([]);
  const [hourLogs, setHourLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [reloadFlag, setReloadFlag] = useState(0);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const volunteersSnap = await getDocs(collection(db, "volunteers"));

        const volunteersData = [];
        const allLogs = [];

        for (const volDoc of volunteersSnap.docs) {
          const baseData = volDoc.data() || {};
          const volunteer = {
            id: volDoc.id,
            name: baseData.name || baseData.fullName || "Unnamed Volunteer",
            phone: baseData.phone || baseData.phoneNumber || "",
            email: baseData.email || "",
            approvedHours: 0,
            totalLogs: 0,
          };

          const hourLogsSnap = await getDocs(
            collection(volDoc.ref, "hourLogs")
          );

          hourLogsSnap.forEach((logDoc) => {
            const data = logDoc.data() || {};
            const hoursNumber = Number(data.hours) || 0;

            const log = {
              id: logDoc.id,
              volunteerId: volDoc.id,
              volunteerName: volunteer.name,
              ...data,
              hours: hoursNumber,
            };

            allLogs.push(log);

            volunteer.totalLogs += 1;
            if (data.approved) {
              volunteer.approvedHours += hoursNumber;
            }
          });

          volunteersData.push(volunteer);
        }

        allLogs.sort((a, b) => {
          const da = a.date || "";
          const db_ = b.date || "";
          return db_.localeCompare(da);
        });

        setVolunteers(volunteersData);
        setHourLogs(allLogs);
      } catch (err) {
        console.error("Error loading admin dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, [reloadFlag]);

  const totalVolunteers = volunteers.length;
  const totalApprovedHours = volunteers.reduce(
    (sum, v) => sum + (Number(v.approvedHours) || 0),
    0
  );
  const pendingApprovals = hourLogs.filter((log) => !log.approved).length;

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredVolunteers = volunteers.filter((v) => {
    if (!normalizedSearch) return true;
    return (
      (v.name || "").toLowerCase().includes(normalizedSearch) ||
      (v.email || "").toLowerCase().includes(normalizedSearch) ||
      (String(v.phone) || "").includes(normalizedSearch)
    );
  });

  const recentHourLogs = hourLogs.slice(0, 10);

  const handleApproveLog = async (log) => {
    try {
      const logRef = doc(
        db,
        "volunteers",
        log.volunteerId,
        "hourLogs",
        log.id
      );
      await updateDoc(logRef, { approved: true });
      setReloadFlag((x) => x + 1);
    } catch (err) {
      console.error("Error approving log:", err);
      alert("Could not approve this log. Please try again.");
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="back-btn-container">
        <Link to="/dashboard" className="back-btn">
          ⬅ Back to Dashboard
        </Link>
      </div>
      <h1 className="admin-title">
        Shiv Mandir Admin Dashboard
        <span className="admin-name-tag"> — {adminName}</span>
      </h1>

      {/* METRICS */}
      <div className="metrics-row">
        <div className="metric-card">
          <div className="metric-label">Total Volunteers</div>
          <div className="metric-value">{totalVolunteers}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Approved Hours</div>
          <div className="metric-value">{totalApprovedHours}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Pending Approvals</div>
          <div className="metric-value">{pendingApprovals}</div>
        </div>
      </div>

      {/* VOLUNTEER TABLE */}
      <section className="admin-section">
        <div className="section-header">
          <h2 className="section-title">Volunteers</h2>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, email, or phone"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="admin-table-wrapper">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Approved Hours</th>
                  <th>Total Logs</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="table-empty">
                      Loading volunteers...
                    </td>
                  </tr>
                ) : filteredVolunteers.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="table-empty">
                      No volunteers found.
                    </td>
                  </tr>
                ) : (
                  filteredVolunteers.map((vol) => (
                    <tr key={vol.id}>
                      <td>{vol.name}</td>
                      <td>{vol.phone}</td>
                      <td>{vol.email}</td>
                      <td>{vol.approvedHours}</td>
                      <td>{vol.totalLogs}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* RECENT HOUR LOGS */}
      <section className="admin-section">
        <div className="section-header">
          <h2 className="section-title">Recent Hour Logs (All Volunteers)</h2>
        </div>

        <div className="admin-table-wrapper">
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Date</th>
                  <th>Area</th>
                  <th>Hours</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="table-empty">
                      Loading hour logs...
                    </td>
                  </tr>
                ) : recentHourLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-empty">
                      No hour logs found.
                    </td>
                  </tr>
                ) : (
                  recentHourLogs.map((log) => (
                    <tr key={log.id + log.volunteerId}>
                      <td>{log.volunteerName}</td>
                      <td>{log.date}</td>
                      <td>{log.area}</td>
                      <td>{log.hours}</td>
                      <td>{log.approved ? "Approved" : "Pending"}</td>
                      <td>
                        {!log.approved && (
                          <button
                            className="approve-btn"
                            onClick={() => handleApproveLog(log)}
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AdminDashboard;
