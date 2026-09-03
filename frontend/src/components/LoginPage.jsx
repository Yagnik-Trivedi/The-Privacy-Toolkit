// src/components/LoginPage.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Eye, EyeOff, LogIn, UserPlus, ShieldCheck, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../ThemeContext';
import '../ToolPage.css';

// Google logo SVG (official colors, inline — no external image)
const GoogleLogo = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
    <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
  </svg>
);

const LoginPage = () => {
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { theme, toggleTheme }    = useTheme();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please enter both email and password.'); return; }
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        toast.error('Incorrect email or password.');
      } else {
        toast.error(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!email || !password) { toast.error('Please enter both email and password.'); return; }
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      toast.success('Account created! Welcome.');
      navigate('/dashboard');
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        toast.error('This email is already registered. Please log in.');
      } else if (err.code === 'auth/weak-password') {
        toast.error('Password must be at least 6 characters.');
      } else {
        toast.error(err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    setIsLoading(true);
    try {
      await signInWithPopup(auth, provider);
      toast.success('Signed in with Google!');
      navigate('/dashboard');
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        toast.error('Google Sign-In failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem 1rem' }}>
      {/* Theme toggle for unauthenticated page — floats top-right */}
      <button
        onClick={toggleTheme}
        className="theme-toggle-btn"
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 50 }}
      >
        {theme === 'dark' ? <Sun size={16} strokeWidth={2.2} /> : <Moon size={16} strokeWidth={2.2} />}
      </button>

      <motion.div
        className="tool-container"
        style={{ maxWidth: '460px' }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* Logo mark */}
        <div style={{
          width: 56, height: 56, borderRadius: 'var(--radius-lg)',
          background: 'var(--color-accent-subtle)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--color-accent)', marginBottom: 'var(--space-4)',
        }}>
          <ShieldCheck size={28} strokeWidth={2} />
        </div>

        {/* Static heading — NO SplitText */}
        <motion.h2
          className="page-title"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        >
          Welcome Back
        </motion.h2>

        <p className="tool-subtitle" style={{ marginBottom: 'var(--space-6)' }}>
          Sign in or create a free account to access your privacy tools.
        </p>

        <form onSubmit={handleLogin} style={{ width: '100%' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} autoComplete="email" />
          </div>

          <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
            <label className="form-label" htmlFor="auth-password">Password</label>
            <div className="password-field-wrapper">
              <input id="auth-password" type={showPassword ? 'text' : 'password'} placeholder="Your password (min. 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} autoComplete="current-password" />
              <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="auth-buttons-row" style={{ marginTop: 'var(--space-6)' }}>
            <button type="submit" className="btn-primary" disabled={isLoading} style={{ flex: 1, fontSize: '0.95em' }} id="btn-login">
              {isLoading ? <><span className="btn-spinner" />Signing in…</> : <><LogIn size={15} />Log In</>}
            </button>
            <button type="button" className="btn-secondary" onClick={handleSignUp} disabled={isLoading} style={{ flex: 1, fontSize: '0.95em' }} id="btn-signup">
              {isLoading ? <><span className="btn-spinner" />…</> : <><UserPlus size={15} />Sign Up</>}
            </button>
          </div>
        </form>

        <div className="auth-divider" style={{ width: '100%', margin: 'var(--space-6) 0' }}>
          <span className="auth-divider-label">or continue with</span>
        </div>

        <button onClick={handleGoogleSignIn} disabled={isLoading} className="google-button" id="btn-google-signin">
          {isLoading ? <><span className="btn-spinner" />Connecting…</> : <><GoogleLogo />Continue with Google</>}
        </button>

        <Link to="/" className="back-link" style={{ marginTop: 'var(--space-8)' }}>
          <ArrowLeft size={15} />Back to Home
        </Link>
      </motion.div>
    </div>
  );
};

export default LoginPage;