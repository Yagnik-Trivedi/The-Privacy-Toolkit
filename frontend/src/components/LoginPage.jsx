// src/components/LoginPage.jsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { auth } from '../firebaseConfig';
import Modal from './Modal'; // --- Import the Modal ---

const LoginPage = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // --- Renamed 'error' to 'modalMessage' ---
  const [modalMessage, setModalMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setModalMessage('');
    if (!email || !password) {
      setModalMessage('Please enter both email and password.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      onLoginSuccess();
    } catch (err) {
      console.error("Login Error:", err.code, err.message);
      if (err.code === 'auth/invalid-credential') {
        setModalMessage('Incorrect email or password. Please try again.');
      } else if (err.code === 'auth/invalid-email') {
        setModalMessage('Please enter a valid email address.');
      } else {
        setModalMessage('Login Failed. Please try again later.');
      }
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setModalMessage('');
    if (!email || !password) {
      setModalMessage('Please enter both email and password.');
      return;
    }
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      // Show a success message before redirecting
      setModalMessage('Sign up successful! You are now logged in.');
      // We can add a small delay or let the user click OK
      setTimeout(onLoginSuccess, 2000); // Redirect after 2 seconds
    } catch (err) {
      console.error("Sign Up Error:", err.code, err.message);
      if (err.code === 'auth/email-already-in-use') {
        setModalMessage('This email is already registered. Please try logging in.');
      } else if (err.code === 'auth/weak-password') {
        setModalMessage('Password is too weak. Must be at least 6 characters.');
      } else if (err.code === 'auth/invalid-email') {
        setModalMessage('Please enter a valid email address.');
      } else {
        setModalMessage('Sign Up Failed. Please try again later.');
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setModalMessage('');
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      onLoginSuccess();
    } catch (err) {
      console.error("Google Sign-In Error:", err.code, err.message);
      if (err.code === 'auth/popup-closed-by-user') {
        setModalMessage('Google Sign-In cancelled.');
      } else {
        setModalMessage('Google Sign-In Failed. Please try again.');
      }
    }
  };

  return (
    <> {/* --- Use a Fragment to render modal outside the container --- */}
      <div className="auth-container">
        <h1>Login or Sign Up</h1>
        
        <form className="auth-form" onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
          {/* --- Removed the inline <p> error message --- */}
          
          <div className="auth-buttons">
            <button type="submit">Login</button>
            <button type="button" onClick={handleSignUp}>Sign Up</button>
          </div>
        </form>
        
        <hr style={{ width: '100%', margin: '2em 0' }} />
        
        <button onClick={handleGoogleSignIn} style={{ width: '300px' }}>
          Sign In with Google
        </button>

        <br />
        <Link to="/">
          <button>Back to Home</button>
        </Link>
      </div>

      {/* --- Render the modal if there's a message --- */}
      {modalMessage && (
        <Modal 
          message={modalMessage} 
          onClose={() => setModalMessage('')} 
        />
      )}
    </>
  );
};

export default LoginPage;