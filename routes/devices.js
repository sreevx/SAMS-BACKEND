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
const { verifyToken, requireRole, verifyDevice } = require('../middleware/auth');

// Admin routes (JWT protected)
router.post('/register', verifyToken, requireRole('admin'), registerDevice);
router.get('/', verifyToken, requireRole('admin'), getAllDevices);
router.patch('/:deviceId/tamper/:alertId/resolve', verifyToken, requireRole('admin'), resolveTamper);

// Device routes (device key protected)
router.patch('/:deviceId/status', verifyDevice, updateStatus);
router.post('/:deviceId/tamper', verifyDevice, reportTamper);
router.post('/:deviceId/offline-sync', verifyDevice, offlineSync);

module.exports = router;