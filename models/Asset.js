const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', required: true },
  title: { type: String, required: true },
  assetType: { type: String, required: true },
  url: { type: String },
  fileUrl: { type: String },
  previewUrl: { type: String },
  content: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Asset', assetSchema);
