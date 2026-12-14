import type { Metadata } from 'next';
import { Suspense } from 'react';
import { KuliahSummary } from '@/components/home/kuliah-summary';
import { MoneySummary } from '@/components/home/money-summary';
import { lookupsFrom } from '@/components/money/tx-item';
import { PageSkeleton } from '@/components/page-skeleton';
import { addDays, monthKey } from '@/lib/dates';
import { formatLongDate, greeting } from '@/lib/greeting';
import { getActiveSemester, getSessionsInRange } from '@/lib/kuliah/queries';
import { homeDay, todayAndTomorrow } from '@/lib/kuliah/sessions';
import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { monthlySummary, recentTransactions } from '@/lib/money/summary';
import { getAccount } from '@/lib/profile/queries';
import { jakartaHourNow, todayJakartaNow } from '@/lib/today';

export const metadata: Metadata = { title: 'Beranda · Pocketbook' };

// Suspense langsung di halaman: navigasi pindah seketika, data menyusul.
export default function BerandaPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const [account, today, hour, active, { groups, wallets }, txs, categories] = await Promise.all([
    getAccount(),
    todayJakartaNow(),
    jakartaHourNow(),
    getActiveSemester(),
    getWalletData(),
    getAllTransactions(),
    getCategories(),
  ]);
  const day = active
    ? homeDay(todayAndTomorrow(await getSessionsInRange(today, addDays(today, 1)), today))
    : null;
  const total = computeTotals(groups, wallets, computeWalletBalances(wallets, txs)).total;
  const { income, expense } = monthlySummary(txs, monthKey(today));

  return (
    <section className="space-y-9">
      <header className="deal-in">
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] md:text-[2rem]">
          {greeting(hour, account.nickname)}
        </h1>
        <p className="mt-1 text-muted-foreground">{formatLongDate(today)}</p>
      </header>
      <KuliahSummary hasSemester={active !== null} day={day} />
      <MoneySummary
        hasWallets={wallets.length > 0}
        total={total}
        income={income}
        expense={expense}
        recent={recentTransactions(txs, 3)}
        lookups={lookupsFrom(wallets, categories)}
      />
    </section>
  );
}
