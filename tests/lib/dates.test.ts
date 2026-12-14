import { jakartaHour, todayJakarta, monthKey, monthBounds, addDays, isoWeekday, startOfWeek, monthGrid, isDateKey } from '@/lib/dates';

it('00.30 WIB sudah hari berikutnya', () =>
  expect(todayJakarta(new Date('2026-12-13T17:30:00Z'))).toBe('2026-12-14'));
it('23.59 WIB masih hari yang sama', () =>
  expect(todayJakarta(new Date('2026-12-13T16:59:00Z'))).toBe('2026-12-13'));
it('monthKey', () => expect(monthKey('2026-12-31')).toBe('2026-12'));
it('monthBounds Desember', () =>
  expect(monthBounds('2026-12')).toEqual({ start: '2026-12-01', endExclusive: '2027-01-01' }));

describe('aritmetika tanggal', () => {
  it('addDays melewati pergantian tahun', () => expect(addDays('2026-12-31', 1)).toBe('2027-01-01'));
  it('addDays mundur ke akhir Februari', () => expect(addDays('2026-03-01', -1)).toBe('2026-02-28'));
  it('isoWeekday Senin = 1', () => expect(isoWeekday('2026-09-07')).toBe(1));
  it('isoWeekday Minggu = 7', () => expect(isoWeekday('2026-12-13')).toBe(7));
  it('startOfWeek dari Minggu → Senin sebelumnya', () => expect(startOfWeek('2026-12-13')).toBe('2026-12-07'));
  it('startOfWeek dari Senin → hari itu sendiri', () => expect(startOfWeek('2026-12-07')).toBe('2026-12-07'));
  it('monthGrid Desember 2026: 5 minggu Senin–Minggu', () => {
    const g = monthGrid('2026-12');
    expect(g).toHaveLength(5);
    expect(g[0][0]).toBe('2026-11-30');
    expect(g[4][6]).toBe('2027-01-03');
    expect(g.every((w) => w.length === 7)).toBe(true);
  });
});

describe('isDateKey', () => {
  it('tanggal valid', () => expect(isDateKey('2026-12-13')).toBe(true));
  it('29 Februari tahun kabisat', () => expect(isDateKey('2028-02-29')).toBe(true));
  it('tanggal yang tidak ada', () => expect(isDateKey('2026-02-30')).toBe(false));
  it('format lain', () => expect(isDateKey('13-12-2026')).toBe(false));
  it('bulan 13 tidak melempar error', () => expect(isDateKey('2026-13-01')).toBe(false));
  it('bukan string', () => expect(isDateKey(undefined)).toBe(false));
});

describe('jakartaHour', () => {
  it('07.30 WIB', () => expect(jakartaHour(new Date('2026-12-14T00:30:00Z'))).toBe(7));
  it('00.30 WIB = 17.30 UTC hari sebelumnya', () => expect(jakartaHour(new Date('2026-12-13T17:30:00Z'))).toBe(0));
  it('23.59 WIB', () => expect(jakartaHour(new Date('2026-12-14T16:59:00Z'))).toBe(23));
});
