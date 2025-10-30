const express = require('express');
const jwt = require('jsonwebtoken');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mfa-enterprise-secret-key-2024';

// VPN Access Request
router.post('/access-request', authMiddleware, async (req, res) => {
  try {
    const { vpnServer, clientIP, deviceInfo } = req.body;
    
    // Generate VPN access token
    const vpnToken = jwt.sign(
      {
        userId: req.user.userId,
        username: req.user.username,
        vpnServer,
        clientIP,
        deviceInfo,
        type: 'vpn_access'
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log(`🌐 VPN access granted: ${req.user.username} -> ${vpnServer} from ${clientIP}`);
    
    res.json({
      accessGranted: true,
      vpnToken,
      vpnServer,
      expiresIn: 28800,
      allowedRoutes: ['10.0.0.0/8', '192.168.0.0/16']
    });
  } catch (error) {
    console.error('❌ VPN access error:', error);
    res.status(500).json({ error: 'VPN access denied' });
  }
});

// Remote Access Validation
router.post('/validate-access', async (req, res) => {
  try {
    const { vpnToken, clientIP } = req.body;
    
    const decoded = jwt.verify(vpnToken, JWT_SECRET);
    
    if (decoded.type !== 'vpn_access') {
      return res.status(401).json({ error: 'Invalid VPN token' });
    }

    console.log(`✅ VPN access validated: ${decoded.username} from ${clientIP}`);
    
    res.json({
      valid: true,
      username: decoded.username,
      expiresAt: new Date(decoded.exp * 1000).toISOString()
    });
  } catch (error) {
    console.error('❌ VPN validation error:', error);
    res.status(401).json({ error: 'VPN token validation failed' });
  }
});

module.exports = router;