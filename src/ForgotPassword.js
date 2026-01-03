// ForgotPassword.js
import React, { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "./firebase";
import { useNavigate } from "react-router-dom";
import "./Login.css";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleReset = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset link has been sent to your email.");
    } catch (err) {
      setError("Unable to send reset email. Please check the address.");
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleReset}>
        <h2 className="login-title">Reset Password</h2>

        {message && <div className="login-success">{message}</div>}
        {error && <div className="login-error">{error}</div>}

        <label className="login-label">Enter your registered email:</label>
        <input
          className="login-input"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <button type="submit" className="login-btn">
          Send Reset Link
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

export default ForgotPassword;
