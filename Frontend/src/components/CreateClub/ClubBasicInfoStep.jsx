import React from 'react';
import UploadPreview from './UploadPreview';

const ClubBasicInfoStep = ({ 
  formData, 
  onChange, 
  currentUser,
  faculty = []
}) => {
  const handleNameChange = (e) => {
    onChange({ name: e.target.value });
  };

  const handleDescChange = (e) => {
    onChange({ description: e.target.value });
  };

  const handlePhotoChange = (photoData) => {
    onChange({ photo: photoData });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Upload Logo Preview Component */}
      <div className="cc-form-group">
        <label>Club Logo</label>
        <UploadPreview 
          photo={formData.photo} 
          onChange={handlePhotoChange} 
          clubName={formData.name}
        />
      </div>

      {/* Club Name Input */}
      <div className="cc-form-group">
        <label htmlFor="club-name-input">Club Name</label>
        <input 
          id="club-name-input"
          type="text" 
          className="cc-input"
          placeholder="e.g. Robotics & Automation Club"
          value={formData.name}
          onChange={handleNameChange}
          maxLength={40}
          required
        />
      </div>

      {/* Club Description Textarea */}
      <div className="cc-form-group">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor="club-desc-textarea">Description</label>
          <span className="cc-char-count">{formData.description.length} / 200</span>
        </div>
        <textarea 
          id="club-desc-textarea"
          className="cc-input cc-textarea"
          placeholder="What is your club about? Share a brief description for campus students..."
          value={formData.description}
          onChange={handleDescChange}
          maxLength={200}
          required
        />
      </div>

      {/* Faculty Advisor Dropdown */}
      <div className="cc-form-group">
        <label htmlFor="advisor-select">Faculty Advisor</label>
        <select
          id="advisor-select"
          className="cc-input"
          value={formData.advisorEmail || ''}
          onChange={(e) => onChange({ advisorEmail: e.target.value })}
          required
        >
          <option value="">Select Faculty Advisor...</option>
          {faculty.map((fac) => (
            <option key={fac._id || fac.email} value={fac.email}>
              {fac.name} ({fac.email})
            </option>
          ))}
        </select>
      </div>

      {/* Automatic President Attribution Notice */}
      <div className="cc-president-banner">
        <span className="cc-president-icon">👑</span>
        <div className="cc-president-text">
          <span className="cc-president-title">You will become the president of this club</span>
          <span className="cc-president-subtitle">
            Authenticated as <strong>{currentUser?.name || 'Current User'}</strong> ({currentUser?.email || 'your-email@iiitbhopal.ac.in'})
          </span>
        </div>
      </div>

    </div>
  );
};

export default ClubBasicInfoStep;
