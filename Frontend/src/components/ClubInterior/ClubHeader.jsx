import React from 'react';

const ClubHeader = ({ 
  club, 
  onBack, 
  memberCount, 
  advisorCount, 
  isAuthorized, 
  toggleSidebar, 
  sidebarActive,
  onOpenAddMemberModal,
  onOpenAdvisorModal,
  onOpenSettingsModal,
  currentUser,
  members = [],
  onLeaveClub,
  onTransferPresidency
}) => {
  const getLogoChar = (name) => {
    return name ? name.charAt(0).toUpperCase() : 'C';
  };

  return (
    <div className="ci-header-wrapper">
      {/* Club Banner */}
      <div className="ci-banner-container">
        <div className="ci-banner-overlay"></div>
        <div className="ci-banner-pattern"></div>
        <button 
          className="ci-btn ci-btn-secondary" 
          onClick={onBack}
          style={{ 
            position: 'absolute', 
            top: '16px', 
            left: '24px', 
            zIndex: 10,
            background: 'rgba(15, 23, 42, 0.6)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
            backdropFilter: 'blur(8px)'
          }}
        >
          &larr; Back to Directory
        </button>
      </div>

      {/* Header Info details */}
      <div className="ci-header-content">
        <div className="ci-club-logo">
          {getLogoChar(club?.name)}
        </div>
        
        <div className="ci-club-info">
          <div className="ci-club-title-row">
            <h2>{club?.name || 'Club Space'}</h2>
            <span 
              className={`badge badge-${(club?.type || 'technical').toLowerCase() === 'technical' ? 'accent' : 'student'}`}
              style={{ fontSize: '10px', height: 'fit-content' }}
            >
              {club?.type || 'technical'}
            </span>
          </div>
          <p className="ci-club-description">{club?.description || 'Welcome to our campus club space! Join the conversation and keep track of all official events.'}</p>
          <div className="ci-club-meta">
            <span>👤 <strong>{memberCount}</strong> members</span>
            <span>🎓 <strong>{advisorCount}</strong> faculty advisors</span>
          </div>
        </div>

        {/* Header Actions */}
        <div className="ci-header-actions">
          {isAuthorized && (
            <>
              <button 
                className="ci-btn ci-btn-primary" 
                onClick={onOpenAddMemberModal}
                title="Add member to club"
              >
                ＋ Add Member
              </button>
              <button 
                className="ci-btn ci-btn-secondary" 
                onClick={onOpenAdvisorModal}
                title="Manage advisors"
              >
                💼 Manage Advisors
              </button>
            </>
          )}

          {currentUser && (() => {
            const currentUserId = currentUser._id || currentUser.id;
            const isPresident = currentUser.role === 'student' && club?.president && ((club.president._id || club.president) === currentUserId);
            const isAdvisor = currentUser.role === 'faculty' && club?.advisors?.some(id => (id?._id || id) === currentUserId);

            return (isPresident || isAdvisor) ? (
              <button 
                className="ci-btn ci-btn-secondary" 
                onClick={onOpenSettingsModal}
                title="Club Settings"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                ⚙️ Settings
              </button>
            ) : null;
          })()}

          {currentUser && (() => {
            const currentUserId = currentUser._id || currentUser.id;
            const isPresident = currentUser.role === 'student' && club?.president && ((club.president._id || club.president) === currentUserId);
            const isMember = club?.members?.some(id => (id?._id || id) === currentUserId);
            const isAdvisor = currentUser.role === 'faculty' && club?.advisors?.some(id => (id?._id || id) === currentUserId);

            if (isPresident) {
              return (
                <button 
                  className="ci-btn ci-btn-danger" 
                  onClick={onTransferPresidency}
                  title="Transfer presidency to another member"
                >
                  👑 Transfer Presidency
                </button>
              );
            } else if (isMember || isAdvisor) {
              return (
                <button 
                  className="ci-btn ci-btn-danger" 
                  onClick={onLeaveClub}
                  title="Leave the club"
                >
                  🚪 Leave Club
                </button>
              );
            }
            return null;
          })()}
          
          <button 
            className={`ci-btn ci-btn-icon ${sidebarActive ? 'active' : ''}`}
            onClick={toggleSidebar}
            title="Toggle members sidebar"
          >
            👥
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClubHeader;
