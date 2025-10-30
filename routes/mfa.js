const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { mfaMiddleware } = require('../middleware/auth');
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

// In-memory storage for temporary data
const tempSecrets = new Map();
const otpCodes = new Map();

// Rate limiting
const mfaLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: { error: 'Too many MFA attempts, please try again later.' }
});

// Setup TOTP
router.post('/setup/totp', mfaMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const totpData = await MFAService.generateTOTP(user);
    
    // Store secret temporarily
    tempSecrets.set(req.user.userId.toString(), {
      secret: totpData.secret,
      expires: Date.now() + 15 * 60 * 1000
    });

    res.json({
      qrCode: totpData.qrCode,
      otpauthUrl: totpData.otpauthUrl,
      manualEntryKey: totpData.manualEntryKey,
      backupCodes: MFAService.generateBackupCodes(),
      userInfo: {
        fullName: user.fullName,
        department: user.department,
        securityLevel: user.securityLevel
      }
    });

  } catch (error) {
    console.error('❌ TOTP setup error:', error);
    res.status(500).json({ error: 'Failed to setup TOTP' });
  }
});

// Verify TOTP setup
router.post('/verify/totp', mfaMiddleware, async (req, res) => {
  try {
    const { token } = req.body;
    const User = getUser();
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const tempSecret = tempSecrets.get(req.user.userId.toString());
    if (!tempSecret || tempSecret.expires < Date.now()) {
  return res.status(400).json({ error: 'TOTP setup expired. Please restart setup.' });
    }

    // Verify TOTP token
    const isValid = MFAService.verifyTOTP(token, tempSecret.secret);
    if (!isValid) {
      return res.status(400).json({ error: 'Invalid TOTP code. Please check your authenticator app.' });
    }

    // Save TOTP settings
    const backupCodes = MFAService.generateBackupCodes();
    user.mfaEnabled = true;
    user.totpSecret = tempSecret.secret;
    user.mfaMethods = [{
      type: 'totp',
      verified: true,
      setupDate: new Date()
    }];
    user.backupCodes = backupCodes;
    
    await user.save();
    tempSecrets.delete(req.user.userId.toString());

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
      message: 'TOTP setup completed successfully',
      mfaToken,
      backupCodes
    });

  } catch (error) {
    console.error('❌ TOTP verification error:', error);
    res.status(500).json({ error: 'TOTP verification failed' });
  }
});

// Send SMS OTP
router.post('/send/sms', mfaLimiter, mfaMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.phone) {
      return res.status(400).json({ error: 'Phone number not configured' });
    }

const otp = await MFAService.sendSMSOTP(user.phone, user.username);
    
    // Store OTP
    const otpKey = `${req.user.userId}_sms`;
    otpCodes.set(otpKey, { 
      code: otp, 
      phone: user.phone,
      expires: Date.now() + 5 * 60 * 1000
    });
    
    res.json({ 
      message: 'SMS OTP sent successfully',
      phone: user.phone.replace(/(\+\d{1,3})\d{6}(\d{4})/, '$1******$2')
    });

  } catch (error) {
    console.error('❌ SMS OTP error:', error);
    res.status(500).json({ error: error.message || 'Failed to send SMS OTP' });
  }
});

// Send Email OTP
router.post('/send/email', mfaLimiter, mfaMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.email) {
      return res.status(400).json({ error: 'Email address not configured' });
    }

const otp = await MFAService.sendEmailOTP(user.email, user.username, user.fullName);
    
    // Store OTP
    const otpKey = `${req.user.userId}_email`;
    otpCodes.set(otpKey, { 
      code: otp, 
      email: user.email,
      expires: Date.now() + 5 * 60 * 1000
    });
    
    res.json({ 
      message: 'Email OTP sent successfully',
      email: user.email.replace(/(.{2}).*(@.*)/, '$1***$2')
    });

  } catch (error) {
    console.error('❌ Email OTP error:', error);
    res.status(500).json({ error: error.message || 'Failed to send email OTP' });
  }
});

// Verify biometric (separate endpoint for better handling)
router.post('/verify/biometric', mfaLimiter, mfaMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

// Simulate biometric verification (95% success rate)
    const isValid = Math.random() > 0.05;

    if (!isValid) {
      return res.status(400).json({ error: 'Biometric verification failed' });
    }
    res.json({ message: 'Biometric verification successful' });

  } catch (error) {
    console.error('❌ Biometric verification error:', error);
    res.status(500).json({ error: 'Biometric verification failed' });
  }
});

// Verify MFA challenge
router.post('/verify', mfaLimiter, mfaMiddleware, async (req, res) => {
  try {
    const { method, token, backupCode } = req.body;
    const User = getUser();
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }


    
    let isValid = false;

    switch (method) {
      case 'totp':
        if (user.totpSecret) {
          isValid = MFAService.verifyTOTP(token, user.totpSecret);
        }
        break;
        
      case 'sms':
        const smsOTP = otpCodes.get(`${req.user.userId}_sms`);
        if (smsOTP && smsOTP.expires > Date.now()) {
          isValid = smsOTP.code === token;
          if (isValid) otpCodes.delete(`${req.user.userId}_sms`);
        }
        break;
        
      case 'email':
        // Try both user ID formats (for setup vs login flow)
        let emailOTP = otpCodes.get(`${req.user.userId}_email`);
        let otpKey = `${req.user.userId}_email`;
        
        // If not found, try with username (for login flow)
        if (!emailOTP) {
          const User = getUser();
          const userByUsername = await User.findOne({ username: user.username });
          if (userByUsername) {
            emailOTP = otpCodes.get(`${userByUsername._id}_email`);
            otpKey = `${userByUsername._id}_email`;
          }
        }
        
if (emailOTP && emailOTP.expires > Date.now()) {
          isValid = emailOTP.code === token;
          if (isValid) otpCodes.delete(otpKey);
        }
        break;
        
      case 'biometric':
        isValid = Math.random() > 0.05; // 95% success rate
        break;
        
      case 'hardware':
isValid = token && 
                 typeof token === 'string' && 
                 token.toLowerCase().startsWith('yubi') &&
                 token.length >= 4;
        break;
        
      case 'backup':
        if (user.backupCodes && backupCode) {
          isValid = user.backupCodes.includes(backupCode.toUpperCase());
          if (isValid) {
            user.backupCodes = user.backupCodes.filter(code => code !== backupCode.toUpperCase());
            await user.save();
          }
        }
        break;
    }

    if (!isValid) {
      // Log MFA failure
      const MonitoringService = require('../services/MonitoringService');
      MonitoringService.logEvent('mfa_failure', {
        userId: user._id || user.id,
        username: user.username,
        method,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      });
      
      console.log(`❌ MFA verification failed: ${method} for ${user.username}`);
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Log successful MFA
    const MonitoringService = require('../services/MonitoringService');
    MonitoringService.logEvent('mfa_success', {
      userId: user._id || user.id,
      username: user.username,
      method,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    console.log(`✅ MFA SUCCESS: ${user.fullName} (${user.username}) - ${method}`);

    // Check if this is during login flow (has mfaToken) or setup flow (has accessToken)
    const authHeader = req.headers.authorization;
    const token_jwt = authHeader?.split(' ')[1];
    const decoded = jwt.verify(token_jwt, JWT_SECRET);
    
    if (decoded.stage === 'mfa_pending') {
      // This is login flow - check for additional factors
      if (user.securityLevel === 'critical' && method === 'totp') {
        return res.json({
          message: 'First factor verified. Hardware token required.',
          requiresAdditional: true,
          nextMethod: 'hardware'
        });
      }
      
      if (user.role === 'admin' && method === 'totp') {
        return res.json({
          message: 'First factor verified. SMS verification required.',
          requiresAdditional: true,
          nextMethod: 'sms'
        });
      }

      // Generate access token for login completion
      const accessToken = jwt.sign(
        { 
          userId: user._id, 
          username: user.username, 
          role: user.role,
          securityLevel: user.securityLevel,
          department: user.department
        },
        JWT_SECRET,
        { expiresIn: '8h' }
      );

      // Update login info
      user.lastLogin = new Date();
      user.loginAttempts = 0;
      await user.save();

      res.json({
        message: 'Multi-factor authentication successful',
        accessToken,
        user: {
          id: user._id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          department: user.department,
          securityLevel: user.securityLevel
        }
      });
    } else {
      // This is setup flow - just confirm verification
      res.json({
        message: `${method.toUpperCase()} verification successful`,
        verified: true
      });
    }

  } catch (error) {
    console.error('❌ MFA verification error:', error);
    res.status(500).json({ error: 'MFA verification failed' });
  }
});

// Verify OTP for setup (Dashboard)
router.post('/verify-setup', mfaMiddleware, async (req, res) => {
  try {
    const { method, token } = req.body;
    const User = getUser();
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

let isValid = false;

    // Try to find OTP with multiple possible keys
    const possibleKeys = [
      `${req.user.userId}_${method}`,
      `${user.username}_${method}`,
      `${user._id}_${method}`
    ];
    
    let foundOTP = null;
    let foundKey = null;
    
    for (const key of possibleKeys) {
      const otp = otpCodes.get(key);
      if (otp && otp.expires > Date.now()) {
        foundOTP = otp;
        foundKey = key;
        break;
      }
    }
    
    if (foundOTP) {
      isValid = foundOTP.code === token;
      if (isValid) otpCodes.delete(foundKey);
    }

    if (!isValid) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Add method to user's MFA methods
    const existingMethod = user.mfaMethods.find(m => m.type === method);
    if (!existingMethod) {
      user.mfaMethods.push({
        type: method,
        verified: true,
        setupDate: new Date()
      });
      await user.save();
    }

res.json({ message: `${method.toUpperCase()} verification successful`, verified: true });

  } catch (error) {
    console.error('❌ Setup verification error:', error);
    res.status(500).json({ error: 'Setup verification failed' });
  }
});

// Add MFA method
router.post('/add-method', mfaMiddleware, async (req, res) => {
  try {
    const { method } = req.body;
    const User = getUser();
    const user = await User.findById(req.user.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if method already exists
    const existingMethod = user.mfaMethods.find(m => m.type === method);
    if (!existingMethod) {
      user.mfaMethods.push({
        type: method,
        verified: true,
        setupDate: new Date()
      });
      await user.save();
}

    res.json({ message: `${method} method added successfully` });
  } catch (error) {
    console.error('❌ Error adding MFA method:', error);
    res.status(500).json({ error: 'Failed to add MFA method' });
  }
});

// Get MFA status
router.get('/status', mfaMiddleware, async (req, res) => {
  try {
    const User = getUser();
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const securityReqs = user.getSecurityRequirements();
    
    res.json({
      mfaEnabled: user.mfaEnabled,
      methods: user.mfaMethods,
      securityLevel: user.securityLevel,
      requiredMethods: securityReqs.required,
      availableOptions: securityReqs.optional,
      backupCodesRemaining: user.backupCodes?.length || 0
    });

  } catch (error) {
    console.error('❌ Error getting MFA status:', error);
    res.status(500).json({ error: 'Failed to get MFA status' });
  }
});

module.exports = router;