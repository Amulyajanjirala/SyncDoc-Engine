const mongoose = require('mongoose');
const Document = require('../models/Document');

async function getAuthorizedDocument(documentId, userId) {
  if (!mongoose.isValidObjectId(documentId)) return null;
  const document = await Document.findById(documentId);
  if (!document) return null;

  const isOwner = document.ownerId.toString() === userId.toString();
  const collaborator = document.collaborators.find(
    entry => entry.userId.toString() === userId.toString()
  );
  if (!isOwner && !collaborator) return null;

  return {
    document,
    canEdit: isOwner || collaborator?.permission === 'edit',
  };
}

exports.listDocuments = async (req, res) => {
  const documents = await Document.find({
    $or: [{ ownerId: req.user._id }, { 'collaborators.userId': req.user._id }],
  }).sort({ updatedAt: -1 });
  res.json(documents);
};

exports.createDocument = async (req, res) => {
  const title = typeof req.body?.title === 'string' && req.body.title.trim()
    ? req.body.title.trim()
    : 'Untitled document';
  const content = typeof req.body?.content === 'string' ? req.body.content : '';
  const document = await Document.create({ title, content, ownerId: req.user._id });
  res.status(201).json(document);
};

exports.getDocument = async (req, res) => {
  const access = await getAuthorizedDocument(req.params.id, req.user._id);
  if (!access) return res.status(404).json({ message: 'Document not found or access denied' });
  res.json(access.document);
};

exports.updateDocument = async (req, res) => {
  const access = await getAuthorizedDocument(req.params.id, req.user._id);
  if (!access) return res.status(404).json({ message: 'Document not found or access denied' });
  if (!access.canEdit) return res.status(403).json({ message: 'View-only document' });

  if (typeof req.body?.title === 'string') access.document.title = req.body.title.trim() || 'Untitled document';
  if (typeof req.body?.content === 'string') access.document.content = req.body.content;
  await access.document.save();
  res.json(access.document);
};

exports.deleteDocument = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Document not found or access denied' });
  }
  const document = await Document.findOne({ _id: req.params.id, ownerId: req.user._id });
  if (!document) return res.status(404).json({ message: 'Document not found or access denied' });
  await document.deleteOne();
  res.status(204).end();
};
