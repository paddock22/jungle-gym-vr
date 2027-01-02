// Keeps a copy of the game on the headset, so the app also opens without internet.
// Online, the newest game page always wins.
const CACHE = 'neon-strider-vr-2';
const THREE_JS = 'https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js';
const GAME = ['core', 'draw', 'training', 'nature', 'orbs', 'hands', 'gear', 'enemies', 'main'].map(f => `game/${f}.js`);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', ...GAME, THREE_JS])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('neon-strider-vr-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET') return;
  const keep = res => { if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))); } return res; };
  if (url.origin === location.origin) e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(keep).catch(() => caches.match(r, { ignoreSearch: true })));
  else if (/jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host)) e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(keep)));
});
