// Service worker minimal Pocketbook.
// Tugasnya sekarang hanya membuat aplikasi bisa diinstal. Push notifikasi ditambah di Rencana 3.

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Tidak ada cache: setiap request diteruskan apa adanya ke jaringan.
  event.respondWith(fetch(event.request));
});
