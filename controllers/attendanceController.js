const Attendance = require('../models/Attendance');
const Session    = require('../models/Session');
const User       = require('../models/User');
const Class      = require('../models/Class');

// POST /api/attendance/mark
const markAttendance = async (req, res) => {
  try {
    // ── Accept both old and new field names from Flutter ──────────
    const sessionId    = req.body.sessionId;
    const tokenUsed    = req.body.token || req.body.tokenUsed;
    const duration     = req.body.totalDuration || req.body.duration;
    const rssiValues   = req.body.rssiValues;   // array from Flutter
    const avgRSSI      = req.body.avgRSSI       // single value (fallback)
                      || (rssiValues?.length > 0
                          ? Math.round(rssiValues.reduce((a,b)=>a+b,0)/rssiValues.length)
                          : -60);
    const studentId    = req.user._id;
    const isDemoMode   = !tokenUsed || tokenUsed === 'DEMO_TOKEN';

    // 1. Find session
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    // 2. Session must be active
    if (session.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Session is no longer active' });
    }

    // 3. Validate token — skip in demo mode
    if (!isDemoMode) {
      const validTokens = [session.currentToken, ...(session.tokenHistory || [])];
      if (!validTokens.includes(tokenUsed)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired token — are you in the classroom?',
        });
      }
    }

    // 4. Validate RSSI — skip in demo mode
    if (!isDemoMode) {
      const rssiThreshold = parseInt(process.env.RSSI_THRESHOLD) || -75;
      if (avgRSSI < rssiThreshold) {
        return res.status(400).json({
          success: false,
          message: `Signal too weak (${avgRSSI} dBm) — move closer to the classroom device`,
        });
      }
    }

    // 5. Validate duration — 30s for demo, 1800s for real
    const requiredDuration = isDemoMode ? 25 : (session.requiredDuration || 1800);
    if (duration < requiredDuration) {
      return res.status(400).json({
        success: false,
        message: `Insufficient duration — need ${requiredDuration}s, got ${duration}s`,
      });
    }

    // 6. Check existing record
    const existing = await Attendance.findOne({ studentId, sessionId });
    if (existing && existing.status === 'present') {
      return res.status(400).json({
        success: false,
        message: 'Attendance already marked as present',
      });
    }

    // 7. Create or update attendance record
    const attendance = await Attendance.findOneAndUpdate(
      { studentId, sessionId },
      {
        studentId,
        sessionId,
        classId:      session.classId,
        date:         session.date,
        periodNumber: session.periodNumber,
        duration,
        avgRSSI,
        tokenUsed:    isDemoMode ? 'DEMO_TOKEN' : tokenUsed,
        status:       'present',
        markedAt:     new Date(),
        markedBy:     isDemoMode ? 'demo' : 'system',
      },
      { upsert: true, new: true }
    );

    // 8. Update student streak
    await updateStreak(studentId);

    res.status(200).json({
      success: true,
      message: '✅ Attendance marked as Present',
      data: {
        status:       attendance.status,
        duration:     attendance.duration,
        markedAt:     attendance.markedAt,
        date:         attendance.date,
        periodNumber: attendance.periodNumber,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Helper — update student streak
const updateStreak = async (studentId) => {
  try {
    const student = await User.findById(studentId);
    if (!student) return;

    const today     = new Date().toISOString().split('T')[0];
    const lastDate  = student.attendanceStreak?.lastUpdated
                    ? new Date(student.attendanceStreak.lastUpdated).toISOString().split('T')[0]
                    : null;
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (lastDate === today) return; // already updated today

    let newStreak = student.attendanceStreak?.current || 0;
    newStreak = lastDate === yesterday ? newStreak + 1 : 1;

    const newLongest = Math.max(newStreak, student.attendanceStreak?.longest || 0);

    await User.findByIdAndUpdate(studentId, {
      attendanceStreak: {
        current:     newStreak,
        longest:     newLongest,
        lastUpdated: new Date(),
      },
    });
  } catch (err) {
    console.error('Streak update error:', err.message);
  }
};

// GET /api/attendance/session/:sessionId
const getSessionAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({ sessionId: req.params.sessionId })
      .populate('studentId', 'name email studentId');

    const present = records.filter(r => r.status === 'present').length;
    const absent  = records.filter(r => r.status === 'absent').length;

    res.status(200).json({
      success: true,
      summary: {
        total:      records.length,
        present,
        absent,
        percentage: records.length > 0 ? ((present / records.length) * 100).toFixed(1) : 0,
      },
      data: records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/my  — student sees their own records
const getMyAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({ studentId: req.user._id })
      .populate({
        path:     'sessionId',
        populate: { path: 'classId', select: 'subject subjectCode' },
      })
      .sort({ date: -1 });

    res.status(200).json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/my/stats — student overall stats
const getMyStats = async (req, res) => {
  try {
    const records = await Attendance.find({ studentId: req.user._id })
      .populate('classId', 'subject subjectCode');

    const total   = records.length;
    const present = records.filter(r => r.status === 'present').length;

    // Per-class breakdown
    const byClass = {};
    for (const r of records) {
      const key = r.classId?._id?.toString() || 'unknown';
      if (!byClass[key]) {
        byClass[key] = { subject: r.classId?.subject, subjectCode: r.classId?.subjectCode, present: 0, total: 0 };
      }
      byClass[key].total++;
      if (r.status === 'present') byClass[key].present++;
    }

    res.status(200).json({
      success: true,
      data: {
        overall: { total, present, absent: total - present, percentage: total > 0 ? ((present/total)*100).toFixed(1) : 0 },
        byClass: Object.values(byClass),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/student/:studentId
const getStudentAttendance = async (req, res) => {
  try {
    if (req.user.role === 'student' &&
        req.user._id.toString() !== req.params.studentId) {
      return res.status(403).json({ success: false, message: 'You can only view your own attendance' });
    }

    const records = await Attendance.find({ studentId: req.params.studentId })
      .populate('classId', 'subject subjectCode')
      .sort({ date: -1 });

    const present = records.filter(r => r.status === 'present').length;
    const total   = records.length;

    res.status(200).json({
      success: true,
      summary: { total, present, absent: total - present, percentage: total > 0 ? ((present/total)*100).toFixed(1) : 0 },
      data: records,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/class/:classId
const getClassAttendance = async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = { classId: req.params.classId };
    if (from && to) filter.date = { $gte: from, $lte: to };

    const records = await Attendance.find(filter)
      .populate('studentId', 'name email studentId')
      .populate('sessionId', 'date periodNumber')
      .sort({ date: -1 });

    res.status(200).json({ success: true, count: records.length, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/attendance/streak/:studentId
const getStudentStreak = async (req, res) => {
  try {
    const student = await User.findById(req.params.studentId)
      .select('name studentId attendanceStreak');

    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const recentRecords        = await Attendance.find({ studentId: req.params.studentId }).sort({ date: -1 }).limit(3);
    const consecutiveAbsences  = recentRecords.every(r => r.status === 'absent') ? recentRecords.length : 0;

    res.status(200).json({
      success: true,
      data: {
        name:                 student.name,
        studentId:            student.studentId,
        currentStreak:        student.attendanceStreak?.current || 0,
        longestStreak:        student.attendanceStreak?.longest || 0,
        lastUpdated:          student.attendanceStreak?.lastUpdated,
        consecutiveAbsences,
        atRisk:               consecutiveAbsences >= 3,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/attendance/override
const overrideAttendance = async (req, res) => {
  try {
    const { sessionId, studentId, status, reason } = req.body;

    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });

    const hoursSince = (Date.now() - new Date(session.startedAt)) / (1000 * 60 * 60);
    if (hoursSince > 24) {
      return res.status(400).json({ success: false, message: 'Override window expired — can only override within 24 hours' });
    }

    if (req.user.role === 'professor') {
      const cls = await Class.findById(session.classId);
      if (!cls || cls.professorId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'You can only override attendance for your own classes' });
      }
    }

    const attendance = await Attendance.findOneAndUpdate(
      { sessionId, studentId },
      {
        status,
        markedBy:      'manual',
        markedAt:      new Date(),
        overrideReason: reason,
        overriddenBy:  req.user._id,
        isOverride:    true,
      },
      { new: true, upsert: true }
    );

    if (status === 'present') await updateStreak(studentId);

    res.status(200).json({ success: true, message: `Attendance overridden to ${status}`, data: attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  markAttendance,
  getSessionAttendance,
  getMyAttendance,
  getMyStats,
  getStudentAttendance,
  getClassAttendance,
  getStudentStreak,
  overrideAttendance,
};