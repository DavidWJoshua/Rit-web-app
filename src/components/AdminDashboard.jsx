import React, { useEffect, useState } from 'react';
import LogoutButton from "./LogoutButton";

const AdminDashboard = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [role, setRole] = useState('');  // Added role filter

  // Fetching Data Function
  const fetchData = async () => {
    setLoading(true);
    let url = 'http://localhost:5000/api/admin/employee_details';
    const params = [];
    if (startDate && endDate) {
      params.push(`start_date=${startDate}`);
      params.push(`end_date=${endDate}`);
    }
    if (role) {
      params.push(`role=${encodeURIComponent(role)}`);
    }
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch employee details');
      const result = await response.json();
      setData(result);
      setLoading(false);
    } catch (err) {
      setError(err.message || 'Error fetching data');
      setLoading(false);
    }
  };

  // Refetch on filter change
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, [startDate, endDate, role]);

  // Download PDF handler
  const handleDownloadPDF = async (days) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/download-pdf/${days}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/pdf' },
      });
      if (!response.ok) throw new Error('Failed to download PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `work_report_last_${days}_days.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert(`Error downloading PDF: ${err.message}`);
    }
  };

  // Reset filters
  const clearFilters = () => {
    setStartDate('');
    setEndDate('');
    setRole('');
  };

  if (loading) return <p style={{textAlign:"center", color:"gray"}}>Loading employee data...</p>;
  if (error) return <p style={{textAlign:"center", color:"red"}}>{error}</p>;

  return (
    <div className="admin-dashboard-bg">
      <LogoutButton />
      <div className="admin-dashboard-filter">
        <label>
          From: <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} max={endDate || ''} />
        </label>
        <label>
          To: <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} min={startDate || ''} />
        </label>
        {/* Role dropdown, note backend expects values like 'pumping emp' */}
        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value=''>All Roles</option>
          <option value='pumping_emp'>Pumping</option>
          <option value='lifting_emp'>Lifting</option>
          <option value='stp_emp'>STP</option>
          {/* Add more roles as needed */}
        </select>
        <button onClick={fetchData} className="filter-btn">Apply Filter</button>
        <button onClick={clearFilters} className="filter-btn-clear">Clear Filter</button>
      </div>
      <div className="admin-dashboard-center">
        <div className="admin-dashboard-card">
          <h1 className="dashboard-main-heading">Admin Dashboard</h1>
          <h2 className="dashboard-subheading">Employee Work Monitoring</h2>
          <div className="admin-dashboard-table-wrapper">
            <table className="admin-dashboard-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Date</th>
                  <th>Pumping Status</th>
                  <th>Current Value</th>
                  <th>Pump Leakage</th>
                  <th>BOD</th>
                  <th>COD</th>
                  <th>Inflow</th>
                  <th>Outflow</th>
                  <th>Chemical Stack</th>
                  <th>Overall Safety</th>
                  <th>Tasks Completed</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.length === 0 ? (
                  <tr><td colSpan="14" style={{ textAlign: "center" }}>No records found.</td></tr>
                ) : (
                  data.map((item, index) => (
                    <tr key={index}>
                      <td>{item.username}</td>
                      <td>{item.role.replace('_', ' ')}</td>
                      <td>{item.task_date}</td>
                      <td>{item.pumping_status ? 'Yes' : 'No'}</td>
                      <td>{item.current_value}</td>
                      <td>{item.pump_leakage ? 'Yes' : '0'}</td>
                      <td>{item.bod}</td>
                      <td>{item.cod}</td>
                      <td>{item.inflow}</td>
                      <td>{item.outflow}</td>
                      <td>{item.chemical_stack ? 'Yes' : 'No'}</td>
                      <td>{item.overall_safety ? 'Yes' : 'No'}</td>
                      <td>{item.completed_tasks ? item.completed_tasks.split(",").join(", ") : "None"}</td>
                      <td>
                        <span className={`badge ${item.status === 'Completed' ? 'badge-done' : 'badge-pending'}`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="admin-dashboard-download">
            <span>Download Report: </span>
            {[1, 7, 30].map(days => (
              <button key={days} onClick={() => handleDownloadPDF(days)} className="filter-btn">
                Last {days} Day{days > 1 ? 's' : ''}
              </button>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        .admin-dashboard-bg {
          min-height: 100vh;
          width: 100vw;
          background: linear-gradient(135deg, #e3ebf7 0%, #f9faff 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px 0;
        }
        .admin-dashboard-filter {
          margin-bottom: 20px;
          display: flex;
          gap: 12px;
          align-items: center;
          flex-wrap: wrap;
          justify-content: center;
        }
        .admin-dashboard-filter label {
          font-weight: 600;
          color: #495057;
        }
        .admin-dashboard-filter input[type="date"] {
          padding: 6px 10px;
          border-radius: 6px;
          border: 1px solid #ced4da;
          font-size: 15px;
        }
        .filter-btn, .filter-btn-clear {
          background-color: #4e73df;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 8px 14px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          transition: background-color 0.2s ease;
          white-space: nowrap;
        }
        .filter-btn-clear {
          background-color: #a0aec0;
        }
        .filter-btn:hover {
          background-color: #3451aa;
        }
        .filter-btn-clear:hover {
          background-color: #718096;
        }
        .admin-dashboard-center {
          width: 100vw;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .admin-dashboard-card {
          max-width: 95vw;
          background: white;
          border-radius: 22px;
          padding: 24px 20px;
          box-shadow: 0 6px 20px rgba(0,0,0,0.12);
          overflow-x: auto;
        }
        .dashboard-main-heading {
          font-size: 2rem;
          font-weight: 900;
          color: #1a202c;
          text-align: center;
          margin-bottom: 8px;
        }
        .dashboard-subheading {
          font-size: 1.3rem;
          font-weight: 700;
          color: #4a5568;
          text-align: center;
          margin-bottom: 20px;
        }
        .admin-dashboard-table-wrapper {
          overflow-x: auto;
          margin-bottom: 20px;
        }
        .admin-dashboard-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .admin-dashboard-table th,
        .admin-dashboard-table td {
          border: 1px solid #e2e8f0;
          padding: 8px 12px;
          text-align: center;
          color: #2d3748;
          vertical-align: middle;
          white-space: nowrap;
        }
        .admin-dashboard-table th {
          background-color: #4e73df;
          color: white;
          letter-spacing: 0.05em;
        }
        .admin-dashboard-table tr:nth-child(even) {
          background-color: #f7fafc;
        }
        .badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 12px;
          font-weight: 600;
          font-size: 13px;
        }
        .badge-done {
          background-color: #38a169;
          color: white;
        }
        .badge-pending {
          background-color: #e53e3e;
          color: white;
        }
        .admin-dashboard-download {
          text-align: center;
        }
        .admin-dashboard-download span {
          margin-right: 12px;
          font-weight: 600;
          color: #4a5568;
        }
        .admin-dashboard-download button {
          background-color: #4e73df;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 10px 18px;
          margin: 5px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          transition: background-color 0.2s ease;
        }
        .admin-dashboard-download button:hover {
          background-color: #3451aa;
        }
        @media (max-width: 900px) {
          .admin-dashboard-table th,
          .admin-dashboard-table td {
            padding: 6px 8px;
            font-size: 12px;
          }
          .admin-dashboard-filter {
            flex-direction: column;
            gap: 8px;
          }
        } 
      `}</style>
    </div>
  );
};

export default AdminDashboard;
