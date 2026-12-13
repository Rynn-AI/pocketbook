import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isPublicPath } from '@/lib/auth/public-paths';
import type { Database } from './database.types';
import { supabaseEnv } from './env';

/**
 * Menyegarkan sesi Supabase di setiap request, lalu:
 * - belum login + halaman tidak publik → /login
 * - sudah login + /login → /uang
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });
  const { url, anonKey } = supabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Jangan taruh kode apa pun di antara createServerClient dan getClaims().
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (!isLoggedIn && !isPublicPath(pathname)) {
    return redirectKeepingCookies(request, response, '/login');
  }
  if (isLoggedIn && pathname === '/login') {
    return redirectKeepingCookies(request, response, '/uang');
  }
  return response;
}

function redirectKeepingCookies(request: NextRequest, from: NextResponse, to: string): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = '';
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}
