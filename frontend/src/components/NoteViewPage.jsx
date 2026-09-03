// src/components/NoteViewPage.jsx
import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Copy, Check, AlertTriangle, ShieldCheck, Sun, Moon } from 'lucide-react';
import { useTheme } from '../ThemeContext';
import '../ToolPage.css';
import { api } from '../api';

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

const NoteViewPage = () => {
  const [noteContent, setNoteContent] = useState('');
  const [status, setStatus]           = useState('pending');
  const [errorMessage, setErrorMessage] = useState('');
  const [copied, setCopied]           = useState(false);
  const { theme, toggleTheme }        = useTheme();

  const { note_id } = useParams();

  const handleRevealNote = async () => {
    if (!note_id) {
      setStatus('error');
      setErrorMessage('No note ID provided.');
      return;
    }
    setStatus('loading');
    try {
      const response = await api.get(`/get-note/${note_id}`);
      setNoteContent(response.data.content);
      setStatus('revealed');
    } catch (err) {
      setStatus('error');
      const msg = err.response?.data?.error || 'Failed to fetch the note.';
      setErrorMessage(msg);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(noteContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const renderContent = () => {
    switch (status) {
      case 'pending':
        return (
          <motion.div
            key="pending"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            style={{ textAlign: 'center', width: '100%', padding: 'var(--space-4) 0' }}
          >
            <button className="note-reveal-btn" onClick={handleRevealNote}>
              <Flame size={20} />
              Click to Reveal Your Secret Note
            </button>
            <p className="note-reveal-warning">
              <AlertTriangle size={13} />
              This note will self-destruct immediately after you read it.
            </p>
          </motion.div>
        );

      case 'loading':
        return (
          <motion.div
            key="loading"
            className="note-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="global-loading-spinner" />
            <span>Decrypting and loading your secret note…</span>
          </motion.div>
        );

      case 'revealed':
        return (
          <motion.div
            key="revealed"
            className="note-content"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h3>
              <ShieldCheck size={16} />
              This note has now been destroyed
            </h3>
            <pre className="note-pre">{noteContent}</pre>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'var(--space-3)' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCopy}
                style={{ fontSize: '0.85em' }}
              >
                {copied ? <><Check size={14} />Copied!</> : <><Copy size={14} />Copy Note</>}
              </button>
            </div>
          </motion.div>
        );

      case 'error':
      default:
        return (
          <motion.div
            key="error"
            className="note-error"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <h3>
              <Flame size={20} />
              🔥 Message already read and destroyed 🔥
            </h3>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9em', marginTop: 'var(--space-4)' }}>
              {errorMessage || 'This note has already been read or never existed.'}
            </p>
          </motion.div>
        );
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 1rem' }}>
      {/* Floating theme toggle for standalone note viewer */}
      <button
        onClick={toggleTheme}
        className="theme-toggle-btn"
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 50 }}
      >
        {theme === 'dark' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
      </button>

      <div className="tool-container" style={{ maxWidth: '700px', textAlign: 'left' }}>
        <PageHeading text="Ephemeral Note" />
        <p className="tool-subtitle" style={{ width: '100%' }}>
          Someone shared a one-time secret note with you.
        </p>

        <AnimatePresence mode="wait">
          {renderContent()}
        </AnimatePresence>

        <Link to="/" className="back-link" style={{ marginTop: 'var(--space-8)' }}>
          ← Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NoteViewPage;