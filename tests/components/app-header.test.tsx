import { render, screen } from '@testing-library/react';
import { AppHeader } from '@/components/nav/app-header';

it('logo ke Beranda, roda gigi ke Pengaturan, hanya di HP', () => {
  render(<AppHeader />);
  expect(screen.getByRole('link', { name: 'Pocketbook' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'Pengaturan' })).toHaveAttribute('href', '/pengaturan');
  expect(screen.getByRole('banner')).toHaveClass('md:hidden');
});
