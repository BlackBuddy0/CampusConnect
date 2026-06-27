import React from 'react';

const ClubCreationStepper = ({ currentStep }) => {
  return (
    <div className="cc-stepper">
      <div className={`cc-step-node ${currentStep === 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
        <div className="cc-step-circle">
          {currentStep > 1 ? '✓' : '1'}
        </div>
        <span className="cc-step-label">Basic Info</span>
      </div>

      <div className={`cc-step-line ${currentStep > 1 ? 'completed' : ''}`}></div>

      <div className={`cc-step-node ${currentStep === 2 ? 'active' : ''}`}>
        <div className="cc-step-circle">2</div>
        <span className="cc-step-label">Advisor Verification</span>
      </div>
    </div>
  );
};

export default ClubCreationStepper;
