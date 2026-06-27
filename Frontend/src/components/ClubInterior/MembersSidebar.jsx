import React from 'react';
import VerifiedBadge from '../VerifiedBadge';

const MembersSidebar = ({ 
  members = [], 
  active, 
  currentUser, 
  isAuthorized, 
  onPromote, 
  onDemote, 
  onRemove,
  onUserClick
}) => {
  const getInitials = (name) => {
    if (!name) return 'US';
    const clean = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = clean.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  };

  // Group members by role
  const advisors = members.filter(m => (m.role || '').toLowerCase() === 'faculty' || (m.role || '').toLowerCase() === 'advisor');
  const admins = members.filter(m => (m.role || '').toLowerCase() === 'president' || (m.role || '').toLowerCase() === 'admin');
  const regulars = members.filter(m => (m.role || '').toLowerCase() === 'member' || ((m.role || '').toLowerCase() !== 'faculty' && (m.role || '').toLowerCase() !== 'advisor' && (m.role || '').toLowerCase() !== 'president' && (m.role || '').toLowerCase() !== 'admin'));

  const renderMemberCard = (member) => {
    const isSelf = currentUser && member.name === currentUser.name;
    const roleLower = (member.role || 'member').toLowerCase();
    
    // Role styling
    let badgeClass = 'ci-member-card-badge ';
    let badgeText = member.role || 'member';
    if (roleLower === 'president') {
      badgeClass += 'ci-role-president';
    } else if (roleLower === 'admin') {
      badgeClass += 'ci-role-admin';
    } else if (roleLower === 'faculty' || roleLower === 'advisor') {
      badgeClass += 'ci-role-advisor';
      badgeText = 'advisor';
    } else {
      badgeClass += 'ci-role-member';
    }

    const handleMemberClick = () => {
      const roleStr = roleLower === 'advisor' || roleLower === 'faculty' ? 'faculty' : 'student';
      if (onUserClick && member.id) {
        onUserClick(member.id, roleStr);
      }
    };

    return (
      <div 
        className="ci-member-card" 
        key={member.id || member.name}
        onClick={handleMemberClick}
        style={{ cursor: 'pointer' }}
      >
        <div className="ci-member-avatar" style={{ border: isSelf ? '2px solid var(--ci-success)' : '' }}>
          {getInitials(member.name)}
        </div>
        
        <div className="ci-member-info">
          <div className="ci-member-name-row">
            <span className="ci-member-name" title={member.name}>
              {member.name}
              {member.isVerified && <VerifiedBadge />}
              {isSelf && <span style={{ color: 'var(--ci-success)', fontSize: '10px', marginLeft: '4px' }}>(You)</span>}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '2px' }}>
            <span className="ci-member-branch">{member.branch || member.department || 'Student'}</span>
            <span className={badgeClass}>{badgeText}</span>
          </div>
        </div>

        {/* Admin context action menu overlay on hover */}
        {isAuthorized && !isSelf && roleLower !== 'president' && roleLower !== 'advisor' && roleLower !== 'faculty' && (
          <div className="ci-member-actions" onClick={(e) => e.stopPropagation()}>
            {roleLower === 'member' && (
              <button 
                className="ci-member-action-btn" 
                onClick={() => onPromote && onPromote(member.id || member.name)}
                title="Promote to Admin"
              >
                ⇧
              </button>
            )}
            {roleLower === 'admin' && (
              <button 
                className="ci-member-action-btn" 
                onClick={() => onDemote && onDemote(member.id || member.name)}
                title="Demote to Member"
              >
                ⇩
              </button>
            )}
            <button 
              className="ci-member-action-btn danger" 
              onClick={() => onRemove && onRemove(member.id || member.name)}
              title="Remove from Club"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`ci-sidebar-right ${active ? 'active' : ''}`}>
      <div className="ci-sidebar-header">
        <span>Members ({members.length})</span>
      </div>

      <div className="ci-members-list">
        {/* Faculty Advisors Group */}
        {advisors.length > 0 && (
          <div className="ci-member-group">
            <div className="ci-member-group-title">
              <span>Faculty Advisors</span>
              <span>{advisors.length}</span>
            </div>
            {advisors.map(renderMemberCard)}
          </div>
        )}

        {/* Admins & Presidents Group */}
        {admins.length > 0 && (
          <div className="ci-member-group" style={{ marginTop: advisors.length > 0 ? '16px' : '0' }}>
            <div className="ci-member-group-title">
              <span>Admins</span>
              <span>{admins.length}</span>
            </div>
            {admins.map(renderMemberCard)}
          </div>
        )}

        {/* Regular Members Group */}
        {regulars.length > 0 && (
          <div className="ci-member-group" style={{ marginTop: '16px' }}>
            <div className="ci-member-group-title">
              <span>Club Members</span>
              <span>{regulars.length}</span>
            </div>
            {regulars.map(renderMemberCard)}
          </div>
        )}
      </div>
    </div>
  );
};

export default MembersSidebar;
