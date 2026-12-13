import type { TxRow, WalletGroupRow, WalletRow } from './types';

/**
 * Saldo setiap dompet = saldo awal + pemasukan − pengeluaran ± transfer.
 * Saldo tidak pernah disimpan di database; selalu dihitung dari sini.
 */
export function computeWalletBalances(wallets: WalletRow[], txs: TxRow[]): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const w of wallets) balances[w.id] = w.initial_balance;

  const add = (walletId: string | null, delta: number) => {
    if (walletId && walletId in balances) balances[walletId] += delta;
  };

  for (const t of txs) {
    switch (t.kind) {
      case 'income':
        add(t.wallet_id, t.amount);
        break;
      case 'expense':
        add(t.wallet_id, -t.amount);
        break;
      case 'transfer':
        add(t.wallet_id, -t.amount);
        add(t.to_wallet_id, t.amount);
        break;
    }
  }
  return balances;
}

export interface TotalsWallet {
  id: string;
  name: string;
  balance: number;
  archived: boolean;
}

export interface Totals {
  total: number;
  groups: { id: string; name: string; total: number; wallets: TotalsWallet[] }[];
}

/**
 * Total saldo keseluruhan dan per grup. Dompet arsip tetap dihitung,
 * tetapi hanya ditampilkan kalau saldonya bukan 0.
 */
export function computeTotals(
  groups: WalletGroupRow[],
  wallets: WalletRow[],
  balances: Record<string, number>,
): Totals {
  const sortedGroups = [...groups].sort((a, b) => a.sort_order - b.sort_order);
  let total = 0;

  const result = sortedGroups.map((g) => {
    const inGroup = wallets.filter((w) => w.group_id === g.id);
    let groupTotal = 0;
    const shown: TotalsWallet[] = [];
    for (const w of inGroup) {
      const balance = balances[w.id] ?? w.initial_balance;
      groupTotal += balance;
      if (!w.archived || balance !== 0) {
        shown.push({ id: w.id, name: w.name, balance, archived: w.archived });
      }
    }
    total += groupTotal;
    return { id: g.id, name: g.name, total: groupTotal, wallets: shown };
  });

  return { total, groups: result };
}
