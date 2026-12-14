import { redirect } from 'next/navigation';
import { signIn } from '@/app/login/actions';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
const signInWithPassword = vi.fn(async () => ({ error: null as null | { message: string } }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { signInWithPassword } }),
}));

beforeEach(() => vi.mocked(redirect).mockClear());

it('login berhasil → Beranda', async () => {
  const fd = new FormData();
  fd.set('email', 'a@b.c');
  fd.set('password', 'x');
  await signIn(fd);
  expect(redirect).toHaveBeenCalledWith('/');
});

it('login gagal → pesan, tanpa pindah halaman', async () => {
  signInWithPassword.mockResolvedValueOnce({ error: { message: 'Invalid login' } });
  const fd = new FormData();
  fd.set('email', 'a@b.c');
  fd.set('password', 'salah');
  expect(await signIn(fd)).toEqual({ error: 'Email atau kata sandi salah.' });
  expect(redirect).not.toHaveBeenCalled();
});
