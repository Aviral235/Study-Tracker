require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs').promises;
const path = require('path');

async function run() {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI not set in .env');

    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    const User = require('../models/User');
    const Course = require('../models/Course');
    const Topic = require('../models/Topic');
    const Track = require('../models/Track');
    let Asset;
    try { Asset = require('../models/Asset'); } catch (e) { Asset = null; }

    const results = {};
    results.users = await User.deleteMany({});
    results.courses = await Course.deleteMany({});
    results.topics = await Topic.deleteMany({});
    results.tracks = await Track.deleteMany({});
    if (Asset) results.assets = await Asset.deleteMany({});

    // Remove uploaded files
    const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
    let removedFiles = 0;
    try {
      const files = await fs.readdir(uploadsDir);
      for (const f of files) {
        const full = path.join(uploadsDir, f);
        try { await fs.unlink(full); removedFiles++; } catch (e) { /* ignore per-file */ }
      }
    } catch (e) {
      // folder may not exist
    }

    console.log('Deletion summary:', {
      users: results.users?.deletedCount ?? 0,
      courses: results.courses?.deletedCount ?? 0,
      topics: results.topics?.deletedCount ?? 0,
      tracks: results.tracks?.deletedCount ?? 0,
      assets: results.assets?.deletedCount ?? 0,
      removedFiles
    });

    await mongoose.disconnect();
    console.log('Disconnected and finished.');
  } catch (err) {
    console.error('Error during wipe:', err);
    process.exitCode = 1;
  }
}

run();
