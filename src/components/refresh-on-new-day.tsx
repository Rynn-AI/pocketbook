'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { jakartaHour, todayJakarta } from '@/lib/dates';
import { greeting } from '@/lib/greeting';

/** Tanggal WIB + bagian hari (pagi/siang/sore/malam): berubah → isi "hari ini" sudah basi. */
function dayKey(now: Date): string {
  return `${todayJakarta(now)}|${greeting(jakartaHour(now), null)}`;
}

/**
 * Aplikasi terpasang sering dilanjutkan dari latar belakang tanpa dimuat ulang. Saat halaman
 * tampil lagi dan hari atau bagian harinya sudah berganti, segarkan data server sekali
 * supaya sapaan, tanggal, dan "kuliah hari ini" tidak memakai hari kemarin.
 */
export function RefreshOnNewDay() {
  const router = useRouter();

  useEffect(() => {
    // Dihitung di efek (bukan saat render) supaya tidak membaca jam saat prerender.
    let key = dayKey(new Date());
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      const next = dayKey(new Date());
      if (next === key) return;
      key = next;
      router.refresh();
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [router]);

  return null;
}
