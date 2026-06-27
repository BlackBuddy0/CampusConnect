import React, { useRef } from 'react';

const UploadPreview = ({ photo, onChange, clubName }) => {
  const fileInputRef = useRef(null);

  const getInitials = (name) => {
    if (!name) return 'C';
    return name.charAt(0).toUpperCase();
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onChange(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Simulated drag-and-drop actions
  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onChange(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerSelect = () => {
    fileInputRef.current.click();
  };

  const clearPhoto = (e) => {
    e.stopPropagation();
    onChange('');
  };

  return (
    <div 
      className="cc-upload-container" 
      onClick={triggerSelect}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      style={{ cursor: 'pointer' }}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        style={{ display: 'none' }}
      />
      
      <div className="cc-upload-avatar">
        {photo ? (
          <img src={photo} alt="Club Logo Preview" />
        ) : (
          <span style={{ color: 'var(--accent-color)' }}>
            {getInitials(clubName)}
          </span>
        )}
      </div>

      <div className="cc-upload-info">
        <div className="cc-upload-title">
          {photo ? 'Logo selected' : 'Upload Club Logo'}
        </div>
        <div className="cc-upload-subtitle">
          {photo ? 'Click to replace, or ' : 'Drag and drop image here, or '}
          <button 
            type="button" 
            className="cc-upload-btn"
            onClick={(e) => {
              if (photo) {
                clearPhoto(e);
              } else {
                e.stopPropagation();
                triggerSelect();
              }
            }}
          >
            {photo ? 'remove logo' : 'browse files'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadPreview;
