// Hides an encrypted message in the lowest bit of each red, green and blue value
// of a picture, row by row. Everything happens in the browser.
// The format is the one of backend/utils.py, so old pictures stay readable:
// 4 bytes of length, then salt (16), nonce (16), tag (16) and the encrypted text.
const ROUNDS = 100000;
const OVERHEAD = 48;
const MAX_CHARS = 420;
// The old reader takes anything longer for an ordinary photo.
const MAX_PAYLOAD = MAX_CHARS * 4 + OVERHEAD;
const MAX_VALUES = (4 + MAX_PAYLOAD) * 8;
const MAX_PIXELS = 10e6;
const MAX_FILE = 20 * 1024 * 1024;
const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const fail = (kind, text) => Object.assign(new Error(text), { kind });
const broken = () => fail('error', 'This picture is damaged or incomplete.');

async function deriveKey(password, salt, use) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, base, { name: 'AES-GCM', length: 256 }, false, [use]);
}

// Web Crypto keeps the tag after the text, the format keeps it before.
async function encrypt(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const nonce = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, salt, 'encrypt');
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, new TextEncoder().encode(text)));
  const payload = new Uint8Array(32 + sealed.length);
  payload.set(salt);
  payload.set(nonce, 16);
  payload.set(sealed.subarray(-16), 32);
  payload.set(sealed.subarray(0, -16), OVERHEAD);
  return payload;
}

async function decrypt(payload, password) {
  const key = await deriveKey(password, payload.slice(0, 16), 'decrypt');
  const sealed = new Uint8Array(payload.length - 32);
  sealed.set(payload.subarray(OVERHEAD));
  sealed.set(payload.subarray(32, OVERHEAD), payload.length - OVERHEAD);
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.slice(16, 32) }, key, sealed);
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(text);
}

// The nearest neighbour as PNG defines it. a: left, b: above, c: above left.
function paeth(a, b, c) {
  const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}
const FILTERS = [() => 0, (a) => a, (a, b) => b, (a, b) => (a + b) >> 1, paeth];

async function inflate(parts, length) {
  const reader = new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(length);
  let at = 0;
  try {
    while (at < length) {
      const { done, value } = await reader.read();
      if (done) break;
      out.set(value.subarray(0, length - at), at);
      at += value.length;
    }
  } catch { /* cut off or damaged: judged by how much was read */ }
  reader.cancel().catch(() => {});
  if (at < length) throw broken();
  return out;
}

/**
 * The first red, green and blue values of a PNG, straight from the file: some
 * browsers change canvas pixels slightly, and one wrong bit destroys the message.
 * Null for other files and for rarer kinds of PNG.
 */
async function readPng(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 33 || SIGNATURE.some((b, i) => bytes[i] !== b)) return null;
  const view = new DataView(bytes.buffer);
  const width = view.getUint32(16), height = view.getUint32(20);
  const [depth, colour, , , interlaced] = bytes.subarray(24, 29);
  if (depth !== 8 || (colour !== 2 && colour !== 6) || interlaced) return null;
  if (!width || !height || width * height > MAX_PIXELS) throw broken();

  const parts = [];
  for (let at = 8; at + 8 <= bytes.length;) {
    const length = view.getUint32(at);
    if (String.fromCharCode(...bytes.subarray(at + 4, at + 8)) === 'IDAT') parts.push(bytes.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }

  const step = colour === 6 ? 4 : 3; // 6 has transparency, which holds nothing
  const stride = width * step;
  const rows = Math.min(height, Math.ceil(MAX_VALUES / (width * 3)));
  const raw = await inflate(parts, rows * (stride + 1));
  const px = new Uint8Array(rows * stride);
  const values = new Uint8Array(rows * width * 3);
  let n = 0;
  for (let y = 0; y < rows; y++) {
    const guess = FILTERS[raw[y * (stride + 1)]];
    if (!guess) throw broken();
    for (let i = 0; i < stride; i++) {
      const at = y * stride + i;
      const left = i >= step, up = y > 0;
      px[at] = raw[at + y + 1] + guess(left ? px[at - step] : 0, up ? px[at - stride] : 0, left && up ? px[at - stride - step] : 0);
      if (i % step < 3) values[n++] = px[at];
    }
  }
  return values;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

function chunk(name, data) {
  const out = new Uint8Array(data.length + 12);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i);
  out.set(data, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) crc = CRC[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(data.length + 8, ~crc);
  return out;
}

/** A plain RGB PNG of RGBA pixels. Not the canvas: see readPng. */
async function writePng({ width, height, data }) {
  const stride = width * 3;
  const packer = new CompressionStream('deflate');
  const packed = new Response(packer.readable).arrayBuffer();
  const writer = packer.writable.getWriter();
  let pause = performance.now();
  let above = new Uint8Array(stride), row = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0, i = 0, at = y * width * 4; x < width; x++, at += 4) {
      row[i++] = data[at]; row[i++] = data[at + 1]; row[i++] = data[at + 2];
    }
    // Use the filter that leaves the smallest numbers, as PNG writers do: the file gets much smaller.
    // A sample of the row is enough to choose, and keeps large photos fast.
    const rest = (f, i) => (row[i] - FILTERS[f](i > 2 ? row[i - 3] : 0, above[i], i > 2 ? above[i - 3] : 0)) & 255;
    let best = 0, least = Infinity;
    for (let f = 0; f < FILTERS.length; f++) {
      let sum = 0;
      for (let i = 0; i < stride; i += 13) { const v = rest(f, i); sum += v < 128 ? v : 256 - v; }
      if (sum < least) { least = sum; best = f; }
    }
    const line = new Uint8Array(stride + 1);
    line[0] = best;
    for (let i = 0; i < stride; i++) line[i + 1] = rest(best, i);
    await writer.write(line);
    if (performance.now() - pause > 50) { // let the page react during large photos
      await new Promise((done) => { setTimeout(done); });
      pause = performance.now();
    }
    [above, row] = [row, above];
  }
  await writer.close();
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 2], 8);
  return new Blob(
    [new Uint8Array(SIGNATURE), chunk('IHDR', header), chunk('IDAT', new Uint8Array(await packed)), chunk('IEND', new Uint8Array())],
    { type: 'image/png' },
  );
}

/** The pixels of any picture the browser can show. 'none' leaves colours exactly as they are stored. */
export async function drawPixels(file, colorSpaceConversion = 'default') {
  const bmp = await createImageBitmap(file, { colorSpaceConversion }).catch(() => { throw broken(); });
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; // behind see-through pictures, which would turn black
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0);
  bmp.close?.();
  return ctx.getImageData(0, 0, c.width, c.height);
}

function checkBrowser() {
  if (typeof DecompressionStream === 'undefined' || !globalThis.crypto?.subtle) throw fail('error', 'This browser is too old for this tool. Please update it.');
}

/** Hides a message in { width, height, data } (RGBA, changed in place) and returns a PNG. */
export async function hideMessage(pixels, message, password) {
  checkBrowser();
  if ([...message].length > MAX_CHARS) throw fail('error', `This message is too long. The limit is ${MAX_CHARS} characters.`);
  const payload = await encrypt(message, password);
  const all = new Uint8Array(4 + payload.length);
  new DataView(all.buffer).setUint32(0, payload.length);
  all.set(payload, 4);
  const { width, height, data } = pixels;
  if (all.length * 8 > width * height * 3) throw fail('error', 'This image is too small for the message. Use a bigger picture.');
  for (let i = 0; i < all.length * 8; i++) {
    const at = Math.floor(i / 3) * 4 + (i % 3); // skip every fourth value: transparency is not saved
    data[at] = (data[at] & 254) | ((all[i >> 3] >> (7 - (i & 7))) & 1);
  }
  const png = await writePng(pixels);
  if (png.size > MAX_FILE) throw fail('error', 'The finished picture would be over 20 MB, too big to open again. Use a smaller photo.');
  return png;
}

/** The hidden message. Fails with kind 'password', 'none' (no message) or 'error'. */
export async function revealMessage(file, password, draw = (f) => drawPixels(f, 'none')) {
  checkBrowser();
  let values = await readPng(file);
  if (!values) values = (await draw(file)).data.subarray(0, Math.ceil(MAX_VALUES / 3) * 4).filter((_, i) => i % 4 < 3);
  const bytes = (from, count) => Uint8Array.from({ length: count }, (_, n) => {
    let byte = 0;
    for (let k = 0; k < 8; k++) byte = (byte << 1) | (values[(from + n) * 8 + k] & 1);
    return byte;
  });
  const length = new DataView(bytes(0, 4).buffer).getUint32(0);
  // The low bits of an ordinary photo are noise, which reads as a huge length.
  if (length < OVERHEAD || length > MAX_PAYLOAD || (4 + length) * 8 > values.length) throw fail('none', 'No secret message was found in this image.');
  try {
    return await decrypt(bytes(4, length), password);
  } catch {
    throw fail('password', 'Incorrect password. Please try again.');
  }
}
