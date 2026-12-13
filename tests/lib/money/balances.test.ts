import { computeTotals, computeWalletBalances } from '@/lib/money/balances';
import type { WalletGroupRow } from '@/lib/money/types';
import { tx, wallet } from './helpers';

describe('computeWalletBalances', () => {
  it('saldo awal + pemasukan − pengeluaran', () => {
    const wallets = [wallet({ id: 'bank', initial_balance: 100000 })];
    const txs = [
      tx({ kind: 'income', amount: 50000, wallet_id: 'bank' }),
      tx({ kind: 'expense', amount: 20000, wallet_id: 'bank' }),
    ];
    expect(computeWalletBalances(wallets, txs).bank).toBe(130000);
  });

  it('transfer memindahkan uang, biaya admin mengurangi dompet asal', () => {
    const wallets = [wallet({ id: 'bank', initial_balance: 100000 }), wallet({ id: 'cash' })];
    const transfer = tx({ kind: 'transfer', amount: 30000, wallet_id: 'bank', to_wallet_id: 'cash' });
    const fee = tx({
      kind: 'expense', amount: 2500, wallet_id: 'bank', category_id: 'admin',
      parent_transfer_id: transfer.id,
    });
    const b = computeWalletBalances(wallets, [transfer, fee]);
    expect(b.bank).toBe(67500);
    expect(b.cash).toBe(30000);
  });

  it('dompet tanpa transaksi = saldo awal', () => {
    const b = computeWalletBalances([wallet({ id: 'dana', initial_balance: 12345 })], []);
    expect(b.dana).toBe(12345);
  });
});

describe('computeTotals', () => {
  const groups: WalletGroupRow[] = [
    { id: 'g-bank', name: 'Bank', sort_order: 1 },
    { id: 'g-cash', name: 'Cash', sort_order: 0 },
  ];

  it('dompet arsip bersaldo tetap dihitung dan tampil sebagai archived', () => {
    const wallets = [
      wallet({ id: 'cash', group_id: 'g-cash' }),
      wallet({ id: 'bca', group_id: 'g-bank' }),
      wallet({ id: 'lama', group_id: 'g-bank', archived: true }),
    ];
    const t = computeTotals(groups, wallets, { cash: 5000, bca: 20000, lama: 10000 });
    expect(t.total).toBe(35000);
    const bank = t.groups.find((g) => g.id === 'g-bank')!;
    expect(bank.total).toBe(30000);
    expect(bank.wallets).toContainEqual({ id: 'lama', name: 'lama', balance: 10000, archived: true });
  });

  it('dompet arsip bersaldo 0 tidak tampil', () => {
    const wallets = [wallet({ id: 'kosong', group_id: 'g-bank', archived: true })];
    const t = computeTotals(groups, wallets, { kosong: 0 });
    expect(t.groups.find((g) => g.id === 'g-bank')!.wallets).toEqual([]);
  });

  it('urutan grup mengikuti sort_order', () => {
    const t = computeTotals(groups, [], {});
    expect(t.groups.map((g) => g.name)).toEqual(['Cash', 'Bank']);
  });
});
