'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { Brand } from '@/components/brand';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive, tabTransition } from './nav-items';
import { NavIcon } from './nav-icon';

const itemClass = (active: boolean) =>
  cn(
    'flex h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
    active ? 'bg-sidebar-accent font-semibold text-foreground' : 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
  );

function SidebarView({ pathname }: { pathname: string | null }) {
  const settingsActive = pathname !== null && isActive(pathname, '/pengaturan');
  return (
    <aside className="sticky top-0 hidden [view-transition-name:sidebar] h-dvh w-60 shrink-0 flex-col border-r bg-sidebar/70 px-4 py-6 backdrop-blur md:flex">
      <Brand className="mb-8 px-2" />
      <nav aria-label="Navigasi utama">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname !== null && isActive(pathname, item.href);
            return (
              <li key={item.href} className={cn(item.primary && 'pb-3')}>
                <Link
                  href={item.href}
                  transitionTypes={tabTransition(pathname, item.href)}
                  aria-current={active ? 'page' : undefined}
                  className={
                    item.primary
                      ? 'flex h-11 items-center gap-3 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50'
                      : itemClass(active)
                  }
                >
                  <NavIcon href={item.href} className="size-[1.15rem]" strokeWidth={item.primary ? 2.6 : 2} />
                  {item.primary ? 'Catat cepat' : item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* Pengaturan terpisah dari menu utama, di bagian paling bawah. */}
      <Link
        href="/pengaturan"
        aria-current={settingsActive ? 'page' : undefined}
        className={cn('mt-auto', itemClass(settingsActive))}
      >
        <NavIcon href="/pengaturan" className="size-[1.15rem]" strokeWidth={2} />
        Pengaturan
      </Link>
    </aside>
  );
}

function ActiveSidebar() {
  return <SidebarView pathname={usePathname()} />;
}

/** Sidebar untuk layar ≥ 768px. */
export function Sidebar() {
  return (
    <Suspense fallback={<SidebarView pathname={null} />}>
      <ActiveSidebar />
    </Suspense>
  );
}
