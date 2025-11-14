// src/components/SharePage.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import {api} from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';
import SplitText from './animations/SplitText';

const SharePage = () => {
  const [content, setContent] = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isLinkRevealed, setIsLinkRevealed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    // const startTime = Date.now(); // DELETED

    if (!content.trim()) {
      toast.error('Please enter a note to share.');
      return;
    }

    setLoadingMessage('Creating secure link...');
    setIsLoading(true);
    setGeneratedLink('');
    setIsLinkRevealed(false);

    try {
      const response = await api.post('/create-note', { content });
      const noteId = response.data.note_id;
      const link = `${window.location.origin}/get-note/${noteId}`;
      
      setGeneratedLink(link);
      toast.success('Success! Your one-time link is ready.');
      setContent('');
      
      setIsLoading(false); // <-- HIDE LOADER HERE

    } catch (err) {
      console.error('Share Note Error:', err);
      if (err.response && err.response.data && err.response.data.error) {
        toast.error(err.response.data.error); 
      } else {
        toast.error('An unknown error occurred. Please try again.');
      }

      setIsLoading(false); // <-- HIDE LOADER HERE
    }
  };

  const copyToClipboard = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    toast.success('Link copied to clipboard!');
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />

      <div className="tool-container">
        <SplitText
          text="Ephemeral Share"
          tag="h2"
          splitType="chars"
          className="page-title"
          textAlign="center"
          delay={50}
          from={{ opacity: 0, y: 20 }}
          to={{ opacity: 1, y: 0 }}
          ease="power3.out"
        />
        <p>Create a secret, one-time-use note that self-destructs after being read.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <textarea
            placeholder="Your secret note... This will be destroyed after one view."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={isLoading}
            style={{ 
              width: '90%', minHeight: '200px', marginBottom: '1em',
              backgroundColor: '#333', color: '#eee', border: '1px solid #555',
              borderRadius: '5px', padding: '10px'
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

        {generatedLink && !isLinkRevealed && (
          <div className="share-link-container" style={{ textAlign: 'center' }}>
            <button 
              type="button" 
              onClick={() => setIsLinkRevealed(true)}
              style={{ width: '90%', marginTop: '2em', backgroundColor: '#00ff41', color: '#060010' }}
            >
              Click to Reveal Your One-Time Link
            </button>
            <p style={{ color: '#888', fontSize: '0.9em' }}>
              Link will be hidden after you leave this page.
            </p>
          </div>
        )}

        {generatedLink && isLinkRevealed && (
          <div className="share-link-container">
            <h3>Your link is ready (it's a one-time use!):</h3>
            <div className="share-link-box">
              <input type="text" value={generatedLink} readOnly style={{ width: '80%' }} />
              <button onClick={copyToClipboard} style={{ width: '20%' }}>
                Copy
              </button>
            </div>
          </div>
        )}

        <Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link>
      </div>
    </>
  );
};

export default SharePage;