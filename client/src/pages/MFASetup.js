import React, { useState } from 'react';
import { useAuth } from '../services/AuthContext';
import QRCode from 'react-qr-code';

const MFASetup = () => {
  const [totpData, setTotpData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { setupTOTP, verifyTOTPSetup } = useAuth();

  const handleSetupTOTP = async () => {
    setLoading(true);
    setError('');
    
    try {
      const data = await setupTOTP();
      setTotpData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifySetup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await verifyTOTPSetup(verificationCode);
      // After setup, go to MFA challenge
      window.location.href = '/mfa-challenge';
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6">
          <div className="text-center">
            <div className="text-green-500 text-6xl mb-4">✓</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              MFA Setup Complete!
            </h2>
            <p className="text-gray-600">
              Your authenticator app has been successfully configured.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-gray-900">
            Setup Multi-Factor Authentication
          </h2>
        </div>

        {!totpData ? (
          <div className="text-center">
            <button
              onClick={handleSetupTOTP}
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            >
              {loading ? 'Setting up...' : 'Setup Authenticator App'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Scan QR Code with your Authenticator App
              </h3>
              <div className="bg-white p-4 rounded-lg inline-block">
                <QRCode value={totpData.otpauthUrl} size={200} />
              </div>
              <p className="mt-4 text-sm text-gray-600">
                Or enter this key manually: <br />
                <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                  {totpData.manualEntryKey}
                </code>
              </p>
            </div>

            <form onSubmit={handleVerifySetup} className="space-y-4">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="code" className="block text-sm font-medium text-gray-700">
                  Enter verification code from your app
                </label>
                <input
                  id="code"
                  type="text"
                  required
                  maxLength="6"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-center text-lg tracking-widest"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>

              <button
                type="submit"
                disabled={loading || verificationCode.length !== 6}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Complete Setup'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default MFASetup;