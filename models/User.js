const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: function() { return !this.googleId; } // Only required for local accounts
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true // Allows multiple users to have null googleId (local accounts)
  },
  provider: {
    type: String,
    enum: ['local', 'google'],
    default: 'local'
  },
  picture: {
    type: String,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  bio: { type: String, default: '' },
  university: { type: String, default: '' },
  targetGoal: { type: String, default: '' },
  githubUrl: { type: String, default: '' },
  preferences: {
    emailNotifications: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: true },
    animations: { type: Boolean, default: true }
  }
});

module.exports = mongoose.model('User', userSchema);
