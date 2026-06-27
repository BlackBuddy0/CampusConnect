import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { api } from '../services/api';
import '../styles/Auth.css';

const Auth = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [step, setStep] = useState('input'); // 'input' | 'otp' | 'success'
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Custom onboarding and signup states
  const [signupRole, setSignupRole] = useState('student'); // 'student' | 'faculty'
  const [studentMethod, setStudentMethod] = useState('official'); // 'official' | 'personal'
  const [scholarNo, setScholarNo] = useState('');
  const [department, setDepartment] = useState('');
  const [signupResult, setSignupResult] = useState(null); // stores { user, token } temporarily on signup success

  // UI Helper states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP states
  const [otpVal, setOtpVal] = useState(['', '', '', '', '', '']);
  const otpInputsRef = useRef([]);
  const [timer, setTimer] = useState(0);
  
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'success'|'error'|'info', message: '' }

  // Mobile layout detection
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const successMsg = localStorage.getItem('authSuccessAlert');
    if (successMsg) {
      setAlert({ type: 'success', message: successMsg });
      localStorage.removeItem('authSuccessAlert');
    }
  }, []);

  // Animation state matching layout variations
  const [animationState, setAnimationState] = useState('login');

  const handleToggleMode = (targetMode) => {
    if (isLoading) return;
    if (isMobile) {
      setMode(targetMode);
      setStep('input');
      resetAll();
      setAnimationState(targetMode);
    } else {
      const coverState = targetMode === 'signup' ? 'covering-to-signup' : 'covering-to-login';
      setAnimationState(coverState);
      setTimeout(() => {
        setMode(targetMode);
        setStep('input');
        resetAll();
        setAnimationState(targetMode);
      }, 500); // Swaps states at the exact 500ms midpoint of the expansion transition
    }
  };

  // Auto-detect role from email structure
  const getAuthDetails = (inputEmail) => {
    const trimmedEmail = inputEmail.trim().toLowerCase();
    const parts = trimmedEmail.split('@');
    if (parts.length !== 2) return null;
    
    const [prefix, domain] = parts;
    const isOfficialDomain = domain === 'iiitbhopal.ac.in';
    const isStudent = !isOfficialDomain || /^\d/.test(prefix);
    
    return {
      isStudent,
      role: isStudent ? 'student' : 'faculty',
      scholarNo: (isOfficialDomain && isStudent) ? prefix : null,
      domain
    };
  };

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

  const handleOtpChange = (index, value) => {
    if (isNaN(value)) return;
    const newOtpVal = [...otpVal];
    newOtpVal[index] = value.slice(-1);
    setOtpVal(newOtpVal);

    // Focus next input
    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpVal[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const startOtpTimer = () => {
    setTimer(600); // 10 minutes countdown
  };

  const resetAll = () => {
    setSignupRole('student');
    setStudentMethod('official');
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setScholarNo('');
    setDepartment('');
    setSignupResult(null);
    setOtpVal(['', '', '', '', '', '']);
    setTimer(0);
    setAlert(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const sendVerificationOTP = async (targetEmail, purpose) => {
    setIsLoading(true);
    setAlert(null);
    try {
      await api.otp.sendOTP(targetEmail, purpose);
      setAlert({ type: 'success', message: `OTP code sent to ${targetEmail}. Please verify.` });
      setStep('otp');
      startOtpTimer();
      setOtpVal(['', '', '', '', '', '']);
    } catch (err) {
      console.error('Failed to send OTP:', err.message);
      setAlert({ type: 'error', message: err.message || 'Failed to send OTP. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    // Basic password checks
    if (!password) {
      setAlert({ type: 'error', message: 'Please enter a password.' });
      return;
    }
    if (password.length < 6 || password.length > 30) {
      setAlert({ type: 'error', message: 'Password must be between 6 and 30 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    const authDetails = getAuthDetails(email);
    if (!authDetails) {
      setAlert({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }

    if (signupRole === 'student') {
      if (studentMethod === 'official') {
        if (authDetails.domain !== 'iiitbhopal.ac.in') {
          setAlert({ type: 'error', message: 'Official student email must end with @iiitbhopal.ac.in' });
          return;
        }
        if (!/^\d/.test(authDetails.scholarNo || '')) {
          setAlert({ type: 'error', message: 'Official student email must start with your scholar number.' });
          return;
        }
      } else {
        if (authDetails.domain === 'iiitbhopal.ac.in') {
          setAlert({ type: 'error', message: 'Please use the "Official Student ID" form for institute emails.' });
          return;
        }
        if (!scholarNo) {
          setAlert({ type: 'error', message: 'Scholar number is required.' });
          return;
        }
        if (!/^\d/.test(scholarNo.trim())) {
          setAlert({ type: 'error', message: 'Scholar number must start with a digit.' });
          return;
        }
      }
    } else if (signupRole === 'faculty') {
      if (authDetails.domain !== 'iiitbhopal.ac.in') {
        setAlert({ type: 'error', message: 'Faculty email must end with @iiitbhopal.ac.in' });
        return;
      }
      if (/^\d/.test(email.split('@')[0])) {
        setAlert({ type: 'error', message: 'Faculty email must not start with a digit.' });
        return;
      }
      if (!department) {
        setAlert({ type: 'error', message: 'Department is required.' });
        return;
      }
    }

    // All validations pass, send OTP
    await sendVerificationOTP(email.trim().toLowerCase(), 'Sign Up');
  };

  const handleSendOtpClick = () => {
    setAlert(null);
    if (mode === 'forgot') {
      if (!email) {
        setAlert({ type: 'error', message: 'Please enter your email address.' });
        return;
      }
      sendVerificationOTP(email.trim().toLowerCase(), 'Password Change');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    const authDetails = getAuthDetails(email);
    if (!authDetails) {
      setAlert({ type: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    const { isStudent } = authDetails;

    if (mode === 'login') {
      if (!email || !password) {
        setAlert({ type: 'error', message: 'Please fill in all fields.' });
        return;
      }
      setIsLoading(true);
      try {
        const result = await api.auth.login(email.trim().toLowerCase(), password);
        const token = result.token;
        const user = result.data?.doc;

        if (!user) {
          throw new Error('Authentication succeeded but database returned empty user payload.');
        }

        setAlert({ type: 'success', message: `Welcome back, ${user.name}! Connecting...` });
        setTimeout(() => {
          onAuthSuccess(user, token);
        }, 1000);
      } catch (err) {
        console.error('Login failed:', err.message);
        setAlert({ type: 'error', message: err.message || 'Login failed. Please check credentials.' });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (step === 'otp') {
      const fullOtp = otpVal.join('');
      if (fullOtp.length !== 6) {
        setAlert({ type: 'error', message: 'Please enter the complete 6-digit OTP code.' });
        return;
      }

      setIsLoading(true);
      try {
        if (mode === 'signup') {
          const userData = {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
            passwordConfirm: confirmPassword,
            otp: fullOtp,
            purpose: 'Sign Up',
            ...(signupRole === 'student' && studentMethod === 'personal' ? { scholarNo: scholarNo.trim() } : {}),
            ...(signupRole === 'faculty' ? { department: department.trim() } : {})
          };
          const result = await api.auth.signup(userData, signupRole === 'student');
          const token = result.token;
          const user = result.data?.doc;

          setSignupResult({ user, token });
          setStep('success');
          setAlert(null);
        } else if (mode === 'forgot') {
          if (!password) {
            setAlert({ type: 'error', message: 'Please enter a new password.' });
            return;
          }
          if (password.length < 6 || password.length > 30) {
            setAlert({ type: 'error', message: 'Password must be between 6 and 30 characters.' });
            return;
          }
          if (password !== confirmPassword) {
            setAlert({ type: 'error', message: 'Passwords do not match.' });
            return;
          }

          await api.auth.forgotPassword(email.trim().toLowerCase(), fullOtp, password, confirmPassword);
          setAlert({ type: 'success', message: 'Password reset successful! You can now log in.' });
          
          setTimeout(() => {
            resetAll();
            setMode('login');
            setStep('input');
            setAnimationState('login');
          }, 2000);
        }
      } catch (err) {
        console.error('OTP Verification failed:', err.message);
        setAlert({ type: 'error', message: err.message || 'Verification failed. Please check the OTP.' });
      } finally {
        setIsLoading(false);
      }
    }
  };

  const renderPasswordHelper = () => {
    return (
      <div className="password-helper-text">
        Password must be between 6 and 30 characters.
      </div>
    );
  };

  // Welcome Panel Layout motion variants
  const welcomeVariants = {
    login: {
      left: 0,
      width: '50%',
      zIndex: 5,
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    forgot: {
      left: 0,
      width: '50%',
      zIndex: 5,
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    'covering-to-signup': {
      left: 0,
      width: '100%',
      zIndex: 10,
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    signup: {
      left: '50%',
      width: '50%',
      zIndex: 5,
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    'covering-to-login': {
      left: 0,
      width: '100%',
      zIndex: 10,
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    }
  };

  // Form Panel Layout motion variants
  const formVariants = {
    login: {
      left: '50%',
      width: '50%',
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    forgot: {
      left: '50%',
      width: '50%',
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    'covering-to-signup': {
      left: '50%',
      width: '50%',
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    signup: {
      left: 0,
      width: '50%',
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    },
    'covering-to-login': {
      left: 0,
      width: '50%',
      transition: { duration: 0.5, ease: [0.76, 0, 0.24, 1] }
    }
  };

  // Welcome Content text fade variants
  const contentVariants = {
    login: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 }
    },
    forgot: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3 }
    },
    'covering-to-signup': {
      opacity: 0,
      y: -10,
      transition: { duration: 0.2 }
    },
    signup: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3, delay: 0.1 }
    },
    'covering-to-login': {
      opacity: 0,
      y: -10,
      transition: { duration: 0.2 }
    }
  };

  return (
    <div className="auth-wrapper">
      <div className={`auth-split-container ${mode}-mode ${step}-step`}>
        
        {/* Welcome Panel */}
        <motion.div 
          className="welcome-panel"
          variants={welcomeVariants}
          animate={isMobile ? 'static' : animationState}
        >
          <motion.div 
            className="welcome-content"
            variants={contentVariants}
            animate={isMobile ? 'static' : animationState}
          >
            <h1 className="welcome-logo">CampusConnect</h1>
            <p className="welcome-subtitle">Welcome to CampusConnect</p>
            
            <div className="welcome-toggle-section">
              <p className="toggle-text">
                {mode === 'login' ? (
                  <>
                    Don't have an account?{" "}
                    <span 
                      className="toggle-link"
                      onClick={() => handleToggleMode('signup')}
                    >
                      Sign Up
                    </span>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <span 
                      className="toggle-link"
                      onClick={() => handleToggleMode('login')}
                    >
                      Login
                    </span>
                  </>
                )}
              </p>
            </div>
          </motion.div>
        </motion.div>

        {/* Form Panel */}
        <motion.div 
          className="form-panel"
          variants={formVariants}
          animate={isMobile ? 'static' : animationState}
        >
          <div className="form-content">
            
            {/* Status Alerts */}
            {alert && (
              <div className={`auth-alert ${alert.type}`}>
                <span className="alert-icon">
                  {alert.type === 'error' ? '⚠️' : alert.type === 'success' ? '✅' : 'ℹ️'}
                </span>
                <div className="alert-message">{alert.message}</div>
              </div>
            )}

            {/* Step-based renders */}
            {step === 'success' ? (
              /* Success Onboarding Complete Screen */
              <div className="success-step-view fade-in-slide">
                <div className="success-icon-animation">
                  <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                    <circle className="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
                    <path className="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
                  </svg>
                </div>
                
                <div className="auth-header" style={{ marginTop: '16px', textAlign: 'center' }}>
                  <span className="success-badge">
                    {signupRole === 'student' ? '🎓 Registered Student' : '👩‍🏫 Registered Faculty'}
                  </span>
                  <h2>You're all set!</h2>
                  <p className="auth-subtitle">
                    Your account has been verified successfully. Welcome to CampusHub.
                  </p>
                </div>

                <button 
                  type="button" 
                  className="auth-btn" 
                  style={{ width: '100%', marginTop: '24px' }}
                  onClick={() => onAuthSuccess(signupResult.user, signupResult.token)}
                >
                  Continue to Dashboard
                </button>
              </div>
            ) : step === 'otp' ? (
              /* OTP verification view */
              <div className="otp-step-view fade-in-slide">
                <div className="auth-header">
                  <h2>Verify your email</h2>
                  <p className="auth-subtitle">
                    We sent a code to <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form" style={{ marginTop: '24px' }}>
                  <div className="otp-digit-inputs">
                    {otpVal.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => (otpInputsRef.current[idx] = el)}
                        type="text"
                        maxLength={1}
                        className="otp-digit-input"
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        disabled={isLoading}
                      />
                    ))}
                  </div>

                  <div className="otp-timer-text">
                    {timer > 0 ? (
                      <span>Code expires in: <strong style={{ color: 'var(--accent-color)' }}>{formatTime(timer)}</strong></span>
                    ) : (
                      <span style={{ color: '#ef4444', fontWeight: 'bold' }}>OTP code expired</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="auth-btn btn-secondary-outline"
                      style={{ flex: 1 }}
                      onClick={() => {
                        const purpose = mode === 'signup' ? 'Sign Up' : 'Password Change';
                        sendVerificationOTP(email.trim().toLowerCase(), purpose);
                      }}
                      disabled={isLoading || timer > 0}
                    >
                      Resend Code
                    </button>
                    <button
                      type="button"
                      className="auth-btn btn-secondary-outline"
                      style={{ flex: 1 }}
                      onClick={() => {
                        setStep('input');
                        setAlert(null);
                      }}
                      disabled={isLoading}
                    >
                      Change Details
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="auth-btn"
                    style={{ width: '100%', marginTop: '16px' }}
                    disabled={isLoading || (timer === 0 && otpVal.join('').length !== 6)}
                  >
                    {isLoading ? (
                      <>
                        <div className="auth-spinner"></div>
                        Verifying...
                      </>
                    ) : (
                      'Verify & Complete'
                    )}
                  </button>
                </form>
              </div>
            ) : mode === 'login' ? (
              /* LOGIN VIEW */
              <div className="login-view fade-in-slide">
                <div className="auth-header">
                  <h2>Sign In</h2>
                  <p className="auth-subtitle">Enter your credentials to access your portal</p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form" style={{ marginTop: '24px' }}>
                  <div className="input-group floating">
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">✉️</span>
                      <input 
                        type="email" 
                        id="login-email"
                        placeholder=" "
                        className="auth-input"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={isLoading}
                        required
                      />
                      <label htmlFor="login-email" className="floating-label">Email Address</label>
                    </div>
                  </div>

                  <div className="input-group floating">
                    <div className="auth-input-wrapper">
                      <span className="auth-input-icon">🔒</span>
                      <input 
                        type={showPassword ? 'text' : 'password'} 
                        id="login-password"
                        placeholder=" "
                        className="auth-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        required
                      />
                      <label htmlFor="login-password" className="floating-label">Password</label>
                      <button 
                        type="button" 
                        className="password-toggle-btn"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={isLoading}
                      >
                        {showPassword ? '👁️' : '🙈'}
                      </button>
                    </div>
                  </div>

                  {renderPasswordHelper()}

                  <div className="auth-link-container">
                    <span 
                      className="auth-link" 
                      onClick={() => { setMode('forgot'); setStep('input'); setAlert(null); setAnimationState('forgot'); }}
                    >
                      Forgot Password?
                    </span>
                  </div>

                  <button 
                    type="submit" 
                    className="auth-btn"
                    disabled={isLoading}
                    style={{ marginTop: '8px' }}
                  >
                    {isLoading ? (
                      <>
                        <div className="auth-spinner"></div>
                        Authenticating...
                      </>
                    ) : (
                      'Login'
                    )}
                  </button>
                </form>
              </div>
            ) : mode === 'signup' ? (
              /* SIGNUP VIEW */
              <div className="signup-view fade-in-slide">
                <div className="auth-header">
                  <h2>Create Account</h2>
                  <p className="auth-subtitle">Sign up to get started with CampusHub</p>
                </div>

                {/* Tabs for Student and Faculty */}
                <div className="signup-tabs" style={{ marginTop: '20px' }}>
                  <button 
                    type="button"
                    className={`signup-tab ${signupRole === 'student' ? 'active' : ''}`}
                    onClick={() => { setSignupRole('student'); setAlert(null); }}
                  >
                    Student
                  </button>
                  <button 
                    type="button"
                    className={`signup-tab ${signupRole === 'faculty' ? 'active' : ''}`}
                    onClick={() => { setSignupRole('faculty'); setAlert(null); }}
                  >
                    Faculty
                  </button>
                </div>

                {signupRole === 'student' ? (
                  /* STUDENT SIGNUP WITH SLIDER PANES */
                  <div className="student-slider-wrapper" style={{ overflow: 'hidden', width: '100%', marginTop: '8px' }}>
                    <div className={`student-slider ${studentMethod === 'personal' ? 'slide-active' : ''}`}>
                      
                      {/* Pane 1: Official Student Email Signup */}
                      <div className="student-pane official-pane">
                        <form onSubmit={handleSignupSubmit} className="auth-form">
                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">👤</span>
                              <input 
                                type="text" 
                                id="student-name-off"
                                placeholder=" "
                                className="auth-input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'official'}
                              />
                              <label htmlFor="student-name-off" className="floating-label">Full Name</label>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">✉️</span>
                              <input 
                                type="email" 
                                id="student-email-off"
                                placeholder=" "
                                className="auth-input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'official'}
                              />
                              <label htmlFor="student-email-off" className="floating-label">24u0XXXXX@iiitbhopal.ac.in</label>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">🔒</span>
                              <input 
                                type={showPassword ? 'text' : 'password'} 
                                id="student-password-off"
                                placeholder=" "
                                className="auth-input"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'official'}
                              />
                              <label htmlFor="student-password-off" className="floating-label">Password</label>
                              <button 
                                type="button" 
                                className="password-toggle-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                disabled={isLoading}
                              >
                                {showPassword ? '👁️' : '🙈'}
                              </button>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">🔒</span>
                              <input 
                                type={showConfirmPassword ? 'text' : 'password'} 
                                id="student-confirmpass-off"
                                placeholder=" "
                                className="auth-input"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'official'}
                              />
                              <label htmlFor="student-confirmpass-off" className="floating-label">Confirm Password</label>
                              <button 
                                type="button" 
                                className="password-toggle-btn"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                disabled={isLoading}
                              >
                                {showConfirmPassword ? '👁️' : '🙈'}
                              </button>
                            </div>
                          </div>

                          {renderPasswordHelper()}

                          <div className="auth-link-container" style={{ justifyContent: 'center', margin: '6px 0 2px 0' }}>
                            <span 
                              className="auth-link" 
                              onClick={() => { setStudentMethod('personal'); setAlert(null); }}
                            >
                              Don't have a Student ID?
                            </span>
                          </div>

                          <button 
                            type="submit" 
                            className="auth-btn"
                            disabled={isLoading || !name.trim() || !email.trim() || password.length < 6 || password.length > 30 || password !== confirmPassword}
                            style={{ marginTop: '4px' }}
                          >
                            {isLoading ? (
                              <>
                                <div className="auth-spinner"></div>
                                Registering...
                              </>
                            ) : (
                              'Sign Up'
                            )}
                          </button>
                        </form>
                      </div>

                      {/* Pane 2: Personal Student Email Signup */}
                      <div className="student-pane personal-pane">
                        <form onSubmit={handleSignupSubmit} className="auth-form">
                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">👤</span>
                              <input 
                                type="text" 
                                id="student-name-pers"
                                placeholder=" "
                                className="auth-input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'personal'}
                              />
                              <label htmlFor="student-name-pers" className="floating-label">Full Name</label>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">✉️</span>
                              <input 
                                type="email" 
                                id="student-email-pers"
                                placeholder=" "
                                className="auth-input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'personal'}
                              />
                              <label htmlFor="student-email-pers" className="floating-label">Personal Email Address</label>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">🔢</span>
                              <input 
                                type="text" 
                                id="student-scholarno"
                                placeholder=" "
                                className="auth-input"
                                value={scholarNo}
                                onChange={(e) => setScholarNo(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'personal'}
                              />
                              <label htmlFor="student-scholarno" className="floating-label">Scholar Number</label>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">🔒</span>
                              <input 
                                type={showPassword ? 'text' : 'password'} 
                                id="student-password-pers"
                                placeholder=" "
                                className="auth-input"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'personal'}
                              />
                              <label htmlFor="student-password-pers" className="floating-label">Password</label>
                              <button 
                                type="button" 
                                className="password-toggle-btn"
                                onClick={() => setShowPassword(!showPassword)}
                                disabled={isLoading}
                              >
                                {showPassword ? '👁️' : '🙈'}
                              </button>
                            </div>
                          </div>

                          <div className="input-group floating">
                            <div className="auth-input-wrapper">
                              <span className="auth-input-icon">🔒</span>
                              <input 
                                type={showConfirmPassword ? 'text' : 'password'} 
                                id="student-confirmpass-pers"
                                placeholder=" "
                                className="auth-input"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                                required={signupRole === 'student' && studentMethod === 'personal'}
                              />
                              <label htmlFor="student-confirmpass-pers" className="floating-label">Confirm Password</label>
                              <button 
                                type="button" 
                                className="password-toggle-btn"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                disabled={isLoading}
                              >
                                {showConfirmPassword ? '👁️' : '🙈'}
                              </button>
                            </div>
                          </div>

                          {renderPasswordHelper()}

                          <div className="yellow-info-box">
                            <span className="info-box-icon">⚠️</span>
                            <span className="info-box-text">
                              Later Update your Student ID to get verified
                            </span>
                          </div>

                          <div className="auth-link-container" style={{ justifyContent: 'center', margin: '6px 0 2px 0' }}>
                            <span 
                              className="auth-link" 
                              onClick={() => { setStudentMethod('official'); setAlert(null); }}
                            >
                              Already have a Student ID?
                            </span>
                          </div>

                          <button 
                            type="submit" 
                            className="auth-btn"
                            disabled={isLoading || !name.trim() || !email.trim() || !scholarNo.trim() || password.length < 6 || password.length > 30 || password !== confirmPassword}
                            style={{ marginTop: '4px' }}
                          >
                            {isLoading ? (
                              <>
                                <div className="auth-spinner"></div>
                                Registering...
                              </>
                            ) : (
                              'Sign Up'
                            )}
                          </button>
                        </form>
                      </div>

                    </div>
                  </div>
                ) : (
                  /* FACULTY SIGNUP FORM */
                  <form onSubmit={handleSignupSubmit} className="auth-form" style={{ marginTop: '16px' }}>
                    <div className="input-group floating">
                      <div className="auth-input-wrapper">
                        <span className="auth-input-icon">👤</span>
                        <input 
                          type="text" 
                          id="faculty-name"
                          placeholder=" "
                          className="auth-input"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          disabled={isLoading}
                          required={signupRole === 'faculty'}
                        />
                        <label htmlFor="faculty-name" className="floating-label">Full Name</label>
                      </div>
                    </div>

                    <div className="input-group floating">
                      <div className="auth-input-wrapper">
                        <span className="auth-input-icon">✉️</span>
                        <input 
                          type="email" 
                          id="faculty-email"
                          placeholder=" "
                          className="auth-input"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={isLoading}
                          required={signupRole === 'faculty'}
                        />
                        <label htmlFor="faculty-email" className="floating-label">Faculty Official Email</label>
                      </div>
                    </div>

                    <div className="input-group floating">
                      <div className="auth-input-wrapper">
                        <span className="auth-input-icon">🏢</span>
                        <select 
                          id="faculty-dept"
                          className="auth-input"
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          disabled={isLoading}
                          required={signupRole === 'faculty'}
                          style={{ appearance: 'none', WebkitAppearance: 'none', paddingRight: '30px' }}
                        >
                          <option value="" disabled></option>
                          <option value="Electronics & Communication Engineering">Electronics & Communication Engineering</option>
                          <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                          <option value="Information Technology">Information Technology</option>
                          <option value="Physics">Physics</option>
                          <option value="Mathematics">Mathematics</option>
                        </select>
                        <label htmlFor="faculty-dept" className={`floating-label ${department ? 'float-active' : ''}`}>Department</label>
                        <span style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', fontSize: '10px', color: 'var(--text-secondary)' }}>▼</span>
                      </div>
                    </div>

                    <div className="input-group floating">
                      <div className="auth-input-wrapper">
                        <span className="auth-input-icon">🔒</span>
                        <input 
                          type={showPassword ? 'text' : 'password'} 
                          id="faculty-password"
                          placeholder=" "
                          className="auth-input"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          disabled={isLoading}
                          required={signupRole === 'faculty'}
                        />
                        <label htmlFor="faculty-password" className="floating-label">Password</label>
                        <button 
                          type="button" 
                          className="password-toggle-btn"
                          onClick={() => setShowPassword(!showPassword)}
                          disabled={isLoading}
                        >
                          {showPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>

                    <div className="input-group floating">
                      <div className="auth-input-wrapper">
                        <span className="auth-input-icon">🔒</span>
                        <input 
                          type={showConfirmPassword ? 'text' : 'password'} 
                          id="faculty-confirmpass"
                          placeholder=" "
                          className="auth-input"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          disabled={isLoading}
                          required={signupRole === 'faculty'}
                        />
                        <label htmlFor="faculty-confirmpass" className="floating-label">Confirm Password</label>
                        <button 
                          type="button" 
                          className="password-toggle-btn"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          disabled={isLoading}
                        >
                          {showConfirmPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>

                    {renderPasswordHelper()}

                    <button 
                      type="submit" 
                      className="auth-btn"
                      disabled={isLoading || !name.trim() || !email.trim() || !department.trim() || password.length < 6 || password.length > 30 || password !== confirmPassword}
                      style={{ marginTop: '8px' }}
                    >
                      {isLoading ? (
                        <>
                          <div className="auth-spinner"></div>
                          Registering...
                        </>
                      ) : (
                        'Sign Up'
                      )}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              /* FORGOT PASSWORD VIEW */
              <div className="forgot-view fade-in-slide">
                <div className="auth-header">
                  <h2>Reset Password</h2>
                  <p className="auth-subtitle">
                    {step === 'input' ? 'Enter your email to request password reset code' : 
                     'Enter verification code and choose new password'}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form" style={{ marginTop: '24px' }}>
                  {step === 'input' && (
                    <>
                      <div className="input-group floating">
                        <div className="auth-input-wrapper">
                          <span className="auth-input-icon">✉️</span>
                          <input 
                            type="email" 
                            id="forgot-email"
                            placeholder=" "
                            className="auth-input"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isLoading}
                            required
                          />
                          <label htmlFor="forgot-email" className="floating-label">Email Address</label>
                        </div>
                      </div>

                      <div className="auth-link-container">
                        <span 
                          className="auth-link" 
                          onClick={() => { setMode('login'); setStep('input'); setAlert(null); setAnimationState('login'); }}
                        >
                          ← Back to Login
                        </span>
                      </div>

                      <button 
                        type="button" 
                        className="auth-btn"
                        onClick={handleSendOtpClick}
                        disabled={isLoading || !email.trim()}
                        style={{ marginTop: '8px' }}
                      >
                        {isLoading ? (
                          <>
                            <div className="auth-spinner"></div>
                            Sending OTP...
                          </>
                        ) : (
                          'Send OTP'
                        )}
                      </button>
                    </>
                  )}

                  {step === 'otp' && (
                    <div className="otp-container">
                      <div className="input-group" style={{ width: '100%' }}>
                        <label className="input-label" style={{ textAlign: 'center', marginBottom: '8px', display: 'block', fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>
                          Verification Code
                        </label>
                        <div className="otp-digit-inputs">
                          {otpVal.map((digit, idx) => (
                            <input
                              key={idx}
                              ref={(el) => (otpInputsRef.current[idx] = el)}
                              type="text"
                              maxLength={1}
                              className="otp-digit-input"
                              value={digit}
                              onChange={(e) => handleOtpChange(idx, e.target.value)}
                              onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                              disabled={isLoading}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="input-group floating" style={{ width: '100%' }}>
                        <div className="auth-input-wrapper">
                          <span className="auth-input-icon">🔒</span>
                          <input 
                            type={showPassword ? 'text' : 'password'} 
                            id="forgot-password"
                            placeholder=" "
                            className="auth-input"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isLoading}
                            required
                          />
                          <label htmlFor="forgot-password" className="floating-label">New Password</label>
                          <button 
                            type="button" 
                            className="password-toggle-btn"
                            onClick={() => setShowPassword(!showPassword)}
                            disabled={isLoading}
                          >
                            {showPassword ? '👁️' : '🙈'}
                          </button>
                        </div>
                      </div>

                      <div className="input-group floating" style={{ width: '100%' }}>
                        <div className="auth-input-wrapper">
                          <span className="auth-input-icon">🔒</span>
                          <input 
                            type={showConfirmPassword ? 'text' : 'password'} 
                            id="forgot-confirmpass"
                            placeholder=" "
                            className="auth-input"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={isLoading}
                            required
                          />
                          <label htmlFor="forgot-confirmpass" className="floating-label">Confirm New Password</label>
                          <button 
                            type="button" 
                            className="password-toggle-btn"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            disabled={isLoading}
                          >
                            {showConfirmPassword ? '👁️' : '🙈'}
                          </button>
                        </div>
                      </div>

                      {renderPasswordHelper()}

                      <div className="otp-timer-text">
                        {timer > 0 ? (
                          `Code expires in: ${formatTime(timer)}`
                        ) : (
                          <span style={{ color: '#ef4444' }}>OTP code expired</span>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
                        <button
                          type="button"
                          className="otp-resend-btn"
                          onClick={() => {
                            const purpose = 'Password Change';
                            sendVerificationOTP(email.trim().toLowerCase(), purpose);
                          }}
                          disabled={isLoading || timer > 0}
                          style={{ flex: 1 }}
                        >
                          Resend OTP
                        </button>
                        <button
                          type="button"
                          className="otp-resend-btn"
                          style={{ flex: 1 }}
                          onClick={() => {
                            setStep('input');
                            setAlert(null);
                          }}
                          disabled={isLoading}
                        >
                          Change Details
                        </button>
                      </div>

                      <button 
                        type="submit" 
                        className="auth-btn"
                        style={{ width: '100%', marginTop: '12px' }}
                        disabled={isLoading || (timer === 0 && otpVal.join('').length !== 6)}
                      >
                        {isLoading ? (
                          <>
                            <div className="auth-spinner"></div>
                            Verifying...
                          </>
                        ) : (
                          'Verify & Submit'
                        )}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

          </div>
        </motion.div>
        
      </div>
    </div>
  );
};

export default Auth;
