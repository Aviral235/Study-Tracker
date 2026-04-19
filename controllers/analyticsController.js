const Topic = require('../models/Topic');
const Course = require('../models/Course');
const Track = require('../models/Track');
const mongoose = require('mongoose');

// Status Constants
const STATUS = {
  TODO: 'To-Do',
  IN_PROGRESS: 'In Progress',
  MASTERED: 'Mastered'
};

exports.getDashboardStats = async (req, res) => {
    try {
        const userId = req.user?.id || req.query.userId;
        if (!userId) return res.status(401).json({ message: 'User ID required' });

        let courseFilter = { userId };
        if (req.query.track) courseFilter.track = req.query.track;

        const courses = await Course.find(courseFilter);
        const courseIds = courses.map(c => c._id);
        
        const allTopics = await Topic.find({ userId, course: { $in: courseIds } });
        
        const leafTopics = allTopics.filter(t => {
            return !allTopics.some(child => child.parentTopicId && child.parentTopicId.toString() === t._id.toString());
        });

        let totalMastered = leafTopics.filter(t => t.status === STATUS.MASTERED).length;
        let totalInProgress = leafTopics.filter(t => t.status === STATUS.IN_PROGRESS).length;
        let totalToDo = leafTopics.filter(t => t.status === STATUS.TODO).length;
        let totalProgress = leafTopics.length > 0 ? Math.round((totalMastered / leafTopics.length) * 100) : 0;

        const statusCounts = {
            [STATUS.TODO]: totalToDo,
            [STATUS.IN_PROGRESS]: totalInProgress,
            [STATUS.MASTERED]: totalMastered
        };

        const courseProgressData = courses.map(c => ({
            title: c.title,
            progress: c.progress,
            accentColor: c.vaultSettings ? c.vaultSettings.accentColor : '#6c5ce7'
        }));

        const recentTopics = leafTopics
            .sort((a, b) => (new Date(b.lastAccessed || 0)) - (new Date(a.lastAccessed || 0)))
            .slice(0, 4)
            .map(t => {
                const course = courses.find(c => c._id.toString() === t.course.toString());
                const parent = allTopics.find(pt => t.parentTopicId && pt._id.toString() === t.parentTopicId.toString());
                return { 
                    ...t.toObject(), 
                    course: { title: course?.title },
                    parentTopicId: parent ? { title: parent.title } : null
                };
            });

        res.json({
            coursesCount: courses.length,
            topicsCount: leafTopics.length,
            totalProgress,
            statusCounts,
            courseProgressData,
            recentTopics
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};

exports.seedInitialData = async (userId) => {
    const trackBtech = await new Track({ userId, title: 'B.Tech Academics', icon: 'fa-graduation-cap', color: '#667eea', order: 0 }).save();
    const trackGate = await new Track({ userId, title: 'GATE 2026', icon: 'fa-bullseye', color: '#f59e0b', order: 1 }).save();
    const trackPlace = await new Track({ userId, title: 'Placements', icon: 'fa-briefcase', color: '#10b981', order: 2 }).save();

    const dsaCourse = await new Course({
        userId, track: trackBtech._id, title: 'Data Structures & Algorithms',
        description: 'Core DSA concepts — arrays, trees, and graphs',
        vaultSettings: { accentColor: '#667eea' }
    }).save();

    const osCourse = await new Course({
        userId, track: trackBtech._id, title: 'Operating Systems',
        description: 'Process management and memory',
        vaultSettings: { accentColor: '#f5576c' }
    }).save();

    const arraysT = await new Topic({ userId, course: dsaCourse._id, title: 'Arrays & Strings', status: STATUS.IN_PROGRESS }).save();
    await new Topic({ userId, course: dsaCourse._id, parentTopicId: arraysT._id, title: 'GeeksforGeeks Guide', assetType: 'Web Link', url: 'https://www.geeksforgeeks.org/array-data-structure/', status: STATUS.MASTERED }).save();
    await new Topic({ userId, course: dsaCourse._id, parentTopicId: arraysT._id, title: 'LeetCode Problems', assetType: 'Web Link', url: 'https://leetcode.com/tag/array/', status: STATUS.TODO }).save();

    const graphsT = await new Topic({ userId, course: dsaCourse._id, title: 'Graphs', status: STATUS.IN_PROGRESS }).save();
    const spT = await new Topic({ userId, course: dsaCourse._id, parentTopicId: graphsT._id, title: 'Shortest Path', status: STATUS.IN_PROGRESS }).save();
    await new Topic({ userId, course: dsaCourse._id, parentTopicId: spT._id, title: "Dijkstra's Visualizer", assetType: 'Web Link', url: 'https://visualgo.net/en/sssp', status: STATUS.TODO }).save();

    const memT = await new Topic({ userId, course: osCourse._id, title: 'Memory Management', status: STATUS.IN_PROGRESS }).save();
    await new Topic({ userId, course: osCourse._id, parentTopicId: memT._id, title: 'Paging Lecture', assetType: 'Video Link', url: 'https://www.youtube.com/watch?v=OrM7nZcxXZU', status: STATUS.MASTERED }).save();

    await syncInitialHierarchy(userId);
};

async function syncInitialHierarchy(userId) {
    const topics = await Topic.find({ userId });
    for (const t of topics) {
        if (t.parentTopicId) {
            const sibs = await Topic.find({ parentTopicId: t.parentTopicId, userId });
            const allM = sibs.every(s => s.status === STATUS.MASTERED);
            const parentStatus = allM ? STATUS.MASTERED : STATUS.IN_PROGRESS;
            await Topic.findByIdAndUpdate(t.parentTopicId, { status: parentStatus });
        }
    }
}

exports.getAnalyticsSummary = async (req, res) => {
    try {
        const userId = req.user?.id || req.query.userId;
        if (!userId) return res.status(401).json({ message: 'User ID required' });

        const courses = await Course.find({ userId }).lean();
        const allTopics = await Topic.find({ userId });
        
        const leafTopics = allTopics.filter(t => {
            return !allTopics.some(child => child.parentTopicId && child.parentTopicId.toString() === t._id.toString());
        });

        const skillValues = courses.map(course => {
            const courseLeaves = leafTopics.filter(t => t.course.toString() === course._id.toString());
            const masteredCount = courseLeaves.filter(t => t.status === STATUS.MASTERED).length;
            return courseLeaves.length > 0 ? Math.round((masteredCount / courseLeaves.length) * 100) : 0;
        });

        const skillData = {
            labels: courses.map(c => c.title),
            values: skillValues
        };

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const dailyActivity = leafTopics
            .filter(t => t.status === STATUS.MASTERED && t.completedAt && new Date(t.completedAt) >= thirtyDaysAgo)
            .reduce((acc, t) => {
                const date = new Date(t.completedAt).toISOString().split('T')[0];
                acc[date] = (acc[date] || 0) + 1;
                return acc;
            }, {});

        const dailyActivityArray = Object.keys(dailyActivity).map(date => ({
            _id: date,
            count: dailyActivity[date]
        }));

        const masteredCount = leafTopics.filter(t => t.status === STATUS.MASTERED).length;

        res.json({
            skillData,
            dailyActivity: dailyActivityArray,
            totals: {
                totalTopics: leafTopics.length,
                masteredTopics: masteredCount,
                masteryRatio: leafTopics.length > 0 ? Math.round((masteredCount / leafTopics.length) * 100) : 0
            }
        });
    } catch (err) {
        console.error("❌ Analytics API Error:", err);
        res.status(500).json({ error: err.message });
    }
};

exports.migrateExistingUser = async (req, res) => {
    res.json({ message: 'Migration handled by system-wide script', status: 'deprecated' });
};
