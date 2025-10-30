import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { 
  ShieldCheckIcon, 
  UserGroupIcon, 
  CogIcon, 
  ChartBarIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [showMFAWarning, setShowMFAWarning] = useState(true);
  const [mfaStatus, setMfaStatus] = useState(null);
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpMethod, setOtpMethod] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  useEffect(() => {
    checkMFAStatus();
  }, []);

  const checkMFAStatus = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/mfa/status', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMfaStatus(data);
      }
    } catch (error) {
      console.error('Error fetching MFA status:', error);
    }
  };

  const setupSMS = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/mfa/send/sms', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        setOtpMethod('sms');
        setShowOTPModal(true);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to send SMS');
      }
    } catch (error) {
      alert('SMS setup failed');
    }
  };

  const setupEmail = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/mfa/send/email', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        setOtpMethod('email');
        setShowOTPModal(true);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to send email');
      }
    } catch (error) {
      alert('Email setup failed');
    }
  };

  const verifyOTP = async () => {
    setOtpLoading(true);
    try {
      const response = await fetch('http://localhost:3000/api/mfa/verify-setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          method: otpMethod,
          token: otpCode
        })
      });
      
      if (response.ok) {
        alert(`${otpMethod.toUpperCase()} verification successful! This method is now available for future logins.`);
        setShowOTPModal(false);
        setOtpCode('');
        checkMFAStatus();
      } else {
        const error = await response.json();
        alert(error.error || 'Verification failed');
      }
    } catch (error) {
      alert('Verification failed');
    } finally {
      setOtpLoading(false);
    }
  };

  const setupBiometric = async () => {
    try {
      // Check if WebAuthn is supported
      if (!window.PublicKeyCredential) {
        alert('Windows Hello/Touch ID not available on this device. Please use a device with biometric capabilities.');
        return;
      }

      // Try to create WebAuthn credential (Windows Hello/Touch ID)
      try {
        const credential = await navigator.credentials.create({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rp: { 
              name: "Enterprise MFA System",
              id: window.location.hostname
            },
            user: {
              id: new TextEncoder().encode(user.username + Date.now()),
              name: user.username,
              displayName: user.fullName
            },
            pubKeyCredParams: [
              { alg: -7, type: "public-key" },
              { alg: -257, type: "public-key" }
            ],
            authenticatorSelection: {
              authenticatorAttachment: "platform",
              userVerification: "required",
              requireResidentKey: false
            },
            timeout: 120000,
            attestation: "direct"
          }
        });

        if (credential) {
          // Add biometric method to user's MFA methods
          await fetch('http://localhost:3000/api/mfa/add-method', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            },
            body: JSON.stringify({ method: 'biometric' })
          });
          
          alert('✅ Windows Hello enabled! You can now use fingerprint, face recognition, PIN, or password for login.');
          checkMFAStatus();
        }
      } catch (webauthnError) {
        console.error('WebAuthn setup error:', webauthnError);
        
        if (webauthnError.name === 'NotAllowedError') {
          alert('Windows Hello setup was cancelled.');
        } else if (webauthnError.name === 'InvalidStateError') {
          alert('Windows Hello already configured or not available. Please check Windows Settings > Accounts > Sign-in options.');
        } else if (webauthnError.name === 'NotSupportedError') {
          alert('Windows Hello not supported on this device.');
        } else {
          alert('Windows Hello setup failed: ' + webauthnError.message + '. Please ensure Windows Hello is configured in Settings.');
        }
      }
    } catch (error) {
      alert('Biometric setup failed');
    }
  };

  const setupHardware = async () => {
    try {
      // Simulate YubiKey setup
      const response = await fetch('http://localhost:3000/api/mfa/add-method', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ method: 'hardware' })
      });
      
      if (response.ok) {
        alert('🔑 YubiKey/Hardware Token enabled! During login, enter any text starting with "yubi" to simulate hardware token.');
        checkMFAStatus();
      } else {
        alert('Hardware token setup failed');
      }
    } catch (error) {
      alert('Hardware token setup failed');
    }
  };

  const hasOnlyTOTP = mfaStatus && mfaStatus.methods.length === 1 && mfaStatus.methods[0].type === 'totp';
  const methodTypes = mfaStatus ? mfaStatus.methods.map(m => m.type) : [];
  const hasAllMethods = methodTypes.includes('totp') && methodTypes.includes('sms') && methodTypes.includes('email') && (methodTypes.includes('biometric') || methodTypes.includes('hardware'));
  const shouldShowWarning = showMFAWarning && !hasAllMethods && user?.securityLevel !== 'critical';
  const isFullySecured = hasAllMethods && user?.securityLevel !== 'critical';
  
  console.log('MFA Status:', { methodTypes, hasAllMethods, isFullySecured, shouldShowWarning });

  const getSecurityBadge = (level) => {
    const badges = {
      standard: { color: 'bg-green-100 text-green-800', icon: CheckCircleIcon },
      high: { color: 'bg-yellow-100 text-yellow-800', icon: ExclamationTriangleIcon },
      critical: { color: 'bg-red-100 text-red-800', icon: ShieldCheckIcon }
    };
    const badge = badges[level] || badges.standard;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {level?.toUpperCase()} SECURITY
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <ShieldCheckIcon className="h-8 w-8 text-indigo-600 mr-3" />
              <h1 className="text-xl font-semibold">Enterprise MFA Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.fullName}</span>
              {getSecurityBadge(user?.securityLevel)}
              <Link
                to="/sso"
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                SSO
              </Link>
              <Link
                to="/vpn"
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                VPN
              </Link>
              {(user?.role === 'admin' || user?.securityLevel === 'critical') && (
                <Link
                  to="/monitoring"
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Monitoring
                </Link>
              )}
              {user?.securityLevel === 'critical' && (
                <Link
                  to="/admin"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Admin
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Admin Panel
                </Link>
              )}
              <button
                onClick={logout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {/* Security Success Indicator */}
          {isFullySecured && (
            <div className="fixed top-4 right-4 z-50" title="Fully Secured - All MFA methods enabled">
              <CheckCircleIcon className="h-8 w-8 text-green-500 bg-white rounded-full shadow-lg" />
            </div>
          )}

          {/* MFA Warning */}
          {shouldShowWarning && !isFullySecured && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex">
                <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400 mr-3 mt-0.5" />
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-yellow-800">
                    Additional MFA Options Recommended
                  </h3>
                  <p className="text-sm text-yellow-700 mt-1">
                    For enhanced security, consider setting up additional authentication methods like SMS, Email, or Biometric verification.
                  </p>
                  <div className="mt-3 flex space-x-3">
                    <button 
                      onClick={setupSMS}
                      className="text-sm bg-yellow-100 text-yellow-800 px-3 py-1 rounded hover:bg-yellow-200"
                    >
                      Setup SMS
                    </button>
                    <button 
                      onClick={setupEmail}
                      className="text-sm bg-yellow-100 text-yellow-800 px-3 py-1 rounded hover:bg-yellow-200"
                    >
                      Setup Email
                    </button>
                    <button 
                      onClick={setupBiometric}
                      className="text-sm bg-yellow-100 text-yellow-800 px-3 py-1 rounded hover:bg-yellow-200"
                    >
                      Setup Biometric
                    </button>
                    <button 
                      onClick={setupHardware}
                      className="text-sm bg-yellow-100 text-yellow-800 px-3 py-1 rounded hover:bg-yellow-200"
                    >
                      Setup YubiKey
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setShowMFAWarning(false)}
                  className="text-yellow-400 hover:text-yellow-600"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}

          {/* Success Message */}
          <div className="bg-white rounded-lg shadow mb-6 p-6">
            <div className="flex items-center">
              <CheckCircleIcon className="h-8 w-8 text-green-500 mr-3" />
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  🎉 Multi-Factor Authentication Successful!
                </h2>
                <p className="text-gray-600">
                  You have successfully completed enterprise-grade authentication.
                </p>
              </div>
            </div>
          </div>

          {/* User Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">User Profile</h3>
              <dl className="space-y-3">
                <div>
                  <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                  <dd className="text-sm text-gray-900">{user?.fullName}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Username</dt>
                  <dd className="text-sm text-gray-900">{user?.username}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Email</dt>
                  <dd className="text-sm text-gray-900">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Department</dt>
                  <dd className="text-sm text-gray-900">{user?.department}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Role</dt>
                  <dd className="text-sm text-gray-900">{user?.role}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-gray-500">Security Level</dt>
                  <dd className="text-sm text-gray-900">{getSecurityBadge(user?.securityLevel)}</dd>
                </div>
              </dl>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Security Features</h3>
              <div className="space-y-3">
                <div className="flex items-center">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                  <span className="text-sm text-gray-900">Multi-Factor Authentication</span>
                </div>
                <div className="flex items-center">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                  <span className="text-sm text-gray-900">TOTP Authenticator</span>
                </div>
                {user?.securityLevel !== 'critical' && (
                  <>
                    <div className="flex items-center">
                      <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                      <span className="text-sm text-gray-900">SMS/Email OTP</span>
                    </div>
                    <div className="flex items-center">
                      <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                      <span className="text-sm text-gray-900">Biometric Authentication</span>
                    </div>
                  </>
                )}
                {user?.securityLevel === 'critical' && (
                  <div className="flex items-center">
                    <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                    <span className="text-sm text-gray-900">Hardware Token (YubiKey)</span>
                  </div>
                )}
                <div className="flex items-center">
                  <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                  <span className="text-sm text-gray-900">Device Tracking</span>
                </div>
              </div>
            </div>
          </div>

          {/* Enterprise Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <UserGroupIcon className="h-8 w-8 text-indigo-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">SSO Integration</h3>
                  <p className="text-sm text-gray-500">Single Sign-On ready</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <CogIcon className="h-8 w-8 text-indigo-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">VPN Access</h3>
                  <p className="text-sm text-gray-500">Secure remote login</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <ChartBarIcon className="h-8 w-8 text-indigo-600 mr-3" />
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Compliance</h3>
                  <p className="text-sm text-gray-500">GDPR & HIPAA ready</p>
                </div>
              </div>
            </div>
          </div>

          {/* Compliance Notice */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
            <div className="flex">
              <ShieldCheckIcon className="h-5 w-5 text-blue-400 mr-2" />
              <div>
                <h4 className="text-sm font-medium text-blue-800">Enterprise Security Compliance</h4>
                <p className="text-sm text-blue-700 mt-1">
                  This system complies with enterprise security policies including GDPR, HIPAA, and SOX regulations. 
                  All authentication events are logged and monitored for security incidents.
                </p>
              </div>
            </div>
          </div>

          {/* OTP Verification Modal */}
          {showOTPModal && (
            <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Verify {otpMethod.toUpperCase()} Code
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Enter the verification code sent to your {otpMethod === 'sms' ? 'phone' : 'email'}:
                </p>
                <input
                  type="text"
                  maxLength="6"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-center text-lg tracking-widest mb-4"
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <div className="flex space-x-3">
                  <button
                    onClick={verifyOTP}
                    disabled={otpLoading || otpCode.length !== 6}
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {otpLoading ? 'Verifying...' : 'Verify'}
                  </button>
                  <button
                    onClick={() => {
                      setShowOTPModal(false);
                      setOtpCode('');
                    }}
                    className="flex-1 bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;