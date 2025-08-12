// BackButton.jsx
import React from "react";
import { useNavigate } from "react-router-dom";

const BackButton = ({ label = "Back", to = null }) => {
  const navigate = useNavigate();
    const handleClick = () => {
    if (to) {
      navigate(to); // go to the specific path
    } else if (window.history.length > 1) {
      navigate(-1); // go back in history
    } else {
      navigate("/"); // fallback
    }
  };


  const goBack = () => {
    navigate(-1); // Goes back to previous page
  };

  return (
    <button
     onClick={handleClick}
      style={{
        padding: "8px 16px",
        borderRadius: "6px",
        backgroundColor: "#613107",
        color: "#fff",
        border: "none",
        cursor: "pointer",
        maxWidth:"90px"
      }}
    >
      {label}
    </button>
  );
};

export default BackButton;
