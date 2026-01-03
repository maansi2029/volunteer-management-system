// Login.js
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useUser } from "./UserContext";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      setError("Unable to sign in. Please check your email and password.");
    }
  };

  return (
    <div className="login-wrapper">
      <form className="login-card" onSubmit={handleSubmit}>
        <h2 className="login-title">Volunteer/Admin Login</h2>

        {error && <div className="login-error">{error}</div>}

        <label className="login-label">Email address</label>
        <input
          className="login-input"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className="login-label">Password</label>
        <input
          className="login-input"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button type="submit" className="login-btn">
          Sign In
        </button>

        {/* SIGNUP + FORGOT OPTIONS */}
        <div className="login-links">
          <Link to="/signup" className="login-link">
            Create Account
          </Link>

          <Link to="/forgot-password" className="login-link">
            Forgot Password?
          </Link>

          <Link to="/forgot-userid" className="login-link">
            Forgot User ID?
          </Link>
        </div>
      </form>
    </div>
  );
};

export default Login;
