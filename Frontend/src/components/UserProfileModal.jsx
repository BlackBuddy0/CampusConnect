import React, { useState, useEffect, useRef } from 'react';
import VerifiedBadge from './VerifiedBadge';
import { api } from '../services/api';
import '../styles/CreateClub.css'; // Reuse cc-modal-* CSS variables and classes

const UserProfileModal = ({ 
  isOpen, 
  onClose, 
  userId, 
  userRole, 
  currentUser, 
  onSuccess,
  onDeleteSuccess,
  onRefetch
}) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Edit form states
  const [editBio, setEditBio] = useState('');
  const [editHostel, setEditHostel] = useState('Non-Hosteller'); // Student
  const [editLinkedIn, setEditLinkedIn] = useState('');
  const [editDepartment, setEditDepartment] = useState(''); // Faculty
  const [editOfficeRoom, setEditOfficeRoom] = useState(''); // Faculty
  
  // Password change states
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Delete account states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteOtp, setDeleteOtp] = useState(['', '', '', '', '', '']);
  const [deleteTimer, setDeleteTimer] = useState(0);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const deleteOtpRefs = useRef([]);

  useEffect(() => {
    if (!isOpen || !userId) return;
    
    const fetchUserProfile = async () => {
      setLoading(true);
      setErrorMessage('');
      setSuccessMessage('');
      setShowPasswordChange(false);
      try {
        let fetchedUser = null;
        if (userRole === 'student') {
          const res = await api.students.getStudentById(userId);
          fetchedUser = res.data?.student || res.student;
        } else {
          const res = await api.faculty.getFacultyById(userId);
          fetchedUser = res.faculty || res.data?.faculty;
        }

        if (!fetchedUser) {
          throw new Error('User details could not be found.');
        }

        setUser(fetchedUser);
        
        // Initialize edit states
        setEditBio(fetchedUser.bio || '');
        setEditHostel(fetchedUser.hostel || 'Non-Hosteller');
        setEditLinkedIn(fetchedUser.linkedIn || '');
        setEditDepartment(fetchedUser.department || '');
        setEditOfficeRoom(fetchedUser.officeRoom || '');
      } catch (err) {
        console.error('Failed to load user profile:', err);
        setErrorMessage(err.message || 'Failed to load user profile information.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [isOpen, userId, userRole]);

  useEffect(() => {
    if (deleteTimer <= 0) return;
    const interval = setInterval(() => {
      setDeleteTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [deleteTimer]);

  const handleStartDeleteAccount = async () => {
    setDeleteError('');
    setDeleteLoading(true);
    try {
      await api.otp.sendOTP(user.email, 'Delete User');
      setDeleteOtp(['', '', '', '', '', '']);
      setDeleteTimer(600); // 10 minutes
      setShowDeleteConfirm(true);
    } catch (err) {
      console.error('Failed to send Delete User OTP:', err);
      setErrorMessage(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleResendDeleteOtp = async () => {
    setDeleteError('');
    setDeleteLoading(true);
    try {
      await api.otp.sendOTP(user.email, 'Delete User');
      setDeleteOtp(['', '', '', '', '', '']);
      setDeleteTimer(600);
    } catch (err) {
      console.error('Failed to resend Delete User OTP:', err);
      setDeleteError(err.message || 'Failed to resend verification code.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError('');
    setDeleteLoading(true);
    const fullOtp = deleteOtp.join('');
    try {
      await api.auth.deleteAccount(user.email, fullOtp);
      
      // Clean up session storage/local storage
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('currentUser');
      
      // Store alert message for newly rendered Auth page
      localStorage.setItem('authSuccessAlert', 'Your account has been deleted successfully!');
      
      // Notify parent app to redirect (set isAuthenticated to false)
      if (onDeleteSuccess) {
        onDeleteSuccess();
      } else if (onSuccess) {
        window.dispatchEvent(new Event('auth-error'));
      }
      
      setShowDeleteConfirm(false);
      onClose();
    } catch (err) {
      console.error('Account deletion failed:', err);
      setDeleteError(err.message || 'Failed to delete account. Please try again.');
    } finally {
      setDeleteLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentUserId = currentUser?._id || currentUser?.id;
  const isOwnProfile = currentUser && user && (user._id === currentUserId || user.email === currentUser.email);

  const getAvatarInitials = (name) => {
    if (!name) return 'US';
    const cleanName = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = cleanName.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return cleanName.slice(0, 2).toUpperCase();
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      let updatedUser = null;
      if (userRole === 'student') {
        // Send student hostel updates under 'department' body key since Student schema uses 'hostel' but controller maps: const hostel = req.body.department;
        const payload = {
          department: editHostel,
          bio: editBio,
          linkedIn: editLinkedIn
        };
        const res = await api.students.updateProfile(payload);
        updatedUser = res.data;
      } else {
        const payload = {
          department: editDepartment,
          officeRoom: editOfficeRoom,
          bio: editBio,
          linkedIn: editLinkedIn
        };
        const res = await api.faculty.updateProfile(payload);
        updatedUser = res.data;
      }

      if (updatedUser) {
        setSuccessMessage('Profile updated successfully!');
        setUser(updatedUser);
        
        // Update own local user state in App.jsx
        if (onSuccess) {
          onSuccess(updatedUser);
        }

        // Refetch global student/faculty directories
        if (onRefetch) {
          onRefetch();
        }
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
      setErrorMessage(err.message || 'Failed to update profile details.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }
    if (!newPassword || newPassword.length < 6 || newPassword.length > 30) {
      setErrorMessage('Password must be between 6 and 30 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);

    try {
      await api.auth.changePassword(
        currentPassword,
        newPassword,
        confirmNewPassword
      );
      setSuccessMessage('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordChange(false);
    } catch (err) {
      console.error('Failed to change password:', err);
      setErrorMessage(err.message || 'Failed to update password. Please check your current password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Determine lists of clubs
  const memberClubs = user?.memberOf || [];
  const presidentClubs = user?.presidentOf || [];
  const advisedClubs = user?.advisorOf || [];

  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className="cc-modal-container" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div className="cc-modal-header" style={{ padding: '20px 24px 14px' }}>
          <div className="cc-modal-title">
            <h2 style={{ fontSize: '18px' }}>
              {isOwnProfile ? (showPasswordChange ? 'Change Password' : 'Edit My Profile') : `${userRole === 'student' ? 'Student' : 'Faculty'} Profile`}
            </h2>
          </div>
          <button type="button" className="cc-close-btn" onClick={onClose} aria-label="Close modal">
             ✕
          </button>
        </div>

        {/* Modal Content */}
        <div className="cc-modal-content" style={{ padding: '20px 24px' }}>
          
          {loading || !user ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', gap: '12px', width: '100%' }}>
              {errorMessage && (
                <div style={{ width: '100%', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', color: '#dc2626', fontSize: '13px', boxSizing: 'border-box' }}>
                  ⚠️ {errorMessage}
                </div>
              )}
              {loading && (
                <>
                  <div className="spinner"></div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Loading profile information...</p>
                </>
              )}
            </div>
          ) : (
            <>
              {errorMessage && (
                <div style={{ marginBottom: '16px', padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', color: '#dc2626', fontSize: '13px' }}>
                  ⚠️ {errorMessage}
                </div>
              )}

              {successMessage && (
                <div style={{ marginBottom: '16px', padding: '10px 14px', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0', color: '#166534', fontSize: '13px' }}>
                  ✅ {successMessage}
                </div>
              )}

              {showPasswordChange ? (
                /* Change Password Form */
                <form onSubmit={handlePasswordChangeSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="cc-form-group">
                    <label style={{ fontSize: '11px' }}>Current Password</label>
                    <input 
                      type="password"
                      placeholder="••••••••"
                      className="cc-input"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={passwordLoading}
                      required
                    />
                  </div>
                  <div className="cc-form-group">
                    <label style={{ fontSize: '11px' }}>New Password</label>
                    <input 
                      type="password"
                      placeholder="••••••••"
                      className="cc-input"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={passwordLoading}
                      required
                    />
                  </div>
                  <div className="cc-form-group">
                    <label style={{ fontSize: '11px' }}>Confirm New Password</label>
                    <input 
                      type="password"
                      placeholder="••••••••"
                      className="cc-input"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      disabled={passwordLoading}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button 
                      type="button" 
                      className="btn-secondary" 
                      style={{ flex: 1, justifyContent: 'center' }} 
                      onClick={() => setShowPasswordChange(false)}
                      disabled={passwordLoading}
                    >
                      Back to Profile
                    </button>
                    <button 
                      type="submit" 
                      className="pill-btn active" 
                      style={{ flex: 1, padding: '10px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'center' }}
                      disabled={passwordLoading}
                    >
                      {passwordLoading ? 'Saving...' : 'Save Password'}
                    </button>
                  </div>
                </form>
              ) : (
                /* Profile Display or Edit */
                <div>
                  {/* Basic Card Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '24px' }}>
                    <div className={`avatar-circle avatar-${userRole}`} style={{ width: '72px', height: '72px', fontSize: '24px' }}>
                      {getAvatarInitials(user.name)}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {user.name}
                        {user.isVerified && <VerifiedBadge />}
                      </span>
                      <span style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>{user.email}</span>
                      <span style={{ fontSize: '12px', color: 'var(--accent-color)', fontWeight: '600' }}>
                        {userRole === 'student' ? `${user.branch || 'B.Tech Student'}` : `${user.department || 'Faculty'}`}
                      </span>
                    </div>
                  </div>

                  {isOwnProfile ? (
                    /* EDIT MODE VIEW */
                    <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {userRole === 'student' ? (
                        <>
                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>Bio</label>
                            <textarea 
                              className="cc-input cc-textarea"
                              placeholder="Tell us about yourself..."
                              value={editBio}
                              onChange={(e) => setEditBio(e.target.value)}
                              maxLength={100}
                              style={{ minHeight: '60px' }}
                            />
                            <span className="cc-char-count">{editBio.length}/100</span>
                          </div>

                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>Hostel</label>
                            <select
                              className="cc-input"
                              value={editHostel}
                              onChange={(e) => setEditHostel(e.target.value)}
                            >
                              <option value="BHEL">BHEL</option>
                              <option value="NITTTR">NITTTR</option>
                              <option value="SSSCW">SSSCW</option>
                              <option value="Non-Hosteller">Non-Hosteller</option>
                            </select>
                          </div>

                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>LinkedIn URL</label>
                            <input 
                              type="url"
                              className="cc-input"
                              placeholder="https://linkedin.com/in/username"
                              value={editLinkedIn}
                              onChange={(e) => setEditLinkedIn(e.target.value)}
                            />
                          </div>

                          {/* Read-Only Student Fields */}
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', opacity: 0.85, backgroundColor: 'var(--bg-hover)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px', marginTop: '4px' }}>
                            <div>
                              <span style={{ color: 'var(--text-secondary)', display: 'block', fontWeight: '500' }}>Scholar Number</span>
                              <code style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{user.scholarNo}</code>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-secondary)', display: 'block', fontWeight: '500' }}>Admission Year</span>
                              <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{user.admissionYear || 'N/A'}</span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>Bio</label>
                            <textarea 
                              className="cc-input cc-textarea"
                              placeholder="Tell us about your courses, research, or advising..."
                              value={editBio}
                              onChange={(e) => setEditBio(e.target.value)}
                              style={{ minHeight: '60px' }}
                            />
                          </div>

                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>Department</label>
                            <select
                              className="cc-input"
                              value={editDepartment}
                              onChange={(e) => setEditDepartment(e.target.value)}
                            >
                              <option value="Electronics & Communication Engineering">Electronics & Communication Engineering</option>
                              <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                              <option value="Information Technology">Information Technology</option>
                              <option value="Physics">Physics</option>
                              <option value="Mathematics">Mathematics</option>
                            </select>
                          </div>

                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>Office Room</label>
                            <input 
                              type="text"
                              className="cc-input"
                              placeholder="e.g. Block A, Room 102"
                              value={editOfficeRoom}
                              onChange={(e) => setEditOfficeRoom(e.target.value)}
                            />
                          </div>

                          <div className="cc-form-group">
                            <label style={{ fontSize: '11px' }}>LinkedIn URL</label>
                            <input 
                              type="url"
                              className="cc-input"
                              placeholder="https://linkedin.com/in/username"
                              value={editLinkedIn}
                              onChange={(e) => setEditLinkedIn(e.target.value)}
                            />
                          </div>
                        </>
                      )}

                      <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                        <button 
                          type="button" 
                          className="btn-secondary" 
                          style={{ flex: 1, justifyContent: 'center' }} 
                          onClick={() => setShowPasswordChange(true)}
                        >
                          🔑 Change Password
                        </button>
                        <button 
                          type="submit" 
                          className="pill-btn active" 
                          style={{ flex: 1, padding: '10px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'center' }}
                          disabled={loading}
                        >
                          {loading ? 'Saving...' : 'Save Profile'}
                        </button>
                      </div>

                      {/* Danger Zone Section */}
                      <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #fee2e2' }}>
                        <h4 style={{ color: '#dc2626', fontSize: '12px', fontWeight: '700', margin: '0 0 6px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Danger Zone</h4>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '11.5px', margin: '0 0 12px 0', lineHeight: '1.4' }}>
                          Deleting your account will permanently remove all of your academic and club data from CampusHub. This action is irreversible.
                        </p>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={handleStartDeleteAccount}
                          style={{
                            borderColor: '#ef4444',
                            color: '#ef4444',
                            width: '100%',
                            justifyContent: 'center',
                            fontWeight: '600',
                            backgroundColor: 'transparent',
                            transition: 'all 0.2s ease',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.backgroundColor = '#fef2f2';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.backgroundColor = 'transparent';
                          }}
                        >
                          🗑️ Delete Account
                        </button>
                      </div>
                    </form>
                  ) : (
                    /* READ-ONLY VIEW */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                      {/* Bio Section */}
                      {user.bio ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Bio</span>
                          <p style={{ fontSize: '14px', margin: 0, color: 'var(--text-primary)', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{user.bio}</p>
                        </div>
                      ) : (
                        <p style={{ fontSize: '13px', margin: 0, color: 'var(--text-secondary)', fontStyle: 'italic' }}>No bio available.</p>
                      )}

                      {/* Additional Details */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', padding: '14px 0' }}>
                        {userRole === 'student' ? (
                          <>
                            <div>
                              <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Hostel Residence</span>
                              <span style={{ fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: '600' }}>🏠 {user.hostel || 'Non-Hosteller'}</span>
                            </div>
                            {user.scholarNo && (
                              <div>
                                <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Scholar Number</span>
                                <code style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>{user.scholarNo}</code>
                              </div>
                            )}
                            <div>
                              <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Branch Program</span>
                              <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>{user.branch}</span>
                            </div>
                            {user.admissionYear && (
                              <div>
                                <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Admission Year</span>
                                <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>{user.admissionYear}</span>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <div>
                              <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Department</span>
                              <span style={{ fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: '600' }}>🏢 {user.department || 'Computer Science & Engineering'}</span>
                            </div>
                            <div>
                              <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>Office Room</span>
                              <span style={{ fontSize: '13.5px', color: 'var(--text-primary)', fontWeight: '600' }}>📍 {user.officeRoom || 'N/A'}</span>
                            </div>
                          </>
                        )}
                        {user.linkedIn && (
                          <div style={{ gridColumn: 'span 2' }}>
                            <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '2px' }}>LinkedIn Profile</span>
                            <a href={user.linkedIn} target="_blank" rel="noopener noreferrer" style={{ fontSize: '13px', color: 'var(--accent-color)', fontWeight: '600', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              🔗 {user.linkedIn}
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Club Information */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Club Associations</span>
                        
                        {userRole === 'student' ? (
                          <>
                            {presidentClubs.length === 0 && memberClubs.length === 0 ? (
                              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0 }}>No current club associations.</p>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {presidentClubs.map(c => (
                                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#fee2e2', borderRadius: '8px', border: '1px solid #fca5a5' }}>
                                    <span style={{ fontSize: '13.5px', fontWeight: '600', color: '#b91c1c' }}>{c.name}</span>
                                    <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: '700', backgroundColor: '#ef4444', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>President</span>
                                  </div>
                                ))}
                                {memberClubs.map(c => (
                                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--bg-hover)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                    <span style={{ fontSize: '13.5px', fontWeight: '600', color: 'var(--text-primary)' }}>{c.name}</span>
                                    <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: '700', backgroundColor: 'var(--border-color)', color: 'var(--text-secondary)', padding: '2px 6px', borderRadius: '4px' }}>Member</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            {advisedClubs.length === 0 ? (
                              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic', margin: 0 }}>No advised clubs.</p>
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {advisedClubs.map(c => (
                                  <div key={c._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#ecfdf5', borderRadius: '8px', border: '1px solid #a7f3d0' }}>
                                    <span style={{ fontSize: '13.5px', fontWeight: '600', color: '#047857' }}>{c.name}</span>
                                    <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: '700', backgroundColor: '#10b981', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>Advisor</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      {/* Send Email Action Button */}
                      <a 
                        href={`mailto:${user.email}`} 
                        className="pill-btn active"
                        style={{ display: 'flex', justifyContent: 'center', textDecoration: 'none', padding: '12px', fontWeight: '600', borderRadius: 'var(--radius-md)', marginTop: '8px', fontSize: '14px' }}
                      >
                        ✉️ Send Email
                      </a>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

        </div>
      </div>
      {/* Delete Confirmation Modal Overlay */}
      {showDeleteConfirm && (
        <div className="cc-modal-overlay" style={{ zIndex: 1100 }} onClick={() => { if (!deleteLoading) setShowDeleteConfirm(false); }}>
          <div className="cc-modal-container" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cc-modal-header" style={{ borderBottom: '1px solid #fee2e2' }}>
              <div className="cc-modal-title">
                <h2 style={{ color: '#dc2626', fontSize: '18px' }}>Delete Account</h2>
              </div>
              <button 
                type="button" 
                className="cc-close-btn" 
                onClick={() => { if (!deleteLoading) setShowDeleteConfirm(false); }}
                disabled={deleteLoading}
              >
                ✕
              </button>
            </div>
            
            <div className="cc-modal-content" style={{ padding: '20px' }}>
              <p style={{ color: 'var(--text-primary)', fontSize: '14px', fontWeight: '500', margin: '0 0 12px 0' }}>
                This action cannot be undone.
              </p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: '0 0 16px 0', lineHeight: '1.5' }}>
                Your account and related data will be permanently removed.
              </p>

              {deleteError && (
                <div style={{ marginBottom: '16px', padding: '10px 12px', backgroundColor: '#fef2f2', borderRadius: '6px', border: '1px solid #fecaca', color: '#dc2626', fontSize: '12.5px' }}>
                  ⚠️ {deleteError}
                </div>
              )}

              {/* OTP section */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
                  Enter Verification Code
                </label>
                <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: '0 0 4px 0' }}>
                  We sent a 6-digit OTP code to <strong>{user?.email}</strong>.
                </p>
                
                {/* 6-digit OTP Inputs */}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '8px 0' }}>
                  {deleteOtp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (deleteOtpRefs.current[idx] = el)}
                      type="text"
                      maxLength={1}
                      disabled={deleteLoading}
                      style={{
                        width: '42px',
                        height: '42px',
                        textAlign: 'center',
                        fontSize: '18px',
                        fontWeight: '700',
                        borderRadius: '8px',
                        border: '1.5px solid var(--border-color)',
                        backgroundColor: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        outline: 'none',
                        transition: 'border-color 0.2s ease'
                      }}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (isNaN(val)) return;
                        const newOtp = [...deleteOtp];
                        newOtp[idx] = val.slice(-1);
                        setDeleteOtp(newOtp);
                        if (val && idx < 5) {
                          deleteOtpRefs.current[idx + 1]?.focus();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !deleteOtp[idx] && idx > 0) {
                          deleteOtpRefs.current[idx - 1]?.focus();
                        }
                      }}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                  <span style={{ fontSize: '12px', color: deleteTimer > 0 ? 'var(--text-secondary)' : '#dc2626' }}>
                    {deleteTimer > 0 ? (
                      <>Expires in: <strong style={{ color: 'var(--accent-color)' }}>{Math.floor(deleteTimer / 60)}:{(deleteTimer % 60).toString().padStart(2, '0')}</strong></>
                    ) : (
                      "Code expired"
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendDeleteOtp}
                    disabled={deleteLoading || deleteTimer > 540} // limit resend to once every minute
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'var(--accent-color)',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      padding: '4px 0',
                      textDecoration: 'underline'
                    }}
                  >
                    Resend Code
                  </button>
                </div>
              </div>
            </div>

            <div className="cc-modal-footer" style={{ padding: '16px 20px', gap: '12px', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#fafbfd', borderTop: '1px solid var(--border-color)' }}>
              <button 
                type="button"
                className="btn-secondary" 
                onClick={() => { if (!deleteLoading) setShowDeleteConfirm(false); }}
                disabled={deleteLoading}
                style={{ padding: '8px 16px' }}
              >
                Cancel
              </button>
              <button 
                type="button"
                className="pill-btn active" 
                style={{ 
                  padding: '8px 16px', 
                  borderRadius: 'var(--radius-md)', 
                  backgroundColor: '#dc2626', 
                  borderColor: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }} 
                onClick={handleConfirmDeleteAccount}
                disabled={deleteLoading || deleteOtp.join('').length !== 6}
              >
                {deleteLoading ? (
                  <>
                    <div className="cc-btn-spinner" style={{ borderLeftColor: 'transparent' }}></div>
                    Deleting...
                  </>
                ) : (
                  'Delete Account'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileModal;
