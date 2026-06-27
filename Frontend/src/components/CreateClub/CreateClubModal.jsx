import React, { useState, useEffect } from 'react';
import ClubCreationStepper from './ClubCreationStepper';
import ClubBasicInfoStep from './ClubBasicInfoStep';
import AddMembersStep from './AddMembersStep';
import { api } from '../../services/api';
import '../../styles/CreateClub.css';

const CreateClubModal = ({ isOpen, onClose, onSuccess, currentUser, students = [], faculty = [], onRefetch }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  
  // Primary Club Creation State matching schema exactly
  const [formData, setFormData] = useState({
    name: '',
    photo: '',
    description: '',
    advisorEmail: '',
    _id: ''
  });

  const [otpVal, setOtpVal] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(0);

  // Timer effect
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!isOpen) return null;

  const handleFormChange = (updatedFields) => {
    setFormData(prev => ({
      ...prev,
      ...updatedFields
    }));
    setErrorMessage('');
  };

  const handleContinue = async () => {
    setErrorMessage('');
    
    if (!formData.name.trim()) {
      setErrorMessage('Club Name is required.');
      return;
    }
    if (formData.name.trim().length < 3) {
      setErrorMessage('Club Name must be at least 3 characters.');
      return;
    }
    if (!formData.description.trim()) {
      setErrorMessage('Club Description is required.');
      return;
    }
    if (formData.description.trim().length < 10) {
      setErrorMessage('Club Description must be at least 10 characters.');
      return;
    }
    if (!formData.advisorEmail) {
      setErrorMessage('Please select a Faculty Advisor.');
      return;
    }

    setIsLoading(true);
    try {
      // Send OTP to the advisor
      await api.otp.sendOTP(formData.advisorEmail.trim().toLowerCase(), 'Club Request');
      setTimer(600); // 10 minutes
      setOtpVal(['', '', '', '', '', '']);
      setErrorMessage('');
      setCurrentStep(2);
    } catch (err) {
      console.error('Failed to send OTP to advisor:', err.message);
      setErrorMessage(err.message || 'Failed to send OTP to advisor. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep === 2) {
      setErrorMessage('');
      setCurrentStep(1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const fullOtp = otpVal.join('');
    if (fullOtp.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit OTP code.');
      return;
    }

    // Lookup advisor ID from loaded faculty directory list
    const advisor = faculty.find(f => f.email.toLowerCase() === formData.advisorEmail.toLowerCase());
    if (!advisor || !advisor._id) {
      setErrorMessage('Selected Advisor not found in faculty list. Please go back and select a valid advisor.');
      return;
    }

    setIsLoading(true);

    try {
      console.log(formData.advisorEmail);
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        photo: formData.photo || null,
        advisorEmail: formData.advisorEmail.trim().toLowerCase(),
        otp: fullOtp,
        purpose: 'Club Request'
      };

      const result = await api.clubs.createClub(payload);
      const newClub = result.data?.newClub;
      if (!newClub || !newClub._id) {
        throw new Error('Club creation returned an invalid response payload.');
      }

      // Trigger parent state synchronization
      if (onRefetch) {
        await onRefetch();
      }

      setFormData(prev => ({
        ...prev,
        _id: newClub._id
      }));

      setIsLoading(false);
      setCurrentStep(3);
    } catch (err) {
      console.error('Club creation failed:', err.message);
      setErrorMessage(err.message || 'Failed to create club. Check OTP code or club name uniqueness.');
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setErrorMessage('');
    try {
      await api.otp.sendOTP(formData.advisorEmail.trim().toLowerCase(), 'Club Request');
      setTimer(600);
      setOtpVal(['', '', '', '', '', '']);
    } catch (err) {
      console.error('Failed to resend OTP:', err.message);
      setErrorMessage(err.message || 'Failed to resend OTP. Please try again.');
    }
  };

  const handleLaunch = () => {
    onSuccess(formData._id);
  };

  const advisor = faculty.find(f => f.email.toLowerCase() === formData.advisorEmail.toLowerCase());

  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className="cc-modal-container" onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div className="cc-modal-header">
          <div className="cc-modal-title">
            <h2>Create Campus Club</h2>
            <p>Establish a registered organization workspace on CampusHub</p>
          </div>
          <button type="button" className="cc-close-btn" onClick={onClose} aria-label="Close modal">
             ✕
          </button>
        </div>

        {/* Modal Content - Switch view by current step */}
        <div className="cc-modal-content">
          
          {/* Render Stepper for Steps 1 and 2 */}
          {currentStep <= 2 && (
            <ClubCreationStepper currentStep={currentStep} />
          )}

          {/* Validation Alert */}
          {errorMessage && (
            <div className="cc-validation-message error" style={{ marginBottom: '16px', padding: '10px', backgroundColor: '#fef2f2', borderRadius: '6px', border: '1px solid #fecaca' }}>
              ⚠️ {errorMessage}
            </div>
          )}

          {currentStep === 1 && (
            <ClubBasicInfoStep 
              formData={formData} 
              onChange={handleFormChange}
              currentUser={currentUser}
              faculty={faculty}
            />
          )}

          {currentStep === 2 && (
            <AddMembersStep 
              advisorEmail={formData.advisorEmail}
              otpVal={otpVal}
              setOtpVal={setOtpVal}
              timer={timer}
              formatTime={formatTime}
              onResendOTP={handleResendOTP}
            />
          )}

          {currentStep === 3 && (
            <div className="cc-success-view">
              <span className="cc-success-icon">🎉</span>
              <h3>Club Workspace Formed!</h3>
              <p>
                Your club is successfully registered in the system. The faculty advisor has authorized your request.
              </p>

              {/* Created Club Summary Card */}
              <div className="cc-success-card">
                <div className="cc-success-row">
                  <span className="cc-success-label">Club Name</span>
                  <span className="cc-success-val">{formData.name}</span>
                </div>
                <div className="cc-success-row">
                  <span className="cc-success-label">President</span>
                  <span className="cc-success-val">{currentUser?.name} (You)</span>
                </div>
                <div className="cc-success-row">
                  <span className="cc-success-label">Faculty Advisor</span>
                  <span className="cc-success-val">
                    {advisor?.name || formData.advisorEmail} 
                    <span style={{ fontSize: '10px', color: '#059669', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '2px 6px', borderRadius: '4px', marginLeft: '6px', fontWeight: 'bold' }}>
                      ✓ VERIFIED
                    </span>
                  </span>
                </div>
              </div>

              <button 
                type="button" 
                className="pill-btn active"
                onClick={handleLaunch}
                style={{ width: '100%', padding: '14px', fontSize: '15px', fontWeight: '600' }}
              >
                Launch Club Space 🚀
              </button>
            </div>
          )}

        </div>

        {/* Modal Footer - Actions */}
        {currentStep <= 2 && (
          <div className="cc-modal-footer">
            <div>
              {currentStep === 2 && (
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={handleBack}
                  disabled={isLoading}
                >
                  ← Back
                </button>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={onClose}
                disabled={isLoading}
              >
                Cancel
              </button>
              
              {currentStep === 1 ? (
                <button 
                  type="button" 
                  className="pill-btn active" 
                  onClick={handleContinue}
                  disabled={isLoading}
                  style={{ borderRadius: 'var(--radius-md)', padding: '10px 24px' }}
                >
                  {isLoading ? 'Sending OTP...' : 'Continue →'}
                </button>
              ) : (
                <button 
                  type="button" 
                  className="pill-btn active" 
                  onClick={handleSubmit}
                  disabled={isLoading}
                  style={{ borderRadius: 'var(--radius-md)', padding: '10px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  {isLoading ? (
                    <>
                      <div className="cc-btn-spinner"></div>
                      Verifying...
                    </>
                  ) : (
                    'Verify & Create ✓'
                  )}
                </button>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CreateClubModal;
