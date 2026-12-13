import { createBrowserClient as createSupabaseBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';
import { supabaseEnv } from './env';

/** Klien Supabase untuk client component. */
export function createBrowserClient() {
  const { url, anonKey } = supabaseEnv();
  return createSupabaseBrowserClient<Database>(url, anonKey);
}
