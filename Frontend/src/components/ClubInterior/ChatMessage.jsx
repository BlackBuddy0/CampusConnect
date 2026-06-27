import React from 'react';
import VerifiedBadge from '../VerifiedBadge';

// Sub-component: Poll Card
const PollCard = ({ message, currentUser, onVote, isPending }) => {
  const options = message.pollOptions || [];
  const totalVotes = options.reduce((sum, opt) => sum + (opt.votes ? opt.votes.length : 0), 0);

  return (
    <div className="ci-special-card ci-poll-card">
      <div className="ci-card-header">
        <span>📊 Club Poll</span>
      </div>
      <h3 className="ci-card-title">{message.content}</h3>
      <div className="ci-poll-options">
        {options.map((option, idx) => {
          const optVotes = option.votes || [];
          const hasVoted = currentUser && (optVotes.includes(currentUser._id) || optVotes.includes(currentUser.id));
          const percent = totalVotes === 0 ? 0 : Math.round((optVotes.length / totalVotes) * 100);

          return (
            <div 
              key={idx}
              className={`ci-poll-option-row ${hasVoted ? 'voted' : ''}`}
              style={isPending ? { opacity: 0.7, pointerEvents: 'none' } : {}}
              onClick={() => !isPending && onVote && onVote(message.id, idx)}
            >
              <div className="ci-poll-fill" style={{ width: `${percent}%` }}></div>
              <div className="ci-poll-option-content">
                <span className="ci-poll-text">
                  {option.text}
                  {hasVoted && <span className="ci-poll-check"> ✓</span>}
                </span>
                <span className="ci-poll-percentage">{percent}% ({optVotes.length})</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="ci-poll-stats">
        <span>Total Votes: {totalVotes}</span>
        <span>Click option to cast/change vote</span>
      </div>
    </div>
  );
};

// Sub-component: Event Card
const EventCard = ({ message, currentUser, onRsvp }) => {
  const attendees = message.rsvpAttendees || [];
  const hasRsvpd = currentUser && attendees.includes(currentUser.name);

  return (
    <div className="ci-special-card ci-event-card">
      <div className="ci-card-header">
        <span>📅 Club Event</span>
      </div>
      <h3 className="ci-card-title">{message.eventTitle || 'Campus Meetup'}</h3>
      <p className="ci-card-content">{message.content}</p>
      
      <div className="ci-event-details">
        <div className="ci-event-detail-item">
          <span>📅 Date:</span> {message.eventDate || 'TBA'}
        </div>
        <div className="ci-event-detail-item">
          <span>⏰ Time:</span> {message.eventTime || 'TBA'}
        </div>
        <div className="ci-event-detail-item">
          <span>📍 Venue:</span> {message.eventVenue || 'Main Auditorium'}
        </div>
      </div>

      <div className="ci-event-rsvp">
        <span className="ci-rsvp-counter">
          👥 <strong>{attendees.length}</strong> attending
        </span>
        <button 
          className={`ci-rsvp-btn ${hasRsvpd ? 'active' : ''}`}
          onClick={() => onRsvp && onRsvp(message.id)}
        >
          {hasRsvpd ? '✓ Attending' : 'Join Event'}
        </button>
      </div>
    </div>
  );
};

// Sub-component: Announcement Card
const AnnouncementCard = ({ message }) => {
  return (
    <div className="ci-special-card ci-announcement-card">
      <div className="ci-card-header">
        <span>📢 Official Announcement</span>
      </div>
      {message.title && <h3 className="ci-card-title">{message.title}</h3>}
      <p className="ci-card-content" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.content}</p>
    </div>
  );
};

// Sub-component: Notice Card
const NoticeCard = ({ message }) => {
  return (
    <div className="ci-special-card ci-notice-card">
      <div className="ci-card-header">
        <span>⚠️ Institutional Notice</span>
      </div>
      {message.title && <h3 className="ci-card-title">{message.title}</h3>}
      <p className="ci-card-content" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.content}</p>
    </div>
  );
};

// Main ChatMessage Component
const ChatMessage = ({ message, currentUser, onVote, onRsvp, onDelete, club, isVotePending, onUserClick }) => {
  const isSelf = currentUser && message.sender === currentUser.name;

  const getInitials = (name) => {
    if (!name) return 'US';
    const clean = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = clean.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };

  const getRoleBadgeClass = (role) => {
    const roleLower = (role || 'member').toLowerCase();
    if (roleLower === 'president' || roleLower === 'owner') return 'ci-role-president';
    if (roleLower === 'admin' || roleLower === 'officer') return 'ci-role-admin';
    if (roleLower === 'faculty' || roleLower === 'advisor') return 'ci-role-advisor';
    return 'ci-role-member';
  };

  const renderCardContent = () => {
    switch (message.type) {
      case 'announcement':
        return <AnnouncementCard message={message} />;
      case 'notice':
        return <NoticeCard message={message} />;
      case 'event':
        return <EventCard message={message} currentUser={currentUser} onRsvp={onRsvp} />;
      case 'poll':
        return <PollCard message={message} currentUser={currentUser} onVote={onVote} isPending={isVotePending} />;
      default:
        return (
          <div className="ci-msg-bubble">
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{message.content}</p>
            {message.attachment && (
              <div 
                className="ci-msg-attachment" 
                style={{ 
                  marginTop: '8px', 
                  padding: '8px 12px', 
                  backgroundColor: 'rgba(0,0,0,0.03)', 
                  border: '1px solid var(--ci-border)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px'
                }}
              >
                <span>📎</span>
                <span style={{ textDecoration: 'underline', cursor: 'pointer' }}>{message.attachment}</span>
              </div>
            )}
          </div>
        );
    }
  };

  // Determine soft-deletion permissions matching existing backend controllers
  const isPresident = currentUser && currentUser.role === 'student' && club && (club.president?._id === (currentUser._id || currentUser.id) || club.president === (currentUser._id || currentUser.id));
  const isAdvisor = currentUser && currentUser.role === 'faculty' && club && club.advisors?.some(a => (a?._id || a) === (currentUser._id || currentUser.id));
  const canDelete = isSelf || isPresident || isAdvisor;

  const handleSenderClick = () => {
    if (onUserClick && message.senderId) {
      const roleStr = message.senderRole === 'advisor' || message.senderRole === 'faculty' ? 'faculty' : 'student';
      onUserClick(message.senderId, roleStr);
    }
  };

  return (
    <div className={`ci-msg-wrapper ${isSelf ? 'self' : ''}`}>
      <div className="ci-msg-avatar" onClick={handleSenderClick} style={{ cursor: 'pointer' }}>
        {getInitials(message.sender)}
      </div>
      <div className="ci-msg-body" style={{ width: '100%' }}>
        <div className="ci-msg-info" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="ci-msg-sender" onClick={handleSenderClick} style={{ cursor: 'pointer' }}>
            {message.sender}
            {message.senderVerified && <VerifiedBadge />}
          </span>
          <span className={`ci-msg-role-badge ${getRoleBadgeClass(message.senderRole)}`}>
            {message.senderRole || 'member'}
          </span>
          <span className="ci-msg-time">{message.timestamp || 'Just now'}</span>
          
          {onDelete && canDelete && (
            <button 
              onClick={() => onDelete(message.id)} 
              className="ci-msg-delete-btn" 
              title="Delete Message"
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--ci-text-muted)',
                cursor: 'pointer',
                fontSize: '11px',
                padding: '2px 6px',
                marginLeft: 'auto',
                borderRadius: '4px',
                opacity: 0.6,
                transition: 'opacity var(--transition-fast), color var(--transition-fast)'
              }}
              onMouseOver={(e) => { e.currentTarget.style.opacity = 1; e.currentTarget.style.color = 'red'; }}
              onMouseOut={(e) => { e.currentTarget.style.opacity = 0.6; e.currentTarget.style.color = 'var(--ci-text-muted)'; }}
            >
              🗑️
            </button>
          )}
        </div>
        {renderCardContent()}
      </div>
    </div>
  );
};

export default ChatMessage;
