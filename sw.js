// Spinner TD service worker: offline-first app shell, stale-while-revalidate updates.
const CACHE = 'spinner-td-v4-5-6';
const ASSETS = ['./', 'index.html', 'themes.js', 'game.js', 'questions.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  // First install (nothing controls the page yet) activates right away. An update waits for the page
  // to ask, so the app can show "Update available, tap to reload" instead of swapping files mid-session.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) => fetch(new Request(u, { cache: 'reload' })).then((r) => { if (!r.ok) throw new Error('precache ' + u); return c.put(u, r); })))).then(() =>
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      if (!cs.length) return self.skipWaiting();
    })));
});

self.addEventListener('message', (e) => {
  if (e.data && (e.data.type === 'SKIP_WAITING' || e.data === 'skipWaiting')) self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      let hit = await cache.match(e.request, { ignoreSearch: true });
      if (!hit && url.pathname.endsWith('/')) hit = await cache.match('index.html');
      const net = fetch(e.request)
        .then((res) => { if (res && res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => hit);
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    })
  );
});

// test update 1797485892.9590716
