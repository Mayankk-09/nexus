const mongoose = require('mongoose');

const classScheduleSchema = new mongoose.Schema({
  classGroup: { type: String, required: true },
  subject: { type: String, required: true },
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], required: true },
  startTime: { type: String, required: true }, // Format "HH:MM" (e.g. "09:00")
  endTime: { type: String, required: true }    // Format "HH:MM" (e.g. "10:00")
});

module.exports = mongoose.model('ClassSchedule', classScheduleSchema);
