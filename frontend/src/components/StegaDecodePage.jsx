// src/components/StegaDecodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Upload, X, Unlock, Copy, Check } from 'lucide-react';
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

const StegaDecodePage = () => {
  const [file, setFile]               = useState(null);
  const [previewUrl, setPreviewUrl]   = useState(null);
  const [password, setPassword]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [decodedMessage, setDecodedMessage] = useState('');
  const [copied, setCopied]           = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [isDragging, setIsDragging]   = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const fileInputRef = useRef();

  const applyFile = (f) => {
    if (!f) return;
    setFile(f);
    setDecodedMessage('');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setFile(null);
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
    if (!file || !password) { toast.error('Please select an image and enter the password.'); return; }

    setLoadingMessage('Decrypting secret message…');
    setIsLoading(true);
    setDecodedMessage('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('password', password);

    try {
      const response = await api.post('/stega-decode', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setDecodedMessage(response.data.message);
      toast.success('Message extracted successfully!');
      setFile(null); setPassword('');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      fileInputRef.current.value = null;
    } catch (err) {
      console.error('Decoding Error:', err);
      toast.error(err.response?.data?.error || 'An unknown error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!decodedMessage) return;
    navigator.clipboard.writeText(decodedMessage).then(() => {
      setCopied(true);
      toast.success('Message copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />
      <div className="tool-container">
        <PageHeading text="Steganography Decoder" />
        <p className="tool-subtitle">Extract a password-protected hidden message from an encoded image.</p>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label">Encoded Image</label>
            <div
              className={`file-drop-zone${isDragging ? ' drag-over' : ''}${file ? ' has-file' : ''}`}
              onClick={!file ? handleDropZoneClick : undefined}
              onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              role="button" tabIndex={0} aria-label="Upload encoded image"
            >
              {file && previewUrl ? (
                <div className="file-preview-container">
                  <img src={previewUrl} alt="Preview" className="file-preview-thumb" />
                  <div className="file-preview-info">
                    <span className="file-preview-name">{file.name}</span>
                    <span className="file-preview-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                  </div>
                  <button className="file-remove-btn" onClick={clearFile} type="button" aria-label="Remove file">
                    <X size={13} /> Remove
                  </button>
                </div>
              ) : (
                <>
                  <span className="drop-zone-icon"><Upload size={28} /></span>
                  <span className="drop-zone-main-text">Drop encoded image here or click to browse</span>
                  <p className="drop-zone-sub-text">PNG, JPG supported</p>
                </>
              )}
            </div>
            <input type="file" onChange={handleFileChange} ref={fileInputRef} accept="image/png, image/jpeg" className="file-input-hidden" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="decode-password">Decryption Password</label>
            <div className="password-field-wrapper">
              <input
                id="decode-password" type={showPassword ? 'text' : 'password'}
                placeholder="Enter the password used to encode the message"
                value={password} onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || !file} style={{ width: '100%', marginTop: 'var(--space-2)', fontSize: '1em' }}>
            {isLoading ? <><span className="btn-spinner" />Decoding…</> : <><Unlock size={16} />Decode Message</>}
          </button>
        </form>

        <AnimatePresence>
          {decodedMessage && (
            <motion.div className="decoded-message-box" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}>
              <h3><Unlock size={16} />Extracted Message</h3>
              <pre className="note-pre">{decodedMessage}</pre>
              <div className="decoded-message-actions">
                <button type="button" className="btn-secondary" onClick={handleCopy} style={{ fontSize: '0.875em' }}>
                  {copied ? <><Check size={14} />Copied!</> : <><Copy size={14} />Copy Message</>}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>
    </>
  );
};

export default StegaDecodePage;