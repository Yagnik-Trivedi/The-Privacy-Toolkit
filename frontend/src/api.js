// src/api.js
import axios from 'axios';
import { auth } from './firebaseConfig';

// 1. Create a base axios instance
const api = axios.create({
  // --- FINAL RENDER DEPLOYMENT URL ---
  // This must be your permanent public Render URL
  baseURL: 'https://the-privacy-toolkit.onrender.com/api', 
});

// 2. This is an "interceptor" - a function that runs
//    BEFORE every single API request we make, for token verification.
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      // 3. Get the user's Firebase ID Token
      const token = await user.getIdToken();
      
      // 4. Attach it to the Authorization header
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// --- FINAL EXPORT FIX ---
// Exporting as a named export ({ api }) solves the Netlify build error.
export { api };