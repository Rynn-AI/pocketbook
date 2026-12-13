import { NAV_ITEMS } from '@/components/nav/nav-items';

it('urutan menu sesuai spec', () => {
  expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Kuliah', 'Uang', 'Catat', 'Pengaturan']);
  expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/kuliah', '/uang', '/catat', '/pengaturan']);
  expect(NAV_ITEMS.find((i) => i.primary)?.href).toBe('/catat');
});
