import React, { useState } from 'react';
import VerifiedBadge from '../components/VerifiedBadge';
import '../styles/Directory.css';

const Faculty = ({ faculty = [], loading, isDemo, onRefetch, onUserClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');

  // Filter faculty based on department selection and search term
  const filteredFaculty = faculty.filter(f => {
    const matchesSearch = 
      f.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      f.email?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      f.role?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.office?.toLowerCase().includes(searchTerm.toLowerCase());

    const dept = f.department || 'Computer Science & Engineering';
    const matchesDept = selectedDept === 'All' || dept.toLowerCase().includes(selectedDept.toLowerCase());

    return matchesSearch && matchesDept;
  });

  // Sort faculty alphabetically by name
  const sortedFaculty = [...filteredFaculty].sort((a, b) => {
    return (a.name || '').localeCompare(b.name || '');
  });

  // Helper to extract initials
  const getInitials = (name) => {
    if (!name) return 'FC';
    const cleanName = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = cleanName.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="state-container">
        <div className="spinner"></div>
        <div className="state-title">Loading Faculty...</div>
        <div className="state-desc">Retrieving faculty credentials and office directories.</div>
      </div>
    );
  }

  return (
    <>
      {/* Toolbar / Actions */}
      <div className="directory-toolbar">
        <div className="search-wrapper">
          <span className="search-icon">🔍</span>
          <input 
            type="text" 
            placeholder="Search faculty by name, department, role, or office..." 
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter directly in between */}
        <div className="toolbar-filter" style={{ display: 'flex', flex: 1, justifySelf: 'center', maxWidth: '300px' }}>
          <select 
            value={selectedDept} 
            onChange={(e) => setSelectedDept(e.target.value)}
            className="filter-select"
            style={{ width: '100%', padding: '10px 14px' }}
          >
            <option value="All">All Departments</option>
            <option value="Computer Science">Computer Science & Engineering</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Robotics">Robotics & Automation</option>
            <option value="Mathematics">Mathematics & Basic Sciences</option>
          </select>
        </div>

        <div className="action-buttons">
          <button onClick={onRefetch} className="btn-secondary" title="Sync with database">
            <span>🔄</span> Sync Faculty
          </button>
        </div>
      </div>

      {/* Interactive Table Grid (Ordered like Student Page) */}
      <div className="table-container">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Faculty Details</th>
              <th>Department</th>
              <th>Designation</th>
              <th>Office Room</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedFaculty.map(f => (
              <tr key={f._id || f.email} onClick={() => onUserClick && onUserClick(f._id, 'faculty')} style={{ cursor: 'pointer' }}>
                <td>
                  <div className="user-info-cell">
                    <div className="avatar-circle avatar-faculty">
                      {getInitials(f.name)}
                    </div>
                    <div className="user-details">
                      <span className="user-name">
                        {f.name}
                        {f.isVerified && <VerifiedBadge />}
                      </span>
                      <span className="user-subtext">{f.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="badge badge-accent" style={{ fontWeight: '600' }}>
                    {f.department || 'Computer Science & Engineering'}
                  </span>
                </td>
                <td>
                  <span className="badge badge-tag" style={{ textTransform: 'capitalize' }}>
                    💼 {f.role || 'Professor'}
                  </span>
                </td>
                <td>
                  <span className="badge badge-tag" style={{ backgroundColor: '#f8fafc' }}>
                    📍 {f.office || 'Office: Block-A'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <a 
                      href={`mailto:${f.email}`} 
                      className="btn-secondary" 
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      ✉️ Email
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Empty State */}
      {sortedFaculty.length === 0 && (
        <div className="state-container">
          <span style={{ fontSize: '48px' }}>👩‍🏫</span>
          <div className="state-title">No Faculty Members Found</div>
          <div className="state-desc">We couldn't find any faculty matching "{searchTerm}". Try broadening your search or resetting department filters.</div>
          <button 
            onClick={() => { setSearchTerm(''); setSelectedDept('All'); }} 
            className="btn-secondary"
          >
            Reset Filters
          </button>
        </div>
      )}
    </>
  );
};

export default Faculty;
