require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const trackRoutes = require('./routes/tracks');
const courseRoutes = require('./routes/courses');
const topicRoutes = require('./routes/topics');
const assetRoutes = require('./routes/assets');
const analyticsRoutes = require('./routes/analytics');
const plannerRoutes = require('./routes/planner');
const libraryRoutes = require('./routes/library');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// 📝 REQUEST DIAGNOSTIC LOGGER (MANDATORY FOR DEBUGGING)
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// 1. Serving Static Files (Frontend) - MUST BE FIRST
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// 2. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tracks', trackRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/planner', plannerRoutes);
app.use('/api/library', libraryRoutes);

// 3. Fallback for SPA routing - MUST BE LAST
app.use((req, res, next) => {
    // Only handle GET requests that don't match previous routes
    if (req.method !== 'GET') return next();

    const isApi = req.url.startsWith('/api');
    const isAsset = /\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|otf|pdf|mp4|webm|ppt|pptx|doc|docx|xls|xlsx)$/i.test(req.url);

    if (isApi || isAsset) {
        return res.status(404).json({ error: isApi ? 'API Endpoint not found' : 'Static Asset not found' });
    }

    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB Connected Successfully');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB', err);
  });
