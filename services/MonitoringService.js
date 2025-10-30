const EventEmitter = require('events');

class MonitoringService extends EventEmitter {
  constructor() {
    super();
    this.metrics = {
      loginAttempts: 0,
      mfaFailures: 0,
      suspiciousActivities: 0,
      activeUsers: new Set()
    };
    this.alerts = [];
    this.incidents = [];
  }

  logEvent(type, data) {
    const event = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      type,
      ...data
    };

    // Update metrics
    this.updateMetrics(type, data);
    
    // Check for suspicious patterns
    this.detectSuspiciousActivity(event);
    
    // Store event
    this.storeEvent(event);
    
    return event;
  }

  updateMetrics(type, data) {
    switch(type) {
      case 'login_attempt':
        this.metrics.loginAttempts++;
        break;
      case 'mfa_failure':
        this.metrics.mfaFailures++;
        break;
      case 'login_success':
        this.metrics.activeUsers.add(data.userId);
        break;
    }
  }

  detectSuspiciousActivity(event) {
    const patterns = [
      this.detectBruteForce(event),
      this.detectUnusualLocation(event),
      this.detectMultipleFailures(event),
      this.detectOffHoursAccess(event)
    ].filter(Boolean);

    if (patterns.length > 0) {
      this.createAlert('suspicious_activity', {
        event,
        patterns,
        severity: patterns.length > 2 ? 'critical' : 'high'
      });
    }
  }

  detectBruteForce(event) {
    if (event.type === 'login_failure') {
      const recentFailures = this.getRecentEvents('login_failure', 5 * 60 * 1000)
        .filter(e => e.userId === event.userId);
      
      if (recentFailures.length >= 5) {
        return 'brute_force_detected';
      }
    }
    return null;
  }

  detectUnusualLocation(event) {
    if (event.ipAddress && event.userId) {
      const userEvents = this.getRecentEvents('login_success', 24 * 60 * 60 * 1000)
        .filter(e => e.userId === event.userId);
      
      const locations = userEvents.map(e => e.location).filter(Boolean);
      if (locations.length > 0 && !locations.includes(event.location)) {
        return 'unusual_location';
      }
    }
    return null;
  }

  detectMultipleFailures(event) {
    if (event.type === 'mfa_failure') {
      const recentMfaFailures = this.getRecentEvents('mfa_failure', 10 * 60 * 1000)
        .filter(e => e.userId === event.userId);
      
      if (recentMfaFailures.length >= 3) {
        return 'multiple_mfa_failures';
      }
    }
    return null;
  }

  detectOffHoursAccess(event) {
    const hour = new Date().getHours();
    if ((hour < 6 || hour > 22) && event.type === 'login_success') {
      return 'off_hours_access';
    }
    return null;
  }

  createAlert(type, data) {
    const alert = {
      id: Date.now() + Math.random(),
      timestamp: new Date(),
      type,
      severity: data.severity || 'medium',
      status: 'active',
      ...data
    };

    this.alerts.push(alert);
    this.emit('alert', alert);

    // Auto-escalate to incident if critical
    if (alert.severity === 'critical') {
      this.createIncident(alert);
    }

    return alert;
  }

  createIncident(alert) {
    const incident = {
      id: `INC-${Date.now()}`,
      timestamp: new Date(),
      status: 'open',
      severity: alert.severity,
      title: `Security Incident: ${alert.type}`,
      description: `Automated incident created from alert: ${alert.id}`,
      alerts: [alert.id],
      actions: []
    };

    this.incidents.push(incident);
    this.emit('incident', incident);
    
    // Execute automated response
    this.executeIncidentResponse(incident);
    
    return incident;
  }

  executeIncidentResponse(incident) {
    const responses = {
      brute_force_detected: () => this.lockAccount(incident),
      multiple_mfa_failures: () => this.requireAdditionalVerification(incident),
      unusual_location: () => this.notifyUser(incident)
    };

    const alertTypes = incident.alerts.map(id => 
      this.alerts.find(a => a.id === id)?.patterns || []
    ).flat();

    alertTypes.forEach(type => {
      if (responses[type]) {
        responses[type]();
      }
    });
  }

  lockAccount(incident) {
    incident.actions.push({
      timestamp: new Date(),
      action: 'account_locked',
      automated: true
    });
  }

  requireAdditionalVerification(incident) {
    incident.actions.push({
      timestamp: new Date(),
      action: 'additional_verification_required',
      automated: true
    });
  }

  notifyUser(incident) {
    incident.actions.push({
      timestamp: new Date(),
      action: 'user_notified',
      automated: true
    });
  }

  getRecentEvents(type, timeWindow) {
    const cutoff = Date.now() - timeWindow;
    return this.events?.filter(e => 
      e.type === type && new Date(e.timestamp).getTime() > cutoff
    ) || [];
  }

  storeEvent(event) {
    if (!this.events) this.events = [];
    this.events.push(event);
    
    // Keep only last 1000 events
    if (this.events.length > 1000) {
      this.events = this.events.slice(-1000);
    }
  }

  getMetrics() {
    return {
      ...this.metrics,
      activeUsers: this.metrics.activeUsers.size,
      totalAlerts: this.alerts.length,
      activeIncidents: this.incidents.filter(i => i.status === 'open').length
    };
  }

  getAlerts(status = 'active') {
    return this.alerts.filter(a => a.status === status);
  }

  getIncidents(status = 'open') {
    return this.incidents.filter(i => i.status === status);
  }

  resolveIncident(incidentId, resolution) {
    const incident = this.incidents.find(i => i.id === incidentId);
    if (incident) {
      incident.status = 'resolved';
      incident.resolution = resolution;
      incident.resolvedAt = new Date();
    }
  }
}

module.exports = new MonitoringService();