import { NAV_ITEMS, isActive } from '@/components/nav/nav-items';

it('urutan menu sesuai spec', () => {
  expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Beranda', 'Kuliah', 'Catat', 'Uang', 'Pengaturan']);
  expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/kuliah', '/catat', '/uang', '/pengaturan']);
  expect(NAV_ITEMS.find((i) => i.primary)?.href).toBe('/catat');
});

it('Beranda hanya aktif di /', () => {
  expect(isActive('/', '/')).toBe(true);
  expect(isActive('/kuliah', '/')).toBe(false);
  expect(isActive('/kuliah/sesi/x', '/kuliah')).toBe(true);
});
