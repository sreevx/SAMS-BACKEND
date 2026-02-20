const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: true,
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true,
  },
  date: {
    type: String, // "2025-02-20"
    required: true,
  },
  periodNumber: {
    type: Number,
    required: true,
  },
  duration: {
    type: Number, // seconds the student was present
    default: 0,
  },
  avgRSSI: {
    type: Number, // average signal strength
    default: 0,
  },
  tokenUsed: {
    type: String, // which token was valid at submission
  },
  status: {
    type: String,
    enum: ['present', 'absent'],
    default: 'absent',
  },
  markedAt: {
    type: Date,
  },
  markedBy: {
    type: String,
    enum: ['system', 'manual'],
    default: 'system',
  },
  overrideReason: { type: String },
overriddenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Compound unique index — one attendance record per student per session
attendanceSchema.index(
  { studentId: 1, sessionId: 1 },
  { unique: true }
);

const Attendance = mongoose.model('Attendance', attendanceSchema);
module.exports = Attendance;