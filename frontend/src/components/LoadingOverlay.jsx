// src/components/LoadingOverlay.jsx
import React from 'react';
import '../LoadingOverlay.css'; // Import our centering styles

import LetterGlitch from './animations/LetterGlitch';
import TextType from './animations/TextType';

const LoadingOverlay = ({ message = "Processing..." }) => {
  // --- THIS IS THE NEW COLOR PALETTE ---
  const bluePurpleTheme = ['#796eff', '#2a2a2a', '#1a1a1a'];

  return (
    <div className="loading-overlay">
      
      {/* 1. The LetterGlitch component with new colors */}
      <LetterGlitch 
        glitchSpeed={50}
        smooth={true}
        glitchColors={bluePurpleTheme} // <-- UPDATED
      />
      
      {/* 2. The TextType component on top, centered */}
      <div className="loading-content">
        <TextType
          text={[message, "Please wait..."]}
          typingSpeed={75}
          pauseDuration={1500}
          loop={true}
          cursorCharacter="|"
          as="h2"
          // --- UPDATED: Force the text color to match ---
          style={{ color: '#796eff' }} 
        />
      </div>
    </div>
  );
};

export default LoadingOverlay;  