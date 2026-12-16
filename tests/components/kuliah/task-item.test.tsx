import { act, fireEvent, render, screen } from '@testing-library/react';
import { TaskItem } from '@/components/kuliah/task-item';
import type { TaskWithCourse } from '@/lib/kuliah/queries';

const setTaskDone = vi.fn();
vi.mock('@/lib/kuliah/actions', () => ({ setTaskDone: (...a: unknown[]) => setTaskDone(...a) }));

const TODAY = '2026-12-16';
const task = (o: Partial<TaskWithCourse> = {}): TaskWithCourse => ({
  id: 't1', course_id: 'c1', kind: 'tugas', title: 'Laporan praktikum', due_on: '2026-12-17', due_time: '23:59:00',
  location: null, notes: null, done_at: null, course: { id: 'c1', name: 'Algoritma', color: '#5b7a34' }, ...o,
});

beforeEach(() => setTaskDone.mockReset());

it('tugas: judul ke halaman ubah, tenggat, mata kuliah, dan kotak centang', () => {
  render(<TaskItem task={task()} today={TODAY} />);
  const link = screen.getByRole('link', { name: /Laporan praktikum/ });
  expect(link).toHaveAttribute('href', '/kuliah/tugas/t1');
  expect(link).toHaveTextContent('Besok · 23.59');
  expect(link).toHaveTextContent('Algoritma');
  expect(screen.getByRole('checkbox', { name: 'Selesai: Laporan praktikum' })).not.toBeChecked();
});

it('ujian: ruang tampil, tanpa kotak centang', () => {
  render(<TaskItem task={task({ kind: 'ujian', title: 'UTS', location: 'R.401' })} today={TODAY} />);
  expect(screen.getByRole('link', { name: /UTS/ })).toHaveTextContent('Ujian');
  expect(screen.getByRole('link', { name: /UTS/ })).toHaveTextContent('R.401');
  expect(screen.queryByRole('checkbox')).toBeNull();
});

it('dicentang: langsung berubah sebelum server menjawab, ketukan kedua diabaikan', async () => {
  let resolve!: (r: { ok: true }) => void;
  setTaskDone.mockReturnValue(new Promise((r) => (resolve = r)));
  const { rerender } = render(<TaskItem task={task()} today={TODAY} />);
  const box = screen.getByRole('checkbox');
  await act(async () => fireEvent.click(box));
  expect(box).toBeChecked();
  await act(async () => fireEvent.click(box));
  expect(setTaskDone).toHaveBeenCalledTimes(1);
  expect(setTaskDone).toHaveBeenCalledWith('t1', true);
  rerender(<TaskItem task={task({ done_at: '2026-12-16T01:00:00Z' })} today={TODAY} />);
  await act(async () => resolve({ ok: true }));
  expect(box).toBeChecked();
});

it('gagal menyimpan centang → kembali seperti semula dengan pesan', async () => {
  setTaskDone.mockResolvedValue({ ok: false, error: 'Gagal menyimpan, coba lagi.' });
  render(<TaskItem task={task()} today={TODAY} />);
  await act(async () => fireEvent.click(screen.getByRole('checkbox')));
  expect(screen.getByRole('checkbox')).not.toBeChecked();
  expect(screen.getByRole('alert')).toHaveTextContent('Gagal menyimpan, coba lagi.');
});

it('terlambat ditulis jelas bila diminta (di Beranda tidak ada judul kelompok)', () => {
  render(<TaskItem task={task({ due_on: '2026-12-14' })} today={TODAY} showLate />);
  expect(screen.getByRole('link')).toHaveTextContent('Terlambat · 2 hari lalu');
});
