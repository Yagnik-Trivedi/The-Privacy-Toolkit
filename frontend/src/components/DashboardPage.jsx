// src/components/DashboardPage.jsx
import React from 'react';
import '../ToolPage.css'; // General page styles

import MagicBento from './animations/MagicBento';

// Define our 5 tools in the format MagicBento expects
const ourToolsData = [
  {
    title: 'Steganography (Encryption)',
    description: 'Hide a secret, password-protected message inside an image.',
    label: 'Encrypt',
    color: '#060010',
    href: '/stega-encode'
  },
  {
    title: 'Steganography (Decryption)',
    description: 'Extract a secret message from an encoded image.',
    label: 'Decrypt',
    color: '#060010',
    href: '/stega-decode'
  },
  {
    title: 'Metadata Viewer',
    description: 'View all hidden data (GPS, camera, date) saved in your photos.',
    label: 'View the Metadata',
    color: '#060010',
    href: '/metadata-view'
  },
  {
    title: 'Metadata Remover',
    description: 'Remove all identifying metadata from an image to protect your privacy.',
    label: 'Remove the Metadata',
    color: '#060010',
    href: '/metadata-remove'
  },
  {
    title: 'Ephemeral Share',
    description: 'Create a one-time, self-destructing text note via a link.',
    label: 'View once message',
    color: '#060010',
    href: '/share'
  }
];

const DashboardPage = () => {
  return (
    // 1. USE THE .tool-container
    // This class is already centered with 'margin: auto' from your ToolPage.css
    <div 
      className="tool-container" 
      style={{ 
        maxWidth: '1200px', // Make it wider for the grid
        background: 'none',    // Make it transparent
        border: 'none',        // Remove the border
        padding: '0 1em'       // Keep some padding
      }}
    >
      <MagicBento
        cardData={ourToolsData}
        enableStars={true}
        enableSpotlight={true}
        enableBorderGlow={true}
        enableTilt={true}
        enableMagnetism={true}
        clickEffect={true}
        glowColor="0, 255, 65" // Matrix Green glow
      />
    </div>
  );
};

export default DashboardPage;