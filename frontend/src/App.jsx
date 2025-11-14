import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth, AuthProvider } from './AuthContext';
import { AnimatePresence, motion } from 'framer-motion'; // <-- 1. IMPORT
import { Toaster, toast } from 'react-hot-toast';
import LoginPage from './components/LoginPage';
import DashboardPage from './components/DashboardPage';
import Header from './components/Header';
import LandingPage from './components/LandingPage';
import StegaEncodePage from './components/StegaEncodePage';
import StegaDecodePage from './components/StegaDecodePage';
import MetadataViewPage from './components/MetadataViewPage';
import MetadataRemovePage from './components/MetadataRemovePage';
import SharePage from './components/SharePage';
import NoteViewPage from './components/NoteViewPage';
import DarkVeil from './components/animations/DarkVeil';
import Footer from './components/Footer';

// --- Page Transition Animation ---
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20
  },
  in: {
    opacity: 1,
    y: 0
  },
  out: {
    opacity: 0,
    y: -20
  }
};

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.5
};

// --- AnimatedRoutes Component ---
// We have to put the Routes in a separate component to use the `useLocation` hook
const AnimatedRoutes = () => {
  const location = useLocation();
  const { currentUser } = useAuth();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* --- Public Routes --- */}
        <Route path="/" element={
          <motion.div initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
            {!currentUser ? <LandingPage /> : <Navigate to="/dashboard" />}
          </motion.div>
        }/>
        <Route path="/login" element={
          <motion.div initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
            {!currentUser ? <LoginPage /> : <Navigate to="/dashboard" />}
          </motion.div>
        }/>
        <Route path="/get-note/:note_id" element={
          <motion.div initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
            <NoteViewPage />
          </motion.div>
        }/>

        {/* --- Protected Routes --- */}
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/stega-encode" element={<ProtectedRoute><StegaEncodePage /></ProtectedRoute>} />
        <Route path="/stega-decode" element={<ProtectedRoute><StegaDecodePage /></ProtectedRoute>} />
        <Route path="/metadata-view" element={<ProtectedRoute><MetadataViewPage /></ProtectedRoute>} />
        <Route path="/metadata-remove" element={<ProtectedRoute><MetadataRemovePage /></ProtectedRoute>} />
        <Route path="/share" element={<ProtectedRoute><SharePage /></ProtectedRoute>} />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to={currentUser ? "/dashboard" : "/"} />} />
      </Routes>
    </AnimatePresence>
  );
};

// --- Protected Route Component (with animation) ---
const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>; // You could replace this with your LoadingOverlay
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Wrap the protected child in its own motion.div
  return (
    <motion.div initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
      {children}
    </motion.div>
  );
};

// --- Main App Component ---
// --- Main App Component ---
function App() {
  const { currentUser } = useAuth();

  return (
    <div className="app-container">
      {/* --- ADD THIS TOASTER COMPONENT --- */}
      <Toaster
        position="top-right"
        toastOptions={{
          // Define default options
          className: '',
          duration: 5000,
          style: {
            background: '#2a2a2a',
            color: '#fff',
            border: '1px solid #555'
          },
          // Default options for specific types
          success: {
            style: {
              background: '#2a2a2a',
              border: '1px solid #00ff41', // Matrix Green border
            },
          },
          error: {
            style: {
              background: '#2a2a2a',
              border: '1px solid #ff00c1', // Glitch Magenta border
            },
          },
        }}
      />
      
      <div className="global-background">
        <DarkVeil 
          noiseIntensity={0.03}
          scanlineIntensity={0.05}
          warpAmount={0.1}
          speed={0.3}
        />
      </div>

      {currentUser && <Header />}
      
      <main>
        <AnimatedRoutes />
      </main>
      <Footer />
    </div>
  );
}

// --- Main export with AuthProvider wrapper ---
const AppWrapper = () => (
  <AuthProvider>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </AuthProvider>
);

export default AppWrapper;