const Device = require('../models/Device');

// POST /api/devices/register  [admin only]
const registerDevice = async (req, res) => {
  try {
    const { deviceId, secretKey, classroomName, building, floor } = req.body;

    const existing = await Device.findOne({ deviceId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Device ID already registered',
      });
    }

    const device = await Device.create({
      deviceId,
      secretKey,
      classroomName,
      building,
      floor,
      registeredBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Device registered successfully',
      data: {
        deviceId: device.deviceId,
        classroomName: device.classroomName,
        building: device.building,
        floor: device.floor,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/devices  [admin only]
const getAllDevices = async (req, res) => {
  try {
    const devices = await Device.find().populate('registeredBy', 'name email');
    res.status(200).json({
      success: true,
      count: devices.length,
      data: devices,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/devices/:deviceId/status  [device heartbeat]
const updateStatus = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { isOnline } = req.body;

    const device = await Device.findOneAndUpdate(
      { deviceId },
      { isOnline, lastSeen: new Date() },
      { new: true, returnDocument: 'after' }
    );

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'Device not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Status updated',
      data: { deviceId: device.deviceId, isOnline: device.isOnline, lastSeen: device.lastSeen },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/devices/:deviceId/tamper  [device sends this when moved]
const reportTamper = async (req, res) => {
  try {
    const { deviceId } = req.params;

    const device = await Device.findOneAndUpdate(
      { deviceId },
      {
        $push: {
          tamperAlerts: { timestamp: new Date(), resolved: false },
        },
      },
      { new: true }
    );

    if (!device) {
      return res.status(404).json({
        success: false,
        message: 'Device not found',
      });
    }

    console.log(`⚠️  TAMPER ALERT — Device: ${deviceId} at ${new Date().toISOString()}`);

    res.status(200).json({
      success: true,
      message: 'Tamper alert recorded',
      data: { deviceId, alertCount: device.tamperAlerts.length },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/devices/:deviceId/tamper/:alertId/resolve  [admin resolves tamper]
const resolveTamper = async (req, res) => {
  try {
    const { deviceId, alertId } = req.params;

    const device = await Device.findOneAndUpdate(
      { deviceId, 'tamperAlerts._id': alertId },
      {
        $set: {
          'tamperAlerts.$.resolved': true,
          'tamperAlerts.$.resolvedAt': new Date(),
        },
      },
      { new: true }
    );

    if (!device) {
      return res.status(404).json({ success: false, message: 'Device or alert not found' });
    }

    res.status(200).json({ success: true, message: 'Tamper alert resolved' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/devices/:deviceId/offline-sync  [device syncs queued data]
const offlineSync = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { queue } = req.body;
    // queue is an array of { sessionId, studentId, duration, avgRSSI, tokenUsed, timestamp }

    if (!queue || !Array.isArray(queue) || queue.length === 0) {
      return res.status(400).json({ success: false, message: 'No queue data provided' });
    }

    // We just acknowledge receipt here — actual processing
    // is handled by the attendance controller
    console.log(`📦 Offline sync from ${deviceId} — ${queue.length} records`);

    res.status(200).json({
      success: true,
      message: `Received ${queue.length} queued records for processing`,
      received: queue.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  registerDevice,
  getAllDevices,
  updateStatus,
  reportTamper,
  resolveTamper,
  offlineSync,
};