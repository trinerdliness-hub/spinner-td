// Spinner TD service worker: offline-first app shell, stale-while-revalidate updates.
const CACHE = 'spinner-td-v5-1-0-alpha-1';
const ASSETS = ["./", "index.html", "audio.js", "themes.js", "game.js", "core_defense.js", "grid_battler.js", "home_a6.js", "home_a6.css", "collection_a8.js", "collection_a8.css", "asl_visuals.js", "merge_v510.js", "merge_v510.css", "dnd_beta3.js", "dnd_beta3.css", "intro-manga.css", "intro-manga.js", "beta2_mode.js", "beta2_mode.css", "light_theme.css", "light_theme.js", "tactics.css", "tactics.js", "img/portrait-firewall-brute-cut.png", "img/portrait-sysadmin-cut.png", "img/portrait-netmage-cut.png", "img/portrait-sysadmin.jpg", "img/portrait-netmage.jpg", "img/portrait-firewall-brute.jpg", "questions.json", "pack-asl.json", "pack-python.json", "pack-ai-ling.json", "pack-geometry.json", "pack-azure.json", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "assets/asl/asl-A.svg", "assets/asl/asl-B.svg", "assets/asl/asl-C.svg", "assets/asl/asl-D.svg", "assets/asl/asl-E.svg", "assets/asl/asl-F.svg", "assets/asl/asl-G.svg", "assets/asl/asl-H.svg", "assets/asl/asl-I.svg", "assets/asl/asl-J.svg", "assets/asl/asl-K.svg", "assets/asl/asl-L.svg", "assets/asl/asl-M.svg", "assets/asl/asl-N.svg", "assets/asl/asl-O.svg", "assets/asl/asl-P.svg", "assets/asl/asl-Q.svg", "assets/asl/asl-R.svg", "assets/asl/asl-S.svg", "assets/asl/asl-T.svg", "assets/asl/asl-U.svg", "assets/asl/asl-V.svg", "assets/asl/asl-W.svg", "assets/asl/asl-X.svg", "assets/asl/asl-Y.svg", "assets/asl/asl-Z.svg", "assets/asl/ws-BAD.svg", "assets/asl/ws-BATHROOM.svg", "assets/asl/ws-BEER.svg", "assets/asl/ws-COLD.svg", "assets/asl/ws-DRINK.svg", "assets/asl/ws-EAT.svg", "assets/asl/ws-FAST.svg", "assets/asl/ws-FINISH.svg", "assets/asl/ws-FRIEND.svg", "assets/asl/ws-GOOD.svg", "assets/asl/ws-HELLO.svg", "assets/asl/ws-HELP.svg", "assets/asl/ws-MORE.svg", "assets/asl/ws-NAME.svg", "assets/asl/ws-NO.svg", "assets/asl/ws-PLEASE.svg", "assets/asl/ws-SORRY.svg", "assets/asl/ws-THANK-YOU.svg", "assets/asl/ws-WATER.svg", "assets/asl/ws-WORK.svg", "assets/asl/ws-YES.svg"];

self.addEventListener('install', (e) => {
  // v4.5.7: precache, then activate right away (skipWaiting) so phones do not stay on an old version
  // waiting for an update tap. The page reloads on controllerchange, but never mid-run.
  // Optional ASL files never block install if one is missing.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) => fetch(new Request(u, { cache: 'reload' })).then((r) => { if (!r.ok) throw new Error('precache ' + u); return c.put(u, r); }).catch((err) => { if (u.indexOf('assets/asl/') === 0 || u === 'pack-asl.json' || u === 'pack-python.json' || u === 'pack-ai-ling.json' || u === 'pack-geometry.json' || u === 'pack-azure.json') return; throw err; })))).then(() => self.skipWaiting()));
});

self.addEventListener('message', (e) => {
  if (e.data && (e.data.type === 'SKIP_WAITING' || e.data === 'skipWaiting')) self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  // Delete every old Spinner TD cache, then take control of open pages.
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
  // Audio is cached lazily on first use, so only the format this device needs is downloaded.
  if (url.pathname.includes('/assets/audio/')) {
    const key = new URL(url.origin + url.pathname).href;
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(key);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res && res.ok && res.status === 200) await cache.put(key, res.clone());
      return res;
    }));
    return;
  }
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
