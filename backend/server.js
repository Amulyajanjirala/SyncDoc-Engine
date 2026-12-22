require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const WebSocket = require('ws');
const Y = require('yjs');
const { setupWSConnection, setPersistence } = require('y-websocket/bin/utils');
const Document = require('./models/Document');

setPersistence({
  provider: null,
  bindState: async (docName, ydoc) => {
    const doc = await Document.findById(docName).select('yjsState');
    if (doc?.yjsState?.length) Y.applyUpdate(ydoc, doc.yjsState);
    let timer;
    ydoc.on('update', () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await Document.findByIdAndUpdate(docName, { yjsState: Buffer.from(Y.encodeStateAsUpdate(ydoc)), updatedAt: new Date() });
        } catch (error) { console.error('Failed to persist collaboration update:', error.message); }
      }, 750);
    });
  },
  writeState: async (docName, ydoc) => {
    await Document.findByIdAndUpdate(docName, { yjsState: Buffer.from(Y.encodeStateAsUpdate(ydoc)), updatedAt: new Date() });
  }
});

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/ai', require('./routes/ai'));
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(error.status || 500).json({ message: 'An unexpected server error occurred' });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ noServer: true });
wss.on('connection', (ws, req) => {
  const room = req.url.split('?')[0].replace(/^\//, '') || 'unknown';
  setupWSConnection(ws, req, { docName: room, gc: true });
});

server.on('upgrade', async (req, socket, head) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('token');
    const room = url.pathname.replace(/^\//, '');
    if (!token || !room) throw new Error('Missing token or room');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const doc = await Document.findById(room);
    if (!doc) throw new Error('Document not found');
    const allowed = doc.ownerId.toString() === payload.sub ||
      doc.collaborators.some(c => c.userId.toString() === payload.sub);
    if (!allowed) throw new Error('Document access denied');
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  } catch {
    socket.destroy();
  }
});

const port = process.env.PORT || 5000;
async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  await mongoose.connect(process.env.MONGODB_URI);
  server.listen(port, () => {
    console.log(`SyncDoc backend listening on port ${port}`);
    if (!process.env.NVIDIA_API_KEY) console.warn('NVIDIA_API_KEY is not configured; AI features will be unavailable');
  });
}

start().catch(error => { console.error(error.message); process.exit(1); });
