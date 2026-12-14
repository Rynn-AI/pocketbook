import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { nicknameFrom } from './nickname';

/** Email dan nama panggilan akun yang sedang masuk. */
export async function getAccount(): Promise<{ email: string | null; nickname: string | null }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return { email: data.user?.email ?? null, nickname: nicknameFrom(data.user?.user_metadata) };
}
