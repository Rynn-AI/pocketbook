import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import type { Database } from './database.types';
import { supabaseEnv } from './env';

/** Klien Supabase untuk server component, server action, dan route handler. */
export async function createClient(): Promise<SupabaseClient<Database>> {
  const cookieStore = await cookies();
  // supabase-js membaca jam (Date.now) untuk mengecek masa berlaku sesi. Dengan cacheComponents,
  // io() menandai bahwa semua yang berikut dihitung per request, bukan saat prerender.
  await io();
  const { url, anonKey } = supabaseEnv();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari server component: cookie tidak bisa ditulis di sini.
          // Aman diabaikan karena proxy (src/proxy.ts) yang menyegarkan sesi.
        }
      },
    },
  });
}
