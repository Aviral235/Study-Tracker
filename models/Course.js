const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  track: { type: mongoose.Schema.Types.ObjectId, ref: 'Track', default: null },
  title: { type: String, required: true },
  description: { type: String },
  vaultSettings: {
    coverImage: { type: String, default: '' },
    accentColor: { type: String, default: '#6c5ce7' },
    layout: { type: String, enum: ['default', 'compact', 'wide'], default: 'default' }
  },
  notes: [{
    title: { type: String, required: true },
    content: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now }
  }],
  progress: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
