import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { hideMessage, revealMessage } from '../src/lib/stega.js';

// "old" pictures were made by stega_encode in backend/utils.py. "new" ones were made by
// hideMessage, and backend/tests/test_backend.py reads them with the old stega_decode.
// old-saved-again.png is old-longest.png with a transparency channel and every kind of PNG row filter.
const read = (name) => readFileSync(new URL(`./pictures/${name}`, import.meta.url));
const pictures = JSON.parse(read('pictures.json'));
const photo = pictures.old[0];

const pixels = (width, height, value = (i) => (i * 37) % 251) => ({ width, height, data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i % 4 === 3 ? 255 : value(i))) });
const fails = (kind) => (e) => { assert.equal(e.kind, kind); return true; };
const noCanvas = () => assert.fail('read through a canvas');

for (const { file, message, password } of [...pictures.old, ...pictures.new]) {
  test(`${file} can be read`, async () => {
    assert.equal(await revealMessage(new Blob([read(file)]), password, noCanvas), message);
  });
}

test('a message comes back as it was written', async () => {
  for (const message of ['hi', ' two\nlines ', '\ufeffनमस्ते 🔐', 'x'.repeat(420)]) {
    const png = await hideMessage(pixels(70, 50), message, 'pässwörd 🔑');
    assert.equal(await revealMessage(png, 'pässwörd 🔑', noCanvas), message);
  }
});
test('salt and nonce are new every time', async () => {
  const seen = new Set();
  for (let n = 0; n < 3; n++) {
    const px = pixels(30, 30);
    await hideMessage(px, 'hi', 'pw');
    const bits = px.data.filter((_, i) => i % 4 < 3).map((v) => v & 1);
    for (const at of [4, 20]) seen.add(bits.slice(at * 8, (at + 16) * 8).join(''));
  }
  assert.equal(seen.size, 6);
});
test('the PNG ends with the checksum every PNG ends with', async () => {
  const png = Buffer.from(await (await hideMessage(pixels(30, 30), 'hi', 'pw')).arrayBuffer());
  assert.equal(png.subarray(-12).toString('hex'), '0000000049454e44ae426082');
});
test('only the lowest bits change', async () => {
  const before = pixels(30, 30), after = pixels(30, 30);
  await hideMessage(after, 'hi', 'pw');
  assert.ok(before.data.every((v, i) => (i % 4 === 3 ? v === after.data[i] : v >> 1 === after.data[i] >> 1)));
});
test('a picture that is just big enough works, one pixel less does not', async () => {
  // 4 + 48 + 2 bytes are 432 bits: 144 pixels.
  assert.equal(await revealMessage(await hideMessage(pixels(144, 1), 'hi', 'pw'), 'pw'), 'hi');
  await assert.rejects(hideMessage(pixels(143, 1), 'hi', 'pw'), /too small/);
});
test('a message the old reader would refuse is not hidden', async () => {
  await assert.rejects(hideMessage(pixels(100, 100), 'x'.repeat(421), 'pw'), /too long/);
});
test('a wrong password is said to be one', async () => {
  await assert.rejects(revealMessage(new Blob([read(photo.file)]), 'wrong'), fails('password'));
});
test('one changed bit is noticed', async () => {
  const px = pixels(30, 30, () => 0);
  const change = async (file) => ({ data: px.data, file });
  await hideMessage(px, 'hi', 'pw');
  const notPng = new Blob(['drawn by the browser']);
  assert.equal(await revealMessage(notPng, 'pw', change), 'hi');
  px.data[(4 * 8 + 10) * 4 / 3 | 0] ^= 1; // in the salt
  await assert.rejects(revealMessage(notPng, 'pw', change), fails('password'));
});
test('an ordinary photo holds no message', async () => {
  let seed = 1;
  const noise = pixels(80, 60, () => (seed = (seed * 16807) % 2147483647) & 255);
  for (const px of [noise, pixels(80, 60, () => 255), pixels(80, 60, () => 0), pixels(3, 3)]) {
    await assert.rejects(revealMessage(new Blob(['not a PNG']), 'pw', async () => px), fails('none'));
  }
});
test('a length the old version never wrote is not a message', async () => {
  for (const length of [0, 47, 1729]) {
    const px = pixels(80, 80, () => 0);
    for (let i = 0; i < 32; i++) px.data[Math.floor(i / 3) * 4 + (i % 3)] = (length >>> (31 - i)) & 1;
    await assert.rejects(revealMessage(new Blob(['not a PNG']), 'pw', async () => px), fails('none'));
  }
});
test('a cut off or damaged file is not taken for an ordinary photo', async () => {
  const whole = read(photo.file);
  for (const end of [40, 200, whole.length >> 2]) {
    await assert.rejects(revealMessage(new Blob([whole.subarray(0, end)]), photo.password), fails('error'));
  }
  const damaged = Buffer.from(whole);
  damaged.fill(0, 60, 120);
  await assert.rejects(revealMessage(new Blob([damaged]), photo.password), fails('error'));
});
test('a file that claims a huge size is refused before it is unpacked', async () => {
  const huge = Buffer.from(read(photo.file));
  huge.writeUInt32BE(200000, 20); // 96 x 200,000 is over 10 megapixels
  await assert.rejects(revealMessage(new Blob([huge]), photo.password), fails('error'));
});
