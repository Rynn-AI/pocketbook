import 'server-only';
import { io } from 'next/cache';
import { jakartaHour, todayJakarta } from './dates';

/**
 * "Hari ini" (WIB) untuk server component. `await io()` memberi tahu Next.js
 * (cacheComponents) bahwa nilai ini dihitung per request, bukan saat prerender.
 */
export async function todayJakartaNow(): Promise<string> {
  await io();
  return todayJakarta();
}

/** Waktu sekarang untuk server component, dihitung per request seperti todayJakartaNow. */
export async function nowForRequest(): Promise<Date> {
  await io();
  return new Date();
}

/** Jam sekarang (WIB, 0–23) untuk server component; dihitung per request seperti todayJakartaNow. */
export async function jakartaHourNow(): Promise<number> {
  await io();
  return jakartaHour(new Date());
}
