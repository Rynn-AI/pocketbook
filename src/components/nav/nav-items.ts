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
