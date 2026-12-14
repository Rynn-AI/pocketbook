import type { Viewport } from 'next';
import { Suspense } from 'react';
import { AppHeader } from '@/components/nav/app-header';
import { BottomNav } from '@/components/nav/bottom-nav';
import { Sidebar } from '@/components/nav/sidebar';
import { PageSkeleton } from '@/components/page-skeleton';
import { RefreshOnNewDay } from '@/components/refresh-on-new-day';
import { HERO_COLOR } from '../manifest';

// Bilah status HP menyatu dengan pita hijau tua di atas halaman (login tetap krem dari tata letak akar).
export const viewport: Viewport = { themeColor: HERO_COLOR };

// Semua halaman di sini membaca data milik user (cookie sesi), jadi isinya selalu
// dinamis. Navigasi tampil seketika; isi halaman menyusul lewat Suspense/loading.tsx.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-0 pb-36 md:px-10 md:pt-10 md:pb-12">
        <AppHeader />
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
      <BottomNav />
      <RefreshOnNewDay />
    </div>
  );
}
