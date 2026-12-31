/**
 * ASIX WEDDING DIGITAL (ASX-WDD) — Service Worker Network-First (v1.1.0 Stitch UI)
 * Bypass total untuk script.google.com & googleusercontent.com agar data real-time.
 */
const WDD_CACHE_NAME = 'asix-wdd-static-v1.1.0';
const WDD_CORE_ASSETS = [
  '/', '/index.html', '/styles.css', '/manifest.json',
  '/app-core.js', '/app-public.js', '/app-admin.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(WDD_CACHE_NAME)
      .then((cache) => cache.addAll(WDD_CORE_ASSETS).catch(() => null))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== WDD_CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const host = url.hostname.toLowerCase();

  if (
    host.includes('script.google.com') ||
    host.includes('googleusercontent.com') ||
    host.includes('drive.google.com') ||
    host.includes('docs.google.com') ||
    host.includes('maps.google.com') ||
    host.includes('google.com') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          const clone = networkRes.clone();
          caches.open(WDD_CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => null);
        }
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('/index.html')))
  );
});
