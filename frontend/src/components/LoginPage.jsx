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
import '../ToolPage.css'; // Import shared styles

// 1. IMPORT SPLITTEXT FOR THE HEADING
import SplitText from './animations/SplitText';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Login successful!');
      navigate('/dashboard'); 
    } catch (err) {
      console.error("Login Error:", err.code, err.message);
      toast.error(err.message); 
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter both email and password.');
      return;
    }
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      toast.success('Sign up successful! Welcome.');
      navigate('/dashboard'); 
    } catch (err) {
      console.error("Sign Up Error:", err.code, err.message);
      if (err.code === 'auth/email-already-in-use') {
        toast.error('This email is already registered. Please log in.');
      } else if (err.code === 'auth/weak-password') {
        toast.error('Password is too weak. Must be at least 6 characters.');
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
      toast.success('Google Sign-In successful!');
      navigate('/dashboard'); 
    } catch (err) {
      console.error("Google Sign-In Error:", err.code, err.message);
      if (err.code !== 'auth/popup-closed-by-user') {
        toast.error('Google Sign-In Failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 2. USE THE NEW LAYOUT
  return (
    <div className="tool-container" style={{ maxWidth: '500px' }}>
      
      <SplitText
        text="Login or Sign Up"
        tag="h2"
        splitType="chars"
        className="page-title"
        textAlign="center"
        delay={50}
        from={{ opacity: 0, y: 20 }}
        to={{ opacity: 1, y: 0 }}
        ease="power3.out"
      />
      
      <form className="tool-form" onSubmit={handleLogin} style={{width: '100%'}}>
        
        <div className="form-group" style={{width: '90%'}}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
            style={{width: '100%'}}
          />
        </div>
        
        <div className="form-group" style={{width: '90%'}}>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            style={{width: '100%'}}
          />
        </div>
        
        <div className="auth-buttons-row">
          <button type="submit" disabled={isLoading}>
            {isLoading ? '...' : 'Login'}
          </button>
          <button type="button" onClick={handleSignUp} disabled={isLoading}>
            {isLoading ? '...' : 'Sign Up'}
          </button>
        </div>
      </form>
      
      <hr className="auth-divider" />
      
      <button 
        onClick={handleGoogleSignIn} 
        disabled={isLoading}
        className="google-button" // Use our new CSS class
      >
        {isLoading ? '...' : 'Sign In with Google'}
      </button>

      <Link to="/" className="back-link" style={{ marginTop: '2em' }}>
        &larr; Back to Home
      </Link>
      
    </div>
  );
};

export default LoginPage;