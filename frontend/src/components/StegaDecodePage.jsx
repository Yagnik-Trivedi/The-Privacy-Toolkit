// src/components/StegaDecodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import {api} from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';
import SplitText from './animations/SplitText';

const StegaDecodePage = () => {
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState('');
  const [decodedMessage, setDecodedMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('Drop encoded image here or click to choose');

  const fileInputRef = useRef();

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
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setDecodedMessage('');
    }
  };
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // const startTime = Date.now(); // DELETED

    if (!file || !password) {
      toast.error('Please select a file and enter the password.');
      return;
    }

    setLoadingMessage('Decrypting secret message...');
    setIsLoading(true);
    setDecodedMessage('');
    
    const formData = new FormData();
    formData.append('file', file);
    formData.append('password', password);
    
    try {
      const response = await api.post('/stega-decode', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDecodedMessage(response.data.message);
      toast.success('Success! Your message was extracted.');
      
      // Clear form
      setFile(null);
      setPassword('');
      setFileName('Drop encoded image here or click to choose');
      fileInputRef.current.value = null;

      setIsLoading(false); // <-- HIDE LOADER HERE

    } catch (err) {
      console.error('Decoding Error:', err);
      if (err.response && err.response.data && err.response.data.error) {
        toast.error(err.response.data.error); 
      } else {
        toast.error('An unknown error occurred. Please try again.');
      }

      setIsLoading(false); // <-- HIDE LOADER HERE
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />

      <div className="tool-container">
        <SplitText
          text="Steganography (Decoder)"
          tag="h2"
          splitType="chars"
          className="page-title"
          textAlign="center"
          delay={50}
          from={{ opacity: 0, y: 20 }}
          to={{ opacity: 1, y: 0 }}
          ease="power3.out"
        />
        <p>Extract a password-protected message from an image.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <div 
            className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
            onClick={handleDropZoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {fileName}
            <p>Max Resolution: 10MP. Accepts: PNG, JPG..etc.</p>
          </div>
          
          <input 
            type="file"
            onChange={handleFileChange}
            ref={fileInputRef}
            accept="image/png, image/jpeg"
            className="file-input-hidden"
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
            disabled={isLoading || !file}
            style={{ width: '90%', marginTop: '1.5em' }}
          >
            {isLoading ? 'Decoding...' : 'Decode Message'}
          </button>
          
        </form>

        {decodedMessage && (
          <div className="metadata-results" style={{ textAlign: 'left' }}>
            <h3>Extracted Message:</h3>
            <pre className="note-pre">{decodedMessage}</pre>
          </div>
        )}

        <Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link>
      </div>
    </>
  );
};

export default StegaDecodePage;