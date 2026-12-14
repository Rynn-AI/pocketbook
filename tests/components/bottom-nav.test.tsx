import { render, screen } from '@testing-library/react';
import { BottomNav } from '@/components/nav/bottom-nav';

vi.mock('next/navigation', () => ({ usePathname: () => '/kuliah', useRouter: () => ({ push: vi.fn() }) }));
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
