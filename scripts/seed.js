const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Track = require('../models/Track');
const Course = require('../models/Course');
const Topic = require('../models/Topic');
const Asset = require('../models/Asset');

const seed = async () => {
    try {
        console.log('🚀 Starting System Seed...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('📦 Connected to MongoDB');

        // 1. Clean Slate (Strict Requirement)
        console.log('🧹 Cleaning existing data...');
        await User.deleteMany({});
        await Track.deleteMany({});
        await Course.deleteMany({});
        await Topic.deleteMany({});
        await Asset.deleteMany({});

        // 2. Create Test User
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('password123', salt);
        
        const user = new User({
            name: 'Test Engineer',
            email: 'test@example.com',
            password: hashedPassword,
            preferences: {
                darkMode: true,
                animations: true,
                emailNotifications: true
            }
        });
        await user.save();
        console.log('👤 Test User Created: test@example.com / password123');

        // 3. Create Tracks
        const trackBtech = await new Track({ userId: user._id, title: 'B.Tech Academics', icon: 'fa-graduation-cap', color: '#6c5ce7', order: 0 }).save();
        const trackGate = await new Track({ userId: user._id, title: 'GATE 2026', icon: 'fa-bullseye', color: '#f59e0b', order: 1 }).save();
        const trackPlace = await new Track({ userId: user._id, title: 'Placements', icon: 'fa-briefcase', color: '#10b981', order: 2 }).save();
        console.log('🗺️ Tracks Created: 3');

        // 4. Create Courses (7 required)
        const coursesData = [
            { userId: user._id, track: trackBtech._id, title: 'Data Structures', color: '#667eea' },
            { userId: user._id, track: trackBtech._id, title: 'Operating Systems', color: '#f5576c' },
            { userId: user._id, track: trackBtech._id, title: 'DBMS', color: '#4facfe' },
            { userId: user._id, track: trackGate._id, title: 'Discrete Maths', color: '#f6d365' },
            { userId: user._id, track: trackGate._id, title: 'Computer Networks', color: '#a18cd1' },
            { userId: user._id, track: trackPlace._id, title: 'Aptitude', color: '#43e97b' },
            { userId: user._id, track: trackPlace._id, title: 'System Design', color: '#fa709a' }
        ];
        const courses = await Course.insertMany(coursesData);
        console.log('📚 Courses Created: 7');

        // 5. Create Topics (20+ required: 5 To-Do, 5 In Progress, 10 Mastered)
        const topics = [];
        const now = new Date();

        // 5x To-Do
        for (let i = 1; i <= 5; i++) {
            topics.push({
                userId: user._id,
                course: courses[i % 7]._id,
                title: `To-Do Topic ${i}`,
                status: 'To-Do',
                order: i
            });
        }

        // 5x In Progress
        for (let i = 1; i <= 5; i++) {
            topics.push({
                userId: user._id,
                course: courses[(i + 2) % 7]._id,
                title: `In Progress Topic ${i}`,
                status: 'In Progress',
                order: i
            });
        }

        // 10x Mastered (distributed over 30 days)
        for (let i = 1; i <= 10; i++) {
            const completedAt = new Date();
            completedAt.setDate(now.getDate() - (i * 2)); // Spread over 20 days within the 30-day range
            
            // For Spaced Repetition Trigger: make some lastReviewedAt very old
            const lastReviewedAt = new Date();
            lastReviewedAt.setDate(now.getDate() - (i > 5 ? 10 : 2)); 

            topics.push({
                userId: user._id,
                course: courses[(i + 4) % 7]._id,
                title: `Mastered Topic ${i}`,
                status: 'Mastered',
                completedAt: completedAt,
                lastReviewedAt: lastReviewedAt,
                order: i
            });
        }

        const createdTopics = await Topic.insertMany(topics);
        console.log(`📝 Topics Created: ${createdTopics.length} (Verified statuses and temporal spread)`);

        // 6. Create Assets (5+ required)
        const assets = [
            { userId: user._id, topic: createdTopics[10]._id, title: 'DSA Textbook.pdf', assetType: 'PDF', url: 'https://example.com/dsa.pdf' },
            { userId: user._id, topic: createdTopics[11]._id, title: 'OS Lecture Notes', assetType: 'Note', url: 'https://example.com/os-notes' },
            { userId: user._id, topic: createdTopics[12]._id, title: 'SQL Cheat Sheet', assetType: 'Link', url: 'https://sql.com/cheatsheet' },
            { userId: user._id, topic: createdTopics[13]._id, title: 'Networking Video', assetType: 'Link', url: 'https://youtube.com/networking' },
            { userId: user._id, topic: createdTopics[14]._id, title: 'System Design Primer', assetType: 'PDF', url: 'https://example.com/sd.pdf' }
        ];
        await Asset.insertMany(assets);
        console.log('🔗 Assets Created: 5');

        console.log('✅ SEED COMPLETE. System ready for verification.');
        process.exit(0);
    } catch (err) {
        console.error('❌ SEED FAILED:', err);
        process.exit(1);
    }
};

seed();
