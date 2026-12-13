import { render, screen } from '@testing-library/react';
import { SessionCard } from '@/components/kuliah/session-card';
import type { ClassSessionRow } from '@/lib/kuliah/types';

const session: ClassSessionRow = {
  id: '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01', course_id: 'c1', schedule_id: null, number: 3,
  occurs_on: '2026-09-21', planned_on: '2026-09-21', start_time: '09:00:00', end_time: '10:40:00', location: 'R. 701',
  status: 'scheduled', source: 'auto', edited: false, topic: 'Rekursi', notes: null,
};
const course = { name: 'Algoritma', color: '#5b7a34' };

it('menampilkan mata kuliah, nomor sesi, jam, lokasi, topik, dan menaut ke halaman sesi', () => {
  render(<SessionCard session={session} course={course} />);
  const link = screen.getByRole('link');
  expect(link).toHaveAttribute('href', `/kuliah/sesi/${session.id}`);
  expect(link).toHaveTextContent('Algoritma');
  expect(link).toHaveTextContent('Sesi 3');
  expect(link).toHaveTextContent('09.00–10.40');
  expect(link).toHaveTextContent('R. 701');
  expect(link).toHaveTextContent('Rekursi');
  expect(screen.queryByText('Batal')).toBeNull();
});

it('sesi batal diberi label Batal dan dicoret', () => {
  render(<SessionCard session={{ ...session, status: 'cancelled' }} course={course} />);
  expect(screen.getByText('Batal')).toBeInTheDocument();
  expect(screen.getByText('Algoritma')).toHaveClass('line-through');
});

it('showDate menampilkan tanggal', () => {
  render(<SessionCard session={session} course={course} showDate />);
  expect(screen.getByRole('link')).toHaveTextContent('Senin, 21 Sep');
});

it('compact: jam, nama, dan nomor sesi tanpa topik', () => {
  render(<SessionCard session={session} course={course} compact />);
  const link = screen.getByRole('link');
  expect(link).toHaveTextContent('09.00–10.40');
  expect(link).toHaveTextContent('Algoritma');
  expect(link).toHaveTextContent('Sesi 3');
  expect(link).not.toHaveTextContent('Rekursi');
});
