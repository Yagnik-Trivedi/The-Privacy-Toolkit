import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const ORIGIN = 'https://site.example';

// Runs src/sw.js against a stand-in for the browser, and records what it stores.
function load({ online = true } = {}) {
  const on = {};
  const stored = [];
  const context = {
    URL,
    Response: { redirect: (url, status) => ({ url, status }) },
    fetch: async () => { if (!online) throw new Error('offline'); return 'network'; },
    caches: {
      open: async () => ({ addAll: async (files) => { stored.push(...files); }, put: async (k) => { stored.push(k); } }),
      match: async (path) => (stored.includes(path) ? `cache:${path}` : undefined),
    },
    self: { __FILES__: ['/', '/assets/app.js'], location: { origin: ORIGIN }, addEventListener: (type, fn) => { on[type] = fn; } },
  };
  vm.runInNewContext(readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8'), context);
  const install = async () => { let done; on.install({ waitUntil: (p) => { done = p; } }); await done; };
  const ask = (path, { method = 'GET', mode = 'cors', formData } = {}) => {
    let answer;
    on.fetch({ request: { url: new URL(path, ORIGIN).href, method, mode, formData }, respondWith: (r) => { answer = r; } });
    return answer;
  };
  const take = () => { let got; on.message({ data: 'take-shared', ports: [{ postMessage: (m) => { got = m; } }] }); return got; };
  return { install, ask, take, stored };
}

test('the API and note pages are left to the browser, and nothing is stored while running', async () => {
  const sw = load();
  await sw.install();
  for (const path of ['/api/get-note/abc', '/n/abc', '/get-note/abc', 'https://api.example/api/health']) {
    assert.equal(sw.ask(path), undefined, path);
    assert.equal(sw.ask(path, { mode: 'navigate' }), undefined, path);
  }
  await sw.ask('/inspect', { mode: 'navigate' });
  await sw.ask('/assets/app.js');
  assert.deepEqual(sw.stored, ['/', '/assets/app.js']);
});

test('offline, pages and app files come from the cache', async () => {
  const sw = load({ online: false });
  await sw.install();
  assert.equal(await sw.ask('/inspect', { mode: 'navigate' }), 'cache:/');
  assert.equal(await sw.ask('/assets/app.js'), 'cache:/assets/app.js');
});

test('a shared photo is handed to the page once and never stored', async () => {
  const sw = load();
  await sw.install();
  const photo = { name: 'a.jpg' };
  const answer = await sw.ask('/share-target', { method: 'POST', mode: 'navigate', formData: async () => ({ getAll: () => [photo] }) });
  assert.deepEqual(answer, { url: '/inspect?shared', status: 303 });
  assert.equal(await sw.ask('/inspect?shared', { mode: 'navigate' }), 'cache:/');
  assert.deepEqual(sw.take(), [photo]);
  assert.equal(sw.take().length, 0);
  assert.deepEqual(sw.stored, ['/', '/assets/app.js']);
});
