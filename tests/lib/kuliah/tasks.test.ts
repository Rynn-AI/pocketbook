import { dueLabel, groupTasks, homeTasks, taskDates, taskDone } from '@/lib/kuliah/tasks';
import type { TaskRow } from '@/lib/kuliah/types';

const TODAY = '2026-12-16'; // Rabu
let seq = 0;
const task = (o: Partial<TaskRow> = {}): TaskRow => ({
  id: `t${(seq += 1)}`, course_id: 'c1', kind: 'tugas', title: 'Laporan', due_on: TODAY, due_time: null,
  location: null, notes: null, done_at: null, ...o,
});
const titles = (list: TaskRow[]) => list.map((t) => t.title);

describe('taskDone', () => {
  it('tugas selesai hanya bila dicentang; ujian selesai setelah harinya lewat', () => {
    expect(taskDone(task({ due_on: '2026-12-01' }), TODAY)).toBe(false);
    expect(taskDone(task({ done_at: '2026-12-15T01:00:00Z' }), TODAY)).toBe(true);
    expect(taskDone(task({ kind: 'ujian', due_on: '2026-12-15' }), TODAY)).toBe(true);
    expect(taskDone(task({ kind: 'ujian', due_on: TODAY }), TODAY)).toBe(false);
  });
});

describe('groupTasks', () => {
  it('terlambat, 7 hari ke depan (hari ke-7 termasuk), nanti, selesai', () => {
    const g = groupTasks(
      [
        task({ title: 'nanti', due_on: '2026-12-24' }),
        task({ title: 'hari ke-7', due_on: '2026-12-23' }),
        task({ title: 'hari ini', due_on: TODAY }),
        task({ title: 'telat', due_on: '2026-12-15' }),
        task({ title: 'UTS lewat', kind: 'ujian', due_on: '2026-12-15' }),
        task({ title: 'sudah', due_on: '2026-12-30', done_at: '2026-12-15T01:00:00Z' }),
      ],
      TODAY,
    );
    expect(titles(g.overdue)).toEqual(['telat']);
    expect(titles(g.soon)).toEqual(['hari ini', 'hari ke-7']);
    expect(titles(g.later)).toEqual(['nanti']);
    expect(titles(g.done)).toEqual(['sudah', 'UTS lewat']); // terbaru dulu
  });

  it('di hari yang sama urut jam; tanpa jam paling akhir', () => {
    const g = groupTasks(
      [task({ title: 'bebas' }), task({ title: 'malam', due_time: '23:59:00' }), task({ title: 'pagi', due_time: '09:00:00' })],
      TODAY,
    );
    expect(titles(g.soon)).toEqual(['pagi', 'malam', 'bebas']);
  });
});

describe('homeTasks', () => {
  const late = (n: number) => task({ title: `telat ${n}`, due_on: `2026-12-0${n}` });

  it('tiga terlambat tidak menutupi ujian besok', () => {
    const uts = task({ title: 'UTS', kind: 'ujian', due_on: '2026-12-17' });
    expect(titles(homeTasks([late(1), late(2), late(3), uts], TODAY))).toEqual(['telat 2', 'telat 3', 'UTS']);
  });

  it('yang akan datang dapat minimal dua tempat; maksimal tiga', () => {
    const soon = ['2026-12-17', '2026-12-18', '2026-12-19'].map((d, i) => task({ title: `dekat ${i + 1}`, due_on: d }));
    expect(titles(homeTasks([late(1), late(2), ...soon], TODAY))).toEqual(['telat 2', 'dekat 1', 'dekat 2']);
    expect(titles(homeTasks(soon, TODAY))).toEqual(['dekat 1', 'dekat 2', 'dekat 3']);
  });

  it('yang lebih dari 7 hari lagi dan yang selesai tidak ikut', () => {
    expect(homeTasks([task({ due_on: '2026-12-24' }), task({ done_at: '2026-12-15T01:00:00Z' })], TODAY)).toEqual([]);
  });
});

describe('dueLabel', () => {
  it.each([
    ['2026-12-13', null, '3 hari lalu'],
    ['2026-12-15', '10:00:00', 'Kemarin'],
    [TODAY, null, 'Hari ini'],
    ['2026-12-17', '23:59:00', 'Besok · 23.59'],
    ['2026-12-18', '09:00:00', 'Jumat · 09.00'],
    ['2026-12-22', null, 'Selasa'],
    ['2026-12-23', null, 'Rabu, 23 Des'],
    ['2027-01-12', null, 'Selasa, 12 Jan'],
  ])('%s %s → %s', (due_on, due_time, label) => {
    expect(dueLabel(task({ due_on, due_time }), TODAY)).toBe(label);
  });

  it('yang sudah selesai memakai tanggal biasa, bukan "hari lalu"', () => {
    expect(dueLabel(task({ kind: 'ujian', due_on: '2026-12-14', due_time: '09:00:00' }), TODAY)).toBe('Senin, 14 Des');
    expect(dueLabel(task({ due_on: '2026-12-17', done_at: '2026-12-15T01:00:00Z' }), TODAY)).toBe('Kamis, 17 Des');
  });
});

describe('taskDates', () => {
  it('jumlah per tanggal tanpa tugas yang sudah dicentang; ujian lewat tetap ditandai', () => {
    const dates = taskDates([
      task(),
      task({ kind: 'ujian' }),
      task({ done_at: '2026-12-15T01:00:00Z' }),
      task({ kind: 'ujian', due_on: '2026-12-01' }),
    ]);
    expect([...dates]).toEqual([[TODAY, 2], ['2026-12-01', 1]]);
  });
});
