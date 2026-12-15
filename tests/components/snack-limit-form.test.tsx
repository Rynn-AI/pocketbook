import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackLimitForm } from '@/app/(app)/pengaturan/snack-limit-form';
import type { SnackLimit } from '@/lib/money/snack-limit';
import type { CategoryRow } from '@/lib/money/types';

const updateSnackLimit = vi.fn();
vi.mock('@/lib/profile/actions', () => ({ updateSnackLimit: (...a: unknown[]) => updateSnackLimit(...a) }));

const cat = (id: string, name: string, system_key: string | null = null): CategoryRow => ({
  id, kind: 'expense', name, sort_order: 0, system_key,
});
const categories = [
  cat('makan', 'Makan & Minum'),
  cat('transport', 'Transport'),
  cat('kos', 'Kos'),
  cat('kuliah', 'Kuliah'),
  cat('admin', 'Biaya admin', 'admin_fee'),
];

beforeEach(() => updateSnackLimit.mockReset().mockResolvedValue({ ok: true }));

function setup(limit: SnackLimit | null = null, cats = categories) {
  const user = userEvent.setup();
  const view = render(<SnackLimitForm limit={limit} categories={cats} />);
  return { user, ...view };
}
const amount = () => screen.getByLabelText('Batas per bulan');
const box = (name: string) => screen.getByRole('checkbox', { name });
const save = () => screen.getByRole('button', { name: 'Simpan batas jajan' });

it('belum diatur: nominal kosong; Kos, Kuliah, dan Biaya admin tidak dicentang', () => {
  setup();
  expect(amount()).toHaveValue('');
  expect(box('Makan & Minum')).toBeChecked();
  expect(box('Transport')).toBeChecked();
  expect(box('Kos')).not.toBeChecked();
  expect(box('Kuliah')).not.toBeChecked();
  expect(box('Biaya admin')).not.toBeChecked();
});

it('menyimpan nominal dan kategori yang tidak dihitung', async () => {
  const { user } = setup();
  await user.type(amount(), '800.000');
  await user.click(box('Transport'));
  await user.click(box('Kuliah'));
  await user.click(save());
  expect(updateSnackLimit).toHaveBeenCalledWith({ amount: 800_000, excluded: ['transport', 'kos', 'admin'] });
  expect(await screen.findByRole('status')).toHaveTextContent('Tersimpan.');
});

it('nominal dikosongkan → dimatikan, pilihan kategori tetap diingat', async () => {
  const { user } = setup({ amount: 800_000, excluded: ['transport'] });
  expect(amount()).toHaveValue('800.000');
  expect(box('Transport')).not.toBeChecked();
  expect(box('Kos')).toBeChecked();
  await user.clear(amount());
  await user.click(save());
  expect(updateSnackLimit).toHaveBeenCalledWith({ amount: null, excluded: ['transport'] });
});

it.each(['abc', '0', '-5000'])('nominal "%s" ditolak dengan pesan', async (text) => {
  const { user } = setup();
  await user.type(amount(), text);
  await user.click(save());
  expect(screen.getByRole('alert')).toHaveTextContent('Nominal tidak valid');
  expect(updateSnackLimit).not.toHaveBeenCalled();
});

it('semua centang dilepas padahal nominal terisi → diminta memilih kategori', async () => {
  const { user } = setup({ amount: 800_000, excluded: ['transport', 'kos', 'kuliah', 'admin'] });
  await user.click(box('Makan & Minum'));
  await user.click(save());
  expect(screen.getByRole('alert')).toHaveTextContent('Pilih minimal satu kategori.');
  expect(updateSnackLimit).not.toHaveBeenCalled();
});

it('kategori yang sudah dihapus tidak ikut disimpan; kategori baru tampil tercentang', async () => {
  const { user } = setup({ amount: 800_000, excluded: ['terhapus', 'kos'] }, [...categories, cat('baru', 'Skincare')]);
  expect(box('Skincare')).toBeChecked();
  await user.click(save());
  expect(updateSnackLimit).toHaveBeenCalledWith({ amount: 800_000, excluded: ['kos'] });
});

it('pesan galat dari server tampil', async () => {
  updateSnackLimit.mockResolvedValue({ ok: false, error: 'Gagal menyimpan, coba lagi.' });
  const { user } = setup({ amount: 800_000, excluded: [] });
  await user.click(save());
  expect(await screen.findByRole('alert')).toHaveTextContent('Gagal menyimpan, coba lagi.');
  expect(screen.queryByRole('status')).toBeNull();
});
