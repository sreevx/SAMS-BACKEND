const express = require('express');
const router = express.Router();
const { createClass, getAllClasses, getClass, enrollStudents } = require('../controllers/classController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.post('/', verifyToken, requireRole('admin'), createClass);
router.get('/', verifyToken, getAllClasses);
router.get('/:id', verifyToken, getClass);
router.post('/:id/enroll', verifyToken, requireRole('admin'), enrollStudents);

module.exports = router;