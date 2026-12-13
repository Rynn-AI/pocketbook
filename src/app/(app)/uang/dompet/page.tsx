import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageHeader, SectionHeading } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { RenameForm } from '@/components/rename-form';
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
    <section>
      <PageHeader title="Dompet" back={{ href: '/uang', label: 'Uang' }} />

      <div className="space-y-7">
        {groups.map((g) => {
          const inGroup = active.filter((w) => w.group_id === g.id);
          const total = groupTotals[g.id] ?? 0;
          return (
            <section key={g.id} aria-label={`Grup ${g.name}`} className="surface p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 pb-2">
                <h2 className="flex items-baseline gap-2 text-lg font-bold">
                  {g.name}
                  <span className="text-sm font-medium text-muted-foreground tabular-nums">{formatRupiah(total)}</span>
                </h2>
                <RenameForm name={g.name} label={`Nama baru grup ${g.name}`} onRename={renameWalletGroup.bind(null, g.id)} />
              </div>
              {inGroup.length === 0 ? (
                <p className="px-2 pb-2 text-sm text-muted-foreground">Belum ada dompet di grup ini.</p>
              ) : (
                <ul className="space-y-1">
                  {inGroup.map((w) => (
                    <WalletItem key={w.id} wallet={w} balance={balances[w.id] ?? 0} groups={groups} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        <section aria-labelledby="tambah-dompet">
          <SectionHeading id="tambah-dompet" title="Tambah dompet" />
          <div className="surface p-4">
            {groups.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tambahkan grup dulu.</p>
            ) : (
              <AddWalletForm groups={groups} />
            )}
          </div>
        </section>

        <section aria-labelledby="tambah-grup">
          <SectionHeading id="tambah-grup" title="Tambah grup" />
          <div className="surface p-4">
            <AddGroupForm />
          </div>
        </section>

        {archived.length > 0 && (
          <details className="surface p-3">
            <summary className="flex h-10 cursor-pointer items-center px-2 font-semibold">
              Diarsipkan ({archived.length})
            </summary>
            <ul className="mt-1 space-y-1">
              {archived.map((w) => (
                <WalletItem key={w.id} wallet={w} balance={balances[w.id] ?? 0} groups={groups} />
              ))}
            </ul>
          </details>
        )}
      </div>
    </section>
  );
}
