import { Settings } from 'lucide-react';
import Link from 'next/link';
import { Brand } from '@/components/brand';

const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/** Header di HP (< 768px): logo ke Beranda di kiri, Pengaturan di kanan. Di laptop perannya diambil sidebar. */
export function AppHeader() {
  return (
    <header className="mb-6 flex items-center justify-between md:hidden">
      <Link href="/" className={`-ml-1 inline-flex h-11 items-center rounded-xl px-1 ${focusRing}`}>
        <Brand />
      </Link>
      <Link
        href="/pengaturan"
        aria-label="Pengaturan"
        className={`-mr-1.5 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground ${focusRing}`}
      >
        <Settings aria-hidden="true" className="size-[1.35rem]" />
      </Link>
    </header>
  );
}
