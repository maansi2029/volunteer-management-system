import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "./firebase";
import { doc, setDoc } from "firebase/firestore";
import "./App.css";

function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      return setError("Passwords do not match.");
    }

    try {
      setLoading(true);

      // 1️⃣ Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // 2️⃣ Create initial Firestore profile
      await setDoc(doc(db, "volunteers", user.uid), {
        name: "",
        dob: "",
        phone: "",
        email: email,
        parentName: "",
        parentPhone: "",
        interestArea: [],
        address: "",
        createdAt: new Date(),
      });

      // 3️⃣ Redirect new signup to their volunteer profile page
      navigate(`/profile/${user.uid}`);

    } catch (err) {
      console.error(err);
      setError("Signup failed — please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-center">
      <div className="card" style={{ maxWidth: "420px", margin: "60px auto" }}>
        <h2
          style={{
            fontFamily: "Merriweather, serif",
            color: "#7a0010",
            marginTop: 0,
          }}
        >
          Create Your Account
        </h2>

        {error && (
          <p style={{ color: "#7a0010", marginBottom: 10 }}>
            <strong>{error}</strong>
          </p>
        )}

        <form onSubmit={handleSignup}>
          <input
            type="email"
            className="input-field"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            className="input-field"
            placeholder="Create password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <input
            type="password"
            className="input-field"
            placeholder="Confirm password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />

          <button
            type="submit"
            className="btn-primary"
            style={{ width: "100%", marginTop: 14 }}
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Sign Up"}
          </button>

          <br />
          <br />

          <button
            type="button"
            className="btn-ghost"
            style={{ width: "100%" }}
            onClick={() => navigate("/")}
          >
            Back to Login
          </button>
        </form>
      </div>
    </div>
  );
}

export default Signup;
