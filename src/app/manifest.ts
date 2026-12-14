import type { MetadataRoute } from 'next';

/** Warna latar aplikasi (krem): layar pembuka dan bilah status halaman login. */
export const THEME_COLOR = '#f2ead6';

/** Hijau tua awal gradasi pita header (--hero-from): bilah status di halaman aplikasi. */
export const HERO_COLOR = '#107669';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pocketbook',
    short_name: 'Pocketbook',
    description: 'Uang saku dan catatan kuliah dalam satu tempat.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'id',
    background_color: THEME_COLOR,
    theme_color: HERO_COLOR,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
