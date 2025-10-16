import React, { useState } from "react";
import { useParams } from "react-router-dom";
import LogoutButton from "./LogoutButton";

const STPEmpForm = () => {
  const { id } = useParams();
  const userId = id;

  const [bod, setBod] = useState("");
  const [cod, setCod] = useState("");
  const [inflow, setInflow] = useState("");
  const [outflow, setOutflow] = useState("");
  const [chemicalStack, setChemicalStack] = useState(false);
  const [overallSafety, setOverallSafety] = useState(false);
  const [tasks, setTasks] = useState({ task1: false, task2: false, task3: false });
  const [message, setMessage] = useState("");

  const handleTaskChange = (e) => {
    setTasks({ ...tasks, [e.target.name]: e.target.checked });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const tasksCompleted = Object.entries(tasks)
      .filter(([_, checked]) => checked)
      .map(([task]) => parseInt(task.replace("task", "")));

    const formData = {
      bod: bod ? parseInt(bod) : 0,
      cod: cod ? parseInt(cod) : 0,
      inflow: inflow ? parseInt(inflow) : 0,
      outflow: outflow ? parseInt(outflow) : 0,
      chemical_stack: chemicalStack,
      overall_safety: overallSafety,
    };

    try {
      const response = await fetch(`http://localhost:5000/api/employee/${userId}/worklog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasksCompleted, formData, date: new Date().toISOString().slice(0, 10) }),
      });
      if (response.ok) {
        setMessage("Submitted successfully");
      } else {
        setMessage("Submission failed");
      }
    } catch {
      setMessage("Error connecting to server");
    }
  };

  return (
    <div style={styles.bg}>
      <LogoutButton />
      <div style={styles.centerBox}>
        <form onSubmit={handleSubmit} style={styles.card}>
          <h2 style={styles.heading}>STP Employee Form</h2>

          {/* Input Row */}
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>BOD:</label>
            <input
              type="number"
              value={bod}
              onChange={(e) => setBod(e.target.value)}
              required
              style={styles.input}
              min={0}
            />
          </div>
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>COD:</label>
            <input
              type="number"
              value={cod}
              onChange={(e) => setCod(e.target.value)}
              required
              style={styles.input}
              min={0}
            />
          </div>
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Inflow:</label>
            <input
              type="number"
              value={inflow}
              onChange={(e) => setInflow(e.target.value)}
              required
              style={styles.input}
              min={0}
            />
          </div>
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Outflow:</label>
            <input
              type="number"
              value={outflow}
              onChange={(e) => setOutflow(e.target.value)}
              required
              style={styles.input}
              min={0}
            />
          </div>
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Chemical Stack:</label>
            <input
              type="checkbox"
              checked={chemicalStack}
              onChange={(e) => setChemicalStack(e.target.checked)}
              style={styles.checkbox}
            />
          </div>
          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Overall Safety:</label>
            <input
              type="checkbox"
              checked={overallSafety}
              onChange={(e) => setOverallSafety(e.target.checked)}
              style={styles.checkbox}
            />
          </div>
          <div style={styles.groupCol}>
            <label
              style={{
                ...styles.labelRow,
                marginBottom: 7,
                textAlign: "left",
                minWidth: "unset",
                marginRight: 0,
              }}
            >
              Tasks:
            </label>
            <div style={{ display: "flex", gap: 18 }}>
              {["task1", "task2", "task3"].map((task, idx) => (
                <label key={task} style={styles.taskLabel}>
                  <input
                    type="checkbox"
                    name={task}
                    checked={tasks[task]}
                    onChange={handleTaskChange}
                    style={styles.taskCheckbox}
                  />
                  Task {idx + 1}
                </label>
              ))}
            </div>
          </div>
          <button type="submit" style={styles.button}>
            Submit
          </button>
          {message && (
            <p
              style={{
                marginTop: 18,
                color: message === "Submitted successfully" ? "#1cc73c" : "#ff6b6b",
                fontWeight: "600",
                textAlign: "center",
              }}
            >
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

const styles = {
  bg: {
    minHeight: "100vh",
    width: "100vw",
    background: "linear-gradient(135deg, #e3ebf7 0%, #dbe6f6 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    position: "relative",
  },
  centerBox: {
    display: "flex",
    width: "100vw",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
  },
  card: {
    background: "#fff",
    padding: "32px 28px",
    borderRadius: "20px",
    maxWidth: 430,
    minWidth: 300,
    width: "98vw",
    boxShadow: "0 12px 30px rgba(80, 110, 230, 0.1)",
    color: "#232f3e",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    fontFamily: "Segoe UI, Tahoma, Geneva, Verdana, sans-serif",
    marginTop: 22,
  },
  heading: {
    fontWeight: "700",
    fontSize: "1.65rem",
    color: "#4154B8",
    marginBottom: 36,
    textAlign: "center",
  },
  groupRow: {
    display: "flex",
    alignItems: "center",
    marginBottom: 20,
    justifyContent: "flex-start",
  },
  groupCol: {
    display: "flex",
    flexDirection: "column",
    marginBottom: 24,
  },
  labelRow: {
    minWidth: 128,
    fontWeight: "600",
    fontSize: 15,
    letterSpacing: "0.5px",
    marginRight: 18,
    textAlign: "right",
    flexShrink: 0,
  },
  input: {
    width: "220px",
    padding: "10px 14px",
    borderRadius: 8,
    border: "1.6px solid #b7c8eb",
    background: "#f6faff",
    color: "#232f3e",
    fontSize: 15,
    outline: "none",
    transition: "border-color 0.2s",
  },
  checkbox: {
    marginLeft: 6,
    transform: "scale(1.25)",
  },
  taskLabel: {
    display: "flex",
    alignItems: "center",
    fontWeight: "500",
    fontSize: 14,
    gap: 6,
  },
  taskCheckbox: {
    accentColor: "#4154B8",
    transform: "scale(1.1)",
  },
  button: {
    marginTop: 20,
    backgroundColor: "#4154B8",
    border: "none",
    borderRadius: 8,
    padding: "14px 0",
    color: "#fff",
    fontWeight: 700,
    fontSize: "16px",
    cursor: "pointer",
    boxShadow: "0 8px 20px rgba(65, 84, 184, 0.28)",
  },
};

export default STPEmpForm;
