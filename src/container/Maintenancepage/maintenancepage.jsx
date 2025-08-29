// src/container/Maintenancepage/maintenancepage.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import BackButton from "../../component/button";
import "./maintenancepage.css";

const DEBOUNCE_MS = 300;

const formatDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString();
};

const MaintenancePage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const timerRef = useRef(null);

  // run search when query changes (debounced)
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!query || query.trim().length < 1) {
      setResults([]);
      setError("");
      setLoading(false);
      return;
    }
    timerRef.current = setTimeout(() => {
      doSearch(query.trim());
    }, DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  // manual search invoked by button / Enter
  const handleSearchClick = (e) => {
    e?.preventDefault();
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!query || query.trim().length < 1) {
      setResults([]);
      setError("");
      return;
    }
    doSearch(query.trim());
  };

  // fetch search results
  const doSearch = async (q) => {
    setLoading(true);
    setError("");
    setResults([]);
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.get(`http://localhost:5000/api/maintenance/search?q=${encodeURIComponent(q)}`, { headers });
      setResults(res.data || []);
    } catch (err) {
      console.error("Maintenance search error:", err);
      if (err.response?.status === 401) {
        setError("Unauthorized — please login again.");
        // optional: redirect to login after a short timeout
        setTimeout(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("role");
          localStorage.removeItem("username");
          navigate("/");
        }, 1000);
      } else {
        setError("Search failed — please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const onProjectLink = (projectId) => {
    navigate(`/Details/${projectId}`);
  };

  return (
    <div className="maintenance-container">
      <header className="maintenance-header">
        <div>
          <h1>Maintenance History</h1>
          <p className="lead">Search maintenance entries by cause, performed-by or solution.</p>
        </div>
      </header>

      <div className="search-section">
        <input
          type="text"
          placeholder="Type a cause, person who performed, or solution..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search-input"
          onKeyDown={(e) => { if (e.key === "Enter") handleSearchClick(e); }}
        />
        <button className="search-btn" onClick={handleSearchClick} disabled={loading}>
          {loading ? "Searching…" : "Search"}
        </button>
      </div>

      <div className="history-section">
        {loading ? (
          <div className="loading-row">
            <svg className="spinner" viewBox="0 0 50 50"><circle cx="25" cy="25" r="20" /></svg>
            <div>Searching maintenance records...</div>
          </div>
        ) : error ? (
          <div className="error-row">{error}</div>
        ) : results.length === 0 && query.trim().length > 0 ? (
          <div className="no-results">No maintenance entries match your search.</div>
        ) : results.length === 0 ? (
          <div className="placeholder">Search results will appear here. Try: <em>disk failure</em>, <em>John</em>, or <em>replaced drive</em>.</div>
        ) : (
          <div className="table-wrap">
            <table className="maintenance-table" role="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Cause</th>
                  <th>Solution</th>
                  <th>Performed By</th>
                  <th>Project</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.maintenance_id}>
                    <td>{formatDate(r.maintenance_date)}</td>
                    <td>{r.cause || "—"}</td>
                    <td>{r.solution || r.description || r.action || "—"}</td>
                    <td>{r.performed_by || "—"}</td>
                    <td>
                      <button className="link-btn" onClick={() => onProjectLink(r.project_id)}>
                        {r.project_name || `Project #${r.project_id}`}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ marginTop: 18 }}>
        <BackButton />
      </div>
    </div>
  );
};

export default MaintenancePage;
