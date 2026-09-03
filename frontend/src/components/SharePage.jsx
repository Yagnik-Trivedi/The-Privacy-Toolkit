// src/components/SharePage.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Copy, Check, Eye, AlertTriangle } from 'lucide-react';
import '../ToolPage.css';
import { api } from '../api';
import { toast } from 'react-hot-toast';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';

const MAX_CHARS = 5000;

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

const SharePage = () => {
  const [content, setContent]             = useState('');
  const [generatedLink, setGeneratedLink] = useState('');
  const [isLoading, setIsLoading]         = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isLinkRevealed, setIsLinkRevealed] = useState(false);
  const [copied, setCopied]               = useState(false);

  const charCount = content.length;
  const charPct   = charCount / MAX_CHARS;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) { toast.error('Please enter a note to share.'); return; }

    setLoadingMessage('Creating secure link…');
    setIsLoading(true);
    setGeneratedLink('');
    setIsLinkRevealed(false);

    try {
      const response = await api.post('/create-note', { content });
      const noteId   = response.data.note_id;
      const link     = `${window.location.origin}/get-note/${noteId}`;
      setGeneratedLink(link);
      toast.success('One-time link created!');
      setContent('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink).then(() => {
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <>
      {isLoading && <LoadingOverlay message={loadingMessage} />}
      <ToolNavigation />
      <div className="tool-container">
        <PageHeading text="Ephemeral Share" />
        <p className="tool-subtitle">Write a secret note. Share the link. It self-destructs after one read — no traces left.</p>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="share-content">Secret Note</label>
            <textarea
              id="share-content" className="form-textarea"
              placeholder="Your secret note… it will be destroyed after one view."
              value={content} onChange={(e) => setContent(e.target.value)}
              disabled={isLoading} style={{ minHeight: '200px' }} maxLength={MAX_CHARS}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span
                className="char-count"
                style={{
                  color: charPct >= 0.9 ? 'var(--color-error)' : charPct >= 0.75 ? 'var(--color-warning)' : 'var(--color-text-muted)',
                  fontWeight: charPct >= 0.9 ? 600 : 400,
                }}
              >
                {charCount} / {MAX_CHARS}
              </span>
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={isLoading || content.length === 0} style={{ width: '100%', marginTop: 'var(--space-2)', fontSize: '1em' }}>
            {isLoading ? <><span className="btn-spinner" />Creating Link…</> : <><Share2 size={16} />Create Shareable Link</>}
          </button>
        </form>

        <AnimatePresence mode="wait">
          {generatedLink && !isLinkRevealed && (
            <motion.div key="reveal-prompt" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }} style={{ width: '100%', marginTop: 'var(--space-6)' }}>
              <button type="button" className="reveal-link-btn" onClick={() => setIsLinkRevealed(true)}>
                <Eye size={18} />Click to Reveal Your One-Time Link
              </button>
              <p className="reveal-link-hint">
                <AlertTriangle size={13} style={{ verticalAlign: 'middle' }} />
                {' '}Store it safely — the link won't be shown again after you leave.
              </p>
            </motion.div>
          )}
          {generatedLink && isLinkRevealed && (
            <motion.div key="link-box" className="share-link-container" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
              <h3><Share2 size={15} />Your one-time link (save it now!)</h3>
              <div className="share-link-box">
                <input type="text" value={generatedLink} readOnly aria-label="Generated share link" />
                <button className="copy-btn" onClick={handleCopy} type="button">
                  {copied ? <><Check size={14} />Copied</> : <><Copy size={14} />Copy</>}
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

export default SharePage;