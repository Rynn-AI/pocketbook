export interface NavItem {
  href: string;
  label: string;
  /** Tombol utama (catat cepat): tombol bulat "+" di bilah bawah HP. */
  primary?: boolean;
}

/** Urutan menu sesuai spec §5.6: Beranda · Kuliah · + · Uang · Pengaturan (tombol + di tengah). */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Beranda' },
  { href: '/kuliah', label: 'Kuliah' },
  { href: '/catat', label: 'Catat', primary: true },
  { href: '/uang', label: 'Uang' },
  { href: '/pengaturan', label: 'Pengaturan' },
] as const;

/** Menu aktif kalau pathname sama atau berada di bawahnya. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
