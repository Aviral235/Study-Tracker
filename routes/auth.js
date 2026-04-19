const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/google', authController.googleAuth);
router.get('/me', authMiddleware, authController.getUserInfo);
router.put('/profile', authMiddleware, authController.updateProfile);
router.put('/preferences', authMiddleware, authController.updatePreferences);
router.get('/config/google', (req, res) => {
    res.json({ clientId: process.env.GOOGLE_CLIENT_ID });
});

router.delete('/account', authMiddleware, authController.deleteAccount);

module.exports = router;
