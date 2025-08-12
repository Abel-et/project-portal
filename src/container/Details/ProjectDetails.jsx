import React from 'react';
import './ProjectDetails.css';
import BackButton from '../../component/button';

const ProjectDetails = () => {
  // Sample data - replace with your actual data source
  const projectData = {
    projectName: "Project Alpha",
    createdBy: "John Smith",
    createdDate: "2025-07-15",
    ipAddress: "10.240.138.25",
    deployment: {
      server: "AWS EC2 t3.large",
      version: "v2.3.1",
      filePath: "/var/www/project-alpha",
      date: "2025-07-20"
    },
    maintenanceHistory: [
      { id: 1, date: "2025-08-01", performedBy: "Sarah Johnson", action: "Security patch update" },
      { id: 2, date: "2025-07-25", performedBy: "Michael Chen", action: "Performance optimization" },
      { id: 3, date: "2025-07-10", performedBy: "Emily Rodriguez", action: "Database migration" }
    ],
    connectivity: [
      { id: 1, protocol: "HTTPS", port: "443", status: "Active" },
      { id: 2, protocol: "SSH", port: "22", status: "Active" },
      { id: 3, protocol: "FTP", port: "21", status: "Inactive" }
    ],
    description: "Project Alpha is a comprehensive solution for enterprise resource planning. It integrates inventory management, sales tracking, and financial reporting into a single platform. The project aims to streamline business operations and provide real-time analytics for decision makers."
  };

  return (
    <div className="project-details-container">
      <header className="form-header">
        <h1>{projectData.projectName}</h1>
        <div className="header-divider"></div>
      </header>

      <div className="project-info-section">
        <div className="info-card">
          <div className="info-item">
            <span className="info-label">Created By:</span>
            <span className="info-value">{projectData.createdBy}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Created Date:</span>
            <span className="info-value">{projectData.createdDate}</span>
          </div>
          <div className="info-item">
            <span className="info-label">IP Address:</span>
            <span className="info-value ip-address">{projectData.ipAddress}</span>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h2>Deployment</h2>
        <div className="input-group">
          <div className="form-grid">
            <div className="form-row">
              <label>Server</label>
              <div className="value-display">{projectData.deployment.server}</div>
            </div>
            <div className="form-row">
              <label>Version</label>
              <div className="value-display">{projectData.deployment.version}</div>
            </div>
            <div className="form-row">
              <label>Deployment Date</label>
              <div className="value-display">{projectData.deployment.date}</div>
            </div>
          </div>
          <div className="form-row">
            <label>File Path</label>
            <div className="value-display">{projectData.deployment.filePath}</div>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h2>Maintenance History</h2>
        <div className="input-group">
          <table className="maintenance-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Performed By</th>
                <th>Action</th>
                <th>Cause</th>
              </tr>
            </thead>
            <tbody>
              {projectData.maintenanceHistory.map(entry => (
                <tr key={entry.id}>
                  <td>{entry.date}</td>
                  <td>{entry.performedBy}</td>
                  <td>{entry.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="form-section">
        <h2>Connectivity</h2>
        <div className="input-group">
          <table className="connectivity-table">
            <thead>
              <tr>
                <th>Protocol</th>
                <th>Port</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {projectData.connectivity.map(conn => (
                <tr key={conn.id}>
                  <td>{conn.protocol}</td>
                  <td>{conn.port}</td>
                  <td>
                    <span className={`status-badge ${conn.status.toLowerCase()}`}>
                      {conn.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="form-section">
        <h2>Description</h2>
        <div className="input-group">
          <div className="form-row">
            <div className="description-content">
              {projectData.description}
            </div>
          </div>
        </div>
      </div>
      <BackButton/>
      <BackButton label='Edit'  to="/register"/>
    
    </div>
 
  );
};

export default ProjectDetails;