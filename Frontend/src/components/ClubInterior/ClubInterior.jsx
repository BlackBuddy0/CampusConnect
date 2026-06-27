import React, { useState, useEffect, useRef } from 'react';
import ClubHeader from './ClubHeader';
import ChatMessage from './ChatMessage';
import MessageInput from './MessageInput';
import MembersSidebar from './MembersSidebar';
import PinnedMessages from './PinnedMessages';
import { AddMemberModal, ManageAdvisorsModal } from './MemberModals';
import ClubSettingsModal from './ClubSettingsModal';
import { api } from '../../services/api';
import '../../styles/ClubInterior.css';

const ClubInterior = ({ club, onBack, currentUser, students = [], faculty = [], onRefetch, onUserClick }) => {
  const [loading, setLoading] = useState(true);
  const [sidebarActive, setSidebarActive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);
  const [pendingVotes, setPendingVotes] = useState({});
  
  // Modal visibility states
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [advisorModalOpen, setAdvisorModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [transferPresidencyOpen, setTransferPresidencyOpen] = useState(false);
  const [presidencySearch, setPresidencySearch] = useState('');

  const messagesEndRef = useRef(null);

  // Helper: map MongoDB message object to the structured frontend representation
  const mapDbMessageToFrontend = (dbMsg, membersList) => {
    if (!dbMsg) return null;
    const senderId = dbMsg.senderId;
    const memberObj = membersList.find(m => m && m.id === senderId);
    
    let senderName = 'Academic User';
    let senderRole = 'member';
    let senderVerified = false;
    
    if (memberObj) {
      senderName = memberObj.name;
      senderRole = memberObj.role;
      senderVerified = memberObj.isVerified || false;
    } else {
      // Look up globally in students/faculty directories
      const std = students.find(s => s._id === senderId);
      if (std) {
        senderName = std.name;
        const presId = club?.president?._id || club?.president;
        senderRole = (presId === senderId) ? 'president' : 'member';
        senderVerified = std.isVerified || false;
      } else {
        const fac = faculty.find(f => f._id === senderId);
        if (fac) {
          senderName = fac.name;
          senderRole = 'advisor';
          senderVerified = fac.isVerified || false;
        }
      }
    }

    const formatTimestamp = (dateStr) => {
      if (!dateStr) return 'Just now';
      const date = new Date(dateStr);
      
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const now = new Date();
      const isToday = now.toDateString() === date.toDateString();
      
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      const isYesterday = yesterday.toDateString() === date.toDateString();

      if (isToday) {
        return `Today at ${timeStr}`;
      } else if (isYesterday) {
        return `Yesterday at ${timeStr}`;
      } else {
        return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
      }
    };

    const metadata = dbMsg.metadata || {};

    return {
      id: dbMsg._id,
      senderId: dbMsg.senderId,
      sender: senderName,
      senderRole: senderRole,
      senderVerified: senderVerified,
      timestamp: formatTimestamp(dbMsg.createdAt),
      type: dbMsg.type || 'text',
      content: dbMsg.message || '',
      attachment: metadata.attachment || null,
      eventTitle: metadata.eventTitle || null,
      eventDate: metadata.eventDate || null,
      eventTime: metadata.eventTime || null,
      eventVenue: metadata.eventVenue || null,
      rsvpAttendees: metadata.rsvpAttendees || [],
      pollOptions: metadata.pollOptions || [],
      title: metadata.title || null
    };
  };

  // Re-load members roster and messages from backend dynamically
  useEffect(() => {
    const loadClubDataAndMessages = async () => {
      if (!club?._id) return;
      setLoading(true);
      try {
        // 1. Build members list dynamically from directory using the club model arrays
        const mappedMembers = [];
        
        // A. Add President
        const presId = club.president?._id || club.president;
        if (presId) {
          const presidentStudent = students.find(s => s._id === presId);
          if (presidentStudent) {
            mappedMembers.push({
              id: presidentStudent._id,
              name: presidentStudent.name,
              email: presidentStudent.email,
              branch: presidentStudent.branch || presidentStudent.scholarNo || 'Student',
              role: 'president',
              isVerified: presidentStudent.isVerified || false
            });
          } else {
            mappedMembers.push({
              id: presId,
              name: 'Club President',
              email: '',
              branch: 'Student',
              role: 'president',
              isVerified: false
            });
          }
        }

        // B. Add Advisors
        if (club.advisors && Array.isArray(club.advisors)) {
          club.advisors.forEach(advId => {
            if (!advId) return;
            const id = advId?._id || advId;
            const fac = faculty.find(f => f._id === id);
            if (fac) {
              mappedMembers.push({
                id: fac._id,
                name: fac.name,
                email: fac.email,
                branch: fac.department || 'Faculty',
                role: 'advisor',
                isVerified: fac.isVerified || false
              });
            }
          });
        }

        // C. Add Members
        if (club.members && Array.isArray(club.members)) {
          club.members.forEach(membId => {
            if (!membId) return;
            const id = membId?._id || membId;
            const std = students.find(s => s._id === id);
            if (std) {
              mappedMembers.push({
                id: std._id,
                name: std.name,
                email: std.email,
                branch: std.branch || std.scholarNo || 'Student',
                role: 'member',
                isVerified: std.isVerified || false
              });
            }
          });
        }

        setMembers(mappedMembers);

        // 2. Fetch messages from database
        const msgResult = await api.messages.getMessages(club._id);
        const fetchedMessages = msgResult?.messages || [];

        // Map database messages to frontend message structures
        const mappedMessages = fetchedMessages
          .map(msg => mapDbMessageToFrontend(msg, mappedMembers))
          .filter(Boolean);
        setMessages(mappedMessages);

      } catch (err) {
        console.error("Failed to load club details or messages:", err.message);
      } finally {
        setLoading(false);
      }
    };

    loadClubDataAndMessages();
  }, [club, students, faculty]);

  // 2. Auto-scroll to latest messages on feed updates
  useEffect(() => {
    if (!loading) {
      scrollToBottom();
    }
  }, [messages, loading]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 3. User Authorization Checks
  const currentUserMember = members.find(m => m.name === currentUser?.name);
  const userRole = currentUserMember?.role || (currentUser?.role === 'faculty' ? 'faculty' : 'member');
  const isAuthorized = userRole === 'president' || userRole === 'admin' || userRole === 'advisor' || userRole === 'member';

  // 4. Send Message via API
  const handleSendMessage = async (payload) => {
    try {
      const dbPayload = {
        type: payload.type,
        message: payload.content || '',
        autoDelete: payload.autoDelete,
        metadata: {
          attachment: payload.attachment || null,
          eventTitle: payload.eventTitle || null,
          eventDate: payload.eventDate || null,
          eventTime: payload.eventTime || null,
          eventVenue: payload.eventVenue || null,
          rsvpAttendees: payload.rsvpAttendees || [],
          pollOptions: payload.pollOptions || [],
          title: payload.title || null
        }
      };

      const result = await api.messages.sendMessage(club._id, dbPayload);
      const newDbMsg = result.message;
      if (newDbMsg) {
        const mapped = mapDbMessageToFrontend(newDbMsg, members);
        setMessages(prev => [...prev, mapped]);
      }
    } catch (err) {
      console.error("Failed to send message:", err.message);
      alert(`Failed to send message: ${err.message}`);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) return;
    try {
      await api.messages.deleteMessage(club._id, messageId);
      setMessages(prev => prev.filter(m => m.id !== messageId));
    } catch (err) {
      console.error("Failed to delete message:", err.message);
      alert(`Failed to delete message: ${err.message}`);
    }
  };

  // 5. Poll Choice updates (single choice with changeability)
  const handleVote = async (messageId, optionIndex) => {
    if (!currentUser) return;
    if (pendingVotes[messageId]) return;

    const userId = currentUser._id || currentUser.id;
    if (!userId) return;

    const msg = messages.find(m => m.id === messageId);
    if (!msg || msg.type !== 'poll') return;

    const targetOption = msg.pollOptions[optionIndex];
    if (!targetOption) return;

    const currentOptionVotes = targetOption.votes || [];
    const isDeselect = currentOptionVotes.includes(userId);

    // Save previous state for rollback
    const previousMessages = [...messages];

    // Mark as pending
    setPendingVotes(prev => ({ ...prev, [messageId]: true }));

    // Optimistically update frontend state
    setMessages(prev => prev.map(m => {
      if (m.id !== messageId || m.type !== 'poll') return m;

      const updatedOptions = m.pollOptions.map((opt, idx) => {
        const votes = opt.votes || [];
        if (idx === optionIndex) {
          if (isDeselect) {
            return { ...opt, votes: votes.filter(v => v !== userId) };
          } else {
            return { ...opt, votes: votes.includes(userId) ? votes : [...votes, userId] };
          }
        } else {
          // Enforce single-choice by removing vote from other options
          return { ...opt, votes: votes.filter(v => v !== userId) };
        }
      });

      return { ...m, pollOptions: updatedOptions };
    }));

    try {
      let result;
      if (isDeselect) {
        result = await api.messages.removeVote(club._id, messageId, optionIndex);
      } else {
        result = await api.messages.votePoll(club._id, messageId, optionIndex);
      }

      const updatedDbMsg = result.data;
      if (updatedDbMsg) {
        const mapped = mapDbMessageToFrontend(updatedDbMsg, members);
        setMessages(prev => prev.map(m => m.id === messageId ? mapped : m));
      }
    } catch (err) {
      console.error("Failed to update vote on backend:", err.message);
      alert(`Failed to update vote: ${err.message}`);
      // Rollback to previous state
      setMessages(previousMessages);
    } finally {
      setPendingVotes(prev => {
        const updated = { ...prev };
        delete updated[messageId];
        return updated;
      });
    }
  };

  // 6. RSVP attending toggler
  const handleRsvp = (messageId) => {
    if (!currentUser) return;
    const userName = currentUser.name;

    setMessages(prev => prev.map(msg => {
      if (msg.id !== messageId || msg.type !== 'event') return msg;
      
      const currentRsvp = msg.rsvpAttendees || [];
      const hasRsvpd = currentRsvp.includes(userName);

      const updatedRsvp = hasRsvpd 
        ? currentRsvp.filter(name => name !== userName) 
        : [...currentRsvp, userName];

      return { ...msg, rsvpAttendees: updatedRsvp };
    }));
  };

  // 7. Member management actions
  const handleAddMember = async (student) => {
    const isDup = members.some(m => (m.name || '').toLowerCase() === (student?.name || '').toLowerCase());
    if (isDup) return;

    try {
      // Call backend API to add member to the club roster via email
      await api.clubs.addMember(club._id, student.email);

      const newMember = {
        id: student.id,
        name: student.name,
        email: student.email,
        branch: student.branch,
        role: 'member',
        isVerified: student.isVerified || false
      };

      setMembers(prev => [...prev, newMember]);
      
      // Auto post log text to chat
      // await handleSendMessage({
      //   type: 'text',
      //   content: `📢 ${newMember.name} has been added to the club by ${currentUser?.name || 'Administrator'}. Welcome!`
      // });

      // Invoke global fetch to synchronize dashboard
      if (onRefetch) {
        onRefetch();
      }
    } catch (err) {
      console.error("Failed to add member to club database:", err.message);
      alert(`Failed to add member: ${err.message}`);
    }
  };

  const handleRemoveMember = async (memberIdOrName) => {
    const target = members.find(m => m.id === memberIdOrName || m.name === memberIdOrName);
    if (!target) return;

    if (window.confirm(`Are you sure you want to remove ${target.name} from the club?`)) {
      try {
        const studentObj = students.find(s => s._id === target.id);
        const email = studentObj?.email || target.email;
        if (!email) {
          throw new Error('Email address for student is missing.');
        }

        await api.clubs.removeMember(club._id, email);

        setMembers(prev => prev.filter(m => m.id !== target.id));
        
        // await handleSendMessage({
        //   type: 'text',
        //   content: `⛔ ${target.name} has been removed from the club room.`
        // });

        if (onRefetch) {
          await onRefetch();
        }
      } catch (err) {
        console.error("Failed to remove member:", err.message);
        alert(`Failed to remove member: ${err.message}`);
      }
    }
  };

  const handlePromote = (memberIdOrName) => {
    setMembers(prev => prev.map(m => {
      if (m.id === memberIdOrName || m.name === memberIdOrName) {
        const updated = { ...m, role: 'admin' };
        
        handleSendMessage({
          type: 'text',
          content: `⚡ ${m.name} has been promoted to Club President.`
        });
        
        return updated;
      }
      return m;
    }));
  };

  const handleDemote = (memberIdOrName) => {
    setMembers(prev => prev.map(m => {
      if (m.id === memberIdOrName || m.name === memberIdOrName) {
        const updated = { ...m, role: 'member' };
        
        handleSendMessage({
          type: 'text',
          content: `📉 ${m.name} has been demoted to Member.`
        });
        
        return updated;
      }
      return m;
    }));
  };

  // 8. Advisor management actions
  const handleAddAdvisor = async (facultyObj) => {
    const isDup = members.some(m => (m.name || '').toLowerCase() === (facultyObj?.name || '').toLowerCase());
    if (isDup) return;

    try {
      await api.clubs.addAdvisor(club._id, facultyObj.email);

      const newAdvisor = {
        id: facultyObj.id,
        name: facultyObj.name,
        email: facultyObj.email,
        branch: facultyObj.department,
        role: 'advisor',
        isVerified: facultyObj.isVerified || false
      };

      setMembers(prev => [...prev, newAdvisor]);

      // await handleSendMessage({
      //   type: 'text',
      //   content: `🎓 ${newAdvisor.name} is now advising this club. Welcome Professor!`
      // });

      if (onRefetch) {
        onRefetch();
      }
    } catch (err) {
      console.error("Failed to add advisor:", err.message);
      alert(`Failed to add advisor: ${err.message}`);
    }
  };

  const handleLeaveClub = async () => {
    if (!window.confirm(`Are you sure you want to leave this club?`)) return;
    try {
      await api.clubs.leaveClub(club._id);
      alert("You have successfully left the club!");
      if (onRefetch) {
        await onRefetch();
      }
      onBack();
    } catch (err) {
      console.error("Failed to leave club:", err.message);
      alert(`Failed to leave club: ${err.message}`);
    }
  };

  // 9. Extract lists for header/pinned
  const advisorsList = members.filter(m => m.role === 'advisor' || m.role === 'faculty');
  const pinnedAnnouncements = messages.filter(m => m.type === 'announcement');

  const currentUserId = currentUser?._id || currentUser?.id;
  const hasMessagingPermission = !!(currentUserId && members.some(m => m.id?.toString() === currentUserId.toString()));

  if (loading) {
    return (
      <div className="club-interior-container">
        <div className="ci-chat-section">
          {/* Skeleton Header */}
          <div className="ci-skeleton-header">
            <div className="ci-skeleton-logo"></div>
            <div>
              <div className="ci-skeleton-title"></div>
              <div className="ci-skeleton-text"></div>
            </div>
          </div>
          {/* Skeleton Messages feed */}
          <div className="ci-chat-feed" style={{ padding: '32px' }}>
            <div className="ci-skeleton-msg">
              <div className="ci-skeleton-bubble"></div>
            </div>
            <div className="ci-skeleton-msg self">
              <div className="ci-skeleton-bubble"></div>
            </div>
            <div className="ci-skeleton-msg">
              <div className="ci-skeleton-bubble"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="club-interior-container">
      <div className="ci-main-layout">
        {/* Chat Stream Left Portion */}
        <div className="ci-chat-section">
          <ClubHeader 
            club={club} 
            onBack={onBack}
            memberCount={members.length}
            advisorCount={advisorsList.length}
            isAuthorized={isAuthorized}
            toggleSidebar={() => setSidebarActive(!sidebarActive)}
            sidebarActive={sidebarActive}
            onOpenAddMemberModal={() => setAddMemberOpen(true)}
            onOpenAdvisorModal={() => setAdvisorModalOpen(true)}
            onOpenSettingsModal={() => setSettingsModalOpen(true)}
            currentUser={currentUser}
            members={members}
            onLeaveClub={handleLeaveClub}
            onTransferPresidency={() => setTransferPresidencyOpen(true)}
          />

          <PinnedMessages pinnedMessages={pinnedAnnouncements} />

          {/* Messages List Area */}
          <div className="ci-chat-feed">
            {messages.length > 0 ? (
              messages.map(msg => (
                <ChatMessage 
                  key={msg.id} 
                  message={msg} 
                  currentUser={currentUser}
                  onVote={handleVote}
                  onRsvp={handleRsvp}
                  onDelete={handleDeleteMessage}
                  club={club}
                  isVotePending={!!pendingVotes[msg.id]}
                  onUserClick={onUserClick}
                />
              ))
            ) : (
              <div className="ci-empty-feed">
                <span className="ci-empty-icon">💬</span>
                <span className="ci-empty-title">Welcome to the Club Room</span>
                <p style={{ fontSize: '12px', margin: 0 }}>Be the first to send a message!</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <MessageInput 
            onSendMessage={handleSendMessage} 
            isAuthorized={isAuthorized} 
            hasMessagingPermission={hasMessagingPermission}
          />
        </div>

        {/* Member Directory Sidebar Right Portion */}
        <MembersSidebar 
          members={members}
          active={sidebarActive}
          currentUser={currentUser}
          isAuthorized={isAuthorized}
          onPromote={handlePromote}
          onDemote={handleDemote}
          onRemove={handleRemoveMember}
          onUserClick={onUserClick}
        />
      </div>

      {/* Modals glassmorphic layer */}
      <AddMemberModal 
        isOpen={addMemberOpen} 
        onClose={() => setAddMemberOpen(false)}
        onAddMember={handleAddMember}
        existingMemberNames={members.map(m => m.name)}
        students={students}
      />

      <ManageAdvisorsModal 
        isOpen={advisorModalOpen}
        onClose={() => setAdvisorModalOpen(false)}
        advisors={advisorsList}
        onAddAdvisor={handleAddAdvisor}
        faculty={faculty}
      />

      <ClubSettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        club={club}
        currentUser={currentUser}
        advisors={advisorsList}
        onDeleteSuccess={async () => {
          alert('Club deleted successfully!');
          if (onRefetch) {
            await onRefetch();
          }
          setSettingsModalOpen(false);
          onBack();
        }}
      />

      {/* Transfer Presidency Modal */}
      {transferPresidencyOpen && (
        <div className="cc-modal-overlay" onClick={() => setTransferPresidencyOpen(false)}>
          <div className="cc-modal-container" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cc-modal-header">
              <div className="cc-modal-title">
                <h2>Transfer Presidency</h2>
                <p>Select a new president from verified club members</p>
              </div>
              <button type="button" className="cc-close-btn" onClick={() => setTransferPresidencyOpen(false)}>
                ✕
              </button>
            </div>
            <div className="cc-modal-content" style={{ padding: '20px' }}>
              <div className="cc-form-group" style={{ marginBottom: '16px' }}>
                <input 
                  type="text" 
                  className="cc-input" 
                  placeholder="Search members by name or email..." 
                  value={presidencySearch}
                  onChange={(e) => setPresidencySearch(e.target.value)}
                />
              </div>
              
              <div className="ci-modal-list" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                {members
                  .filter(m => m.role === 'member' || m.role === 'admin')
                  .filter(m => m.isVerified)
                  .filter(m => 
                    (m.name || '').toLowerCase().includes((presidencySearch || '').toLowerCase()) || 
                    (m.email || '').toLowerCase().includes((presidencySearch || '').toLowerCase())
                  )
                  .map(member => (
                    <div key={member.id} className="ci-modal-list-item">
                      <div>
                        <div className="ci-student-name">{member.name}</div>
                        <div className="ci-student-branch">{member.email}</div>
                      </div>
                      <button 
                        className="pill-btn active" 
                        style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '4px' }}
                        onClick={async () => {
                          if (window.confirm(`Are you sure you want to transfer presidency to ${member.name}? You will become a regular member.`)) {
                            try {
                              await api.clubs.transferPresidency(club._id, member.id);
                              alert(`Presidency transferred to ${member.name} successfully!`);
                              setTransferPresidencyOpen(false);
                              if (onRefetch) {
                                await onRefetch();
                              }
                              onBack();
                            } catch (err) {
                              console.error("Transfer failed:", err.message);
                              alert(`Failed to transfer presidency: ${err.message}`);
                            }
                          }
                        }}
                      >
                        Transfer
                      </button>
                    </div>
                  ))
                }
                {members
                  .filter(m => m.role === 'member' || m.role === 'admin')
                  .filter(m => m.isVerified)
                  .filter(m => 
                    m.name.toLowerCase().includes(presidencySearch.toLowerCase()) || 
                    m.email.toLowerCase().includes(presidencySearch.toLowerCase())
                  ).length === 0 && (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--ci-text-muted)', fontSize: '13px' }}>
                      No eligible verified club members found.
                    </div>
                  )
                }
              </div>
            </div>
            <div className="cc-modal-footer" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#fafbfd' }}>
              <button className="btn-secondary" onClick={() => setTransferPresidencyOpen(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClubInterior;
