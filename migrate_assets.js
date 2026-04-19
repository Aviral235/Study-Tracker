const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Topic = require('./models/Topic');
const Asset = require('./models/Asset');

dotenv.config();

async function migrateAssetsToTopics() {
    console.log("📂 Starting Asset-to-Topic Migration...");
    
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("✅ Connected to MongoDB");

        const legacyAssets = await Asset.find({});
        console.log(`🔍 Found ${legacyAssets.length} legacy assets to migrate.`);

        let migratedCount = 0;
        let skippedCount = 0;

        for (const asset of legacyAssets) {
            try {
                // Check if this asset already exists as a topic (id check)
                const existingTopic = await Topic.findOne({ 
                    title: asset.title, 
                    userId: asset.userId, 
                    parentTopicId: asset.topic // In Asset model, 'topic' was the parent ID
                });

                if (existingTopic) {
                    console.log(`[SKIP] Asset "${asset.title}" already exists as a Topic node.`);
                    skippedCount++;
                    continue;
                }

                // Create new Topic node for this Asset
                const assetPayload = {
                    userId: asset.userId,
                    course: asset.course || asset.topicCourse,
                    parentTopicId: asset.topic,
                    title: asset.title,
                    status: 'To-Do',
                    assetType: asset.assetType || 'File',
                    url: asset.url || null,
                    fileUrl: asset.fileUrl || null,
                    content: asset.content || null,
                    createdAt: asset.createdAt,
                    updatedAt: asset.updatedAt
                };

                // FALLBACK: If userId is missing, try to get it from parent topic
                if (!assetPayload.userId) {
                    const parentTopic = await Topic.findById(asset.topic);
                    if (parentTopic) assetPayload.userId = parentTopic.userId;
                }

                // FINAL CHECK: If still no userId or course, we can't save as Topic
                if (!assetPayload.userId || !assetPayload.course) {
                    // Try to find course from the parent topic if missing
                    if (!assetPayload.course && asset.topic) {
                        const parentTopic = await Topic.findById(asset.topic);
                        if (parentTopic) assetPayload.course = parentTopic.course;
                    }
                    
                    if (!assetPayload.userId || !assetPayload.course) {
                        console.warn(`[WARN] Skipping Asset "${asset.title}" - Essential metadata (userId/course) missing.`);
                        skippedCount++;
                        continue;
                    }
                }

                const newTopic = new Topic(assetPayload);
                await newTopic.save();
                migratedCount++;
                console.log(`[MIGRATE] Moved "${asset.title}" -> Universal Topic Hierarchy`);
                
                // Optional: Cleanup moved asset if you want to be permanent
                // await Asset.findByIdAndDelete(asset._id);
            } catch (innerErr) {
                console.error(`[ERROR] Failed to migrate asset "${asset.title}":`, innerErr.message);
                skippedCount++;
            }
        }

        console.log(`\n🎉 Migration Summary:`);
        console.log(`✅ Migrated: ${migratedCount}`);
        console.log(`⏭️  Skipped:  ${skippedCount}`);
        console.log(`Total: ${legacyAssets.length}`);

        if (migratedCount > 0) {
            console.log("\n⚠️ NOTE: You can now safely delete the legacy 'Asset' collection if you wish.");
        }

    } catch (err) {
        console.error("❌ Migration Failed:", err.message);
    } finally {
        await mongoose.connection.close();
        process.exit();
    }
}

migrateAssetsToTopics();
