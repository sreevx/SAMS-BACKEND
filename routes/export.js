const express    = require('express');
const router     = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Attendance = require('../models/Attendance');
const Session    = require('../models/Session');
const Class      = require('../models/Class');
const User       = require('../models/User');
const { checkAndSendAlerts } = require('../utils/emailService');

/* ── CSV Export ────────────────────────────────────────────────────
   GET /api/export/class/:classId/csv
   Access: admin, hod, professor
─────────────────────────────────────────────────────────────────── */
router.get('/class/:classId/csv', protect, authorize('admin', 'hod', 'professor'), async (req, res) => {
  try {
    const cls = await Class.findById(req.params.classId).populate('professorId', 'name');
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });

    const records = await Attendance.find({ classId: req.params.classId })
      .populate('studentId', 'name email studentId')
      .populate('sessionId', 'date periodNumber startedAt')
      .sort({ 'studentId.name': 1, date: 1 });

    // Build summary per student
    const studentMap = {};
    for (const r of records) {
      if (!r.studentId) continue;
      const sid = r.studentId._id.toString();
      if (!studentMap[sid]) {
        studentMap[sid] = {
          name:      r.studentId.name,
          email:     r.studentId.email,
          studentId: r.studentId.studentId || '',
          present:   0,
          absent:    0,
          sessions:  [],
        };
      }
      if (r.status === 'present') studentMap[sid].present++;
      else studentMap[sid].absent++;
      studentMap[sid].sessions.push({
        date:         r.date,
        period:       r.periodNumber,
        status:       r.status,
        markedAt:     r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : '',
        isOverride:   r.isOverride ? 'Yes' : 'No',
      });
    }

    // Generate CSV
    const lines = [];

    // Header info
    lines.push(`SAMS Attendance Report`);
    lines.push(`Subject,${cls.subject}`);
    lines.push(`Code,${cls.subjectCode}`);
    lines.push(`Professor,${cls.professorId?.name || ''}`);
    lines.push(`Department,${cls.department}`);
    lines.push(`Generated,${new Date().toLocaleString()}`);
    lines.push('');

    // Summary table
    lines.push('Student ID,Student Name,Email,Present,Absent,Total,Percentage');
    for (const s of Object.values(studentMap)) {
      const total = s.present + s.absent;
      const pct   = total > 0 ? ((s.present / total) * 100).toFixed(1) : '0.0';
      lines.push(`${s.studentId},"${s.name}",${s.email},${s.present},${s.absent},${total},${pct}%`);
    }
    lines.push('');

    // Detailed records
    lines.push('Detailed Records');
    lines.push('Student Name,Student ID,Date,Period,Status,Time Marked,Override');
    for (const s of Object.values(studentMap)) {
      for (const sess of s.sessions) {
        lines.push(`"${s.name}",${s.studentId},${sess.date},${sess.period},${sess.status},${sess.markedAt},${sess.isOverride}`);
      }
    }

    const csv = lines.join('\n');
    const filename = `${cls.subjectCode}_attendance_${new Date().toISOString().split('T')[0]}.csv`;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ── Close Session ─────────────────────────────────────────────────
   PATCH /api/export/session/:sessionId/close
   Access: admin, professor
─────────────────────────────────────────────────────────────────── */
router.patch('/session/:sessionId/close', protect, authorize('admin', 'hod', 'professor'), async (req, res) => {
  try {
    const session = await Session.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });

    if (session.status === 'closed') {
      return res.status(400).json({ success: false, message: 'Session already closed' });
    }

    session.status   = 'closed';
    session.closedAt = new Date();
    await session.save();

    // Trigger attendance alerts for this class
    await checkAndSendAlerts(session.classId);

    res.json({ success: true, message: 'Session closed and alerts sent', data: session });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ── Send alerts manually ──────────────────────────────────────────
   POST /api/export/class/:classId/send-alerts
   Access: admin, hod
─────────────────────────────────────────────────────────────────── */
router.post('/class/:classId/send-alerts', protect, authorize('admin', 'hod'), async (req, res) => {
  try {
    await checkAndSendAlerts(req.params.classId);
    res.json({ success: true, message: 'Alerts sent to at-risk students' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;