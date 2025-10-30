const bcrypt = require('bcrypt');

// Enterprise Users Database
// Password for all users: password123
const HASHED_PASSWORD = '$2b$12$LQv3c1yqBwEHxv5sNPDOQOGiDGNd7q2aLhc5O6B8WlxU2Jf4QGhO6';

const enterpriseUsers = new Map([
  ['john.doe', {
    id: 1,
    username: 'john.doe',
    fullName: 'John Doe',
    email: '<employee-email@company.com>',
    phone: '<employee-phone-number>', // Replace with real phone number
    password: HASHED_PASSWORD,
    role: 'employee',
    department: 'Marketing',
    securityLevel: 'standard',
    mfaEnabled: false,
    mfaMethods: [],
    totpSecret: null,
    lastLogin: null,
    loginAttempts: 0,
    trustedDevices: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date()
  }],
  
  ['sarah.wilson', {
    id: 2,
    username: 'sarah.wilson',
    fullName: 'Sarah Wilson',
    email: 'sarah.wilson@company.com',
    phone: '+1234567891', // Replace with real phone number
    password: HASHED_PASSWORD,
    role: 'admin',
    department: 'IT Security',
    securityLevel: 'high',
    mfaEnabled: false,
    mfaMethods: [],
    totpSecret: null,
    lastLogin: null,
    loginAttempts: 0,
    trustedDevices: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date()
  }],
  
  ['mike.chen', {
    id: 3,
    username: 'mike.chen',
    fullName: 'Mike Chen',
    email: 'mike.chen@company.com',
    phone: '+1234567892', // Replace with real phone number
    password: HASHED_PASSWORD,
    role: 'privileged',
    department: 'Finance',
    securityLevel: 'critical',
    mfaEnabled: false,
    mfaMethods: [],
    totpSecret: null,
    lastLogin: null,
    loginAttempts: 0,
    trustedDevices: [],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date()
  }]
]);

// Helper functions
const getUser = (username) => {
  return enterpriseUsers.get(username);
};

const updateUser = (username, updates) => {
  const user = enterpriseUsers.get(username);
  if (user) {
    Object.assign(user, updates, { updatedAt: new Date() });
    enterpriseUsers.set(username, user);
  }
  return user;
};

const getAllUsers = () => {
  return Array.from(enterpriseUsers.values());
};

module.exports = {
  enterpriseUsers,
  getUser,
  updateUser,
  getAllUsers
};