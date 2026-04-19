const express = require('express');
const router = express.Router();
const trackController = require('../controllers/trackController');
const auth = require('../middleware/auth');

router.use(auth);
router.route('/').get(trackController.getTracks).post(trackController.createTrack);
router.route('/:id').put(trackController.updateTrack).delete(trackController.deleteTrack);

module.exports = router;
