import { Settings } from 'lucide-react';
import Link from 'next/link';
import { Brand } from '@/components/brand';

const focusRing = 'outline-none focus-visible:ring-3 focus-visible:ring-hero-foreground/70';

/**
 * Header di HP (< 768px): pita gradasi hijau tua dari tepi ke tepi, logo ke Beranda di kiri,
 * Pengaturan di kanan. Di Beranda sudut bawahnya dilepas supaya menyambung dengan sapaan
 * (HomeHero, [data-home-hero]). Di laptop perannya diambil sidebar.
 */
export function AppHeader() {
  return (
    <header className="hero-band [view-transition-name:app-header] -mx-4 mb-6 flex items-center justify-between rounded-b-[1.75rem] px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 md:hidden [main:has([data-home-hero])_&]:mb-0 [main:has([data-home-hero])_&]:rounded-b-none">
      <Link
        href="/"
        className={`-ml-1 inline-flex h-11 items-center rounded-xl px-1 [&_svg]:rounded-[20%] [&_svg]:ring-1 [&_svg]:ring-hero-foreground/35 ${focusRing}`}
      >
        <Brand />
      </Link>
      <Link
        href="/pengaturan"
        aria-label="Pengaturan"
        className={`-mr-1.5 grid size-11 place-items-center rounded-full text-hero-muted transition-colors hover:bg-hero-foreground/10 hover:text-hero-foreground ${focusRing}`}
      >
        <Settings aria-hidden="true" className="size-[1.35rem]" />
      </Link>
    </header>
  );
}
