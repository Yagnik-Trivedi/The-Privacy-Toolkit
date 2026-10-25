// src/firebaseConfig.js

import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Public web config (safe to ship). Analytics is not initialised: no getAnalytics() call.
const firebaseConfig = {
  apiKey: "AIzaSyAxYD8_TppkPSh5fuioDfT9m2xA_bIWkK4",
  authDomain: "privacy-toolkit-6cf19.firebaseapp.com",
  projectId: "privacy-toolkit-6cf19",
  storageBucket: "privacy-toolkit-6cf19.firebasestorage.app",
  messagingSenderId: "330752229966",
  appId: "1:330752229966:web:407d9ac109d1b776a3f91f",
  measurementId: "G-SQ4T76G6BF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and export it
// We will import this `auth` object in our login pages
export const auth = getAuth(app);