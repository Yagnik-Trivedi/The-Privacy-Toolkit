import assert from 'node:assert/strict';
import test from 'node:test';
import { uniqueName } from '../src/lib/batchNames.js';

test('duplicate photo names remain unique', () => {
  const used = new Set();

  assert.equal(uniqueName('IMG_001.jpg', used), 'IMG_001.jpg');
  assert.equal(uniqueName('IMG_001.jpg', used), 'IMG_001-2.jpg');
  assert.equal(uniqueName('IMG_001.jpg', used), 'IMG_001-3.jpg');
});

test('generated names do not overwrite existing names', () => {
  const used = new Set();
  const reserved = new Set(['IMG_001.jpg', 'IMG_001-2.jpg']);

  assert.equal(uniqueName('IMG_001.jpg', used, reserved), 'IMG_001.jpg');
  assert.equal(uniqueName('IMG_001.jpg', used, reserved), 'IMG_001-3.jpg');
  assert.equal(uniqueName('IMG_001-2.jpg', used, reserved), 'IMG_001-2.jpg');
});

test('names without extensions remain unique', () => {
  const used = new Set();

  assert.equal(uniqueName('photo', used), 'photo');
  assert.equal(uniqueName('photo', used), 'photo-2');
});

test('scrubbed names can also collide', () => {
  const used = new Set();

  assert.equal(uniqueName('scrubbed_photo.jpg', used), 'scrubbed_photo.jpg');
  assert.equal(uniqueName('scrubbed_photo.jpg', used), 'scrubbed_photo-2.jpg');
});
