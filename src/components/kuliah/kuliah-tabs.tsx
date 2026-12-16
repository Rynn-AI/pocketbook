'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/kuliah', label: 'Hari ini', exact: true },
  { href: '/kuliah/kalender', label: 'Kalender', exact: false },
  { href: '/kuliah/tugas', label: 'Tugas', exact: false },
  { href: '/kuliah/matkul', label: 'Matkul', exact: false },
] as const;

function TabsView({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Bagian kuliah" className="mb-6">
      <ul className="flex gap-1 rounded-2xl border border-border bg-card/60 p-1">
        {TABS.map((tab) => {
          const active =
            pathname !== null && (tab.exact ? pathname === tab.href : pathname === tab.href || pathname.startsWith(`${tab.href}/`));
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center justify-center rounded-xl text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ActiveTabs() {
  return <TabsView pathname={usePathname()} />;
}

/** Tab Hari ini · Kalender · Tugas · Matkul. Sorotan menyusul setelah pathname tersedia. */
export function KuliahTabs() {
  return (
    <Suspense fallback={<TabsView pathname={null} />}>
      <ActiveTabs />
    </Suspense>
  );
}
