const express = require('express');
const router  = express.Router();

const {
  markAttendance,
  getSessionAttendance,
  getMyAttendance,
  getMyStats,
  getStudentAttendance,
  getClassAttendance,
  getStudentStreak,
  overrideAttendance,
} = require('../controllers/attendanceController');

const { protect, authorize } = require('../middleware/auth');

// ── Student marks attendance ──────────────────────────────────────
router.post('/mark', protect, authorize('student'), markAttendance);

// ── Student views their own records (Flutter app) ─────────────────
router.get('/my',       protect, authorize('student'), getMyAttendance);
router.get('/my/stats', protect, authorize('student'), getMyStats);

// ── Session attendance (admin, professor, hod) ────────────────────
router.get('/session/:sessionId', protect, authorize('admin', 'professor', 'hod'), getSessionAttendance);

// ── Class attendance ──────────────────────────────────────────────
router.get('/class/:classId', protect, authorize('admin', 'professor', 'hod'), getClassAttendance);

// ── Student attendance (any authenticated user) ───────────────────
router.get('/student/:studentId', protect, getStudentAttendance);

// ── Student streak ────────────────────────────────────────────────
router.get('/streak/:studentId', protect, getStudentStreak);

// ── Override attendance ───────────────────────────────────────────
router.patch('/override', protect, authorize('admin', 'professor', 'hod'), overrideAttendance);

module.exports = router;