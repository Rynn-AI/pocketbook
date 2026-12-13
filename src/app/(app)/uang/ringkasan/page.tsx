import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { MonthSwitcher } from '@/components/month-switcher';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { Amount } from '@/components/money/amount';
import { CategoryIcon } from '@/components/money/category-icon';
import { isMonthKey, monthKey, shiftMonth } from '@/lib/dates';
import { todayJakartaNow } from '@/lib/today';
import { formatRupiah } from '@/lib/money/format';
import { getCategories, getTransactions } from '@/lib/money/queries';
import { monthlySummary } from '@/lib/money/summary';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Ringkasan · Pocketbook' };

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
    <section>
      <PageHeader title="Ringkasan bulanan" back={{ href: '/uang', label: 'Uang' }} />

      <div className="space-y-7">
        <MonthSwitcher
          month={month}
          prevHref={`/uang/ringkasan?bulan=${shiftMonth(month, -1)}`}
          nextHref={`/uang/ringkasan?bulan=${shiftMonth(month, 1)}`}
        />

        <div>
          <p className="text-sm font-medium text-muted-foreground">Selisih bulan ini</p>
          <Amount
            value={diff}
            className={cn('mt-1 text-[2.4rem] leading-none font-extrabold tracking-[-0.03em]', diff < 0 && 'text-expense')}
          />
          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="surface p-4">
              <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden="true" className="size-2 rounded-full bg-income" />
                Pemasukan
              </dt>
              <dd className="mt-1 text-lg font-bold text-income tabular-nums">{formatRupiah(income)}</dd>
            </div>
            <div className="surface p-4">
              <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden="true" className="size-2 rounded-full bg-expense" />
                Pengeluaran
              </dt>
              <dd className="mt-1 text-lg font-bold text-expense tabular-nums">{formatRupiah(expense)}</dd>
            </div>
          </dl>
        </div>

        {empty ? (
          <div className="surface p-5 text-sm text-muted-foreground">Belum ada transaksi di bulan ini.</div>
        ) : (
          <section aria-labelledby="per-kategori">
            <SectionHeading id="per-kategori" title="Pengeluaran per kategori" />
            {byCategory.length === 0 ? (
              <div className="surface p-5 text-sm text-muted-foreground">Belum ada pengeluaran.</div>
            ) : (
              <ul className="surface p-1.5">
                {byCategory.map((c) => {
                  const pct = expense > 0 ? Math.round((c.total / expense) * 100) : 0;
                  const width = largest > 0 ? (c.total / largest) * 100 : 0;
                  const name = names[c.categoryId] ?? 'Tanpa kategori';
                  return (
                    <li key={c.categoryId}>
                      <Link
                        href={`/uang/riwayat?bulan=${month}&kategori=${c.categoryId}`}
                        className="flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-foreground/[0.05] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <CategoryIcon name={name} kind="expense" />
                        <span className="min-w-0 flex-1 space-y-2">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate font-medium">{name}</span>
                            <span className="shrink-0 font-semibold tabular-nums">{formatRupiah(c.total)}</span>
                          </span>
                          <span className="flex items-center gap-3">
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/8">
                              <span
                                className="block h-full rounded-full bg-primary"
                                style={{ width: `${width}%` }}
                              />
                            </span>
                            <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                              {pct}%
                            </span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </section>
  );
}
