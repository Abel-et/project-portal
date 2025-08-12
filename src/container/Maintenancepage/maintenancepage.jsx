import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./maintenancepage.css"; // NIB Bank styling
import BackButton from "../../component/button";

const MaintenancePage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = () => {
    // Replace with your API call
    console.log("Searching maintenance history for:", searchTerm);
  };

  return (
    <div className="maintenance-container">
      <header className="maintenance-header">
   
        <h1>Maintenance History</h1>
      </header>

      <div className="search-section">
        <input
          type="text"
          placeholder="Search maintenance records..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <button className="search-btn" onClick={handleSearch}>Search</button>
      </div>

      <div className="history-section">
        {/* Replace with mapped history results */}
        <p className="placeholder">Search results will appear here...</p>
      </div>
      <BackButton></BackButton>
    </div>
  );
};

export default MaintenancePage;
