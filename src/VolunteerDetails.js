import React, { useEffect, useState } from "react";
import { db } from "./firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useNavigate, useParams } from "react-router-dom";

function VolunteerDetails() {
  const { uid } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    dob: "",
    phone: "",
    email: "",
    parentName: "",
    parentPhone: "",
    interestArea: "",
    address: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!uid || uid === "new") {
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      try {
        const ref = doc(db, "volunteers", uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data();
          setForm({
            name: data.name || "",
            dob: data.dob || "",
            phone: data.phone || "",
            email: data.email || "",
            parentName: data.parentName || "",
            parentPhone: data.parentPhone || "",
            interestArea: (data.interestArea || []).join(", "),
            address: data.address || "",
          });
        }
      } catch (err) {
        console.error("Error loading volunteer profile:", err);
        setError("Unable to load volunteer profile.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [uid]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    setError("");

    if (!uid) {
      setError("Invalid volunteer ID.");
      return;
    }

    try {
      setSaving(true);
      await setDoc(doc(db, "volunteers", uid), {
        name: form.name,
        dob: form.dob,
        phone: form.phone,
        email: form.email,
        parentName: form.parentName,
        parentPhone: form.parentPhone,
        interestArea: form.interestArea
          ? form.interestArea.split(",").map((s) => s.trim())
          : [],
        address: form.address,
      });
      alert("Volunteer profile saved.");
    } catch (err) {
      console.error("Error saving volunteer profile:", err);
      setError("Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p style={{ padding: 20 }}>Loading volunteer profile...</p>;
  }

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
          Volunteer Details
        </h2>

        {error && (
          <p style={{ color: "#7a0010" }}>
            <strong>{error}</strong>
          </p>
        )}

        <div style={{ marginTop: 10 }}>
          <label style={{ display: "block", marginBottom: 4 }}>Name</label>
          <input
            name="name"
            className="input-field"
            value={form.name}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>
            Date of Birth
          </label>
          <input
            type="date"
            name="dob"
            className="input-field"
            value={form.dob}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>
            Phone Number
          </label>
          <input
            name="phone"
            className="input-field"
            value={form.phone}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>Email</label>
          <input
            name="email"
            className="input-field"
            value={form.email}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>
            Parent / Guardian Name
          </label>
          <input
            name="parentName"
            className="input-field"
            value={form.parentName}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>
            Parent Phone
          </label>
          <input
            name="parentPhone"
            className="input-field"
            value={form.parentPhone}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>
            Interest Area (comma separated)
          </label>
          <input
            name="interestArea"
            className="input-field"
            value={form.interestArea}
            onChange={handleChange}
          />

          <label style={{ display: "block", marginBottom: 4 }}>Address</label>
          <input
            name="address"
            className="input-field"
            value={form.address}
            onChange={handleChange}
          />
        </div>

        <button
          className="btn-primary"
          style={{ marginTop: 10 }}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>

        <div style={{ marginTop: 20 }}>
          <button
            className="btn-ghost"
            onClick={() => navigate("/profile-search")}
          >
            Back to Search
          </button>
        </div>
      </div>
    </div>
  );
}

export default VolunteerDetails;
