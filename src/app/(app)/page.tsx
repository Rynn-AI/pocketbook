import type { Metadata } from 'next';
import { Suspense } from 'react';
import { HomeHero } from '@/components/home/home-hero';
import { KuliahSummary } from '@/components/home/kuliah-summary';
import { MoneySummary } from '@/components/home/money-summary';
import { TaskSummary } from '@/components/home/task-summary';
import { lookupsFrom } from '@/components/money/tx-item';
import { PageSkeleton } from '@/components/page-skeleton';
import { addDays, monthKey } from '@/lib/dates';
import { formatLongDate, greeting } from '@/lib/greeting';
import { getActiveSemester, getSessionsInRange, getUpcomingTasks } from '@/lib/kuliah/queries';
import { homeDay, todayAndTomorrow } from '@/lib/kuliah/sessions';
import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import { getAllTransactions, getCategories, getWalletData } from '@/lib/money/queries';
import { snackProgress } from '@/lib/money/snack-limit';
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
  const [sessions, tasks] = await Promise.all([
    active ? getSessionsInRange(today, addDays(today, 1)) : [],
    getUpcomingTasks(today),
  ]);
  const day = homeDay(todayAndTomorrow(sessions, today));
  const total = computeTotals(groups, wallets, computeWalletBalances(wallets, txs)).total;
  const { income, expense } = monthlySummary(txs, monthKey(today));

  return (
    <section className="space-y-9">
      <HomeHero title={greeting(hour, account.nickname)} date={formatLongDate(today)} />
      <KuliahSummary hasSemester={active !== null} day={day} />
      <TaskSummary tasks={tasks} today={today} />
      <MoneySummary
        hasWallets={wallets.length > 0}
        total={total}
        income={income}
        expense={expense}
        snack={snackProgress(account.snackLimit, txs, today)}
        recent={recentTransactions(txs, 3)}
        lookups={lookupsFrom(wallets, categories)}
      />
    </section>
  );
}
