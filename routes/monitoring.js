const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const MonitoringService = require('../services/MonitoringService');

// Get monitoring dashboard data
router.get('/dashboard', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin' && req.user.securityLevel !== 'critical') {
    return res.status(403).json({ error: 'Admin or critical security level required' });
  }

  const metrics = MonitoringService.getMetrics();
  const alerts = MonitoringService.getAlerts();
  const incidents = MonitoringService.getIncidents();

  res.json({
    metrics,
    alerts: alerts.slice(-10), // Last 10 alerts
    incidents: incidents.slice(-5) // Last 5 incidents
  });
});

// Get detailed alerts
router.get('/alerts', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin' && req.user.securityLevel !== 'critical') {
    return res.status(403).json({ error: 'Admin or critical security level required' });
  }

  const { status, severity } = req.query;
  let alerts = MonitoringService.getAlerts(status);
  
  if (severity) {
    alerts = alerts.filter(a => a.severity === severity);
  }

  res.json(alerts);
});

// Get incidents
router.get('/incidents', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin' && req.user.securityLevel !== 'critical') {
    return res.status(403).json({ error: 'Admin or critical security level required' });
  }

  const { status } = req.query;
  const incidents = MonitoringService.getIncidents(status);
  res.json(incidents);
});

// Resolve incident
router.post('/incidents/:id/resolve', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin' && req.user.securityLevel !== 'critical') {
    return res.status(403).json({ error: 'Admin or critical security level required' });
  }

  const { resolution } = req.body;
  MonitoringService.resolveIncident(req.params.id, resolution);
  
  res.json({ success: true });
});

// Simulate incident (for testing)
router.post('/simulate-incident', authMiddleware, (req, res) => {
  if (req.user.role !== 'admin' && req.user.securityLevel !== 'critical') {
    return res.status(403).json({ error: 'Admin or critical security level required' });
  }

  const { type } = req.body;
  
  const simulatedEvents = {
    brute_force: () => {
      for (let i = 0; i < 6; i++) {
        MonitoringService.logEvent('login_failure', {
          userId: req.user.userId,
          username: req.user.username,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
      }
    },
    mfa_failures: () => {
      for (let i = 0; i < 4; i++) {
        MonitoringService.logEvent('mfa_failure', {
          userId: req.user.userId,
          username: req.user.username,
          method: 'totp',
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        });
      }
    },
    unusual_location: () => {
      MonitoringService.logEvent('login_success', {
        userId: req.user.userId,
        username: req.user.username,
        ipAddress: '203.0.113.1',
        location: 'Unknown Location'
      });
    }
  };

  if (simulatedEvents[type]) {
    simulatedEvents[type]();
    res.json({ success: true, message: `Simulated ${type} incident` });
  } else {
    res.status(400).json({ error: 'Invalid incident type' });
  }
});

module.exports = router;