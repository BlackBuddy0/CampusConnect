import React, { useState } from 'react';

const PinnedMessages = ({ pinnedMessages = [] }) => {
  const [expanded, setExpanded] = useState(false);

  if (pinnedMessages.length === 0) return null;

  const latestPin = pinnedMessages[0];

  return (
    <div style={{ position: 'relative', zIndex: 10 }}>
      {/* Top Banner Row */}
      <div className="ci-pinned-bar" onClick={() => setExpanded(!expanded)}>
        <div className="ci-pinned-left">
          <span className="ci-pinned-badge">Pinned</span>
          <span>📌</span>
          <span className="ci-pinned-preview">
            <strong>{latestPin.title || latestPin.sender}:</strong> {latestPin.content}
          </span>
        </div>
        <div className="ci-pinned-right">
          <span>{pinnedMessages.length} pinned item{pinnedMessages.length > 1 ? 's' : ''}</span>
          <span style={{ fontSize: '10px' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {/* Collapsible Panel containing all pinned items */}
      <div className={`ci-pinned-collapsible ${expanded ? 'expanded' : ''}`}>
        {pinnedMessages.map((msg, index) => (
          <div className="ci-pinned-item" key={msg.id || index}>
            <div className="ci-pinned-item-header">
              <span>📢 Announcement by <strong>{msg.sender}</strong></span>
              <span>{msg.timestamp || 'TBA'}</span>
            </div>
            <div className="ci-pinned-item-content">
              {msg.title && <strong style={{ display: 'block', color: 'white', marginBottom: '2px' }}>{msg.title}</strong>}
              <p style={{ margin: 0, color: 'var(--ci-text-secondary)' }}>{msg.content}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PinnedMessages;
