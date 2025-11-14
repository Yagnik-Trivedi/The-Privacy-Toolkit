import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, AuthProvider } from './AuthContext'; // Assuming you have this
import LoginPage from './components/LoginPage';
import DashboardPage from './components/DashboardPage';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import StegaEncodePage from './components/StegaEncodePage';
import StegaDecodePage from './components/StegaDecodePage';
import MetadataViewPage from './components/MetadataViewPage';
import MetadataRemovePage from './components/MetadataRemovePage';
import SharePage from './components/SharePage';         // <-- 1. IMPORT
import NoteViewPage from './components/NoteViewPage';     // <-- 2. IMPORT

// --- Main App Component ---
function App() {
  const { currentUser } = useAuth();

  return (
    <div className="app-container">
      {/* Show Header on all pages except Landing/Login if user is logged in */}
      {currentUser && <Header />}
      
      <main>
        <Routes>
          {/* --- Public Routes --- */}
          <Route path="/" element={!currentUser ? <LandingPage /> : <Navigate to="/dashboard" />} />
          <Route path="/login" element={!currentUser ? <LoginPage /> : <Navigate to="/dashboard" />} />
          
          {/* 3. ADD THE PUBLIC NOTE VIEWING ROUTE */}
          <Route path="/get-note/:note_id" element={<NoteViewPage />} />

          {/* --- Protected Routes --- */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }/>
          <Route path="/stega-encode" element={
            <ProtectedRoute>
              <StegaEncodePage />
            </ProtectedRoute>
          }/>
          <Route path="/stega-decode" element={
            <ProtectedRoute>
              <StegaDecodePage />
            </ProtectedRoute>
          }/>
          <Route path="/metadata-view" element={
            <ProtectedRoute>
              <MetadataViewPage />
            </ProtectedRoute>
          }/>
          <Route path="/metadata-remove" element={
            <ProtectedRoute>
              <MetadataRemovePage />
            </ProtectedRoute>
          }/>
          
          {/* 4. ADD THE PROTECTED SHARE PAGE ROUTE */}
          <Route path="/share" element={
            <ProtectedRoute>
              <SharePage />
            </ProtectedRoute>
          }/>

          {/* Fallback route */}
          <Route path="*" element={<Navigate to={currentUser ? "/dashboard" : "/"} />} />
          
        </Routes>
      </main>
    </div>
  );
}

// --- Protected Route Component ---
// This component protects routes from unauthenticated users
const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>; // Or a spinner component
  }

  if (!currentUser) {
    // If not logged in, redirect to the login page
    return <Navigate to="/login" replace />;
  }

  // If logged in, render the child component (the page)
  return children;
};

// --- Main export with AuthProvider wrapper ---
// This ensures the whole app has access to auth context
const AppWrapper = () => (
  <AuthProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </AuthProvider>
);

export default AppWrapper;