import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { RenameForm } from '@/components/rename-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { renameWalletGroup } from '@/lib/money/actions';
import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import { formatRupiah } from '@/lib/money/format';
import { getAllTransactions, getWalletData } from '@/lib/money/queries';
import { AddGroupForm, AddWalletForm } from './add-forms';
import { WalletItem } from './wallet-item';

export const metadata: Metadata = { title: 'Dompet · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function DompetPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DompetContent />
    </Suspense>
  );
}

async function DompetContent() {
  const [{ groups, wallets }, txs] = await Promise.all([getWalletData(), getAllTransactions()]);
  const balances = computeWalletBalances(wallets, txs);
  const active = wallets.filter((w) => !w.archived);
  const archived = wallets.filter((w) => w.archived);
  // Total grup sama persis dengan Beranda: dompet arsip yang masih bersaldo tetap dihitung.
  const groupTotals = Object.fromEntries(
    computeTotals(groups, wallets, balances).groups.map((g) => [g.id, g.total]),
  );

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link href="/uang" className="text-sm text-muted-foreground hover:underline">
          ‹ Uang
        </Link>
        <h1 className="text-2xl font-semibold">Kelola dompet</h1>
      </div>

      {groups.map((g) => {
        const inGroup = active.filter((w) => w.group_id === g.id);
        const total = groupTotals[g.id] ?? 0;
        return (
          <Card key={g.id}>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-baseline gap-2">
                {g.name}
                <span className="text-sm font-normal text-muted-foreground tabular-nums">{formatRupiah(total)}</span>
              </CardTitle>
              <RenameForm name={g.name} label={`Nama baru grup ${g.name}`} onRename={renameWalletGroup.bind(null, g.id)} />
            </CardHeader>
            <CardContent>
              {inGroup.length === 0 ? (
                <p className="text-sm text-muted-foreground">Belum ada dompet di grup ini.</p>
              ) : (
                <ul className="divide-y">
                  {inGroup.map((w) => (
                    <WalletItem key={w.id} wallet={w} balance={balances[w.id] ?? 0} groups={groups} />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        );
      })}

      <Card>
        <CardHeader>
          <CardTitle>Tambah dompet</CardTitle>
        </CardHeader>
        <CardContent>
          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">Tambahkan grup dulu.</p>
          ) : (
            <AddWalletForm groups={groups} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tambah grup</CardTitle>
        </CardHeader>
        <CardContent>
          <AddGroupForm />
        </CardContent>
      </Card>

      {archived.length > 0 && (
        <details className="rounded-xl border p-4">
          <summary className="cursor-pointer font-medium">Diarsipkan ({archived.length})</summary>
          <ul className="mt-2 divide-y">
            {archived.map((w) => (
              <WalletItem key={w.id} wallet={w} balance={balances[w.id] ?? 0} groups={groups} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
