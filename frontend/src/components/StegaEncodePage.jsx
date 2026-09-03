// src/components/StegaEncodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Upload, X, CheckCircle, Download, Lock } from 'lucide-react';
import '../ToolPage.css';
import { api } from '../api';
import { toast } from 'react-hot-toast';
import { convertToPng } from '../utils/converter';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';

const MAX_WORDS = 60;

const countWords = (text) =>
  text.trim().split(/\s+/).filter((w) => w.length > 0).length;

// Reusable static heading — no GSAP SplitText, no scramble risk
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

const StegaEncodePage = () => {
  const [file, setFile]               = useState(null);
  const [previewUrl, setPreviewUrl]   = useState(null);
  const [message, setMessage]         = useState('');
  const [password, setPassword]       = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading]     = useState(false);
  const [isDragging, setIsDragging]   = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [encodedResult, setEncodedResult] = useState(null);

  const fileInputRef = useRef();

  const wordCount  = countWords(message);
  const wordPct    = wordCount / MAX_WORDS;
  const wordStatus = wordPct >= 1 ? 'error' : wordPct >= 0.8 ? 'warn' : 'ok';

  const applyFile = (f) => {
    if (!f) return;
    setFile(f);
    setEncodedResult(null);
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
  const handleDrop      = (e) => {
    e.preventDefault(); setIsDragging(false);
    applyFile(e.dataTransfer.files[0]);
  };
  const handleFileChange    = (e) => applyFile(e.target.files[0]);
  const handleDropZoneClick = () => fileInputRef.current.click();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (wordCount > MAX_WORDS) {
      toast.error(`Message too long. Max ${MAX_WORDS} words (you have ${wordCount}).`);
      return;
    }
    if (!file || !message || !password) {
      toast.error('Please fill all fields and select an image.');
      return;
    }

    setLoadingMessage('Encoding secret message…');
    setIsLoading(true);
    setEncodedResult(null);

    try {
      const pngBlob  = await convertToPng(file);
      const formData = new FormData();
      formData.append('file', pngBlob, 'image.png');
      formData.append('message', message);
      formData.append('password', password);

      const response = await api.post('/stega-encode', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        responseType: 'blob',
      });

      const originalFileName = file.name.split('.').slice(0, -1).join('.');
      const downloadName     = `encoded_${originalFileName}.png`;
      const blobUrl          = window.URL.createObjectURL(new Blob([response.data]));
      setEncodedResult({ url: blobUrl, filename: downloadName });
      toast.success('Encoded successfully! Download your image below.');

      setMessage('');
      setPassword('');
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      fileInputRef.current.value = null;

    } catch (err) {
      console.error('Encoding Error:', err);
      let errorMsg = 'An unknown error occurred. Please try again.';
      if (err.response?.data) {
        try {
          const errText = await err.response.data.text();
          const errJson = JSON.parse(errText);
          if (errJson.error) errorMsg = errJson.error;
        } catch { errorMsg = 'Could not process the request.'; }
      }
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (!encodedResult) return;
    const a = document.createElement('a');
    a.href = encodedResult.url;
    a.setAttribute('download', encodedResult.filename);
    document.body.appendChild(a);
    a.click();
    try { a.parentNode.removeChild(a); } catch {}
  };

  const isFormValid = file && message.trim() && password && wordCount <= MAX_WORDS;

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />

      <div className="tool-container">
        <PageHeading text="Steganography Encoder" />
        <p className="tool-subtitle">
          Hide a secret, password-protected message inside any image — invisible to the naked eye.
        </p>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="encode-message">Secret Message</label>
            <textarea
              id="encode-message"
              className="form-textarea"
              placeholder="Your secret message (max 60 words)…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isLoading}
              style={{ minHeight: '110px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span className={`word-count-badge ${wordStatus}`}>
                {wordCount} / {MAX_WORDS} words
              </span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="encode-password">Encryption Password</label>
            <div className="password-field-wrapper">
              <input
                id="encode-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="A strong password to protect your message"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
              <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Cover Image</label>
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
                  <button className="file-remove-btn" onClick={clearFile} type="button" aria-label="Remove file">
                    <X size={13} /> Remove
                  </button>
                </div>
              ) : (
                <>
                  <span className="drop-zone-icon"><Upload size={28} /></span>
                  <span className="drop-zone-main-text">Drop image here or click to browse</span>
                  <p className="drop-zone-sub-text">Max 10MP · JPG, PNG, WEBP supported</p>
                </>
              )}
            </div>
            <input type="file" onChange={handleFileChange} ref={fileInputRef} accept="image/*" disabled={isLoading} className="file-input-hidden" />
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || !isFormValid} style={{ width: '100%', marginTop: 'var(--space-2)', fontSize: '1em' }}>
            {isLoading ? <><span className="btn-spinner" />Encoding…</> : <><Lock size={16} />Encode & Download</>}
          </button>
        </form>

        <AnimatePresence>
          {encodedResult && (
            <motion.div className="result-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }} style={{ width: '100%' }}>
              <div className="result-card-header">
                <div className="result-card-icon"><CheckCircle size={20} /></div>
                <div>
                  <p className="result-card-title">Encoding complete!</p>
                  <p className="result-card-subtitle">Your message is now hidden in the image.</p>
                </div>
              </div>
              <img src={encodedResult.url} alt="Encoded result" style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', maxHeight: 220, objectFit: 'cover', marginBottom: 'var(--space-4)' }} />
              <button className="btn-primary" onClick={handleDownload} style={{ width: '100%' }}>
                <Download size={16} />Download Encoded Image
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <Link to="/dashboard" className="back-link">← Back to Dashboard</Link>
      </div>
    </>
  );
};

export default StegaEncodePage;