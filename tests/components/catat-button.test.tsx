import { act, fireEvent, render, screen } from '@testing-library/react';
import { CatatButton } from '@/components/nav/catat-button';

vi.mock('next/link', () => ({ default: (props: React.ComponentProps<'a'>) => <a {...props} /> }));

// jsdom tidak punya Element.animate: tiruan ini mencatat keyframes dan selesai saat dipanggil finish().
type FakeAnimation = { keyframes: Keyframe[]; finish: () => void; fail: () => void };
let anims: FakeAnimation[] = [];
// Navigasi diserahkan ke <Link>: catat apakah komponen mencegah klik, lalu cegah navigasi jsdom.
let navPrevented: boolean | null = null;
const stopNav = (e: MouseEvent) => {
  navPrevented = e.defaultPrevented;
  e.preventDefault();
};

beforeEach(() => {
  anims = [];
  navPrevented = null;
  HTMLElement.prototype.animate = vi.fn((keyframes: Keyframe[]) => {
    let finish!: () => void;
    let fail!: () => void;
    const finished = new Promise<void>((resolve, reject) => {
      finish = resolve;
      fail = () => reject(new DOMException('dibatalkan', 'AbortError'));
    });
    anims.push({ keyframes, finish, fail });
    return { finished, cancel: vi.fn() } as unknown as Animation;
  }) as unknown as typeof HTMLElement.prototype.animate;
  document.addEventListener('click', stopNav);
});

afterEach(() => {
  document.removeEventListener('click', stopNav);
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  Reflect.deleteProperty(window, 'matchMedia');
  vi.useRealTimers();
});

const button = (pathname: string | null) => (
  <CatatButton href="/catat" label="Catat" pathname={pathname}>
    +
  </CatatButton>
);
const link = () => screen.getByRole('link', { name: 'Catat' });
const splash = () => document.body.querySelector('[data-catat-splash]');
const finish = (i: number) =>
  act(async () => {
    anims[i].finish();
  });

it('lingkaran hijau melebar dari tombol, lalu memudar setelah Catat tampil', async () => {
  const { rerender } = render(button('/'));
  fireEvent.click(link());
  expect(navPrevented).toBe(false);
  expect(splash()).toHaveAttribute('aria-hidden', 'true');
  // Bernama sendiri agar tergambar di atas header dan bilah bawah selama transisi halaman.
  expect(splash()).toHaveClass('[view-transition-name:catat-splash]');
  // will-change statis bisa mengunci resolusi lapisan, tepi lingkaran kabur saat diperbesar ±25x.
  expect(splash()).not.toHaveClass('will-change-transform');
  expect(anims[0].keyframes.at(-1)?.transform).toMatch(/^scale\(/);

  await finish(0);
  expect(anims).toHaveLength(1);
  rerender(button('/catat'));
  expect(anims[1].keyframes.at(-1)?.opacity).toBe(0);
  await finish(1);
  expect(splash()).toBeNull();
});

it('lingkaran tetap hilang bila Catat tak kunjung tampil', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  render(button('/'));
  fireEvent.click(link());
  await finish(0);
  act(() => {
    vi.advanceTimersByTime(4000);
  });
  expect(anims[1].keyframes.at(-1)?.opacity).toBe(0);
  await finish(1);
  expect(splash()).toBeNull();
});

it('tanpa lingkaran untuk Ctrl+klik, klik saat sudah di Catat, dan "kurangi gerakan"', () => {
  const { rerender } = render(button('/'));
  fireEvent.click(link(), { ctrlKey: true });
  expect(splash()).toBeNull();

  rerender(button('/catat'));
  fireEvent.click(link());
  expect(splash()).toBeNull();

  window.matchMedia = vi.fn((query: string) => ({ matches: query.includes('reduce'), media: query })) as unknown as typeof window.matchMedia;
  rerender(button('/'));
  fireEvent.click(link());
  expect(splash()).toBeNull();
  expect(HTMLElement.prototype.animate).not.toHaveBeenCalled();
});

it('lingkaran memudar juga bila navigasi berakhir di halaman lain', async () => {
  const { rerender } = render(button('/'));
  fireEvent.click(link());
  await finish(0);
  rerender(button('/kuliah'));
  expect(anims[1].keyframes.at(-1)?.opacity).toBe(0);
  await finish(1);
  expect(splash()).toBeNull();
});

it('lingkaran hilang bila animasinya dibatalkan (mis. tata letak disembunyikan saat sesi habis)', async () => {
  render(button('/'));
  fireEvent.click(link());
  await act(async () => {
    anims[0].fail();
  });
  expect(splash()).toBeNull();
});
