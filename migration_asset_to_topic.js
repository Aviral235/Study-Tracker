require('dotenv').config();
const mongoose = require('mongoose');
const Asset = require('./models/Asset');
const Topic = require('./models/Topic');

async function migrate() {
    try {
        console.log('🚀 Starting Asset to Topic migration...');
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        const assets = await Asset.find({});
        console.log(`📦 Found ${assets.length} assets to migrate.`);

        let successCount = 0;
        let failCount = 0;

        for (const asset of assets) {
            try {
                // Find parent topic to get course ID
                const parentTopic = await Topic.findById(asset.topic);
                if (!parentTopic) {
                    console.warn(`⚠️ Skipping asset "${asset.title}" (${asset._id}): Parent topic not found.`);
                    failCount++;
                    continue;
                }

                // Check if already migrated (optional safeguard)
                const existing = await Topic.findOne({
                    userId: asset.userId,
                    parentTopicId: asset.topic,
                    title: asset.title,
                    assetType: asset.assetType
                });

                if (existing) {
                    console.log(`ℹ️ Asset "${asset.title}" already exists as Topic. Skipping.`);
                    successCount++;
                    continue;
                }

                const uId = asset.userId || asset.user || (asset._doc && asset._doc.user) || 
                            parentTopic.userId || parentTopic.user || (parentTopic._doc && parentTopic._doc.user);

                const newTopicNode = new Topic({
                    userId: uId,
                    course: parentTopic.course,
                    parentTopicId: asset.topic,
                    title: asset.title,
                    status: 'To-Do', // Assets are leaf nodes, start as To-Do
                    assetType: asset.assetType,
                    url: asset.url,
                    fileUrl: asset.fileUrl,
                    content: asset.content,
                    order: asset.order || 0
                });

                await newTopicNode.save();
                successCount++;
                console.log(`✅ Migrated: ${asset.title}`);
            } catch (err) {
                console.error(`❌ Failed to migrate asset ${asset._id}:`, err.message);
                failCount++;
            }
        }

        console.log(`\n✨ Migration complete!`);
        console.log(`✅ Successfully migrated: ${successCount}`);
        console.log(`❌ Failed: ${failCount}`);

        process.exit(0);
    } catch (err) {
        console.error('💥 Migration script crashed:', err);
        process.exit(1);
    }
}

migrate();
