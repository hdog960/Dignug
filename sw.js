const prefix = 'dignug-shell-';
const version = prefix + 'v1';
const url = path => new URL(path, self.registration.scope).href;
const files = ['./index.html','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png'].map(url);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version);
    await cache.addAll(files.map(file => new Request(file, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== version).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const target = new URL(req.url);
  target.hash = target.search = '';
  const key = target.href === url('./') ? files[0] : target.href;
  if (!files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    const fallback = await cache.match(key);
    if (fallback && key !== files[0]) return fallback;
    try {
      const response = await fetch(req, {cache:'no-cache', signal:AbortSignal.timeout(3500)});
      if (response.ok && !response.redirected && response.headers.get('content-type')?.includes('text/html')) {
        try { await cache.put(key, response.clone()); } catch {}
      }
      return response.ok || !fallback ? response : fallback;
    } catch (err) {
      if (fallback) return fallback;
      throw err;
    }
  })());
});
