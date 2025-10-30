const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { authMiddleware } = require('../middleware/auth');
const MFAService = require('../services/MFAService');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mfa-enterprise-secret-key-2024';

// Get User model based on database connection
const getUser = () => {
  if (mongoose.connection.readyState === 1) {
    return require('../models/User');
  } else {
    return require('../models/InMemoryUser');
  }
};

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts, please try again later.' }
});

// Primary authentication
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { username, password, deviceInfo } = req.body;
    const User = getUser();
    
    const user = await User.findOne({ username, isActive: true });
  if (!user || user.isLocked()) {
      return res.status(401).json({ error: 'Invalid credentials or account locked' });
    }

    const isValid = await user.comparePassword(password);
    if (!isValid) {
      user.loginAttempts += 1;
      if (user.loginAttempts >= 5) {
        user.lockUntil = Date.now() + 30 * 60 * 1000;
      }
      await user.save();
      
      // Log failed login attempt
      const MonitoringService = require('../services/MonitoringService');
      MonitoringService.logEvent('login_failure', {
        userId: user._id || user.id,
        username: user.username,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Reset failed attempts
    user.loginAttempts = 0;
    user.lockUntil = undefined;

    // Calculate risk score
    const riskScore = MFAService.calculateRiskScore({
      isNewDevice: !user.trustedDevices.some(d => d.deviceId === deviceInfo?.deviceId),
      isUnusualLocation: false,
      recentFailedAttempts: user.loginAttempts
    });

    user.riskScore = riskScore;
    await user.save();

    // Log successful login
    const MonitoringService = require('../services/MonitoringService');
    MonitoringService.logEvent('login_success', {
      userId: user._id || user.id,
      username: user.username,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    // Get security requirements
    const securityReqs = user.getSecurityRequirements();

// Check if MFA setup is needed
    if (!user.mfaEnabled) {
      const mfaToken = jwt.sign(
        { 
          userId: user._id, 
          username: user.username, 
          stage: 'mfa_setup',
          securityLevel: user.securityLevel
        },
        JWT_SECRET,
        { expiresIn: '15m' }
      );
      
res.json({
        message: 'MFA setup required',
        mfaToken,
        needsSetup: true,
        user: {
          fullName: user.fullName,
          role: user.role,
          department: user.department,
          securityLevel: user.securityLevel
        },
        requiredMethods: securityReqs.required,
        additionalOptions: securityReqs.optional
      });
    } else {
      // Generate MFA challenge token
      const mfaToken = jwt.sign(
        { 
          userId: user._id, 
          username: user.username, 
          stage: 'mfa_pending',
          securityLevel: user.securityLevel
        },
        JWT_SECRET,
        { expiresIn: '10m' }
      );

res.json({
        message: 'Primary authentication successful',
        mfaToken,
        user: {
          fullName: user.fullName,
          role: user.role,
          department: user.department,
          securityLevel: user.securityLevel
        },
        requiredMethods: securityReqs.required,
        additionalOptions: securityReqs.optional,
        riskScore
      });
    }

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Get user profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let userData;
    if (mongoose.connection.readyState === 1) {
      // MongoDB - use select method
      userData = await User.findById(req.user.userId).select('-password -totpSecret');
    } else {
      // In-memory - manually exclude fields
      const { password, totpSecret, ...userWithoutSecrets } = user;
      userData = userWithoutSecrets;
    }
    
    res.json(userData);
  } catch (error) {
    console.error('❌ Error fetching profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile (limited fields)
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { fullName, email, phone } = req.body;
    const User = getUser();
    
    // Validate email and phone if provided
    if (email && !MFAService.validateEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    
    if (phone && !MFAService.validatePhoneNumber(phone)) {
      return res.status(400).json({ error: 'Invalid phone number format (use +1234567890)' });
    }

    const updates = {};
    if (fullName) updates.fullName = fullName;
    if (email) updates.email = email;
    if (phone) updates.phone = phone;

    let user;
    if (mongoose.connection.readyState === 1) {
      user = await User.findByIdAndUpdate(
        req.user.userId,
        updates,
        { new: true, runValidators: true }
      ).select('-password -totpSecret');
    } else {
      user = await User.findByIdAndUpdate(req.user.userId, updates);
      if (user) {
        const { password, totpSecret, ...userData } = user;
        user = userData;
      }
    }
    
res.json(user);
  } catch (error) {
    console.error('❌ Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;