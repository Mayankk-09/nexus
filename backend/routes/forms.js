const express = require('express');
const router = express.Router();
const ImportantForm = require('../models/ImportantForm');
const { protect, teacherOnly } = require('../middleware/authMiddleware');

// @route   POST /api/forms
// @desc    Create an administrative form alert (Teacher/Admin)
router.post('/', protect, teacherOnly, async (req, res) => {
  const { title, link, dueDate } = req.body;

  if (!title || !link || !dueDate) {
    return res.status(400).json({ message: 'Title, Link, and Due Date are required.' });
  }

  try {
    const form = await ImportantForm.create({
      title,
      link,
      dueDate: new Date(dueDate)
    });
    res.status(201).json(form);
  } catch (err) {
    console.error('Error creating form alert:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/forms
// @desc    Get all active forms for the student
router.get('/', protect, async (req, res) => {
  try {
    const forms = await ImportantForm.find().sort({ dueDate: 1 });
    
    // Map completed status for student
    const result = forms.map(form => {
      const isCompleted = form.completedBy.includes(req.user._id);
      return {
        _id: form._id,
        title: form.title,
        link: form.link,
        dueDate: form.dueDate,
        isCompleted
      };
    });

    res.json(result);
  } catch (err) {
    console.error('Error fetching forms:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/forms/:id/complete
// @desc    Mark a form as completed by student
router.post('/:id/complete', protect, async (req, res) => {
  try {
    const form = await ImportantForm.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    if (!form.completedBy.includes(req.user._id)) {
      form.completedBy.push(req.user._id);
      await form.save();
    }

    res.json({ message: 'Form marked as completed', success: true });
  } catch (err) {
    console.error('Error completing form:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
