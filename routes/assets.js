const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(auth);
router.route('/').post(upload.single('file'), assetController.createAsset);
router.route('/:id').delete(assetController.deleteAsset);
module.exports = router;
