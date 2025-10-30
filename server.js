const express = require('express');
const bcrypt = require('bcrypt');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const winston = require('winston');
const mongoose = require('mongoose');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const mfaRoutes = require('./routes/mfa');
const adminRoutes = require('./routes/admin');
const ssoRoutes = require('./routes/sso');
const vpnRoutes = require('./routes/vpn');
const monitoringRoutes = require('./routes/monitoring');
const MonitoringService = require('./services/MonitoringService');

// Setup monitoring event listeners
MonitoringService.on('alert', (alert) => {
  console.log('🚨 Security Alert:', alert);
});

MonitoringService.on('incident', (incident) => {
  console.log('🔥 Security Incident:', incident);
});
const { connectDB } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);

// Logging setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Database connection
connectDB();

// Initialize default admin user
const initializeAdmin = async () => {
  try {
    // Check if MongoDB is connected
    if (mongoose.connection.readyState === 1) {
      const User = require('./models/User');
      const adminExists = await User.findOne({ role: 'admin' });
      
      if (!adminExists) {
        const adminUser = new User({
          username: 'admin',
          fullName: 'System Administrator',
          email: '<admin-email@company.com>',
          phone: '<admin-phone-number>',
          password: '<admin-password>',
          role: 'admin',
          department: 'IT Administration',
          securityLevel: 'high',
          isActive: true,
          createdBy: 'system'
        });
        
        await adminUser.save();
        console.log('🔧 Default admin user created: admin/<admin-password>');
      }
    } else {
      // Use in-memory storage
      const InMemoryUser = require('./models/InMemoryUser');
      const adminExists = await InMemoryUser.findOne({ role: 'admin' });
      
      if (!adminExists) {
        await InMemoryUser.create({
          username: 'admin',
          fullName: 'System Administrator',
          email: '<admin-email@company.com>',
          phone: '<admin-phone-number>',
          password: '<admin-password>',
          role: 'admin',
          department: 'IT Administration',
          securityLevel: 'high',
          createdBy: 'system'
        });
        console.log('🔧 Default admin user created (in-memory): admin/<admin-password>');
      }
    }
  } catch (error) {
    console.error('❌ Error initializing admin user:', error.message);
  }
};

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/mfa', mfaRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sso', ssoRoutes);
app.use('/api/vpn', vpnRoutes);
app.use('/api/monitoring', monitoringRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    database: mongoose.connection.readyState === 1 ? 'MongoDB' : 'In-Memory'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, async () => {
  logger.info(`🚀 Enterprise MFA Server running on port ${PORT}`);
  console.log(`🌐 Server: http://localhost:${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  
  // Initialize admin user after server starts
  setTimeout(initializeAdmin, 3000);
});

module.exports = app;