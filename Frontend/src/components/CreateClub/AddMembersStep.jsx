import React, { useRef } from 'react';

const AddMembersStep = ({
  advisorEmail,
  otpVal,
  setOtpVal,
  timer,
  formatTime,
  onResendOTP
}) => {
  const otpInputsRef = useRef([]);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
      <div className="cc-form-group" style={{ width: '100%' }}>
        <label style={{ textAlign: 'center', marginBottom: '8px', display: 'block', fontWeight: '600' }}>
          Advisor OTP Verification
        </label>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', display: 'block', marginBottom: '16px', lineHeight: '1.4' }}>
          We sent a verification code to <strong>{advisorEmail}</strong>. Please ask them to share the code to verify your club request.
        </span>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
          {otpVal.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => (otpInputsRef.current[idx] = el)}
              type="text"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(idx, e.target.value)}
              onKeyDown={(e) => handleOtpKeyDown(idx, e)}
              style={{
                width: '44px',
                height: '48px',
                textAlign: 'center',
                fontSize: '22px',
                fontWeight: '700',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                color: 'var(--text-primary)'
              }}
            />
          ))}
        </div>
      </div>

      <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)' }}>
        {timer > 0 ? (
          `Code expires in: ${formatTime(timer)}`
        ) : (
          <span style={{ color: '#ef4444' }}>OTP code expired</span>
        )}
      </div>

      <button
        type="button"
        onClick={onResendOTP}
        disabled={timer > 0}
        style={{
          background: 'none',
          border: 'none',
          color: timer > 0 ? 'var(--text-secondary)' : 'var(--accent-color)',
          fontSize: '13px',
          fontWeight: '600',
          cursor: timer > 0 ? 'not-allowed' : 'pointer',
          padding: '6px 12px'
        }}
      >
        Resend Verification OTP
      </button>
    </div>
  );
};

export default AddMembersStep;
