/**
 * SAMS Seed Script
 * ─────────────────
 * Populates MongoDB with realistic demo data so every dashboard
 * chart and table looks alive for your hackathon presentation.
 *
 * Run: node scripts/seed.js
 *
 * WARNING: This WIPES all existing data first.
 */

require('dotenv').config();
const mongoose  = require('mongoose');
const { v4: uuid } = require('uuid');

/* ── Models ──────────────────────────────────────────────────────── */
const User       = require('../models/User');
const Device     = require('../models/Device');
const Class      = require('../models/Class');
const Session    = require('../models/Session');
const Attendance = require('../models/Attendance');

/* ── Helpers ─────────────────────────────────────────────────────── */
const rInt   = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const rFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(1));
const pick   = arr => arr[Math.floor(Math.random() * arr.length)];

/** Returns a Date object N days ago at a given HH:MM */
const daysAgo = (n, time = '09:00') => {
  const [h, m] = time.split(':').map(Number);
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, m, 0, 0);
  return d;
};

/* ──────────────────────────────────────────────────────────────────
   SEED DATA DEFINITIONS
──────────────────────────────────────────────────────────────────── */

const ADMIN = {
  name: 'SAMS Admin',
  email: 'admin@sams.com',
  password: 'admin123456',
  role: 'admin',
  department: 'Administration',
  isActive: true,
};

const HOD = {
  name: 'Dr. Priya Menon',
  email: 'hod@sams.com',
  password: 'hod123456',
  role: 'hod',
  department: 'Computer Science',
  isActive: true,
};

const PROFESSORS = [
  { name: 'Prof. Arjun Sharma',   email: 'arjun@sams.com',   password: 'prof123456', role: 'professor', department: 'Computer Science', isActive: true },
  { name: 'Prof. Nisha Patel',    email: 'nisha@sams.com',    password: 'prof123456', role: 'professor', department: 'Computer Science', isActive: true },
  { name: 'Prof. Rahul Gupta',    email: 'rahul@sams.com',    password: 'prof123456', role: 'professor', department: 'Computer Science', isActive: true },
];

const STUDENTS_RAW = [
  { name: 'Aditya Kumar',   studentId: 'CS2024001', email: 'aditya@student.sams.com',   parentEmail: 'aditya.parent@gmail.com'  },
  { name: 'Sneha Reddy',    studentId: 'CS2024002', email: 'sneha@student.sams.com',    parentEmail: 'sneha.parent@gmail.com'   },
  { name: 'Rohan Verma',    studentId: 'CS2024003', email: 'rohan@student.sams.com',    parentEmail: 'rohan.parent@gmail.com'   },
  { name: 'Priya Singh',    studentId: 'CS2024004', email: 'priya@student.sams.com',    parentEmail: 'priya.parent@gmail.com'   },
  { name: 'Karan Mehta',    studentId: 'CS2024005', email: 'karan@student.sams.com',    parentEmail: 'karan.parent@gmail.com'   },
  { name: 'Ananya Nair',    studentId: 'CS2024006', email: 'ananya@student.sams.com',   parentEmail: 'ananya.parent@gmail.com'  },
  { name: 'Vikram Joshi',   studentId: 'CS2024007', email: 'vikram@student.sams.com',   parentEmail: 'vikram.parent@gmail.com'  },
  { name: 'Meera Das',      studentId: 'CS2024008', email: 'meera@student.sams.com',    parentEmail: 'meera.parent@gmail.com'   },
  { name: 'Siddharth Rao',  studentId: 'CS2024009', email: 'siddharth@student.sams.com',parentEmail: 'sid.parent@gmail.com'     },
  { name: 'Divya Krishnan', studentId: 'CS2024010', email: 'divya@student.sams.com',    parentEmail: 'divya.parent@gmail.com'   },
  { name: 'Ravi Tiwari',    studentId: 'CS2024011', email: 'ravi@student.sams.com',     parentEmail: 'ravi.parent@gmail.com'    },
  { name: 'Pooja Iyer',     studentId: 'CS2024012', email: 'pooja@student.sams.com',    parentEmail: 'pooja.parent@gmail.com'   },
];

const DEVICES_RAW = [
  { deviceId: 'ESP32_LAB_A101', secretKey: 'secret_lab_a101', classroomName: 'Computer Lab A', building: 'Block A', floor: 'Ground Floor' },
  { deviceId: 'ESP32_LAB_B202', secretKey: 'secret_lab_b202', classroomName: 'Computer Lab B', building: 'Block B', floor: 'Second Floor' },
  { deviceId: 'ESP32_LEC_C301', secretKey: 'secret_lec_c301', classroomName: 'Lecture Hall C',  building: 'Block C', floor: 'Third Floor'  },
];

/* ── Class templates — assigned after users are created ──────────── */
const CLASS_TEMPLATES = [
  {
    subject: 'Data Structures & Algorithms',
    subjectCode: 'CS301',
    department: 'Computer Science',
    semester: 3,
    profIndex: 0,
    deviceIndex: 0,
    schedule: [
      { day: 'Monday',    startTime: '09:00', endTime: '10:00', periodNumber: 1 },
      { day: 'Wednesday', startTime: '09:00', endTime: '10:00', periodNumber: 1 },
      { day: 'Friday',    startTime: '09:00', endTime: '10:00', periodNumber: 1 },
    ],
  },
  {
    subject: 'Database Management Systems',
    subjectCode: 'CS302',
    department: 'Computer Science',
    semester: 3,
    profIndex: 1,
    deviceIndex: 1,
    schedule: [
      { day: 'Tuesday',   startTime: '11:00', endTime: '12:00', periodNumber: 2 },
      { day: 'Thursday',  startTime: '11:00', endTime: '12:00', periodNumber: 2 },
    ],
  },
  {
    subject: 'Operating Systems',
    subjectCode: 'CS303',
    department: 'Computer Science',
    semester: 3,
    profIndex: 2,
    deviceIndex: 2,
    schedule: [
      { day: 'Monday',    startTime: '14:00', endTime: '15:00', periodNumber: 3 },
      { day: 'Wednesday', startTime: '14:00', endTime: '15:00', periodNumber: 3 },
    ],
  },
];

/* ──────────────────────────────────────────────────────────────────
   MAIN SEED FUNCTION
──────────────────────────────────────────────────────────────────── */
async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('\n🔌 MongoDB connected\n');

    /* 1. Wipe existing data */
    console.log('🗑  Clearing existing data…');
    await Promise.all([
      User.deleteMany({}),
      Device.deleteMany({}),
      Class.deleteMany({}),
      Session.deleteMany({}),
      Attendance.deleteMany({}),
    ]);
    console.log('   ✓ Collections cleared\n');

    /* 2. Create users */
    console.log('👤 Creating users…');
    const admin   = await User.create(ADMIN);
    const hod     = await User.create(HOD);
    const profs = [];
    for (const p of PROFESSORS) {
      profs.push(await User.create(p));
    }
    const students = [];
    for (const s of STUDENTS_RAW) {
      students.push(await User.create({
        ...s,
        password: 'student123',
        role: 'student',
        department: 'Computer Science',
        isActive: true,
      }));
    }
    console.log(`   ✓ 1 admin, 1 HOD, ${profs.length} professors, ${students.length} students\n`);

    /* 3. Create devices */
    console.log('📡 Creating devices…');
    const devices = await Device.insertMany(
      DEVICES_RAW.map(d => ({
        ...d,
        isOnline: true,
        lastSeen: new Date(),
        currentToken: uuid(),
        tokenExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
        tamperAlerts: [],
      }))
    );

    // Add one tamper alert to first device for realistic demo
    devices[0].tamperAlerts.push({
      detectedAt: daysAgo(2, '14:30'),
      resolved: false,
      notes: 'Device moved during exam period',
    });
    await devices[0].save();
    console.log(`   ✓ ${devices.length} devices (1 tamper alert added)\n`);

    /* 4. Create classes */
    console.log('📚 Creating classes…');
    const classes = [];
    for (const tmpl of CLASS_TEMPLATES) {
      const cls = await Class.create({
        subject:      tmpl.subject,
        subjectCode:  tmpl.subjectCode,
        department:   tmpl.department,
        semester:     tmpl.semester,
        professorId:  profs[tmpl.profIndex]._id,
        students:     students.map(s => s._id),      // all students enrolled in all classes
        schedule: tmpl.schedule.map(slot => ({
          ...slot,
          deviceId: devices[tmpl.deviceIndex]._id,
        })),
        isActive: true,
      });
      classes.push({ ...cls.toObject(), deviceIndex: tmpl.deviceIndex });
    }
    console.log(`   ✓ ${classes.length} classes (all ${students.length} students enrolled)\n`);

    /* 5. Generate historical sessions + attendance (last 30 days) */
    console.log('📋 Generating 30 days of session history…');

    const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

    // Attendance probability per student
    // Some students are "at-risk" (low attendance), most are good
    const attendanceProb = students.map((_, i) => {
      if (i === 4 || i === 6)  return 0.45; // Karan, Vikram — critical risk
      if (i === 9 || i === 10) return 0.65; // Divya, Ravi — at-risk
      if (i === 2)             return 0.72; // Rohan — borderline
      return rFloat(0.82, 0.98);            // everyone else — good attendance
    });

    let totalSessions    = 0;
    let totalAttendance  = 0;

    for (const cls of classes) {
      const tmpl = CLASS_TEMPLATES.find(t => t.subjectCode === cls.subjectCode);

      for (let daysBack = 30; daysBack >= 1; daysBack--) {
        const date       = new Date();
        date.setDate(date.getDate() - daysBack);
        const dayName    = DAY_NAMES[date.getDay()];

        // Find schedule slots that match today's day
        const todaySlots = tmpl.schedule.filter(s => s.day === dayName);
        if (!todaySlots.length) continue;

        for (const slot of todaySlots) {
          const [sh, sm] = slot.startTime.split(':').map(Number);
          const [eh, em] = slot.endTime.split(':').map(Number);

          const startedAt = new Date(date);
          startedAt.setHours(sh, sm, 0, 0);
          const closedAt = new Date(date);
          closedAt.setHours(eh, em, 0, 0);

          // Create session
          const dateStr = date.toISOString().split('T')[0]; // 'YYYY-MM-DD'
          const session = await Session.create({
            classId:      cls._id,
            deviceId:     devices[cls.deviceIndex]._id,
            periodNumber: slot.periodNumber,
            date:         dateStr,
            status:       'closed',
            startedAt,
            closedAt,
            currentToken: uuid(),
            tokenExpiresAt: closedAt,
          });
          totalSessions++;

          // Create attendance for each student
          const records = [];
          for (let si = 0; si < students.length; si++) {
            const present = Math.random() < attendanceProb[si];

            const rssiValues = present
              ? Array.from({ length: rInt(4, 8) }, () => rInt(-75, -45))
              : [];

            records.push({
              sessionId:     session._id,
              studentId:     students[si]._id,
              classId:       cls._id,
              date:          dateStr,
              periodNumber:  slot.periodNumber,
              status:        present ? 'present' : 'absent',
              markedAt:      present ? new Date(startedAt.getTime() + rInt(2, 20) * 60000) : null,
              rssiValues,
              totalDuration: present ? rInt(1700, 1850) : 0,
              isOverride:    false,
            });
          }
          await Attendance.insertMany(records);
          totalAttendance += records.length;
        }
      }
    }
    console.log(`   ✓ ${totalSessions} sessions, ${totalAttendance} attendance records\n`);

    /* 6. Add one ACTIVE session today (so the live indicator shows up) */
    console.log('🔴 Creating today\'s live session…');
    const now         = new Date();
    const liveClass   = classes[0];
    const liveDevice  = devices[0];

    await Session.create({
      classId:       liveClass._id,
      deviceId:      liveDevice._id,
      periodNumber:  1,
      date:          now.toISOString().split('T')[0],
      status:        'active',
      startedAt:     new Date(now.getTime() - 25 * 60000),
      currentToken:  uuid(),
      tokenExpiresAt: new Date(now.getTime() + 5 * 60000),
    });

    // Mark some students present for the live session
    const liveSession = await Session.findOne({ status: 'active' });
    const todayStr = now.toISOString().split('T')[0];
    const liveRecords = students.map((s, i) => ({
      sessionId:    liveSession._id,
      studentId:    s._id,
      classId:      liveClass._id,
      date:         todayStr,
      periodNumber: 1,
      status:       Math.random() < 0.75 ? 'present' : 'absent',
      markedAt:     new Date(now.getTime() - rInt(1, 20) * 60000),
      rssiValues:   [rInt(-70, -45), rInt(-70, -45), rInt(-70, -45)],
      totalDuration: rInt(1200, 1500),
      isOverride:   false,
    }));
    await Attendance.insertMany(liveRecords);
    console.log('   ✓ Live session active for CS301\n');

    /* 7. Print summary */
    console.log('═══════════════════════════════════════════════════');
    console.log('✅  SEED COMPLETE — Login credentials:');
    console.log('───────────────────────────────────────────────────');
    console.log('  ADMIN      admin@sams.com       / admin123456');
    console.log('  HOD        hod@sams.com         / hod123456');
    console.log('  Professor  arjun@sams.com       / prof123456');
    console.log('  Professor  nisha@sams.com       / prof123456');
    console.log('  Professor  rahul@sams.com       / prof123456');
    console.log('  Student    aditya@student.sams.com / student123');
    console.log('───────────────────────────────────────────────────');
    console.log('  📊 Data created:');
    console.log(`     Users:      ${1 + 1 + PROFESSORS.length + STUDENTS_RAW.length}`);
    console.log(`     Devices:    ${DEVICES_RAW.length} (1 with tamper alert)`);
    console.log(`     Classes:    ${CLASS_TEMPLATES.length}`);
    console.log(`     Sessions:   ${totalSessions + 1} (1 live)`);
    console.log(`     Records:    ${totalAttendance + students.length}`);
    console.log('───────────────────────────────────────────────────');
    console.log('  ⚠️  At-risk students for demo:');
    console.log('     Karan Mehta    CS2024005  ~45% attendance');
    console.log('     Vikram Joshi   CS2024007  ~45% attendance');
    console.log('     Divya Krishnan CS2024010  ~65% attendance');
    console.log('     Ravi Tiwari    CS2024011  ~65% attendance');
    console.log('═══════════════════════════════════════════════════\n');

    process.exit(0);
  } catch (err) {
    console.error('\n❌ Seed failed:', err.message);
    console.error(err);
    process.exit(1);
  }
}

seed();