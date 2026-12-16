import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TaskForm } from '@/components/kuliah/task-form';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const courses = [{ id: A, name: 'Algoritma' }, { id: B, name: 'Kalkulus' }];
beforeEach(() => push.mockReset());

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText('Mata kuliah'), 'Kalkulus');
  await user.type(screen.getByLabelText('Judul'), 'UTS');
  await user.type(screen.getByLabelText('Tanggal'), '2026-12-18');
}

it('tugas: tanpa kolom ruang; tersimpan lalu kembali ke daftar dan form kosong lagi', async () => {
  const action = vi.fn().mockResolvedValue({ ok: true });
  const user = userEvent.setup();
  render(<TaskForm courses={courses} action={action} />);
  expect(screen.queryByLabelText('Ruangan (opsional)')).toBeNull();
  await fill(user);
  await user.click(screen.getByRole('button', { name: 'Simpan' }));
  expect(action).toHaveBeenCalledWith({
    kind: 'tugas', courseId: B, title: 'UTS', dueOn: '2026-12-18', dueTime: '', location: '', notes: '',
  });
  expect(push).toHaveBeenCalledWith('/kuliah/tugas');
  // Halaman ini disimpan (Activity): dibuka lagi harus kosong supaya tidak tersimpan dua kali.
  expect(screen.getByLabelText('Judul')).toHaveValue('');
  expect(screen.getByLabelText('Tanggal')).toHaveValue('');
});

it('ujian: kolom ruang muncul dan ikut dikirim', async () => {
  const action = vi.fn().mockResolvedValue({ ok: true });
  const user = userEvent.setup();
  render(<TaskForm courses={courses} action={action} />);
  await user.click(screen.getByRole('button', { name: 'Ujian' }));
  await fill(user);
  await user.type(screen.getByLabelText('Ruangan (opsional)'), 'R.401');
  await user.type(screen.getByLabelText('Jam (opsional)'), '09:00');
  await user.click(screen.getByRole('button', { name: 'Simpan' }));
  expect(action).toHaveBeenCalledWith(expect.objectContaining({ kind: 'ujian', location: 'R.401', dueTime: '09:00' }));
});

it('mode ubah: nilai awal terisi dan tetap setelah disimpan', async () => {
  const action = vi.fn().mockResolvedValue({ ok: true });
  const user = userEvent.setup();
  const initial = { kind: 'ujian' as const, courseId: A, title: 'UAS', dueOn: '2027-01-12', dueTime: '13:00', location: 'Aula', notes: 'Bab 1–7' };
  render(<TaskForm courses={courses} initial={initial} action={action} submitLabel="Simpan perubahan" />);
  expect(screen.getByLabelText('Mata kuliah')).toHaveValue(A);
  await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
  expect(action).toHaveBeenCalledWith(initial);
  expect(screen.getByLabelText('Judul')).toHaveValue('UAS');
});

it('gagal → pesan tampil, isian tetap, tidak pindah halaman', async () => {
  const action = vi.fn().mockResolvedValue({ ok: false, error: 'Gagal menyimpan, coba lagi.' });
  const user = userEvent.setup();
  render(<TaskForm courses={courses} action={action} />);
  await fill(user);
  await act(async () => user.click(screen.getByRole('button', { name: 'Simpan' })));
  expect(await screen.findByRole('alert')).toHaveTextContent('Gagal menyimpan, coba lagi.');
  expect(screen.getByLabelText('Judul')).toHaveValue('UTS');
  expect(push).not.toHaveBeenCalled();
});
