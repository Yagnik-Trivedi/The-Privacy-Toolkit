// src/components/DashboardPage.jsx
import React from 'react';
import '../ToolPage.css';
import { motion } from 'framer-motion';
import MagicBento from './animations/MagicBento';
import { useTheme } from '../ThemeContext';

const ourToolsData = [
  {
    title: 'Steganography (Encoder)',
    description: 'Hide a secret, password-protected message inside an image.',
    label: 'Encode Now',
    color: 'transparent',
    href: '/stega-encode',
  },
  {
    title: 'Steganography (Decoder)',
    description: 'Extract a secret message from an encoded image.',
    label: 'Decode Now',
    color: 'transparent',
    href: '/stega-decode',
  },
  {
    title: 'Metadata Viewer',
    description: 'View all hidden data (GPS, camera, date) saved in your photos.',
    label: 'View Metadata',
    color: 'transparent',
    href: '/metadata-view',
  },
  {
    title: 'Metadata Remover',
    description: 'Remove all identifying metadata from an image to protect your privacy.',
    label: 'Scrub Image',
    color: 'transparent',
    href: '/metadata-remove',
  },
  {
    title: 'Ephemeral Share',
    description: 'Create a one-time, self-destructing text note via a link.',
    label: 'Create Note',
    color: 'transparent',
    href: '/share',
  },
];

const DashboardPage = () => {
  const { theme } = useTheme();
  // Read glow color from theme tokens (r,g,b format for JS rgba usage)
  const glowColor = theme === 'dark' ? '14, 165, 160' : '13, 138, 134';

  return (
    <div style={{ width: '100%' }}>
      {/* Static heading — no SplitText */}
      <motion.div
        className="dashboard-header"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      >
        <h1>Your Privacy Toolkit</h1>
        <p>Select a tool to get started. All processing happens securely.</p>
      </motion.div>

      <div
        style={{
          maxWidth: '1200px',
          background: 'none',
          border: 'none',
          padding: '0 1em 3em',
          margin: '0 auto',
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
          glowColor={glowColor}
        />
      </div>
    </div>
  );
};

export default DashboardPage;