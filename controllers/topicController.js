const Topic = require('../models/Topic');
const Course = require('../models/Course');
 
// Status Constants
const STATUS = {
  TODO: 'To-Do',
  IN_PROGRESS: 'In Progress',
  MASTERED: 'Mastered'
};
 
// Standardized exports for testing
exports.STATUS = STATUS;
exports.syncParentStatus = syncParentStatus;
 
/**
 * UNIVERSAL HIERARCHY SYNC (STRICT)
 * Rule: 
 *   Mastered: ALL children are Mastered
 *   In Progress: ANY child is In Progress or Mastered
 *   To-Do: ALL children are To-Do
 */
async function syncParentStatus(parentId, userId, depth = 0, visited = new Set()) {
  if (!parentId || depth > 10 || visited.has(parentId.toString())) {
    if (depth > 10) console.warn(`[SYNC] Max depth 10 reached for parent ${parentId}`);
    return; 
  }
  
  try {
    visited.add(parentId.toString());
    const siblings = await Topic.find({ parentTopicId: parentId, userId });
    
    if (siblings.length === 0) return; // Should not happen for a parent
 
    const parent = await Topic.findOne({ _id: parentId, userId });
    if (!parent) return;
 
    const allMastered = siblings.every(s => s.status === STATUS.MASTERED);
    const anyProgressOrMastery = siblings.some(s => s.status === STATUS.IN_PROGRESS || s.status === STATUS.MASTERED);
 
    let newStatus = STATUS.TODO;
    if (allMastered) {
      newStatus = STATUS.MASTERED;
    } else if (anyProgressOrMastery) {
      newStatus = STATUS.IN_PROGRESS;
    }
 
    if (parent.status !== newStatus) {
      console.log(`[SYNC] Updating parent ${parent.title} (${parentId}) status: ${parent.status} -> ${newStatus} (Depth: ${depth})`);
      parent.status = newStatus;
      parent.completedAt = (newStatus === STATUS.MASTERED) ? Date.now() : null;
      await parent.save();
 
      // Recursive call for higher levels
      if (parent.parentTopicId) {
        await syncParentStatus(parent.parentTopicId, userId, depth + 1, visited);
      }
    }
  } catch (err) {
    console.error(`[SYNC ERROR] Failed at depth ${depth} for parent ${parentId}:`, err.message);
  }
}
 
exports.getTopics = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    const filter = { userId };
    if (req.query.course) filter.course = req.query.course;

    const topics = await Topic.find(filter)
                              .populate('course', 'title')
                              .populate('parentTopicId', 'title')
                              .sort({ order: 1 });
 
    // Optimization: Build tree data in memory to calculate progress and leaf status
    // Each child MUST be treated independently.
    const parentToChildrenCount = {};
    const parentToMasteredCount = {};

    topics.forEach(t => {
      if (t.parentTopicId) {
        const pid = (t.parentTopicId._id || t.parentTopicId).toString();
        parentToChildrenCount[pid] = (parentToChildrenCount[pid] || 0) + 1;
        if (t.status === STATUS.MASTERED) {
            parentToMasteredCount[pid] = (parentToMasteredCount[pid] || 0) + 1;
        }
      }
    });

    const enrichedTopics = topics.map(t => {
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
 
    res.json(enrichedTopics);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.createTopic = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    const topicData = {
      userId,
      course: req.body.course,
      title: req.body.title,
      status: STATUS.TODO,
      assetType: req.body.assetType || null,
      url: req.body.url || null,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : (req.body.fileUrl || null),
      content: req.body.content || null,
      order: req.body.order || 0
    };
    if (req.body.parentTopicId) topicData.parentTopicId = req.body.parentTopicId;

    const newTopic = new Topic(topicData);
    const topic = await newTopic.save();
    
    if (topic.parentTopicId) await syncParentStatus(topic.parentTopicId, userId);
 
    await recalculateProgress(topic.course, userId);
    res.json(topic);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.updateTopic = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    let topic = await Topic.findOne({ _id: req.params.id, userId });
    if (!topic) return res.status(404).json({ message: 'Topic not found' });
 
    // BLOCK manual status updates for parents
    if (req.body.status && req.body.status !== topic.status) {
        const hasChildren = await Topic.exists({ parentTopicId: topic._id, userId });
        if (hasChildren) {
            return res.status(403).json({ 
                message: 'Cannot manually update status of a parent node. Status is derived from children.',
                isParent: true
            });
        }
        
        topic.status = req.body.status;
        topic.completedAt = (req.body.status === STATUS.MASTERED) ? (req.body.completedAt || Date.now()) : null;
    }
 
    // Update other fields
    if (req.body.title) topic.title = req.body.title;
    if (req.body.parentTopicId !== undefined) topic.parentTopicId = req.body.parentTopicId;
    if (req.body.assetType !== undefined) topic.assetType = req.body.assetType;
    if (req.body.url !== undefined) topic.url = req.body.url;
    if (req.file) {
        topic.fileUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.fileUrl !== undefined) {
        topic.fileUrl = req.body.fileUrl;
    }
    if (req.body.content !== undefined) topic.content = req.body.content;
    if (req.body.order !== undefined) topic.order = req.body.order;
    if (req.body.lastReviewedAt) topic.lastReviewedAt = req.body.lastReviewedAt;

    topic.lastAccessed = Date.now();
    topic = await topic.save();
 
    // Sync hierarchy on status change
    if (req.body.status && topic.parentTopicId) {
        await syncParentStatus(topic.parentTopicId, userId);
    }
 
    await recalculateProgress(topic.course, userId);
    res.json(topic);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
exports.deleteTopic = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    let topic = await Topic.findOne({ _id: req.params.id, userId });
    if (!topic) return res.status(404).json({ message: 'Topic not found' });
 
    let courseId = topic.course;
    let parentTopicId = topic.parentTopicId;
 
    await deleteTopicRecursive(req.params.id, userId);
 
    if (parentTopicId) await syncParentStatus(parentTopicId, userId);
 
    await recalculateProgress(courseId, userId);
    res.json({ message: 'Topic deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
};
 
async function deleteTopicRecursive(topicId, userId) {
  const children = await Topic.find({ parentTopicId: topicId, userId });
  for (const child of children) {
    await deleteTopicRecursive(child._id, userId);
  }
  await Topic.findOneAndDelete({ _id: topicId, userId });
}
 
async function recalculateProgress(courseId, userId) {
  const allTopics = await Topic.find({ course: courseId, userId });
  if (allTopics.length === 0) {
    await Course.findOneAndUpdate({ _id: courseId, userId }, { progress: 0 });
    return;
  }

  // RECALCULATE COURSE PROGRESS BASED ON LEAF NODES (for accuracy)
  const leafTopics = allTopics.filter(t => {
      return !allTopics.some(child => child.parentTopicId && child.parentTopicId.toString() === t._id.toString());
  });

  if (leafTopics.length === 0) return;

  const mastered = leafTopics.filter(t => t.status === STATUS.MASTERED).length;
  const progress = Math.round((mastered / leafTopics.length) * 100);
  await Course.findOneAndUpdate({ _id: courseId, userId }, { progress });
}

// Support for single topic retrieval (Vault preview etc)
exports.getTopic = async (req, res) => {
    try {
        const userId = req.user?.id || req.query.userId;
        const topic = await Topic.findOne({ _id: req.params.id, userId }).populate('course');
        if (!topic) return res.status(404).json({ message: 'Topic not found' });
        res.json(topic);
    } catch (err) {
        res.status(500).send('Server error');
    }
};

exports.getTopicAssets = async (req, res) => {
    try {
        const userId = req.user?.id || req.query.userId;
        const parentId = req.params.id;
        // In the unified model, assets are just child topics
        const assets = await Topic.find({ parentTopicId: parentId, userId }).sort({ order: 1 });
        res.json(assets);
    } catch (err) {
        res.status(500).send('Server error');
    }
};
