const Track = require('../models/Track');
const Course = require('../models/Course');
const Topic = require('../models/Topic');
 
exports.getTracks = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    if (!userId) return res.status(401).json({ message: 'User ID required' });
 
    const tracks = await Track.find({ userId }).sort({ order: 1 });
    res.json(tracks);
  } catch (err) {
    res.status(500).send('Server error');
  }
};
 
exports.createTrack = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    const track = new Track({
      userId,
      title: req.body.title,
      icon: req.body.icon || 'fa-layer-group',
      color: req.body.color || '#6c5ce7'
    });
    await track.save();
    res.json(track);
  } catch (err) {
    res.status(500).send('Server error');
  }
};
 
exports.updateTrack = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    let track = await Track.findOne({ _id: req.params.id, userId });
    if (!track) return res.status(404).json({ message: 'Track not found' });
 
    Object.assign(track, req.body);
    track = await track.save();
    res.json(track);
  } catch (err) {
    res.status(500).send('Server error');
  }
};
 
exports.deleteTrack = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId;
    const track = await Track.findOne({ _id: req.params.id, userId });
    if (!track) return res.status(404).json({ message: 'Track not found' });
 
    // Cascade delete: courses → topics (unified)
    const courses = await Course.find({ track: req.params.id, userId });
    for (const course of courses) {
      await Topic.deleteMany({ course: course._id, userId });
    }
    await Course.deleteMany({ track: req.params.id, userId });
    await Track.findOneAndDelete({ _id: req.params.id, userId });
 
    res.json({ message: 'Track and all associated data deleted' });
  } catch (err) {
    res.status(500).send('Server error');
  }
};
