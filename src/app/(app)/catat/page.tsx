import type { Metadata } from 'next';
import Link from 'next/link';
import { todayJakarta } from '@/lib/dates';
import { createTransaction } from '@/lib/money/actions';
import { pickQuickAddDefaults } from '@/lib/money/quick-add-defaults';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { QuickAddForm } from './quick-add-form';

export const metadata: Metadata = { title: 'Catat · Pocketbook' };

export default async function CatatPage() {
  const [{ wallets }, categories, txs] = await Promise.all([
    getWalletData(),
    getCategories(),
    getAllTransactions(),
  ]);
  const active = wallets.filter((w) => !w.archived);

  if (active.length === 0) {
    return (
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Catat</h1>
        <p className="text-muted-foreground">Belum ada dompet.</p>
        <Link href="/uang/dompet" className="font-medium text-primary underline-offset-4 hover:underline">
          Tambah dompet dulu
        </Link>
      </section>
    );
  }

  const defaults = {
    expense: pickQuickAddDefaults(txs, 'expense', active),
    income: pickQuickAddDefaults(txs, 'income', active),
  };

  return (
    <section className="mx-auto max-w-lg space-y-4">
      <h1 className="sr-only">Catat transaksi</h1>
      <QuickAddForm
        wallets={active}
        categories={categories}
        defaults={defaults}
        onSubmit={createTransaction}
        today={todayJakarta()}
      />
    </section>
  );
}
