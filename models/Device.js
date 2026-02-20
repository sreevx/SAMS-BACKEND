const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const deviceSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: [true, 'Device ID is required'],
    unique: true,
    trim: true,
  },
  secretKey: {
    type: String,
    required: [true, 'Secret key is required'],
    select: false,
  },
  classroomName: {
    type: String,
    required: [true, 'Classroom name is required'],
    trim: true,
  },
  building: {
    type: String,
    trim: true,
  },
  floor: {
    type: String,
    trim: true,
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
  lastSeen: {
    type: Date,
  },
  tamperAlerts: [
    {
      timestamp: { type: Date, default: Date.now },
      resolved: { type: Boolean, default: false },
      resolvedAt: { type: Date },
    },
  ],
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, { timestamps: true });

// Hash secret key before saving
deviceSchema.pre('save', async function () {
  if (!this.isModified('secretKey')) return;
  this.secretKey = await bcrypt.hash(this.secretKey, 12);
});

// Method to verify secret key
deviceSchema.methods.verifySecretKey = async function (enteredKey) {
  return await bcrypt.compare(enteredKey, this.secretKey);
};

const Device = mongoose.model('Device', deviceSchema);
module.exports = Device;