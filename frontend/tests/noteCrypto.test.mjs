import assert from 'node:assert/strict';
import test from 'node:test';
import { hasValidNoteKey } from '../src/lib/noteCrypto.js';

test('accepts a complete 43-character key', () => {
  assert.equal(hasValidNoteKey('a'.repeat(43)), true);
});

test('accepts a missing key for legacy notes', () => {
  assert.equal(hasValidNoteKey(null), true);
});

test('rejects an incomplete key', () => {
  assert.equal(hasValidNoteKey('a'.repeat(42)), false);
});

test('rejects an oversized key', () => {
  assert.equal(hasValidNoteKey('a'.repeat(44)), false);
});
test('rejects a non-string key', () => {
  assert.equal(hasValidNoteKey(123), false);
});
test('rejects invalid characters in a 43-character key', () => {
  assert.equal(hasValidNoteKey('!'.repeat(43)), false);
});