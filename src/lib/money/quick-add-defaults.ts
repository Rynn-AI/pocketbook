import { jakartaMinutes } from '@/lib/dates';
import type { TxRow, WalletRow } from './types';

const NEAR_MINUTES = 60;
const LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000;
const MIN_MATCHES = 2;

/**
 * Kategori yang paling sering dicatat di sekitar jam `now` (WIB, selisih ≤ 60 menit, melewati
 * tengah malam) dalam 30 hari terakhir, bila minimal 2 kali; seri → yang dicatat paling baru.
 * Jam diambil dari `created_at` (saat dicatat), karena tanggal transaksi tidak menyimpan jam.
 */
function categoryForTime(recent: TxRow[], kind: 'income' | 'expense', now: Date): string | null {
  const nowMs = now.getTime();
  const nowMinutes = jakartaMinutes(now);
  const counts = new Map<string, { n: number; latest: string }>();
  for (const t of recent) {
    if (t.kind !== kind || t.parent_transfer_id !== null || !t.category_id) continue;
    const at = new Date(t.created_at);
    const age = nowMs - at.getTime();
    if (!(age >= 0 && age <= LOOKBACK_MS)) continue;
    const diff = Math.abs(jakartaMinutes(at) - nowMinutes);
    if (Math.min(diff, 1440 - diff) > NEAR_MINUTES) continue;
    const c = counts.get(t.category_id);
    if (!c) counts.set(t.category_id, { n: 1, latest: t.created_at });
    else {
      c.n += 1;
      if (t.created_at > c.latest) c.latest = t.created_at;
    }
  }
  let best: { id: string; n: number; latest: string } | null = null;
  for (const [id, c] of counts) {
    if (c.n < MIN_MATCHES) continue;
    if (!best || c.n > best.n || (c.n === best.n && c.latest > best.latest)) best = { id, ...c };
  }
  return best?.id ?? null;
}

/**
 * Dompet dan kategori yang otomatis terpilih di catat cepat: dari transaksi
 * terakhir (berdasarkan `created_at`) dengan jenis yang sama. Baris biaya admin
 * diabaikan. Dompet yang sudah diarsipkan tidak pernah dipilih. Dengan `now`,
 * kategori mengikuti kebiasaan di jam itu bila polanya sudah ada (lihat categoryForTime).
 */
export function pickQuickAddDefaults(
  recent: TxRow[],
  kind: 'income' | 'expense',
  wallets: WalletRow[],
  now?: Date,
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
    categoryId: (now && categoryForTime(recent, kind, now)) ?? last.category_id,
  };
}
