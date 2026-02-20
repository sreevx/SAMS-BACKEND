const express = require('express');
const router = express.Router();
const {
  startSession,
  getActiveSession,
  closeSession,
  getSession,
  getTodaySessions,
} = require('../controllers/sessionController');
const { verifyToken, requireRole, verifyDevice } = require('../middleware/auth');

// Admin/professor can manually start or close sessions (for testing)
router.post('/start', verifyToken, requireRole('admin', 'professor'), startSession);
router.post('/close', verifyToken, requireRole('admin', 'professor'), closeSession);

// Anyone authenticated can view sessions
router.get('/today', verifyToken, getTodaySessions);
router.get('/:sessionId', verifyToken, getSession);

// ESP32 device gets current token using device auth
router.get('/active/:deviceId', verifyDevice, getActiveSession);

module.exports = router;