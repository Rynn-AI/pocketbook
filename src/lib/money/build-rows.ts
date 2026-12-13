import type { TransactionInput } from './schemas';
import type { TxRow } from './types';

export type TxInsert = Omit<TxRow, 'id' | 'created_at' | 'parent_transfer_id'>;

export const ADMIN_FEE_NOTE = 'Biaya admin transfer';

function normalizeNote(note: string | undefined): string | null {
  const trimmed = note?.trim();
  return trimmed ? trimmed : null;
}

/**
 * Mengubah input form menjadi baris tabel `transactions`.
 * Transfer dengan biaya admin menghasilkan baris pengeluaran terpisah dari dompet asal
 * (kategori "Biaya admin"). `parent_transfer_id` diisi oleh pemanggil setelah `main` tersimpan.
 */
export function buildTransactionRows(
  input: TransactionInput,
  adminFeeCategoryId: string,
): { main: TxInsert; fee: TxInsert | null } {
  if (input.kind === 'transfer') {
    const main: TxInsert = {
      kind: 'transfer',
      amount: input.amount,
      wallet_id: input.walletId,
      to_wallet_id: input.toWalletId,
      category_id: null,
      occurred_on: input.occurredOn,
      note: normalizeNote(input.note),
    };
    const fee: TxInsert | null =
      input.fee && input.fee > 0
        ? {
            kind: 'expense',
            amount: input.fee,
            wallet_id: input.walletId,
            to_wallet_id: null,
            category_id: adminFeeCategoryId,
            occurred_on: input.occurredOn,
            note: ADMIN_FEE_NOTE,
          }
        : null;
    return { main, fee };
  }

  return {
    main: {
      kind: input.kind,
      amount: input.amount,
      wallet_id: input.walletId,
      to_wallet_id: null,
      category_id: input.categoryId,
      occurred_on: input.occurredOn,
      note: normalizeNote(input.note),
    },
    fee: null,
  };
}
