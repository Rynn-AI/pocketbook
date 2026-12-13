import { monthlySummary } from '@/lib/money/summary';
import { tx } from './helpers';

it('ringkasan Desember: transfer dan bulan lain tidak ikut', () => {
  const transfer = tx({ kind: 'transfer', amount: 100000, wallet_id: 'bank', to_wallet_id: 'cash' });
  const txs = [
    tx({ kind: 'income', amount: 500000, category_id: 'saku', occurred_on: '2026-12-01' }),
    tx({ kind: 'expense', amount: 15000, category_id: 'c1', occurred_on: '2026-12-05' }),
    tx({ kind: 'expense', amount: 20000, category_id: 'c2', occurred_on: '2026-12-31' }),
    transfer,
    tx({ kind: 'expense', amount: 2500, category_id: 'admin', parent_transfer_id: transfer.id }),
    tx({ kind: 'expense', amount: 99000, category_id: 'c1', occurred_on: '2026-11-30' }),
  ];
  const s = monthlySummary(txs, '2026-12');
  expect(s.income).toBe(500000);
  expect(s.expense).toBe(37500);
  expect(s.byCategory).toEqual([
    { categoryId: 'c2', total: 20000 },
    { categoryId: 'c1', total: 15000 },
    { categoryId: 'admin', total: 2500 },
  ]);
});
