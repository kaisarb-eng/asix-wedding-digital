/* Asix Wedding Digital (ASX-WDD) Service Worker v2.0.1 - Network-First */
const CACHE_NAME = 'asix-wdd-v2.0.1';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/styles.css',
  '/app-core.js',
  '/app-public.js',
  '/app-admin.js',
  '/app-admin-tools.js',
  '/manifest.json',
  '/bg-navy.webp',
  '/ornamen-atas.webp',
  '/ornamen-bawah.webp',
  '/cincin-mawar.webp'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // WAJIB bypass GAS API, Google Drive media, Maps, & Cloudinary upload/streaming audio (HTTP Range)
  if (
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('googleusercontent.com') ||
    url.hostname.includes('drive.google.com') ||
    url.hostname.includes('docs.google.com') ||
    url.hostname.includes('maps.google.com') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('cloudinary.com')
  ) {
    return;
  }

  // Bypass local MP3 streaming so HTTP Range requests work seamlessly on iOS Safari & Chrome
  if (url.pathname.toLowerCase().endsWith('.mp3')) {
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
