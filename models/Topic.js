const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  parentTopicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', default: null },
  title: { type: String, required: true },
  status: { type: String, enum: ['To-Do', 'In Progress', 'Mastered'], default: 'To-Do' },
  lastAccessed: { type: Date, default: Date.now },
  lastReviewedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  order: { type: Number, default: 0 },
  // Asset Fields (Integrated into Topic)
  assetType: { type: String, default: null },
  url: { type: String, default: null },
  fileUrl: { type: String, default: null },
  content: { type: String, default: null }
}, { timestamps: true });

topicSchema.index({ userId: 1, parentTopicId: 1 });
topicSchema.index({ parentTopicId: 1 });

module.exports = mongoose.model('Topic', topicSchema);
