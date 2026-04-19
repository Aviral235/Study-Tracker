const express = require('express');
const router = express.Router();
const topicController = require('../controllers/topicController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
 
router.use(auth);
router.route('/').get(topicController.getTopics).post(upload.single('file'), topicController.createTopic);
router.route('/:id')
  .get(topicController.getTopic)
  .put(upload.single('file'), topicController.updateTopic)
  .delete(topicController.deleteTopic);
router.get('/:id/assets', topicController.getTopicAssets);
 
module.exports = router;
