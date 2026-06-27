import React from 'react';

const AdvisorVerificationBadge = ({ status = 'pending' }) => {
  const isPending = status === 'pending';
  
  return (
    <span className={`cc-verification-badge ${isPending ? 'pending' : 'required'}`}>
      {isPending ? '⏳ Pending Verification' : '⚠️ Verification Required'}
    </span>
  );
};

export default AdvisorVerificationBadge;
