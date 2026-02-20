const cron = require('node-cron');
const Class = require('../models/Class');
const Session = require('../models/Session');
const rotateToken = require('./tokenHelper');

const getDayName = () => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[new Date().getDay()];
};

const getTimeString = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const startScheduler = () => {
  console.log('⏰ Session scheduler started');

  // Every minute — check if any class should start or end
  cron.schedule('* * * * *', async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const dayName = getDayName();
      const currentTime = getTimeString();

      const allClasses = await Class.find({ isActive: true });

      for (const cls of allClasses) {
        for (const slot of cls.schedule) {
          if (slot.day !== dayName) continue;

          // START session
          if (slot.startTime === currentTime) {
            const existing = await Session.findOne({
              classId: cls._id,
              date: today,
              periodNumber: slot.periodNumber,
            });

            if (!existing) {
              const Attendance = require('../models/Attendance');
              const { v4: uuidv4 } = require('uuid');

              const session = await Session.create({
                classId: cls._id,
                deviceId: slot.deviceId,
                date: today,
                periodNumber: slot.periodNumber,
                currentToken: uuidv4(),
                tokenExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
                tokenHistory: [],
                status: 'active',
              });

              // Pre-create absent records
              const absentRecords = cls.students.map((studentId) => ({
                studentId,
                sessionId: session._id,
                classId: cls._id,
                date: today,
                periodNumber: slot.periodNumber,
                status: 'absent',
                duration: 0,
                markedBy: 'system',
              }));

              if (absentRecords.length > 0) {
                await Attendance.insertMany(absentRecords, { ordered: false });
              }

              console.log(`⏰ Auto-started session — ${cls.subject}, Period ${slot.periodNumber}`);
            }
          }

          // CLOSE session
          if (slot.endTime === currentTime) {
            const session = await Session.findOne({
              classId: cls._id,
              date: today,
              periodNumber: slot.periodNumber,
              status: 'active',
            });

            if (session) {
              session.status = 'closed';
              session.endedAt = new Date();
              await session.save();
              console.log(`⏰ Auto-closed session — ${cls.subject}, Period ${slot.periodNumber}`);
            }
          }
        }
      }
    } catch (err) {
      console.error('Scheduler error:', err.message);
    }
  });

  // Every 5 minutes — rotate tokens for all active sessions
  cron.schedule('*/5 * * * *', async () => {
    try {
      const activeSessions = await Session.find({ status: 'active' });
      for (const session of activeSessions) {
        if (new Date() > session.tokenExpiresAt) {
          await rotateToken(session);
          console.log(`🔄 Auto-rotated token — Session: ${session._id}`);
        }
      }
    } catch (err) {
      console.error('Token rotation error:', err.message);
    }
  });
};

module.exports = startScheduler;