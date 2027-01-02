// Small on purpose. It caches the app's own build files, listed at build time, and nothing else:
// no response is ever added while the app runs, so API answers and notes cannot be stored.
const FILES = self.__FILES__;
const CACHE = 'app-__VERSION__';
// Shared photos wait here, in memory only, until the page asks for them.
let shared = [];

const fromCache = (path) => caches.match(path, { cacheName: CACHE, ignoreVary: true });

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));

self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k.startsWith('app-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.method === 'POST' && url.pathname === '/share-target') {
    e.respondWith(request.formData().then((form) => {
      shared = form.getAll('photos');
      return Response.redirect('/inspect?shared', 303);
    }));
    return;
  }

  if (request.method !== 'GET' || /^\/(api|n|get-note)(\/|$)/.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    // After a share, skip the network: a slow one could outlive the photo held in memory.
    e.respondWith(url.search === '?shared'
      ? fromCache('/').then((hit) => hit || fetch(request))
      : fetch(request).catch(() => fromCache('/')));
  } else if (FILES.includes(url.pathname)) {
    e.respondWith(fromCache(url.pathname).then((hit) => hit || fetch(request)));
  }
});

self.addEventListener('message', (e) => {
  if (e.data !== 'take-shared') return;
  e.ports[0].postMessage(shared);
  shared = [];
});
