// src/components/NoteViewPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../ToolPage.css'; // Import the shared styles
import api from '../api'; // Import our axios helper

const NoteViewPage = () => {
  const [noteContent, setNoteContent] = useState('');
  const [status, setStatus] = useState('loading'); // 'loading', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');
  
  // This hook gets the :note_id part from the URL
  const { note_id } = useParams();

  useEffect(() => {
    if (!note_id) {
      setStatus('error');
      setErrorMessage('No note ID provided.');
      return;
    }

    const fetchNote = async () => {
      try {
        // Make the GET request to our backend
        const response = await api.get(`/get-note/${note_id}`);
        setNoteContent(response.data.content);
        setStatus('success');
      } catch (err) {
        // Handle errors (like "Note not found")
        setStatus('error');
        if (err.response && err.response.data && err.response.data.error) {
          setErrorMessage(err.response.data.error);
        } else {
          setErrorMessage('Failed to fetch the note.');
        }
      }
    };

    fetchNote();
  }, [note_id]); // This effect runs once when the page loads

  // --- Render logic based on status ---
  
  let content;
  if (status === 'loading') {
    content = <p>Loading secret note...</p>;
  } else if (status === 'error') {
    content = (
      <div className="note-error">
        <h3>Error</h3>
        <p>{errorMessage}</p>
        <p>This note may have already been read, or the link is invalid.</p>
      </div>
    );
  } else {
    content = (
      <div className="note-content">
        <h3>This note has now been destroyed:</h3>
        <pre className="note-pre">{noteContent}</pre>
      </div>
    );
  }

  return (
    <div className="tool-container" style={{ textAlign: 'left', maxWidth: '800px' }}>
      <h2>Ephemeral Note</h2>
      {content}
      <Link to="/" className="back-link" style={{ marginTop: '2em' }}>
        ← Back to Home
      </Link>
    </div>
  );
};

export default NoteViewPage;