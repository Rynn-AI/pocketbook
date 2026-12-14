import { render, screen, within } from '@testing-library/react';
import { Sidebar } from '@/components/nav/sidebar';

const nav = vi.hoisted(() => ({ pathname: '/pengaturan' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));
// Link asli tidak menulis transitionTypes ke DOM: tiruan ini menuliskannya ke data-types.
vi.mock('next/link', () => ({
  default: ({ transitionTypes, ...props }: React.ComponentProps<'a'> & { transitionTypes?: string[] }) => (
    <a data-types={transitionTypes?.join(',')} {...props} />
  ),
}));

beforeEach(() => {
  nav.pathname = '/pengaturan';
});

it('Pengaturan di bawah sidebar, di luar menu utama, dan disorot saat aktif', () => {
  render(<Sidebar />);
  const link = screen.getByRole('link', { name: /Pengaturan/ });
  expect(link).toHaveAttribute('href', '/pengaturan');
  expect(link).toHaveAttribute('aria-current', 'page');
  const menu = screen.getByRole('navigation', { name: 'Navigasi utama' });
  expect(within(menu).queryByRole('link', { name: /Pengaturan/ })).toBeNull();
  expect(within(menu).getByRole('link', { name: /Beranda/ })).not.toHaveAttribute('aria-current');
  expect(within(menu).getByRole('link', { name: /Beranda/ })).not.toHaveAttribute('data-types');
});

it('menu sidebar membawa arah geser sesuai urutan menu', () => {
  nav.pathname = '/kuliah';
  render(<Sidebar />);
  const menu = screen.getByRole('navigation', { name: 'Navigasi utama' });
  expect(within(menu).getByRole('link', { name: /Beranda/ })).toHaveAttribute('data-types', 'nav-back');
  expect(within(menu).getByRole('link', { name: /Catat cepat/ })).toHaveAttribute('data-types', 'nav-forward');
});
