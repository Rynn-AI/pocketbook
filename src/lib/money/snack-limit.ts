import { z } from 'zod';
import { monthBounds, monthKey } from '@/lib/dates';
import type { CategoryRow, TxRow } from './types';

/**
 * Batas jajan bulanan. `amount` null = dimatikan. Yang disimpan kategori yang TIDAK dihitung,
 * supaya kategori baru otomatis ikut dihitung.
 */
export const snackLimitSchema = z.object({
  amount: z.number().int().positive().nullable(),
  excluded: z.array(z.uuid()).max(100),
});

export type SnackLimit = z.infer<typeof snackLimitSchema>;

export interface SnackProgress {
  limit: number;
  spent: number;
  /** Negatif bila sudah lewat batas. */
  remaining: number;
  ratio: number;
  state: 'ok' | 'warn' | 'over';
  /** Sisa per hari sampai akhir bulan, dibulatkan ke bawah ke ribuan; null bila tidak berguna. */
  perDay: number | null;
}

const WARN_RATIO = 0.8;
const DAY_MS = 24 * 60 * 60 * 1000;
const FIXED_COSTS = new Set(['kos', 'kuliah']);

/** Batas dari `user_metadata` akun. Bentuk yang rusak dianggap belum diatur. */
export function snackLimitFrom(metadata: unknown): SnackLimit | null {
  if (typeof metadata !== 'object' || metadata === null) return null;
  const parsed = snackLimitSchema.safeParse((metadata as Record<string, unknown>).snack_limit);
  return parsed.success ? parsed.data : null;
}

/** Kategori yang awalnya tidak dihitung: biaya tetap (Kos, Kuliah) dan biaya admin transfer. */
export function defaultExcluded(categories: CategoryRow[]): string[] {
  return categories
    .filter((c) => c.kind === 'expense')
    .filter((c) => c.system_key === 'admin_fee' || FIXED_COSTS.has(c.name.trim().toLowerCase()))
    .map((c) => c.id);
}

/** Pemakaian batas jajan di bulan yang memuat `today` (WIB). Null bila batas belum diatur atau dimatikan. */
export function snackProgress(limit: SnackLimit | null, txs: TxRow[], today: string): SnackProgress | null {
  if (!limit?.amount) return null;
  const month = monthKey(today);
  const excluded = new Set(limit.excluded);
  let spent = 0;
  for (const t of txs) {
    if (t.kind !== 'expense' || monthKey(t.occurred_on) !== month) continue;
    if (t.category_id !== null && excluded.has(t.category_id)) continue;
    spent += t.amount;
  }

  const remaining = limit.amount - spent;
  // Hari ini termasuk. Kedua tanggal dibaca sebagai UTC, jadi selisihnya selalu hari penuh.
  const daysLeft = (Date.parse(monthBounds(month).endExclusive) - Date.parse(today)) / DAY_MS;
  const perDay = Math.floor(remaining / daysLeft / 1000) * 1000;
  return {
    limit: limit.amount,
    spent,
    remaining,
    ratio: spent / limit.amount,
    state: remaining < 0 ? 'over' : spent >= limit.amount * WARN_RATIO ? 'warn' : 'ok',
    perDay: daysLeft > 1 && perDay >= 1000 ? perDay : null,
  };
}
