const Topic = require('../models/Topic');
const Course = require('../models/Course');
 
exports.getDailyPlanner = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    // Fetch all topics to identify leaves
    const allTopics = await Topic.find({ userId })
      .populate({
        path: 'course',
        select: 'title',
        populate: { path: 'vaultSettings', select: 'accentColor' }
      })
      .populate('parentTopicId', 'title')
      .lean();
 
    // Identify Leaf Nodes
    const leafTopics = allTopics.filter(t => {
        return !allTopics.some(child => child.parentTopicId && child.parentTopicId.toString() === t._id.toString());
    });
 
    const today = new Date();
    today.setHours(0,0,0,0);
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
 
    const plannerResponse = {
      todayFocus: [],
      reviewQueue: [],
      masteredToday: [],
      stats: {
        total: leafTopics.length,
        completedToday: 0,
        pending: 0
      }
    };
 
    leafTopics.forEach(topic => {
      // 1. Stats logic
      if (topic.status === 'Mastered') {
        if (topic.completedAt && new Date(topic.completedAt) >= today) {
          plannerResponse.stats.completedToday++;
          plannerResponse.masteredToday.push(topic);
        }
      } else {
        plannerResponse.stats.pending++;
      }
 
      // 2. Spaced Repetition Logic (Review Queue)
      if (topic.status === 'Mastered') {
        const lastRef = topic.lastReviewedAt ? new Date(topic.lastReviewedAt) : new Date(topic.createdAt);
        if (lastRef < sevenDaysAgo) {
          plannerResponse.reviewQueue.push({
            ...topic,
            priority: 'High'
          });
        }
      } 
      
      // 3. Today's Focus (Leaf Nodes in progress)
      if (topic.status === 'In Progress' || topic.status === 'To-Do') {
        plannerResponse.todayFocus.push({
          ...topic,
          priority: topic.status === 'In Progress' ? 'High' : 'Medium'
        });
      }
    });
 
    // Sort logic
    plannerResponse.todayFocus.sort((a, b) => {
        const priorities = { 'High': 1, 'Medium': 2, 'Low': 3 };
        return priorities[a.priority] - priorities[b.priority];
    });
 
    console.log(`✅ UNIFIED PLANNER API HIT for user: ${userId} | Focus: ${plannerResponse.todayFocus.length}`);
 
    res.json(plannerResponse);
  } catch (err) {
    console.error("❌ Planner API Error:", err);
    res.status(500).json({ error: err.message });
  }
};
