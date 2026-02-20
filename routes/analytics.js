const express = require('express');
const router = express.Router();
const { getDashboard, getClassSummary, getStudentSummary } = require('../controllers/analyticsController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.get('/dashboard', verifyToken, requireRole('admin', 'hod'), getDashboard);
router.get('/class/:classId/summary', verifyToken, requireRole('admin', 'hod', 'professor'), getClassSummary);
router.get('/student/:studentId/summary', verifyToken, getStudentSummary);

module.exports = router;