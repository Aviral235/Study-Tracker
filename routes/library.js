const express = require('express');
const router = express.Router();
const libraryController = require('../controllers/libraryController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/assets', libraryController.getLibraryAssets);

module.exports = router;
