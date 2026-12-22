const mongoose = require('mongoose');
module.exports = mongoose.model('Collaboration', new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  permission: { type: String, enum: ['view', 'edit'], required: true },
  lastActive: { type: Date, default: Date.now }
}));
