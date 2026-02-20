const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const sessionSchema = new mongoose.Schema({
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Class',
    required: true,
  },
  deviceId: {
    type: String,
    required: true,
  },
  date: {
    type: String,
    required: true,
  },
  periodNumber: {
    type: Number,
    required: true,
  },
  currentToken: {
    type: String,
    default: () => uuidv4(),
  },
  tokenExpiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 5 * 60 * 1000),
  },
  tokenHistory: {
    type: [String],
    default: [],
  },
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active',
  },
  requiredDuration: {
    type: Number,
    default: 1800,
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  endedAt: {
    type: Date,
  },
}, { timestamps: true });

sessionSchema.index(
  { classId: 1, date: 1, periodNumber: 1 },
  { unique: true }
);

const Session = mongoose.model('Session', sessionSchema);
module.exports = Session;