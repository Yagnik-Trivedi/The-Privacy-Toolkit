// src/components/LandingPage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css'; // Make sure this is imported

// 1. Import our new animation components
import SplitText from './animations/SplitText';
import SpotlightCard from './animations/SpotlightCard';

// 2. Define the tool data
const toolFeatures = [
  {
    title: 'Steganography',
    description: 'Hide a secret, password-protected message inside a normal-looking image.'
  },
  {
    title: 'Metadata Viewer',
    description: 'View all hidden data (GPS, camera, date) saved in your photos.'
  },
  {
    title: 'Metadata Remover',
    description: 'Remove all identifying metadata from an image to protect your privacy.'
  },
  {
    title: 'Ephemeral Share',
    description: 'Create a one-time, self-destructing text note that can be shared via a link.'
  }
];

const LandingPage = () => {
  return (
    // Use .tool-container to keep it centered
    <div className="tool-container" style={{ maxWidth: '1200px', background: 'none', border: 'none' }}>
      
      <SplitText
        text="Welcome to the Privacy Toolkit"
        tag="h1"
        splitType="chars"
        className="page-title" 
        delay={80}
        from={{ opacity: 0, y: 20, scale: 0.8 }}
        to={{ opacity: 1, y: 0, scale: 1 }}
        ease="power3.out"
      />

      <p style={{ fontSize: '1.2em', color: '#bbb' }}>
        Your one-stop shop for privacy tools.
      </p>
      
      <p style={{ fontSize: '1.2em', color: '#eee', marginTop: '3em' }}>
        Explore the tools. <Link to="/login" style={{color: '#00ff41', fontWeight: 'bold'}}>Login or Sign Up</Link> to get started.
      </p>

      {/* --- 3. This is the new features grid --- */}
      <div className="feature-cards-container">
        {toolFeatures.map((tool, index) => (
          // 4. Each card links to the login page
          <Link to="/login" key={index} className="feature-card-link">
            <SpotlightCard
              spotlightColor="rgba(0, 255, 65, 0.15)" // Use our Matrix Green
            >
              <div className="feature-card-content">
                <h3>{tool.title}</h3>
                <p>{tool.description}</p>
              </div>
            </SpotlightCard>
          </Link>
        ))}
      </div>

    </div>
  );
};

export default LandingPage;