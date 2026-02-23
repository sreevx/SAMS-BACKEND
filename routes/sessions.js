const express = require('express');
const router = express.Router();

const {
  startSession,
  getActiveSession,
  closeSession,
  getSession,
  getTodaySessions,
} = require('../controllers/sessionController');

const { protect, authorize, verifyDevice } = require('../middleware/auth');

// ── Admin/Professor/HOD routes ─────────────────────────────────────

// Start session
router.post('/start', protect, authorize('admin', 'professor', 'hod'), startSession);

// Close session
router.post('/close', protect, authorize('admin', 'professor', 'hod'), closeSession);

// ── Authenticated user routes ──────────────────────────────────────

// View today's sessions
router.get('/today', protect, getTodaySessions);

// Get specific session
router.get('/:sessionId', protect, getSession);

// ── Device route (ESP32) ───────────────────────────────────────────

// Get active session using device credentials
router.get('/active/:deviceId', verifyDevice, getActiveSession);

module.exports = router;