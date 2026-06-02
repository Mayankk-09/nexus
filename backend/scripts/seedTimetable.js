const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ClassSchedule = require('../models/ClassSchedule');
require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/attendanceapp';

const seedData = async () => {
  try {
    console.log('Connecting to database...');
    await mongoose.connect(MONGO_URI);
    console.log('Database connected successfully.');

    // 1. Check or Create Mock Teachers
    let teachers = await User.find({ role: 'teacher' });

    if (teachers.length < 4) {
      console.log('Fewer than 4 teachers found. Creating mock teachers...');
      const mockTeachers = [
        { name: 'Dr. John Doe', email: 'teacher1@college.edu', role: 'teacher', isVerified: true },
        { name: 'Prof. Sarah Smith', email: 'teacher2@college.edu', role: 'teacher', isVerified: true },
        { name: 'Dr. Alan Turing', email: 'teacher3@college.edu', role: 'teacher', isVerified: true },
        { name: 'Prof. Grace Hopper', email: 'teacher4@college.edu', role: 'teacher', isVerified: true },
      ];

      for (let t of mockTeachers) {
        const existing = await User.findOne({ email: t.email });
        if (!existing) {
          const salt = await bcrypt.genSalt(10);
          const hashedPassword = await bcrypt.hash('password123', salt);
          await User.create({
            ...t,
            password: hashedPassword
          });
          console.log(`Created teacher: ${t.email} (password: password123)`);
        }
      }
      teachers = await User.find({ role: 'teacher' });
    }

    console.log(`Using ${teachers.length} teachers for scheduling.`);

    // 2. Clear old schedules
    await ClassSchedule.deleteMany({});
    console.log('Cleared existing schedules.');

    // 3. Define schedules
    // Helper to map teacher ID
    const tId = (index) => teachers[index % teachers.length]._id;

    const schedules = [
      // Monday
      { classGroup: 'Class A', subject: 'Maths', teacherId: tId(0), day: 'Monday', startTime: '09:00', endTime: '10:00' },
      { classGroup: 'Class B', subject: 'Computational Maths', teacherId: tId(0), day: 'Monday', startTime: '10:00', endTime: '11:00' },
      { classGroup: 'Class C', subject: 'Computer Science', teacherId: tId(1), day: 'Monday', startTime: '11:00', endTime: '12:00' },
      { classGroup: 'Class D', subject: 'Physics', teacherId: tId(2), day: 'Monday', startTime: '12:00', endTime: '13:00' },
      
      // Tuesday
      { classGroup: 'Class B', subject: 'Maths', teacherId: tId(3), day: 'Tuesday', startTime: '09:00', endTime: '10:00' },
      { classGroup: 'Class A', subject: 'Linear Programming', teacherId: tId(2), day: 'Tuesday', startTime: '10:00', endTime: '11:00' },
      { classGroup: 'Class D', subject: 'English', teacherId: tId(1), day: 'Tuesday', startTime: '11:00', endTime: '12:00' },
      { classGroup: 'Class C', subject: 'Physics', teacherId: tId(2), day: 'Tuesday', startTime: '12:00', endTime: '13:00' },

      // Wednesday
      { classGroup: 'Class A', subject: 'Maths', teacherId: tId(0), day: 'Wednesday', startTime: '09:00', endTime: '10:00' },
      { classGroup: 'Class B', subject: 'Computational Maths', teacherId: tId(0), day: 'Wednesday', startTime: '10:00', endTime: '11:00' },
      { classGroup: 'Class C', subject: 'Computer Science', teacherId: tId(1), day: 'Wednesday', startTime: '11:00', endTime: '12:00' },
      { classGroup: 'Class D', subject: 'Physics', teacherId: tId(2), day: 'Wednesday', startTime: '12:00', endTime: '13:00' },

      // Thursday
      { classGroup: 'Class B', subject: 'Maths', teacherId: tId(3), day: 'Thursday', startTime: '09:00', endTime: '10:00' },
      { classGroup: 'Class A', subject: 'Linear Programming', teacherId: tId(2), day: 'Thursday', startTime: '10:00', endTime: '11:00' },
      { classGroup: 'Class D', subject: 'English', teacherId: tId(1), day: 'Thursday', startTime: '11:00', endTime: '12:00' },
      { classGroup: 'Class C', subject: 'Physics', teacherId: tId(2), day: 'Thursday', startTime: '12:00', endTime: '13:00' },

      // Friday
      { classGroup: 'Class A', subject: 'Maths', teacherId: tId(0), day: 'Friday', startTime: '09:00', endTime: '10:00' },
      { classGroup: 'Class B', subject: 'Linear Programming', teacherId: tId(2), day: 'Friday', startTime: '10:00', endTime: '11:00' },
      { classGroup: 'Class C', subject: 'Computer Science', teacherId: tId(1), day: 'Friday', startTime: '11:00', endTime: '12:00' },
      { classGroup: 'Class D', subject: 'English', teacherId: tId(1), day: 'Friday', startTime: '12:00', endTime: '13:00' }
    ];

    await ClassSchedule.insertMany(schedules);
    console.log('Seeded weekly college schedules successfully.');

  } catch (error) {
    console.error('Error seeding data:', error);
  } finally {
    mongoose.disconnect();
    console.log('Disconnected from database.');
  }
};

seedData();
