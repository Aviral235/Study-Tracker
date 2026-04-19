const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const auth = require('../middleware/auth');

router.use(auth);
router.route('/').get(courseController.getCourses).post(courseController.createCourse);
router.route('/:id').get(courseController.getCourseDetail).put(courseController.updateCourse).delete(courseController.deleteCourse);

module.exports = router;
