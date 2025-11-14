// src/components/StegaEncodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import api from '../api';
import Modal from './Modal';
import { convertToPng } from '../utils/converter';
import LoadingOverlay from './LoadingOverlay';

const StegaEncodePage = () => {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false); // <-- For drag styling
  const [fileName, setFileName] = useState('Drop image here or click to choose'); // <-- New state for filename
  const [loadingMessage, setLoadingMessage] = useState(''); // <-- ADD THIS LINE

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
      setFileName(droppedFile.name); // <-- Update filename
    }
  };

  // --- UPDATED: Handles both click-to-choose and drop ---
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name); // <-- Update filename
    }
  };

  // --- NEW: Triggers hidden input when dropzone is clicked ---
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };
  
  // --- Form submission logic (no changes) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !message || !password) {
      setModalMessage('Please fill in all fields and select a file.');
      return;
    }
    setLoadingMessage('Encoding secret message...');
    setIsLoading(true);
    setModalMessage('');
    try {
      const pngBlob = await convertToPng(file);
      const formData = new FormData();
      formData.append('file', pngBlob, 'image.png');
      formData.append('message', message);
      formData.append('password', password);
      const response = await api.post('/stega-encode', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const originalFileName = file.name.split('.').slice(0, -1).join('.');
      link.setAttribute('download', `encoded_${originalFileName}.png`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      setModalMessage('Success! Your encoded image has been downloaded.');
      setIsLoading(false);
      setFile(null);
      setMessage('');
      setPassword('');
      setFileName('Drop image here or click to choose'); // <-- Reset filename
      fileInputRef.current.value = null;
    } catch (err) {
      console.error('Encoding Error:', err);
      setIsLoading(false);
      if (err.response && err.response.data) {
        if (err.response.data.type === 'application/json') {
          try {
            const errText = await err.response.data.text();
            const errJson = JSON.parse(errText);
            setModalMessage(errJson.error || 'An unknown server error occurred.');
          } catch (e) {
            setModalMessage('Failed to parse error response from server.');
          }
        } else {
           setModalMessage('An unknown error occurred. The server may be down.');
        }
      } else {
        setModalMessage('An unknown error occurred. Please try again.');
      }
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <div className="tool-container">
        <h2>Steganography (Encoder)</h2>
        <p>Hide a secret, password-protected message inside an image.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <textarea
            placeholder="Your secret message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isLoading}
            style={{ 
              width: '90%', 
              minHeight: '100px', 
              marginBottom: '1em',
              backgroundColor: '#333',
              color: '#eee',
              border: '1px solid #555',
              borderRadius: '5px',
              padding: '10px'
            }}
          />

          <input
            type="password"
            placeholder="A password to protect your message"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            style={{ width: '90%', marginBottom: '1em' }}
          />

          {/* --- THIS IS THE NEW DROPZONE --- */}
          <div 
            className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
            onClick={handleDropZoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {fileName}
            <p>Accepts: JPG, PNG, WEBP, etc.</p>
          </div>
          
          {/* --- THIS INPUT IS NOW HIDDEN --- */}
          <input 
            type="file"
            onChange={handleFileChange}
            ref={fileInputRef}
            accept="image/*"
            disabled={isLoading}
            className="file-input-hidden" // <-- New class
          />
          
          <button 
            type="submit" 
            disabled={isLoading}
            style={{ width: '90%', marginTop: '1.5em' }}
          >
            {isLoading ? 'Encoding...' : 'Encode & Download'}
          </button>
          
        </form>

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

export default StegaEncodePage;