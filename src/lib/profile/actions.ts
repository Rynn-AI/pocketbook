'use server';

import { revalidatePath } from 'next/cache';
import type { ActionResult } from '@/lib/action-result';
import { snackLimitSchema, type SnackLimit } from '@/lib/money/snack-limit';
import { createClient } from '@/lib/supabase/server';
import { nicknameSchema } from './nickname';

const SESSION_EXPIRED = 'Sesi berakhir. Silakan masuk lagi.';

/** Simpan nama panggilan di metadata akun (kosong menghapusnya). */
export async function updateNickname(input: { nickname: string }): Promise<ActionResult> {
  const parsed = nicknameSchema.safeParse(input.nickname);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, error: SESSION_EXPIRED };

  const { error } = await supabase.auth.updateUser({ data: { nickname: parsed.data } });
  if (error) {
    console.error('updateNickname', error);
    return { ok: false, error: 'Gagal menyimpan, coba lagi.' };
  }
  revalidatePath('/');
  revalidatePath('/pengaturan');
  return { ok: true };
}

/** Simpan batas jajan bulanan di metadata akun (`amount` null mematikannya). Kunci metadata lain tidak berubah. */
export async function updateSnackLimit(input: SnackLimit): Promise<ActionResult> {
  const parsed = snackLimitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Batas jajan tidak valid.' };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { ok: false, error: SESSION_EXPIRED };

  const { error } = await supabase.auth.updateUser({ data: { snack_limit: parsed.data } });
  if (error) {
    console.error('updateSnackLimit', error);
    return { ok: false, error: 'Gagal menyimpan, coba lagi.' };
  }
  revalidatePath('/');
  revalidatePath('/pengaturan');
  return { ok: true };
}
