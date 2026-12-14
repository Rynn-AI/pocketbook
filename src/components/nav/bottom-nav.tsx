'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';
import { CatatButton } from './catat-button';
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
              <li key={item.href} className="relative self-stretch">
                {/* Tombol utama (hijau sage): setengah menyembul, pusatnya tepat di tepi atas bilah. */}
                <CatatButton
                  href={item.href}
                  label={item.label}
                  pathname={pathname}
                  className="absolute top-0 left-1/2 grid size-15 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_14px_-4px_rgb(77_106_43/0.45)] ring-[3px] ring-card transition-transform outline-none active:scale-95 focus-visible:ring-ring/60"
                >
                  <NavIcon href={item.href} className="size-7" strokeWidth={2.6} />
                </CatatButton>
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
