const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const analyticsController = require('./analyticsController');
 
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
 
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
 
    let user = await User.findOne({ email: normalizedEmail });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }
 
    user = new User({
      name,
      email: normalizedEmail,
      password
    });
 
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    await user.save();
 
    const payload = { user: { id: user.id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
      if (err) throw err;
      res.status(201).json({ token, user: { name: user.name, email: user.email } });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
 
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(400).json({ message: 'Invalid Credentials' });
 
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid Credentials' });
 
    const payload = { user: { id: user.id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
      if (err) throw err;
      res.json({ token, user: { name: user.name, email: user.email, id: user.id } });
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.googleAuth = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: 'No Google token provided' });
 
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID
    });
 
    const { sub: googleId, email, name, picture, email_verified } = ticket.getPayload();
    const normalizedEmail = email.trim().toLowerCase();
 
    if (!email_verified) {
      return res.status(403).json({ message: 'Google email not verified' });
    }
 
    let user = await User.findOne({ email: normalizedEmail });
 
    if (user) {
      if (!user.googleId) {
        // Auto-link existing account
        user.googleId = googleId;
        user.provider = 'google';
        user.picture = picture;
        await user.save();
      } else if (user.googleId !== googleId) {
          return res.status(400).json({ message: 'Email linked to another Google ID' });
      }
    } else {
      // Provision discovery new account
      user = new User({
        name,
        email: normalizedEmail,
        googleId,
        provider: 'google',
        picture
      });
      await user.save();
    }
 
    const payload = { user: { id: user.id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' }, (err, jwtToken) => {
      if (err) throw err;
      res.json({ token: jwtToken, user: { name: user.name, email: user.email, picture: user.picture, id: user.id } });
    });
  } catch (err) {
    console.error('Google Auth Error:', err.message);
    res.status(401).json({ message: 'Authentication failed' });
  }
};
 
exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const Course = require('../models/Course');
    const Topic = require('../models/Topic');
    const Track = require('../models/Track');
    const Asset = require('../models/Asset');
    const UserModel = require('../models/User');
    const fs = require('fs').promises;
    const path = require('path');

    // Collect files referenced by Topics and Courses (uploads)
    const topics = await Topic.find({ userId }).lean();
    const courses = await Course.find({ userId }).lean();

    const filesToDelete = new Set();

    topics.forEach(t => {
      if (t.fileUrl && typeof t.fileUrl === 'string') {
        const m = t.fileUrl.match(/\/uploads\/(.+)$/);
        if (m && m[1]) filesToDelete.add(path.join(__dirname, '..', 'public', 'uploads', m[1]));
      }
    });

    courses.forEach(c => {
      if (c.vaultSettings && c.vaultSettings.coverImage) {
        const m = c.vaultSettings.coverImage.match(/\/uploads\/(.+)$/);
        if (m && m[1]) filesToDelete.add(path.join(__dirname, '..', 'public', 'uploads', m[1]));
      }
    });

    // Attempt to delete files (ignore missing/error)
    for (const filePath of filesToDelete) {
      try { await fs.unlink(filePath); } catch (e) { /* ignore */ }
    }

    // Delete DB records
    await Topic.deleteMany({ userId });
    await Course.deleteMany({ userId });
    await Track.deleteMany({ userId });
    // Asset model may be legacy; attempt removal if present
    try { await Asset.deleteMany({ userId }); } catch (e) { /* ignore */ }

    await UserModel.findByIdAndDelete(userId);

    res.json({ message: 'Account and user data deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};


// Existing profile/preferences logic preserved but streamlined
exports.getUserInfo = async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select('-password');
      if (!user) return res.status(404).json({ message: 'User not found' });
      res.json(user);
    } catch (err) { res.status(500).send('Server error'); }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    Object.assign(user, req.body);
    await user.save();
    res.json(user);
  } catch (err) { res.status(500).json({ message: 'Server error' }); }
};

exports.updatePreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.preferences = { ...user.preferences, ...req.body };
    user.markModified('preferences');
    await user.save();
    res.json({ message: 'Preferences updated', preferences: user.preferences });
  } catch (err) { res.status(500).json({ message: 'Failed to update' }); }
};
