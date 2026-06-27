import React from 'react';
import '../styles/SidebarOption.css';

const SidebarOption = ({ name, onClick, isActive }) => {
  return (
    <button 
      className={`sidebar-option-container ${isActive ? 'active' : ''}`} 
      onClick={onClick}
    >
      {name}
    </button>
  );
};

export default SidebarOption;
