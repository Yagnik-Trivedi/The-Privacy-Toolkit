// src/components/Header.jsx
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import { ShieldCheck, LogOut, Sun, Moon } from 'lucide-react';
import { useTheme } from '../ThemeContext';

const Header = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate('/login');
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="main-header">
      <Link to="/dashboard" className="header-logo-link">
        <span className="logo-icon">
          <ShieldCheck size={22} strokeWidth={2.2} />
        </span>
        <span>
          The <span className="logo-text-accent">Privacy</span> Toolkit
        </span>
      </Link>

      <div className="header-actions">
        <button
          onClick={toggleTheme}
          className="theme-toggle-btn"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark'
            ? <Sun size={16} strokeWidth={2.2} />
            : <Moon size={16} strokeWidth={2.2} />
          }
        </button>

        <button onClick={handleLogout} className="logout-button" aria-label="Logout">
          <LogOut size={15} strokeWidth={2.2} />
          Logout
        </button>
      </div>
    </header>
  );
};

export default Header;