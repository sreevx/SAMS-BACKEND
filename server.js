const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');

require('./models/User');
require('./models/Device');
require('./models/Class');
require('./models/Session');
require('./models/Attendance');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/auth',       require('./routes/auth'));
app.use('/api/users',      require('./routes/users'));       // ← NEW
app.use('/api/devices',    require('./routes/devices'));
app.use('/api/sessions',   require('./routes/sessions'));
app.use('/api/classes',    require('./routes/classes'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/analytics',  require('./routes/analytics'));
app.use('/api/export', require('./routes/export'));

app.get('/', (req, res) => res.json({ message: 'SAMS Backend running ✅' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong on the server' });
});

mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    family: 4,   // ← forces IPv4, fixes most DNS issues on Windows
  })
  .then(() => {
    console.log('MongoDB connected ✅');
    const startScheduler = require('./utils/scheduler');
    startScheduler();
    app.listen(process.env.PORT || 5000, () => {
      console.log(`Server running on port ${process.env.PORT || 5000} ✅`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed ❌', err.message);
  });