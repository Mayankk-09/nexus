const mongoose = require('mongoose');

const attendanceSessionSchema = new mongoose.Schema({
  teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  classGroup: { type: String, required: true },
  isActive: { type: Boolean, default: true },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date }
});

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
