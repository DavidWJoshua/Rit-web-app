import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginMessage("");
    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (response.ok) {
        setLoginMessage(`Login successful! Role: ${data.role}`);
        if (data.role === "admin") {
          navigate("/admin-dashboard");
        } else if (data.role === "lifting_emp") {
          navigate(`/lifting-dashboard/${data.userId}`);
        } else if (data.role === "pumping_emp") {
          navigate(`/pumping-dashboard/${data.userId}`);
        } else if (data.role === "stp_emp") {
          navigate(`/stp-dashboard/${data.userId}`);
        } else {
          setLoginMessage("Unknown role, cannot redirect.");
        }
      } else {
        setLoginMessage(data.message || "Invalid username or password");
      }
    } catch (error) {
      setLoginMessage("Server error");
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.card}>
        <h1 style={{ marginBottom: 16, color: "#4e73df", fontWeight: "bold" }}>
          TO- DO LIST 
        </h1>
        <h2 style={{ marginBottom: 24, color: "#232f3e", fontWeight: "600" }}>
          Login
        </h2>
        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
            required
            autoComplete="username"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={styles.input}
            required
            autoComplete="current-password"
          />
          <button type="submit" style={styles.button}>
            Login
          </button>
        </form>
        {loginMessage && (
          <div
            style={{
              color: loginMessage.toLowerCase().includes("successful")
                ? "#1cc88a"
                : "#f44336",
              marginTop: 16,
              fontWeight: "600",
              textAlign: "center",
            }}
          >
            {loginMessage}
          </div>
        )}
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100vw",
    height: "100vh",
    background: "linear-gradient(135deg, #f3f6fb 0%, #dbe6f6 100%)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1002,
  },
  card: {
    backgroundColor: "#fff",
    padding: 32,
    borderRadius: 20,
    boxShadow: "0 12px 36px rgba(0, 0, 0, 0.1)",
    width: "100%",
    maxWidth: 360,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  form: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
  },
  input: {
    padding: "14px 16px",
    marginBottom: 16,
    border: "1.8px solid #d1d9eb",
    borderRadius: 8,
    fontSize: 16,
    outline: "none",
    transition: "border-color 0.2s",
    background: "#282828",
    color: "#fff",
  },
  button: {
    padding: "14px 16px",
    backgroundColor: "#4e73df",
    color: "#fff",
    fontWeight: "bold",
    border: "none",
    borderRadius: 8,
    fontSize: 18,
    cursor: "pointer",
    boxShadow: "0 6px 15px rgba(78,115,223,0.3)",
    transition: "background-color 0.3s",
  },
};

export default Login;
