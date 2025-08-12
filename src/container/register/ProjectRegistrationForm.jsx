import React, { useState } from 'react';
import './ProjectRegistrationForm.css';
import BackButton from '../../component/button';

const ProjectRegistrationForm = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    projectName: '',
    createdby: '',
    projectDescription: '',
    ipAddress: '',
    deployment: {
      version: '',
      date: '',
      server: '',
      filePath: ''
    },
    connectivity: {
      protocol: 'HTTPS',
      port: '443',
      dataProtocol: 'JSON/REST',
      data: '',
      performedBy: '',
      sourceIp: '',
      destinationIp: ''
    },
    maintenance: {
      date: '',
      performedBy: ''
    },
    status: 'Active'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData({
        ...formData,
        [parent]: {
          ...formData[parent],
          [child]: value
        }
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form className="project-registration-form" onSubmit={handleSubmit}>
      <header className="form-header">
        <h1>Register Project</h1>
        <div className="header-divider"></div>
      </header>

      {/* Project Info Section */}
      <section className="form-section">
        <h2>Project Info</h2>
        <div className="input-group">
          <div className="form-row">
            <label>Project Name</label>
            <input
              type="text"
              name="projectName"
              value={formData.projectName}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-row">
            <label>Created By</label>
            <input
              type="text"
              name="createdby"
              value={formData.createdby}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-row">
            <label>IP Address</label>
            <input
              type="text"
              name="ipAddress"
              value={formData.ipAddress}
              onChange={handleChange}
              required
              pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$"
              title="Enter a valid IP address"
            />
          </div>
          <div className="form-row">
            <label>Project Description</label>
            <textarea
              name="projectDescription"
              value={formData.projectDescription}
              onChange={handleChange}
              rows="4"
              placeholder="Enter a brief description of the project..."
              required
            />
          </div>
        </div>
      </section>

      {/* Deployment Section */}
      <section className="form-section">
        <h2>Deployment</h2>
        <div className="input-group">
          <div className="form-grid">
            <div className="form-row">
              <label>Version</label>
              <input
                type="text"
                name="deployment.version"
                value={formData.deployment.version}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-row">
              <label>Date</label>
              <input
                type="date"
                name="deployment.date"
                value={formData.deployment.date}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          <div className="form-row">
            <label>Server</label>
            <input
              type="text"
              name="deployment.server"
              value={formData.deployment.server}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-row">
            <label>File Path</label>
            <input
              type="text"
              name="deployment.filePath"
              value={formData.deployment.filePath}
              onChange={handleChange}
              required
            />
          </div>
        </div>
      </section>

      {/* Connectivity Section - Updated with IPs */}
      <section className="form-section">
        <h2>Connectivity</h2>
        <div className="input-group">
          <div className="form-grid">
            <div className="form-row">
              <label>Protocol</label>
              <select
                name="connectivity.protocol"
                value={formData.connectivity.protocol}
                onChange={handleChange}
                required
              >
                <option>HTTP</option>
                <option>HTTPS</option>
                <option>FTP</option>
                <option>SFTP</option>
                <option>SSH</option>
                <option>TCP</option>
                <option>UDP</option>
              </select>
            </div>
            <div className="form-row">
              <label>Port</label>
              <input
                type="text"
                name="connectivity.port"
                value={formData.connectivity.port}
                onChange={handleChange}
                required
                pattern="\d+"
                title="Enter a valid port number"
              />
            </div>
            <div className="form-row">
              <label>Data Protocol</label>
              <select
                name="connectivity.dataProtocol"
                value={formData.connectivity.dataProtocol}
                onChange={handleChange}
                required
              >
                <option>JSON/REST</option>
                <option>XML/SOAP</option>
                <option>CSV</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          
          {/* Added Source/Destination IPs */}
          <div className="dual-column-section">
            <div className="form-column">
              <div className="form-row">
                <label>Source IP</label>
                <input
                  type="text"
                  name="connectivity.sourceIp"
                  value={formData.connectivity.sourceIp}
                  onChange={handleChange}
                  required
                  pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$"
                  title="Enter a valid IP address"
                />
              </div>
            </div>
            <div className="form-column">
              <div className="form-row">
                <label>Destination IP</label>
                <input
                  type="text"
                  name="connectivity.destinationIp"
                  value={formData.connectivity.destinationIp}
                  onChange={handleChange}
                  required
                  pattern="^([0-9]{1,3}\.){3}[0-9]{1,3}$"
                  title="Enter a valid IP address"
                />

              </div>
            </div>
          </div>
          
        
          </div>
         <h2>Status</h2>
        <div className="input-group">
          <div className="form-row">
            <label>Current Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              required
            >
              <option>Active</option>
              <option>Inactive</option>
             
            </select>
          </div>
        </div>
      </section>

      {/* Maintenance Section - Updated */}
      <section className="form-section">
        <h2>Maintenance</h2>
        <div className="input-group">
          <div className="form-grid">
            <div className="form-row">
              <label>Date</label>
              <input
                type="date"
                name="maintenance.date"
                value={formData.maintenance.date}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-row">
              <label>Performed By</label>
              <input
                type="text"
                name="maintenance.performedBy"
                value={formData.maintenance.performedBy}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>
      </section>

      {/* Status Section */}
      <section className="form-section">
      
      </section>

      <div className="form-actions">
        <button type="reset" className="reset-btn">Reset Form</button>
        <button type="submit" className="submit-btn">Register Project</button>
      </div>
      <BackButton/>  </form>
  );
};

export default ProjectRegistrationForm;