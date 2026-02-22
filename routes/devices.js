const express = require('express');
const router = express.Router();

const {
  registerDevice,
  getAllDevices,
  updateStatus,
  reportTamper,
  resolveTamper,
  offlineSync,
} = require('../controllers/deviceController');

const { protect, authorize, verifyDevice } = require('../middleware/auth');


// ── Admin routes (JWT protected) ─────────────────────────

// Register new device (admin only)
router.post('/register', protect, authorize('admin'), registerDevice);

// Get all devices (admin only)
router.get('/', protect, authorize('admin'), getAllDevices);

// Resolve tamper alert (admin only)
router.patch(
  '/:deviceId/tamper/:alertId/resolve',
  protect,
  authorize('admin'),
  resolveTamper
);


// ── Device routes (device secret key protected) ─────────

// Update device status
router.patch('/:deviceId/status', verifyDevice, updateStatus);

// Report tamper event
router.post('/:deviceId/tamper', verifyDevice, reportTamper);

// Offline sync
router.post('/:deviceId/offline-sync', verifyDevice, offlineSync);


module.exports = router;