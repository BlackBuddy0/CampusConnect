import React, { useState } from 'react';
import { api } from '../services/api';
import VerifiedBadge from '../components/VerifiedBadge';
import '../styles/Settings.css';

const Settings = ({ currentUser }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'success' | 'error', message: '' }

  const getAvatarInitials = (name) => {
    if (!name) return 'US';
    const cleanName = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = cleanName.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return cleanName.slice(0, 2).toUpperCase();
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!currentUser || !currentUser.email) {
      setAlert({ type: 'error', message: 'User details not loaded. Please re-authenticate.' });
      return;
    }

    if (!currentPassword) {
      setAlert({ type: 'error', message: 'Please enter your current password.' });
      return;
    }

    if (!newPassword || newPassword.length < 6 || newPassword.length > 30) {
      setAlert({ type: 'error', message: 'Password must be between 6 and 30 characters.' });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAlert({ type: 'error', message: 'New passwords do not match.' });
      return;
    }

    setIsLoading(true);

    try {
      await api.auth.changePassword(
        currentPassword,
        newPassword,
        confirmNewPassword
      );
      setAlert({ type: 'success', message: 'Password updated successfully!' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      console.error('Failed to change password:', err.message);
      setAlert({ type: 'error', message: err.message || 'Failed to update password. Please check your current password.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="settings-container">
      {/* Profile Details Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <div className="settings-card-title">Profile Information</div>
          <div className="settings-card-subtitle">Your registered profile details on CampusHub</div>
        </div>
        
        <div className="settings-card-body">
          <div className="profile-summary-section">
            <div className="profile-summary-avatar">
              {getAvatarInitials(currentUser?.name)}
            </div>
            <div className="profile-summary-info">
              <span className="profile-summary-name">
                {currentUser?.name || 'Academic User'}
                {currentUser?.isVerified && <VerifiedBadge />}
              </span>
              <span className="profile-summary-email">{currentUser?.email || 'N/A'}</span>
              <span className="settings-label" style={{ marginTop: '4px', fontSize: '10px' }}>
                Account Type: {currentUser?.role || 'User'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <div className="settings-card-title">Security & Password</div>
          <div className="settings-card-subtitle">Change your account password below</div>
        </div>

        <div className="settings-card-body">
          {alert && (
            <div className={`settings-alert ${alert.type}`}>
              <span>
                {alert.type === 'error' ? '⚠️' : '✅'}
              </span>
              <div>{alert.message}</div>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="settings-form">
            <div className="settings-input-group">
              <label className="settings-label">Current Password</label>
              <input 
                type="password"
                placeholder="••••••••"
                className="settings-input"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className="settings-form-row">
              <div className="settings-input-group">
                <label className="settings-label">New Password</label>
                <input 
                  type="password"
                  placeholder="••••••••"
                  className="settings-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="settings-input-group">
                <label className="settings-label">Confirm New Password</label>
                <input 
                  type="password"
                  placeholder="••••••••"
                  className="settings-input"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="settings-btn"
              disabled={isLoading}
            >
              {isLoading ? 'Updating Password...' : 'Save Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
