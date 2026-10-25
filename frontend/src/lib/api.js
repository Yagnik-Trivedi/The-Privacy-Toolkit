import axios from 'axios';
import { auth } from '../firebaseConfig';
import { setApiStatus } from './apiStatus';

export const API_BASE = import.meta.env.VITE_API_URL || 'https://the-privacy-toolkit.onrender.com/api';
export const api = axios.create({ baseURL: API_BASE, timeout: 90000 });

// Free hosting sleeps when idle. If a request has no answer after 2.5 s,
// flip the app into "waking" so the UI can explain the wait.
let inFlight = 0;
let wakeTimer = null;

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
  inFlight += 1;
  if (!wakeTimer) wakeTimer = setTimeout(() => setApiStatus('waking'), 2500);
  return config;
});

const settle = (ok) => {
  inFlight = Math.max(0, inFlight - 1);
  if (inFlight === 0 && wakeTimer) { clearTimeout(wakeTimer); wakeTimer = null; }
  setApiStatus(ok ? 'awake' : 'down');
};

api.interceptors.response.use(
  (res) => { settle(true); return res; },
  (err) => { settle(Boolean(err.response)); return Promise.reject(err); },
);

export async function pingHealth() {
  try { await api.get('/health'); } catch { /* status already set */ }
}

// Pulls a readable message out of JSON or Blob error bodies.
export async function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err?.response) return 'Can’t reach the server. Check your connection and try again.';
  const data = err.response.data;
  try {
    if (data instanceof Blob) return JSON.parse(await data.text()).error || fallback;
    return data?.error || fallback;
  } catch { return fallback; }
}
