import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/AuthContext';
import {
  ChartBarIcon,
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const MonitoringDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState('overview');

  useEffect(() => {
    if (user?.role === 'admin' || user?.securityLevel === 'critical') {
      fetchDashboardData();
      const interval = setInterval(fetchDashboardData, 30000); // Refresh every 30s
      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/monitoring/dashboard', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const dashboardData = await response.json();
        setData(dashboardData);
      } else {
        console.error('Failed to fetch dashboard data:', response.status);
        setData({ metrics: {}, alerts: [], incidents: [] });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setData({ metrics: {}, alerts: [], incidents: [] });
    } finally {
      setLoading(false);
    }
  };

  const resolveIncident = async (incidentId) => {
    try {
      await fetch(`http://localhost:3000/api/monitoring/incidents/${incidentId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ resolution: 'Manually resolved by admin' })
      });
      fetchDashboardData();
    } catch (error) {
      console.error('Error resolving incident:', error);
    }
  };

  const simulateIncident = async (type) => {
    try {
      await fetch('http://localhost:3000/api/monitoring/simulate-incident', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ type })
      });
      setTimeout(fetchDashboardData, 1000); // Refresh after simulation
    } catch (error) {
      console.error('Error simulating incident:', error);
    }
  };

  if (user?.role !== 'admin' && user?.securityLevel !== 'critical') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShieldExclamationIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900">Access Denied</h2>
          <p className="text-gray-600">Admin or critical security level required</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const getSeverityColor = (severity) => {
    const colors = {
      low: 'text-green-600 bg-green-100',
      medium: 'text-yellow-600 bg-yellow-100',
      high: 'text-orange-600 bg-orange-100',
      critical: 'text-red-600 bg-red-100'
    };
    return colors[severity] || colors.medium;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <ChartBarIcon className="h-8 w-8 text-indigo-600 mr-3" />
            Security Monitoring Dashboard
          </h1>
          <p className="text-gray-600 mt-2">Real-time MFA security monitoring and incident response</p>
        </div>

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ChartBarIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Login Attempts</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.metrics?.loginAttempts || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircleIcon className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">MFA Failures</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.metrics?.mfaFailures || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircleIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Users</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.metrics?.activeUsers || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <ExclamationTriangleIcon className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Incidents</p>
                <p className="text-2xl font-semibold text-gray-900">{data?.metrics?.activeIncidents || 0}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex">
              {['overview', 'alerts', 'incidents', 'testing'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setSelectedTab(tab)}
                  className={`py-4 px-6 text-sm font-medium border-b-2 ${
                    selectedTab === tab
                      ? 'border-indigo-500 text-indigo-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {selectedTab === 'overview' && (
              <div className="space-y-6">
                <h3 className="text-lg font-medium text-gray-900">System Status</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-medium text-green-900">System Health</h4>
                    <p className="text-green-700">All systems operational</p>
                  </div>
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium text-blue-900">Monitoring Status</h4>
                    <p className="text-blue-700">Active monitoring enabled</p>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'alerts' && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Recent Alerts</h3>
                {data?.alerts?.length > 0 ? (
                  <div className="space-y-3">
                    {data.alerts.map((alert) => (
                      <div key={alert.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <ExclamationTriangleIcon className="h-5 w-5 text-orange-500 mr-2" />
                            <span className="font-medium">{alert.type}</span>
                            <span className={`ml-2 px-2 py-1 text-xs rounded-full ${getSeverityColor(alert.severity)}`}>
                              {alert.severity}
                            </span>
                          </div>
                          <span className="text-sm text-gray-500">
                            {new Date(alert.timestamp).toLocaleString()}
                          </span>
                        </div>
                        {alert.event && (
                          <div className="mt-2 text-sm text-gray-600">
                            <p><strong>User:</strong> {alert.event.username || 'Unknown'}</p>
                            <p><strong>IP:</strong> {alert.event.ipAddress || 'Unknown'}</p>
                            {alert.event.method && <p><strong>Method:</strong> {alert.event.method}</p>}
                          </div>
                        )}
                        {alert.patterns && (
                          <p className="text-sm text-gray-600 mt-2">
                            <strong>Patterns:</strong> {alert.patterns.join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No recent alerts</p>
                )}
              </div>
            )}

            {selectedTab === 'incidents' && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Security Incidents</h3>
                {data?.incidents?.length > 0 ? (
                  <div className="space-y-3">
                    {data.incidents.map((incident) => (
                      <div key={incident.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <ShieldExclamationIcon className="h-5 w-5 text-red-500 mr-2" />
                            <span className="font-medium">{incident.title}</span>
                            <span className={`ml-2 px-2 py-1 text-xs rounded-full ${getSeverityColor(incident.severity)}`}>
                              {incident.severity}
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-500">
                              {new Date(incident.timestamp).toLocaleString()}
                            </span>
                            {incident.status === 'open' && (
                              <button
                                onClick={() => resolveIncident(incident.id)}
                                className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                              >
                                Resolve
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 mt-2">{incident.description}</p>
                        {incident.event && (
                          <div className="mt-2 text-sm text-gray-600">
                            <p><strong>User:</strong> {incident.event.username || 'Unknown'}</p>
                            <p><strong>IP:</strong> {incident.event.ipAddress || 'Unknown'}</p>
                          </div>
                        )}
                        {incident.actions?.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs text-gray-500">Actions taken:</p>
                            {incident.actions.map((action, idx) => (
                              <p key={idx} className="text-xs text-gray-600">
                                • {action.action} ({action.automated ? 'Automated' : 'Manual'})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No incidents recorded</p>
                )}
              </div>
            )}

            {selectedTab === 'testing' && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900">Incident Response Testing</h3>
                <p className="text-gray-600">Simulate security incidents to test monitoring and response systems</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => simulateIncident('brute_force')}
                    className="bg-red-600 text-white p-4 rounded-lg hover:bg-red-700"
                  >
                    <h4 className="font-medium">Brute Force Attack</h4>
                    <p className="text-sm opacity-90">Simulate multiple failed login attempts</p>
                  </button>
                  <button
                    onClick={() => simulateIncident('mfa_failures')}
                    className="bg-orange-600 text-white p-4 rounded-lg hover:bg-orange-700"
                  >
                    <h4 className="font-medium">MFA Failures</h4>
                    <p className="text-sm opacity-90">Simulate repeated MFA verification failures</p>
                  </button>
                  <button
                    onClick={() => simulateIncident('unusual_location')}
                    className="bg-yellow-600 text-white p-4 rounded-lg hover:bg-yellow-700"
                  >
                    <h4 className="font-medium">Unusual Location</h4>
                    <p className="text-sm opacity-90">Simulate login from new location</p>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonitoringDashboard;