const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getSessionAttendance,
  getStudentAttendance,
  getClassAttendance,
  getStudentStreak,
} = require('../controllers/attendanceController');
const { verifyToken, requireRole } = require('../middleware/auth');

// Student marks attendance (app calls this after 30 min)
router.post('/mark', verifyToken, requireRole('student'), markAttendance);

// View routes
router.get('/session/:sessionId', verifyToken, requireRole('admin', 'professor', 'hod'), getSessionAttendance);
router.get('/class/:classId', verifyToken, requireRole('admin', 'professor', 'hod'), getClassAttendance);
router.get('/student/:studentId', verifyToken, getStudentAttendance);
router.get('/streak/:studentId', verifyToken, getStudentStreak);
const { overrideAttendance } = require('../controllers/attendanceController');
router.patch('/override', verifyToken, requireRole('admin', 'professor', 'hod'), overrideAttendance);
module.exports = router;