import React, { useState } from 'react';
import VerifiedBadge from '../VerifiedBadge';

export const AddMemberModal = ({ isOpen, onClose, onAddMember, existingMemberNames = [], students = [] }) => {
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  // Use real student directory pool of students not currently in the club
  const studentPool = students.map(s => ({
    id: s._id,
    name: s.name,
    email: s.email,
    branch: s.branch || s.scholarNo || 'Student',
    isVerified: s.isVerified || false
  }));

  const filteredStudents = studentPool.filter(student => {
    const isAlreadyMember = existingMemberNames.some(
      name => name.toLowerCase() === student.name.toLowerCase()
    );
    const matchesSearch = student.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          student.branch.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          student.email.toLowerCase().includes(searchQuery.toLowerCase());
    return !isAlreadyMember && matchesSearch;
  });

  return (
    <div className="ci-modal-overlay" onClick={onClose}>
      <div className="ci-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="ci-modal-header">
          <h3>Add Club Member</h3>
          <button className="ci-modal-close" onClick={onClose}>✕</button>
        </div>
        
        <div className="ci-modal-body">
          <div className="ci-search-student-box">
            <input 
              type="text" 
              className="ci-form-input" 
              placeholder="Search students by name, email or branch..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          
          <div className="ci-modal-list">
            {filteredStudents.length > 0 ? (
              filteredStudents.map(student => (
                <div className="ci-modal-list-item" key={student.id}>
                  <div>
                    <div className="ci-student-name">
                      {student.name}
                      {student.isVerified && <VerifiedBadge />}
                    </div>
                    <div className="ci-student-branch">{student.branch} • {student.email}</div>
                  </div>
                  <button 
                    className="ci-btn ci-btn-primary" 
                    onClick={() => {
                      onAddMember(student);
                      onClose();
                    }}
                    style={{ padding: '6px 12px', fontSize: '12px' }}
                  >
                    ＋ Add
                  </button>
                </div>
              ))
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--ci-text-muted)', fontSize: '13px' }}>
                No available students matching "{searchQuery}"
              </div>
            )}
          </div>
        </div>
        
        <div className="ci-modal-footer">
          <button className="ci-btn ci-btn-secondary" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export const ManageAdvisorsModal = ({ isOpen, onClose, advisors = [], onAddAdvisor, faculty = [] }) => {
  const [selectedFaculty, setSelectedFaculty] = useState('');

  if (!isOpen) return null;

  // Use real faculty pool not already advising this club
  const facultyPool = faculty.map(f => ({
    id: f._id,
    name: f.name,
    email: f.email,
    department: f.department || 'Faculty Member',
    isVerified: f.isVerified || false
  }));

  const availableFaculty = facultyPool.filter(fac => {
    return !advisors.some(adv => {
      const advName = typeof adv === 'string' ? adv : (adv.name || '');
      return advName.toLowerCase() === fac.name.toLowerCase();
    });
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!selectedFaculty) return;
    
    const facultyObj = facultyPool.find(f => f.name === selectedFaculty);
    if (facultyObj) {
      onAddAdvisor(facultyObj);
      setSelectedFaculty('');
    }
  };

  return (
    <div className="ci-modal-overlay" onClick={onClose}>
      <div className="ci-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="ci-modal-header">
          <h3>Manage Faculty Advisors</h3>
          <button className="ci-modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="ci-modal-body">
          {/* Active Advisors List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--ci-text-muted)', fontWeight: 'bold' }}>
              Current Advisors ({advisors.length})
            </label>
            <div className="ci-modal-list">
              {advisors.length > 0 ? (
                advisors.map((adv, index) => {
                  const advName = typeof adv === 'string' ? adv : (adv.name || 'Faculty Advisor');
                  const advDept = typeof adv === 'string' ? 'Faculty Advisor' : (adv.department || adv.branch || 'Faculty Advisor');
                  const advEmail = typeof adv === 'string' ? '' : (adv.email || '');
                  return (
                    <div className="ci-modal-list-item" key={index}>
                      <div>
                        <div className="ci-student-name">
                          {advName}
                          {adv.isVerified && <VerifiedBadge />}
                        </div>
                        <div className="ci-student-branch">{advDept} {advEmail && `• ${advEmail}`}</div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--ci-text-muted)', fontSize: '12px' }}>
                  No faculty advisors assigned. Use form below to assign.
                </div>
              )}
            </div>
          </div>

          <hr style={{ borderColor: 'var(--ci-border-light)', margin: '12px 0' }} />

          {/* Add Advisor Form */}
          <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--ci-text-muted)', fontWeight: 'bold' }}>
              Assign New Advisor
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select 
                className="ci-type-select" 
                style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                value={selectedFaculty}
                onChange={(e) => setSelectedFaculty(e.target.value)}
                required
              >
                <option value="">-- Choose Faculty Member --</option>
                {availableFaculty.map(fac => (
                  <option key={fac.id} value={fac.name}>{fac.name} ({fac.department})</option>
                ))}
              </select>
              <button type="submit" className="ci-btn ci-btn-primary" style={{ padding: '0 16px' }}>
                Assign
              </button>
            </div>
          </form>
        </div>

        <div className="ci-modal-footer">
          <button className="ci-btn ci-btn-secondary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
};
