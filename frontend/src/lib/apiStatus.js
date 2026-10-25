// App-wide API status: 'idle' | 'awake' | 'waking' | 'down'.
// Drives the rail pill, the offline banner and the wake-up strip.
import { useSyncExternalStore } from 'react';

let status = 'idle';
let wakingSince = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function setApiStatus(next) {
  if (next === status) return;
  status = next;
  wakingSince = next === 'waking' ? Date.now() : null;
  emit();
}
export const getWakingSince = () => wakingSince;
export function useApiStatus() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => status);
}
