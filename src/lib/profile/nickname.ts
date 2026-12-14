import { z } from 'zod';

export const NICKNAME_MAX = 30;

/** Nama panggilan untuk sapaan di Beranda. Kosong/spasi saja → null (belum diisi). */
export const nicknameSchema = z
  .string()
  .trim()
  .max(NICKNAME_MAX, { error: `Nama panggilan maksimal ${NICKNAME_MAX} karakter.` })
  .transform((v) => (v === '' ? null : v));

/** Nama dari `user_metadata` akun. Nilai yang bukan teks (misalnya diubah dari dashboard) dianggap belum diisi. */
export function nicknameFrom(metadata: unknown): string | null {
  if (typeof metadata !== 'object' || metadata === null) return null;
  const value = (metadata as Record<string, unknown>).nickname;
  if (typeof value !== 'string') return null;
  return value.trim() || null;
}
