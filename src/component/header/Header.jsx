// src/component/header/Header.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../images/LOGO-removebg-preview.png";
import "./header.css";

const DEBOUNCE_MS = 280;

const IconSearch = ({ className = "" }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const IconMenu = ({ className = "" }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
    <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const Header = () => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [openSuggestions, setOpenSuggestions] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const timerRef = useRef(null);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  const role = (localStorage.getItem("role") || "viewer").toLowerCase();
  const username = localStorage.getItem("username") || "";

  useEffect(() => {
    const onClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenSuggestions(false);
        setMenuOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!query || query.trim().length < 1) {
      setSuggestions([]);
      setOpenSuggestions(false);
      return;
    }
    timerRef.current = setTimeout(() => {
      fetchSuggestions(query.trim());
    }, DEBOUNCE_MS);
    return () => clearTimeout(timerRef.current);
  }, [query]);

  const fetchSuggestions = async (q) => {
    try {
      const token = localStorage.getItem("token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`http://localhost:5000/api/projects/search?q=${encodeURIComponent(q)}`, { headers });
      if (!res.ok) {
        if (res.status === 401) doLogout({ redirect: true });
        setSuggestions([]);
        setOpenSuggestions(false);
        return;
      }
      const data = await res.json();
      setSuggestions(data || []);
      setOpenSuggestions((data || []).length > 0);
    } catch (err) {
      console.error("Search error:", err);
      setSuggestions([]);
      setOpenSuggestions(false);
    }
  };

  const onSelect = (project) => {
    setQuery("");
    setSuggestions([]);
    setOpenSuggestions(false);
    navigate(`/Details/${project.project_id}`);
  };

  const doLogout = ({ redirect = true } = {}) => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
    if (axios?.defaults?.headers?.common) {
      delete axios.defaults.headers.common["Authorization"];
    }
    setQuery("");
    setSuggestions([]);
    setOpenSuggestions(false);
    setMenuOpen(false);
    setUserMenuOpen(false);
    if (redirect) navigate("/");
  };

  return (
    <header className="portal-header" ref={containerRef}>
      <div className="header-left">
        <button
          className="hamburger"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <IconMenu />
        </button>

        <div className="brand" onClick={() => navigate("/home")} role="button" tabIndex={0}>
          <img src={logo} alt="Nib logo" className="brand-logo" />
          <div className="brand-text">
            <div className="brand-title"></div>
            <div className="brand-sub">NIB Project Portal</div>
          </div>
        </div>
      </div>

      <div className="header-center">
        <div className="search-wrapper">
          <span className="search-icon" aria-hidden><IconSearch /></span>
          <input
            type="search"
            className="search-input"
            placeholder="Search projects by name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => { if (suggestions.length) setOpenSuggestions(true); }}
            aria-label="Search projects"
            autoComplete="off"
          />

          {openSuggestions && (
            <ul className="search-suggestions" role="listbox" aria-label="Search suggestions">
              {suggestions.map((s) => (
                <li key={s.project_id} role="option" className="suggestion-item" onClick={() => onSelect(s)}>
                  <div className="suggestion-left">
                    <div className="suggestion-title">{s.pro_name}</div>
                    <div className="suggestion-sub">{s.pro_description ? s.pro_description.slice(0, 100) : "No description"}</div>
                  </div>
                  <div className="suggestion-right">
                    <span className={`status-badge ${String(s.status || "").toLowerCase()}`}>{s.status ? s.status : "—"}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className={`header-right ${menuOpen ? "open" : ""}`}>
        <nav className="nav-links" aria-label="Main navigation">
          <Link to="/home" className="nav-item">Home</Link>
          {role === "editor" && <Link to="/register" className="nav-item">Register</Link>}
          <Link to="/Maintenancepage" className="nav-item">Maintenance</Link>
        </nav>

        <div className="user-area">
          <button
            className="user-btn"
            aria-haspopup="true"
            aria-expanded={userMenuOpen}
            onClick={() => setUserMenuOpen((v) => !v)}
          >
            <div className="avatar" aria-hidden>{username ? username.charAt(0).toUpperCase() : "U"}</div>
            <div className="user-info">
              <div className="user-name">{username || "Guest"}</div>
              <div className="user-role">{role}</div>
            </div>
          </button>

          {userMenuOpen && (
            <div className="user-menu" role="menu">
              <button className="user-menu-item" onClick={() => { setUserMenuOpen(false); navigate("/profile"); }}>
                Profile
              </button>
              <button className="user-menu-item danger" onClick={() => doLogout({ redirect: true })}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
