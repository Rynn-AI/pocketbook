import type { TxRow, WalletRow } from '@/lib/money/types';

let seq = 0;

export function tx(partial: Partial<TxRow>): TxRow {
  seq += 1;
  return {
    id: `tx-${seq}`,
    kind: 'expense',
    amount: 1000,
    wallet_id: 'cash',
    to_wallet_id: null,
    category_id: partial.kind === 'transfer' ? null : 'c1',
    occurred_on: '2026-12-13',
    note: null,
    parent_transfer_id: null,
    created_at: `2026-12-13T00:00:${String(seq % 60).padStart(2, '0')}.000Z`,
    ...partial,
  };
}

export function wallet(partial: Partial<WalletRow> & { id: string }): WalletRow {
  return {
    group_id: 'g-cash',
    name: partial.id,
    initial_balance: 0,
    color: null,
    icon: null,
    archived: false,
    ...partial,
  };
}
