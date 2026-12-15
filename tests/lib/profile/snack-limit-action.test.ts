import { updateSnackLimit } from '@/lib/profile/actions';

const { getClaims, updateUser, revalidatePath } = vi.hoisted(() => ({
  getClaims: vi.fn(),
  updateUser: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getClaims, updateUser } }) }));

const KOS = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  vi.clearAllMocks();
  getClaims.mockResolvedValue({ data: { claims: { sub: 'u1' } } });
  updateUser.mockResolvedValue({ error: null });
});

it('hanya mengirim snack_limit (nama panggilan tidak tersentuh), lalu menyegarkan Beranda dan Pengaturan', async () => {
  expect(await updateSnackLimit({ amount: 800_000, excluded: [KOS] })).toEqual({ ok: true });
  expect(updateUser).toHaveBeenCalledWith({ data: { snack_limit: { amount: 800_000, excluded: [KOS] } } });
  expect(revalidatePath.mock.calls.map((c) => c[0])).toEqual(['/', '/pengaturan']);
});

it('input tidak sah ditolak tanpa memanggil Supabase', async () => {
  expect(await updateSnackLimit({ amount: -5, excluded: [] })).toEqual({ ok: false, error: 'Batas jajan tidak valid.' });
  expect(await updateSnackLimit({ amount: 1000, excluded: ['bukan-uuid'] })).toMatchObject({ ok: false });
  expect(updateUser).not.toHaveBeenCalled();
});

it('sesi habis', async () => {
  getClaims.mockResolvedValue({ data: null });
  expect(await updateSnackLimit({ amount: null, excluded: [] })).toEqual({
    ok: false,
    error: 'Sesi berakhir. Silakan masuk lagi.',
  });
  expect(updateUser).not.toHaveBeenCalled();
});

it('Supabase gagal → pesan gagal, tanpa menyegarkan halaman', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  updateUser.mockResolvedValue({ error: new Error('x') });
  expect(await updateSnackLimit({ amount: null, excluded: [] })).toEqual({ ok: false, error: 'Gagal menyimpan, coba lagi.' });
  expect(revalidatePath).not.toHaveBeenCalled();
  log.mockRestore();
});
