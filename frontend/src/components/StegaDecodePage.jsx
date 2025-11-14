// src/components/StegaDecodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import api from '../api';
import Modal from './Modal';
import LoadingOverlay from './LoadingOverlay';

const StegaDecodePage = () => {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState('');
  const [decodedMessage, setDecodedMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false); // <-- For drag styling
  const [fileName, setFileName] = useState('Drop encoded image here or click to choose'); // <-- New state
  const [loadingMessage, setLoadingMessage] = useState('');
  const fileInputRef = useRef();

  // --- NEW: Handlers for drag-and-drop ---
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setFileName(droppedFile.name);
      setDecodedMessage('');
    }
  };

  // --- UPDATED: Handles both click-to-choose and drop ---
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setDecodedMessage('');
    }
  };

  // --- NEW: Triggers hidden input when dropzone is clicked ---
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };

  // --- Form submission logic (no changes) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !password) {
      setModalMessage('Please select a file and enter the password.');
      return;
    }
    setLoadingMessage('Decrypting secret message...');
    setIsLoading(true);
    setModalMessage('');
    setDecodedMessage('');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('password', password);
    try {
      const response = await api.post('/stega-decode', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDecodedMessage(response.data.message);
      setModalMessage('Success! Your message was extracted.');
      setFile(null);
      setPassword('');
      setFileName('Drop encoded image here or click to choose'); // <-- Reset filename
      fileInputRef.current.value = null;
      setIsLoading(false);
    } catch (err) {
      console.error('Decoding Error:', err);
      setIsLoading(false);
      if (err.response && err.response.data && err.response.data.error) {
        setModalMessage(err.response.data.error); 
      } else {
        setModalMessage('An unknown error occurred. Please try again.');
      }
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <div className="tool-container">
        <h2>Steganography (Decoder)</h2>
        <p>Extract a password-protected message from an image.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          {/* --- THIS IS THE NEW DROPZONE --- */}
          <div 
            className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
            onClick={handleDropZoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {fileName}
            <p>Accepts: PNG, JPG (if not encoded)</p>
          </div>
          
          {/* --- THIS INPUT IS NOW HIDDEN --- */}
          <input 
            type="file"
            onChange={handleFileChange}
            ref={fileInputRef}
            accept="image/png, image/jpeg"
            className="file-input-hidden" // <-- New class
          />

          <input
            type="password"
            placeholder="Enter the password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '90%' }}
          />
          
          <button 
            type="submit" 
            disabled={isLoading}
            style={{ width: '90%', marginTop: '1.5em' }}
          >
            {isLoading ? 'Decoding...' : 'Decode Message'}
          </button>
          
        </form>

        {decodedMessage && (
          <div style={{ marginTop: '2em', border: '1px solid #555', padding: '1em', width: '90%' }}>
            <h3>Extracted Message:</h3>
            <p style={{
              whiteSpace: 'pre-wrap',
              wordWrap: 'break-word',
              textAlign: 'left'
            }}>
              {decodedMessage}
            </p>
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

export default StegaDecodePage;