import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { SectionHeading } from '@/components/page-header';
import { Amount } from '@/components/money/amount';
import { BanknoteCard } from '@/components/money/banknote-card';
import { lookupsFrom, TxItem } from '@/components/money/tx-item';
import { monthKey } from '@/lib/dates';
import { todayJakartaNow } from '@/lib/today';
import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import { formatRupiah } from '@/lib/money/format';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { monthlySummary, recentTransactions } from '@/lib/money/summary';

export const metadata: Metadata = { title: 'Uang · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function UangPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UangContent />
    </Suspense>
  );
}

const pill =
  'inline-flex h-10 items-center gap-2 rounded-full border bg-card/60 px-3.5 text-sm text-muted-foreground transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

async function UangContent() {
  const [{ groups, wallets }, txs, categories] = await Promise.all([
    getWalletData(),
    getAllTransactions(),
    getCategories(),
  ]);
  const totals = computeTotals(groups, wallets, computeWalletBalances(wallets, txs));
  const thisMonth = monthKey(await todayJakartaNow());
  const { income, expense } = monthlySummary(txs, thisMonth);
  const recent = recentTransactions(txs, 5);
  const lookups = lookupsFrom(wallets, categories);
  const shownGroups = totals.groups.filter((g) => g.wallets.length > 0);
  const colorOf = new Map(wallets.map((w) => [w.id, w.color]));
  const cards = shownGroups.flatMap((g) =>
    g.wallets.map((w) => ({ ...w, color: colorOf.get(w.id) ?? null, groupName: g.name })),
  );

  return (
    <section className="space-y-9">
      <h1 className="sr-only">Uang</h1>

      <div className="deal-in">
        <p className="text-sm font-medium text-muted-foreground">Total saldo</p>
        <Amount
          value={totals.total}
          roll
          className="mt-1 text-[2.9rem] leading-none font-extrabold tracking-[-0.035em] md:text-[3.5rem]"
        />
        <div className="mt-5 flex flex-wrap gap-2">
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

      <section aria-labelledby="dompet-heading">
        <SectionHeading id="dompet-heading" title="Dompet" link={{ href: '/uang/dompet', label: 'Kelola' }} />
        {cards.length === 0 ? (
          <Link
            href="/uang/dompet"
            className="surface flex flex-col items-start gap-1 border-dashed p-5 transition-colors hover:bg-card"
          >
            <span className="font-semibold">Belum ada dompet</span>
            <span className="text-sm text-muted-foreground">Tambahkan dompet pertamamu, misalnya uang tunai atau rekening bank.</span>
            <span className="mt-2 text-sm font-semibold text-primary-ink">Tambah dompet</span>
          </Link>
        ) : (
          <>
            <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
              {cards.map((w, i) => (
                <li
                  key={w.id}
                  className="deal-in w-[76%] shrink-0 snap-start sm:w-64 md:w-auto"
                  style={{ '--i': i + 1 } as React.CSSProperties}
                >
                  <BanknoteCard
                    href={`/uang/riwayat?dompet=${w.id}`}
                    name={w.name}
                    groupName={w.groupName}
                    balance={w.balance}
                    color={w.color}
                    archived={w.archived}
                  />
                </li>
              ))}
            </ul>
            {shownGroups.length > 1 && (
              <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {shownGroups.map((g) => (
                  <div key={g.id} className="flex items-baseline gap-1.5">
                    <dt className="text-muted-foreground">{g.name}</dt>
                    <dd className="font-semibold tabular-nums">{formatRupiah(g.total)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="recent-heading">
        <SectionHeading id="recent-heading" title="Transaksi terakhir" link={{ href: '/uang/riwayat', label: 'Lihat semua' }} />
        {recent.length === 0 ? (
          <div className="surface p-5 text-sm text-muted-foreground">
            Belum ada transaksi. Tekan tombol <span className="font-semibold text-foreground">+</span> untuk mencatat yang
            pertama.
          </div>
        ) : (
          <ul className="surface p-1.5">
            {recent.map((t) => (
              <TxItem key={t.id} tx={t} lookups={lookups} />
            ))}
          </ul>
        )}
      </section>

      <p className="text-center">
        <Link
          href="/uang/kategori"
          className="inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          Kelola kategori
        </Link>
      </p>
    </section>
  );
}
