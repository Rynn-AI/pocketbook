import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PageHeader } from '@/components/page-header';
import { PageSkeleton } from '@/components/page-skeleton';
import { nowForRequest, todayJakartaNow } from '@/lib/today';
import { createTransaction, deleteTransaction } from '@/lib/money/actions';
import { pickFavorites } from '@/lib/money/favorites';
import { pickQuickAddDefaults } from '@/lib/money/quick-add-defaults';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { QuickAddForm } from './quick-add-form';

export const metadata: Metadata = { title: 'Catat · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function CatatPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CatatContent />
    </Suspense>
  );
}

async function CatatContent() {
  const [{ wallets }, categories, txs] = await Promise.all([
    getWalletData(),
    getCategories(),
    getAllTransactions(),
  ]);
  const active = wallets.filter((w) => !w.archived);

  if (active.length === 0) {
    return (
      <section className="mx-auto max-w-lg">
        <PageHeader title="Catat" />
        <Link
          href="/uang/dompet"
          className="surface flex flex-col items-start gap-1 border-dashed p-5 transition-colors hover:bg-card"
        >
          <span className="font-semibold">Belum ada dompet</span>
          <span className="text-sm text-muted-foreground">Transaksi dicatat ke sebuah dompet. Tambahkan satu dulu.</span>
          <span className="mt-2 text-sm font-semibold text-primary-ink">Tambah dompet dulu</span>
        </Link>
      </section>
    );
  }

  // Kategori mengikuti kebiasaan di jam sekarang (WIB), dompet dari transaksi terakhir.
  const now = await nowForRequest();
  const defaults = {
    expense: pickQuickAddDefaults(txs, 'expense', active, now),
    income: pickQuickAddDefaults(txs, 'income', active, now),
  };
  const today = await todayJakartaNow();

  return (
    <section className="mx-auto max-w-lg">
      <PageHeader title="Catat" />
      <QuickAddForm
        wallets={active}
        categories={categories}
        defaults={defaults}
        onSubmit={createTransaction}
        favorites={pickFavorites(txs, today, active)}
        onUndo={deleteTransaction}
        today={today}
      />
    </section>
  );
}
