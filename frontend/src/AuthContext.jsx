// src/AuthContext.jsx
import React, { useContext, useState, useEffect } from 'react';
import { auth } from './firebaseConfig'; // Import auth from your firebase config
import { onAuthStateChanged } from 'firebase/auth';

const AuthContext = React.createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // This listener from Firebase checks for auth state changes
    const unsubscribe = onAuthStateChanged(auth, user => {
      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe; // This cleans up the listener
  }, []);

  const value = {
    currentUser,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {/* THIS IS THE FIX! We removed {!loading && ...}
        Now the app will always render. The ProtectedRoute
        will handle the loading state.
      */}
      {children}
    </AuthContext.Provider>
  );
}