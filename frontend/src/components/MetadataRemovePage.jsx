// src/components/MetadataRemovePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import {api} from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';
import SplitText from './animations/SplitText';

const MetadataRemovePage = () => {
  const [file, setFile] = useState(null);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    // const startTime = Date.now(); // DELETED
    let downloadPayload = null; // Variable to hold download data

    if (!file) {
      toast.error('Please select a file to scrub.');
      return;
    }
    
    setLoadingMessage('Scrubbing image data...');
    setIsLoading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/remove-metadata', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        responseType: 'blob',
      });

      if (response.data.type === 'application/json') {
        const jsonText = await response.data.text();
        const data = JSON.parse(jsonText);
        toast.success(data.message || 'Image was already clean.');

      } else if (response.data.type.startsWith('image/')) {
        // Prepare file download payload
        const originalFileName = file.name.split('.').slice(0, -1).join('.');
        const fileExtension = file.name.split('.').pop();
        
        downloadPayload = {
          data: response.data,
          fileName: originalFileName,
          fileExtension: fileExtension
        };

        // --- DOWNLOAD EXECUTION ---
        const url = window.URL.createObjectURL(new Blob([downloadPayload.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `scrubbed_${downloadPayload.fileName}.${downloadPayload.fileExtension}`);
        
        link.click();
        link.parentNode.removeChild(link);
        window.URL.revokeObjectURL(url);
        // --- END DOWNLOAD EXECUTION ---
        
        toast.success('Success! Scrubbed image has been downloaded.');
      } else {
        throw new Error('Received an unexpected response from the server.');
      }
      
      // Reset the form
      setFile(null);
      setFileName('Drop another image or click to choose');
      fileInputRef.current.value = null;

      setIsLoading(false); // <-- HIDE LOADER HERE

    } catch (err) {
      console.error('Metadata Remove Error:', err);
      let errorMsg = 'An unknown error occurred. Please try again.';
      
      if (err.response && err.response.data) {
        try {
          const errText = await err.response.data.text();
          const errJson = JSON.parse(errText);
          if (errJson.error) {
            errorMsg = errJson.error;
          }
        } catch (e) {
          errorMsg = 'Could not process the request.';
        }
      }
      toast.error(errorMsg);
      
      // Reset the form
      setFile(null);
      setFileName('Drop another image or click to choose');
      fileInputRef.current.value = null;

      setIsLoading(false); // <-- HIDE LOADER HERE
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />
      
      <div className="tool-container">
        <SplitText
          text="Metadata Remover"
          tag="h2"
          splitType="chars"
          className="page-title"
          textAlign="center"
          delay={50}
          from={{ opacity: 0, y: 20 }}
          to={{ opacity: 1, y: 0 }}
          ease="power3.out"
        />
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
    </>
  );
};

export default MetadataRemovePage;