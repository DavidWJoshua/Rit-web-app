import React from "react";
import { useNavigate } from "react-router-dom";

const LogoutButton = () => {
  const navigate = useNavigate();
  const handleLogout = () => {
    navigate("/");
  };
  return (
    <button
      onClick={handleLogout}
      style={{
        position: "absolute",
        top: 24,
        right: 24,
        padding: "8px 16px",
        background: "#4e73df",
        color: "#fff",
        border: "none",
        borderRadius: 8,
        fontWeight: "bold",
        cursor: "pointer",
        fontSize: "16px",
        zIndex: 1000
      }}
    >
      Logout
    </button>
  );
};

export default LogoutButton;
