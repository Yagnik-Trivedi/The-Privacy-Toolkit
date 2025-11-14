// src/components/MetadataViewPage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import {api} from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';
import SplitText from './animations/SplitText';

const MetadataViewPage = () => {
  const [file, setFile] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('Drop image here or click to choose');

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
      setMetadata(null);
    }
  };
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setMetadata(null);
    }
  };
  const handleDropZoneClick = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // const startTime = Date.now(); // DELETED

    if (!file) {
      toast.error('Please select a file to view its metadata.');
      return;
    }
    
    setLoadingMessage('Analyzing metadata...');
    setIsLoading(true);
    setMetadata(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/view-metadata', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (Object.keys(response.data).length === 0) {
        toast.success('No sensitive metadata was found in this image.');
      } else {
        setMetadata(response.data);
        toast.success('Metadata successfully loaded.');
      }
      
      // Reset file input
      setFile(null);
      setFileName('Drop another image or click to choose');
      fileInputRef.current.value = null;

      setIsLoading(false); // <-- HIDE LOADER HERE

    } catch (err) {
      console.error('Metadata View Error:', err);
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
          text="Metadata Viewer"
          tag="h2"
          splitType="chars"
          className="page-title"
          textAlign="center"
          delay={50}
          from={{ opacity: 0, y: 20 }}
          to={{ opacity: 1, y: 0 }}
          ease="power3.out"
        />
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
    </>
  );
};

export default MetadataViewPage;