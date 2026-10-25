import WORDS from './words';

export function generatePassphrase(n = 4) {
  const idx = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(idx, (v) => WORDS[v % WORDS.length]).join('-');
}

// 0–4 segments. Rough entropy estimate, honest about short passwords.
export function strength(pw) {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const bits = pw.length * Math.log2(pool || 1);
  if (bits < 28) return 1;
  if (bits < 45) return 2;
  if (bits < 65) return 3;
  return 4;
}
export const STRENGTH_LABEL = ['', 'WEAK', 'FAIR', 'GOOD', 'STRONG'];
