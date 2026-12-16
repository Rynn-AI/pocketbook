import { render, screen } from '@testing-library/react';
import { TaskChip } from '@/components/kuliah/task-chip';
import type { TaskWithCourse } from '@/lib/kuliah/queries';

const TODAY = '2026-12-16';
const task = (o: Partial<TaskWithCourse> = {}): TaskWithCourse => ({
  id: 't1', course_id: 'c1', kind: 'tugas', title: 'Laporan', due_on: '2026-12-17', due_time: '23:59:00',
  location: null, notes: null, done_at: null, course: { id: 'c1', name: 'Algoritma', color: '#5b7a34' }, ...o,
});

it('tugas: jenis, jam, judul, mata kuliah, dan tautan', () => {
  render(<TaskChip task={task()} today={TODAY} />);
  const link = screen.getByRole('link', { name: /Laporan/ });
  expect(link).toHaveAttribute('href', '/kuliah/tugas/t1');
  expect(link).toHaveTextContent('Tugas · 23.59');
  expect(link).toHaveTextContent('Algoritma');
});

it('ujian: ruang tampil; tanpa jam tidak ada titik menggantung', () => {
  render(<TaskChip task={task({ kind: 'ujian', title: 'UTS', due_time: null, location: 'R.401' })} today={TODAY} />);
  expect(screen.getByText('Ujian')).toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveTextContent('R.401');
});

it('yang sudah selesai ditulis "selesai", bukan hanya dicoret', () => {
  render(<TaskChip task={task({ done_at: '2026-12-15T01:00:00Z' })} today={TODAY} />);
  expect(screen.getByRole('link')).toHaveTextContent('Tugas · selesai');
});
