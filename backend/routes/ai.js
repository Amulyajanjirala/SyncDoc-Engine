const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Document = require('../models/Document');
const nvidia = require('../services/nvidiaService');
const router = express.Router();

router.use(auth);

const actionInstructions = {
  summarize: 'Summarize the document clearly and preserve its important details.',
  grammar: 'Correct grammar, spelling, punctuation, and awkward phrasing while preserving the author’s meaning.',
  rewrite: 'Rewrite the document to improve clarity, flow, and professional tone while preserving its meaning.',
  generate: 'Generate useful, relevant content that could be added to the document.',
  question: 'Answer the user’s question using only the supplied document context. Say clearly if the document does not contain enough information.',
};

router.post('/chat', async (req, res) => {
  const { message, action = 'question', documentId, documentText = '' } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'Message is required' });
  }
  if (!Object.hasOwn(actionInstructions, action)) {
    return res.status(400).json({ message: 'Invalid AI action' });
  }

  if (documentId) {
    if (!mongoose.isValidObjectId(documentId)) {
      return res.status(400).json({ message: 'Invalid document ID' });
    }
    const document = await Document.findById(documentId);
    if (!document) return res.status(404).json({ message: 'Document not found' });
    const allowed = document.ownerId.toString() === req.user._id.toString()
      || document.collaborators.some(entry => entry.userId.toString() === req.user._id.toString());
    if (!allowed) return res.status(404).json({ message: 'Document not found or access denied' });
  }

  try {
    const cleanText = String(documentText).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 12000);
    const reply = await nvidia.chat([
      {
        role: 'system',
        content: 'You are SyncDoc Assistant, a precise professional writing assistant. Follow the requested action and do not invent facts not present in the document.',
      },
      {
        role: 'user',
        content: `Task: ${actionInstructions[action]}\n\nDocument context:\n${cleanText || '(No document text supplied)'}\n\nUser request:\n${message.trim()}`,
      },
    ]);
    res.json({ success: true, action, reply });
  } catch (error) {
    res.status(error.statusCode || 502).json({ success: false, message: error.message });
  }
});

module.exports = router;
