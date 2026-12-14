import { render, screen, within } from '@testing-library/react';
import { Sidebar } from '@/components/nav/sidebar';

vi.mock('next/navigation', () => ({ usePathname: () => '/pengaturan' }));

it('Pengaturan di bawah sidebar, di luar menu utama, dan disorot saat aktif', () => {
  render(<Sidebar />);
  const link = screen.getByRole('link', { name: /Pengaturan/ });
  expect(link).toHaveAttribute('href', '/pengaturan');
  expect(link).toHaveAttribute('aria-current', 'page');
  const menu = screen.getByRole('navigation', { name: 'Navigasi utama' });
  expect(within(menu).queryByRole('link', { name: /Pengaturan/ })).toBeNull();
  expect(within(menu).getByRole('link', { name: /Beranda/ })).not.toHaveAttribute('aria-current');
});
