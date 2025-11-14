// src/components/Header.jsx
import React from 'react';
import { auth } from '../firebaseConfig';
import { signOut } from 'firebase/auth';

const Header = () => {
  const handleLogout = () => {
    signOut(auth).catch((err) => console.error("Logout failed:", err));
  };

  return (
    <header style={{ width: '100%', padding: '1em', background: '#333' }}>
      <button onClick={handleLogout}>Logout</button>
    </header>
  );
};

export default Header;