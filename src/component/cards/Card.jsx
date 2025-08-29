// src/component/cards/Card.jsx
import React from "react";
import { Link } from "react-router-dom";
import "./card.css";

const Card = ({ id, name, isActive, description }) => {
  return (
    <article className="card-body" aria-labelledby={`proj-${id}`}>
      <div className="card-top">
        <h3 id={`proj-${id}`} className="project-name">{name || "Untitled"}</h3>
        <div className={`status-pill ${isActive ? "active" : "inactive"}`}>
          {isActive ? "Active" : "Inactive"}
        </div>
      </div>

      <div className="description">
        <p></p>
      </div>

      <div className="card-actions">
        <Link className="btn " to={`/Details/${id}`}>View Details</Link>
    
      </div>
    </article>
  );
};

export default Card;
