// NotAuthorized.jsx
import React from "react";
import { useNavigate } from "react-router-dom";
import "./NotAuthorized.css"; // ✅ fixed case-sensitive import

export default function NotAuthorized() {
  const navigate = useNavigate();
  return (
    <div className="na-wrap">
      <div className="na-card">
        <img
          src="/logo.png" // optional: replace with your own logo if needed
          alt="Access Restricted"
          className="na-logo"
        />
        <h1 className="na-title">Access Restricted</h1>
        <p className="na-subtitle">You don’t have permission to view this page.</p>

        <div className="na-actions">          
          <button className="btn ghost" onClick={() => navigate("/")}>
            Go to Login
          </button>
        </div>

        <p className="na-help">
          Need help? <a href="mailto:support@shivmandir.org">Contact support</a>
        </p>

        <div className="na-footer">
          © {new Date().getFullYear()} Shiv Mandir Volunteer Management
        </div>
      </div>
    </div>
  );
}
