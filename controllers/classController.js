const Class = require('../models/Class');

// POST /api/classes
const createClass = async (req, res) => {
  try {
    const { subject, subjectCode, department, semester, professorId, students, schedule } = req.body;

    const newClass = await Class.create({
      subject, subjectCode, department, semester,
      professorId, students: students || [], schedule: schedule || [],
    });

    res.status(201).json({ success: true, message: 'Class created', data: newClass });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/classes
const getAllClasses = async (req, res) => {
  try {
    const classes = await Class.find()
      .populate('professorId', 'name email')
      .populate('students', 'name email studentId');
    res.status(200).json({ success: true, count: classes.length, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/classes/:id
const getClass = async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id)
      .populate('professorId', 'name email')
      .populate('students', 'name email studentId');
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.status(200).json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/classes/:id/enroll
const enrollStudents = async (req, res) => {
  try {
    const { studentIds } = req.body;
    const cls = await Class.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { students: { $each: studentIds } } },
      { new: true }
    ).populate('students', 'name email studentId');
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.status(200).json({ success: true, message: 'Students enrolled', data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { createClass, getAllClasses, getClass, enrollStudents };