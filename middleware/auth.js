const jwt    = require('jsonwebtoken');
const User   = require('../models/User');
const Device = require('../models/Device');

/* ── protect — verifies JWT token ───────────────────────────────── */
const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized — no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Account has been deactivated' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Token invalid or expired' });
  }
};

/* ── authorize — restricts to specific roles ─────────────────────
   Usage: authorize('admin', 'hod')
──────────────────────────────────────────────────────────────────── */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied — requires role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
};

/* ── verifyDevice — verifies ESP32 device credentials ───────────
   Headers required: deviceid, secretkey
──────────────────────────────────────────────────────────────────── */
const verifyDevice = async (req, res, next) => {
  try {
    const deviceId  = req.headers['deviceid'];
    const secretKey = req.headers['secretkey'];

    if (!deviceId || !secretKey) {
      return res.status(401).json({ success: false, message: 'Device credentials missing' });
    }

    const device = await Device.findOne({ deviceId }).select('+secretKey');

    if (!device) {
      return res.status(401).json({ success: false, message: 'Device not recognised' });
    }

    const isValid = await device.verifySecretKey(secretKey);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Invalid device secret key' });
    }

    req.device = device;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { protect, authorize, verifyDevice };