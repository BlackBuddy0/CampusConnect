import React, { useState } from 'react';
import VerifiedBadge from '../components/VerifiedBadge';
import '../styles/Directory.css';

const Students = ({ students = [], loading, isDemo, onRefetch, onUserClick }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');

  // Helper to map semester to Academic Year
  const getAcademicYear = (semString) => {
    const sem = (semString || '6th').toLowerCase();
    if (sem.includes('1st') || sem.includes('2nd') || sem.includes('1') || sem.includes('2')) {
      return '1st Year';
    } else if (sem.includes('3rd') || sem.includes('4th') || sem.includes('3') || sem.includes('4')) {
      return '2nd Year';
    } else if (sem.includes('5th') || sem.includes('6th') || sem.includes('5') || sem.includes('6')) {
      return '3rd Year';
    } else if (sem.includes('7th') || sem.includes('8th') || sem.includes('7') || sem.includes('8')) {
      return '4th Year';
    }
    return '3rd Year'; // Default fallback
  };

  // Filter students based on search term, branch select, and year select
  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      student.scholarNo?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      student.email?.toLowerCase().includes(searchTerm.toLowerCase());

    const branch = student.branch || 'Computer Science & Engineering';
    const matchesBranch = branchFilter === 'All' || branch.toLowerCase().includes(branchFilter.toLowerCase());

    const studentYear = getAcademicYear(student.semester);
    const matchesYear = yearFilter === 'All' || studentYear === yearFilter;

    return matchesSearch && matchesBranch && matchesYear;
  });

  // Sort students dynamically by Scholar Number (Ascending)
  const sortedStudents = [...filteredStudents].sort((a, b) => {
    return (a.scholarNo || '').localeCompare(b.scholarNo || '');
  });

  // Helper to extract initials for avatar
  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="state-container">
        <div className="spinner"></div>
        <div className="state-title">Loading Students...</div>
        <div className="state-desc">Retrieving student records from the academic registry database.</div>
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
            placeholder="Search students by name, email, or scholar number..." 
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filters directly in between */}
        <div className="toolbar-filters" style={{ display: 'flex', gap: '12px', flex: 1, justifySelf: 'center', maxWidth: '500px' }}>
          <select 
            value={branchFilter} 
            onChange={(e) => setBranchFilter(e.target.value)}
            className="filter-select"
            style={{ flex: 1, padding: '10px 14px' }}
          >
            <option value="All">All Branches</option>
            <option value="Computer Science">Computer Science & Engineering (CSE)</option>
            <option value="Information Technology">Information Technology (IT)</option>
            <option value="Electronics">Electronics & Communication (ECE)</option>
          </select>

          <select 
            value={yearFilter} 
            onChange={(e) => setYearFilter(e.target.value)}
            className="filter-select"
            style={{ flex: 1, padding: '10px 14px' }}
          >
            <option value="All">All Academic Years</option>
            <option value="1st Year">1st Year (1st & 2nd Sem)</option>
            <option value="2nd Year">2nd Year (3rd & 4th Sem)</option>
            <option value="3rd Year">3rd Year (5th & 6th Sem)</option>
            <option value="4th Year">4th Year (7th & 8th Sem)</option>
          </select>
        </div>

        <div className="action-buttons">
          <button onClick={onRefetch} className="btn-secondary" title="Sync with database">
            <span>🔄</span> Sync Directory
          </button>
        </div>
      </div>

      {/* Students Interactive Table */}
      <div className="table-container">
        <table className="directory-table">
          <thead>
            <tr>
              <th>Student Details</th>
              <th>Scholar Number</th>
              <th>Academic Program</th>
              <th>Semester</th>
              <th>Academic Year</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedStudents.map(student => (
              <tr key={student._id || student.scholarNo} onClick={() => onUserClick && onUserClick(student._id, 'student')} style={{ cursor: 'pointer' }}>
                <td>
                  <div className="user-info-cell">
                    <div className="avatar-circle avatar-student">
                      {getInitials(student.name)}
                    </div>
                    <div className="user-details">
                      <span className="user-name">
                        {student.name}
                        {student.isVerified && <VerifiedBadge />}
                      </span>
                      <span className="user-subtext">{student.email}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <code style={{ fontFamily: 'monospace', fontWeight: '600' }}>{student.scholarNo}</code>
                </td>
                <td>
                  <span className="badge badge-tag" style={{ fontSize: '12px' }}>
                    {student.branch || 'Computer Science & Engineering'}
                  </span>
                </td>
                <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{student.semester || '6th Sem'}</td>
                <td>
                  <span className="badge badge-accent" style={{ fontWeight: '600' }}>
                    {getAcademicYear(student.semester)}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <a 
                      href={`mailto:${student.email}`} 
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
      {sortedStudents.length === 0 && (
        <div className="state-container">
          <span style={{ fontSize: '48px' }}>🎓</span>
          <div className="state-title">No Students Found</div>
          <div className="state-desc">We couldn't find any students matching the combined criteria. Try broadening your filters or resetting inputs.</div>
          <button 
            onClick={() => { setSearchTerm(''); setBranchFilter('All'); setYearFilter('All'); }} 
            className="btn-secondary"
          >
            Reset Filters
          </button>
        </div>
      )}
    </>
  );
};

export default Students;
