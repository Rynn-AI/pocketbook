import { SlidersHorizontal } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { MonthSwitcher } from '@/components/month-switcher';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { lookupsFrom, TxItem } from '@/components/money/tx-item';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isMonthKey, monthKey, shiftMonth } from '@/lib/dates';
import { todayJakartaNow } from '@/lib/today';
import { isUuid } from '@/lib/ids';
import { formatRupiah } from '@/lib/money/format';
import { arrangeHistory, formatDateHeading } from '@/lib/money/history';
import { getCategories, getTransactions, getWalletData } from '@/lib/money/queries';
import { monthlySummary } from '@/lib/money/summary';

export const metadata: Metadata = { title: 'Riwayat · Pocketbook' };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function RiwayatPage({ searchParams }: PageProps<'/uang/riwayat'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RiwayatContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RiwayatContent({ searchParams }: Pick<PageProps<'/uang/riwayat'>, 'searchParams'>) {
  const sp = await searchParams;
  const bulanParam = first(sp.bulan);
  const month = isMonthKey(bulanParam) ? bulanParam : monthKey(await todayJakartaNow());
  const walletId = isUuid(first(sp.dompet)) ? first(sp.dompet) : undefined;
  const categoryId = isUuid(first(sp.kategori)) ? first(sp.kategori) : undefined;

  const [{ wallets }, categories, txs] = await Promise.all([
    getWalletData(),
    getCategories(),
    getTransactions({ month, walletId, categoryId }),
  ]);
  const lookups = lookupsFrom(wallets, categories);
  const groups = arrangeHistory(txs);
  const { income, expense } = monthlySummary(txs, month);
  const activeFilters = [
    walletId ? lookups.walletNames[walletId] : null,
    categoryId ? lookups.categoryNames[categoryId] : null,
  ].filter(Boolean);

  const link = (m: string) => {
    const q = new URLSearchParams({ bulan: m });
    if (walletId) q.set('dompet', walletId);
    if (categoryId) q.set('kategori', categoryId);
    return `/uang/riwayat?${q}`;
  };

  return (
    <section>
      <PageHeader title="Riwayat" back={{ href: '/uang', label: 'Uang' }} />

      <div className="space-y-5">
        <MonthSwitcher month={month} prevHref={link(shiftMonth(month, -1))} nextHref={link(shiftMonth(month, 1))} />

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex h-9 items-center gap-2 rounded-full border bg-card/60 px-3 text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-income" />
            Masuk <span className="font-semibold text-income tabular-nums">{formatRupiah(income)}</span>
          </span>
          <span className="inline-flex h-9 items-center gap-2 rounded-full border bg-card/60 px-3 text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-expense" />
            Keluar <span className="font-semibold text-expense tabular-nums">{formatRupiah(expense)}</span>
          </span>
        </div>

        <details className="group surface" open={activeFilters.length > 0}>
          <summary className="flex h-12 cursor-pointer list-none items-center gap-2 rounded-3xl px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
            Filter
            {activeFilters.length > 0 && (
              <span className="truncate font-normal text-muted-foreground">{activeFilters.join(', ')}</span>
            )}
          </summary>
          <form method="get" className="grid gap-3 px-4 pb-4 sm:grid-cols-4 sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="f-bulan">Bulan</Label>
              <Input id="f-bulan" name="bulan" type="month" defaultValue={month} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="f-dompet">Dompet</Label>
              <NativeSelect id="f-dompet" name="dompet" defaultValue={walletId ?? ''}>
                <option value="">Semua dompet</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                    {w.archived ? ' (arsip)' : ''}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="f-kategori">Kategori</Label>
              <NativeSelect id="f-kategori" name="kategori" defaultValue={categoryId ?? ''}>
                <option value="">Semua kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.kind === 'expense' ? 'keluar' : 'masuk'})
                  </option>
                ))}
              </NativeSelect>
            </div>
            <Button type="submit">Terapkan</Button>
          </form>
        </details>

        {groups.length === 0 ? (
          <div className="surface p-5 text-sm text-muted-foreground">
            {activeFilters.length > 0 ? 'Tidak ada transaksi yang cocok dengan filter ini.' : 'Belum ada transaksi di bulan ini.'}
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((g) => {
              const dayExpense = g.items.reduce((sum, i) => (i.tx.kind === 'expense' ? sum + i.tx.amount : sum), 0);
              return (
                <section key={g.date} aria-label={formatDateHeading(g.date)}>
                  <div className="mb-1.5 flex items-baseline justify-between px-1">
                    <h2 className="text-sm font-semibold text-muted-foreground">{formatDateHeading(g.date)}</h2>
                    {dayExpense > 0 && (
                      <span className="text-xs text-muted-foreground tabular-nums">
                        keluar {formatRupiah(dayExpense)}
                      </span>
                    )}
                  </div>
                  <ul className="surface p-1.5">
                    {g.items.map((item) => (
                      <TxItem key={item.tx.id} tx={item.tx} isFee={item.isFee} lookups={lookups} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
