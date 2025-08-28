const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const emailService = require('../utils/emailService');
const TokenUtils = require('../utils/tokenUtils');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Generate verification token
    const verificationToken = TokenUtils.generateVerificationToken();
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create new user
    user = new User({
      firstName,
      lastName,
      email,
      password,
      phone,
      emailVerificationToken: {
        token: verificationToken,
        expiresAt: tokenExpiry
      }
    });

    await user.save();

    // For now, auto-verify email to bypass email service issues
    user.emailVerified = true;
    await user.save();

    // Generate JWT token
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '7d' });

    res.json({
      message: 'Registration successful! Welcome to Ladies Fashion!',
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified
      },
      token
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check if email is verified (except for admin users)
    if (user.role !== 'admin' && !user.emailVerified) {
      return res.status(401).json({ 
        message: 'Please verify your email before logging in',
        requiresVerification: true,
        email: user.email
      });
    }

    // If admin user has 2FA enabled, require 2FA verification
    if (user.role === 'admin' && user.twoFactorAuth.enabled) {
      return res.status(200).json({
        message: 'Two-factor authentication required',
        requires2FA: true,
        email: user.email
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Create JWT token
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    const jwtToken = TokenUtils.generateJWT(payload);

    res.json({
      message: 'Login successful',
      token: jwtToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/auth/user
// @desc    Get authenticated user
// @access  Private
router.get('/user', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, phone, preferences, bodyMeasurements, arProfile } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };
    if (bodyMeasurements) user.bodyMeasurements = { ...user.bodyMeasurements, ...bodyMeasurements };
    if (arProfile) user.arProfile = { ...user.arProfile, ...arProfile };

    await user.save();

    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/affiliate
// @desc    Generate affiliate code
// @access  Private
router.post('/affiliate', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate unique affiliate code
    const affiliateCode = `AFF${user.id.toString().slice(-6)}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    
    user.role = 'affiliate';
    user.affiliate.code = affiliateCode;
    
    await user.save();

    res.json({ affiliateCode, message: 'Affiliate account created successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/verify-email
// @desc    Verify user email with token
// @access  Public
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'Verification token is required' });
    }

    // Find user with this verification token
    const user = await User.findOne({
      'emailVerificationToken.token': token,
      'emailVerificationToken.expiresAt': { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token' });
    }

    // Mark email as verified and remove token
    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    await user.save();

    // Send welcome email
    await emailService.sendWelcomeEmail(user.email, user.firstName);

    // Create JWT token for automatic login
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    const jwtToken = TokenUtils.generateJWT(payload);

    res.json({
      message: 'Email verified successfully! Welcome to Ladies Fashion!',
      token: jwtToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/resend-verification
// @desc    Resend email verification
// @access  Public
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.emailVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    // Generate new verification token
    const verificationToken = TokenUtils.generateVerificationToken();
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    user.emailVerificationToken = {
      token: verificationToken,
      expiresAt: tokenExpiry
    };
    await user.save();

    // Send new verification email
    const emailSent = await emailService.sendVerificationEmail(email, user.firstName, verificationToken);

    if (emailSent) {
      res.json({ message: 'Verification email sent successfully' });
    } else {
      res.status(500).json({ message: 'Failed to send verification email' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Send password reset email
// @access  Public
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate reset token
    const resetToken = TokenUtils.generateResetToken();
    const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.passwordResetToken = {
      token: resetToken,
      expiresAt: tokenExpiry
    };
    await user.save();

    // Send password reset email
    const emailSent = await emailService.sendPasswordResetEmail(email, user.firstName, resetToken);

    if (emailSent) {
      res.json({ message: 'Password reset email sent successfully' });
    } else {
      res.status(500).json({ message: 'Failed to send password reset email' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password with token
// @access  Public
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required' });
    }

    // Find user with this reset token
    const user = await User.findOne({
      'passwordResetToken.token': token,
      'passwordResetToken.expiresAt': { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Update password and remove token
    user.password = newPassword;
    user.passwordResetToken = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/2fa/enable
// @desc    Enable two-factor authentication
// @access  Private
router.post('/2fa/enable', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate 2FA secret and backup codes
    const secret = TokenUtils.generateSecureString(20);
    const backupCodes = TokenUtils.generateBackupCodes();

    user.twoFactorAuth = {
      enabled: true,
      secret,
      backupCodes
    };
    await user.save();

    res.json({
      message: 'Two-factor authentication enabled',
      secret,
      backupCodes
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/2fa/disable
// @desc    Disable two-factor authentication
// @access  Private
router.post('/2fa/disable', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.twoFactorAuth = {
      enabled: false,
      secret: undefined,
      backupCodes: []
    };
    await user.save();

    res.json({ message: 'Two-factor authentication disabled' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/2fa/send-code
// @desc    Send 2FA code for admin login
// @access  Public
router.post('/2fa/send-code', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email, role: 'admin' });

    if (!user) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    if (!user.twoFactorAuth.enabled) {
      return res.status(400).json({ message: 'Two-factor authentication not enabled for this user' });
    }

    // Generate 2FA code
    const code = TokenUtils.generate2FACode();
    const tokenExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store code temporarily (in production, use Redis for this)
    user.twoFactorAuth.tempCode = code;
    user.twoFactorAuth.tempCodeExpiry = tokenExpiry;
    await user.save();

    // Send 2FA code email
    const emailSent = await emailService.send2FACode(email, user.firstName, code);

    if (emailSent) {
      res.json({ message: 'Two-factor authentication code sent successfully' });
    } else {
      res.status(500).json({ message: 'Failed to send 2FA code' });
    }
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/2fa/verify
// @desc    Verify 2FA code for admin login
// @access  Public
router.post('/2fa/verify', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ message: 'Email and code are required' });
    }

    const user = await User.findOne({ email, role: 'admin' });

    if (!user) {
      return res.status(404).json({ message: 'Admin user not found' });
    }

    if (!user.twoFactorAuth.enabled) {
      return res.status(400).json({ message: 'Two-factor authentication not enabled for this user' });
    }

    // Check if code matches and is not expired
    if (user.twoFactorAuth.tempCode !== code || 
        new Date() > new Date(user.twoFactorAuth.tempCodeExpiry)) {
      return res.status(400).json({ message: 'Invalid or expired 2FA code' });
    }

    // Clear temporary code
    user.twoFactorAuth.tempCode = undefined;
    user.twoFactorAuth.tempCodeExpiry = undefined;
    await user.save();

    // Create JWT token
    const payload = {
      user: {
        id: user.id,
        role: user.role
      }
    };

    const jwtToken = TokenUtils.generateJWT(payload);

    res.json({
      message: 'Two-factor authentication successful',
      token: jwtToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

module.exports = router; 