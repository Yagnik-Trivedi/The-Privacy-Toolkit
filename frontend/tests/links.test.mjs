import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanLink } from '../src/lib/links.js';

const url = (t) => cleanLink(t)?.url;

test('tracking goes, everything else stays as it was', () => {
  assert.deepEqual(cleanLink('https://shop.example/p?id=7&utm_source=mail&fbclid=abc&q=a+b%20c&empty=#reviews'),
    { url: 'https://shop.example/p?id=7&q=a+b%20c&empty=#reviews', removed: ['utm_source', 'fbclid'] });
  assert.equal(url('https://shop.example/p?utm_source=mail'), 'https://shop.example/p');
  assert.deepEqual(cleanLink('https://example.com/a?b=1'), { url: 'https://example.com/a?b=1', removed: [] });
});
test('short names are only removed where they are known to track', () => {
  assert.equal(url('https://youtu.be/abc?si=xyz&t=42'), 'https://youtu.be/abc?t=42');
  assert.equal(url('https://x.com/a/status/1?s=20&t=abc'), 'https://x.com/a/status/1');
  assert.equal(url('https://example.com/?s=search&t=1&si=2'), 'https://example.com/?s=search&t=1&si=2');
  assert.equal(url('https://notx.com/?s=1'), 'https://notx.com/?s=1');
});
test('redirects are unwrapped and the real link is cleaned too', () => {
  const real = encodeURIComponent('https://news.example/story?id=3&utm_medium=social');
  assert.deepEqual(cleanLink(`https://l.facebook.com/l.php?u=${real}&h=AT0`), { url: 'https://news.example/story?id=3', removed: ['l.facebook.com redirect', 'utm_medium'] });
  assert.equal(url(`https://www.google.co.in/url?sa=t&url=${real}`), 'https://news.example/story?id=3');
  assert.equal(url('https://www.google.com/url?q=javascript%3Aalert(1)'), 'https://www.google.com/url?q=javascript%3Aalert(1)');
});
test('only web addresses are accepted', () => {
  assert.equal(url('  example.com/x?gclid=1 '), 'https://example.com/x');
  for (const t of ['', 'hello', 'two words.com', 'javascript:alert(1)', 'mailto:a@example.com']) assert.equal(cleanLink(t), null, t);
  assert.equal(url('https://example.com/?%zz=1&utm_id=2'), 'https://example.com/?%zz=1');
});
