const express = require('express');
const router = express.Router();
const Assignment = require('../models/Assignment');
const { protect, teacherOnly } = require('../middleware/authMiddleware');

// Get all assignments
router.get('/', protect, async (req, res) => {
  try {
    // If student, get all. If teacher, maybe get only theirs.
    // For simplicity, students see all assignments (in a real app, it would be filtered by class)
    const assignments = await Assignment.find().populate('teacherId', 'name').sort({ createdAt: -1 });
    res.json(assignments);
  } catch (err) {
    console.error('Error fetching assignments:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Create assignment
router.post('/', protect, teacherOnly, async (req, res) => {
  try {
    const { title, description, fileUrl } = req.body;
    const assignment = await Assignment.create({
      teacherId: req.user._id,
      title,
      description,
      fileUrl
    });
    res.status(201).json(assignment);
  } catch (err) {
    console.error('Error creating assignment:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
