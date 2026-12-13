import type { TxRow, WalletRow } from './types';

/**
 * Dompet dan kategori yang otomatis terpilih di catat cepat: dari transaksi
 * terakhir (berdasarkan `created_at`) dengan jenis yang sama. Baris biaya admin
 * diabaikan. Dompet yang sudah diarsipkan tidak pernah dipilih.
 */
export function pickQuickAddDefaults(
  recent: TxRow[],
  kind: 'income' | 'expense',
  wallets: WalletRow[],
): { walletId: string | null; categoryId: string | null } {
  const activeIds = new Set(wallets.filter((w) => !w.archived).map((w) => w.id));
  const firstActive = wallets.find((w) => !w.archived)?.id ?? null;

  let last: TxRow | null = null;
  for (const t of recent) {
    if (t.kind !== kind || t.parent_transfer_id !== null) continue;
    if (!last || t.created_at > last.created_at) last = t;
  }

  if (!last) return { walletId: firstActive, categoryId: null };
  return {
    walletId: activeIds.has(last.wallet_id) ? last.wallet_id : firstActive,
    categoryId: last.category_id,
  };
}
