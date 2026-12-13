import type { MetadataRoute } from 'next';

/** Warna latar aplikasi ("malam"): bilah status HP menyatu dengan halaman. */
export const THEME_COLOR = '#0e1424';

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
    theme_color: THEME_COLOR,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
