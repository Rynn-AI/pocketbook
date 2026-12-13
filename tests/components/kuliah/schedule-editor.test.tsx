import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ScheduleEditor } from '@/components/kuliah/schedule-editor';
import type { ScheduleRow } from '@/lib/kuliah/types';

type SaveResult = { ok: true; created: number; removed: number } | { ok: false; error: string };

const row = (id: string, weekday: number): ScheduleRow => ({
  id, course_id: 'c1', weekday, start_time: '09:00:00', end_time: '10:40:00', location: 'R. 701', class_code: null,
});

function setup(initial: ScheduleRow[], result: SaveResult = { ok: true, created: 0, removed: 0 }) {
  const onSave = vi.fn(async (): Promise<SaveResult> => result);
  render(<ScheduleEditor initial={initial} onSave={onSave} />);
  return { user: userEvent.setup(), onSave };
}

it('jam selesai sebelum jam mulai → pesan, onSave tidak dipanggil', async () => {
  const { user, onSave } = setup([row('7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01', 1)]);
  fireEvent.change(screen.getByLabelText('Selesai'), { target: { value: '07:00' } });
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Jam selesai harus setelah jam mulai')).toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
});

it('simpan mengirim baris yang dinormalkan', async () => {
  const { user, onSave } = setup([]);
  await user.click(screen.getByRole('button', { name: 'Tambah jadwal' }));
  await user.type(screen.getByLabelText('Ruangan / online'), '  ');
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(onSave).toHaveBeenCalledWith([{ weekday: 1, startTime: '08:00', endTime: '09:40' }]);
});

it('baris lama dikirim dengan id-nya dan jam HH:MM', async () => {
  const id = '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01';
  const { user, onSave } = setup([row(id, 3)]);
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(onSave).toHaveBeenCalledWith([{ id, weekday: 3, startTime: '09:00', endTime: '10:40', location: 'R. 701' }]);
});

it('setelah berhasil menampilkan jumlah sesi', async () => {
  const { user } = setup([], { ok: true, created: 14, removed: 0 });
  await user.click(screen.getByRole('button', { name: 'Tambah jadwal' }));
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Jadwal disimpan. 14 sesi baru dibuat.')).toBeInTheDocument();
});

it('sesi baru dan terhapus disebut keduanya', async () => {
  const { user } = setup([], { ok: true, created: 2, removed: 3 });
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Jadwal disimpan. 2 sesi baru dibuat. 3 sesi akan datang dihapus.')).toBeInTheDocument();
});

it('tanpa sesi baru atau terhapus → pesan singkat', async () => {
  const { user } = setup([]);
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Jadwal disimpan.')).toBeInTheDocument();
});

it('error dari server ditampilkan', async () => {
  const { user } = setup([], { ok: false, error: 'Gagal menyimpan, coba lagi.' });
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Gagal menyimpan, coba lagi.')).toBeInTheDocument();
});

it('hapus jadwal menghapus barisnya', async () => {
  const { user } = setup([row('7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a01', 1), row('7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a02', 4)]);
  expect(screen.getAllByLabelText('Hari')).toHaveLength(2);
  await user.click(screen.getAllByRole('button', { name: 'Hapus jadwal' })[0]);
  expect(screen.getAllByLabelText('Hari')).toHaveLength(1);
  expect(screen.getByLabelText('Hari')).toHaveValue('4');
});

it('jadwal baru dari server (dengan id) menggantikan baris lokal, pesan sukses tetap tampil', async () => {
  const id = '7b1c3a52-5d0e-4f43-9a51-0d6f1d6c9a09';
  const onSave = vi.fn(async (): Promise<SaveResult> => ({ ok: true, created: 14, removed: 0 }));
  const user = userEvent.setup();
  const { rerender } = render(<ScheduleEditor initial={[]} onSave={onSave} />);
  await user.click(screen.getByRole('button', { name: 'Tambah jadwal' }));
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(await screen.findByText('Jadwal disimpan. 14 sesi baru dibuat.')).toBeInTheDocument();

  rerender(<ScheduleEditor initial={[{ ...row(id, 1), start_time: '08:00:00', end_time: '09:40:00', location: null }]} onSave={onSave} />);
  expect(screen.getByText('Jadwal disimpan. 14 sesi baru dibuat.')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Simpan jadwal' }));
  expect(onSave).toHaveBeenLastCalledWith([{ id, weekday: 1, startTime: '08:00', endTime: '09:40' }]);
});
