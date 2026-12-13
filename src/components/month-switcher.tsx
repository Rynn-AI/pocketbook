import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export const monthLabel = (month: string) =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

const arrow =
  'grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

/** Pindah bulan: ‹ Desember 2026 ›. */
export function MonthSwitcher({ month, prevHref, nextHref }: { month: string; prevHref: string; nextHref: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border bg-card/60 p-1">
      <Link href={prevHref} className={arrow} aria-label="Bulan sebelumnya">
        <ChevronLeft className="size-5" aria-hidden="true" />
      </Link>
      <p className="font-semibold capitalize">{monthLabel(month)}</p>
      <Link href={nextHref} className={arrow} aria-label="Bulan berikutnya">
        <ChevronRight className="size-5" aria-hidden="true" />
      </Link>
    </div>
  );
}
