'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const GROW_MS = 380;
const FADE_MS = 220;
// Bila halaman tujuan tak kunjung tampil (lambat/luring), lingkaran tetap memudar.
const GIVE_UP_MS = 4000;

/** `from`: pathname saat tombol ditekan; lingkaran memudar begitu pathname berubah dari situ. */
type Splash = { x: number; y: number; size: number; scale: number; from: string | null };

/**
 * Tombol + di bilah bawah HP. Saat ditekan, lingkaran hijau (warna tombol) melebar dari tombol
 * sampai menutup layar, lalu memudar begitu halaman berganti (biasanya ke Catat). Navigasinya
 * tetap oleh <Link>, jadi halaman Catat dimuat bersamaan di balik lingkaran. Lingkaran tidak
 * pernah tertinggal: batas waktu, dan animasi yang dibatalkan ikut menghapusnya.
 */
export function CatatButton({
  href,
  label,
  pathname,
  className,
  children,
}: {
  href: string;
  label: string;
  /** Dari usePathname() induknya (null sebelum diketahui). */
  pathname: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  const [splash, setSplash] = useState<Splash | null>(null);
  const [grown, setGrown] = useState(false);
  const circle = useRef<HTMLDivElement>(null);
  const fading = useRef(false);
  const here = pathname === href;
  const moved = splash !== null && pathname !== splash.from;

  function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (splash || here || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof HTMLElement.prototype.animate !== 'function') return;
    const r = e.currentTarget.getBoundingClientRect();
    const size = r.width || 60;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // Jari-jari sampai sudut layar terjauh, dengan sedikit lebihan.
    const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    setGrown(false);
    setSplash({ x, y, size, scale: (far * 2) / size + 0.2, from: pathname });
  }

  // Tahap 1: melebar dari tombol.
  useEffect(() => {
    const el = circle.current;
    if (!splash || !el) return;
    const grow = el.animate([{ transform: 'scale(1)' }, { transform: `scale(${splash.scale})` }], {
      duration: GROW_MS,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    grow.finished.then(
      () => setGrown(true),
      // Dibatalkan (mis. tata letak disembunyikan saat dialihkan ke login): buang lingkarannya.
      () => setSplash(null),
    );
    return () => grow.cancel();
  }, [splash]);

  // Tahap 2: memudar setelah halaman berganti (atau setelah batas waktu).
  useEffect(() => {
    const el = circle.current;
    if (!splash || !grown || !el || fading.current) return;
    const fade = () => {
      fading.current = true;
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' }).finished.then(
        () => {
          fading.current = false;
          setSplash(null);
        },
        () => {
          fading.current = false;
          setSplash(null);
        },
      );
    };
    if (moved) {
      fade();
      return;
    }
    const timer = setTimeout(fade, GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [splash, grown, moved]);

  return (
    <>
      <Link href={href} aria-label={label} aria-current={here ? 'page' : undefined} onClick={onClick} className={className}>
        {children}
      </Link>
      {splash &&
        createPortal(
          <div
            ref={circle}
            data-catat-splash=""
            aria-hidden="true"
            className="pointer-events-none fixed z-50 rounded-full bg-primary [view-transition-name:catat-splash]"
            style={{ left: splash.x - splash.size / 2, top: splash.y - splash.size / 2, width: splash.size, height: splash.size }}
          />,
          document.body,
        )}
    </>
  );
}
