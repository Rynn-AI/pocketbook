import { fireEvent, render, screen } from '@testing-library/react';
import { BottomNav } from '@/components/nav/bottom-nav';

const nav = vi.hoisted(() => ({ pathname: '/kuliah' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));
// Link asli tidak menulis transitionTypes ke DOM: tiruan ini menuliskannya ke data-types.
vi.mock('next/link', () => ({
  default: ({ transitionTypes, ...props }: React.ComponentProps<'a'> & { transitionTypes?: string[] }) => (
    <a data-types={transitionTypes?.join(',')} {...props} />
  ),
}));

it('tautan menu di bilah bawah membawa arah geser sesuai urutan menu', () => {
  render(<BottomNav />);
  expect(screen.getByRole('link', { name: /Beranda/ })).toHaveAttribute('data-types', 'nav-back');
  expect(screen.getByRole('link', { name: /Uang/ })).toHaveAttribute('data-types', 'nav-forward');
  expect(screen.getByRole('link', { name: /Kuliah/ })).not.toHaveAttribute('data-types');
});

it('nama transisi ada di bilah yang juga memberi blur, supaya efek kaca tetap jalan', () => {
  render(<BottomNav />);
  const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
  const bar = nav.querySelector('ul:not([aria-hidden])');
  expect(bar).toHaveClass('[view-transition-name:bottom-nav]', 'backdrop-blur-xl');
  expect(nav).not.toHaveClass('[view-transition-name:bottom-nav]');
});

it('lapisan tangkap tak terlihat di bawah bilah menerima ketukan selama animasi pindah halaman', () => {
  render(<BottomNav />);
  const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
  const [ghost, bar] = nav.querySelectorAll('ul');
  // Lapisan tangkap ada lebih dulu (di bawah bilah), tanpa nama transisi, tak terlihat, tak bisa difokus.
  expect(bar).not.toHaveAttribute('aria-hidden');
  expect(ghost).toHaveAttribute('aria-hidden', 'true');
  expect(ghost).toHaveClass('opacity-0', 'grid-cols-4', 'h-16', 'max-w-md');
  expect(ghost).not.toHaveClass('[view-transition-name:bottom-nav]');
  const links = [...ghost.querySelectorAll('a')];
  expect(links.map((a) => a.getAttribute('href'))).toEqual(['/', '/kuliah', '/uang']);
  links.forEach((a) => expect(a).toHaveAttribute('tabindex', '-1'));
  expect(links[0]).toHaveAttribute('data-types', 'nav-back');
  expect(links[2]).toHaveAttribute('data-types', 'nav-forward');
});

describe('gundukan putih penanda menu', () => {
  beforeEach(() => {
    nav.pathname = '/kuliah';
  });
  // Klik pada <a> tiruan: cegah jsdom berpindah halaman.
  const stay = (e: Event) => e.preventDefault();
  beforeAll(() => document.addEventListener('click', stay));
  afterAll(() => document.removeEventListener('click', stay));

  const bumps = () => [...document.querySelectorAll<HTMLElement>('[data-nav-bump]')];
  const column = () => bumps().map((b) => b.style.getPropertyValue('--nav-bump'));
  const icon = (name: RegExp) => screen.getByRole('link', { name }).querySelector('svg');

  it('ada di kolom menu aktif, di bilah dan di lapisan tangkap', () => {
    render(<BottomNav />);
    expect(bumps()).toHaveLength(2);
    expect(column()).toEqual(['1', '1']);
    bumps().forEach((b) => {
      expect(b).toHaveAttribute('aria-hidden', 'true');
      expect(b).not.toHaveClass('opacity-0');
      expect(b).not.toHaveClass('pointer-events-none');
      expect(b).toHaveClass('motion-reduce:transition-none');
    });
  });

  it('lapisan tangkap hanya menangkap bagian gundukan di atas bilah, sama seperti yang terlihat', () => {
    render(<BottomNav />);
    const [ghost, bar] = bumps().map((b) => b.querySelector('span'));
    // Bagian di dalam bilah dipotong; tanpanya, selama animasi gundukan menutupi tautan kolom yang dilewati.
    expect(ghost).toHaveClass('[clip-path:inset(0_0_36px_0)]');
    expect(bar).toHaveClass('[clip-path:inset(-8px_-8px_36px_-8px)]');
  });

  it('ikon menu aktif naik dan sedikit membesar; garis penanda lama hilang', () => {
    render(<BottomNav />);
    expect(icon(/Kuliah/)).toHaveClass('-translate-y-[15px]', 'scale-[1.18]');
    expect(icon(/Beranda/)).not.toHaveClass('-translate-y-[15px]');
    expect(document.querySelector('.bg-primary-ink')).toBeNull();
  });

  it('meluncur begitu menu diketuk, sebelum halaman berganti', () => {
    render(<BottomNav />);
    fireEvent.click(screen.getByRole('link', { name: /Uang/ }));
    expect(column()).toEqual(['3', '3']);
    expect(icon(/Uang/)).toHaveClass('-translate-y-[15px]');
    expect(icon(/Kuliah/)).not.toHaveClass('-translate-y-[15px]');
    // Halaman yang sedang dibuka tetap Kuliah sampai navigasinya selesai.
    expect(screen.getByRole('link', { name: /Kuliah/ })).toHaveAttribute('aria-current', 'page');
  });

  it('Ctrl+klik (buka tab baru) tidak menggeser gundukan', () => {
    render(<BottomNav />);
    fireEvent.click(screen.getByRole('link', { name: /Uang/ }), { ctrlKey: true });
    expect(column()).toEqual(['1', '1']);
  });

  it('ketukan lama tidak dipakai lagi setelah halaman berganti dan kembali', () => {
    const { rerender } = render(<BottomNav />);
    fireEvent.click(screen.getByRole('link', { name: /Uang/ }));
    nav.pathname = '/uang';
    rerender(<BottomNav />);
    expect(column()).toEqual(['3', '3']);
    nav.pathname = '/kuliah';
    rerender(<BottomNav />);
    expect(column()).toEqual(['1', '1']);
  });

  it('di Pengaturan gundukan memudar di tempat', () => {
    nav.pathname = '/uang';
    const { rerender } = render(<BottomNav />);
    nav.pathname = '/pengaturan';
    rerender(<BottomNav />);
    expect(column()).toEqual(['3', '3']);
    // Tak terlihat dan tak menelan ketukan pada isi halaman di bawahnya.
    bumps().forEach((b) => expect(b).toHaveClass('opacity-0', 'pointer-events-none'));
  });

  it('tombol + rata di bilah dan baru naik saat Catat terbuka', () => {
    const { rerender } = render(<BottomNav />);
    const plus = screen.getByRole('link', { name: 'Catat' });
    expect(plus).toHaveClass('size-10');
    expect(plus).not.toHaveClass('-translate-y-1/2');
    expect(plus).not.toHaveClass('size-15');
    expect(plus).not.toHaveClass('-translate-y-4');
    nav.pathname = '/catat';
    rerender(<BottomNav />);
    expect(screen.getByRole('link', { name: 'Catat' })).toHaveClass('-translate-y-4');
    expect(column()).toEqual(['2', '2']);
  });
});
