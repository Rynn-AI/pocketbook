import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { isMonthKey, monthKey, shiftMonth } from '@/lib/dates';
import { todayJakartaNow } from '@/lib/today';
import { formatRupiah } from '@/lib/money/format';
import { getCategories, getTransactions } from '@/lib/money/queries';
import { monthlySummary } from '@/lib/money/summary';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Ringkasan · Pocketbook' };

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function RingkasanPage({ searchParams }: PageProps<'/uang/ringkasan'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RingkasanContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RingkasanContent({ searchParams }: Pick<PageProps<'/uang/ringkasan'>, 'searchParams'>) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.bulan) ? sp.bulan[0] : sp.bulan;
  const month = isMonthKey(raw) ? raw : monthKey(await todayJakartaNow());

  const [txs, categories] = await Promise.all([getTransactions({ month }), getCategories()]);
  const { income, expense, byCategory } = monthlySummary(txs, month);
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const largest = byCategory[0]?.total ?? 0;
  const diff = income - expense;
  const empty = income === 0 && expense === 0;

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <Link href="/uang" className="text-sm text-muted-foreground hover:underline">
          ‹ Uang
        </Link>
        <h1 className="text-2xl font-semibold">Ringkasan bulanan</h1>
      </div>

      <div className="flex items-center justify-between">
        <Link
          href={`/uang/ringkasan?bulan=${shiftMonth(month, -1)}`}
          className="rounded-lg px-3 py-1.5 hover:bg-muted"
          aria-label="Bulan sebelumnya"
        >
          ‹
        </Link>
        <p className="font-medium capitalize">{monthLabel(month)}</p>
        <Link
          href={`/uang/ringkasan?bulan=${shiftMonth(month, 1)}`}
          className="rounded-lg px-3 py-1.5 hover:bg-muted"
          aria-label="Bulan berikutnya"
        >
          ›
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { label: 'Pemasukan', value: income, cls: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Pengeluaran', value: expense, cls: 'text-red-600 dark:text-red-400' },
          { label: 'Selisih', value: diff, cls: diff < 0 ? 'text-destructive' : '' },
        ].map((s) => (
          <Card key={s.label} size="sm">
            <CardHeader>
              <CardTitle className="text-xs font-medium text-muted-foreground">{s.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={cn('text-sm font-semibold tabular-nums sm:text-lg', s.cls)}>{formatRupiah(s.value)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {empty ? (
        <p className="text-muted-foreground">Belum ada transaksi di bulan ini.</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Pengeluaran per kategori</CardTitle>
          </CardHeader>
          <CardContent>
            {byCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada pengeluaran.</p>
            ) : (
              <ul className="space-y-3">
                {byCategory.map((c) => {
                  const pct = expense > 0 ? Math.round((c.total / expense) * 100) : 0;
                  const width = largest > 0 ? (c.total / largest) * 100 : 0;
                  return (
                    <li key={c.categoryId}>
                      <Link
                        href={`/uang/riwayat?bulan=${month}&kategori=${c.categoryId}`}
                        className="block space-y-1 rounded-lg p-1 hover:bg-muted"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span>{names[c.categoryId] ?? 'Tanpa kategori'}</span>
                          <span className="tabular-nums">
                            {formatRupiah(c.total)} <span className="text-muted-foreground">· {pct}%</span>
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-muted">
                          <div className="h-2 rounded-full bg-primary" style={{ width: `${width}%` }} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
