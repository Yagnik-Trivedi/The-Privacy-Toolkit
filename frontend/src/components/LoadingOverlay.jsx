// src/components/LoadingOverlay.jsx
import React from 'react';
import '../LoadingOverlay.css'; // Import our centering styles

import LetterGlitch from './animations/LetterGlitch';
// import TextType from './animations/TextType'; // <-- REMOVED

const LoadingOverlay = ({ message = "Processing..." }) => {
  // --- THIS IS THE NEW COLOR PALETTE ---
  const bluePurpleTheme = ['#796eff', '#2a2a2a', '#1a1a1a'];

  return (
    <div className="loading-overlay">
      
      {/* 1. The LetterGlitch component (keeps the cool visual) */}
      <LetterGlitch 
        glitchSpeed={50}
        smooth={true}
        glitchColors={bluePurpleTheme} // <-- UPDATED
      />
      
      {/* 2. A NEW static, non-typing message */}
      <div className="loading-content">
        <h2 style={{ color: '#FFFFFF' }}>
          {message}
        </h2>
      </div>

      {/* 3. This is the old, slow typing animation. It is now removed.
      <div className="loading-content">
        <TextType
          text={[message, "Please wait..."]}
          typingSpeed={75}
          pauseDuration={1500} // <-- This was the main cause of the slowness
          loop={true}
          cursorCharacter="|"
          as="h2"
          style={{ color: '#796eff' }} 
        />
      </div> 
      */}
    </div>
  );
};

export default LoadingOverlay;