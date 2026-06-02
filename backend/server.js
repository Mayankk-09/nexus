const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  }
});

app.use(cors());
app.use(express.json());

// Routes will be imported here
const authRoutes = require('./routes/auth');
const attendanceRoutes = require('./routes/attendance');
const assignmentRoutes = require('./routes/assignments');
const timetableRoutes = require('./routes/timetable');
const gradeRoutes = require('./routes/grades');
const formRoutes = require('./routes/forms');

app.use('/api/auth', authRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/forms', formRoutes);

const crypto = require('crypto');

app.locals.activeQRs = {}; // In-memory store for active QR keys per session

// Socket.io for Real-time QR Sync
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  let sessionInterval = null;

  socket.on('join-session', (sessionId) => {
    socket.join(sessionId);
    console.log(`Socket ${socket.id} joined session ${sessionId}`);
  });

  socket.on('start-qr-stream', (sessionId) => {
    // Teacher starts the stream
    if (sessionInterval) clearInterval(sessionInterval);
    
    // Initial State
    let previousKey = crypto.randomBytes(16).toString('hex');
    let currentKey = crypto.createHash('sha256').update(previousKey).digest('hex');
    const colors = ['red', 'blue', 'green', 'yellow', 'purple'];
    
    app.locals.activeQRs[sessionId] = { previousKey, currentKey };

    // Emit every 5 seconds
    sessionInterval = setInterval(() => {
      previousKey = currentKey;
      currentKey = crypto.createHash('sha256').update(previousKey).digest('hex');
      const colorBorder = colors[Math.floor(Math.random() * colors.length)];
      
      app.locals.activeQRs[sessionId] = { previousKey, currentKey };

      io.to(sessionId).emit('qr-sync', {
        sessionId,
        key: currentKey,
        colorBorder,
        timestamp: Date.now()
      });
    }, 5000);
  });

  socket.on('stop-qr-stream', (sessionId) => {
    if (sessionInterval) clearInterval(sessionInterval);
    delete app.locals.activeQRs[sessionId];
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    if (sessionInterval) clearInterval(sessionInterval);
  });
});

const PORT = process.env.PORT || 5000;

const connectDB = async () => {
  const primaryURI = process.env.MONGO_URI;
  const localURI = 'mongodb://127.0.0.1:27017/attendanceapp';

  if (primaryURI && !primaryURI.includes('127.0.0.1') && !primaryURI.includes('localhost')) {
    try {
      console.log('Attempting to connect to primary MongoDB Atlas...');
      await mongoose.connect(primaryURI);
      console.log('Connected to MongoDB Atlas successfully.');
      return;
    } catch (err) {
      console.error('Failed to connect to MongoDB Atlas:', err.message);
      console.log('Attempting to fall back to local MongoDB...');
    }
  }

  try {
    await mongoose.connect(localURI);
    console.log('Connected to local MongoDB successfully.');
  } catch (err) {
    console.error('Failed to connect to local MongoDB:', err.message);
    console.warn('\n================================================================');
    console.warn('WARNING: Could not connect to either MongoDB Atlas or local MongoDB.');
    console.warn('To fix this:');
    console.warn('1. Whitelist your current IP address in your MongoDB Atlas cluster:');
    console.warn('   https://www.mongodb.com/docs/atlas/security-whitelist/');
    console.warn('2. Or, ensure MongoDB Community Server is installed and running locally.');
    console.warn('================================================================\n');
  }
};

connectDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});

