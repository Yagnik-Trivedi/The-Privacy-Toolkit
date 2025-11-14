// src/api.js
import axios from 'axios';
import { auth } from './firebaseConfig';

// 1. Create a base axios instance
const api = axios.create({
  baseURL: 'http://127.0.0.1:5000/api', // Our Flask backend URL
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