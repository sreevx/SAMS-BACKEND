const mongoose = require('mongoose');
require('dotenv').config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected ✅');

    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123456', 12);

    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');

    const existing = await usersCollection.findOne({ email: 'admin@sams.com' });
    if (existing) {
      console.log('Admin already exists ✅');
      process.exit(0);
    }

    await usersCollection.insertOne({
      name: 'SAMS Admin',
      email: 'admin@sams.com',
      password: hashedPassword,
      role: 'admin',
      department: 'Administration',
      isActive: true,
      attendanceStreak: { current: 0, longest: 0 },
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('Admin created ✅');
    console.log('Email: admin@sams.com');
    console.log('Password: admin123456');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
};

createAdmin();