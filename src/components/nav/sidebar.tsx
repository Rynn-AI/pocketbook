'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, isActive } from './nav-items';
import { NavIcon } from './nav-icon';

function SidebarView({ pathname }: { pathname: string | null }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-sidebar p-4 md:flex">
      <p className="mb-6 px-2 text-lg font-semibold tracking-tight">Pocketbook</p>
      <nav aria-label="Navigasi utama">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname !== null && isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-2 py-2 text-sm',
                    item.primary && 'bg-primary text-primary-foreground hover:bg-primary/90',
                    !item.primary && active && 'bg-sidebar-accent font-semibold',
                    !item.primary && !active && 'text-muted-foreground hover:bg-sidebar-accent',
                  )}
                >
                  <NavIcon href={item.href} className="size-4" />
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
