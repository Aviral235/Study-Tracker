const Course = require('../models/Course');
const Topic = require('../models/Topic');
 
exports.getCourses = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    const filter = { userId };
    if (req.query.track) filter.track = req.query.track;
    const courses = await Course.find(filter).populate('track', 'title color icon').sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.getCourseDetail = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    const course = await Course.findOne({ _id: req.params.id, userId }).populate('track', 'title color icon');
    if (!course) return res.status(404).json({ message: 'Course not found' });
 
    // Get all topics for this course (flat list)
    const topics = await Topic.find({ course: course._id, userId }).sort({ order: 1 });
 
    // Optimization: Build child counts and set leaf status
    const parentToChildrenCount = {};
    const parentToMasteredCount = {};
    topics.forEach(t => {
      if (t.parentTopicId) {
        const pidStr = t.parentTopicId.toString();
        parentToChildrenCount[pidStr] = (parentToChildrenCount[pidStr] || 0) + 1;
        if (t.status === 'Mastered') {
            parentToMasteredCount[pidStr] = (parentToMasteredCount[pidStr] || 0) + 1;
        }
      }
    });
 
    const enrichedTopics = topics.map((t) => {
        const topicObj = t.toObject();
        const tid = topicObj._id.toString();
        const totalCount = parentToChildrenCount[tid] || 0;
        const masteredCount = parentToMasteredCount[tid] || 0;
        const isLeaf = totalCount === 0;
 
        return { 
            ...topicObj, 
            isLeaf,
            progress: !isLeaf ? { completed: masteredCount, total: totalCount } : null
        };
    });
 
    // Build nested tree from flat list
    const tree = buildTopicTree(enrichedTopics);
 
    res.json({ course, topics: enrichedTopics, tree });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
function buildTopicTree(flatTopics) {
  const map = {};
  const roots = [];
 
  flatTopics.forEach(t => {
    map[t._id.toString()] = { ...t, children: [] };
  });
 
  flatTopics.forEach(t => {
    const node = map[t._id.toString()];
    if (t.parentTopicId && map[t.parentTopicId.toString()]) {
      map[t.parentTopicId.toString()].children.push(node);
    } else {
      roots.push(node);
    }
  });
 
  return roots;
}
 
exports.createCourse = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    const newCourse = new Course({
      userId,
      track: req.body.track,
      title: req.body.title,
      description: req.body.description,
      vaultSettings: req.body.vaultSettings || {}
    });
    const course = await newCourse.save();
    res.json(course);
  } catch (err) {
    res.status(500).send('Server error');
  }
};
 
exports.updateCourse = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    let course = await Course.findOne({ _id: req.params.id, userId });
    if (!course) return res.status(404).json({ message: 'Course not found' });
 
    Object.assign(course, req.body);
    if (req.body.vaultSettings) {
        course.vaultSettings = { ...course.vaultSettings, ...req.body.vaultSettings };
    }

    course = await course.save();
    res.json(course);
  } catch (err) {
    res.status(500).send('Server error');
  }
};
 
exports.deleteCourse = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    const course = await Course.findOne({ _id: req.params.id, userId });
    if (!course) return res.status(404).json({ message: 'Course not found' });
 
    // Unified cascade delete
    await Topic.deleteMany({ course: req.params.id, userId });
    await Course.findOneAndDelete({ _id: req.params.id, userId });
 
    res.json({ message: 'Course deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
};
