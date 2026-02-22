const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['admin', 'professor', 'hod', 'student'], required: true },
    studentId: { type: String, sparse: true, unique: true },
    department: { type: String },
    phone: { type: String },
    parentEmail: { type: String, lowercase: true },
    attendanceStreak: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastUpdated: { type: Date },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ✅ REMOVED index: true from fields above — unique: true already creates the index
// No need for schema.index() calls either

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (entered) {
  return await bcrypt.compare(entered, this.password);
};

const User = mongoose.model('User', userSchema);
module.exports = User;