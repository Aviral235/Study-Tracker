const Topic = require('../models/Topic');
 
exports.getLibraryAssets = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });

    // Fetch all Topics that have an asset attached (these are our unified assets)
    const topicAssets = await Topic.find({ 
        userId, 
        assetType: { $ne: null } 
    })
    .populate({
        path: 'course',
        select: 'title color'
    })
    .populate({
        path: 'parentTopicId',
        select: 'title'
    })
    .sort({ createdAt: -1 })
    .lean();
 
    const flattenedAssets = topicAssets.map(t => ({
        _id: t._id,
        title: t.title,
        type: t.assetType,
        link: t.url || t.fileUrl,
        topic: t.parentTopicId ? t.parentTopicId.title : 'Root Level',
        course: t.course ? t.course.title : 'No Course',
        courseColor: (t.course && t.course.vaultSettings) ? t.course.vaultSettings.accentColor : '#6c5ce7',
        createdAt: t.createdAt
    }));
 
    console.log(`✅ UNIFIED LIBRARY HIT for user: ${userId} | Found: ${flattenedAssets.length}`);
 
    res.json(flattenedAssets);
  } catch (err) {
    console.error("❌ Library API Error:", err);
    res.status(500).json({ error: 'Server Error during library asset fetch: ' + err.message });
  }
};
