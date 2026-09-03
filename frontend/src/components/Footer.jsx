// src/components/Footer.jsx
import React from 'react';
import { GitFork, Mail, Phone, ShieldCheck } from 'lucide-react';

const Footer = () => {
  const githubProfileUrl = "https://github.com/Yagnik-Trivedi";

  return (
    <footer className="main-footer">
      <div className="footer-content">

        {/* About */}
        <div className="footer-section footer-about">
          <h3>
            <ShieldCheck size={16} strokeWidth={2.2} style={{ color: 'var(--color-accent-light)' }} />
            About
          </h3>
          <p>
            The Privacy Toolkit is a secure, open-source web application
            designed to give you full control over your digital privacy.
            All encryption runs client-side — your data never leaves your device.
          </p>
        </div>

        {/* Contact */}
        <div className="footer-section footer-contact">
          <h3>Contact</h3>
          <div className="footer-contact-item">
            <Mail size={14} style={{ color: 'var(--color-accent-light)', flexShrink: 0 }} />
            <span>trivediyagnik8@gmail.com</span>
          </div>
          <div className="footer-contact-item">
            <Phone size={14} style={{ color: 'var(--color-accent-light)', flexShrink: 0 }} />
            <span>9624350103</span>
          </div>
          <div className="footer-contact-item">
            <GitFork size={14} style={{ color: 'var(--color-accent-light)', flexShrink: 0 }} />
            <a href={githubProfileUrl} target="_blank" rel="noopener noreferrer">
              GitHub Profile
            </a>
          </div>
        </div>

      </div>

      <p className="footer-copyright">
        © 2025 The Privacy Toolkit · Open-source & privacy-first
      </p>
    </footer>
  );
};

export default Footer;