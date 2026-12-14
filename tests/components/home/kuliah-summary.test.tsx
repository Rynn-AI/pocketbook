import { render, screen } from '@testing-library/react';
import { KuliahSummary } from '@/components/home/kuliah-summary';
import type { SessionWithCourse } from '@/lib/kuliah/queries';

const session: SessionWithCourse = {
  id: '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01', course_id: 'c1', schedule_id: null, number: 3,
  occurs_on: '2026-12-14', planned_on: '2026-12-14', start_time: '09:00:00', end_time: '10:40:00', location: 'R. 701',
  status: 'scheduled', source: 'auto', edited: false, topic: null, notes: null,
  course: { id: 'c1', name: 'Algoritma', color: '#5b7a34' },
};

it('hari ini', () => {
  render(<KuliahSummary hasSemester day={{ which: 'today', sessions: [session] }} />);
  expect(screen.getByRole('heading', { name: 'Kuliah hari ini' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Algoritma/ })).toHaveAttribute('href', `/kuliah/sesi/${session.id}`);
});

it('besok', () => {
  render(<KuliahSummary hasSemester day={{ which: 'tomorrow', sessions: [session] }} />);
  expect(screen.getByRole('heading', { name: 'Kuliah besok' })).toBeInTheDocument();
});

it('kosong', () => {
  render(<KuliahSummary hasSemester day={null} />);
  expect(screen.getByText('Tidak ada kuliah hari ini dan besok.')).toBeInTheDocument();
});

it('belum ada semester', () => {
  render(<KuliahSummary hasSemester={false} day={null} />);
  expect(screen.getByRole('link', { name: /Buat semester dulu/ })).toHaveAttribute('href', '/kuliah/semester');
});

it('Lihat semua ke /kuliah', () => {
  render(<KuliahSummary hasSemester day={null} />);
  expect(screen.getByRole('link', { name: /Lihat semua/ })).toHaveAttribute('href', '/kuliah');
});
