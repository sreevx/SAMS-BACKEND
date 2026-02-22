const Session = require('../models/Session');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const { v4: uuidv4 } = require('uuid');
const rotateToken = require('../utils/tokenHelper');
const User = require('../models/User');


// POST /api/sessions/start
const startSession = async (req, res) => {
  try {
    const { classId, deviceId, periodNumber } = req.body;

    const today = new Date().toISOString().split('T')[0];

    // Check if session already exists for this class today
    const existing = await Session.findOne({ classId, date: today, periodNumber });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Session already exists for this class today',
        data: existing,
      });
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    const session = await Session.create({
      classId,
      deviceId,
      date: today,
      periodNumber,
      currentToken: uuidv4(),
      tokenExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      tokenHistory: [],
      status: 'active',
    });

    // Pre-create absent records for all enrolled students
    // They stay absent unless marked present later
    const absentRecords = classDoc.students.map((studentId) => ({
      studentId,
      sessionId: session._id,
      classId,
      date: today,
      periodNumber,
      status: 'absent',
      duration: 0,
      markedBy: 'system',
    }));

    if (absentRecords.length > 0) {
      await Attendance.insertMany(absentRecords, { ordered: false });
    }

    console.log(`✅ Session started — Class: ${classId}, Device: ${deviceId}, Period: ${periodNumber}`);

    res.status(201).json({
      success: true,
      message: 'Session started',
      data: {
        sessionId: session._id,
        deviceId: session.deviceId,
        currentToken: session.currentToken,
        tokenExpiresAt: session.tokenExpiresAt,
        date: session.date,
        periodNumber: session.periodNumber,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/sessions/active/:deviceId
// Called by ESP32 to get current token
const getActiveSession = async (req, res) => {
  try {
    const { deviceId } = req.params;

    const session = await Session.findOne({ deviceId, status: 'active' });
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'No active session for this device',
      });
    }

    // Auto-rotate token if expired
    let updatedSession = session;
    if (new Date() > session.tokenExpiresAt) {
      updatedSession = await rotateToken(session);
      console.log(`🔄 Token rotated for device: ${deviceId}`);
    }

    res.status(200).json({
      success: true,
      data: {
        sessionId: updatedSession._id,
        currentToken: updatedSession.currentToken,
        tokenExpiresAt: updatedSession.tokenExpiresAt,
        requiredDuration: updatedSession.requiredDuration,
        date: updatedSession.date,
        periodNumber: updatedSession.periodNumber,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/sessions/close
const closeSession = async (req, res) => {
  try {
    const { sessionId } = req.body;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (session.status === 'closed') {
      return res.status(400).json({ success: false, message: 'Session already closed' });
    }

    session.status = 'closed';
    session.endedAt = new Date();
    await session.save();

    // Count present vs absent for summary
    const presentCount = await Attendance.countDocuments({
      sessionId: session._id,
      status: 'present',
    });
    const totalCount = await Attendance.countDocuments({ sessionId: session._id });
    // Reset streak for absent students
const absentRecords = await Attendance.find({
  sessionId: session._id,
  status: 'absent',
});

for (let record of absentRecords) {
  await User.findByIdAndUpdate(record.studentId, {
    'attendanceStreak.current': 0,
    'attendanceStreak.lastUpdated': new Date(),
  });
}

    console.log(`🔒 Session closed — ${presentCount}/${totalCount} present`);

    res.status(200).json({
      success: true,
      message: 'Session closed',
      data: {
        sessionId: session._id,
        presentCount,
        absentCount: totalCount - presentCount,
        totalStudents: totalCount,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/sessions/:sessionId
const getSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId).populate('classId', 'subject subjectCode');
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }
    res.status(200).json({ success: true, data: session });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/sessions/today
const getTodaySessions = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const sessions = await Session.find({ date: today })
      .populate('classId', 'subject subjectCode department');

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  startSession,
  getActiveSession,
  closeSession,
  getSession,
  getTodaySessions,
  rotateToken,
};