import type { MetadataRoute } from 'next';

export const THEME_COLOR = '#0f766e';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Pocketbook',
    short_name: 'Pocketbook',
    description: 'Uang saku dan catatan kuliah dalam satu tempat.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'id',
    background_color: '#ffffff',
    theme_color: THEME_COLOR,
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
