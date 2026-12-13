const EXACT_PUBLIC = new Set(['/login', '/manifest.webmanifest', '/sw.js']);
const PREFIX_PUBLIC = ['/icons/', '/patterns/'];

/** Halaman/berkas yang boleh dibuka tanpa login. */
export function isPublicPath(pathname: string): boolean {
  return EXACT_PUBLIC.has(pathname) || PREFIX_PUBLIC.some((p) => pathname.startsWith(p));
}
