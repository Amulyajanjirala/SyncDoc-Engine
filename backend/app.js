require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/ai', require('./routes/ai'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((error, req, res, next) => {
  if (error?.code === 11000) {
    return res.status(409).json({ message: 'A record with those details already exists' });
  }
  console.error(error.message);
  res.status(error.status || 500).json({ message: 'An unexpected server error occurred' });
});

module.exports = app;
