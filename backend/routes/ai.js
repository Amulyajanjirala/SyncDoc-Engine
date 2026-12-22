const express = require('express');
const auth = require('../middleware/auth');
const Document = require('../models/Document');
const nvidia = require('../services/nvidiaService');
const router = express.Router();
router.use(auth);

router.post('/chat', async (req, res) => {
  const { message, documentId, documentText = '' } = req.body;
  if (!message || typeof message !== 'string') return res.status(400).json({ message: 'Message is required' });
  if (documentId) {
    const doc = await Document.findById(documentId);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
  }
  try {
    const cleanText = String(documentText).replace(/<[^>]*>/g, ' ').slice(0, 12000);
    const reply = await nvidia.chat([
      { role: 'system', content: 'You are SyncDoc Assistant, a precise professional writing assistant. Help with the supplied document and clearly mention uncertainty.' },
      { role: 'user', content: `Document context:\n${cleanText || '(No document text supplied)'}\n\nUser request:\n${message}` }
    ]);
    res.json({ success: true, reply });
  } catch (error) {
    res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
});

module.exports = router;
