const bcrypt = require('bcrypt');

// In-memory user storage for demo mode
const users = new Map();
let userIdCounter = 1;

class InMemoryUser {
  constructor(data) {
    this._id = userIdCounter++;
    this.username = data.username;
    this.fullName = data.fullName;
    this.email = data.email;
    this.phone = data.phone;
    this.password = data.password;
    this.role = data.role || 'employee';
    this.department = data.department;
    this.securityLevel = data.securityLevel || 'standard';
    this.mfaEnabled = false;
    this.totpSecret = null;
    this.mfaMethods = [];
    this.backupCodes = [];
    this.loginAttempts = 0;
    this.lockUntil = null;
    this.lastLogin = null;
    this.riskScore = 0;
    this.trustedDevices = [];
    this.isActive = true;
    this.createdBy = data.createdBy || 'system';
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  static async create(userData) {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    const user = new InMemoryUser({
      ...userData,
      password: hashedPassword
    });
    users.set(user.username, user);
    return user;
  }

  static async findOne(query) {
    if (query.username) {
      return users.get(query.username) || null;
    }
    if (query.role) {
      for (const user of users.values()) {
        if (user.role === query.role) return user;
      }
    }
    return null;
  }

  static async findById(id) {
    for (const user of users.values()) {
      if (user._id == id) return user;
    }
    return null;
  }

  static async find(query = {}) {
    const result = [];
    for (const user of users.values()) {
      let matches = true;
      if (query.isActive !== undefined && user.isActive !== query.isActive) {
        matches = false;
      }
      if (matches) result.push(user);
    }
    return result;
  }

  static async countDocuments(query = {}) {
    const results = await this.find(query);
    return results.length;
  }

  static async findByIdAndUpdate(id, updates, options = {}) {
    const user = await this.findById(id);
    if (user) {
      Object.assign(user, updates, { updatedAt: new Date() });
      users.set(user.username, user);
    }
    return user;
  }

  async comparePassword(password) {
    return bcrypt.compare(password, this.password);
  }

  isLocked() {
    return !!(this.lockUntil && this.lockUntil > Date.now());
  }

  getSecurityRequirements() {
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
  }

  async save() {
    this.updatedAt = new Date();
    users.set(this.username, this);
    return this;
  }

  select(fields) {
    const result = { ...this };
    if (fields === '-password -totpSecret') {
      delete result.password;
      delete result.totpSecret;
    }
    return result;
  }

  toObject() {
    return { ...this };
  }
}

module.exports = InMemoryUser;