// src/components/SharePage.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css'; // Import the shared styles
import api from '../api'; // Import our axios helper
import Modal from './Modal'; // Import the Modal
import LoadingOverlay from './LoadingOverlay';

const SharePage = () => {
  const [content, setContent] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [loadingMessage, setLoadingMessage] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      setModalMessage('Please enter a note to share.');
      return;
    }
    setLoadingMessage('Creating secure link...');
    setIsLoading(true);
    setModalMessage('');
    setGeneratedLink('');

    try {
      // This endpoint is public, so no auth headers are needed
      const response = await api.post('/create-note', { content });
      
      const noteId = response.data.note_id;
      // Construct the full, shareable URL
      const link = `${window.location.origin}/get-note/${noteId}`;
      
      setGeneratedLink(link);
      setModalMessage('Success! Your one-time link is ready.');
      setContent(''); // Clear the text area

    } catch (err) {
      console.error('Share Note Error:', err);
      if (err.response && err.response.data && err.response.data.error) {
        setModalMessage(err.response.data.error); 
      } else {
        setModalMessage('An unknown error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setModalMessage('Link copied to clipboard!');
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <div className="tool-container">
        <h2>Ephemeral Share</h2>
        <p>Create a secret, one-time-use note that self-destructs after being read.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <textarea
            placeholder="Your secret note... This will be destroyed after one view."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={isLoading}
            style={{ 
              width: '90%', 
              minHeight: '200px', // Make it nice and tall
              marginBottom: '1em',
              backgroundColor: '#333',
              color: '#eee',
              border: '1px solid #555',
              borderRadius: '5px',
              padding: '10px'
            }}
          />
          
          <button 
            type="submit" 
            disabled={isLoading || content.length === 0}
            style={{ width: '90%', marginTop: '1.5em' }}
          >
            {isLoading ? 'Creating Link...' : 'Create Shareable Link'}
          </button>
          
        </form>

        {/* --- NEW: Section to display the generated link --- */}
        {generatedLink && (
          <div className="share-link-container">
            <h3>Your link is ready (it's a one-time use!):</h3>
            <div className="share-link-box">
              <input
                type="text"
                value={generatedLink}
                readOnly
                style={{ width: '80%' }}
              />
              <button onClick={copyToClipboard} style={{ width: '20%' }}>
                Copy
              </button>
            </div>
          </div>
        )}

        <Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link>
      </div>

      {modalMessage && (
        <Modal 
          message={modalMessage} 
          onClose={() => setModalMessage('')} 
        />
      )}
    </>
  );
};

export default SharePage;