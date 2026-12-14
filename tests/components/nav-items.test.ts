import { NAV_ITEMS, isActive, tabTransition } from '@/components/nav/nav-items';

it('urutan menu sesuai spec', () => {
  expect(NAV_ITEMS.map((i) => i.label)).toEqual(['Beranda', 'Kuliah', 'Catat', 'Uang']);
  expect(NAV_ITEMS.map((i) => i.href)).toEqual(['/', '/kuliah', '/catat', '/uang']);
  expect(NAV_ITEMS.find((i) => i.primary)?.href).toBe('/catat');
});

it('Beranda hanya aktif di /', () => {
  expect(isActive('/', '/')).toBe(true);
  expect(isActive('/kuliah', '/')).toBe(false);
  expect(isActive('/kuliah/sesi/x', '/kuliah')).toBe(true);
});

it('arah geser mengikuti urutan menu', () => {
  expect(tabTransition('/', '/uang')).toEqual(['nav-forward']);
  expect(tabTransition('/uang', '/kuliah')).toEqual(['nav-back']);
  expect(tabTransition('/kuliah/matkul/x', '/')).toEqual(['nav-back']);
  expect(tabTransition('/catat', '/uang')).toEqual(['nav-forward']);
});

it('tanpa arah geser di luar menu, di menu yang sama, atau sebelum pathname diketahui', () => {
  expect(tabTransition('/pengaturan', '/kuliah')).toBeUndefined();
  expect(tabTransition('/kuliah', '/kuliah')).toBeUndefined();
  expect(tabTransition(null, '/uang')).toBeUndefined();
});
