import React from 'react';

export default function VerifiedBadge({ className = '' }) {
  return (
    <svg 
      className={`verified-badge ${className}`} 
      viewBox="0 0 24 24" 
      width="16" 
      height="16" 
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        marginLeft: '6px',
        flexShrink: 0,
        color: '#10b981' /* Elegant Emerald Green */
      }}
      title="Verified Member"
    >
      <path 
        fill="currentColor" 
        d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
      />
    </svg>
  );
}
