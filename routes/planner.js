const express = require('express');
const router = express.Router();
const plannerController = require('../controllers/plannerController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/daily', plannerController.getDailyPlanner);

module.exports = router;
