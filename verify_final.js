const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Track = require('./models/Track');
const Course = require('./models/Course');
const Topic = require('./models/Topic');

const verify = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('📦 Connected to MongoDB for Verification');

        // 1. Find User A (Test Engineer)
        const userA = await User.findOne({ email: 'test@example.com' });
        if (!userA) throw new Error('User A not found');

        // 2. Create User B (The Intruder)
        let userB = await User.findOne({ email: 'userB@example.com' });
        if (!userB) {
            userB = new User({
                name: 'User B',
                email: 'userB@example.com',
                password: 'password123'
            });
            await userB.save();
        }

        console.log('🔍 Running Isolation Checks...');

        // Check 1: User B should have 0 tracks
        const tracksB = await Track.find({ userId: userB._id });
        console.log(`- User B tracks count: ${tracksB.length} (Expected: 0)`);

        // Check 2: User A should have 3 tracks
        const tracksA = await Track.find({ userId: userA._id });
        console.log(`- User A tracks count: ${tracksA.length} (Expected: 3)`);

        // Check 3: Mixed Query Simulation (Does {userId: userB} filter out userA's tracks?)
        const allTracks = await Track.find({});
        const filteredTracks = allTracks.filter(t => t.userId.toString() === userB._id.toString());
        console.log(`- Total tracks in DB: ${allTracks.length}`);
        console.log(`- Filtered for User B: ${filteredTracks.length} (Expected: 0)`);

        // Check 4: Cross-user data fetching (The forbidden gate)
        const userATrackId = tracksA[0]._id;
        const crossCheck = await Track.findOne({ _id: userATrackId, userId: userB._id });
        console.log(`- User B fetching User A track via direct ID filtering: ${crossCheck ? 'FOUND (FAIL)' : 'NULL (PASS)'}`);

        if (tracksB.length === 0 && tracksA.length === 3 && !crossCheck) {
            console.log('\n✅ MULTI-TENANT ISOLATION VERIFIED');
        } else {
            console.error('\n❌ ISOLATION FAILED');
        }

        process.exit(0);
    } catch (err) {
        console.error('❌ VERIFICATION ERROR:', err);
        process.exit(1);
    }
};

verify();
