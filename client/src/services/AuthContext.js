import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mfaPending, setMfaPending] = useState(false);
  const [mfaData, setMfaData] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_BASE = 'http://localhost:3000/api';

  // Configure axios defaults
  useEffect(() => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('mfaToken');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    
    // Check authentication status on app load
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const accessToken = localStorage.getItem('accessToken');
      const mfaToken = localStorage.getItem('mfaToken');
      
      console.log('🔍 Auth check:', { hasAccessToken: !!accessToken, hasMfaToken: !!mfaToken });
      
      if (accessToken) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        try {
          const response = await axios.get(`${API_BASE}/auth/profile`);
          console.log('✅ Profile loaded:', response.data.username);
          setUser(response.data);
          setIsAuthenticated(true);
          setMfaPending(false);
          setMfaData(null);
        } catch (error) {
          console.error('❌ Profile fetch error:', error);
          localStorage.removeItem('accessToken');
          setIsAuthenticated(false);
          setUser(null);
        }
      } else if (mfaToken) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${mfaToken}`;
        setMfaPending(true);
        setIsAuthenticated(false);
        const mfaData = JSON.parse(localStorage.getItem('mfaData') || '{}');
        setMfaData(mfaData);
        console.log('🔐 MFA pending for:', mfaData.user?.username);
      } else {
        // No tokens, clear everything
        setIsAuthenticated(false);
        setMfaPending(false);
        setUser(null);
        setMfaData(null);
        delete axios.defaults.headers.common['Authorization'];
        console.log('🚫 No auth tokens found');
      }
    } catch (error) {
      console.error('❌ Auth check error:', error);
      // Token invalid, clear storage
      localStorage.removeItem('accessToken');
      localStorage.removeItem('mfaToken');
      localStorage.removeItem('mfaData');
      delete axios.defaults.headers.common['Authorization'];
      setIsAuthenticated(false);
      setMfaPending(false);
      setUser(null);
      setMfaData(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password, deviceInfo) => {
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        username,
        password,
        deviceInfo
      });

      const { mfaToken, requiredMethods, additionalOptions, riskScore, needsSetup, user } = response.data;
      
      // Store MFA token and data
      localStorage.setItem('mfaToken', mfaToken);
      localStorage.setItem('mfaData', JSON.stringify({
        requiredMethods,
        additionalOptions,
        riskScore,
        needsSetup,
        user
      }));
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${mfaToken}`;
      
      setMfaPending(true);
      setMfaData({ requiredMethods, additionalOptions, riskScore, needsSetup, user });
      
      return { mfaRequired: true, needsSetup };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const sendOTP = async (method) => {
    try {
      const endpoint = method === 'sms' ? '/mfa/send/sms' : '/mfa/send/email';
      await axios.post(`${API_BASE}${endpoint}`, {
        phoneNumber: method === 'sms' ? '+1234567890' : undefined // In production, get from user profile
      });
    } catch (error) {
      throw error;
    }
  };

  const verifyMFA = async (method, token, backupCode = null) => {
    try {
      const response = await axios.post(`${API_BASE}/mfa/verify`, {
        method: backupCode ? 'backup' : method,
        token,
        backupCode
      });

      const { accessToken, user } = response.data;
      
      // Clear MFA data and store access token
      localStorage.removeItem('mfaToken');
      localStorage.removeItem('mfaData');
      localStorage.setItem('accessToken', accessToken);
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      
      setMfaPending(false);
      setMfaData(null);
      setIsAuthenticated(true);
      setUser(user);
      
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('mfaToken');
    localStorage.removeItem('mfaData');
    delete axios.defaults.headers.common['Authorization'];
    
    setIsAuthenticated(false);
    setMfaPending(false);
    setMfaData(null);
    setUser(null);
  };

  const setupTOTP = async () => {
    try {
      const response = await axios.post(`${API_BASE}/mfa/setup/totp`);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const verifyTOTPSetup = async (token) => {
    try {
      const response = await axios.post(`${API_BASE}/mfa/verify/totp`, { token });
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const getMFAStatus = async () => {
    try {
      const response = await axios.get(`${API_BASE}/mfa/status`);
      return response.data;
    } catch (error) {
      throw error;
    }
  };

  const value = {
    isAuthenticated,
    mfaPending,
    mfaData,
    user,
    loading,
    login,
    logout,
    sendOTP,
    verifyMFA,
    setupTOTP,
    verifyTOTPSetup,
    getMFAStatus
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};