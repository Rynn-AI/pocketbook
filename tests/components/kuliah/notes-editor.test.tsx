import { act, fireEvent, render, screen } from '@testing-library/react';
import { NotesEditor } from '@/components/kuliah/notes-editor';

type Save = (notes: string) => Promise<{ ok: boolean }>;

function setup(initial = '', save: Save = async () => ({ ok: true })) {
  const onSave = vi.fn(save);
  render(<NotesEditor initial={initial} onSave={onSave} />);
  return { onSave, box: screen.getByLabelText('Catatan') as HTMLTextAreaElement };
}

/** Majukan jam palsu dan biarkan promise (onSave) selesai. */
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('menyimpan sekali setelah berhenti mengetik 800 ms', async () => {
  const { onSave, box } = setup();
  fireEvent.change(box, { target: { value: 'Rek' } });
  await advance(500);
  fireEvent.change(box, { target: { value: 'Rekursi' } });
  await advance(799);
  expect(onSave).not.toHaveBeenCalled();
  await advance(1);
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave).toHaveBeenCalledWith('Rekursi');
  expect(screen.getByText('Tersimpan')).toBeInTheDocument();
});

it('blur langsung menyimpan', async () => {
  const { onSave, box } = setup();
  fireEvent.change(box, { target: { value: 'Rekursi' } });
  await act(async () => {
    fireEvent.blur(box);
  });
  expect(onSave).toHaveBeenCalledWith('Rekursi');
  await advance(2000);
  expect(onSave).toHaveBeenCalledTimes(1);
});

it('tidak menyimpan kalau isinya tidak berubah', async () => {
  const { onSave } = setup('catatan lama');
  await advance(2000);
  expect(onSave).not.toHaveBeenCalled();
});

it('Tebal membungkus teks terpilih', async () => {
  const { box } = setup('halo');
  box.setSelectionRange(0, 4);
  fireEvent.click(screen.getByRole('button', { name: 'Tebal' }));
  expect(box.value).toBe('**halo**');
});

it('Judul dan Daftar menambah awalan di baris kursor', async () => {
  const { box } = setup('satu\ndua');
  box.setSelectionRange(6, 6);
  fireEvent.click(screen.getByRole('button', { name: 'Judul' }));
  expect(box.value).toBe('satu\n## dua');
  box.setSelectionRange(0, 0);
  fireEvent.click(screen.getByRole('button', { name: 'Daftar' }));
  expect(box.value).toBe('- satu\n## dua');
});

it('gagal → status Gagal menyimpan', async () => {
  const { box } = setup('', async () => ({ ok: false }));
  fireEvent.change(box, { target: { value: 'x' } });
  await advance(800);
  expect(screen.getByText('Gagal menyimpan')).toBeInTheDocument();
});

it('tab Lihat menampilkan markdown', async () => {
  setup('## Rekursi\n\n**basis** dulu');
  fireEvent.click(screen.getByRole('button', { name: 'Lihat' }));
  expect(screen.getByRole('heading', { name: 'Rekursi' })).toBeInTheDocument();
  expect(screen.getByText('basis').tagName).toBe('STRONG');
});
