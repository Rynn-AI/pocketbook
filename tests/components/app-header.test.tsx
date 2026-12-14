import { render, screen } from '@testing-library/react';
import { AppHeader } from '@/components/nav/app-header';

function renderHeader() {
  const { container } = render(<AppHeader />);
  return container.querySelector('header')!;
}

it('logo ke Beranda, roda gigi ke Pengaturan, hanya di HP', () => {
  const header = renderHeader();
  expect(screen.getByRole('link', { name: 'Pocketbook' })).toHaveAttribute('href', '/');
  expect(screen.getByRole('link', { name: 'Pengaturan' })).toHaveAttribute('href', '/pengaturan');
  expect(header).toHaveClass('md:hidden');
});

it('header memakai pita gradasi yang menyambung dengan sapaan Beranda', () => {
  const header = renderHeader();
  expect(header).toHaveClass('hero-band');
  // Di Beranda <main> berisi [data-home-hero]: sudut bawah header dilepas supaya pitanya menyambung.
  expect(header.className).toContain('[main:has([data-home-hero])_&]:rounded-b-none');
});
