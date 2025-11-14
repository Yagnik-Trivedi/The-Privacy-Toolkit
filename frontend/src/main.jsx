// src/main.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import AppWrapper from './App'; // <-- This is the crucial fix
import './index.css';
import './ToolPage.css'; // <-- Import your shared CSS here

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppWrapper />
  </React.StrictMode>
);