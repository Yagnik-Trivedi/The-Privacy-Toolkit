// Zero-knowledge burn notes: the note is encrypted in the browser with a
// random AES-GCM key. The key travels only in the link's #fragment, which
// browsers never send to a server, so the server stores ciphertext it can't read.
const PREFIX = 'zk1:';
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function encryptNote(text) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  const raw = await crypto.subtle.exportKey('raw', key);
  return { payload: `${PREFIX}${b64u(iv)}.${b64u(ct)}`, key: b64u(raw) };
}

export const isEncrypted = (payload) => typeof payload === 'string' && payload.startsWith(PREFIX);
export const hasValidNoteKey = (key) => key === null || (typeof key === 'string' && /^[A-Za-z0-9_-]{43}$/.test(key));

export async function decryptNote(payload, keyB64) {
  const [ivB, ctB] = payload.slice(PREFIX.length).split('.');
  const key = await crypto.subtle.importKey('raw', unb64u(keyB64), 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(ivB) }, key, unb64u(ctB));
  return new TextDecoder().decode(pt);
}
