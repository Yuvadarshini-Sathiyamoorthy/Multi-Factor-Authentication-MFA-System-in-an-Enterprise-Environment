import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import MFAChallenge from './pages/MFAChallenge';
import Dashboard from './pages/Dashboard';
import MFASetup from './pages/MFASetup';
import AdminPanel from './pages/AdminPanel';
import SSOIntegration from './pages/SSOIntegration';
import VPNAccess from './pages/VPNAccess';
import MonitoringDashboard from './pages/MonitoringDashboard';
import { AuthProvider, useAuth } from './services/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  console.log('🔒 ProtectedRoute check:', { isAuthenticated, loading });
  
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  return isAuthenticated ? children : <Navigate to="/login" />;
};

const MFARoute = ({ children }) => {
  const { mfaPending } = useAuth();
  return mfaPending ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route 
              path="/mfa-challenge" 
              element={
                <MFARoute>
                  <MFAChallenge />
                </MFARoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/mfa-setup" 
              element={
                <MFARoute>
                  <MFASetup />
                </MFARoute>
              } 
            />
            <Route 
              path="/admin" 
              element={
                <ProtectedRoute>
                  <AdminPanel />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/sso" 
              element={
                <ProtectedRoute>
                  <SSOIntegration />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/vpn" 
              element={
                <ProtectedRoute>
                  <VPNAccess />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/monitoring" 
              element={
                <ProtectedRoute>
                  <MonitoringDashboard />
                </ProtectedRoute>
              } 
            />
            <Route path="/" element={<Navigate to="/dashboard" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;