const mongoose = require('mongoose');
require('dotenv').config();
const Topic = require('./models/Topic');

async function debug() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const userId = '69e00a5f2289c243e7290628';
        
        console.log("Checking assets for user:", userId);
        
        const count = await Topic.countDocuments({ 
            userId: userId, 
            assetType: { $ne: null } 
        });
        
        console.log("Total Assets found:", count);
        
        const samples = await Topic.find({ 
            userId: userId, 
            assetType: { $ne: null } 
        }).limit(3);
        
        samples.forEach(s => {
            console.log(`- ${s.title} (Type: ${s.assetType}, Course: ${s.course})`);
        });
        
        process.exit(0);
    } catch (e) {
        console.error("Debug Error:", e);
        process.exit(1);
    }
}

debug();
