'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { Brand } from '@/components/brand';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive } from './nav-items';
import { NavIcon } from './nav-icon';

function SidebarView({ pathname }: { pathname: string | null }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-sidebar/70 px-4 py-6 backdrop-blur md:flex">
      <Brand className="mb-8 px-2" />
      <nav aria-label="Navigasi utama">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname !== null && isActive(pathname, item.href);
            return (
              <li key={item.href} className={cn(item.primary && 'pb-3')}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    item.primary && 'bg-primary font-semibold text-primary-foreground hover:bg-primary/90',
                    !item.primary && active && 'bg-sidebar-accent font-semibold text-foreground',
                    !item.primary && !active && 'text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                  )}
                >
                  <NavIcon href={item.href} className="size-[1.15rem]" strokeWidth={item.primary ? 2.6 : 2} />
                  {item.primary ? 'Catat cepat' : item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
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
