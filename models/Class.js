const mongoose = require('mongoose');

const scheduleSlotSchema = new mongoose.Schema({
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    required: true,
  },
  startTime: {
    type: String, // "09:00"
    required: true,
  },
  endTime: {
    type: String, // "10:00"
    required: true,
  },
  periodNumber: {
    type: Number,
    required: true,
  },
  deviceId: {
    type: String,
    required: true, // which ESP32 classroom
  },
});

const classSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
  },
  subjectCode: {
    type: String,
    required: [true, 'Subject code is required'],
    trim: true,
    uppercase: true,
  },
  department: {
    type: String,
    required: true,
    trim: true,
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8,
  },
  professorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  hodId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  students: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  schedule: [scheduleSlotSchema],
  isActive: {
    type: Boolean,
    default: true,
  },
}, { timestamps: true });

const Class = mongoose.model('Class', classSchema);
module.exports = Class;