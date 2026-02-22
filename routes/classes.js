const express = require('express');
const router = express.Router();

const {
  createClass,
  getAllClasses,
  getClass,
  enrollStudents
} = require('../controllers/classController');

const { protect, authorize } = require('../middleware/auth');


// Create class (admin only)
router.post('/', protect, authorize('admin'), createClass);

// Get all classes (any authenticated user)
router.get('/', protect, getAllClasses);

// Get single class (any authenticated user)
router.get('/:id', protect, getClass);

// Enroll students (admin only)
router.post('/:id/enroll', protect, authorize('admin'), enrollStudents);


module.exports = router;