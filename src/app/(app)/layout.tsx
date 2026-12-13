import { Suspense } from 'react';
import { BottomNav } from '@/components/nav/bottom-nav';
import { Sidebar } from '@/components/nav/sidebar';
import { PageSkeleton } from '@/components/page-skeleton';

// Semua halaman di sini membaca data milik user (cookie sesi), jadi isinya selalu
// dinamis. Navigasi tampil seketika; isi halaman menyusul lewat Suspense/loading.tsx.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28 md:px-8 md:pt-8 md:pb-8">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
      <BottomNav />
    </div>
  );
}
