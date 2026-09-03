// src/components/MetadataRemovePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, X, ShieldOff, CheckCircle, Download } from 'lucide-react';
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

const MetadataRemovePage = () => {
  const [file, setFile]             = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isLoading, setIsLoading]   = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [cleanedResult, setCleanedResult] = useState(null);
  const fileInputRef = useRef();

  const applyFile = (f) => {
    if (!f) return;
    setFile(f); setCleanedResult(null);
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
    if (!file) { toast.error('Please select an image to scrub.'); return; }
    setLoadingMessage('Scrubbing image metadata…'); setIsLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await api.post('/remove-metadata', formData, { headers: { 'Content-Type': 'multipart/form-data' }, responseType: 'blob' });
      if (response.data.type === 'application/json') {
        const jsonText = await response.data.text();
        const data = JSON.parse(jsonText);
        toast.success(data.message || 'Image was already clean. No metadata found.');
      } else if (response.data.type.startsWith('image/')) {
        const originalFileName = file.name.split('.').slice(0, -1).join('.');
        const fileExtension    = file.name.split('.').pop();
        const downloadName     = `scrubbed_${originalFileName}.${fileExtension}`;
        const blobUrl          = window.URL.createObjectURL(new Blob([response.data]));
        setCleanedResult({ url: blobUrl, filename: downloadName });
        toast.success('Metadata removed! Download your clean image below.');
      } else {
        throw new Error('Unexpected response from server.');
      }
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      fileInputRef.current.value = null;
    } catch (err) {
      console.error('Metadata Remove Error:', err);
      let errorMsg = 'An unknown error occurred.';
      if (err.response?.data) {
        try {
          const errText = await err.response.data.text();
          const errJson = JSON.parse(errText);
          if (errJson.error) errorMsg = errJson.error;
        } catch { errorMsg = 'Could not process the request.'; }
      }
      toast.error(errorMsg);
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      fileInputRef.current.value = null;
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!cleanedResult) return;
    const a = document.createElement('a');
    a.href = cleanedResult.url;
    a.setAttribute('download', cleanedResult.filename);
    document.body.appendChild(a); a.click();
    try { a.parentNode.removeChild(a); } catch {}
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />
      <div className="tool-container">
        <PageHeading text="Metadata Remover" />
        <p className="tool-subtitle">Strip all EXIF metadata (GPS, camera model, timestamps) from your image before sharing it.</p>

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
                  <p className="drop-zone-sub-text">Upload an image to strip its metadata</p>
                </>
              )}
            </div>
            <input type="file" onChange={handleFileChange} ref={fileInputRef} accept="image/*" className="file-input-hidden" />
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || !file} style={{ width: '100%', marginTop: 'var(--space-2)', fontSize: '1em' }}>
            {isLoading ? <><span className="btn-spinner" />Scrubbing…</> : <><ShieldOff size={16} />Remove Metadata</>}
          </button>
        </form>

        <AnimatePresence>
          {cleanedResult && (
            <motion.div className="result-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }} style={{ width: '100%' }}>
              <div className="result-card-header">
                <div className="result-card-icon"><CheckCircle size={20} /></div>
                <div>
                  <p className="result-card-title">Metadata removed!</p>
                  <p className="result-card-subtitle">Your clean image is ready to download.</p>
                </div>
              </div>
              <img src={cleanedResult.url} alt="Clean image preview" style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', maxHeight: 220, objectFit: 'cover', marginBottom: 'var(--space-4)' }} />
              <button className="btn-primary" onClick={handleDownload} style={{ width: '100%' }}>
                <Download size={16} />Download Clean Image
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>
    </>
  );
};

export default MetadataRemovePage;