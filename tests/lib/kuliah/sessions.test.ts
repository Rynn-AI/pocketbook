import {
  calendarDots, generateSessionDates, hasContent, nextSessionNumber, planScheduleChange,
  previousSession, todayAndTomorrow, type ScheduleSlot, type SemesterRange,
} from '@/lib/kuliah/sessions';
import type { ClassSessionRow } from '@/lib/kuliah/types';

// 2026-09-07 = Senin.
const range: SemesterRange = { starts_on: '2026-09-07', ends_on: '2026-10-04', breaks: [] };
const mon: ScheduleSlot = { id: 'sc1', weekday: 1, start_time: '09:00', end_time: '10:40', location: 'R. 701' };

function sess(id: string, number: number, occurs_on: string, patch: Partial<ClassSessionRow> = {}): ClassSessionRow {
  return {
    id, course_id: 'c1', schedule_id: 'sc1', number, occurs_on,
    start_time: '09:00:00', end_time: '10:40:00', location: 'R. 701',
    status: 'scheduled', source: 'auto', edited: false, topic: null, notes: null, ...patch,
  };
}

function baseWith(s4Patch: Partial<ClassSessionRow> = {}) {
  return {
    courseId: 'c1', range, photoSessionIds: new Set<string>(), today: '2026-09-15',
    existing: [
      sess('s1', 1, '2026-09-07'), sess('s2', 2, '2026-09-14'),
      sess('s3', 3, '2026-09-21', { topic: 'Rekursi' }), sess('s4', 4, '2026-09-28', s4Patch),
    ],
  };
}
const base = baseWith();
const tue: ScheduleSlot = { ...mon, weekday: 2 };

describe('generateSessionDates', () => {
  it('satu jadwal Senin → 4 sesi', () => {
    expect(generateSessionDates(range, range.starts_on, [mon]).map((s) => s.occurs_on))
      .toEqual(['2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28']);
  });
  it('minggu libur dilewati, batasnya inklusif', () => {
    const r = { ...range, breaks: [{ starts_on: '2026-09-14', ends_on: '2026-09-21' }] };
    expect(generateSessionDates(r, r.starts_on, [mon]).map((s) => s.occurs_on)).toEqual(['2026-09-07', '2026-09-28']);
  });
  it('dua jadwal di hari yang sama diurutkan menurut jam', () => {
    const sore = { ...mon, id: 'sc2', start_time: '13:00', end_time: '14:40' };
    const first = generateSessionDates(range, range.starts_on, [sore, mon]).slice(0, 2);
    expect(first.map((s) => s.start_time)).toEqual(['09:00', '13:00']);
  });
  it('mulai dari `from` kalau lebih lambat dari awal semester, jam dinormalkan', () => {
    const out = generateSessionDates(range, '2026-09-22', [{ ...mon, start_time: '09:00:00', end_time: '10:40:00' }]);
    expect(out).toEqual([{ schedule_id: 'sc1', occurs_on: '2026-09-28', start_time: '09:00', end_time: '10:40', location: 'R. 701' }]);
  });
});

describe('hasContent & nextSessionNumber', () => {
  it('topik/catatan kosong setelah trim → tidak berisi', () =>
    expect(hasContent({ id: 'x', topic: '  ', notes: '' }, new Set())).toBe(false));
  it('catatan terisi → berisi', () => expect(hasContent({ id: 'x', topic: null, notes: 'a' }, new Set())).toBe(true));
  it('punya foto → berisi', () => expect(hasContent({ id: 'x', topic: null, notes: null }, new Set(['x']))).toBe(true));
  it('nomor berikut = terbesar + 1', () => expect(nextSessionNumber([{ number: 2 }, { number: 7 }])).toBe(8));
  it('nomor pertama = 1', () => expect(nextSessionNumber([])).toBe(1));
});

describe('planScheduleChange', () => {
  it('pengisian pertama di tengah semester tetap membuat sesi dari awal, nomor 1..4', () => {
    const p = planScheduleChange({ courseId: 'c1', range, schedules: [mon], existing: [], photoSessionIds: new Set(), today: '2026-09-20' });
    expect(p.create.map((s) => s.number)).toEqual([1, 2, 3, 4]);
    expect(p.create[0]).toMatchObject({ course_id: 'c1', source: 'auto', occurs_on: '2026-09-07' });
    expect(p.deleteIds).toEqual([]);
  });
  it('jadwal disimpan ulang tanpa perubahan → tidak ada yang dihapus, diubah, atau dibuat', () => {
    expect(planScheduleChange({ ...base, schedules: [mon] })).toEqual({ deleteIds: [], update: [], create: [] });
  });
  it('ruangan berubah → sesi akan datang yang kosong diperbarui, nomornya tetap', () => {
    const p = planScheduleChange({ ...base, schedules: [{ ...mon, location: 'R. 702' }] });
    expect(p.update).toEqual([{ id: 's4', start_time: '09:00', end_time: '10:40', location: 'R. 702' }]);
    expect(p.deleteIds).toEqual([]);
    expect(p.create).toEqual([]);
  });
  it('jadwal sc1 dipindah ke Selasa: hanya sesi akan datang yang kosong diganti', () => {
    const p = planScheduleChange({ ...base, schedules: [tue] });
    expect(p.deleteIds).toEqual(['s4']);
    expect(p.create.map((s) => [s.occurs_on, s.number])).toEqual([['2026-09-22', 4], ['2026-09-29', 5]]);
  });
  it('tambah jadwal kedua → sesi lama tidak dinomori ulang, sesi baru melanjutkan nomor terbesar', () => {
    const thu = { ...mon, id: 'sc2', weekday: 4 };
    const p = planScheduleChange({ ...base, schedules: [mon, thu] });
    expect(p.deleteIds).toEqual([]);
    expect(p.create.map((s) => [s.occurs_on, s.number])).toEqual([['2026-09-17', 5], ['2026-09-24', 6], ['2026-10-01', 7]]);
  });
  it.each([
    ['dibatalkan', { status: 'cancelled' }],
    ['digeser', { edited: true }],
    ['manual', { source: 'manual' }],
    ['hari ini', { occurs_on: '2026-09-15' }],
  ] as [string, Partial<ClassSessionRow>][])('sesi %s tidak dihapus', (_label, patch) => {
    expect(planScheduleChange({ ...baseWith(patch), schedules: [tue] }).deleteIds).toEqual([]);
  });
  it('sesi batal tetap memegang nomornya', () => {
    const p = planScheduleChange({ ...baseWith({ status: 'cancelled' }), schedules: [tue] });
    expect(p.create.map((s) => s.number)).toEqual([5, 6]);
  });
  it('sesi dengan foto tidak dihapus', () => {
    const p = planScheduleChange({ ...base, photoSessionIds: new Set(['s4']), schedules: [tue] });
    expect(p.deleteIds).toEqual([]);
  });
});

it('previousSession melewati sesi batal', () => {
  const list = [sess('a', 1, '2026-09-07'), sess('b', 2, '2026-09-14', { status: 'cancelled' }), sess('c', 3, '2026-09-21')];
  expect(previousSession(list, list[2])?.id).toBe('a');
  expect(previousSession(list, list[0])).toBeNull();
});

it('todayAndTomorrow memakai tanggal yang diberikan', () => {
  const list = [
    { occurs_on: '2026-12-31', start_time: '13:00' }, { occurs_on: '2026-12-31', start_time: '08:00' },
    { occurs_on: '2027-01-01', start_time: '09:00' }, { occurs_on: '2027-01-02', start_time: '09:00' },
  ];
  const r = todayAndTomorrow(list, '2026-12-31');
  expect(r.today.map((s) => s.start_time)).toEqual(['08:00', '13:00']);
  expect(r.tomorrow).toHaveLength(1);
});

describe('calendarDots', () => {
  const at = (occurs_on: string, color: string, status: 'scheduled' | 'cancelled' = 'scheduled', start_time = '09:00') =>
    ({ occurs_on, start_time, status, course: { color } });
  it('maksimal 3 titik per hari, sisanya dihitung sebagai +n, urut jam', () => {
    const dots = calendarDots([
      at('2026-12-14', '#a', 'scheduled', '13:00'), at('2026-12-14', '#b', 'scheduled', '08:00'),
      at('2026-12-14', '#c'), at('2026-12-14', '#d', 'scheduled', '15:00'), at('2026-12-14', '#e', 'scheduled', '16:00'),
    ]);
    expect(dots.get('2026-12-14')).toEqual({ colors: ['#b', '#c', '#a'], extra: 2 });
  });
  it('sesi batal tidak dihitung', () => {
    const dots = calendarDots([at('2026-12-15', '#a', 'cancelled')]);
    expect(dots.has('2026-12-15')).toBe(false);
  });
});
