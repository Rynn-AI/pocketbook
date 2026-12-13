import { isPublicPath } from '@/lib/auth/public-paths';

it.each(['/login', '/manifest.webmanifest', '/sw.js', '/icons/icon-192.png', '/patterns/guilloche.svg'])('%s publik', (p) =>
  expect(isPublicPath(p)).toBe(true));

it.each(['/', '/uang', '/catat', '/pengaturan', '/login-palsu'])('%s wajib login', (p) =>
  expect(isPublicPath(p)).toBe(false));
