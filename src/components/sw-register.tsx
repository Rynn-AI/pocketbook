'use client';

import { useEffect } from 'react';

/** Mendaftarkan /sw.js supaya Pocketbook bisa diinstal sebagai aplikasi (PWA). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.error('Gagal mendaftarkan service worker', err);
      });
    }
  }, []);
  return null;
}
