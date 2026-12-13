import { todayJakarta, monthKey, monthBounds } from '@/lib/dates';

it('00.30 WIB sudah hari berikutnya', () =>
  expect(todayJakarta(new Date('2026-12-13T17:30:00Z'))).toBe('2026-12-14'));
it('23.59 WIB masih hari yang sama', () =>
  expect(todayJakarta(new Date('2026-12-13T16:59:00Z'))).toBe('2026-12-13'));
it('monthKey', () => expect(monthKey('2026-12-31')).toBe('2026-12'));
it('monthBounds Desember', () =>
  expect(monthBounds('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' }));
