import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "./firebase";
import {
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";

function ProfileSearch() {
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState(""); // YYYY-MM-DD
  const [results, setResults] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSearch = async () => {
    setError("");
    setResults([]);
    setNotFound(false);

    if (!phone || !dob) {
      setError("Please enter both phone number and date of birth.");
      return;
    }

    try {
      setSearching(true);
      const colRef = collection(db, "volunteers");
      const q = query(
        colRef,
        where("phone", "==", phone),
        where("dob", "==", dob)
      );
      const snap = await getDocs(q);

      const list = snap.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setResults(list);
      setNotFound(list.length === 0);
    } catch (err) {
      console.error("Profile search error:", err);
      setError("Unable to search profiles at this time.");
    } finally {
      setSearching(false);
    }
  };

  const handleOpenProfile = (uid) => {
    navigate(`/profile/${uid}`);
  };

  const handleCreateNewProfile = () => {
    // For a new profile, we can let VolunteerProfile create doc for a new uid.
    // Here we simply navigate to a "new" placeholder uid or ask admin to assign.
    navigate(`/profile/new`);
  };

  return (
    <div className="page-center">
      <div className="card">
        <h2
          style={{
            fontFamily: "Merriweather, serif",
            color: "#7a0010",
            marginTop: 0,
          }}
        >
          Find Your Volunteer Profile
        </h2>

        {error && (
          <p style={{ color: "#7a0010" }}>
            <strong>{error}</strong>
          </p>
        )}

        <div style={{ marginTop: 10 }}>
          <label style={{ display: "block", textAlign: "left", marginBottom: 4 }}>
            Phone Number
          </label>
          <input
            className="input-field"
            placeholder="Enter phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />

          <label style={{ display: "block", textAlign: "left", marginBottom: 4 }}>
            Date of Birth
          </label>
          <input
            type="date"
            className="input-field"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
          />

          <button
            className="btn-primary"
            style={{ width: "100%", marginTop: 10 }}
            onClick={handleSearch}
            disabled={searching}
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </div>

        {results.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <h3 style={{ marginTop: 0, color: "#5e2c0d" }}>Matching Profiles</h3>
            <ul style={{ listStyle: "none", padding: 0 }}>
              {results.map((r) => (
                <li
                  key={r.id}
                  style={{
                    borderBottom: "1px solid #f0d9a7",
                    padding: "8px 0",
                    textAlign: "left",
                  }}
                >
                  <div>
                    <strong>{r.name || "Unnamed Volunteer"}</strong>
                    <br />
                    Phone: {r.phone || "—"}
                    <br />
                    DOB: {r.dob || "—"}
                  </div>
                  <button
                    className="btn-secondary"
                    style={{ marginTop: 6 }}
                    onClick={() => handleOpenProfile(r.id)}
                  >
                    Open Profile
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {notFound && (
          <div style={{ marginTop: 24 }}>
            <p>
              No profile found for <strong>{phone}</strong> and{" "}
              <strong>{dob}</strong>.
            </p>
            <button
              className="btn-ghost"
              onClick={handleCreateNewProfile}
            >
              Create New Profile
            </button>
          </div>
        )}

        <div style={{ marginTop: 24 }}>
          <button
            className="btn-ghost"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProfileSearch;
