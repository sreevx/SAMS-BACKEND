const Attendance = require('../models/Attendance');
const Session = require('../models/Session');
const Class = require('../models/Class');
const User = require('../models/User');
const Device = require('../models/Device');

// GET /api/analytics/dashboard  [admin, hod]
const getDashboard = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // Device statuses
    const devices = await Device.find().select('deviceId classroomName isOnline lastSeen tamperAlerts');
    const onlineDevices = devices.filter(d => d.isOnline).length;
    const unresolvedTampers = devices.filter(d =>
      d.tamperAlerts.some(a => !a.resolved)
    ).length;

    // Today's sessions
    const todaySessions = await Session.find({ date: today })
      .populate('classId', 'subject subjectCode');

    // Overall attendance today
    const todayAttendance = await Attendance.find({ date: today });
    const presentToday = todayAttendance.filter(a => a.status === 'present').length;
    const totalToday = todayAttendance.length;

    // Total counts
    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
    const totalClasses = await Class.countDocuments({ isActive: true });

    // At-risk students (below 75%)
    const atRiskStudents = await getAtRiskStudents();

    res.status(200).json({
      success: true,
      data: {
        devices: {
          total: devices.length,
          online: onlineDevices,
          offline: devices.length - onlineDevices,
          tamperAlerts: unresolvedTampers,
          list: devices,
        },
        today: {
          date: today,
          totalSessions: todaySessions.length,
          activeSessions: todaySessions.filter(s => s.status === 'active').length,
          presentCount: presentToday,
          totalRecords: totalToday,
          attendancePercentage: totalToday > 0
            ? ((presentToday / totalToday) * 100).toFixed(1)
            : 0,
          sessions: todaySessions,
        },
        overall: {
          totalStudents,
          totalClasses,
          atRiskCount: atRiskStudents.length,
        },
        atRiskStudents,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/analytics/class/:classId/summary  [professor, hod, admin]
const getClassSummary = async (req, res) => {
  try {
    const { classId } = req.params;
    const { from, to } = req.query;

    const filter = { classId };
    if (from && to) filter.date = { $gte: from, $lte: to };

    const cls = await Class.findById(classId)
      .populate('students', 'name email studentId attendanceStreak')
      .populate('professorId', 'name email');

    if (!cls) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    // Per-student stats
    const studentStats = await Promise.all(
      cls.students.map(async (student) => {
        const records = await Attendance.find({
          studentId: student._id,
          classId,
          ...( from && to ? { date: { $gte: from, $lte: to } } : {} ),
        });

        const present = records.filter(r => r.status === 'present').length;
        const total = records.length;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
        const avgDuration = present > 0
          ? (records.filter(r => r.status === 'present')
              .reduce((sum, r) => sum + r.duration, 0) / present / 60).toFixed(1)
          : 0;

        return {
          studentId: student.studentId,
          name: student.name,
          email: student.email,
          present,
          absent: total - present,
          total,
          percentage: parseFloat(percentage),
          avgDurationMinutes: parseFloat(avgDuration),
          currentStreak: student.attendanceStreak.current,
          atRisk: parseFloat(percentage) < 75 && total > 0,
        };
      })
    );

    // Total sessions for this class
    const totalSessions = await Session.countDocuments({ classId });

    res.status(200).json({
      success: true,
      data: {
        class: {
          subject: cls.subject,
          subjectCode: cls.subjectCode,
          department: cls.department,
          professor: cls.professorId,
          totalSessions,
          totalStudents: cls.students.length,
        },
        studentStats: studentStats.sort((a, b) => b.percentage - a.percentage),
        atRiskStudents: studentStats.filter(s => s.atRisk),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/analytics/student/:studentId/summary
const getStudentSummary = async (req, res) => {
  try {
    const { studentId } = req.params;

    // Students can only view their own
    if (req.user.role === 'student' &&
        req.user._id.toString() !== studentId) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const student = await User.findById(studentId)
      .select('name email studentId department attendanceStreak');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // Get all classes student is enrolled in
    const classes = await Class.find({ students: studentId });

    // Per-subject breakdown
    const subjectStats = await Promise.all(
      classes.map(async (cls) => {
        const records = await Attendance.find({ studentId, classId: cls._id });
        const present = records.filter(r => r.status === 'present').length;
        const total = records.length;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

        return {
          subject: cls.subject,
          subjectCode: cls.subjectCode,
          present,
          absent: total - present,
          total,
          percentage: parseFloat(percentage),
          atRisk: parseFloat(percentage) < 75 && total > 0,
          warning: parseFloat(percentage) >= 75 && parseFloat(percentage) < 80,
        };
      })
    );

    // Overall percentage across all subjects
    const totalPresent = subjectStats.reduce((s, c) => s + c.present, 0);
    const totalClasses = subjectStats.reduce((s, c) => s + c.total, 0);
    const overallPercentage = totalClasses > 0
      ? ((totalPresent / totalClasses) * 100).toFixed(1)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        student: {
          name: student.name,
          studentId: student.studentId,
          department: student.department,
          currentStreak: student.attendanceStreak.current,
          longestStreak: student.attendanceStreak.longest,
        },
        overall: {
          percentage: parseFloat(overallPercentage),
          totalPresent,
          totalAbsent: totalClasses - totalPresent,
          totalClasses,
          atRisk: parseFloat(overallPercentage) < 75,
          warning: parseFloat(overallPercentage) >= 75 &&
                   parseFloat(overallPercentage) < 80,
        },
        subjectBreakdown: subjectStats,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Helper — find all at-risk students globally
const getAtRiskStudents = async () => {
  try {
    const students = await User.find({ role: 'student', isActive: true })
      .select('name email studentId department');

    const atRisk = [];

    for (const student of students) {
      const records = await Attendance.find({ studentId: student._id });
      const present = records.filter(r => r.status === 'present').length;
      const total = records.length;
      if (total === 0) continue;
      const percentage = (present / total) * 100;
      if (percentage < 75) {
        atRisk.push({
          name: student.name,
          studentId: student.studentId,
          department: student.department,
          percentage: percentage.toFixed(1),
        });
      }
    }

    return atRisk;
  } catch (err) {
    return [];
  }
};

module.exports = { getDashboard, getClassSummary, getStudentSummary };