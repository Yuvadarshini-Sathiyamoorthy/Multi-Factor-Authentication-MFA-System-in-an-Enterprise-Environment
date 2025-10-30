const express = require('express');
const jwt = require('jsonwebtoken');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mfa-enterprise-secret-key-2024';

// SSO Token Generation
router.post('/generate-token', authMiddleware, async (req, res) => {
  try {
    const { targetApp } = req.body;
    
    // Generate SSO token with user info
    const ssoToken = jwt.sign(
      {
        userId: req.user.userId,
        username: req.user.username,
        role: req.user.role,
        department: req.user.department,
        targetApp,
        type: 'sso'
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    console.log(`🔗 SSO token generated for ${req.user.username} -> ${targetApp}`);
    
    res.json({
      ssoToken,
      redirectUrl: `${targetApp}/sso/callback?token=${ssoToken}`,
      expiresIn: 3600
    });
  } catch (error) {
    console.error('❌ SSO token generation error:', error);
    res.status(500).json({ error: 'Failed to generate SSO token' });
  }
});

// SAML Assertion (simplified)
router.post('/saml/assertion', authMiddleware, async (req, res) => {
  try {
    const { serviceProvider } = req.body;
    
    const samlAssertion = {
      issuer: 'Enterprise MFA System',
      subject: req.user.username,
      attributes: {
        email: req.user.email,
        fullName: req.user.fullName,
        role: req.user.role,
        department: req.user.department
      },
      audience: serviceProvider,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 3600000).toISOString()
    };

    console.log(`🔐 SAML assertion for ${req.user.username} -> ${serviceProvider}`);
    
    res.json({ assertion: samlAssertion });
  } catch (error) {
    console.error('❌ SAML assertion error:', error);
    res.status(500).json({ error: 'Failed to generate SAML assertion' });
  }
});

module.exports = router;