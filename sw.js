// Cache-first so the app opens with no internet. Bump VERSION on every deploy so phones pick up the new files.
const VERSION = 'v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logic.js', 'art.js', 'manifest.webmanifest', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))) // skip the HTTP cache
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' })
    .then(([open]) => open ? open.focus() : self.clients.openWindow('./#/agregar/agua')));
});
