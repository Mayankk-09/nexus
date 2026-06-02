const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// Set up Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: process.env.SMTP_PORT || 2525,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  }
});

// Helper to send/mock verification email
const sendOTPEmail = async (email, otp) => {
  console.log('\n================================================================');
  console.log('📬  [EMAIL OTP CODE SENT]');
  console.log(`To: ${email}`);
  console.log(`Verification Code: ${otp}`);
  console.log('================================================================\n');

  if (!process.env.SMTP_USER || process.env.SMTP_USER === 'mock' || process.env.SMTP_USER === '') {
    return;
  }

  try {
    const mailOptions = {
      from: '"Nexus Attendance System" <no-reply@nexuscollege.edu>',
      to: email,
      subject: 'Your Nexus Account Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #cbd5e1; border-radius: 12px; background-color: #f8fafc;">
          <h2 style="color: #0891b2; text-align: center;">Nexus Account Verification</h2>
          <p>Hi there,</p>
          <p>Thank you for registering on the Nexus Attendance Management System. Please use the verification code below to activate your account. This code is valid for 10 minutes:</p>
          <div style="text-align: center; margin: 30px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #0891b2; background: #e0f7fa; padding: 10px 25px; border-radius: 8px; border: 1px dashed #0891b2;">${otp}</span>
          </div>
          <p style="color: #64748b; font-size: 13px;">If you did not sign up for this account, please ignore this email.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;">
          <p style="color: #94a3b8; font-size: 11px; text-align: center;">Nexus College Attendance Team</p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Nodemailer failed to send OTP (using console code fallback):', error.message);
  }
};

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secret', {
    expiresIn: '30d',
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user (Student or Teacher)
router.post('/register', async (req, res) => {
  const { name, email, password, role, adminKey, classGroup } = req.body;

  try {
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    if (role === 'teacher') {
      const EXPECTED_ADMIN_KEY = process.env.ADMIN_KEY || 'admin123';
      if (adminKey !== EXPECTED_ADMIN_KEY) {
        return res.status(401).json({ message: 'Invalid Admin Key for Teacher registration' });
      }
    }

    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = await User.create({
      name,
      email,
      password,
      role: role === 'teacher' ? 'teacher' : 'student',
      classGroup: role === 'student' ? classGroup : undefined,
      isVerified: false,
      otpCode,
      otpExpires
    });

    if (user) {
      await sendOTPEmail(user.email, otpCode);
      
      res.status(201).json({
        message: 'Account created! Please enter the 6-digit OTP code sent to your email.',
        needsVerification: true,
        email: user.email
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Error during registration:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/auth/login
// @desc    Auth user & get token
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isVerified) {
      return res.status(401).json({ 
        message: 'Please verify your account first.',
        needsVerification: true,
        email: user.email
      });
    }

    const isMatch = await user.matchPassword(password);
    if (isMatch) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        classGroup: user.classGroup,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify user email using OTP code
router.post('/verify-otp', async (req, res) => {
  const { email, otpCode } = req.body;

  if (!email || !otpCode) {
    return res.status(400).json({ message: 'Email and OTP code are required.' });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Account is already verified.' });
    }

    if (user.otpCode !== otpCode) {
      return res.status(400).json({ message: 'Invalid verification code.' });
    }

    if (user.otpExpires < Date.now()) {
      return res.status(400).json({ message: 'Verification code has expired.' });
    }

    user.isVerified = true;
    user.otpCode = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.json({
      message: 'Account verified successfully! You can now log in.',
      success: true
    });
  } catch (error) {
    console.error('Error during OTP verification:', error);
    res.status(500).json({ message: 'Server Error during OTP verification' });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend verification OTP code
router.post('/resend-otp', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: 'Email is required.' });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Account is already verified.' });
    }

    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otpCode = newOtp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendOTPEmail(user.email, newOtp);

    res.json({
      message: 'A new verification code has been generated and sent.',
      success: true
    });
  } catch (error) {
    console.error('Error resending OTP:', error);
    res.status(500).json({ message: 'Server Error during OTP resend' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// @route   PUT /api/auth/update-class
// @desc    Update student's class group
router.put('/update-class', protect, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(400).json({ message: 'Only students can have class groups.' });
    }

    const { classGroup } = req.body;
    if (!classGroup || classGroup.trim() === '') {
      return res.status(400).json({ message: 'Class group is required.' });
    }

    const user = await User.findById(req.user._id);
    user.classGroup = classGroup.trim();
    await user.save();

    res.json({
      message: 'Class group updated successfully!',
      classGroup: user.classGroup
    });
  } catch (error) {
    console.error('Error updating class group:', error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;
