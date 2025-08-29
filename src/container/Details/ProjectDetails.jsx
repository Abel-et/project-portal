// src/pages/projects/ProjectDetails.jsx
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import BackButton from "../../component/button";
import "./ProjectDetails.css";

/** format for display (human) */
const formatDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleString();
};

/** convert ISO-ish or YYYY-MM-DD to YYYY-MM-DD (for <input type="date">) */
const dateToDateInput = (val) => {
  if (!val) return "";
  // If value already YYYY-MM-DD, return it.
  // If it is an ISO datetime, take the first 10 chars.
  return String(val).slice(0, 10);
};

/** safe deep clone */
const clone = (v) => JSON.parse(JSON.stringify(v || {}));

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [deployments, setDeployments] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [connectivity, setConnectivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  // snapshot for cancel / rollback
  const snapshotRef = useRef(null);

  const role = (localStorage.getItem("role") || "viewer").toLowerCase();
  const isEditor = role === "editor";

  // Set axios auth header if token present
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await axios.get(`http://localhost:5000/api/projects/${id}/details`);
        if (cancelled) return;

        const proj = res.data.project || null;
        // normalize arrays and convert date strings to date-input-friendly format
        const deps = (res.data.deployments || []).map((d) => ({
          deployment_id: d.deployment_id,
          server_name: d.server_name || "",
          version: d.version || "",
          deployment_date: dateToDateInput(d.deployment_date || d.date || ""),
          filepath: d.filepath || "",
        }));

        const maint = (res.data.maintenance || []).map((m) => {
          // action may be "description | solution" — split if present
          const action = m.action || "";
          const parts = typeof action === "string" ? action.split(" | ") : [];
          return {
            maintenance_id: m.maintenance_id,
            maintenance_date: dateToDateInput(m.maintenance_date || m.date || ""),
            performed_by: m.performed_by || "",
            cause: m.cause || "",
            description: (parts[0] || "").trim(),
            solution: (parts[1] || "").trim(),
            // keep combined action also (not necessary)
            action: m.action || "",
          };
        });

        const conns = (res.data.connectivity || []).map((c) => ({
          protocol: c.protocol || "",
          port: c.port ?? "",
          source_ip: c.source_ip || "",
          destination_ip: c.destination_ip || "",
          // con_status in DB = 'active'|'inactive'
          status: (c.con_status || "").toLowerCase() === "active",
        }));

        setProject(proj);
        setDeployments(deps);
        setMaintenance(maint);
        setConnectivity(conns);

        // set snapshot for cancel
        snapshotRef.current = {
          project: clone(proj),
          deployments: clone(deps),
          maintenance: clone(maint),
          connectivity: clone(conns),
        };
      } catch (err) {
        console.error("Load error:", err);
        setError("Failed to load project details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // === Edit helpers: add / update / remove rows ===
  // Deployments
  const addDeployment = () =>
    setDeployments((s) => [
      ...s,
      { deployment_id: null, server_name: "", version: "", deployment_date: "", filepath: "" },
    ]);
  const updateDeployment = (index, field, value) =>
    setDeployments((s) => s.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  const removeDeployment = (index) => setDeployments((s) => s.filter((_, i) => i !== index));

  // Maintenance
  const addMaintenance = () =>
    setMaintenance((s) => [
      ...s,
      { maintenance_id: null, maintenance_date: "", performed_by: "", cause: "", description: "", solution: "" },
    ]);
  const updateMaintenance = (index, field, value) =>
    setMaintenance((s) => s.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  const removeMaintenance = (index) => setMaintenance((s) => s.filter((_, i) => i !== index));

  // Connectivity
  const addConnectivity = () =>
    setConnectivity((s) => [
      ...s,
      { protocol: "", port: "", source_ip: "", destination_ip: "", status: true },
    ]);
  const updateConnectivity = (index, field, value) =>
    setConnectivity((s) => s.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  const removeConnectivity = (index) => setConnectivity((s) => s.filter((_, i) => i !== index));

  // Project field change
  const updateProjectField = (field, value) => setProject((p) => ({ ...p, [field]: value }));

  // === Build payloads for children endpoint (server expects specific property names) ===
  const buildChildrenPayload = () => {
    const deploymentsPayload = deployments.map((d) => ({
      version: d.version || null,
      date: d.deployment_date || null, // server uses 'date' in create/replace endpoints
      server: d.server_name || null,
      filePath: d.filepath || null,
    }));

    const maintenancePayload = maintenance.map((m) => ({
      date: m.maintenance_date || null,
      performedBy: m.performed_by || null,
      cause: m.cause || null,
      description: m.description || null,
      solution: m.solution || null,
    }));

    const connectivityPayload = connectivity.map((c) => ({
      protocol: c.protocol || null,
      port: c.port ? Number(c.port) : null,
      sourceIp: c.source_ip || null,
      destinationIp: c.destination_ip || null,
      status: Boolean(c.status), // server treats truthy as active
    }));

    return {
      deployments: deploymentsPayload,
      maintenance: maintenancePayload,
      connectivity: connectivityPayload,
    };
  };

  // === Save logic: robust sequence with rollback attempt ===
  const handleSave = async () => {
    if (!isEditor) {
      setMessage("You do not have permission to save.");
      return;
    }

    setSaving(true);
    setMessage("");
    // Save snapshot for rollback attempt if needed
    const beforeChildren = clone({
      deployments: snapshotRef.current?.deployments || [],
      maintenance: snapshotRef.current?.maintenance || [],
      connectivity: snapshotRef.current?.connectivity || [],
    });

    try {
      // 1) Replace children (deployments/maintenance/connectivity)
      const childrenPayload = buildChildrenPayload();
      await axios.post(`http://localhost:5000/api/projects/${id}/children`, childrenPayload);

      // 2) Update project main fields
      const projectPayload = {
        pro_name: project.pro_name || null,
        created_by: project.created_by || null,
        pro_description: project.pro_description || null,
        ip_address: project.ip_address || null,
        status: project.status || "active",
      };

      const res = await axios.put(`http://localhost:5000/api/projects/${id}`, projectPayload);

      // success -> update snapshot with the newest saved state
      snapshotRef.current = {
        project: clone(res.data.project || projectPayload),
        deployments: clone(deployments),
        maintenance: clone(maintenance),
        connectivity: clone(connectivity),
      };

      setProject((p) => (res.data.project ? res.data.project : p));
      setMessage("Changes saved");
      setEditMode(false);
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Save error:", err);
      // Attempt to rollback children to previous state if children changed but project update failed
      try {
        // rebuild previous children payload in server format
        const prevChildren = {
          deployments: (beforeChildren.deployments || []).map((d) => ({
            version: d.version || null,
            date: d.deployment_date || null,
            server: d.server_name || null,
            filePath: d.filepath || null,
          })),
          maintenance: (beforeChildren.maintenance || []).map((m) => ({
            date: m.maintenance_date || null,
            performedBy: m.performed_by || null,
            cause: m.cause || null,
            description: m.description || null,
            solution: m.solution || null,
          })),
          connectivity: (beforeChildren.connectivity || []).map((c) => ({
            protocol: c.protocol || null,
            port: c.port ? Number(c.port) : null,
            sourceIp: c.source_ip || null,
            destinationIp: c.destination_ip || null,
            status: Boolean(c.status),
          })),
        };
        // attempt to restore previous children
        await axios.post(`http://localhost:5000/api/projects/${id}/children`, prevChildren);
        setMessage("Save failed. Changes rolled back.");
      } catch (rollbackErr) {
        console.error("Rollback failed:", rollbackErr);
        setMessage("Save failed and rollback failed. See console.");
      }
    } finally {
      setSaving(false);
      // refresh the view data from server to ensure consistency
      try {
        const refresh = await axios.get(`http://localhost:5000/api/projects/${id}/details`);
        const proj = refresh.data.project || null;
        const deps = (refresh.data.deployments || []).map((d) => ({
          ...d,
          deployment_date: dateToDateInput(d.deployment_date || d.date || ""),
          server_name: d.server_name || "",
          filepath: d.filepath || "",
        }));
        const maint = (refresh.data.maintenance || []).map((m) => {
          const parts = (m.action || "").split(" | ");
          return {
            ...m,
            maintenance_date: dateToDateInput(m.maintenance_date || m.date || ""),
            performed_by: m.performed_by || "",
            cause: m.cause || "",
            description: (parts[0] || "").trim(),
            solution: (parts[1] || "").trim(),
          };
        });
        const conns = (refresh.data.connectivity || []).map((c) => ({
          protocol: c.protocol || "",
          port: c.port ?? "",
          source_ip: c.source_ip || "",
          destination_ip: c.destination_ip || "",
          status: (c.con_status || "").toLowerCase() === "active",
        }));

        setProject(proj);
        setDeployments(deps);
        setMaintenance(maint);
        setConnectivity(conns);
        snapshotRef.current = {
          project: clone(proj),
          deployments: clone(deps),
          maintenance: clone(maint),
          connectivity: clone(conns),
        };
      } catch (refreshErr) {
        console.warn("Refresh after save failed:", refreshErr);
      }
    }
  };

  const handleCancel = () => {
    // revert to snapshot
    const snap = snapshotRef.current;
    if (!snap) return;
    setProject(clone(snap.project));
    setDeployments(clone(snap.deployments));
    setMaintenance(clone(snap.maintenance));
    setConnectivity(clone(snap.connectivity));
    setEditMode(false);
    setMessage("Edits canceled");
    setTimeout(() => setMessage(""), 1800);
  };

  // Delete handler (kept simple)
  const handleDelete = async () => {
    if (!isEditor) {
      alert("You do not have permission to delete this project.");
      return;
    }
    if (!project) return;
    const ok = window.confirm(`Delete project "${project.pro_name}"? This removes related records.`);
    if (!ok) return;
    try {
      await axios.delete(`http://localhost:5000/api/projects/${id}`);
      navigate("/home");
    } catch (err) {
      console.error("Delete error:", err);
      alert("Delete failed. Check console.");
    }
  };

  if (loading) return <p className="center">Loading project...</p>;
  if (error) return <p className="center error">{error}</p>;
  if (!project) return <p className="center">Project not found</p>;

  return (
    <div className="project-details-container">
      <header className="project-header">
        <div>
          <h1 className="project-title">{project.pro_name}</h1>
          <div className="subtitle">Project ID: {project.project_id}</div>
        </div>

        <div className="header-actions">
          {message && <div className="save-message">{message}</div>}

          {isEditor ? (
            <>
              <button
                className={`btn ${editMode ? "btn-secondary" : "btn-primary"}`}
                onClick={() => {
                  // entering edit mode: keep current states as snapshot if none
                  if (!editMode && !snapshotRef.current) {
                    snapshotRef.current = {
                      project: clone(project),
                      deployments: clone(deployments),
                      maintenance: clone(maintenance),
                      connectivity: clone(connectivity),
                    };
                  }
                  setEditMode((v) => !v);
                }}
                aria-pressed={editMode}
              >
                {editMode ? "Close Editor" : "Edit"}
              </button>

              {editMode ? (
                <>
                  <button
                    className="btn btn-success"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={handleCancel}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button className="btn btn-danger" onClick={handleDelete}>
                  Delete Project
                </button>
              )}
            </>
          ) : (
            <div className="role-tag">Role: {role}</div>
          )}
        </div>
      </header>

      <section className="card project-core">
        <h2>Project Info</h2>
        {!editMode ? (
          <div className="project-view-grid">
            <div>
              <div className="label">Created By</div>
              <div className="value">{project.created_by || "—"}</div>
            </div>
            <div>
              <div className="label">IP Address</div>
              <div className="value">{project.ip_address || "—"}</div>
            </div>
            <div>
              <div className="label">Status</div>
              <div className="value">{project.status || "—"}</div>
            </div>
            <div className="description">
              <div className="label">Description</div>
              <div className="value">{project.pro_description || "—"}</div>
            </div>
          </div>
        ) : (
          <div className="project-edit-grid">
            <label>
              Project name
              <input value={project.pro_name || ""} onChange={(e) => updateProjectField("pro_name", e.target.value)} />
            </label>

            <label>
              Created by
              <input value={project.created_by || ""} onChange={(e) => updateProjectField("created_by", e.target.value)} />
            </label>

            <label>
              IP address
              <input value={project.ip_address || ""} onChange={(e) => updateProjectField("ip_address", e.target.value)} />
            </label>

            <label>
              Status
              <select value={project.status || "active"} onChange={(e) => updateProjectField("status", e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            <label className="full">
              Description
              <textarea value={project.pro_description || ""} onChange={(e) => updateProjectField("pro_description", e.target.value)} rows={4} />
            </label>
          </div>
        )}
      </section>

      {/* Deployments */}
      <section className="card">
        <h2>Deployments</h2>
        {!editMode ? (
          deployments.length === 0 ? (
            <div className="placeholder">No deployments recorded.</div>
          ) : (
            deployments.map((d, i) => (
              <div className="row-view" key={i}>
                <div className="rv-left">
                  <strong>{d.server_name || "—"}</strong> — {d.version || "—"}
                </div>
                <div className="rv-right">{formatDate(d.deployment_date)}</div>
                <div className="rv-sub">Path: {d.filepath || "—"}</div>
              </div>
            ))
          )
        ) : (
          <>
            {deployments.map((d, i) => (
              <div className="row-edit" key={i}>
                <input placeholder="Server name" value={d.server_name} onChange={(e) => updateDeployment(i, "server_name", e.target.value)} />
                <input placeholder="Version" value={d.version} onChange={(e) => updateDeployment(i, "version", e.target.value)} />
                <input type="date" value={d.deployment_date} onChange={(e) => updateDeployment(i, "deployment_date", e.target.value)} />
                <input placeholder="File path" value={d.filepath} onChange={(e) => updateDeployment(i, "filepath", e.target.value)} />
                <button className="btn small btn-danger" onClick={() => removeDeployment(i)}>Remove</button>
              </div>
            ))}
            <div style={{ marginTop: 8 }}>
              <button className="btn small btn-primary" onClick={addDeployment}>+ Add Deployment</button>
            </div>
          </>
        )}
      </section>

      {/* Maintenance */}
      <section className="card">
        <h2>Maintenance History</h2>
        {!editMode ? (
          maintenance.length === 0 ? (
            <div className="placeholder">No maintenance history.</div>
          ) : (
            <table className="maintenance-table">
              <thead>
                <tr><th>Date</th><th>Performed By</th><th>Cause</th><th>Action</th></tr>
              </thead>
              <tbody>
                {maintenance.map((m, i) => (
                  <tr key={i}>
                    <td>{formatDate(m.maintenance_date)}</td>
                    <td>{m.performed_by || "—"}</td>
                    <td>{m.cause || "—"}</td>
                    <td>{(m.description ? m.description : "") + (m.solution ? " | " + m.solution : "") || m.action || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : (
          <>
            {maintenance.map((m, i) => (
              <div className="row-edit" key={i}>
                <input type="date" value={m.maintenance_date} onChange={(e) => updateMaintenance(i, "maintenance_date", e.target.value)} />
                <input placeholder="Performed by" value={m.performed_by} onChange={(e) => updateMaintenance(i, "performed_by", e.target.value)} />
                <input placeholder="Cause" value={m.cause} onChange={(e) => updateMaintenance(i, "cause", e.target.value)} />
                <input placeholder="Description" value={m.description} onChange={(e) => updateMaintenance(i, "description", e.target.value)} />
                <input placeholder="Solution" value={m.solution} onChange={(e) => updateMaintenance(i, "solution", e.target.value)} />
                <button className="btn small btn-danger" onClick={() => removeMaintenance(i)}>Remove</button>
              </div>
            ))}
            <div style={{ marginTop: 8 }}>
              <button className="btn small btn-primary" onClick={addMaintenance}>+ Add Maintenance</button>
            </div>
          </>
        )}
      </section>

      {/* Connectivity */}
      <section className="card">
        <h2>Connectivity</h2>
        {!editMode ? (
          connectivity.length === 0 ? (
            <div className="placeholder">No connectivity records.</div>
          ) : (
            <table className="connectivity-table">
              <thead><tr><th>Protocol</th><th>Port</th><th>Source</th><th>Destination</th><th>Status</th></tr></thead>
              <tbody>
                {connectivity.map((c, i) => (
                  <tr key={i}>
                    <td>{c.protocol || "—"}</td>
                    <td>{c.port ?? "—"}</td>
                    <td>{c.source_ip || "—"}</td>
                    <td>{c.destination_ip || "—"}</td>
                    <td><span className={`status-badge ${c.status ? "active" : "inactive"}`}>{c.status ? "Active" : "Inactive"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : (
          <>
            {connectivity.map((c, i) => (
              <div className="row-edit" key={i}>
                <input placeholder="Protocol" value={c.protocol} onChange={(e) => updateConnectivity(i, "protocol", e.target.value)} />
                <input placeholder="Port" value={c.port} onChange={(e) => updateConnectivity(i, "port", e.target.value)} />
                <input placeholder="Source IP" value={c.source_ip} onChange={(e) => updateConnectivity(i, "source_ip", e.target.value)} />
                <input placeholder="Destination IP" value={c.destination_ip} onChange={(e) => updateConnectivity(i, "destination_ip", e.target.value)} />
                <select value={c.status ? "active" : "inactive"} onChange={(e) => updateConnectivity(i, "status", e.target.value === "active")}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <button className="btn small btn-danger" onClick={() => removeConnectivity(i)}>Remove</button>
              </div>
            ))}
            <div style={{ marginTop: 8 }}>
              <button className="btn small btn-primary" onClick={addConnectivity}>+ Add Connectivity</button>
            </div>
          </>
        )}
      </section>

      <div className="bottom-actions">
        <BackButton />
        {!editMode && isEditor && (
          <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit Project</button>
        )}
      </div>
    </div>
  );
};

export default ProjectDetails;
