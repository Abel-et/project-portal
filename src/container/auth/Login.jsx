// src/container/auth/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../../container/auth/auth.css"; // path to css below
import logo from "../images/LOGO-removebg-preview.png"; // put your logo at src/assets/logo.png

const Login = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter username and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", { username: username.trim(), password });
      const { token, role, username: uname } = res.data || {};
      if (!token) throw new Error("No token returned");

      // Save to localStorage and axios default
      localStorage.setItem("token", token);
      localStorage.setItem("role", role || "viewer");
      localStorage.setItem("username", uname || username.trim());
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      navigate("/home");
    } catch (err) {
      console.error("Login error:", err);
      const msg =
        err.response?.data?.error ||
        err.response?.statusText ||
        err.message ||
        "Login failed — check credentials or server";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--elevated" role="region" aria-labelledby="signin-title">
        <div className="brand">
          <img src={logo} alt="NIB logo" className="brand-logo" />
          <div className="brand-text">
            <h1 id="signin-title">NIB Project Portal</h1>
            <p className="brand-lead">Project Management · Development</p>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleLogin} noValidate>
          <div className="field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="user name"
              autoComplete="username"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-row">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password"
                autoComplete="current-password"
                required
                aria-describedby="login-error"
              />
              <button
                type="button"
                className="btn-icon"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>

          <div aria-live="polite" id="login-error" className="form-error" role={error ? "alert" : undefined}>
            {error || "\u00A0"}
          </div>

          <div className="auth-actions">
            {/* <button
              type="button"
              className="btn btn-ghost"
              onClick={() => navigate("/signup")}
              disabled={loading}
              aria-disabled={loading}
            >
              Create viewer account
            </button> */}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              aria-disabled={loading}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>

        <div className="auth-footer">
          <small>Nib International Bank — internal portal for Project Management & Development teams.</small>
        </div>
      </div>
    </div>
  );
};

export default Login;
