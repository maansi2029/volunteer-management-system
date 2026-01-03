// ForgotUserId.js
import React, { useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebase";
import { useNavigate } from "react-router-dom";
import "./Login.css";

const ForgotUserId = () => {
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [foundEmail, setFoundEmail] = useState("");
  const [error, setError] = useState("");

  const handleLookup = async (e) => {
    e.preventDefault();
    setError("");
    setFoundEmail("");

    try {
      const volunteersRef = collection(db, "volunteers");
      const q = query(volunteersRef, where("phone", "==", phone));
      const snap = await getDocs(q);

      if (snap.empty) {
        setError("No user found with this phone number.");
      } else {
        const data = snap.docs[0].data();
        setFoundEmail(data.email);
      }
    } catch (err) {
      setError("Lookup failed. Please try again.");
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleLookup}>
        <h2 className="login-title">Find User ID</h2>

        {foundEmail && (
          <div className="login-success">
            Your User ID (email): <strong>{foundEmail}</strong>
          </div>
        )}

        {error && <div className="login-error">{error}</div>}

        <label className="login-label">
          Enter the phone number you used when signing up:
        </label>
        <input
          className="login-input"
          type="text"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <button type="submit" className="login-btn">
          Search
        </button>

        <div className="login-links">
          <button
            type="button"
            className="login-link-btn"
            onClick={() => navigate("/")}
          >
            Back to Login
          </button>
        </div>
      </form>
    </div>
  );
};

export default ForgotUserId;
