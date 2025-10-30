import React, { useState, useEffect } from 'react';
import { useAuth } from '../services/AuthContext';
import { 
  UserPlusIcon, 
  PencilIcon, 
  TrashIcon,
  ShieldCheckIcon,
  UsersIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';

const AdminPanel = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newUser, setNewUser] = useState({
    username: '',
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'employee',
    department: '',
    securityLevel: 'standard'
  });

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/admin/stats', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:3000/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify(newUser)
      });

      if (response.ok) {
        setShowAddForm(false);
        setNewUser({
          username: '',
          fullName: '',
          email: '',
          phone: '',
          password: '',
          role: 'employee',
          department: '',
          securityLevel: 'standard'
        });
        fetchUsers();
        fetchStats();
        alert('Employee added successfully!');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to add employee');
      }
    } catch (error) {
      console.error('Error adding user:', error);
      alert('Failed to add employee');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser({
      ...user,
      countryCode: user.phone?.substring(0, 3) || '+1',
      phoneNumber: user.phone?.substring(3) || ''
    });
    setShowEditForm(true);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:3000/api/admin/users/${editingUser._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          fullName: editingUser.fullName,
          email: editingUser.email,
          phone: (editingUser.countryCode || '+1') + (editingUser.phoneNumber || ''),
          role: editingUser.role,
          department: editingUser.department,
          securityLevel: editingUser.securityLevel
        })
      });

      if (response.ok) {
        setShowEditForm(false);
        setEditingUser(null);
        fetchUsers();
        fetchStats();
        alert('Employee updated successfully!');
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update employee');
      }
    } catch (error) {
      console.error('Error updating user:', error);
      alert('Failed to update employee');
    }
  };

  const handleResetMFA = async (userId, fullName) => {
    if (window.confirm(`Reset MFA for ${fullName}?`)) {
      try {
        const response = await fetch(`http://localhost:3000/api/admin/users/${userId}/reset-mfa`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });

        if (response.ok) {
          alert('MFA reset successfully');
          fetchUsers();
        } else {
          alert('Failed to reset MFA');
        }
      } catch (error) {
        console.error('Error resetting MFA:', error);
        alert('Failed to reset MFA');
      }
    }
  };

  const handleDeleteUser = async (userId, fullName) => {
    if (window.confirm(`Delete employee ${fullName}? This action cannot be undone.`)) {
      try {
        const response = await fetch(`http://localhost:3000/api/admin/users/${userId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
          }
        });

        if (response.ok) {
          alert('Employee deleted successfully');
          fetchUsers();
          fetchStats();
        } else {
          alert('Failed to delete employee');
        }
      } catch (error) {
        console.error('Error deleting user:', error);
        alert('Failed to delete employee');
      }
    }
  };

  const getSecurityBadge = (level) => {
    const badges = {
      standard: 'bg-green-100 text-green-800',
      high: 'bg-yellow-100 text-yellow-800',
      critical: 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${badges[level] || badges.standard}`}>
        {level?.toUpperCase()}
      </span>
    );
  };

  if (user?.role !== 'admin' && user?.securityLevel !== 'critical') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <ShieldCheckIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900">Access Denied</h2>
          <p className="text-gray-600">Admin or critical security level required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
            <p className="text-gray-600">Manage employees and MFA settings</p>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <UsersIcon className="h-8 w-8 text-blue-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Users</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalUsers || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <ShieldCheckIcon className="h-8 w-8 text-green-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">MFA Enabled</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.mfaEnabled || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <ChartBarIcon className="h-8 w-8 text-yellow-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Admins</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.byRole?.admin || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <ShieldCheckIcon className="h-8 w-8 text-red-600" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Critical Security</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.bySecurityLevel?.critical || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Add User Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowAddForm(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md flex items-center"
            >
              <UserPlusIcon className="h-5 w-5 mr-2" />
              Add New Employee
            </button>
          </div>

          {/* Add User Form */}
          {showAddForm && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-medium mb-4">Add New Employee</h3>
              <form onSubmit={handleAddUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Username"
                  value={newUser.username}
                  onChange={(e) => setNewUser({...newUser, username: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <input
                  type="text"
                  placeholder="Full Name"
                  value={newUser.fullName}
                  onChange={(e) => setNewUser({...newUser, fullName: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <div className="flex">
                  <select
                    value={newUser.countryCode || '+1'}
                    onChange={(e) => setNewUser({...newUser, countryCode: e.target.value})}
                    className="border rounded-l-md px-3 py-2 bg-gray-50 w-20"
                  >
                    <option value="+1">🇺🇸 +1</option>
                    <option value="+91">🇮🇳 +91</option>
                    <option value="+44">🇬🇧 +44</option>
                    <option value="+49">🇩🇪 +49</option>
                    <option value="+33">🇫🇷 +33</option>
                    <option value="+86">🇨🇳 +86</option>
                    <option value="+81">🇯🇵 +81</option>
                    <option value="+61">🇦🇺 +61</option>
                    <option value="+55">🇧🇷 +55</option>
                    <option value="+7">🇷🇺 +7</option>
                  </select>
                  <input
                    type="tel"
                    placeholder="1234567890"
                    value={newUser.phoneNumber || ''}
                    onChange={(e) => {
                      const phone = (newUser.countryCode || '+1') + e.target.value;
                      setNewUser({...newUser, phoneNumber: e.target.value, phone: phone});
                    }}
                    className="border border-l-0 rounded-r-md px-3 py-2 flex-1"
                    required
                  />
                </div>
                <input
                  type="password"
                  placeholder="Password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <input
                  type="text"
                  placeholder="Department"
                  value={newUser.department}
                  onChange={(e) => setNewUser({...newUser, department: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                  <option value="privileged">Privileged</option>
                </select>
                <select
                  value={newUser.securityLevel}
                  onChange={(e) => setNewUser({...newUser, securityLevel: e.target.value})}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
                <div className="md:col-span-2 flex space-x-4">
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md"
                  >
                    Add Employee
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Edit User Form */}
          {showEditForm && editingUser && (
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <h3 className="text-lg font-medium mb-4">Edit Employee</h3>
              <form onSubmit={handleUpdateUser} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={editingUser.fullName}
                  onChange={(e) => setEditingUser({...editingUser, fullName: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({...editingUser, email: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <div className="flex">
                  <select
                    value={editingUser.countryCode || '+1'}
                    onChange={(e) => setEditingUser({...editingUser, countryCode: e.target.value})}
                    className="border rounded-l-md px-3 py-2 bg-gray-50 w-20"
                  >
                    <option value="+1">🇺🇸 +1</option>
                    <option value="+91">🇮🇳 +91</option>
                    <option value="+44">🇬🇧 +44</option>
                    <option value="+49">🇩🇪 +49</option>
                    <option value="+33">🇫🇷 +33</option>
                    <option value="+86">🇨🇳 +86</option>
                    <option value="+81">🇯🇵 +81</option>
                    <option value="+61">🇦🇺 +61</option>
                    <option value="+55">🇧🇷 +55</option>
                    <option value="+7">🇷🇺 +7</option>
                  </select>
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={editingUser.phoneNumber || ''}
                    onChange={(e) => setEditingUser({...editingUser, phoneNumber: e.target.value})}
                    className="border border-l-0 rounded-r-md px-3 py-2 flex-1"
                    required
                  />
                </div>
                <input
                  type="text"
                  placeholder="Department"
                  value={editingUser.department}
                  onChange={(e) => setEditingUser({...editingUser, department: e.target.value})}
                  className="border rounded-md px-3 py-2"
                  required
                />
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({...editingUser, role: e.target.value})}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="employee">Employee</option>
                  <option value="admin">Admin</option>
                  <option value="privileged">Privileged</option>
                </select>
                <select
                  value={editingUser.securityLevel}
                  onChange={(e) => setEditingUser({...editingUser, securityLevel: e.target.value})}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="standard">Standard</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
                <div className="md:col-span-2 flex space-x-4">
                  <button
                    type="submit"
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md"
                  >
                    Update Employee
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditForm(false);
                      setEditingUser(null);
                    }}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Users Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Security</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">MFA</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{user.fullName}</div>
                        <div className="text-sm text-gray-500">{user.username}</div>
                        <div className="text-sm text-gray-500">{user.department}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{user.email}</div>
                      <div className="text-sm text-gray-500">{user.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                        {user.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getSecurityBadge(user.securityLevel)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        user.mfaEnabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {user.mfaEnabled ? 'ENABLED' : 'DISABLED'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleEditUser(user)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4"
                        title="Edit User"
                      >
                        <PencilIcon className="h-4 w-4 inline mr-1" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleResetMFA(user._id, user.fullName)}
                        className="text-yellow-600 hover:text-yellow-900 mr-4"
                        title="Reset MFA"
                      >
                        <ShieldCheckIcon className="h-4 w-4 inline mr-1" />
                        Reset MFA
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user._id, user.fullName)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete User"
                      >
                        <TrashIcon className="h-4 w-4 inline mr-1" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;