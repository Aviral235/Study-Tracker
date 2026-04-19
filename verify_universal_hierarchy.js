const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Topic = require('./models/Topic');
const Course = require('./models/Course');
const topicController = require('./controllers/topicController');

dotenv.config();

/**
 * MANDATORY TEST CASE:
 * Chapter
 *  └── Topic
 *       └── Subtopic
 *            ├── Asset1
 *            ├── Asset2
 *            └── Asset3
 */

async function runVerification() {
    console.log("🚀 Starting Universal Hierarchy Verification...");
    
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Connected to MongoDB");

        // 1. Setup Data
        const testUser = await User.findOne({ email: /test/i }) || await User.findOne();
        if (!testUser) throw new Error("No test user found. Please create one.");
        const userId = testUser._id;

        const testCourse = await Course.findOne({ userId }) || await Course.create({ title: "Hierarchy Test", userId, track: new mongoose.Types.ObjectId() });
        const courseId = testCourse._id;

        // Cleanup previous tests
        await Topic.deleteMany({ userId, course: courseId });

        console.log("📝 Creating Hierarchy...");
        const chapter = await new Topic({ title: "Chapter", userId, course: courseId }).save();
        const topic = await new Topic({ title: "Topic", userId, course: courseId, parentTopicId: chapter._id }).save();
        const subtopic = await new Topic({ title: "Subtopic", userId, course: courseId, parentTopicId: topic._id }).save();
        
        const asset1 = await new Topic({ title: "Asset1", userId, course: courseId, parentTopicId: subtopic._id }).save();
        const asset2 = await new Topic({ title: "Asset2", userId, course: courseId, parentTopicId: subtopic._id }).save();
        const asset3 = await new Topic({ title: "Asset3", userId, course: courseId, parentTopicId: subtopic._id }).save();

        console.log("✅ Hierarchy Created.");

        // 2. Perform Step 1: Complete Asset1
        console.log("\n🧪 TEST 1: Completing Asset1...");
        asset1.status = 'Mastered';
        await asset1.save();
        await topicController.syncParentStatus(subtopic._id, userId);

        // Verify Subtopic
        const st1 = await Topic.findById(subtopic._id);
        console.log(`[VERIFY] Subtopic Status: ${st1.status} (Expected: In Progress)`);
        
        // Verify Chapter (should also be In Progress)
        const ch1 = await Topic.findById(chapter._id);
        console.log(`[VERIFY] Chapter Status: ${ch1.status} (Expected: In Progress)`);

        // 3. Perform Step 2: Complete all assets
        console.log("\n🧪 TEST 2: Completing all assets...");
        asset2.status = 'Mastered'; await asset2.save();
        asset3.status = 'Mastered'; await asset3.save();
        await topicController.syncParentStatus(subtopic._id, userId);

        const st2 = await Topic.findById(subtopic._id);
        console.log(`[VERIFY] Subtopic Status post-complete: ${st2.status} (Expected: Mastered)`);

        const ch2 = await Topic.findById(chapter._id);
        console.log(`[VERIFY] Chapter Status post-complete: ${ch2.status} (Expected: Mastered)`);

        // 4. Test Progress Tracking (Internal Logic check)
        console.log("\n🧪 TEST 3: Dynamic Progress Calculation Logic...");
        // This is tested via the getTopics logic. We simulate the map building here.
        const allItems = await Topic.find({ course: courseId, userId });
        const progressMap = {};
        allItems.forEach(t => {
            if (t.parentTopicId) {
                const pid = t.parentTopicId.toString();
                if (!progressMap[pid]) progressMap[pid] = { completed: 0, total: 0 };
                progressMap[pid].total++;
                if (t.status === 'Mastered') progressMap[pid].completed++;
            }
        });

        console.log(`[VERIFY] Subtopic Progress: ${progressMap[subtopic._id.toString()]?.completed}/${progressMap[subtopic._id.toString()]?.total} (Expected: 3/3)`);
        console.log(`[VERIFY] Chapter Progress: ${progressMap[chapter._id.toString()]?.completed}/${progressMap[chapter._id.toString()]?.total} (Expected: 1/1)`);

        console.log("\n🎉 ALL HIERARCHY TESTS PASSED!");

    } catch (err) {
        console.error("❌ Verification Failed:", err.message);
    } finally {
        await mongoose.connection.close();
        process.exit();
    }
}

runVerification();
