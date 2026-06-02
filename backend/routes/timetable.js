const express = require('express');
const router = express.Router();
const ClassSchedule = require('../models/ClassSchedule');
const { protect, teacherOnly } = require('../middleware/authMiddleware');

// @route   GET /api/timetable/student
// @desc    Get student's class group timetable
router.get('/student', protect, async (req, res) => {
  try {
    const classGroup = req.user.classGroup;
    if (!classGroup) {
      return res.status(400).json({ message: 'No Class Group assigned to this student.' });
    }

    const schedule = await ClassSchedule.find({ classGroup })
      .populate('teacherId', 'name email')
      .sort({ startTime: 1 });

    res.json(schedule);
  } catch (err) {
    console.error('Error fetching student timetable:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/timetable/teacher
// @desc    Get teacher's teaching slots
router.get('/teacher', protect, teacherOnly, async (req, res) => {
  try {
    const schedule = await ClassSchedule.find({ teacherId: req.user._id })
      .sort({ startTime: 1 });

    res.json(schedule);
  } catch (err) {
    console.error('Error fetching teacher timetable:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/timetable/current
// @desc    Get current active slot for a teacher (supports auto-detection)
// @query   day (optional), time (optional, e.g. "09:30") - for off-hour testing
router.get('/current', protect, teacherOnly, async (req, res) => {
  try {
    const queryDay = req.query.day;
    const queryTime = req.query.time;

    let currentDay;
    let currentTime;

    if (queryDay && queryTime) {
      currentDay = queryDay;
      currentTime = queryTime;
    } else {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      currentDay = days[now.getDay()];
      
      const hours = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      currentTime = `${hours}:${mins}`;
    }

    // Find if teacher has an active slot
    const slots = await ClassSchedule.find({ teacherId: req.user._id, day: currentDay });
    
    // Find the one that overlaps the time
    const activeSlot = slots.find(slot => {
      return slot.startTime <= currentTime && slot.endTime >= currentTime;
    });

    if (!activeSlot) {
      return res.json({ active: false, message: 'No class scheduled at this time.' });
    }

    res.json({
      active: true,
      slot: activeSlot
    });
  } catch (err) {
    console.error('Error fetching current slot:', err);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
