// src/components/NoteViewPage.jsx
import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../ToolPage.css'; // Import the shared styles
import {api} from '../api'; // Import our axios helper

const NoteViewPage = () => {
  const [noteContent, setNoteContent] = useState('');
  // 'pending' = Show the button
  // 'loading' = Show loading spinner
  // 'revealed' = Show the note
  // 'error' = Show the error message
  const [status, setStatus] = useState('pending'); 
  const [errorMessage, setErrorMessage] = useState('');
  
  // This hook gets the :note_id part from the URL
  const { note_id } = useParams();

  // This is the new function that runs when the user clicks the button
  const handleRevealNote = async () => {
    if (!note_id) {
      setStatus('error');
      setErrorMessage('No note ID provided.');
      return;
    }
    
    setStatus('loading');

    try {
      // Make the GET request to our backend
      const response = await api.get(`/get-note/${note_id}`);
      setNoteContent(response.data.content);
      setStatus('revealed'); // <-- Show the note
    } catch (err) {
      // Handle errors (like "Note not found")
      setStatus('error'); // <-- Show the error
      if (err.response && err.response.data && err.response.data.error) {
        setErrorMessage(err.response.data.error);
      } else {
        setErrorMessage('Failed to fetch the note.');
      }
    }
  };

  // --- Render logic based on status ---
  
  const renderContent = () => {
    switch (status) {
      case 'pending':
        return (
          <div style={{ textAlign: 'center', padding: '2em 0' }}>
            <button
              onClick={handleRevealNote}
              style={{ width: '90%', fontSize: '1.2em', padding: '1em' }}
            >
              Click to Reveal Your Secret Note
            </button>
            <p style={{ color: '#888', marginTop: '1em' }}>
              Note will self-destruct after being read.
            </p>
          </div>
        );
        
      case 'loading':
        return <p>Decrypting and loading secret note...</p>;
        
      case 'revealed':
        return (
          <div className="note-content">
            <h3>This note has now been destroyed:</h3>
            <pre className="note-pre">{noteContent}</pre>
          </div>
        );
        
      case 'error':
      default:
        return (
        <div className="note-error">
          <h3>🔥 The secret message was read and burnt 🔥</h3>
        </div>
      );
    }
  };

  return (
    <div className="tool-container" style={{ textAlign: 'left', maxWidth: '800px' }}>
      <h2>Ephemeral Note</h2>
      
      {renderContent()}
      
      <Link to="/" className="back-link" style={{ marginTop: '2em' }}>
        ← Back to Home
      </Link>
    </div>
  );
};

export default NoteViewPage;