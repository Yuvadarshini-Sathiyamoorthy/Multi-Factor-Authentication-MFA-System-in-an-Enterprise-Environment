const express = require('express');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { authMiddleware, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get User model based on database connection
const getUser = () => {
  if (mongoose.connection.readyState === 1) {
    return require('../models/User');
  } else {
    return require('../models/InMemoryUser');
  }
};

// Get all users (Admin only)
router.get('/users', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const users = await User.find({ isActive: true })
      .select('-password -totpSecret')
      .sort({ createdAt: -1 });
    
    res.json(users);
  } catch (error) {
    console.error('❌ Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Add new employee
router.post('/users', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const {
      username,
      fullName,
      email,
      phone,
      password,
      role,
      department,
      securityLevel
    } = req.body;

    console.log(`🔍 Admin creating user: ${req.user.username} (role: ${req.user.role}) creating ${username} with role ${role}`);

    // Validate required fields
    if (!username || !fullName || !email || !phone || !password || !department) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    // Validate phone format
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ error: 'Invalid phone format. Use +1234567890' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Create new user
    const newUser = new User({
      username,
      fullName,
      email,
      phone,
      password,
      role: role || 'employee',
      department,
      securityLevel: securityLevel || 'standard',
      createdBy: req.user.username
    });

    await newUser.save();

    console.log(`✅ New employee added: ${fullName} (${username}) with role ${role} by ${req.user.username}`);

    // Return user without sensitive data
    const { password: _, totpSecret: __, ...userData } = newUser.toObject();
    res.status(201).json({
      message: 'Employee added successfully',
      user: userData
    });

  } catch (error) {
    console.error('❌ Error adding employee:', error);
    res.status(500).json({ error: 'Failed to add employee' });
  }
});

// Update employee
router.put('/users/:id', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const { id } = req.params;
    const updates = req.body;

    // Remove sensitive fields from updates
    delete updates.password;
    delete updates.totpSecret;
    delete updates.mfaMethods;

    // Add modification tracking
    updates.lastModifiedBy = req.user.username;

    const user = await User.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).select('-password -totpSecret');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`✅ Employee updated: ${user.fullName} by ${req.user.username}`);
    res.json({ message: 'Employee updated successfully', user });

  } catch (error) {
    console.error('❌ Error updating employee:', error);
    res.status(500).json({ error: 'Failed to update employee' });
  }
});

// Deactivate employee (soft delete)
router.delete('/users/:id', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { 
        isActive: false,
        lastModifiedBy: req.user.username
      },
      { new: true }
    ).select('-password -totpSecret');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`🗑️ Employee deactivated: ${user.fullName} by ${req.user.username}`);
    res.json({ message: 'Employee deactivated successfully' });

  } catch (error) {
    console.error('❌ Error deactivating employee:', error);
    res.status(500).json({ error: 'Failed to deactivate employee' });
  }
});

// Reset employee MFA
router.post('/users/:id/reset-mfa', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      {
        mfaEnabled: false,
        totpSecret: null,
        mfaMethods: [],
        backupCodes: [],
        lastModifiedBy: req.user.username
      },
      { new: true }
    ).select('-password -totpSecret');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    console.log(`🔄 MFA reset for ${user.fullName} by ${req.user.username}`);
    res.json({ message: `MFA reset successfully for ${user.fullName}` });

  } catch (error) {
    console.error('❌ Error resetting MFA:', error);
    res.status(500).json({ error: 'Failed to reset MFA' });
  }
});

// Get system statistics
router.get('/stats', authMiddleware, requireRole(['admin', 'critical']), async (req, res) => {
  try {
    const User = getUser();
    const totalUsers = await User.countDocuments({ isActive: true });
    const mfaEnabled = await User.countDocuments({ isActive: true, mfaEnabled: true });
    const byRole = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);
    const bySecurityLevel = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$securityLevel', count: { $sum: 1 } } }
    ]);

    res.json({
      totalUsers,
      mfaEnabled,
      mfaDisabled: totalUsers - mfaEnabled,
      byRole: byRole.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      bySecurityLevel: bySecurityLevel.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });

  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;