const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const mssql = require('mssql');
const pdfkit = require('pdfkit');

const app = express();
app.use(cors());
app.use(express.json());

// SQL Server config (adjust to your own)
const mssql = require('mssql');

const config = {
  server: 'DAVID-G15\\SQLEXPRESS',
  database: 'rit_survey', // your actual DB name
  options: {
    encrypt: true,
    trustServerCertificate: true,
  },
  authentication: {
    type: 'ntlm',
    options: {
      domain: 'DAVID-G15',
      userName: 'david',    // your Windows login name
      password: ''          // leave empty for integrated security
    }
  }
};


// User Login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const pool = await mssql.connect(config);
    const result = await pool.request()
      .input('username', mssql.NVarChar, username)
      .query('SELECT * FROM Users WHERE username = @username');

    if (result.recordset.length === 0)
      return res.status(401).json({ message: 'Invalid username or password' });

    const user = result.recordset[0];
    const match = await bcrypt.compare(password, user.passwordHash.toString('utf8'));
    if (!match) return res.status(401).json({ message: 'Invalid username or password' });

    res.json({ username: user.username, role: user.role, token: 'fake-jwt-token' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all employee statuses (Admin)
app.get('/api/admin/status', async (req, res) => {
  try {
    const pool = await mssql.connect(config);
    const users = await pool.request()
      .query("SELECT id, username, role FROM Users WHERE role != 'admin'");
    const workLogs = await pool.request()
      .query(`
        SELECT userId, taskDate, completed 
        FROM WorkLogs 
        WHERE taskDate >= DATEADD(day, -30, GETDATE())`);

    // Aggregate task completion status by user
    const statusMap = {};
    users.recordset.forEach(u => statusMap[u.id] = { username: u.username, role: u.role, completedLast30Days: false });
    workLogs.recordset.forEach(wl => {
      if (wl.completed) statusMap[wl.userId].completedLast30Days = true;
    });

    res.json(Object.values(statusMap));
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit work log & form data for employee
app.post('/api/employee/:id/worklog', async (req, res) => {
  const userId = req.params.id;
  const { tasksCompleted = [], formData, date } = req.body; // date: YYYY-MM-DD

  try {
    const pool = await mssql.connect(config);

    // Log tasks as completed
    for (const taskId of tasksCompleted) {
      await pool.request()
        .input('userId', mssql.Int, userId)
        .input('taskId', mssql.Int, taskId)
        .input('taskDate', mssql.Date, date)
        .input('completed', mssql.Bit, true)
        .query(`
          IF EXISTS(SELECT 1 FROM WorkLogs WHERE userId=@userId AND taskId=@taskId AND taskDate=@taskDate)
            UPDATE WorkLogs SET completed=@completed WHERE userId=@userId AND taskId=@taskId AND taskDate=@taskDate
          ELSE
            INSERT INTO WorkLogs(userId, taskId, taskDate, completed) VALUES (@userId, @taskId, @taskDate, @completed)
        `);
    }

    // Insert or update form data per employee role
    // You can check user's role here and insert accordingly. Example for lifting/pumping:
    if('pumpingStatus' in formData) {
      // For Lifting/Pumping
      const { pumpingStatus, currentValue, pumpLeakage } = formData;
      await pool.request()
        .input('userId', mssql.Int, userId)
        .input('logDate', mssql.Date, date)
        .input('pumpingStatus', mssql.Bit, pumpingStatus ? 1 : 0)
        .input('currentValue', mssql.Int, currentValue)
        .input('pumpLeakage', mssql.Bit, pumpLeakage ? 1 : 0)
        .query(`
          IF EXISTS(SELECT 1 FROM PumpingData WHERE userId=@userId AND logDate=@logDate)
            UPDATE PumpingData SET pumpingStatus=@pumpingStatus, currentValue=@currentValue, pumpLeakage=@pumpLeakage WHERE userId=@userId AND logDate=@logDate
          ELSE
            INSERT INTO PumpingData(userId, logDate, pumpingStatus, currentValue, pumpLeakage) VALUES (@userId, @logDate, @pumpingStatus, @currentValue, @pumpLeakage)
        `);
    } else if ('BOD' in formData) {
      // For STP
      const { BOD, COD, inflow, outflow, chemicalStack, overallSafety } = formData;
      await pool.request()
        .input('userId', mssql.Int, userId)
        .input('logDate', mssql.Date, date)
        .input('BOD', mssql.Int, BOD)
        .input('COD', mssql.Int, COD)
        .input('inflow', mssql.Int, inflow)
        .input('outflow', mssql.Int, outflow)
        .input('chemicalStack', mssql.Bit, chemicalStack ? 1 : 0)
        .input('overallSafety', mssql.Bit, overallSafety ? 1 : 0)
        .query(`
          IF EXISTS(SELECT 1 FROM STPData WHERE userId=@userId AND logDate=@logDate)
            UPDATE STPData SET BOD=@BOD, COD=@COD, inflow=@inflow, outflow=@outflow, chemicalStack=@chemicalStack, overallSafety=@overallSafety WHERE userId=@userId AND logDate=@logDate
          ELSE
            INSERT INTO STPData(userId, logDate, BOD, COD, inflow, outflow, chemicalStack, overallSafety) VALUES (@userId, @logDate, @BOD, @COD, @inflow, @outflow, @chemicalStack, @overallSafety)
        `);
    }

    res.json({ message: 'Worklog and data saved successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Endpoint to generate PDF (simplified, only overview data example)
app.get('/api/admin/download-pdf/:days', async (req, res) => {
  const days = parseInt(req.params.days);
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);

  try {
    const pool = await mssql.connect(config);
    const logs = await pool.request()
      .input('dateFrom', mssql.Date, dateFrom)
      .query(`
        SELECT u.username, u.role, wl.taskDate, wl.completed, t.name AS taskName
        FROM WorkLogs wl
        JOIN Users u ON wl.userId = u.id
        JOIN Tasks t ON wl.taskId = t.id
        WHERE wl.taskDate >= @dateFrom
        ORDER BY wl.taskDate DESC`);

    // Create PDF with pdfkit
    const doc = new pdfkit();

    res.setHeader('Content-disposition', 'attachment; filename=report.pdf');
    res.setHeader('Content-type', 'application/pdf');
    doc.pipe(res);

    doc.fontSize(16).text(`Work Log Report - Last ${days} Days`, { align: 'center' });
    doc.moveDown();

    logs.recordset.forEach(log => {
      doc.fontSize(12).text(
        `${log.taskDate.toISOString().slice(0, 10)} - ${log.username} (${log.role}) - Task: ${log.taskName} - Completed: ${log.completed ? 'Yes' : 'No'}`
      );
    });

    doc.end();
  } catch (err) {
    res.status(500).json({ message: 'Error generating PDF' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
