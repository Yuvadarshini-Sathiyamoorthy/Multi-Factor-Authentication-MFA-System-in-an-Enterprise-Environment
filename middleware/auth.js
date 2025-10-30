const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'mfa-demo-secret-key-12345';

// Middleware for MFA pending stage
const mfaMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Allow both MFA pending and fully authenticated tokens
    if (decoded.stage !== 'mfa_pending' && !decoded.userId) {
      return res.status(401).json({ error: 'Invalid token stage' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Middleware for fully authenticated users
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Must be fully authenticated (no stage or completed MFA)
    if (decoded.stage === 'mfa_pending') {
      return res.status(401).json({ error: 'MFA verification required' });
    }

    req.user = decoded;
    req.userDoc = null; // Skip user lookup for demo
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Role-based access control
const requireRole = (roles) => {
  return (req, res, next) => {
    console.log(`🔐 Role check: User ${req.user.username} has role '${req.user.role}', security level '${req.user.securityLevel}', required: [${roles.join(', ')}]`);
    
    const hasRole = roles.includes(req.user.role);
    const isCritical = roles.includes('critical') && req.user.securityLevel === 'critical';
    
    if (!hasRole && !isCritical) {
      console.log(`❌ Access denied: Role '${req.user.role}' and security level '${req.user.securityLevel}' not sufficient for [${roles.join(', ')}]`);
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    
    console.log(`✅ Role check passed for ${req.user.username}`);
    next();
  };
};

module.exports = {
  mfaMiddleware,
  authMiddleware,
  requireRole
};