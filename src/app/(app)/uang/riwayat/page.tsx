import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { lookupsFrom, TxItem } from '@/components/money/tx-item';
import { NativeSelect } from '@/components/native-select';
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

const monthLabel = (month: string) =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T00:00:00Z`),
  );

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

  const link = (m: string) => {
    const q = new URLSearchParams({ bulan: m });
    if (walletId) q.set('dompet', walletId);
    if (categoryId) q.set('kategori', categoryId);
    return `/uang/riwayat?${q}`;
  };

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <Link href="/uang" className="text-sm text-muted-foreground hover:underline">
          ‹ Uang
        </Link>
        <h1 className="text-2xl font-semibold">Riwayat</h1>
      </div>

      <div className="flex items-center justify-between">
        <Link href={link(shiftMonth(month, -1))} className="rounded-lg px-3 py-1.5 hover:bg-muted" aria-label="Bulan sebelumnya">
          ‹
        </Link>
        <p className="font-medium capitalize">{monthLabel(month)}</p>
        <Link href={link(shiftMonth(month, 1))} className="rounded-lg px-3 py-1.5 hover:bg-muted" aria-label="Bulan berikutnya">
          ›
        </Link>
      </div>

      <form method="get" className="grid gap-3 rounded-xl border p-3 sm:grid-cols-4 sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="f-bulan">Bulan</Label>
          <Input id="f-bulan" name="bulan" type="month" defaultValue={month} className="h-10" />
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
        <Button type="submit" className="h-10">
          Terapkan
        </Button>
      </form>

      <p className="text-sm text-muted-foreground">
        Masuk <span className="font-medium text-emerald-600 dark:text-emerald-400">{formatRupiah(income)}</span> · Keluar{' '}
        <span className="font-medium text-red-600 dark:text-red-400">{formatRupiah(expense)}</span>
      </p>

      {groups.length === 0 ? (
        <p className="text-muted-foreground">Belum ada transaksi.</p>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.date}>
              <h2 className="mb-1 text-sm font-medium text-muted-foreground">{formatDateHeading(g.date)}</h2>
              <ul className="rounded-xl border">
                {g.items.map((item) => (
                  <TxItem key={item.tx.id} tx={item.tx} isFee={item.isFee} lookups={lookups} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
