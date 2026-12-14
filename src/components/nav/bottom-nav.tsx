'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useState } from 'react';
import { cn } from '@/lib/utils';
import { CatatButton } from './catat-button';
import { NAV_ITEMS, isActive, tabTransition } from './nav-items';
import { NavIcon } from './nav-icon';

// Kerangka bilah; dipakai bilah yang terlihat dan lapisan tangkap di bawahnya agar posisinya sama persis.
const BAR = 'mx-auto grid h-16 max-w-md grid-cols-4 items-center rounded-[1.75rem]';
// Gerak gundukan dan ikon yang naik: sedikit memantul, mati bila "kurangi gerakan" aktif.
const GLIDE = 'duration-500 ease-[cubic-bezier(0.3,1.25,0.5,1)] motion-reduce:transition-none';

/**
 * Kolom gundukan putih. Gundukan pindah begitu menu diketuk (tanpa menunggu halaman dimuat);
 * ketukan itu dibuang begitu pathname berubah, jadi kembali ke halaman asal tidak memakainya lagi.
 * Di halaman yang tak ada di bilah (Pengaturan) gundukan memudar di kolom terakhirnya.
 */
function useBump(pathname: string | null) {
  const [tap, setTap] = useState<{ href: string; from: string | null } | null>(null);
  if (tap && tap.from !== pathname) setTap(null);
  const current = tap && tap.from === pathname ? tap.href : pathname;
  const selected = current === null ? -1 : NAV_ITEMS.findIndex((item) => isActive(current, item.href));
  const [column, setColumn] = useState(Math.max(selected, 0));
  if (selected >= 0 && selected !== column) setColumn(selected);

  function onClick(e: React.MouseEvent<HTMLElement>) {
    const link = (e.target as Element).closest('a[href]');
    if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    setTap({ href: link.getAttribute('href') ?? '', from: pathname });
  }

  return { selected, column, onClick };
}

/** Gundukan putih yang menonjol di atas bilah pada kolom menu aktif. */
function Bump({ column, hidden, children }: { column: number; hidden: boolean; children?: React.ReactNode }) {
  return (
    <li
      aria-hidden="true"
      data-nav-bump=""
      className={cn(
        'absolute top-0 left-0 w-1/4 translate-x-[calc(var(--nav-bump)*100%)] transition-[translate,opacity]',
        GLIDE,
        // Tersembunyi (Pengaturan, sebelum pathname diketahui): jangan menelan ketukan pada isi halaman.
        hidden && 'pointer-events-none opacity-0',
      )}
      style={{ '--nav-bump': column } as React.CSSProperties}
    >
      {children}
    </li>
  );
}

function BottomNavView({ pathname }: { pathname: string | null }) {
  const { selected, column, onClick } = useBump(pathname);
  // Lingkaran 56px yang menonjol ±20px di atas tepi bilah; bagian di dalam bilah dipotong supaya warna
  // bilah yang tembus pandang tetap sama, dan lengkungnya menyambung ke garis tepi atas bilah.
  const bump = 'absolute -top-5 left-1/2 size-14 -translate-x-1/2 rounded-full';
  return (
    <nav
      aria-label="Navigasi utama"
      onClick={onClick}
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 md:hidden"
    >
      {/*
        Lapisan tangkap (tak terlihat). Selama animasi pindah halaman, browser melewati elemen yang punya
        view-transition-name saat mencari sasaran ketukan, termasuk bilah ini. Tanpa lapisan ini ketukan
        tembus ke isi halaman di baliknya. Menu tetap berpindah; ketukan + selama animasi diabaikan.
      */}
      <ul aria-hidden="true" className={cn(BAR, 'absolute inset-x-0 top-0 border border-transparent opacity-0')}>
        <Bump column={column} hidden={selected < 0}>
          <span className={cn(bump, '[clip-path:inset(0_0_36px_0)]')} />
        </Bump>
        {NAV_ITEMS.map((item) =>
          item.primary ? (
            <li key={item.href} className="self-stretch" />
          ) : (
            <li key={item.href}>
              <Link
                href={item.href}
                tabIndex={-1}
                prefetch={false}
                transitionTypes={tabTransition(pathname, item.href)}
                className="flex h-14 w-full"
              />
            </li>
          ),
        )}
      </ul>
      {/* Nama transisi di elemen yang sama dengan blur: elemen bernama memutus backdrop-filter turunannya. */}
      <ul
        className={cn(
          BAR,
          'relative border border-border bg-card/85 shadow-[0_16px_36px_-16px_rgb(58_47_40/0.45)] backdrop-blur-xl [view-transition-name:bottom-nav]',
        )}
      >
        <Bump column={column} hidden={selected < 0}>
          <span
            className={cn(
              bump,
              'border border-border bg-card shadow-[0_-6px_14px_-8px_rgb(58_47_40/0.35)] [clip-path:inset(-8px_-8px_36px_-8px)]',
            )}
          />
        </Bump>
        {NAV_ITEMS.map((item, i) => {
          const active = pathname !== null && isActive(pathname, item.href);
          const raised = i === selected;
          if (item.primary) {
            return (
              <li key={item.href} className="flex justify-center">
                {/* Tombol utama (hijau sage): rata di bilah, naik ke gundukan saat Catat terbuka. */}
                <CatatButton
                  href={item.href}
                  label={item.label}
                  pathname={pathname}
                  className={cn(
                    'relative grid size-10 place-items-center rounded-full bg-primary text-primary-foreground transition-transform outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                    GLIDE,
                    raised ? '-translate-y-4 scale-[1.08]' : 'active:scale-95',
                  )}
                >
                  <NavIcon href={item.href} className="size-6" strokeWidth={2.6} />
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
                  raised ? 'font-semibold text-foreground' : 'text-muted-foreground',
                )}
              >
                <NavIcon
                  href={item.href}
                  className={cn('size-[1.35rem] transition-transform', GLIDE, raised && '-translate-y-[15px] scale-[1.18]')}
                  strokeWidth={raised ? 2.4 : 2}
                />
                {item.label}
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
