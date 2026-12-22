const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, default: 'Untitled document' },
  content: { type: String, default: '' },
  yjsState: { type: Buffer, default: null },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  collaborators: [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, permission: { type: String, enum: ['view', 'edit'], default: 'edit' } }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

documentSchema.pre('save', function () { this.updatedAt = new Date(); });

module.exports = mongoose.model('Document', documentSchema);
