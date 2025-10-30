import React, { useState } from 'react';
import { useAuth } from '../services/AuthContext';
import { 
  LinkIcon, 
  GlobeAltIcon, 
  ShieldCheckIcon,
  ClipboardDocumentIcon
} from '@heroicons/react/24/outline';

const SSOIntegration = () => {
  const { user } = useAuth();
  const [ssoApps] = useState([
    { id: 'office365', name: 'Microsoft Office 365', url: 'https://office365.com' },
    { id: 'salesforce', name: 'Salesforce CRM', url: 'https://salesforce.com' },
    { id: 'slack', name: 'Slack Workspace', url: 'https://slack.com' },
    { id: 'jira', name: 'Atlassian Jira', url: 'https://jira.com' }
  ]);
  const [loading, setLoading] = useState(false);

  const handleSSOLogin = async (app) => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3000/api/sso/generate-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ targetApp: app.url })
      });

      if (response.ok) {
        const data = await response.json();
        // Open SSO redirect in new tab
        window.open(data.redirectUrl, '_blank');
        
        // Copy token to clipboard for demo
        navigator.clipboard.writeText(data.ssoToken);
        alert(`SSO token generated for ${app.name}!\nToken copied to clipboard for integration.`);
      } else {
        alert('SSO token generation failed');
      }
    } catch (error) {
      alert('SSO integration error');
    } finally {
      setLoading(false);
    }
  };

  const generateSAMLAssertion = async (app) => {
    try {
      const response = await fetch('http://localhost:3000/api/sso/saml/assertion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({ serviceProvider: app.name })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('SAML Assertion:', data.assertion);
        alert(`SAML assertion generated for ${app.name}!\nCheck console for details.`);
      }
    } catch (error) {
      alert('SAML assertion generation failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center mb-6">
          <LinkIcon className="h-8 w-8 text-blue-600 mr-3" />
          <h1 className="text-2xl font-bold text-gray-900">SSO Integration</h1>
        </div>

        <div className="mb-6">
          <p className="text-gray-600">
            Single Sign-On integration allows seamless access to enterprise applications 
            using your MFA-verified identity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ssoApps.map((app) => (
            <div key={app.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center">
                  <GlobeAltIcon className="h-6 w-6 text-gray-500 mr-2" />
                  <h3 className="font-medium text-gray-900">{app.name}</h3>
                </div>
                <ShieldCheckIcon className="h-5 w-5 text-green-500" />
              </div>
              
              <p className="text-sm text-gray-600 mb-4">{app.url}</p>
              
              <div className="flex space-x-2">
                <button
                  onClick={() => handleSSOLogin(app)}
                  disabled={loading}
                  className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Generating...' : 'SSO Login'}
                </button>
                
                <button
                  onClick={() => generateSAMLAssertion(app)}
                  className="flex items-center px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50"
                >
                  <ClipboardDocumentIcon className="h-4 w-4 mr-1" />
                  SAML
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-md p-4">
          <h4 className="text-sm font-medium text-blue-800 mb-2">Integration Status</h4>
          <div className="text-sm text-blue-700">
            <p>✅ JWT Token Generation: Active</p>
            <p>✅ SAML 2.0 Assertions: Active</p>
            <p>✅ OAuth 2.0 Ready: Available</p>
            <p>✅ User Attributes Mapping: Configured</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SSOIntegration;