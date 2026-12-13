import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/page-skeleton';
import { notFound } from 'next/navigation';
import { todayJakartaNow } from '@/lib/today';
import { getCategories, getTransaction, getWalletData } from '@/lib/money/queries';
import type { TransactionInput } from '@/lib/money/schemas';
import type { TxRow } from '@/lib/money/types';
import { EditTransaction } from './edit-transaction';

export const metadata: Metadata = { title: 'Edit transaksi · Pocketbook' };

function toInput(main: TxRow, fee: TxRow | null): TransactionInput {
  const note = main.note ?? undefined;
  if (main.kind === 'transfer') {
    return {
      kind: 'transfer',
      amount: main.amount,
      walletId: main.wallet_id,
      toWalletId: main.to_wallet_id ?? '',
      occurredOn: main.occurred_on,
      note,
      fee: fee?.amount,
    };
  }
  return {
    kind: main.kind,
    amount: main.amount,
    walletId: main.wallet_id,
    categoryId: main.category_id ?? '',
    occurredOn: main.occurred_on,
    note,
  };
}

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function EditTransaksiPage({ params }: PageProps<'/uang/transaksi/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditTransaksiContent params={params} />
    </Suspense>
  );
}

async function EditTransaksiContent({ params }: Pick<PageProps<'/uang/transaksi/[id]'>, 'params'>) {
  const { id } = await params;
  const [found, { wallets }, categories] = await Promise.all([getTransaction(id), getWalletData(), getCategories()]);
  if (!found) notFound();

  const { main, fee } = found;
  // Dompet arsip yang dipakai transaksi ini tetap harus bisa dipilih saat edit.
  const used = new Set([main.wallet_id, main.to_wallet_id]);
  const selectable = wallets.filter((w) => !w.archived || used.has(w.id));
  const initial = toInput(main, fee);

  return (
    <section className="mx-auto max-w-lg space-y-4">
      <div className="space-y-1">
        <Link href="/uang/riwayat" className="text-sm text-muted-foreground hover:underline">
          ‹ Riwayat
        </Link>
        <h1 className="text-2xl font-semibold">Edit transaksi</h1>
      </div>
      <EditTransaction
        // Halaman bisa disimpan (Activity): key dari data memaksa form dipasang ulang kalau
        // transaksinya berubah (misalnya diedit dari perangkat lain), bukan memakai state lama.
        key={JSON.stringify(initial)}
        id={main.id}
        initial={initial}
        wallets={selectable}
        categories={categories}
        defaults={{
          expense: { walletId: main.wallet_id, categoryId: null },
          income: { walletId: main.wallet_id, categoryId: null },
        }}
        today={await todayJakartaNow()}
      />
    </section>
  );
}
