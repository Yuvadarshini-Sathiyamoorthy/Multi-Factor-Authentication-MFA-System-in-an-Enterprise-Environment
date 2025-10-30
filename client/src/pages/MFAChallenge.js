import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../services/AuthContext';
import { 
  DevicePhoneMobileIcon, 
  EnvelopeIcon, 
  KeyIcon, 
  FingerPrintIcon,
  CpuChipIcon,
  ShieldCheckIcon 
} from '@heroicons/react/24/outline';

const MFAChallenge = () => {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [code, setCode] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [requiresAdditional, setRequiresAdditional] = useState(false);
  const [nextMethod, setNextMethod] = useState('');
  
  const { mfaData, verifyMFA, sendOTP } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (mfaData?.requiredMethods?.length > 0) {
      // For critical users, always start with TOTP
      if (mfaData.user?.securityLevel === 'critical') {
        setSelectedMethod('totp');
      } else {
        setSelectedMethod(mfaData.requiredMethods[0]);
      }
    }
  }, [mfaData]);

  const handleSendOTP = async () => {
    setLoading(true);
    setError('');
    
    try {
      if (selectedMethod === 'sms') {
        const response = await fetch('http://localhost:3000/api/mfa/send/sms', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('mfaToken')}`
          }
        });
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to send SMS');
        }
      } else if (selectedMethod === 'email') {
        const response = await fetch('http://localhost:3000/api/mfa/send/email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('mfaToken')}`
          }
        });
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Failed to send email');
        }
      } else {
        await sendOTP(selectedMethod);
      }
      setOtpSent(true);
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometric = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Check WebAuthn support
      if (!window.PublicKeyCredential) {
        setError('Windows Hello not supported on this device');
        return;
      }

      try {
        // Request Windows Hello authentication with all options
        const assertion = await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            timeout: 120000, // 2 minutes for PIN entry
            userVerification: "required", // Force authentication
            allowCredentials: [],
            rpId: window.location.hostname
          }
        });
        
        if (assertion && assertion.response) {
          // Verify with backend using auth context
          const result = await verifyMFA('biometric', 'windows_hello_verified');
          
          if (result.requiresAdditional) {
            setRequiresAdditional(true);
            setNextMethod(result.nextMethod);
            setSelectedMethod(result.nextMethod);
          } else {
            navigate('/dashboard');
          }
        } else {
          setError('Windows Hello verification failed - no valid response');
        }
      } catch (webauthnError) {
        console.error('WebAuthn error:', webauthnError);
        
        if (webauthnError.name === 'NotAllowedError') {
          setError('Windows Hello authentication was cancelled or failed');
        } else if (webauthnError.name === 'InvalidStateError') {
          setError('Windows Hello not properly configured. Please set up Windows Hello in Settings.');
        } else if (webauthnError.name === 'NotSupportedError') {
          setError('Windows Hello not supported on this device');
        } else {
          setError('Windows Hello authentication failed: ' + webauthnError.message);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const mfaToken = localStorage.getItem('mfaToken');
      console.log('🔐 Verifying MFA:', { method: selectedMethod, token: code, hasToken: !!mfaToken });
      
      const response = await fetch('http://localhost:3000/api/mfa/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${mfaToken}`
        },
        body: JSON.stringify({
          method: selectedMethod,
          token: code
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        setError(result.error || 'Verification failed');
        return;
      }
      
      if (result.requiresAdditional) {
        setRequiresAdditional(true);
        setNextMethod(result.nextMethod);
        setSelectedMethod(result.nextMethod);
        setCode('');
        setOtpSent(false); // Reset OTP sent status for new method
      } else {
        // Store access token and update auth state
        localStorage.removeItem('mfaToken');
        localStorage.removeItem('mfaData');
        localStorage.setItem('accessToken', result.accessToken);
        
        // Force auth context to update
        window.location.href = '/dashboard';
      }
    } catch (err) {
      console.error('MFA verification error:', err);
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const getMethodIcon = (method) => {
    switch (method) {
      case 'sms': return <DevicePhoneMobileIcon className="h-6 w-6" />;
      case 'email': return <EnvelopeIcon className="h-6 w-6" />;
      case 'totp': return <KeyIcon className="h-6 w-6" />;
      case 'biometric': return <FingerPrintIcon className="h-6 w-6" />;
      case 'hardware': return <CpuChipIcon className="h-6 w-6" />;
      default: return <ShieldCheckIcon className="h-6 w-6" />;
    }
  };

  const getMethodName = (method) => {
    switch (method) {
      case 'sms': return 'SMS Authentication';
      case 'email': return 'Email Authentication';
      case 'totp': return 'Authenticator App (TOTP)';
      case 'biometric': return 'Biometric Authentication';
      case 'hardware': return 'Hardware Token (YubiKey)';
      default: return method;
    }
  };

  const getInstructions = (method) => {
    switch (method) {
      case 'sms':
        return otpSent ? 'Enter the 6-digit code sent to your phone' : 'Enter phone number to receive SMS code';
      case 'email':
        return otpSent ? 'Enter the 6-digit code sent to your email' : 'Click to send email code';
      case 'totp':
        return 'Enter the 6-digit code from your authenticator app';
      case 'biometric':
        return 'Click to verify using biometric authentication';
      case 'hardware':
        return 'Insert your YubiKey and enter the generated token';
      default:
        return 'Enter your verification code';
    }
  };

  if (!mfaData) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-indigo-100">
            <ShieldCheckIcon className="h-6 w-6 text-indigo-600" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            {requiresAdditional ? 'Additional Security Required' : 'Multi-Factor Authentication'}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {requiresAdditional ? 'Please provide additional verification' : 'Additional verification required for security'}
          </p>
          {mfaData.user && (
            <div className="mt-4 text-center">
              <p className="text-sm font-medium text-gray-900">{mfaData.user.fullName}</p>
              <p className="text-xs text-gray-500">{mfaData.user.department} • {mfaData.user.securityLevel} Security</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
          {/* Method Selection */}
          {!requiresAdditional && mfaData.user?.securityLevel !== 'critical' && (mfaData.requiredMethods.length > 1 || mfaData.additionalOptions?.length > 0) && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Choose verification method:
              </label>
              <div className="space-y-2">
                {[...mfaData.requiredMethods, ...(mfaData.additionalOptions || [])].map((method) => (
                  <label key={method} className="flex items-center p-2 border rounded hover:bg-gray-50 cursor-pointer">
                    <input
                      type="radio"
                      name="mfaMethod"
                      value={method}
                      checked={selectedMethod === method}
                      onChange={(e) => setSelectedMethod(e.target.value)}
                      className="mr-3"
                    />
                    <div className="flex items-center">
                      {getMethodIcon(method)}
                      <span className="ml-2">{getMethodName(method)}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Critical User Instructions */}
          {mfaData.user?.securityLevel === 'critical' && !requiresAdditional && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-4">
              <div className="flex items-center">
                <ShieldCheckIcon className="h-5 w-5 text-red-400 mr-2" />
                <div>
                  <h4 className="text-sm font-medium text-red-800">Critical Security Level</h4>
                  <p className="text-sm text-red-700 mt-1">
                    Step 1 of 2: Enter your TOTP code from authenticator app
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Hardware Token Required Message */}
          {requiresAdditional && nextMethod === 'hardware' && (
            <div className="bg-orange-50 border border-orange-200 rounded-md p-4 mb-4">
              <div className="flex items-center">
                <CpuChipIcon className="h-5 w-5 text-orange-400 mr-2" />
                <div>
                  <h4 className="text-sm font-medium text-orange-800">Hardware Token Required</h4>
                  <p className="text-sm text-orange-700 mt-1">
                    Step 2 of 2: Insert your YubiKey or enter hardware token
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SMS OTP Send Button */}
          {selectedMethod === 'sms' && !otpSent && (
            <button
              onClick={handleSendOTP}
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send SMS Code'}
            </button>
          )}

          {/* Email OTP Send Button */}
          {selectedMethod === 'email' && !otpSent && (
            <button
              onClick={handleSendOTP}
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Email Code'}
            </button>
          )}

          {/* Biometric Button */}
          {selectedMethod === 'biometric' && (
            <div className="space-y-3">
              {window.PublicKeyCredential && (
                <button
                  onClick={handleBiometric}
                  disabled={loading}
                  className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  <FingerPrintIcon className="h-5 w-5 mr-2" />
                  {loading ? 'Verifying...' : 'Use Windows Hello (PIN/Password/Biometric)'}
                </button>
              )}
              {!window.PublicKeyCredential && (
                <div className="text-center p-4 bg-gray-50 rounded-md">
                  <FingerPrintIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">
                    Windows Hello not available on this device.
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Requires Windows 10/11 with Hello setup or macOS with Touch ID.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Code Input Form */}
          {(selectedMethod === 'totp' || selectedMethod === 'hardware' || otpSent) && (
            <form onSubmit={handleVerify} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700">
                  {selectedMethod === 'hardware' ? 'Hardware Token' : 'Verification Code'}
                </label>
                <p className="text-xs text-gray-500 mb-2">
                  {getInstructions(selectedMethod)}
                </p>
                <input
                  id="code"
                  type="text"
                  required
                  maxLength={selectedMethod === 'hardware' ? "44" : "6"}
                  className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-center text-lg tracking-widest"
                  placeholder={selectedMethod === 'hardware' ? "yubikey..." : "000000"}
                  value={code}
                  onChange={(e) => setCode(selectedMethod === 'hardware' ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>

              <button
                type="submit"
                disabled={loading || (selectedMethod !== 'hardware' && code.length !== 6) || (selectedMethod === 'hardware' && code.length < 4)}
                className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
            </form>
          )}


        </div>
      </div>
    </div>
  );
};

export default MFAChallenge;