import React, { useState } from "react";
import { useParams } from "react-router-dom";
import LogoutButton from "./LogoutButton";

function PumpingEmpForm() {
  const { id } = useParams();
  const userId = id;

  const [pumpingStatus, setPumpingStatus] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [pumpLeakage, setPumpLeakage] = useState(false);
  const [tasks, setTasks] = useState({ task1: false, task2: false, task3: false });
  const [message, setMessage] = useState("");

  const handleTaskChange = (e) => {
    setTasks({
      ...tasks,
      [e.target.name]: e.target.checked,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const tasksCompleted = Object.entries(tasks)
      .filter(([_, checked]) => checked)
      .map(([task]) => parseInt(task.replace('task', '')));
    const formData = {
      pumping_status: pumpingStatus === 'Yes',
      current_value: currentValue && !isNaN(parseInt(currentValue)) ? parseInt(currentValue) : 0,
      pump_leakage: pumpLeakage,
    };
    try {
      const response = await fetch(`http://localhost:5000/api/employee/${userId}/worklog`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasksCompleted,
          formData,
          date: new Date().toISOString().slice(0, 10),
        }),
      });
      if (response.ok) {
        setMessage('Submitted successfully');
      } else {
        setMessage('Submission failed');
      }
    } catch {
      setMessage('Error connecting to server');
    }
  };

  return (
    <div style={styles.bg}>
      <LogoutButton />
      <div style={styles.centerBox}>
        <form onSubmit={handleSubmit} style={styles.card}>
          <h2 style={styles.heading}>Pumping Employee Form</h2>

          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Pumping Status:</label>
            <select
              value={pumpingStatus}
              onChange={e => setPumpingStatus(e.target.value)}
              required
              style={styles.inputSelect}
            >
              <option value="">Select</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>

          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Current Value:</label>
            <input
              type="number"
              value={currentValue}
              onChange={e => setCurrentValue(e.target.value)}
              required
              min={0}
              style={styles.input}
            />
          </div>

          <div style={styles.groupRow}>
            <label style={styles.labelRow}>Pump Leakage:</label>
            <input
              type="checkbox"
              checked={pumpLeakage}
              onChange={e => setPumpLeakage(e.target.checked)}
              style={styles.checkbox}
            />
          </div>

          {/* Tasks label above the list of checkboxes */}
          <div style={styles.groupCol}>
            <label style={{ ...styles.labelRow, marginBottom: 8, textAlign: "left" }}>Tasks:</label>
            <div style={{ display: "flex", gap: 18, marginLeft: 0 }}>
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

          <button type="submit" style={styles.button}>Submit</button>
          <p
            style={{
              marginTop: 18,
              color: message === "Submitted successfully" ? "#1cc88a" : "#f44336",
              fontWeight: 500,
              textAlign: "center",
            }}
          >
            {message}
          </p>
        </form>
      </div>
    </div>
  );
}

const styles = {
  bg: {
    minHeight: "100vh",
    width: "100vw",
    background: "linear-gradient(135deg, #e3ebf7 0%, #f9faff 100%)",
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
    padding: "32px 28px 24px 28px",
    borderRadius: "20px",
    maxWidth: "410px",
    minWidth: "300px",
    width: "98vw",
    boxShadow: "0 6px 32px rgba(80,118,255,0.11)",
    color: "#232f3e",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    fontFamily: "Segoe UI, Tahoma, Geneva, Verdana, sans-serif",
    marginTop: 22,
  },
  heading: {
    marginBottom: 32,
    color: "#4e73df",
    fontWeight: 800,
    textAlign: "center",
    fontSize: "1.55rem",
    letterSpacing: ".6px",
  },
  groupRow: {
    display: "flex",
    alignItems: "center",
    marginBottom: 24,
  },
  groupCol: {
    display: "flex",
    flexDirection: "column",
    marginBottom: 24,
  },
  labelRow: {
    minWidth: 130,
    fontWeight: 600,
    fontSize: 15,
    letterSpacing: ".4px",
    marginRight: 10,
    textAlign: "right",
  },
  input: {
    flex: 1,
    padding: "10px 13px",
    borderRadius: 8,
    border: "1.6px solid #b7c8ff",
    background: "#f7faff",
    color: "#232f3e",
    fontSize: 15,
    outline: "none",
    transition: "border-color 0.19s",
  },
  inputSelect: {
    flex: 1,
    padding: "10px 13px",
    borderRadius: 8,
    border: "1.6px solid #b7c8ff",
    background: "#f7faff",
    color: "#232f3e",
    fontSize: 15,
    outline: "none",
    transition: "border-color 0.19s",
    maxWidth: "160px",
  },
  checkbox: {
    transform: "scale(1.4)",
    marginLeft: 2,
  },
  taskLabel: {
    fontWeight: 500,
    fontSize: 14,
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  taskCheckbox: {
    marginRight: 5,
    transform: "scale(1.1)",
    accentColor: "#23272f",
  },
  button: {
    backgroundColor: "#4e73df",
    color: "#fff",
    borderRadius: 8,
    border: "none",
    padding: "12px 0",
    fontWeight: "bold",
    fontSize: "16px",
    boxShadow: "0 2px 8px rgba(78,115,223,0.15)",
    cursor: "pointer",
    marginTop: 6,
    width: "100%",
    letterSpacing: ".2px",
  },
};

export default PumpingEmpForm;
