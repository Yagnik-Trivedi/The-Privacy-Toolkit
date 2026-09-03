// src/api.js
import axios from 'axios';
import { auth } from './firebaseConfig';
import { toast } from 'react-hot-toast';

// 1. Create a base axios instance
const api = axios.create({
  // --- FINAL RENDER DEPLOYMENT URL ---
  // This must be your permanent public Render URL
  baseURL: 'https://the-privacy-toolkit.onrender.com/api', 
});

// We'll track request start times to show a cold-start warning toast
// if the backend takes longer than 2.5 seconds to respond.
const activeTimers = new Map();

// 2. Request Interceptor
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Set up the cold-start timer
    // We attach a unique ID to the config so we can clear the specific timer on response
    const reqId = Date.now().toString() + Math.random().toString();
    config.reqId = reqId;
    
    const timer = setTimeout(() => {
      activeTimers.set(reqId, {
        ...activeTimers.get(reqId),
        toastId: toast.loading('Waking up the server, this may take a few seconds...', { id: reqId })
      });
    }, 2500); // 2.5 seconds
    
    activeTimers.set(reqId, { timer });
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. Response Interceptor
api.interceptors.response.use(
  (response) => {
    const reqId = response.config?.reqId;
    if (reqId && activeTimers.has(reqId)) {
      const { timer, toastId } = activeTimers.get(reqId);
      clearTimeout(timer);
      if (toastId) toast.dismiss(toastId);
      activeTimers.delete(reqId);
    }
    return response;
  },
  (error) => {
    const reqId = error.config?.reqId;
    if (reqId && activeTimers.has(reqId)) {
      const { timer, toastId } = activeTimers.get(reqId);
      clearTimeout(timer);
      if (toastId) toast.dismiss(toastId);
      activeTimers.delete(reqId);
    }
    return Promise.reject(error);
  }
);

// --- FINAL EXPORT FIX ---
// Exporting as a named export ({ api }) solves the Netlify build error.
export { api };