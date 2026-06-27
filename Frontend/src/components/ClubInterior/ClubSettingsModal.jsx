import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';

const ClubSettingsModal = ({ 
  isOpen, 
  onClose, 
  club, 
  currentUser, 
  advisors = [], 
  onDeleteSuccess 
}) => {
  const [selectedAdvisorEmail, setSelectedAdvisorEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVal, setOtpVal] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  
  const otpInputsRef = useRef([]);

  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  // Determine user context on mount
  const currentUserId = currentUser?._id || currentUser?.id;
  const isFacultyAdvisor = currentUser?.role === 'faculty' && advisors.some(adv => adv.id?.toString() === currentUserId?.toString());

  // Default to faculty email if advisor is logged in
  useEffect(() => {
    if (isFacultyAdvisor && currentUser?.email) {
      setSelectedAdvisorEmail(currentUser.email);
    }
  }, [isFacultyAdvisor, currentUser]);

  if (!isOpen) return null;

  const handleSendOTP = async () => {
    setErrorMessage('');
    if (!selectedAdvisorEmail) {
      setErrorMessage('Please select a Faculty Advisor to verify this action.');
      return;
    }

    setIsLoading(true);
    try {
      await api.otp.sendOTP(selectedAdvisorEmail.trim().toLowerCase(), 'Delete Club');
      setTimer(600); // 10 minutes
      setOtpVal(['', '', '', '', '', '']);
      setOtpSent(true);
    } catch (err) {
      console.error('Failed to send OTP to advisor:', err);
      setErrorMessage(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    setErrorMessage('');
    const fullOtp = otpVal.join('');
    if (fullOtp.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit OTP code.');
      return;
    }

    setIsLoading(true);
    try {
      await api.clubs.deleteClub(club._id, selectedAdvisorEmail.trim().toLowerCase(), fullOtp);
      setIsLoading(false);
      onClose();
      if (onDeleteSuccess) {
        onDeleteSuccess();
      }
    } catch (err) {
      console.error('Club deletion failed:', err);
      setErrorMessage(err.message || 'Verification failed. Please check the OTP or permission.');
      setIsLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtpVal = [...otpVal];
    newOtpVal[index] = value.slice(-1);
    setOtpVal(newOtpVal);

    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpVal[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="ci-modal-overlay" onClick={onClose}>
      <div className="ci-modal-container" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
        <div className="ci-modal-header">
          <h3>Club Settings & Management</h3>
          <button className="ci-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="ci-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {errorMessage && (
            <div style={{ padding: '10px 14px', backgroundColor: '#fef2f2', borderRadius: '8px', border: '1px solid #fecaca', color: '#dc2626', fontSize: '13px' }}>
              ⚠️ {errorMessage}
            </div>
          )}

          {/* Club Info Summary */}
          <div style={{ backgroundColor: 'var(--bg-hover)', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Club Identity</span>
            <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>
              {club?.name}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Category: {club?.type || 'Technical'}
            </div>
          </div>

          {!showDeleteConfirm ? (
            /* Main Settings Menu */
            <div>
              {/* Danger Zone Section */}
              <div style={{ border: '1px solid #fca5a5', backgroundColor: '#fff5f5', borderRadius: '8px', padding: '16px', marginTop: '8px' }}>
                <h4 style={{ color: '#b91c1c', fontSize: '13.5px', fontWeight: '700', margin: '0 0 6px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Danger Zone
                </h4>
                <p style={{ color: '#7f1d1d', fontSize: '12.5px', margin: '0 0 14px 0', lineHeight: '1.4' }}>
                  Deleting the club is a permanent action. This will remove the club workspace, all messages, file shares, and registry records.
                </p>
                <button
                  type="button"
                  className="ci-btn"
                  onClick={() => setShowDeleteConfirm(true)}
                  style={{
                    backgroundColor: '#dc2626',
                    color: 'white',
                    borderColor: '#dc2626',
                    width: '100%',
                    justifyContent: 'center',
                    fontWeight: '600',
                    fontSize: '13px',
                    padding: '10px'
                  }}
                >
                  🗑️ Delete Club
                </button>
              </div>
            </div>
          ) : (
            /* Delete Confirmation & OTP Flow */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ borderLeft: '4px solid #dc2626', paddingLeft: '12px' }}>
                <h4 style={{ color: '#dc2626', fontSize: '14px', fontWeight: '700', margin: '0 0 4px 0' }}>Delete Club Confirmation</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0, lineHeight: '1.4' }}>
                  This action permanently deletes the club and all associated messages.
                </p>
              </div>

              {!otpSent ? (
                /* Step 1: Select Advisor & Send OTP */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {isFacultyAdvisor ? (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                        Verification Advisor Email
                      </label>
                      <input 
                        type="text" 
                        className="ci-form-input" 
                        value={selectedAdvisorEmail} 
                        disabled 
                        style={{ width: '100%', backgroundColor: '#f1f5f9' }}
                      />
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                        OTP code will be sent to your registered advisor email.
                      </span>
                    </div>
                  ) : (
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                        Select verification advisor
                      </label>
                      <select 
                        className="ci-type-select" 
                        value={selectedAdvisorEmail} 
                        onChange={(e) => {
                          setSelectedAdvisorEmail(e.target.value);
                          setErrorMessage('');
                        }}
                        style={{ width: '100%', padding: '10px 14px', fontSize: '13px' }}
                      >
                        <option value="">-- Select Advisor to verify deletion --</option>
                        {advisors.map(adv => (
                          <option key={adv.id || adv.email} value={adv.email}>{adv.name} ({adv.email})</option>
                        ))}
                      </select>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                        To delete a student club, one of its assigned faculty advisors must verify the request via email OTP.
                      </span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button 
                      type="button" 
                      className="ci-btn ci-btn-secondary" 
                      style={{ flex: 1 }}
                      onClick={() => setShowDeleteConfirm(false)}
                      disabled={isLoading}
                    >
                      Back
                    </button>
                    <button 
                      type="button" 
                      className="ci-btn"
                      onClick={handleSendOTP}
                      disabled={isLoading || !selectedAdvisorEmail}
                      style={{ 
                        flex: 1, 
                        backgroundColor: '#dc2626', 
                        color: 'white', 
                        borderColor: '#dc2626' 
                      }}
                    >
                      {isLoading ? 'Sending...' : 'Send OTP Code'}
                    </button>
                  </div>
                </div>
              ) : (
                /* Step 2: Input OTP & Submit */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                      Enter Verification Code
                    </label>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 12px 0' }}>
                      A verification OTP was sent to <strong>{selectedAdvisorEmail}</strong>.
                    </p>

                    {/* 6-digit OTP Inputs */}
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', margin: '12px 0' }}>
                      {otpVal.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => (otpInputsRef.current[idx] = el)}
                          type="text"
                          maxLength={1}
                          disabled={isLoading}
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
                            outline: 'none'
                          }}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        />
                      ))}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
                      <span style={{ fontSize: '12px', color: timer > 0 ? 'var(--text-secondary)' : '#ef4444' }}>
                        {timer > 0 ? (
                          <>Expires in: <strong style={{ color: 'var(--accent-color)' }}>{formatTime(timer)}</strong></>
                        ) : (
                          "Code expired"
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={handleSendOTP}
                        disabled={isLoading || timer > 540}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: 'var(--accent-color)',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        Resend Code
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button 
                      type="button" 
                      className="ci-btn ci-btn-secondary" 
                      style={{ flex: 1 }}
                      onClick={() => setOtpSent(false)}
                      disabled={isLoading}
                    >
                      Change Advisor
                    </button>
                    <button 
                      type="button" 
                      className="ci-btn"
                      onClick={handleConfirmDelete}
                      disabled={isLoading || otpVal.join('').length !== 6}
                      style={{ 
                        flex: 1, 
                        backgroundColor: '#dc2626', 
                        color: 'white', 
                        borderColor: '#dc2626',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      {isLoading ? (
                        <>
                          <div className="cc-btn-spinner" style={{ borderLeftColor: 'transparent' }}></div>
                          Deleting...
                        </>
                      ) : (
                        'Delete Club'
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

        <div className="ci-modal-footer">
          <button 
            className="ci-btn ci-btn-secondary" 
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClubSettingsModal;
