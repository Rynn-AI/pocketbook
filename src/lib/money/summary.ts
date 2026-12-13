import { monthKey } from '@/lib/dates';
import type { TxRow } from './types';

export interface MonthlySummary {
  income: number;
  expense: number;
  /** Pengeluaran per kategori, terurut dari yang terbesar. */
  byCategory: { categoryId: string; total: number }[];
}

/**
 * Ringkasan satu bulan ("YYYY-MM"). Transfer tidak pernah dihitung sebagai
 * pemasukan atau pengeluaran; biaya admin transfer dihitung sebagai pengeluaran.
 */
export function monthlySummary(txs: TxRow[], month: string): MonthlySummary {
  let income = 0;
  let expense = 0;
  const perCategory = new Map<string, number>();

  for (const t of txs) {
    if (monthKey(t.occurred_on) !== month) continue;
    if (t.kind === 'income') {
      income += t.amount;
    } else if (t.kind === 'expense') {
      expense += t.amount;
      const key = t.category_id ?? '';
      perCategory.set(key, (perCategory.get(key) ?? 0) + t.amount);
    }
  }

  const byCategory = [...perCategory.entries()]
    .map(([categoryId, total]) => ({ categoryId, total }))
    .sort((a, b) => b.total - a.total || a.categoryId.localeCompare(b.categoryId));

  return { income, expense, byCategory };
}
