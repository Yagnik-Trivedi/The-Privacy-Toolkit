// src/components/Footer.jsx
import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  const githubProfileUrl = "https://github.com/Yagnik-Trivedi"; 

  return (
    <footer className="main-footer">
      <div className="footer-content">
        
        {/* Left Section: About */}
        <div className="footer-section footer-about">
          <h3>About</h3>
          <p>
            The Privacy Toolkit is a secure, open-source web application
            designed to give you control over your digital privacy.
          </p>
        </div>

        {/* Right Section: Contact */}
        <div className="footer-section footer-contact">
          <h3>Contact</h3>
          <p>Email: trivediyagnik8@gmail.com</p>
          <p>Phone: 9624350103</p>
          <p>
            <a href={githubProfileUrl} target="_blank" rel="noopener noreferrer">
              GitHub Profile
            </a>
          </p>
        </div>

      </div>
      <p className="footer-copyright">
        &copy; 2025 The Privacy Toolkit. All rights reserved.
      </p>
    </footer>
  );
};

export default Footer;