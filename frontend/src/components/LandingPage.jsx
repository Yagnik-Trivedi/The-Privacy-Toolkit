import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Eye, ShieldOff, Timer, ArrowRight, ShieldCheck, Sun, Moon } from 'lucide-react';
import '../ToolPage.css';
import SpotlightCard from './animations/SpotlightCard';
import { useTheme } from '../ThemeContext';

const toolFeatures = [
  {
    icon: <Lock size={24} strokeWidth={2} />,
    title: 'Steganography',
    description: 'Hide a secret, password-protected message inside a normal-looking image — invisible to the naked eye.',
  },
  {
    icon: <Eye size={24} strokeWidth={2} />,
    title: 'Metadata Viewer',
    description: 'Reveal all hidden EXIF data (GPS location, camera model, timestamps) saved inside your photos.',
  },
  {
    icon: <ShieldOff size={24} strokeWidth={2} />,
    title: 'Metadata Remover',
    description: 'Strip all identifying metadata from an image before sharing it. Protect your location and device info.',
  },
  {
    icon: <Timer size={24} strokeWidth={2} />,
    title: 'Ephemeral Share',
    description: 'Create a one-time, self-destructing text note shared via a link. Read once, gone forever.',
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const cardVariants = {
  hidden:  { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } },
};

// Word-by-word staggered entrance — safe replacement for GSAP SplitText
const heroWords = 'Privacy Tools That Work'.split(' ');
const wordContainerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const wordVariants = {
  hidden:  { opacity: 0, y: 24, scale: 0.9 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const LandingPage = () => {
  const { theme, toggleTheme } = useTheme();
  const spotlightColor = theme === 'dark'
    ? 'rgba(14, 165, 160, 0.20)'
    : 'rgba(13, 138, 134, 0.12)';

  return (
    <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '0 1.5rem' }}>

      {/* Floating theme toggle for landing page */}
      <button
        onClick={toggleTheme}
        className="theme-toggle-btn"
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 50 }}
      >
        {theme === 'dark' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
      </button>

      {/* ── Hero Section ── */}
      <div style={{ textAlign: 'center', padding: '5rem 1rem 2rem' }}>

        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4em 1em',
            background: 'var(--color-accent-subtle)',
            border: '1px solid var(--color-border-accent)',
            borderRadius: '9999px',
            fontSize: '0.8em',
            fontWeight: 600,
            color: 'var(--color-accent)',
            marginBottom: '1.5rem',
          }}
        >
          <ShieldCheck size={14} />
          Open-source · Client-side encryption · Zero tracking
        </motion.div>

        {/* Static word-by-word animated heading — no GSAP SplitText, no scramble risk */}
        <motion.h1
          className="page-title"
          variants={wordContainerVariants}
          initial="hidden"
          animate="visible"
          style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 0.3em' }}
        >
          {heroWords.map((word, i) => (
            <motion.span key={i} variants={wordVariants} style={{ display: 'inline-block' }}>
              {word}{i < heroWords.length - 1 ? '\u00A0' : ''}
            </motion.span>
          ))}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          style={{
            fontSize: 'clamp(1rem, 2.5vw, 1.2em)',
            color: 'var(--color-text-secondary)',
            maxWidth: '520px',
            margin: '1rem auto 2.5rem',
            lineHeight: 1.7,
          }}
        >
          A suite of open-source privacy utilities — steganography, metadata analysis,
          and ephemeral messaging. Your data never leaves your browser.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75, duration: 0.5 }}
        >
          <Link
            to="/login"
            className="btn-primary"
            style={{ display: 'inline-flex', fontSize: '1.05em', padding: '0.85em 2em' }}
          >
            Get Started — it's free
            <ArrowRight size={18} />
          </Link>
        </motion.div>
      </div>

      {/* ── Feature Cards Grid ── */}
      <motion.div
        className="feature-cards-container"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {toolFeatures.map((tool, index) => (
          <motion.div key={index} variants={cardVariants}>
            <Link to="/login" className="feature-card-link">
              <SpotlightCard spotlightColor={spotlightColor}>
                <div className="feature-card-content">
                  <div className="feature-card-icon-wrap">
                    {tool.icon}
                  </div>
                  <h3>{tool.title}</h3>
                  <p>{tool.description}</p>
                </div>
              </SpotlightCard>
            </Link>
          </motion.div>
        ))}
      </motion.div>

    </div>
  );
};

export default LandingPage;