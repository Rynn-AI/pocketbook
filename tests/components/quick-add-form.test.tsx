import { Activity } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuickAddForm } from '@/app/(app)/catat/quick-add-form';
import type { ActionResult } from '@/lib/money/actions';
import type { Favorite } from '@/lib/money/favorites';
import type { CategoryRow, WalletRow } from '@/lib/money/types';

const wallets: WalletRow[] = [
  { id: 'w-cash', group_id: 'g1', name: 'Cash', initial_balance: 0, color: null, icon: null, archived: false },
  { id: 'w-bca', group_id: 'g2', name: 'BCA', initial_balance: 0, color: null, icon: null, archived: false },
];
const categories: CategoryRow[] = [
  { id: 'c-transport', kind: 'expense', name: 'Transport', sort_order: 1, system_key: null },
  { id: 'c-makan', kind: 'expense', name: 'Makan & Minum', sort_order: 0, system_key: null },
  { id: 'c-saku', kind: 'income', name: 'Uang saku', sort_order: 0, system_key: null },
];
const defaults = {
  expense: { walletId: 'w-cash', categoryId: 'c-makan' },
  income: { walletId: 'w-bca', categoryId: 'c-saku' },
};
const TODAY = '2026-12-13';

function setup(onSubmit = vi.fn(async (): Promise<ActionResult> => ({ ok: true }))) {
  const user = userEvent.setup();
  render(
    <QuickAddForm wallets={wallets} categories={categories} defaults={defaults} onSubmit={onSubmit} today={TODAY} />,
  );
  return { user, onSubmit };
}

const amountInput = () => screen.getByLabelText('Nominal');

describe('QuickAddForm', () => {
  it('default Pengeluaran, nominal numerik dan langsung fokus', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Pengeluaran' })).toHaveAttribute('aria-pressed', 'true');
    expect(amountInput()).toHaveAttribute('inputMode', 'numeric');
    expect(document.activeElement).toBe(amountInput());
  });

  it('kategori dan dompet dari defaults.expense sudah terpilih', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Makan & Minum' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('Dompet')).toHaveValue('w-cash');
  });

  it('kategori urut sort_order', () => {
    setup();
    const chips = screen.getAllByRole('button', { name: /Makan & Minum|Transport/ }).map((b) => b.textContent);
    expect(chips).toEqual(['Makan & Minum', 'Transport']);
  });

  it('ketik 15.000 lalu Simpan → onSubmit sekali dengan data benar', async () => {
    const { user, onSubmit } = setup();
    await user.type(amountInput(), '15.000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'expense', amount: 15000, walletId: 'w-cash', categoryId: 'c-makan', occurredOn: TODAY,
    });
  });

  it('selama menyimpan tombol nonaktif dan klik kedua diabaikan', async () => {
    let resolve!: (r: ActionResult) => void;
    const onSubmit = vi.fn(() => new Promise<ActionResult>((r) => { resolve = r; }));
    const { user } = setup(onSubmit);
    await user.type(amountInput(), '15000');
    const save = screen.getByRole('button', { name: 'Simpan' });
    await user.click(save);
    await waitFor(() => expect(save).toBeDisabled());
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    resolve({ ok: true });
    await waitFor(() => expect(save).not.toBeDisabled());
  });

  it('nominal tidak valid → pesan dan onSubmit tidak dipanggil', async () => {
    const { user, onSubmit } = setup();
    await user.type(amountInput(), 'abc');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(screen.getByText('Nominal tidak valid')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Transfer → muncul Ke dompet dan Biaya admin, kategori hilang', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Transfer' }));
    expect(screen.getByLabelText('Ke dompet')).toBeInTheDocument();
    expect(screen.getByLabelText('Biaya admin (opsional)')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Makan & Minum' })).not.toBeInTheDocument();
  });

  it('transfer dengan biaya admin dikirim lengkap', async () => {
    const { user, onSubmit } = setup();
    await user.click(screen.getByRole('button', { name: 'Transfer' }));
    await user.type(amountInput(), '200.000');
    await user.selectOptions(screen.getByLabelText('Dari dompet'), 'w-bca');
    await user.selectOptions(screen.getByLabelText('Ke dompet'), 'w-cash');
    await user.type(screen.getByLabelText('Biaya admin (opsional)'), '2.500');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'transfer', amount: 200000, walletId: 'w-bca', toWalletId: 'w-cash', occurredOn: TODAY, fee: 2500,
    });
  });

  it('berhasil → nominal & catatan kosong, Tersimpan ✓, fokus ke nominal, pilihan tetap', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'Transport' }));
    await user.type(amountInput(), '15000');
    await user.type(screen.getByLabelText('Catatan (opsional)'), 'angkot');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('Tersimpan ✓')).toBeInTheDocument();
    expect(amountInput()).toHaveValue('');
    expect(screen.getByLabelText('Catatan (opsional)')).toHaveValue('');
    expect(document.activeElement).toBe(amountInput());
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Dompet')).toHaveValue('w-cash');
  });

  it('dengan initial (edit): field terisi dan onSubmit menerima nilai yang diubah', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async (): Promise<ActionResult> => ({ ok: true }));
    render(
      <QuickAddForm
        wallets={wallets}
        categories={categories}
        defaults={defaults}
        onSubmit={onSubmit}
        today={TODAY}
        submitLabel="Simpan perubahan"
        initial={{ kind: 'expense', amount: 25000, walletId: 'w-bca', categoryId: 'c-transport', occurredOn: '2026-12-01', note: 'ojek' }}
      />,
    );
    expect(amountInput()).toHaveValue('25.000');
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Dompet')).toHaveValue('w-bca');
    expect(screen.getByLabelText('Tanggal')).toHaveValue('2026-12-01');
    expect(screen.getByLabelText('Catatan (opsional)')).toHaveValue('ojek');

    await user.clear(amountInput());
    await user.type(amountInput(), '30.000');
    await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'expense', amount: 30000, walletId: 'w-bca', categoryId: 'c-transport', occurredOn: '2026-12-01', note: 'ojek',
    });
  });

  it('dengan initial transfer: tujuan dan biaya admin terisi', () => {
    render(
      <QuickAddForm
        wallets={wallets}
        categories={categories}
        defaults={defaults}
        onSubmit={vi.fn()}
        today={TODAY}
        initial={{ kind: 'transfer', amount: 200000, walletId: 'w-bca', toWalletId: 'w-cash', occurredOn: TODAY, fee: 2500 }}
      />,
    );
    expect(screen.getByRole('button', { name: 'Transfer' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Dari dompet')).toHaveValue('w-bca');
    expect(screen.getByLabelText('Ke dompet')).toHaveValue('w-cash');
    expect(screen.getByLabelText('Biaya admin (opsional)')).toHaveValue('2.500');
  });

  it('hari berganti (prop today baru) → tanggal ikut berganti', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn(async (): Promise<ActionResult> => ({ ok: true }));
    const props = { wallets, categories, defaults, onSubmit };
    const { rerender } = render(<QuickAddForm {...props} today="2026-12-13" />);
    rerender(<QuickAddForm {...props} today="2026-12-14" />);
    expect(screen.getByLabelText('Tanggal')).toHaveValue('2026-12-14');
    await user.type(amountInput(), '5000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ occurredOn: '2026-12-14' }));
  });

  it('tanggal yang diubah kembali ke hari ini setelah tersimpan', async () => {
    const { user, onSubmit } = setup();
    // user.type tidak bekerja pada <input type="date"> di jsdom.
    fireEvent.change(screen.getByLabelText('Tanggal'), { target: { value: '2026-12-10' } });
    await user.type(amountInput(), '5000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ occurredOn: '2026-12-10' }));
    await screen.findByText('Tersimpan ✓');
    expect(screen.getByLabelText('Tanggal')).toHaveValue(TODAY);
  });

  it('mode edit: berhasil simpan tidak mengosongkan isi form', async () => {
    const user = userEvent.setup();
    render(
      <QuickAddForm
        wallets={wallets}
        categories={categories}
        defaults={defaults}
        onSubmit={vi.fn(async (): Promise<ActionResult> => ({ ok: true }))}
        today={TODAY}
        submitLabel="Simpan perubahan"
        initial={{ kind: 'expense', amount: 25000, walletId: 'w-bca', categoryId: 'c-transport', occurredOn: '2026-12-01', note: 'ojek' }}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Simpan perubahan' })).not.toBeDisabled());
    expect(amountInput()).toHaveValue('25.000');
    expect(screen.getByLabelText('Catatan (opsional)')).toHaveValue('ojek');
    expect(screen.getByLabelText('Tanggal')).toHaveValue('2026-12-01');
  });

  it('gagal → pesan error tampil dan isi form tetap', async () => {
    const { user } = setup(vi.fn(async (): Promise<ActionResult> => ({ ok: false, error: 'X' })));
    await user.type(amountInput(), '15000');
    await user.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(await screen.findByText('X')).toBeInTheDocument();
    expect(amountInput()).toHaveValue('15000');
  });
});

describe('QuickAddForm jajan favorit', () => {
  const favorites: Favorite[] = [
    { key: 'k1', amount: 15000, walletId: 'w-cash', categoryId: 'c-makan', note: 'Kopi', count: 5 },
    { key: 'k2', amount: 8000, walletId: 'w-bca', categoryId: 'c-transport', note: null, count: 3 },
  ];

  function setupFav() {
    let resolve!: (r: { ok: true; id: string }) => void;
    const onSubmit = vi.fn(() => new Promise<{ ok: true; id: string }>((r) => (resolve = r)));
    const onUndo = vi.fn(async (): Promise<ActionResult> => ({ ok: true }));
    const view = render(
      <QuickAddForm
        wallets={wallets}
        categories={categories}
        defaults={defaults}
        onSubmit={onSubmit}
        onUndo={onUndo}
        favorites={favorites}
        today={TODAY}
      />,
    );
    const finish = async () => act(async () => resolve({ ok: true, id: 'tx-baru' }));
    return { onSubmit, onUndo, finish, ...view };
  }

  it('tombol favorit: catatan (atau kategori) · nominal singkat · dompet', () => {
    setupFav();
    expect(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Transport · 8rb · BCA' })).toBeInTheDocument();
  });

  it('sekali ketuk langsung tersimpan untuk hari ini; ketukan kedua saat menyimpan diabaikan', async () => {
    const { onSubmit, finish } = setupFav();
    const kopi = screen.getByRole('button', { name: 'Kopi · 15rb · Cash' });
    fireEvent.click(kopi);
    fireEvent.click(kopi);
    await finish();
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      kind: 'expense', amount: 15000, walletId: 'w-cash', categoryId: 'c-makan', occurredOn: TODAY, note: 'Kopi',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Transport · 8rb · BCA' }));
    await finish();
    expect(onSubmit).toHaveBeenLastCalledWith({
      kind: 'expense', amount: 8000, walletId: 'w-bca', categoryId: 'c-transport', occurredOn: TODAY,
    });
  });

  it('Batalkan menghapus transaksi yang baru tersimpan', async () => {
    const { onUndo, finish } = setupFav();
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await finish();
    expect(screen.getByRole('status')).toHaveTextContent('Tersimpan');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Batalkan' })));
    expect(onUndo).toHaveBeenCalledWith('tx-baru');
    expect(screen.getByRole('status')).toHaveTextContent('Dibatalkan');
  });

  it('Batalkan hilang setelah 6 detik', async () => {
    vi.useFakeTimers();
    try {
      const { finish } = setupFav();
      fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
      await finish();
      act(() => vi.advanceTimersByTime(5900));
      expect(screen.getByRole('button', { name: 'Batalkan' })).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(200));
      expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('tidak tampil di tab Pemasukan dan di mode ubah', () => {
    const { unmount } = setupFav();
    fireEvent.click(screen.getByRole('button', { name: 'Pemasukan' }));
    expect(screen.queryByRole('button', { name: /Kopi/ })).toBeNull();
    unmount();
    render(
      <QuickAddForm
        wallets={wallets}
        categories={categories}
        defaults={defaults}
        onSubmit={vi.fn()}
        favorites={favorites}
        today={TODAY}
        initial={{ kind: 'expense', amount: 25000, walletId: 'w-bca', categoryId: 'c-transport', occurredOn: '2026-12-01' }}
      />,
    );
    expect(screen.queryByRole('button', { name: /Kopi/ })).toBeNull();
  });
});

describe('QuickAddForm perbaikan review putaran 1', () => {
  const kopi: Favorite = { key: 'k1', amount: 15000, walletId: 'w-cash', categoryId: 'c-makan', note: 'Kopi', count: 5 };
  const ojek: Favorite = { key: 'k2', amount: 8000, walletId: 'w-bca', categoryId: 'c-transport', note: null, count: 3 };
  type Created = { ok: true; id: string } | { ok: false; error: string };

  function setupQueue(favorites: Favorite[] = [kopi, ojek]) {
    const pending: ((r: Created) => void)[] = [];
    const rejects: ((e: Error) => void)[] = [];
    const onSubmit = vi.fn(
      () =>
        new Promise<Created>((res, rej) => {
          pending.push(res);
          rejects.push(rej);
        }),
    );
    const onUndo = vi.fn(async (): Promise<ActionResult> => ({ ok: true }));
    const props = { wallets, categories, defaults, onSubmit, onUndo, today: TODAY };
    const view = render(<QuickAddForm {...props} favorites={favorites} />);
    const settle = async (r: Created) => act(async () => pending.shift()!(r));
    const fail = async () => act(async () => rejects.shift()!(new Error('offline')));
    return { ...view, props, onSubmit, onUndo, settle, fail };
  }
  const favStatus = () => within(screen.getByRole('group', { name: 'Sering dicatat' }).parentElement!).getByRole('status');
  const favButtons = () =>
    within(screen.getByRole('group', { name: 'Sering dicatat' }))
      .getAllByRole('button')
      .map((b) => b.textContent);

  it('kategori ikut kebiasaan jam terbaru saat Catat dibuka lagi dari Activity', () => {
    const props = { wallets, categories, onSubmit: vi.fn(), today: TODAY };
    const atNoon = { ...defaults, expense: { walletId: 'w-cash', categoryId: 'c-makan' } };
    const atNight = { ...defaults, expense: { walletId: 'w-cash', categoryId: 'c-transport' } };
    const { rerender } = render(
      <Activity mode="visible">
        <QuickAddForm {...props} defaults={atNoon} />
      </Activity>,
    );
    expect(screen.getByRole('button', { name: 'Makan & Minum' })).toHaveAttribute('aria-pressed', 'true');
    rerender(
      <Activity mode="hidden">
        <QuickAddForm {...props} defaults={atNight} />
      </Activity>,
    );
    rerender(
      <Activity mode="visible">
        <QuickAddForm {...props} defaults={atNight} />
      </Activity>,
    );
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('kategori yang dipilih sendiri tetap dipakai selama halaman terbuka', () => {
    const props = { wallets, categories, onSubmit: vi.fn(), today: TODAY };
    const { rerender } = render(<QuickAddForm {...props} defaults={defaults} />);
    fireEvent.click(screen.getByRole('button', { name: 'Transport' }));
    rerender(<QuickAddForm {...props} defaults={{ ...defaults, expense: { walletId: 'w-cash', categoryId: 'c-makan' } }} />);
    expect(screen.getByRole('button', { name: 'Transport' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('simpan favorit gagal → pesan di dekat tombol favorit, "Tersimpan" lama hilang', async () => {
    const { settle } = setupQueue();
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await settle({ ok: true, id: 'tx-1' });
    expect(favStatus()).toHaveTextContent('Tersimpan: Kopi');
    fireEvent.click(screen.getByRole('button', { name: 'Transport · 8rb · BCA' }));
    expect(favStatus()).not.toHaveTextContent('Tersimpan');
    await settle({ ok: false, error: 'Gagal menyimpan, coba lagi.' });
    expect(favStatus()).toHaveTextContent('Gagal menyimpan Transport');
    expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull();
  });

  it('simpan favorit melempar galat → pesan gagal di dekat tombol favorit', async () => {
    const { fail } = setupQueue();
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await fail();
    expect(favStatus()).toHaveTextContent('Gagal menyimpan Kopi');
  });

  it('Batalkan hilang begitu favorit berikutnya diketuk, jadi tidak menghapus yang lama', async () => {
    const { settle, onUndo } = setupQueue();
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await settle({ ok: true, id: 'tx-kopi' });
    fireEvent.click(screen.getByRole('button', { name: 'Transport · 8rb · BCA' }));
    expect(screen.queryByRole('button', { name: 'Batalkan' })).toBeNull();
    await settle({ ok: true, id: 'tx-ojek' });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Batalkan' })));
    expect(onUndo).toHaveBeenCalledWith('tx-ojek');
    expect(favStatus()).toHaveTextContent('Dibatalkan: Transport');
  });

  it('batal gagal → pesan di dekat tombol favorit', async () => {
    const { settle, onUndo } = setupQueue();
    onUndo.mockResolvedValueOnce({ ok: false, error: 'x' });
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await settle({ ok: true, id: 'tx-kopi' });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Batalkan' })));
    expect(favStatus()).toHaveTextContent('Gagal membatalkan Kopi');
  });

  it('wilayah status selalu ada (tanpa isi) supaya pembaca layar mengumumkan perubahannya', () => {
    setupQueue();
    expect(favStatus()).toBeEmptyDOMElement();
  });

  it('urutan tombol tidak berubah di bawah jari setelah mengetuk; dibuka lagi → urutan baru', async () => {
    const { settle, rerender, props } = setupQueue();
    fireEvent.click(screen.getByRole('button', { name: 'Kopi · 15rb · Cash' }));
    await settle({ ok: true, id: 'tx-1' });
    rerender(<QuickAddForm {...props} favorites={[{ ...ojek, count: 9 }, kopi]} />);
    expect(favButtons()).toEqual(['Kopi · 15rb · Cash', 'Transport · 8rb · BCA']);
    rerender(<QuickAddForm {...props} favorites={[ojek]} />); // Kopi turun di bawah 3 setelah dibatalkan
    expect(favButtons()).toEqual(['Kopi · 15rb · Cash', 'Transport · 8rb · BCA']);
    rerender(
      <Activity mode="hidden">
        <QuickAddForm {...props} favorites={[ojek]} />
      </Activity>,
    );
    rerender(
      <Activity mode="visible">
        <QuickAddForm {...props} favorites={[ojek]} />
      </Activity>,
    );
    expect(favButtons()).toEqual(['Transport · 8rb · BCA']);
  });

  it('dua favorit yang labelnya sama dibedakan dengan nama kategori', () => {
    setupQueue([kopi, { ...kopi, key: 'k3', categoryId: 'c-transport' }]);
    expect(screen.getByRole('button', { name: 'Kopi (Makan & Minum) · 15rb · Cash' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kopi (Transport) · 15rb · Cash' })).toBeInTheDocument();
  });
});
