import React, { useEffect, useState } from "react";
import axios from "axios";
import BackButton from "../../component/button";
import "./Profile.css";

const Profile = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editable, setEditable] = useState(true); // can we edit profile?

  const [form, setForm] = useState({
    username: "",
    display_name: "",
    email: "",
    phone: "",
    department: "",
    role: "",
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    }

    const fetchProfile = async () => {
      setLoading(true);
      setError("");
      try {
        try {
          // preferred endpoint
          const { data } = await axios.get("http://localhost:5000/api/users/me");
          setForm({
            username: data.username || "",
            display_name: data.display_name || "",
            email: data.email || "",
            phone: data.phone || "",
            department: data.department || "",
            role: (data.role || localStorage.getItem("role") || "").toLowerCase(),
          });
          setEditable(true);
        } catch (err) {
          if (err.response?.status === 404) {
            // fallback endpoint
            const { data } = await axios.get("http://localhost:5000/api/auth/me");
            setForm({
              username: data.username || "",
              role: (data.role || localStorage.getItem("role") || "").toLowerCase(),
              display_name: "",
              email: "",
              phone: "",
              department: "",
            });
            setEditable(false);
          } else {
            throw err;
          }
        }
      } catch (err) {
        console.error("Profile load error:", err);
        setError("Failed to load profile. Please login again.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
  };

  const onSave = async (e) => {
    e.preventDefault();
    if (!editable) return;

    setMessage("");
    setError("");
    setSaving(true);

    const payload = {
      display_name: form.display_name || null,
      email: form.email || null,
      phone: form.phone || null,
      department: form.department || null,
    };

    try {
      await axios.put("http://localhost:5000/api/users/me", payload);
      setMessage("Profile updated.");
    } catch (err) {
      console.error("Profile update error:", err);
      if (err.response?.status === 401) setError("Unauthorized — please login again.");
      else setError("Failed to update profile.");
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(""), 2500);
    }
  };

  if (loading) return <p style={{ textAlign: "center" }}>Loading profile…</p>;
  if (error) return <p style={{ textAlign: "center", color: "red" }}>{error}</p>;

  return (
    <div className="profile-container">
      <header className="profile-header">
        <div>
          <h1>My Profile</h1>
          <div className="profile-sub">Nib International Bank — PM & Dev Portal</div>
        </div>
        <BackButton />
      </header>

      <form className="profile-card" onSubmit={onSave} noValidate>
        <div className="grid">
          <div className="form-row">
            <label>Username</label>
            <input name="username" value={form.username} disabled />
          </div>

          <div className="form-row">
            <label>Role</label>
            <input name="role" value={form.role} disabled />
          </div>

         

         
        </div>

        <div className="profile-actions">
         
          {!editable && (
            <div className="hint">
              Profile cannot be edited — server does not expose <code>/api/users/me</code>
            </div>
          )}
        </div>

        {(message || error) && (
          <div className={`inline-msg ${error ? "error" : "ok"}`}>
            {error || message}
          </div>
        )}
      </form>
    </div>
  );
};

export default Profile;
