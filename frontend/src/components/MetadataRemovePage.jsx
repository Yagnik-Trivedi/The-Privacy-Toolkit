// src/components/MetadataRemovePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css'; // Import the shared styles
import api from '../api'; // Import our axios helper
import Modal from './Modal'; // Import the Modal
import LoadingOverlay from './LoadingOverlay';

const MetadataRemovePage = () => {
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('Drop image here or click to choose');
  const [loadingMessage, setLoadingMessage] = useState('');
  const fileInputRef = useRef();

  // --- Drag and Drop Handlers ---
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
    }
  };
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
    }
  };
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };
  // --- End of Drag/Drop Handlers ---

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setModalMessage('Please select a file to scrub.');
      return;
    }
    setLoadingMessage('Scrubbing image data...');
    setIsLoading(true);
    setModalMessage('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Call the /remove-metadata endpoint
      // We MUST set responseType: 'blob' because we might get a file back
      const response = await api.post('/remove-metadata', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        responseType: 'blob',
      });

      // --- Smart Response Handling ---
      // The backend sends a JSON blob if the image was already clean,
      // or an image blob if scrubbing was successful.

      if (response.data.type === 'application/json') {
        // CASE 1: Image was already clean (JSON response)
        const jsonText = await response.data.text();
        const data = JSON.parse(jsonText);
        setModalMessage(data.message || 'Image was already clean.');

      } else if (response.data.type.startsWith('image/')) {
        // CASE 2: Scrubbing was successful (Image blob response)
        // Use the file download logic from the Encoder
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        
        // Create a new filename for the scrubbed image
        const originalFileName = file.name.split('.').slice(0, -1).join('.');
        const fileExtension = file.name.split('.').pop();
        link.setAttribute('download', `scrubbed_${originalFileName}.${fileExtension}`);
        
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        setModalMessage('Success! Scrubbed image has been downloaded.');

      } else {
        // Fallback for unexpected response types
        throw new Error('Received an unexpected response from the server.');
      }
      
    } catch (err) {
      // --- Error Handling ---
      console.error('Metadata Remove Error:', err);
      let errorMsg = 'An unknown error occurred. Please try again.';
      
      // Try to parse the error response blob
      if (err.response && err.response.data) {
        try {
          const errText = await err.response.data.text();
          const errJson = JSON.parse(errText);
          if (errJson.error) {
            errorMsg = errJson.error;
          }
        } catch (e) {
          // Blob wasn't JSON, just a generic error
          errorMsg = 'Could not process the request.';
        }
      }
      setModalMessage(errorMsg);

    } finally {
      // Reset the form
      setIsLoading(false);
      setFile(null);
      setFileName('Drop another image or click to choose');
      fileInputRef.current.value = null;
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <div className="tool-container">
        <h2>Metadata Remover</h2>
        <p>Strip all EXIF metadata from an image for privacy.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <div 
            className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
            onClick={handleDropZoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {fileName}
            <p>Upload an image to strip its data</p>
          </div>
          
          <input 
            type="file"
            onChange={handleFileChange}
            ref={fileInputRef}
            accept="image/*"
            className="file-input-hidden"
          />
          
          <button 
            type="submit" 
            disabled={isLoading || !file}
            style={{ width: '90%', marginTop: '1.5em' }}
          >
            {isLoading ? 'Scrubbing...' : 'Remove Metadata & Download'}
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

export default MetadataRemovePage;