const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const auth = require('../middleware/auth');

router.use(auth);
router.get('/dashboard', analyticsController.getDashboardStats);
router.get('/summary', analyticsController.getAnalyticsSummary);
router.post('/migrate', analyticsController.migrateExistingUser);

module.exports = router;
