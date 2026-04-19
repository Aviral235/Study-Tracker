const mongoose = require('mongoose');

const trackSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  icon: { type: String, default: 'fa-layer-group' },
  color: { type: String, default: '#6c5ce7' },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Track', trackSchema);
