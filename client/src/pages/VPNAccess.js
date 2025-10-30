import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/AuthContext';
import { 
  GlobeAltIcon, 
  ShieldCheckIcon, 
  ServerIcon,
  MapPinIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const VPNAccess = () => {
  const { user } = useAuth();
  const [vpnServers] = useState([
    { id: 'us-east', name: 'US East (Virginia)', location: 'Virginia, USA', status: 'online' },
    { id: 'us-west', name: 'US West (California)', location: 'California, USA', status: 'online' },
    { id: 'eu-central', name: 'EU Central (Frankfurt)', location: 'Frankfurt, Germany', status: 'online' },
    { id: 'asia-pacific', name: 'Asia Pacific (Singapore)', location: 'Singapore', status: 'maintenance' }
  ]);
  const [selectedServer, setSelectedServer] = useState('us-east');
  const [vpnStatus, setVpnStatus] = useState('disconnected');
  const [connectionTime, setConnectionTime] = useState(null);
  const [clientIP, setClientIP] = useState('');

  useEffect(() => {
    // Simulate getting client IP
    setClientIP('192.168.1.' + Math.floor(Math.random() * 255));
  }, []);

  const connectVPN = async () => {
    try {
      setVpnStatus('connecting');
      
      const response = await fetch('http://localhost:3000/api/vpn/access-request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          vpnServer: selectedServer,
          clientIP,
          deviceInfo: {
            userAgent: navigator.userAgent,
            platform: navigator.platform
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('vpnToken', data.vpnToken);
        setVpnStatus('connected');
        setConnectionTime(new Date());
        alert(`VPN Connected to ${vpnServers.find(s => s.id === selectedServer)?.name}!\nAccess granted for 8 hours.`);
      } else {
        setVpnStatus('disconnected');
        alert('VPN connection failed');
      }
    } catch (error) {
      setVpnStatus('disconnected');
      alert('VPN connection error');
    }
  };

  const disconnectVPN = () => {
    localStorage.removeItem('vpnToken');
    setVpnStatus('disconnected');
    setConnectionTime(null);
    alert('VPN Disconnected');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'text-green-600 bg-green-100';
      case 'connecting': return 'text-yellow-600 bg-yellow-100';
      case 'disconnected': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center mb-6">
          <GlobeAltIcon className="h-8 w-8 text-green-600 mr-3" />
          <h1 className="text-2xl font-bold text-gray-900">VPN & Remote Access</h1>
        </div>

        {/* Connection Status */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(vpnStatus)}`}>
                {vpnStatus.toUpperCase()}
              </div>
              {connectionTime && (
                <div className="ml-4 flex items-center text-sm text-gray-600">
                  <ClockIcon className="h-4 w-4 mr-1" />
                  Connected since {connectionTime.toLocaleTimeString()}
                </div>
              )}
            </div>
            <div className="text-sm text-gray-600">
              Client IP: {clientIP}
            </div>
          </div>
        </div>

        {/* Server Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Select VPN Server</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {vpnServers.map((server) => (
              <div
                key={server.id}
                className={`border rounded-lg p-4 cursor-pointer transition-all ${
                  selectedServer === server.id 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                } ${server.status === 'maintenance' ? 'opacity-50' : ''}`}
                onClick={() => server.status !== 'maintenance' && setSelectedServer(server.id)}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <ServerIcon className="h-5 w-5 text-gray-500 mr-2" />
                    <h4 className="font-medium text-gray-900">{server.name}</h4>
                  </div>
                  <div className={`px-2 py-1 rounded text-xs ${
                    server.status === 'online' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {server.status}
                  </div>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <MapPinIcon className="h-4 w-4 mr-1" />
                  {server.location}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Connection Controls */}
        <div className="flex space-x-4 mb-6">
          {vpnStatus === 'disconnected' && (
            <button
              onClick={connectVPN}
              disabled={!vpnServers.find(s => s.id === selectedServer)?.status === 'online'}
              className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
            >
              Connect VPN
            </button>
          )}
          
          {vpnStatus === 'connected' && (
            <button
              onClick={disconnectVPN}
              className="bg-red-600 text-white px-6 py-2 rounded-md hover:bg-red-700"
            >
              Disconnect VPN
            </button>
          )}
          
          {vpnStatus === 'connecting' && (
            <button disabled className="bg-yellow-600 text-white px-6 py-2 rounded-md opacity-50">
              Connecting...
            </button>
          )}
        </div>

        {/* Security Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center mb-2">
            <ShieldCheckIcon className="h-5 w-5 text-blue-600 mr-2" />
            <h4 className="text-sm font-medium text-blue-800">Security Features</h4>
          </div>
          <div className="text-sm text-blue-700 space-y-1">
            <p>✅ AES-256 Encryption</p>
            <p>✅ MFA-Verified Access</p>
            <p>✅ Split Tunneling Support</p>
            <p>✅ Kill Switch Protection</p>
            <p>✅ DNS Leak Protection</p>
          </div>
        </div>

        {vpnStatus === 'connected' && (
          <div className="mt-4 bg-green-50 border border-green-200 rounded-md p-4">
            <h4 className="text-sm font-medium text-green-800 mb-2">Connection Details</h4>
            <div className="text-sm text-green-700 space-y-1">
              <p>Server: {vpnServers.find(s => s.id === selectedServer)?.name}</p>
              <p>Protocol: OpenVPN (UDP)</p>
              <p>Allowed Routes: 10.0.0.0/8, 192.168.0.0/16</p>
              <p>Session Expires: 8 hours</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VPNAccess;