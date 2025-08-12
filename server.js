const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('bar_tab.db');

// Create tables
db.serialize(() => {
  // Users table for personal info
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    weight REAL NOT NULL,
    height REAL NOT NULL,
    sex TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Drinks table
  db.run(`CREATE TABLE IF NOT EXISTS drinks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    alcohol_percentage REAL NOT NULL,
    volume_ml REAL NOT NULL,
    price REAL NOT NULL,
    order_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Sessions table for tracking drinking sessions
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    end_time DATETIME,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);
});

// API Routes

// Get all drinks for a user
app.get('/api/drinks/:userId', (req, res) => {
  const userId = req.params.userId;
  db.all(
    'SELECT * FROM drinks WHERE user_id = ? ORDER BY order_time DESC',
    [userId],
    (err, rows) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json(rows);
    }
  );
});

// Add a new drink
app.post('/api/drinks', (req, res) => {
  const { name, type, alcohol_percentage, volume_ml, price, user_id } = req.body;
  
  db.run(
    'INSERT INTO drinks (name, type, alcohol_percentage, volume_ml, price, user_id) VALUES (?, ?, ?, ?, ?, ?)',
    [name, type, alcohol_percentage, volume_ml, price, user_id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

// Get all users
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users ORDER BY name', (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get user info
app.get('/api/users/:userId', (req, res) => {
  const userId = req.params.userId;
  db.get('SELECT * FROM users WHERE id = ?', [userId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(row);
  });
});

// Create or update user
app.post('/api/users', (req, res) => {
  const { id, name, weight, height, sex } = req.body;
  
  if (id) {
    // Update existing user
    db.run(
      'UPDATE users SET name = ?, weight = ?, height = ?, sex = ? WHERE id = ?',
      [name, weight, height, sex, id],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ id: id });
      }
    );
  } else {
    // Create new user
    db.run(
      'INSERT INTO users (name, weight, height, sex) VALUES (?, ?, ?, ?)',
      [name, weight, height, sex],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        res.json({ id: this.lastID });
      }
    );
  }
});

// Delete user
app.delete('/api/users/:userId', (req, res) => {
  const userId = req.params.userId;
  
  // First delete all drinks for this user
  db.run('DELETE FROM drinks WHERE user_id = ?', [userId], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    // Then delete the user
    db.run('DELETE FROM users WHERE id = ?', [userId], (err) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ success: true });
    });
  });
});

// Get total tab for a user
app.get('/api/tab/:userId', (req, res) => {
  const userId = req.params.userId;
  db.get(
    'SELECT SUM(price) as total FROM drinks WHERE user_id = ?',
    [userId],
    (err, row) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ total: row.total || 0 });
    }
  );
});

// Start a new session
app.post('/api/sessions', (req, res) => {
  const { user_id } = req.body;
  
  db.run(
    'INSERT INTO sessions (user_id) VALUES (?)',
    [user_id],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
