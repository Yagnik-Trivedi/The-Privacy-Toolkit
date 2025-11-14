// src/components/LandingPage.jsx
import React from 'react';
import { Link } from 'react-router-dom'; // Use Link for better navigation

const LandingPage = () => {
  return (
    <div>
      <h1>Welcome to the Privacy Toolkit</h1>
      <p>Your one-stop shop for privacy tools.</p>
      <br />
      <Link to="/login">
        <button>Login or Sign Up</button>
      </Link>
    </div>
  );
};

export default LandingPage;