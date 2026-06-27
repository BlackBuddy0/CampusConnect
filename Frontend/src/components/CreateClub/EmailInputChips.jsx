import React, { useState } from 'react';
import AdvisorVerificationBadge from './AdvisorVerificationBadge';

const EmailInputChips = ({ 
  type = 'student', // 'student' or 'faculty'
  placeholder = 'Type email and press Enter...',
  values = [], 
  onChange,
  presidentEmail = '',
  students = [],
  faculty = []
}) => {
  const [inputValue, setInputValue] = useState('');
  const [validationState, setValidationState] = useState(null); // { status: 'success' | 'error' | 'warning', message: '' }

  const validateEmailFormat = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const checkUserRegistry = (email) => {
    const cleanEmail = email.trim().toLowerCase();
    
    // 1. Check duplicate inside our chips list
    if (values.some(item => item.email && item.email.toLowerCase() === cleanEmail)) {
      return {
        status: 'warning',
        message: 'Duplicate email: This person has already been added.'
      };
    }

    // 2. Check if this is the president (cannot add president as advisor/member again)
    if (presidentEmail && presidentEmail.toLowerCase() === cleanEmail) {
      return {
        status: 'error',
        message: 'Conflict: This user is already assigned as the President.'
      };
    }

    // 3. Robust fallback/loading check for undefined or empty arrays
    const realDb = type === 'faculty' ? (faculty || []) : (students || []);
    if (realDb.length === 0) {
      return {
        status: 'info',
        message: '⏳ Syncing registry database from server, please wait...'
      };
    }

    // 4. Search real database list case-insensitively with safety fallbacks
    const registeredUser = realDb.find(
      item => item.email && item.email.toLowerCase() === cleanEmail
    );

    if (registeredUser) {
      return {
        status: 'success',
        user: {
          email: cleanEmail,
          name: registeredUser.name,
          detail: type === 'faculty' 
            ? (registeredUser.department || 'Faculty Advisor') 
            : `${registeredUser.branch || 'Undergraduate student'}, Scholar: ${registeredUser.scholarNo || 'N/A'}`
        },
        message: `✅ Valid user found: ${registeredUser.name} (${type === 'faculty' ? 'Faculty' : 'Student'})`
      };
    }

    // 5. User not found in actual database records
    return {
      status: 'error',
      message: `❌ User does not exist: Ensure this ${type} email is registered on CampusHub.`
    };
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputValue(val);

    if (!val) {
      setValidationState(null);
      return;
    }

    if (!validateEmailFormat(val)) {
      setValidationState({
        status: 'error',
        message: 'Invalid email format. Must contain @ and a domain.'
      });
      return;
    }

    const check = checkUserRegistry(val);
    setValidationState(check);
  };

  const handleAddChip = () => {
    if (!inputValue) return;

    if (!validateEmailFormat(inputValue)) {
      setValidationState({
        status: 'error',
        message: 'Cannot add: Please enter a valid email format.'
      });
      return;
    }

    const check = checkUserRegistry(inputValue);
    setValidationState(check);

    if (check.status === 'success') {
      // Add the user to values
      onChange([...values, check.user]);
      setInputValue('');
      setValidationState(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddChip();
    }
  };

  const handleRemoveChip = (indexToRemove) => {
    const updated = values.filter((_, idx) => idx !== indexToRemove);
    onChange(updated);
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    const cleanName = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = cleanName.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  };

  return (
    <div className="cc-email-input-wrapper">
      <div className="cc-email-field">
        <input 
          type="email"
          className="cc-input"
          placeholder={placeholder}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        <button 
          type="button" 
          className="btn-secondary" 
          onClick={handleAddChip}
          style={{ padding: '0 18px', borderCollapse: 'collapse' }}
        >
          Add
        </button>
      </div>

      {validationState && (
        <div className={`cc-validation-message ${validationState.status}`}>
          {validationState.message}
        </div>
      )}

      {/* Roster list rendering as Chips */}
      <div className="cc-chips-container">
        {values.length === 0 ? (
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontStyle: 'italic', display: 'flex', alignItems: 'center', height: '100%' }}>
            No {type === 'faculty' ? 'advisors' : 'members'} added yet.
          </div>
        ) : (
          values.map((item, index) => (
            <div 
              key={item.email}
              className={`cc-chip ${type === 'faculty' ? 'cc-chip-faculty' : 'cc-chip-student'}`}
            >
              <div className="cc-chip-avatar">
                {getInitials(item.name)}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                <span style={{ fontWeight: '600' }}>{item.name}</span>
                <span style={{ fontSize: '9px', opacity: 0.8 }}>{item.email}</span>
              </div>
              
              {type === 'faculty' && (
                <AdvisorVerificationBadge status="pending" />
              )}

              <button 
                type="button" 
                className="cc-chip-remove"
                onClick={() => handleRemoveChip(index)}
                title="Remove"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default EmailInputChips;
