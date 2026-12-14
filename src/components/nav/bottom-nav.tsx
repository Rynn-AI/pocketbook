'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive, tabTransition } from './nav-items';
import { NavIcon } from './nav-icon';

function BottomNavView({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-3 [view-transition-name:bottom-nav] bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-4 items-center rounded-[1.75rem] border border-border bg-card/85 shadow-[0_16px_36px_-16px_rgb(58_47_40/0.45)] backdrop-blur-xl">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && isActive(pathname, item.href);
          if (item.primary) {
            return (
              <li key={item.href} className="flex justify-center">
                {/* Tombol utama (hijau sage): mencatat transaksi. */}
                <Link
                  href={item.href}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  className="-mt-8 grid size-15 place-items-center rounded-full bg-primary text-primary-foreground shadow-[inset_0_0_0_3px_rgb(0_0_0/0.08),inset_0_-6px_10px_rgb(0_0_0/0.1),0_10px_24px_-8px_rgb(111_138_63/0.6)] ring-[6px] ring-background transition-transform outline-none active:scale-95 focus-visible:ring-ring/60"
                >
                  <NavIcon href={item.href} className="size-7" strokeWidth={2.6} />
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                transitionTypes={tabTransition(pathname, item.href)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative mx-auto flex h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  active ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                <NavIcon href={item.href} className="size-[1.35rem]" strokeWidth={active ? 2.4 : 2} />
                {item.label}
                {active && <span aria-hidden="true" className="absolute top-0.5 h-1 w-5 rounded-full bg-primary-ink" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ActiveBottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** Bilah navigasi bawah (melayang) untuk layar < 768px. */
export function BottomNav() {
  // usePathname() hanya ada saat runtime: tampilkan menu tanpa sorotan dulu, lalu sorotan menyusul.
  return (
    <Suspense fallback={<BottomNavView pathname={null} />}>
      <ActiveBottomNav />
    </Suspense>
  );
}
