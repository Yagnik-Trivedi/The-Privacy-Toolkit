// src/components/StegaEncodePage.jsx
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import '../ToolPage.css';
import {api} from '../api';
import { toast } from 'react-hot-toast';

// Import our custom components
import { convertToPng } from '../utils/converter';
import LoadingOverlay from './LoadingOverlay';
import ToolNavigation from './ToolNavigation';
import SplitText from './animations/SplitText';

const StegaEncodePage = () => {
    // Note: Removed the temporary logic for turning off the LoadingOverlay
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [fileName, setFileName] = useState('Drop image here or click to choose');
    const [loadingMessage, setLoadingMessage] = useState('');

    const fileInputRef = useRef();

    // --- Drag and Drop Handlers (Standard) ---
    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };
    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            setFile(droppedFile);
            setFileName(droppedFile.name);
        }
    };
    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setFileName(selectedFile.name);
        }
    };
    const handleDropZoneClick = () => {
        fileInputRef.current.click();
    };
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Frontend check for message length (Optional, but good UX)
        const MAX_WORDS = 60;
        const wordCount = message.trim().split(/\s+/).filter(word => word.length > 0).length;
        
        if (wordCount > MAX_WORDS) {
            toast.error(`Message is too long. Maximum allowed is ${MAX_WORDS} words.`);
            return;
        }

        if (!file || !message || !password) {
            toast.error('Please fill in all fields and select a file.');
            return;
        }
        setLoadingMessage('Encoding secret message...');
        setIsLoading(true);
        
        try {
            // 1. Client-side conversion to PNG (Bug Fix)
            const pngBlob = await convertToPng(file);
            const formData = new FormData();
            formData.append('file', pngBlob, 'image.png');
            formData.append('message', message);
            formData.append('password', password);
            
            const response = await api.post('/stega-encode', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                responseType: 'blob',
            });
            
            // 2. Prepare Download Payload
            const originalFileName = file.name.split('.').slice(0, -1).join('.');
            
            // --- FILE DOWNLOAD EXECUTION ---
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `encoded_${originalFileName}.png`);
            
            document.body.appendChild(link);
            link.click();

            // --- 3. SYNCHRONOUS CLEANUP with Safety Wrapper ---
            try {
                link.parentNode.removeChild(link);
                window.URL.revokeObjectURL(url);
            } catch (cleanupError) {
                console.warn("Download link cleanup failed:", cleanupError);
            }
            // --- END SAFETY WRAPPER ---

            toast.success('Success! Your encoded image has been downloaded.');
            
            // 4. Final Cleanup (Form reset)
            setFile(null);
            setMessage('');
            setPassword('');
            setFileName('Drop image here or click to choose');
            fileInputRef.current.value = null;

            setIsLoading(false); // <-- HIDE LOADER LAST (Success path)

        } catch (err) {
            console.error('Encoding Error:', err);
            let errorMsg = 'An unknown error occurred. Please try again.';
            
            if (err.response && err.response.data) {
                try {
                    // Custom error handling for server errors (like 413 File Too Large)
                    const errText = await err.response.data.text();
                    const errJson = JSON.parse(errText);
                    if (errJson.error) {
                        errorMsg = errJson.error;
                    }
                } catch (e) {
                    errorMsg = 'Could not process the request.';
                }
            }
            toast.error(errorMsg);

            setIsLoading(false); // <-- HIDE LOADER LAST (Error path)
        }
    };

    return (
        <>
            {isLoading && <LoadingOverlay message={loadingMessage} />}
            <ToolNavigation />
            
            <div className="tool-container">
                <SplitText
                    text="Steganography (Encoder)"
                    tag="h2"
                    splitType="chars"
                    className="page-title"
                    textAlign="center"
                    delay={50}
                    from={{ opacity: 0, y: 20 }}
                    to={{ opacity: 1, y: 0 }}
                    ease="power3.out"
                />
                <p>Hide a secret, password-protected message inside an image.</p>
                
                <form onSubmit={handleSubmit} style={{ width: '100%' }}>
                    
                    <textarea
                        // === NEW: MESSAGE LIMIT IN PLACEHOLDER ===
                        placeholder="Your secret message (max 60 words)..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        disabled={isLoading}
                        style={{ 
                            width: '90%', 
                            minHeight: '100px', 
                            marginBottom: '1em',
                            backgroundColor: '#333',
                            color: '#eee',
                            border: '1px solid #555',
                            borderRadius: '5px',
                            padding: '10px'
                        }}
                    />

                    <input
                        type="password"
                        placeholder="A password to protect your message"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={isLoading}
                        style={{ width: '90%', marginBottom: '1em' }}
                    />

                    {/* --- THIS IS THE DROPZONE UI --- */}
                    <div 
                        className={`file-drop-zone ${isDragging ? 'drag-over' : ''}`}
                        onClick={handleDropZoneClick}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        {fileName}
                        {/* === NEW: IMAGE LIMIT IN DROP ZONE === */}
                        <p>Max Resolution: 10MP. Accepts: JPG, PNG, WEBP, etc.</p>
                    </div>
                    
                    <input 
                        type="file"
                        onChange={handleFileChange}
                        ref={fileInputRef}
                        accept="image/*"
                        disabled={isLoading}
                        className="file-input-hidden"
                    />
                    
                    <button 
                        type="submit" 
                        disabled={isLoading}
                        style={{ width: '90%', marginTop: '1.5em' }}
                    >
                        {isLoading ? 'Encoding...' : 'Encode & Download'}
                    </button>
                    
                </form>

                <Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link>
            </div>
        </>
    );
};

export default StegaEncodePage;