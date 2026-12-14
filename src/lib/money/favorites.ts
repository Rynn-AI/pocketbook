import { addDays } from '@/lib/dates';
import type { TxRow, WalletRow } from './types';

/** Jajan yang sering dicatat: satu ketukan di Catat langsung menyimpannya lagi untuk hari ini. */
export interface Favorite {
  key: string;
  amount: number;
  walletId: string;
  categoryId: string;
  /** Catatan dari pencatatan paling baru (null bila tanpa catatan). */
  note: string | null;
  count: number;
}

const WINDOW_DAYS = 60;
const MIN_COUNT = 3;

/** Catatan dibandingkan tanpa beda huruf besar dan spasi berlebih; kosong = tanpa catatan. */
function noteKey(note: string | null): string {
  return (note ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Kombinasi kategori + nominal + dompet + catatan dari pengeluaran yang dicatat minimal 3 kali
 * dalam 60 hari terakhir (hari ini termasuk), urut dari yang paling sering lalu yang terbaru.
 * Pemasukan, transfer, biaya admin, dan dompet yang diarsipkan tidak ikut.
 */
export function pickFavorites(txs: TxRow[], today: string, wallets: WalletRow[], limit = 4): Favorite[] {
  const active = new Set(wallets.filter((w) => !w.archived).map((w) => w.id));
  const since = addDays(today, -(WINDOW_DAYS - 1));
  const groups = new Map<string, Favorite & { latest: string }>();
  for (const t of txs) {
    if (t.kind !== 'expense' || t.parent_transfer_id !== null || !t.category_id) continue;
    if (!active.has(t.wallet_id) || t.occurred_on < since || t.occurred_on > today) continue;
    const key = [t.category_id, t.amount, t.wallet_id, noteKey(t.note)].join('|');
    const note = t.note?.trim() || null;
    const g = groups.get(key);
    if (!g) {
      groups.set(key, { key, amount: t.amount, walletId: t.wallet_id, categoryId: t.category_id, note, count: 1, latest: t.created_at });
    } else {
      g.count += 1;
      if (t.created_at > g.latest) {
        g.latest = t.created_at;
        g.note = note;
      }
    }
  }
  return [...groups.values()]
    .filter((g) => g.count >= MIN_COUNT)
    .sort((a, b) => b.count - a.count || (a.latest < b.latest ? 1 : a.latest > b.latest ? -1 : 0))
    .slice(0, limit)
    .map((g) => ({ key: g.key, amount: g.amount, walletId: g.walletId, categoryId: g.categoryId, note: g.note, count: g.count }));
}
