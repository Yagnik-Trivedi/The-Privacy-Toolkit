// "This device only" activity ledger. localStorage, never sent anywhere.
const KEY = 'ptk-ledger';
export function readLedger() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
export function addLedger(text, extra = {}) {
  try {
    const next = [{ text, at: Date.now(), ...extra }, ...readLedger()].slice(0, 30);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch { /* storage blocked */ }
}
export function clearLedger() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}
export function ago(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}
