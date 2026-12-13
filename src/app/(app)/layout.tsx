import { Suspense } from 'react';
import { BottomNav } from '@/components/nav/bottom-nav';
import { Sidebar } from '@/components/nav/sidebar';

function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Memuat">
      <div className="h-8 w-40 rounded-lg bg-muted" />
      <div className="h-28 rounded-xl bg-muted" />
      <div className="h-48 rounded-xl bg-muted" />
    </div>
  );
}

// Semua halaman di sini membaca data milik user (cookie sesi), jadi isinya
// selalu dinamis. Navigasi tampil seketika, isi halaman menyusul lewat Suspense.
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
