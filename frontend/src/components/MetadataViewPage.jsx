// src/components/MetadataViewPage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, Eye, Database } from 'lucide-react';
import '../ToolPage.css';
import { api } from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';

const PageHeading = ({ text }) => (
  <motion.h2
    className="page-title"
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
  >
    {text}
  </motion.h2>
);

const MetadataViewPage = () => {
  const [file, setFile]             = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [metadata, setMetadata]     = useState(null);
  const [isLoading, setIsLoading]   = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef();

  const applyFile = (f) => {
    if (!f) return;
    setFile(f); setMetadata(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const clearFile = (e) => {
    e.stopPropagation(); setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    fileInputRef.current.value = null;
  };

  const handleDragOver  = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop      = (e) => { e.preventDefault(); setIsDragging(false); applyFile(e.dataTransfer.files[0]); };
  const handleFileChange    = (e) => applyFile(e.target.files[0]);
  const handleDropZoneClick = () => fileInputRef.current.click();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { toast.error('Please select an image to analyze.'); return; }
    setLoadingMessage('Analyzing metadata…'); setIsLoading(true); setMetadata(null);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await api.post('/view-metadata', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (Object.keys(response.data).length === 0) {
        toast.success('No sensitive metadata found in this image.');
      } else {
        setMetadata(response.data);
        toast.success('Metadata loaded successfully.');
      }
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      fileInputRef.current.value = null;
    } catch (err) {
      toast.error(err.response?.data?.error || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />
      <div className="tool-container" style={{ maxWidth: '700px' }}>
        <PageHeading text="Metadata Viewer" />
        <p className="tool-subtitle">Read all hidden EXIF data — GPS coordinates, camera info, timestamps — from any image.</p>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label">Select Image</label>
            <div
              className={`file-drop-zone${isDragging ? ' drag-over' : ''}${file ? ' has-file' : ''}`}
              onClick={!file ? handleDropZoneClick : undefined}
              onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              role="button" tabIndex={0} aria-label="Upload image"
            >
              {file && previewUrl ? (
                <div className="file-preview-container">
                  <img src={previewUrl} alt="Preview" className="file-preview-thumb" />
                  <div className="file-preview-info">
                    <span className="file-preview-name">{file.name}</span>
                    <span className="file-preview-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>
                  <button className="file-remove-btn" onClick={clearFile} type="button"><X size={13} /> Remove</button>
                </div>
              ) : (
                <>
                  <span className="drop-zone-icon"><Upload size={28} /></span>
                  <span className="drop-zone-main-text">Drop image here or click to browse</span>
                  <p className="drop-zone-sub-text">Accepts JPG, PNG, TIFF and more</p>
                </>
              )}
            </div>
            <input type="file" onChange={handleFileChange} ref={fileInputRef} accept="image/*" className="file-input-hidden" />
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || !file} style={{ width: '100%', marginTop: 'var(--space-2)', fontSize: '1em' }}>
            {isLoading ? <><span className="btn-spinner" />Reading Data…</> : <><Eye size={16} />View Metadata</>}
          </button>
        </form>

        <AnimatePresence>
          {metadata && Object.keys(metadata).length > 0 && (
            <motion.div className="metadata-results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}>
              <h3><Database size={16} />Metadata Found ({Object.keys(metadata).length} fields)</h3>
              <table className="metadata-table">
                <thead>
                  <tr><th>Property</th><th>Value</th></tr>
                </thead>
                <tbody>
                  {Object.entries(metadata).map(([key, value]) => (
                    <tr key={key}><td>{key}</td><td>{String(value)}</td></tr>
                  ))}
                </tbody>
              </table>
            </motion.div>
          )}
        </AnimatePresence>

        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>
    </>
  );
};

export default MetadataViewPage;