import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { lookupsFrom, TxItem } from '@/components/money/tx-item';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { monthKey } from '@/lib/dates';
import { todayJakartaNow } from '@/lib/today';
import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import { formatRupiah } from '@/lib/money/format';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { monthlySummary } from '@/lib/money/summary';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Uang · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function UangPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UangContent />
    </Suspense>
  );
}

async function UangContent() {
  const [{ groups, wallets }, txs, categories] = await Promise.all([
    getWalletData(),
    getAllTransactions(),
    getCategories(),
  ]);
  const totals = computeTotals(groups, wallets, computeWalletBalances(wallets, txs));
  const thisMonth = monthKey(await todayJakartaNow());
  const { expense } = monthlySummary(txs, thisMonth);
  const recent = txs.filter((t) => t.parent_transfer_id === null).slice(0, 5);
  const lookups = lookupsFrom(wallets, categories);

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-semibold">Uang</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="bg-primary text-primary-foreground">
          <CardHeader>
            <CardTitle className="text-sm font-medium opacity-90">Total saldo</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{formatRupiah(totals.total)}</p>
          </CardContent>
        </Card>
        <Link href="/uang/ringkasan" className="block rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50">
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Pengeluaran bulan ini</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{formatRupiah(expense)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Lihat ringkasan ›</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Dompet</CardTitle>
          <Link href="/uang/dompet" className="text-sm text-primary hover:underline">
            Kelola dompet
          </Link>
        </CardHeader>
        <CardContent className="space-y-4">
          {wallets.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Belum ada dompet.{' '}
              <Link href="/uang/dompet" className="text-primary hover:underline">
                Tambah dompet
              </Link>
            </p>
          )}
          {totals.groups
            .filter((g) => g.wallets.length > 0)
            .map((g) => (
              <div key={g.id} className="space-y-1">
                <div className="flex items-baseline justify-between text-sm font-medium">
                  <span>{g.name}</span>
                  <span className="tabular-nums text-muted-foreground">{formatRupiah(g.total)}</span>
                </div>
                <ul className="space-y-0.5">
                  {g.wallets.map((w) => (
                    <li key={w.id} className="flex items-baseline justify-between pl-3 text-sm">
                      <span className={cn(w.archived && 'text-muted-foreground')}>
                        {w.name}
                        {w.archived && <span className="ml-2 text-xs">(diarsipkan)</span>}
                      </span>
                      <span className={cn('tabular-nums', w.balance < 0 && 'text-destructive')}>
                        {formatRupiah(w.balance)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Transaksi terakhir</CardTitle>
          <Link href="/uang/riwayat" className="text-sm text-primary hover:underline">
            Lihat riwayat
          </Link>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada transaksi.</p>
          ) : (
            <ul>
              {recent.map((t) => (
                <TxItem key={t.id} tx={t} lookups={lookups} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-center text-sm">
        <Link href="/uang/kategori" className="text-muted-foreground hover:underline">
          Kelola kategori
        </Link>
      </p>
    </section>
  );
}
