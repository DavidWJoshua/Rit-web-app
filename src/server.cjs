const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const PDFDocument = require('pdfkit');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  user: 'postgres',
  password: 'david123*',
  host: 'localhost',
  port: 5432,
  database: 'rit_survey'
});

// USER LOGIN
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query(
      'SELECT id, username, password_hash, role FROM users WHERE username = $1',
      [username]
    );
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }
    const user = result.rows[0];
    if (password !== user.password_hash) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }
    res.json({ userId: user.id, username: user.username, role: user.role });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ADMIN DASHBOARD: get employee status for last 30 days
app.get('/api/admin/status', async (req, res) => {
  try {
    const usersRes = await pool.query("SELECT id, username, role FROM users WHERE role != 'admin'");
    const logsRes = await pool.query(
      "SELECT user_id, task_date, completed FROM worklogs WHERE created_at >= (CURRENT_DATE - INTERVAL '30 days')"
    );
    const users = usersRes.rows;
    const logs = logsRes.rows;
    const statusMap = {};
    users.forEach(u => {
      statusMap[u.id] = {
        username: u.username,
        role: u.role,
        completedLast30Days: false,
        userId: u.id,
      };
    });
    logs.forEach(l => {
      if (l.completed) statusMap[l.user_id].completedLast30Days = true;
    });
    res.json(Object.values(statusMap));
  } catch (err) {
    console.error('Admin status error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// EMPLOYEE FORM SUBMISSION (UPSERT)
app.post('/api/employee/:userId/worklog', async (req, res) => {
  const userId = parseInt(req.params.userId);
  const { tasksCompleted = [], formData, date } = req.body;
  try {
    // Upsert worklogs for each task
    for (const taskId of tasksCompleted) {
      await pool.query(
        `INSERT INTO worklogs (user_id, task_id, task_date, completed, created_at)
         VALUES ($1, $2, $3, true, NOW())
         ON CONFLICT (user_id, task_id, task_date) DO UPDATE SET completed=true, created_at=NOW()`,
        [userId, taskId, date]
      );
    }
    // Upsert pumping data
    if (
      formData &&
      Object.prototype.hasOwnProperty.call(formData, 'pumping_status') &&
      Object.prototype.hasOwnProperty.call(formData, 'current_value')
    ) {
      const currentVal = Number(formData.current_value);
      if (!Number.isNaN(currentVal)) {
        await pool.query(
          `INSERT INTO pumping_data (user_id, log_date, pumping_status, current_value, pump_leakage)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (user_id, log_date) DO UPDATE SET pumping_status=$3, current_value=$4, pump_leakage=$5`,
          [userId, date, !!formData.pumping_status, currentVal, !!formData.pump_leakage]
        );
      } else {
        console.warn(`Skipping pumping_data insert: invalid current_value for user ${userId}, date ${date}`);
      }
    }
    // Upsert stp data
    else if (formData && 'bod' in formData) {
      await pool.query(
        `INSERT INTO stp_data (user_id, log_date, bod, cod, inflow, outflow, chemical_stack, overall_safety)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (user_id, log_date) DO UPDATE SET bod=$3, cod=$4, inflow=$5, outflow=$6, chemical_stack=$7, overall_safety=$8`,
        [userId, date, formData.bod, formData.cod, formData.inflow, formData.outflow, !!formData.chemical_stack, !!formData.overall_safety]
      );
    }
    res.json({ message: 'Worklog and data saved successfully' });
  } catch (err) {
    console.error('Form submit error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PDF REPORT ENDPOINT
app.get('/api/admin/download-pdf/:days', async (req, res) => {
  try {
    const days = parseInt(req.params.days, 10) || 1;
    const logsRes = await pool.query(
      `SELECT u.username, u.role, w.task_id, w.completed, w.task_date, w.created_at
       FROM worklogs w
       JOIN users u ON w.user_id = u.id
       WHERE w.created_at >= (CURRENT_DATE - INTERVAL '${days} days')
       ORDER BY w.created_at DESC`
    );
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=work_report_last_${days}_days.pdf`);
    doc.pipe(res);
    doc.fontSize(16).text(`Work Report for Last ${days} Days`, { align: 'center' });
    doc.moveDown();
    if (logsRes.rows.length === 0) {
      doc.fontSize(12).text("No log entries found for this period.");
    } else {
      logsRes.rows.forEach((log, idx) => {
        doc.fontSize(12).text(
          `${idx + 1}. Username: ${log.username}, Role: ${log.role}, Task: ${log.task_id}, Completed: ${log.completed ? 'Yes' : 'No'}, Task Date: ${log.task_date}, Submitted: ${log.created_at}`
        );
      });
    }
    doc.end();
  } catch (err) {
    console.error('PDF generation error:', err);
    res.status(500).send('Failed to generate PDF report.');
  }
});

// ADMIN EMPLOYEE DETAILS with role filter, aggregated tasks and status
app.get('/api/admin/employee_details', async (req, res) => {
  const { start_date, end_date, role } = req.query;
  let dateFilter = '';
  let roleFilter = '';
  const params = [];

  if (start_date && end_date) {
    dateFilter = `AND w.task_date BETWEEN $1 AND $2`;
    params.push(start_date, end_date);
  } else {
    dateFilter = `AND w.task_date >= CURRENT_DATE - INTERVAL '30 days'`;
  }

  if (role) {
    roleFilter = `AND u.role = $${params.length + 1}`;
    params.push(role);
  }

  try {
    const query = `
      SELECT
        u.username,
        u.role,
        w.task_date,
        STRING_AGG(DISTINCT w.task_id::text, ',' ORDER BY w.task_id::text) AS completed_tasks,
        CASE
          WHEN COUNT(DISTINCT w.task_id) = 3 THEN 'Completed'
          ELSE 'Pending'
        END AS status
      FROM users u
      LEFT JOIN worklogs w ON u.id = w.user_id AND w.completed = true
      WHERE u.role != 'admin'
        AND w.task_date IS NOT NULL
        ${dateFilter}
        ${roleFilter}
      GROUP BY u.username, u.role, w.task_date
      ORDER BY u.username, w.task_date DESC
    `;

    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error('Error fetching employee details:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
