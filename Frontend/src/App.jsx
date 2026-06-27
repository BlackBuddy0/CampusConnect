import React, { useState, useEffect } from 'react';
import './styles/App.css';
import SidebarOption from './components/SidebarOption';
import Clubs from './pages/Clubs';
import Students from './pages/Students';
import Faculty from './pages/Faculty';
import Settings from './pages/Settings';
import Auth from './pages/Auth';
import VerifiedBadge from './components/VerifiedBadge';
import UserProfileModal from './components/UserProfileModal';
import { api } from './services/api';

function App() {
  const [selectedOption, setSelectedOption] = useState("Clubs");
  
  // Auth Session States
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState('');

  // Modals and Profile State
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileUserId, setProfileUserId] = useState(null);
  const [profileUserRole, setProfileUserRole] = useState('student');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleOpenProfile = (userId, role) => {
    setProfileUserId(userId);
    setProfileUserRole(role || 'student');
    setProfileModalOpen(true);
  };

  // Data States
  const [clubs, setClubs] = useState([]);
  const [students, setStudents] = useState([]);
  const [faculty, setFaculty] = useState([]);

  // Load States
  const [loading, setLoading] = useState({
    clubs: true,
    students: true,
    faculty: true
  });

  // Load active session from localStorage on mount and listen to auth events
  useEffect(() => {
    const savedToken = localStorage.getItem('jwtToken');
    const savedUser = localStorage.getItem('currentUser');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setCurrentUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }

    const handleAuthError = () => {
      handleLogout();
    };

    window.addEventListener('auth-error', handleAuthError);
    return () => {
      window.removeEventListener('auth-error', handleAuthError);
    };
  }, []);

  // Sync API data when authorized session is active
  useEffect(() => {
    if (isAuthenticated && token) {
      fetchClubs();
      fetchStudents();
      fetchFaculty();
    }
  }, [isAuthenticated, token]);

  const handleAuthSuccess = (user, jwtToken) => {
    localStorage.setItem('jwtToken', jwtToken);
    localStorage.setItem('currentUser', JSON.stringify(user));
    setToken(jwtToken);
    setCurrentUser(user);
    setIsAuthenticated(true);
    
    // Redirect to default page based on role context
    setSelectedOption(user.role === 'faculty' ? 'Faculty' : 'Clubs');
  };

  const handleLogout = () => {
    localStorage.removeItem('jwtToken');
    localStorage.removeItem('currentUser');
    setToken('');
    setCurrentUser(null);
    setIsAuthenticated(false);
    
    // Clear page loaded contents
    setClubs([]);
    setStudents([]);
    setFaculty([]);
  };

  const fetchClubs = async () => {
    setLoading(prev => ({ ...prev, clubs: true }));
    try {
      const result = await api.clubs.getClubs();
      const list = result.clubs || result.data?.clubs || result.data || [];
      setClubs(list);
    } catch (err) {
      console.error("Clubs API failed. Error: ", err.message);
      alert(`Failed to fetch clubs: ${err.message}`);
    } finally {
      setLoading(prev => ({ ...prev, clubs: false }));
    }
  };

  const fetchStudents = async () => {
    setLoading(prev => ({ ...prev, students: true }));
    try {
      const result = await api.students.getStudents();
      const list = result.students || result.data?.students || result.data || [];
      setStudents(list);
    } catch (err) {
      console.error("Students API failed. Error: ", err.message);
      alert(`Failed to fetch student directory: ${err.message}`);
    } finally {
      setLoading(prev => ({ ...prev, students: false }));
    }
  };

  const fetchFaculty = async () => {
    setLoading(prev => ({ ...prev, faculty: true }));
    try {
      const result = await api.faculty.getFaculty();
      const list = result.faculty || result.data?.faculty || result.data || [];
      setFaculty(list);
    } catch (err) {
      console.error("Faculty API failed. Error: ", err.message);
      alert(`Failed to fetch faculty directory: ${err.message}`);
    } finally {
      setLoading(prev => ({ ...prev, faculty: false }));
    }
  };

  const pages = {
    Clubs: (
      <Clubs 
        clubs={clubs} 
        loading={loading.clubs} 
        isDemo={false} 
        onRefetch={fetchClubs} 
        currentUser={currentUser}
        students={students}
        faculty={faculty}
        onUserClick={handleOpenProfile}
      />
    ),
    Students: (
      <Students 
        students={students} 
        loading={loading.students} 
        isDemo={false} 
        onRefetch={fetchStudents} 
        onUserClick={handleOpenProfile}
      />
    ),
    Faculty: (
      <Faculty 
        faculty={faculty} 
        loading={loading.faculty} 
        isDemo={false} 
        onRefetch={fetchFaculty} 
        onUserClick={handleOpenProfile}
      />
    ),
    Settings: <Settings currentUser={currentUser} />
  };

  // Guard Clause: If not logged in, render Glassmorphic Auth interface directly
  if (!isAuthenticated) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  // Extract avatar initials dynamically
  const getAvatarInitials = (name) => {
    if (!name) return 'US';
    const cleanName = name.replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.)\s+/i, '');
    const parts = cleanName.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return cleanName.slice(0, 2).toUpperCase();
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="app-name"><p>CampusConnect</p></div>
        <div className="sidebar-option-section">
          <SidebarOption 
            name="Clubs" 
            isActive={selectedOption === "Clubs"} 
            onClick={() => setSelectedOption("Clubs")} 
          />
          <SidebarOption 
            name="Students" 
            isActive={selectedOption === "Students"} 
            onClick={() => setSelectedOption("Students")} 
          />
          <SidebarOption 
            name="Faculty" 
            isActive={selectedOption === "Faculty"} 
            onClick={() => setSelectedOption("Faculty")} 
          />
          <SidebarOption 
            name="Settings" 
            isActive={selectedOption === "Settings"} 
            onClick={() => setSelectedOption("Settings")} 
          />
        </div>
        <div className="logout-button-container">
          <SidebarOption name="Logout" onClick={() => setShowLogoutConfirm(true)} isActive={false} />
        </div>
      </div>
      <div className="main-content">
        <header className="header">
          <div className="header-left">
            <div className="page-title">{selectedOption}</div>
            {selectedOption !== "Settings" && (
              <div className="connection-badge live">
                <span className="dot"></span>
                Live Connected
              </div>
            )}
          </div>
          {currentUser && (
            <div 
              className="profile-container" 
              style={{ cursor: 'pointer' }}
              onClick={() => handleOpenProfile(currentUser._id || currentUser.id, currentUser.role)}
            >
              <span className="profile-name">
                {currentUser.name}
                {currentUser.isVerified && <VerifiedBadge />}
              </span>
              <div className="profile-avatar">
                {getAvatarInitials(currentUser.name)}
              </div>
            </div>
          )}
        </header>
        <main className="main-view">
          {pages[selectedOption]}
        </main>
      </div>

      {/* User Profile Modal */}
      <UserProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        userId={profileUserId}
        userRole={profileUserRole}
        currentUser={currentUser}
        onSuccess={(updatedUser) => {
          setCurrentUser(updatedUser);
          localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        }}
        onDeleteSuccess={handleLogout}
        onRefetch={() => {
          fetchStudents();
          fetchFaculty();
        }}
      />

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="cc-modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div className="cc-modal-container" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div className="cc-modal-header">
              <div className="cc-modal-title">
                <h2>Confirm Logout</h2>
              </div>
              <button type="button" className="cc-close-btn" onClick={() => setShowLogoutConfirm(false)}>
                ✕
              </button>
            </div>
            <div className="cc-modal-content" style={{ padding: '20px' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '15px' }}>
                Are you sure you want to logout?
              </p>
            </div>
            <div className="cc-modal-footer" style={{ padding: '16px 20px', gap: '12px', display: 'flex', justifyContent: 'flex-end', backgroundColor: '#fafbfd' }}>
              <button className="btn-secondary" onClick={() => setShowLogoutConfirm(false)} style={{ padding: '8px 16px' }}>
                Cancel
              </button>
              <button 
                className="pill-btn active" 
                style={{ 
                  padding: '8px 16px', 
                  borderRadius: 'var(--radius-md)', 
                  backgroundColor: 'var(--ci-error, #ef4444)', 
                  borderColor: 'var(--ci-error, #ef4444)' 
                }} 
                onClick={() => {
                  setShowLogoutConfirm(false);
                  handleLogout();
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
