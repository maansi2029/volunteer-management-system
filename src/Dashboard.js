import React from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "./UserContext";

function Dashboard() {
  const navigate = useNavigate();
  const { role, loading, currentUser } = useUser();

  if (loading) {
    return <p style={{ padding: 20 }}>Loading...</p>;
  }

  return (
    <div className="page-center">
      <div className="card">
        <h2
          style={{
            fontFamily: "Merriweather, serif",
            color: "#7a0010",
            marginTop: 0,
            marginBottom: 10,
          }}
        >
          Shiv Mandir Volunteer Portal
        </h2>

        <p style={{ marginBottom: 20, color: "#7a6855" }}>
          Logged in as: <strong>{role}</strong>
        </p>

        {role === "admin" && (
          <>
            <p style={{ marginBottom: 16 }}>
              Use the admin tools below to manage volunteers, events and hours.
            </p>
            <div className="dashboard-actions">
  <button
    className="btn-primary"
    onClick={() => navigate("/admin")}
  >
    Admin Dashboard
  </button>
  <button
    className="btn-secondary"
    onClick={() => navigate("/admin/events")}
  >
    Manage Events
  </button>
  <button
    className="btn-ghost"
    onClick={() => navigate("/admin/signups")}
  >
    Manage Signups
  </button>
</div>

          </>
        )}

        {role === "volunteer" && (
          <>
            <p style={{ marginBottom: 16 }}>
              Thank you for serving as a volunteer at Shiv Mandir of Atlanta.
            </p>
            <div className="dashboard-actions">
              <button
                className="btn-primary"
                onClick={() => navigate("/volunteer")}
              >
                View Opportunities
              </button>

              {/* ⭐ FIXED NAVIGATION — go directly to this user’s profile */}
              <button
                className="btn-secondary"
                onClick={() => navigate(`/profile/${currentUser.uid}`)}
              >
                My Profile & Hours
              </button>
               <button
          className="secondary-btn"
          onClick={() => navigate("/my-signups")}
        >
          View My Signups
        </button>
            </div>
          </>
        )}

        <div style={{ marginTop: 28 }}>
          <button className="btn-danger" onClick={() => navigate("/")}>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
