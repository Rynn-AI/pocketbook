import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddSessionForm } from '@/app/(app)/kuliah/matkul/[id]/add-session-form';
import { AddCourseForm } from '@/app/(app)/kuliah/matkul/course-form';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));
const createCourse = vi.fn(async () => ({ ok: true as const, id: 'c9' }));
const createManualSession = vi.fn(async () => ({ ok: true as const, id: 's9' }));
vi.mock('@/lib/kuliah/actions', () => ({
  createCourse: (...a: unknown[]) => createCourse(...(a as [])),
  updateCourse: vi.fn(),
  createManualSession: (...a: unknown[]) => createManualSession(...(a as [])),
}));

beforeEach(() => push.mockClear());

it('setelah mata kuliah dibuat, form dikosongkan (kembali ke halaman ini tidak membuat duplikat)', async () => {
  const user = userEvent.setup();
  render(<AddCourseForm usedColors={[]} />);
  await user.type(screen.getByLabelText('Nama'), 'Algoritma');
  await user.click(screen.getByRole('button', { name: 'Tambah mata kuliah' }));
  expect(push).toHaveBeenCalledWith('/kuliah/matkul/c9?tab=jadwal');
  expect(screen.getByLabelText('Nama')).toHaveValue('');
});

it('setelah sesi manual dibuat, nomor default naik satu', async () => {
  const user = userEvent.setup();
  render(
    <AddSessionForm
      courseId="c1"
      defaults={{ number: 5, occursOn: '2026-12-14', startTime: '09:00', endTime: '10:40', location: '' }}
    />,
  );
  await user.click(screen.getByRole('button', { name: 'Tambah sesi' }));
  expect(push).toHaveBeenCalledWith('/kuliah/sesi/s9');
  expect(screen.getByLabelText('Nomor')).toHaveValue(6);
});
