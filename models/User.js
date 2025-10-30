const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  fullName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['employee', 'admin', 'privileged'], default: 'employee' },
  department: { type: String, required: true },
  securityLevel: { type: String, enum: ['standard', 'high', 'critical'], default: 'standard' },
  
  // MFA Settings
  mfaEnabled: { type: Boolean, default: false },
  totpSecret: { type: String },
  mfaMethods: [{
    type: { type: String, enum: ['totp', 'sms', 'email', 'biometric', 'hardware'] },
    verified: { type: Boolean, default: false },
    setupDate: { type: Date, default: Date.now }
  }],
  backupCodes: [String],
  
  // Security
  loginAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  lastLogin: Date,
  riskScore: { type: Number, default: 0 },
  trustedDevices: [{
    deviceId: String,
    userAgent: String,
    lastUsed: Date
  }],
  
  // Status
  isActive: { type: Boolean, default: true },
  createdBy: { type: String },
  lastModifiedBy: { type: String }
}, { 
  timestamps: true 
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.password);
};

// Check if account is locked
userSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Get security level requirements
userSchema.methods.getSecurityRequirements = function() {
  switch (this.role) {
    case 'admin':
      return { required: ['totp', 'sms'], optional: ['email', 'biometric', 'hardware'] };
    default:
      switch (this.securityLevel) {
        case 'critical':
          return { required: ['totp', 'hardware'], optional: [] };
        case 'high':
          return { required: ['totp'], optional: ['sms', 'email', 'biometric'] };
        case 'standard':
        default:
          return { required: ['totp'], optional: ['sms', 'email', 'biometric'] };
      }
  }
};

module.exports = mongoose.model('User', userSchema);