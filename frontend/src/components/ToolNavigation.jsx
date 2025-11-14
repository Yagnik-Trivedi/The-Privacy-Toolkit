// src/components/ToolNavigation.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';

const ToolNavigation = () => {
  return (
    <nav className="tool-navigation">
      <NavLink to="/stega-encode" className="tool-nav-link">
        Encoder
      </NavLink>
      <NavLink to="/stega-decode" className="tool-nav-link">
        Decoder
      </NavLink>
      <NavLink to="/metadata-view" className="tool-nav-link">
        Viewer
      </NavLink>
      <NavLink to="/metadata-remove" className="tool-nav-link">
        Remover
      </NavLink>
      <NavLink to="/share" className="tool-nav-link">
        Share
      </NavLink>
    </nav>
  );
};

export default ToolNavigation;