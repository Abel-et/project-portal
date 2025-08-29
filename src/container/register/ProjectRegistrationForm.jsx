// src/container/Register/ProjectRegistrationForm.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import BackButton from "../../component/button";
import "./ProjectRegistrationForm.css";

const emptyForm = {
  projectName: "",
  createdby: "",
  projectDescription: "",
  ipAddress: "",
  deployments: [{ version: "", date: "", server: "", filePath: "" }],
  connectivity: [{
    protocol: "HTTPS",
    port: "443",
    sourceIp: "",
    destinationIp: "",
    status: true,
    description: ""
  }],
  maintenance: [{ date: "", performedBy: "", description: "", cause: "", solution: "" }],
  status: "Active",
};

const ProjectRegistrationForm = () => {
  const { id } = useParams(); // optional project id when editing
  const navigate = useNavigate();

  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Fetch existing project (if editing)
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    axios.get(`http://localhost:5000/api/projects/${id}/details`)
      .then(res => {
        const { project, deployments, connectivity, maintenance } = res.data;

        setFormData({
          projectName: project?.pro_name || "",
          createdby: project?.created_by || "",
          projectDescription: project?.pro_description || "",
          ipAddress: project?.ip_address || "",
          deployments: (deployments && deployments.length) ? deployments.map(d => ({
            version: d.version || "",
            date: d.deployment_date ? d.deployment_date.split("T")[0] : "",
            server: d.server_name || "",
            filePath: d.filepath || ""
          })) : [{ version: "", date: "", server: "", filePath: "" }],
          connectivity: (connectivity && connectivity.length) ? connectivity.map(c => ({
            protocol: c.protocol || "HTTPS",
            port: c.port ? String(c.port) : "443",
            sourceIp: c.source_ip || "",
            destinationIp: c.destination_ip || "",
            status: (c.con_status || "").toLowerCase() === "active",
            description: ""
          })) : [{
            protocol: "HTTPS",
            port: "443",
            sourceIp: "",
            destinationIp: "",
            status: true,
            description: ""
          }],
          maintenance: (maintenance && maintenance.length) ? maintenance.map(m => ({
            date: m.maintenance_date ? m.maintenance_date.split("T")[0] : "",
            performedBy: m.performed_by || "",
            description: m.cause || m.action || "",
            cause: m.cause || "",
            solution: m.action || ""
          })) : [{ date: "", performedBy: "", description: "", cause: "", solution: "" }],
          status: (project?.status || "active").toString().charAt(0).toUpperCase() + (project?.status || "active").toString().slice(1)
        });
      })
      .catch(err => {
        console.error("Failed to load project for edit:", err);
        setError("Failed to load project for editing.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Top-level change
  const handleTopChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Nested change
  const handleChange = (e, section, index, field) => {
    const { value, type, checked } = e.target;
    const newData = [...formData[section]];
    newData[index][field] = type === "checkbox" ? checked : value;
    setFormData({ ...formData, [section]: newData });
  };

  const handleAdd = (section, newItem) => {
    setFormData({ ...formData, [section]: [...formData[section], newItem] });
  };

  const handleRemove = (section, index) => {
    const updated = formData[section].filter((_, i) => i !== index);
    setFormData({ ...formData, [section]: updated });
  };

  const doCreate = async (payload) => {
    const res = await axios.post("http://localhost:5000/api/projects", payload);
    return res.data;
  };

  const doUpdateMain = async (projectId, projectPayload) => {
    // Update main project - backend should expose PUT /api/projects/:id
    const res = await axios.put(`http://localhost:5000/api/projects/${projectId}`, projectPayload);
    return res.data;
  };

  const doReplaceChildren = async (projectId, childrenPayload) => {
    // Optional endpoint: replace children in one transaction.
    // Add this on backend as POST /api/projects/:id/children or adjust to whatever you implement.
    // This call is optional — backend may not expose it. We attempt and ignore errors gracefully.
    return axios.post(`http://localhost:5000/api/projects/${projectId}/children`, childrenPayload);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    // Normalize payload shape expected by backend
    const payload = {
      projectName: formData.projectName,
      createdby: formData.createdby,
      projectDescription: formData.projectDescription,
      ipAddress: formData.ipAddress,
      status: formData.status.toLowerCase(), // 'active' | 'inactive'
      deployments: formData.deployments.map(d => ({
        version: d.version,
        date: d.date || null,
        server: d.server,
        filePath: d.filePath
      })),
      connectivity: formData.connectivity.map(c => ({
        protocol: c.protocol,
        port: c.port,
        sourceIp: c.sourceIp,
        destinationIp: c.destinationIp,
        status: c.status
      })),
      maintenance: formData.maintenance.map(m => ({
        date: m.date,
        performedBy: m.performedBy,
        description: m.description,
        cause: m.cause,
        solution: m.solution
      }))
    };

    try {
      if (!id) {
        // Create new
        const created = await doCreate(payload);
        alert("Project created ✅");
        // navigate to details for the new project (server returns project_id or created.project.project_id)
        const newId = created.project_id || created.project?.project_id || created.project?.project_id || created.project_id || created.project?.project_id;
        navigate(`/Details/${newId || created.project_id || created.project?.project_id || ""}`);
      } else {
        // Update existing project
        // 1) update main
        await doUpdateMain(id, {
          pro_name: payload.projectName,
          created_by: payload.createdby,
          pro_description: payload.projectDescription,
          ip_address: payload.ipAddress,
          status: payload.status
        });

        // 2) attempt to replace children (optional — requires backend endpoint)
        try {
          await doReplaceChildren(id, {
            deployments: payload.deployments,
            connectivity: payload.connectivity,
            maintenance: payload.maintenance
          });
        } catch (childErr) {
          // Non-fatal: child update endpoint may not be present.
          console.warn("Child update endpoint failed or missing. Main project updated. Child update error:", childErr?.response?.data || childErr.message || childErr);
        }

        alert("Project updated ✅");
        navigate(`/Details/${id}`);
      }
    } catch (err) {
      console.error("Save failed:", err);
      setError("Failed to save project. See console for details.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ textAlign: "center" }}>Loading...</p>;

  return (
    <form className="project-registration-form" onSubmit={handleSubmit}>
      <header className="form-header">
        <h1>{id ? "Edit Project" : "Register Project"}</h1>
        <div className="header-divider"></div>
      </header>

      {error && <div style={{ color: "red", marginBottom: 8 }}>{error}</div>}

      {/* Project Info */}
      <section className="form-section">
        <h2>Project Info</h2>
        <div className="input-group">
          <div className="form-row">
            <label>Project Name</label>
            <input type="text" name="projectName" value={formData.projectName} onChange={handleTopChange} required />
          </div>
          <div className="form-row">
            <label>Created By</label>
            <input type="text" name="createdby" value={formData.createdby} onChange={handleTopChange} required />
          </div>
          <div className="form-row">
            <label>IP Address</label>
            <input type="text" name="ipAddress" value={formData.ipAddress} onChange={handleTopChange}
              pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$" title="Enter a valid IP address" required />
          </div>
          <div className="form-row">
            <label>Project Description</label>
            <textarea name="projectDescription" value={formData.projectDescription} onChange={handleTopChange} rows="4" required />
          </div>
          <div className="form-row">
            <label>Status</label>
            <select name="status" value={formData.status} onChange={handleTopChange} required>
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>
      </section>

      {/* Deployments */}
      <section className="form-section">
        <h2>Deployment</h2>
        {formData.deployments.map((deploy, idx) => (
          <div key={idx} className="input-group">
            <div className="form-grid">
              <div className="form-row">
                <label>Version</label>
                <input type="text" value={deploy.version} onChange={(e) => handleChange(e, "deployments", idx, "version")} />
              </div>
              <div className="form-row">
                <label>Date</label>
                <input type="date" value={deploy.date} onChange={(e) => handleChange(e, "deployments", idx, "date")} />
              </div>
            </div>
            <div className="form-row">
              <label>Server</label>
              <input type="text" value={deploy.server} onChange={(e) => handleChange(e, "deployments", idx, "server")} />
            </div>
            <div className="form-row">
              <label>File Path</label>
              <input type="text" value={deploy.filePath} onChange={(e) => handleChange(e, "deployments", idx, "filePath")} />
            </div>
            {formData.deployments.length > 1 && <button type="button" onClick={() => handleRemove("deployments", idx)} className="remove-btn">Remove Deployment</button>}
          </div>
        ))}
        <button type="button" className="add-btn" onClick={() => handleAdd("deployments", { version: "", date: "", server: "", filePath: "" })}>+ Add Deployment</button>
      </section>

      {/* Connectivity */}
      <section className="form-section">
        <h2>Connectivity</h2>
        {formData.connectivity.map((conn, idx) => (
          <div key={idx} className="input-group">
            <div className="form-grid">
              <div className="form-row">
                <label>Protocol</label>
                <select value={conn.protocol} onChange={(e) => handleChange(e, "connectivity", idx, "protocol")}>
                  <option>HTTP</option><option>HTTPS</option><option>FTP</option><option>SFTP</option><option>SSH</option><option>TCP</option><option>UDP</option>
                </select>
              </div>
              <div className="form-row">
                <label>Port</label>
                <input type="text" value={conn.port} onChange={(e) => handleChange(e, "connectivity", idx, "port")} pattern="\d+" />
              </div>
              <div className="form-row">
                <label>Source IP</label>
                <input type="text" value={conn.sourceIp} onChange={(e) => handleChange(e, "connectivity", idx, "sourceIp")} />
              </div>
              <div className="form-row">
                <label>Destination IP</label>
                <input type="text" value={conn.destinationIp || ""} onChange={(e) => handleChange(e, "connectivity", idx, "destinationIp")} />
              </div>
            </div>

            <div className="form-row toggle-row">
              <label>Status</label>
              <label className="switch">
                <input type="checkbox" checked={conn.status} onChange={(e) => handleChange(e, "connectivity", idx, "status")} />
                <span className="slider"></span>
              </label>
              <span className="toggle-label">{conn.status ? "Active" : "Inactive"}</span>
            </div>

            <div className="form-row">
              <label>Description</label>
              <textarea value={conn.description} onChange={(e) => handleChange(e, "connectivity", idx, "description")} />
            </div>

            {formData.connectivity.length > 1 && <button type="button" onClick={() => handleRemove("connectivity", idx)} className="remove-btn">Remove Connectivity</button>}
          </div>
        ))}
        <button type="button" className="add-btn" onClick={() => handleAdd("connectivity", { protocol: "HTTPS", port: "443", sourceIp: "", destinationIp: "", status: true, description: "" })}>+ Add Connectivity</button>
      </section>

      {/* Maintenance */}
      <section className="form-section">
        <h2>Maintenance</h2>
        {formData.maintenance.map((m, idx) => (
          <div key={idx} className="input-group">
            <div className="form-grid">
              <div className="form-row">
                <label>Date</label>
                <input type="date" value={m.date} onChange={(e) => handleChange(e, "maintenance", idx, "date")} />
              </div>
              <div className="form-row">
                <label>Performed By</label>
                <input type="text" value={m.performedBy} onChange={(e) => handleChange(e, "maintenance", idx, "performedBy")} />
              </div>
            </div>
            <div className="form-row">
              <label>Description</label>
              <textarea value={m.description} onChange={(e) => handleChange(e, "maintenance", idx, "description")} />
            </div>
            <div className="form-row">
              <label>Cause</label>
              <textarea value={m.cause} onChange={(e) => handleChange(e, "maintenance", idx, "cause")} />
            </div>
            <div className="form-row">
              <label>Solution</label>
              <textarea value={m.solution} onChange={(e) => handleChange(e, "maintenance", idx, "solution")} />
            </div>
            {formData.maintenance.length > 1 && <button type="button" onClick={() => handleRemove("maintenance", idx)} className="remove-btn">Remove Maintenance</button>}
          </div>
        ))}
        <button type="button" className="add-btn" onClick={() => handleAdd("maintenance", { date: "", performedBy: "", description: "", cause: "", solution: "" })}>+ Add Maintenance</button>
      </section>

      <div className="form-actions">
        <button type="button" className="reset-btn" onClick={() => setFormData(emptyForm)}>Reset Form</button>
        <button type="submit" className="submit-btn" disabled={saving}>{saving ? "Saving..." : (id ? "Save Changes" : "Register Project")}</button>
      </div>

      <BackButton />
    </form>
  );
};

export default ProjectRegistrationForm;
