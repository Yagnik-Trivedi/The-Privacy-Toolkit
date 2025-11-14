// src/components/Header.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebaseConfig';

const Header = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate('/login'); // Redirect to login on logout
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="main-header">
      
      {/* 1. This is your new logo/title */}
      <Link to="/dashboard" className="header-logo-link">
         <span>The Privacy Toolkit</span>
      </Link>
      
      {/* 2. This is your existing button */}
      <button onClick={handleLogout} className="logout-button">
        Logout
      </button>
      
    </header>
  );
};

export default Header;