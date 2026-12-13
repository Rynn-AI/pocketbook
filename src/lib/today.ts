import 'server-only';
import { io } from 'next/cache';
import { todayJakarta } from './dates';

/**
 * "Hari ini" (WIB) untuk server component. `await io()` memberi tahu Next.js
 * (cacheComponents) bahwa nilai ini dihitung per request, bukan saat prerender.
 */
export async function todayJakartaNow(): Promise<string> {
  await io();
  return todayJakarta();
}
