import Link from 'next/link';
import { Amount } from '@/components/money/amount';
import { TxItem, type TxLookups } from '@/components/money/tx-item';
import { SectionHeading } from '@/components/page-header';
import { formatRupiah } from '@/lib/money/format';
import type { SnackProgress } from '@/lib/money/snack-limit';
import type { TxRow } from '@/lib/money/types';
import { SnackMeter } from './snack-meter';

const pill =
  'inline-flex h-10 items-center gap-2 rounded-full border bg-card/60 px-3.5 text-sm text-muted-foreground transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

/** Ringkasan Uang di Beranda: total saldo, bulan ini, batas jajan (bila diatur), dan transaksi terakhir. */
export function MoneySummary({
  hasWallets,
  total,
  income,
  expense,
  snack = null,
  recent,
  lookups,
}: {
  hasWallets: boolean;
  total: number;
  income: number;
  expense: number;
  /** Null bila batas jajan belum diatur. */
  snack?: SnackProgress | null;
  recent: TxRow[];
  lookups: TxLookups;
}) {
  return (
    <section aria-labelledby="uang-heading">
      <SectionHeading id="uang-heading" title="Uang" link={{ href: '/uang', label: 'Lihat semua' }} />
      {!hasWallets ? (
        <Link
          href="/uang/dompet"
          className="surface flex flex-col items-start gap-1 border-dashed p-5 transition-colors hover:bg-card"
        >
          <span className="font-semibold">Belum ada dompet</span>
          <span className="text-sm text-muted-foreground">Tambahkan dompet pertamamu, misalnya uang tunai atau rekening bank.</span>
          <span className="mt-2 text-sm font-semibold text-primary-ink">Tambah dompet</span>
        </Link>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total saldo</p>
            <Amount value={total} roll className="mt-1 text-[2.25rem] leading-none font-extrabold tracking-[-0.03em]" />
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/uang/ringkasan" className={pill}>
                <span aria-hidden="true" className="size-2 rounded-full bg-expense" />
                Keluar bulan ini
                <span className="font-semibold text-foreground tabular-nums">{formatRupiah(expense)}</span>
              </Link>
              <Link href="/uang/ringkasan" className={pill}>
                <span aria-hidden="true" className="size-2 rounded-full bg-income" />
                Masuk bulan ini
                <span className="font-semibold text-foreground tabular-nums">{formatRupiah(income)}</span>
              </Link>
            </div>
          </div>
          {snack && <SnackMeter progress={snack} />}
          {recent.length === 0 ? (
            <p className="surface p-5 text-sm text-muted-foreground">Belum ada transaksi.</p>
          ) : (
            <ul className="surface p-1.5">
              {recent.map((t) => (
                <TxItem key={t.id} tx={t} lookups={lookups} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
