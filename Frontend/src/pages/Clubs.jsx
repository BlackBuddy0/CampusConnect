import React, { useState } from 'react';
import '../styles/Clubs.css';
import '../styles/Directory.css';
import ClubInterior from '../components/ClubInterior/ClubInterior';
import CreateClubModal from '../components/CreateClub/CreateClubModal';
import ErrorBoundary from '../components/ErrorBoundary';

const Clubs = ({ clubs = [], loading, isDemo, onRefetch, currentUser, students = [], faculty = [], onUserClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedClub, setSelectedClub] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Handle successful creation of real club
  const handleCreateSuccess = (newClubOrId) => {
    setIsCreateModalOpen(false);
    // Find the real club in the newly fetched clubs list
    let selected = null;
    if (typeof newClubOrId === 'string') {
      selected = clubs.find(c => c._id === newClubOrId);
    } else {
      selected = clubs.find(c => c._id === newClubOrId?._id) || newClubOrId;
    }
    if (selected) {
      setSelectedClub(selected);
    }
  };

  // Filter logic using prop clubs directly
  const filteredClubs = (clubs || []).filter(club => {
    const matchesSearch =
      club.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      club.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const clubType = club.type || 'technical';
    const matchesType = selectedType === 'All' || clubType.toLowerCase() === selectedType.toLowerCase();

    return matchesSearch && matchesType;
  });

  // Sort clubs alphabetically by name
  const sortedClubs = [...filteredClubs].sort((a, b) => {
    return (a.name || '').localeCompare(b.name || '');
  });

  // Extract unique types for category dropdown from prop clubs directly
  const availableTypes = ['All', ...new Set((clubs || []).map(c => c.type || 'technical'))];

  // Helper for rendering type badge styling
  const getTypeBadgeClass = (type) => {
    const typeLower = (type || 'technical').toLowerCase();
    if (typeLower === 'technical' || typeLower === 'engineering') return 'badge-accent';
    if (typeLower === 'creative' || typeLower === 'arts') return 'badge-faculty';
    return 'badge-student';
  };

  if (selectedClub) {
    return (
      <ErrorBoundary>
        <ClubInterior
          club={selectedClub}
          onBack={() => setSelectedClub(null)}
          currentUser={currentUser}
          students={students}
          faculty={faculty}
          onRefetch={onRefetch}
          onUserClick={onUserClick}
        />
      </ErrorBoundary>
    );
  }

  if (loading) {
    return (
      <div className="state-container">
        <div className="spinner"></div>
        <div className="state-title">Loading Clubs...</div>
        <div className="state-desc">Fetching latest campus organization data from the registry.</div>
      </div>
    );
  }

  return (
    <>
      {/* Toolbar / Search Section */}
      <div className="directory-toolbar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search clubs by name or description..."
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter directly in between */}
        <div className="toolbar-filter" style={{ display: 'flex', flex: 1, justifySelf: 'center', maxWidth: '300px' }}>
          <select 
            value={selectedType} 
            onChange={(e) => setSelectedType(e.target.value)}
            className="filter-select"
            style={{ width: '100%', padding: '10px 14px', textTransform: 'capitalize' }}
          >
            {availableTypes.map(type => (
              <option key={type} value={type}>
                {type === 'All' ? 'All Categories' : type}
              </option>
            ))}
          </select>
        </div>

        <div className="action-buttons">
          <button 
            onClick={() => setIsCreateModalOpen(true)} 
            className="btn-primary"
            style={{
              backgroundColor: 'var(--accent-color)',
              color: 'white',
              border: '1px solid var(--accent-hover)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              borderRadius: 'var(--radius-md)',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'background-color var(--transition-fast)'
            }}
          >
            <span>＋</span> Create Club
          </button>
          <button onClick={onRefetch} className="btn-secondary" title="Sync with server">
            <span>🔄</span> Sync Data
          </button>
        </div>
      </div>

      {/* Interactive Clubs Table Grid (Ordered like Student Page) */}
      <div className="table-container">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Club Details</th>
              <th>Category</th>
              <th>Active Members</th>
              <th>Advisors</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedClubs.map((club) => {
              const typeLower = (club.type || 'technical').toLowerCase();

              // Allocate harmonic visual gradient identities based on club tags
              let avatarGradient = 'linear-gradient(135deg, #3b82f6, #8b5cf6)'; // Tech blue-purple
              if (typeLower === 'creative' || typeLower === 'arts') {
                avatarGradient = 'linear-gradient(135deg, #ec4899, #f43f5e)'; // Creative pink-rose
              } else if (typeLower === 'student' || typeLower === 'cultural') {
                avatarGradient = 'linear-gradient(135deg, #10b981, #059669)'; // Student green
              }

              return (
                <tr 
                  key={club._id || club.name} 
                  onClick={() => setSelectedClub(club)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <div className="user-info-cell">
                      <div className="avatar-circle" style={{ background: avatarGradient, color: 'white', borderRadius: '12px', border: 'none', fontWeight: 'bold' }}>
                        {club.photo ? (
                          <img 
                            src={club.photo} 
                            alt={club.name} 
                            style={{ width: '100%', height: '100%', borderRadius: '12px', objectFit: 'cover' }} 
                          />
                        ) : (
                          club.name?.charAt(0).toUpperCase() || 'C'
                        )}
                      </div>
                      <div className="user-details">
                        <span className="user-name">{club.name}</span>
                        <span className="user-subtext" style={{ maxWidth: '300px', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {club.description || 'No description provided.'}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${getTypeBadgeClass(club.type)}`} style={{ fontWeight: '600' }}>
                      {club.type || 'technical'}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-tag">
                      👤 {club.memberCount || 12} members
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-tag" style={{ backgroundColor: '#f8fafc' }}>
                      🎓 {club.advisorCount || 1} advisor
                    </span>
                  </td>
                  <td>
                    <button 
                      className="btn-secondary" 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedClub(club);
                      }}
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                    >
                      Explore Space &rarr;
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {sortedClubs.length === 0 && (
        <div className="state-container">
          <span style={{ fontSize: '48px' }}>📁</span>
          <div className="state-title">No Clubs Found</div>
          <div className="state-desc">We couldn't find any clubs matching the filter criteria. Try resetting options.</div>
          <button
            onClick={() => { setSearchTerm(''); setSelectedType('All'); }}
            className="btn-secondary"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Create Club Modal */}
      <CreateClubModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
        currentUser={currentUser}
        students={students}
        faculty={faculty}
        onRefetch={onRefetch}
      />
    </>
  );
};

export default Clubs;
