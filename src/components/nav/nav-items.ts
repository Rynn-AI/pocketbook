export interface NavItem {
  href: string;
  label: string;
  /** Tombol utama (catat cepat): tombol bulat "+" di bilah bawah HP. */
  primary?: boolean;
}

/** Urutan menu sesuai spec §5.6: Beranda · Kuliah · + · Uang. Pengaturan ada di header (HP) dan di bawah sidebar. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Beranda' },
  { href: '/kuliah', label: 'Kuliah' },
  { href: '/catat', label: 'Catat', primary: true },
  { href: '/uang', label: 'Uang' },
] as const;

/** Menu aktif kalau pathname sama atau berada di bawahnya. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Arah animasi saat pindah menu (lihat (app)/template.tsx): geser maju bila menu tujuan ada di
 * kanan menu aktif, mundur bila di kiri. Tanpa arah bila belum ada menu aktif (mis. Pengaturan)
 * atau tujuannya menu yang sama.
 */
export function tabTransition(pathname: string | null, href: string): string[] | undefined {
  if (pathname === null) return undefined;
  const from = NAV_ITEMS.findIndex((item) => isActive(pathname, item.href));
  const to = NAV_ITEMS.findIndex((item) => item.href === href);
  if (from < 0 || to < 0 || from === to) return undefined;
  return [to > from ? 'nav-forward' : 'nav-back'];
}
