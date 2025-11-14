// src/api.js
import axios from 'axios';
import { auth } from './firebaseConfig';

// 1. Create a base axios instance
const api = axios.create({
  // --- UPDATED BASEURL ---
  // This must be your public ngrok URL to allow the live Netlify site to connect.
  baseURL: 'https://vainglorious-jonie-lichenid.ngrok-free.app/api', 
});

// 2. This is an "interceptor" - a function that runs
//    BEFORE every single API request we make.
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

export default api;