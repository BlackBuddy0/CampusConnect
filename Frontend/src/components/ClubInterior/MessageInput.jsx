import React, { useState } from 'react';

const MessageInput = ({ onSendMessage, isAuthorized, hasMessagingPermission }) => {
  const [msgType, setMsgType] = useState('text');
  const [content, setContent] = useState('');
  const [attachment, setAttachment] = useState('');
  const [autoDelete, setAutoDelete] = useState('never');

  // Special form states
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [announcementTitle, setAnnouncementTitle] = useState('');

  const handleAddPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const handleRemovePollOption = (index) => {
    if (pollOptions.length > 2) {
      const updated = [...pollOptions];
      updated.splice(index, 1);
      setPollOptions(updated);
    }
  };

  const handlePollOptionChange = (index, value) => {
    const updated = [...pollOptions];
    updated[index] = value;
    setPollOptions(updated);
  };

  const handleAttachmentClick = () => {
    const fileName = prompt("Enter a filename to simulate attaching (e.g., Guide_sheet.pdf):");
    if (fileName) {
      setAttachment(fileName);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!content.trim() && msgType !== 'event') return;

    const payload = {
      type: msgType,
      content: content.trim(),
      attachment: attachment || null,
      autoDelete: autoDelete === 'never' ? undefined : autoDelete,
    };

    if (msgType === 'event') {
      payload.eventTitle = eventTitle.trim() || 'Club Event';
      payload.eventDate = eventDate || 'TBA';
      payload.eventTime = eventTime || 'TBA';
      payload.eventVenue = eventVenue.trim() || 'Online';
      payload.rsvpAttendees = [];
    } else if (msgType === 'poll') {
      // Filter out empty options
      const filtered = pollOptions.filter(o => o.trim() !== '');
      if (filtered.length < 2) {
        alert("Please provide at least 2 poll options!");
        return;
      }
      payload.pollOptions = filtered.map(optText => ({ text: optText.trim(), votes: [] }));
    } else if (msgType === 'announcement' || msgType === 'notice') {
      payload.title = announcementTitle.trim() || '';
    }

    onSendMessage(payload);

    // Reset forms
    setContent('');
    setAttachment('');
    setEventTitle('');
    setEventDate('');
    setEventTime('');
    setEventVenue('');
    setPollOptions(['', '']);
    setAnnouncementTitle('');
    setMsgType('text');
  };

  if (!hasMessagingPermission) {
    return (
      <div className="ci-composer-wrapper" style={{ padding: '16px 24px', opacity: 0.8, backgroundColor: 'var(--ci-bg-main)', borderTop: '1px solid var(--ci-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--ci-text-muted)', fontSize: '13px', fontWeight: '500' }}>
          <span>🚫</span>
          <span>Only club members, advisors, and the president can send messages in this space.</span>
        </div>
      </div>
    );
  }

  return (
    <form className="ci-composer-wrapper" onSubmit={handleSend}>
      {/* Type Dropdown (Authorized leadership only) */}
      <div className="ci-composer-type-row" style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div className="ci-type-dropdown-wrapper">
            <span className="ci-type-label">Post Type:</span>
            {isAuthorized ? (
              <select 
                className="ci-type-select" 
                value={msgType}
                onChange={(e) => setMsgType(e.target.value)}
              >
                <option value="text">💬 Standard Text</option>
                <option value="announcement">📢 Announcement</option>
                <option value="notice">⚠️ Important Notice</option>
                <option value="event">📅 Schedule Event</option>
                <option value="poll">📊 Create Poll</option>
              </select>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--ci-text-muted)', fontWeight: '500' }}>
                💬 Standard Student Chat
              </span>
            )}
          </div>

          <div className="ci-type-dropdown-wrapper">
            <span className="ci-type-label">Auto Delete:</span>
            <select 
              className="ci-type-select" 
              value={autoDelete}
              onChange={(e) => setAutoDelete(e.target.value)}
            >
              <option value="never">Never</option>
              <option value="1d">1 Day</option>
              <option value="7d">7 Days</option>
              <option value="30d">30 Days</option>
            </select>
          </div>
        </div>
        
        {attachment && (
          <div style={{ fontSize: '11px', color: 'var(--ci-success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            📎 Attached: <strong>{attachment}</strong>
            <button 
              type="button" 
              onClick={() => setAttachment('')} 
              style={{ background: 'none', border: 'none', color: 'var(--ci-error)', cursor: 'pointer', fontWeight: 'bold' }}
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Sub-Forms based on Type */}
      {msgType === 'event' && (
        <div className="ci-dynamic-form">
          <div className="ci-form-group">
            <label>Event Title</label>
            <input 
              type="text" 
              className="ci-form-input" 
              placeholder="e.g. Hackathon Kickoff"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              required
            />
          </div>
          <div className="ci-form-row">
            <div className="ci-form-group">
              <label>Date</label>
              <input 
                type="date" 
                className="ci-form-input" 
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
              />
            </div>
            <div className="ci-form-group">
              <label>Time</label>
              <input 
                type="time" 
                className="ci-form-input" 
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="ci-form-group">
            <label>Venue / Location</label>
            <input 
              type="text" 
              className="ci-form-input" 
              placeholder="e.g. Block C, Room 302"
              value={eventVenue}
              onChange={(e) => setEventVenue(e.target.value)}
              required
            />
          </div>
        </div>
      )}

      {msgType === 'poll' && (
        <div className="ci-dynamic-form">
          <label style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--ci-text-muted)', fontWeight: 'bold' }}>
            Poll Options (2-5 options)
          </label>
          {pollOptions.map((opt, idx) => (
            <div className="ci-form-poll-option" key={idx}>
              <input 
                type="text" 
                className="ci-form-input" 
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => handlePollOptionChange(idx, e.target.value)}
                required={idx < 2}
              />
              {pollOptions.length > 2 && (
                <button 
                  type="button" 
                  onClick={() => handleRemovePollOption(idx)}
                  style={{ background: 'none', border: 'none', color: 'var(--ci-error)', cursor: 'pointer', fontSize: '16px' }}
                >
                  ⊖
                </button>
              )}
            </div>
          ))}
          {pollOptions.length < 5 && (
            <button 
              type="button" 
              onClick={handleAddPollOption} 
              className="ci-btn ci-btn-secondary"
              style={{ padding: '4px 10px', fontSize: '11px', width: 'fit-content' }}
            >
              ＋ Add Option
            </button>
          )}
        </div>
      )}

      {(msgType === 'announcement' || msgType === 'notice') && (
        <div className="ci-dynamic-form">
          <div className="ci-form-group">
            <label>Heading / Subject Title</label>
            <input 
              type="text" 
              className="ci-form-input" 
              placeholder="e.g. Urgent Registration Deadline"
              value={announcementTitle}
              onChange={(e) => setAnnouncementTitle(e.target.value)}
              required
            />
          </div>
        </div>
      )}

      {/* Main Composer Input Area */}
      <div className="ci-composer-input-row">
        <button 
          type="button" 
          className="ci-btn ci-btn-icon" 
          onClick={handleAttachmentClick}
          title="Attach document/sheet"
          style={{ width: '42px', height: '42px', borderRadius: '12px' }}
        >
          📎
        </button>

        <div className="ci-input-container">
          <textarea 
            className="ci-composer-textarea"
            placeholder={
              msgType === 'poll' ? "Write poll question/topic here..." : 
              msgType === 'event' ? "Write event details or description..." :
              msgType === 'announcement' ? "Write announcement description..." : 
              msgType === 'notice' ? "Write official institutional notice details..." :
              "Message club chat..."
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows="1"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
          />
        </div>

        <button 
          type="submit" 
          className="ci-btn ci-btn-primary" 
          title="Send message"
          style={{ height: '42px', width: '42px', padding: 0, borderRadius: '12px', flexShrink: 0 }}
        >
          ✈
        </button>
      </div>
    </form>
  );
};

export default MessageInput;
