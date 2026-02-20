const express = require('express');
const router = express.Router();
const { register, login, getMe } = require('../controllers/authController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.post('/register', verifyToken, requireRole('admin'), register);
router.post('/login', login);
router.get('/me', verifyToken, getMe);

module.exports = router;