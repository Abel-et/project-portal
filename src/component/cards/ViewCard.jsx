// src/component/cards/ViewCard.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import Card from "./Card";
import "./card.css";

const ViewCard = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("token");
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await axios.get("http://localhost:5000/api/projects", { headers });
        setProjects(res.data || []);
      } catch (err) {
        console.error("Error fetching projects:", err);
        if (err.response?.status === 401) {
          setError("Unauthorized — please login.");
        } else {
          setError("Failed to load projects");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  if (loading) {
    return (
      <div style={{ marginTop: 36, textAlign: "center" }}>
        <div style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
          <svg width="28" height="28" viewBox="0 0 38 38" stroke="#5b8cff">
            <g fill="none" fillRule="evenodd">
              <g transform="translate(1 1)" strokeWidth="2">
                <circle strokeOpacity=".5" cx="18" cy="18" r="18"/>
                <path d="M36 18c0-9.94-8.06-18-18-18" strokeLinecap="round"/>
              </g>
            </g>
          </svg>
          <div style={{ fontSize: 16, color: "#334155" }}>Loading projects…</div>
        </div>
      </div>
    );
  }

  if (error) return <p style={{ textAlign: "center", color: "red", marginTop: 24 }}>{error}</p>;

  return (
    <div className="card-container" style={{ paddingTop: 8 }}>
      {projects.length === 0 ? (
        <p className="no-projects">No projects registered yet.</p>
      ) : (
        projects.map((p) => (
          <Card
            key={p.project_id}
            id={p.project_id}
            name={p.pro_name}
            isActive={(p.status || "").toLowerCase() === "active"}
            description={p.pro_description}
          />
        ))
      )}
    </div>
  );
};

export default ViewCard;
