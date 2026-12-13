export interface NavItem {
  href: string;
  label: string;
  /** Tombol utama (catat cepat): tombol bulat "+" di bilah bawah HP. */
  primary?: boolean;
}

/** Urutan menu sesuai spec §5.6: Kuliah · Uang · + · Pengaturan. */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '/kuliah', label: 'Kuliah' },
  { href: '/uang', label: 'Uang' },
  { href: '/catat', label: 'Catat', primary: true },
  { href: '/pengaturan', label: 'Pengaturan' },
] as const;

/** Menu aktif kalau pathname sama atau berada di bawahnya. */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
