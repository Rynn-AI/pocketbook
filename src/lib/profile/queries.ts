import 'server-only';
import { snackLimitFrom, type SnackLimit } from '@/lib/money/snack-limit';
import { createClient } from '@/lib/supabase/server';
import { nicknameFrom } from './nickname';

/** Email, nama panggilan, dan batas jajan akun yang sedang masuk. */
export async function getAccount(): Promise<{
  email: string | null;
  nickname: string | null;
  snackLimit: SnackLimit | null;
}> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const metadata = data.user?.user_metadata;
  return { email: data.user?.email ?? null, nickname: nicknameFrom(metadata), snackLimit: snackLimitFrom(metadata) };
}
