import { render, screen } from '@testing-library/react';
import { TaskSummary } from '@/components/home/task-summary';
import type { TaskWithCourse } from '@/lib/kuliah/queries';

vi.mock('@/lib/kuliah/actions', () => ({ setTaskDone: vi.fn() }));

const TODAY = '2026-12-16';
const task = (o: Partial<TaskWithCourse>): TaskWithCourse => ({
  id: 't1', course_id: 'c1', kind: 'tugas', title: 'Laporan', due_on: '2026-12-17', due_time: null,
  location: null, notes: null, done_at: null, course: { id: 'c1', name: 'Algoritma', color: '#5b7a34' }, ...o,
});

it('menampilkan yang terdekat, menandai yang terlambat, dengan tautan ke daftar lengkap', () => {
  render(
    <TaskSummary
      today={TODAY}
      tasks={[
        task({ id: 'a', title: 'Esai', due_on: '2026-12-14' }),
        task({ id: 'b', title: 'UTS', kind: 'ujian' }),
        task({ id: 'c', title: 'Proyek akhir', due_on: '2027-01-12' }),
      ]}
    />,
  );
  expect(screen.getByRole('heading', { name: 'Tugas & ujian' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Esai/ })).toHaveTextContent('Terlambat · 2 hari lalu');
  expect(screen.getByRole('link', { name: /UTS/ })).toHaveTextContent('Besok');
  expect(screen.queryByText('Proyek akhir')).toBeNull();
  expect(screen.getByRole('link', { name: 'Lihat semua' })).toHaveAttribute('href', '/kuliah/tugas');
});

it('tidak tampil sama sekali bila tidak ada yang dekat', () => {
  const { container } = render(<TaskSummary today={TODAY} tasks={[task({ due_on: '2027-01-12' })]} />);
  expect(container).toBeEmptyDOMElement();
});
