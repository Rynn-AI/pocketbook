import { readFileSync } from 'node:fs';
import { viewport as appViewport } from '@/app/(app)/layout';
import { viewport as rootViewport } from '@/app/layout';
import manifest, { HERO_COLOR, THEME_COLOR } from '@/app/manifest';

// next/font hanya jalan lewat kompiler Next; di tes cukup tiruan.
vi.mock('next/font/google', () => ({ Plus_Jakarta_Sans: () => ({ variable: 'font-jakarta' }) }));

it('status bar hijau tua di halaman aplikasi, krem di luar (login)', () => {
  expect(HERO_COLOR).toBe('#107669');
  expect(appViewport.themeColor).toBe(HERO_COLOR);
  expect(rootViewport.themeColor).toBe(THEME_COLOR);
});

it('aplikasi terpasang memakai hijau tua, layar pembuka tetap krem', () => {
  expect(manifest().theme_color).toBe(HERO_COLOR);
  expect(manifest().background_color).toBe(THEME_COLOR);
});

it('warna status bar sama dengan awal gradasi pita header', () => {
  expect(readFileSync('src/app/globals.css', 'utf8')).toContain(`--hero-from: ${HERO_COLOR};`);
});
