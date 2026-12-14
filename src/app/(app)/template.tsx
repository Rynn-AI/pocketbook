import { ViewTransition } from 'react';

// Hanya navigasi bertanda arah (tautan menu, lihat tabTransition) yang bergeser; selainnya tanpa animasi.
const SLIDE = { 'nav-forward': 'nav-forward', 'nav-back': 'nav-back', default: 'none' };

/**
 * Template dipasang ulang setiap bagian teratas berganti (Beranda, Kuliah, Catat, Uang, Pengaturan),
 * tidak di antara sub-halaman satu bagian. Halaman lama bergeser keluar, halaman baru masuk.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={SLIDE} exit={SLIDE} default="none">
      {children}
    </ViewTransition>
  );
}
