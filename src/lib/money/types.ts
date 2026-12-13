export type TxKind = 'income' | 'expense' | 'transfer';
export type CategoryKind = 'income' | 'expense';

export interface WalletGroupRow {
  id: string;
  name: string;
  sort_order: number;
}

export interface WalletRow {
  id: string;
  group_id: string;
  name: string;
  initial_balance: number;
  color: string | null;
  icon: string | null;
  archived: boolean;
}

export interface CategoryRow {
  id: string;
  kind: CategoryKind;
  name: string;
  sort_order: number;
  system_key: string | null;
}

export interface TxRow {
  id: string;
  kind: TxKind;
  amount: number;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
  occurred_on: string;
  note: string | null;
  parent_transfer_id: string | null;
  created_at: string;
}
