// src/App.jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth, AuthProvider } from './AuthContext';
import { useTheme, ThemeProvider } from './ThemeContext';
import { AnimatePresence, motion } from 'framer-motion';
import { Toaster } from 'react-hot-toast';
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
import ChatWidget from './components/ChatWidget';

// --- Page Transition Animation ---
const pageVariants = {
  initial: { opacity: 0, y: 16 },
  in:      { opacity: 1, y: 0 },
  out:     { opacity: 0, y: -12 },
};

const pageTransition = {
  type: 'tween',
  ease: [0.4, 0, 0.2, 1],
  duration: 0.35,
};

// --- AnimatedRoutes Component ---
const AnimatedRoutes = () => {
  const location = useLocation();
  const { currentUser } = useAuth();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Routes */}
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

        {/* Protected Routes */}
        <Route path="/dashboard"       element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/stega-encode"    element={<ProtectedRoute><StegaEncodePage /></ProtectedRoute>} />
        <Route path="/stega-decode"    element={<ProtectedRoute><StegaDecodePage /></ProtectedRoute>} />
        <Route path="/metadata-view"   element={<ProtectedRoute><MetadataViewPage /></ProtectedRoute>} />
        <Route path="/metadata-remove" element={<ProtectedRoute><MetadataRemovePage /></ProtectedRoute>} />
        <Route path="/share"           element={<ProtectedRoute><SharePage /></ProtectedRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to={currentUser ? "/dashboard" : "/"} />} />
      </Routes>
    </AnimatePresence>
  );
};

// --- Protected Route with proper loading state ---
const ProtectedRoute = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="global-loading">
        <div className="global-loading-spinner" />
        <span>Loading…</span>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return (
    <motion.div initial="initial" animate="in" exit="out" variants={pageVariants} transition={pageTransition}>
      {children}
    </motion.div>
  );
};

// --- Main App ---
function App() {
  const { currentUser } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="app-container">
      {/* Dynamic theme-aware toast notifications */}
      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ top: 70 }}
        toastOptions={{
          duration: 4500,
          style: {
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.9em',
            fontWeight: 500,
            background: isDark ? 'rgba(17, 24, 35, 0.95)' : 'rgba(255, 255, 255, 0.95)', /* surface */
            backdropFilter: 'blur(16px)',
            color: isDark ? '#E8EDF0' : '#0F172A',
            border: isDark ? '1px solid #22303F' : '1px solid #E2E8F0',
            borderRadius: '10px',
            boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.5)' : '0 8px 24px rgba(13,148,136,0.10)',
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: isDark ? '#34D399' : '#059669',
              secondary: isDark ? '#111823' : '#FFFFFF',
            },
            style: {
              border: isDark ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid rgba(5, 150, 105, 0.35)',
            },
          },
          error: {
            iconTheme: {
              primary: isDark ? '#F87171' : '#DC2626',
              secondary: isDark ? '#111823' : '#FFFFFF',
            },
            style: {
              border: isDark ? '1px solid rgba(248, 113, 113, 0.35)' : '1px solid rgba(220, 38, 38, 0.35)',
            },
          },
        }}
      />

      {/* Animated background */}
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

      {currentUser && <ChatWidget />}

      <Footer />
    </div>
  );
}

// --- Export with providers ---
const AppWrapper = () => (
  <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
);

export default AppWrapper;