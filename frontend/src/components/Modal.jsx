// src/components/Modal.jsx
import React from 'react';

// We pass in the 'message' to show and the 'onClose' function
const Modal = ({ message, onClose }) => {
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Stop click from bubbling up to the overlay */}
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>&times;</button>
        <p style={{ fontSize: '1.2em', margin: '1em 0' }}>{message}</p>
        <button onClick={onClose}>OK</button>
      </div>
    </div>
  );
};

export default Modal;