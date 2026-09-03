// src/components/LoadingOverlay.jsx
import React from 'react';
import '../LoadingOverlay.css';
import LetterGlitch from './animations/LetterGlitch';

const LoadingOverlay = ({ message = "Processing…" }) => {
  const tealTheme = ['#0ea5a0', '#2dd4bf', '#0f2b2e'];

  return (
    <div className="loading-overlay">
      <LetterGlitch 
        glitchSpeed={50}
        smooth={true}
        glitchColors={tealTheme}
      />
      
      <div className="loading-content">
        <h2 className="loading-title">
          {message}
        </h2>
      </div>
    </div>
  );
};

export default LoadingOverlay;