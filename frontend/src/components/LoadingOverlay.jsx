import React from 'react';
import '../LoadingOverlay.css'; // Import our new styles

const LoadingOverlay = ({ message = "Processing..." }) => {
  return (
    <div className="loading-overlay">
      <div className="loading-content">
        <h2 
          className="glitch" 
          data-text={message} /* For the glitch effect */
        >
          {message}
        </h2>
        <p className="loading-message">Please wait</p>
      </div>
    </div>
  );
};

export default LoadingOverlay;