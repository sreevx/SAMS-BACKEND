const express = require('express');
const router = express.Router();

const {
  getDashboard,
  getClassSummary,
  getStudentSummary
} = require('../controllers/analyticsController');

const { protect, authorize } = require('../middleware/auth');


// Admin & HOD dashboard
router.get(
  '/dashboard',
  protect,
  authorize('admin', 'hod'),
  getDashboard
);

// Class summary
router.get(
  '/class/:classId/summary',
  protect,
  authorize('admin', 'hod', 'professor'),
  getClassSummary
);

// Student summary (any authenticated user)
router.get(
  '/student/:studentId/summary',
  protect,
  getStudentSummary
);

module.exports = router;