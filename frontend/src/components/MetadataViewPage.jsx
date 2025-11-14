// src/components/MetadataViewPage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css'; // Import the shared styles
import api from '../api'; // Import our axios helper
import Modal from './Modal'; // Import the Modal
import LoadingOverlay from './LoadingOverlay';

const MetadataViewPage = () => {
  const [file, setFile] = useState(null);
  const [metadata, setMetadata] = useState(null); // Will store the metadata object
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
      setMetadata(null); // Clear previous results
    }
  };
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setMetadata(null); // Clear previous results
    }
  };
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };
  // --- End of Drag/Drop Handlers ---

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setModalMessage('Please select a file to view its metadata.');
      return;
    }
    setLoadingMessage('Analyzing metadata...');
    setIsLoading(true);
    setModalMessage('');
    setMetadata(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      // Call the /view-metadata endpoint
      const response = await api.post('/view-metadata', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // The backend returns an empty object {} and a message if no data is found
      if (Object.keys(response.data).length === 0) {
        setModalMessage('No EXIF metadata was found in this image.');
      } else {
        // On success, store the metadata object in state
        setMetadata(response.data);
      }
      
      setIsLoading(false);
      // Reset file input
      setFile(null);
      setFileName('Drop another image or click to choose');
      fileInputRef.current.value = null;

    } catch (err) {
      console.error('Metadata View Error:', err);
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
        <h2>Metadata Viewer</h2>
        <p>Read and display all hidden EXIF data from an image.</p>
        
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          
          <div 
            className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
            onClick={handleDropZoneClick}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {fileName}
            <p>Accepts: JPG, PNG, TIFF, etc.</p>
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
            {isLoading ? 'Reading Data...' : 'View Metadata'}
          </button>
          
        </form>

        {/* --- NEW: Section to display the metadata table --- */}
        {metadata && Object.keys(metadata).length > 0 && (
          <div className="metadata-results">
            <h3>Metadata Found:</h3>
            <table className="metadata-table">
              <thead>
                <tr>
                  <th>Property (Tag)</th>
                  <th>Value</th>
                </tr>
              </thead>
              <tbody>
                {/* Loop through the metadata object and create a table row for each entry */}
                {Object.entries(metadata).map(([key, value]) => (
                  <tr key={key}>
                    <td>{key}</td>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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

export default MetadataViewPage;