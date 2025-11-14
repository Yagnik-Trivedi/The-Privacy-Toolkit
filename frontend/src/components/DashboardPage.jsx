// src/components/DashboardPage.jsx
import React from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css'; // Make sure your card styles are imported

const DashboardPage = () => {
  return (
    <div className="dashboard-page">
      <h1 style={{ textAlign: 'center', fontSize: '2.5em' }}>Your Privacy Toolkit</h1>
      <p style={{ textAlign: 'center', color: '#bbb', fontSize: '1.2em' }}>Select a tool to get started.</p>
      
      {/* This container will use our new CSS to make a card grid */}
      <div className="dashboard-container">
        
        {/* Card 1: Stega Encode */}
        <Link to="/stega-encode" className="tool-card">
          <h3>Steganography (Encode)</h3>
          <p>Hide a secret, password-protected message inside a normal-looking image.</p>
        </Link>
        
        {/* Card 2: Stega Decode */}
        <Link to="/stega-decode" className="tool-card">
          <h3>Steganography (Decode)</h3>
          <p>Extract a secret message from an encoded image using your password.</p>
        </Link>

        {/* Card 3: Metadata Viewer */}
        <Link to="/metadata-view" className="tool-card">
          <h3>Metadata Viewer</h3>
          <p>View all hidden data (GPS, camera, date) saved in your photos.</p>
        </Link>

        {/* Card 4: Metadata Remover */}
        <Link to="/metadata-remove" className="tool-card">
          <h3>Metadata Remover</h3>
          <p>Remove all identifying metadata from an image to protect your privacy.</p>
        </Link>

        {/* Card 5: Ephemeral Share */}
        <Link to="/share" className="tool-card">
          <h3>Ephemeral Share</h3>
          <p>Create a one-time, self-destructing text note that can be shared via a link.</p>
        </Link>

      </div>
    </div>
  );
};

export default DashboardPage;