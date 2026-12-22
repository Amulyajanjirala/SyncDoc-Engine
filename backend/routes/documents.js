const express = require('express');
const auth = require('../middleware/auth');
const Document = require('../models/Document');
const router = express.Router();
router.use(auth);

async function authorized(docId, userId) {
  const doc = await Document.findById(docId);
  if (!doc) return null;
  const collaborator = doc.collaborators.find(c => c.userId.toString() === userId.toString());
  if (doc.ownerId.toString() !== userId.toString() && !collaborator) return null;
  return { doc, canEdit: doc.ownerId.toString() === userId.toString() || collaborator?.permission === 'edit' };
}

router.get('/', async (req, res) => {
  const docs = await Document.find({ $or: [{ ownerId: req.user._id }, { 'collaborators.userId': req.user._id }] }).sort({ updatedAt: -1 });
  res.json(docs);
});

router.post('/', async (req, res) => {
  const doc = await Document.create({ title: (req.body.title || 'Untitled document').trim(), ownerId: req.user._id, content: req.body.content || '' });
  res.status(201).json(doc);
});

router.get('/:id', async (req, res) => {
  const access = await authorized(req.params.id, req.user._id);
  if (!access) return res.status(404).json({ message: 'Document not found or access denied' });
  res.json(access.doc);
});

router.put('/:id', async (req, res) => {
  const access = await authorized(req.params.id, req.user._id);
  if (!access) return res.status(404).json({ message: 'Document not found or access denied' });
  if (!access.canEdit) return res.status(403).json({ message: 'View-only document' });
  if (typeof req.body.title === 'string') access.doc.title = req.body.title;
  if (typeof req.body.content === 'string') access.doc.content = req.body.content;
  access.doc.updatedAt = new Date();
  await access.doc.save();
  res.json(access.doc);
});

router.delete('/:id', async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!doc) return res.status(404).json({ message: 'Document not found or access denied' });
  await doc.deleteOne();
  res.status(204).end();
});

module.exports = router;
