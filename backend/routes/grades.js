const express = require('express');
const router = express.Router();
const Grade = require('../models/Grade');
const User = require('../models/User');
const { protect, teacherOnly } = require('../middleware/authMiddleware');

// @route   GET /api/grades/students/:classGroup
// @desc    Get all students in a class group for grading
router.get('/students/:classGroup', protect, teacherOnly, async (req, res) => {
  try {
    const students = await User.find({ role: 'student', classGroup: req.params.classGroup })
      .select('name email classGroup')
      .sort({ name: 1 });

    res.json(students);
  } catch (err) {
    console.error('Error fetching students for grading:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/grades/upload
// @desc    Upload marks for a class group in bulk
// @body    { classGroup, subject, examType, maxMarks, gradesData: [{ studentId, marks }] }
router.post('/upload', protect, teacherOnly, async (req, res) => {
  const { subject, examType, maxMarks, gradesData } = req.body;

  if (!subject || !examType || !maxMarks || !gradesData || !Array.isArray(gradesData)) {
    return res.status(400).json({ message: 'Invalid payload' });
  }

  try {
    const promises = gradesData.map(item => {
      return Grade.findOneAndUpdate(
        { studentId: item.studentId, subject, examType },
        { 
          teacherId: req.user._id, 
          marks: Number(item.marks), 
          maxMarks: Number(maxMarks) 
        },
        { upsert: true, new: true }
      );
    });

    await Promise.all(promises);
    res.status(200).json({ message: 'Marks uploaded successfully' });
  } catch (err) {
    console.error('Error uploading grades:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/grades/my
// @desc    Get all grades for the logged-in student
router.get('/my', protect, async (req, res) => {
  try {
    const grades = await Grade.find({ studentId: req.user._id })
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 });

    res.json(grades);
  } catch (err) {
    console.error('Error fetching student grades:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/grades/class
// @desc    Get class grade sheet for a subject
router.get('/class', protect, teacherOnly, async (req, res) => {
  const { classGroup, subject } = req.query;
  if (!classGroup || !subject) {
    return res.status(400).json({ message: 'Class Group and Subject parameters required' });
  }

  try {
    const students = await User.find({ role: 'student', classGroup }).select('name email');
    const grades = await Grade.find({ subject });

    // Get all unique exam types dynamically
    const examTypes = [...new Set(grades.map(g => g.examType))].sort();

    // Combine data
    const studentGrades = students.map(student => {
      const studentMarks = grades.filter(g => g.studentId.toString() === student._id.toString());
      const scores = {};
      
      studentMarks.forEach(m => {
        scores[m.examType] = `${m.marks}/${m.maxMarks}`;
      });

      return {
        studentId: student._id,
        name: student.name,
        email: student.email,
        scores
      };
    });

    res.json({ examTypes, studentGrades });
  } catch (err) {
    console.error('Error fetching class grades:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
