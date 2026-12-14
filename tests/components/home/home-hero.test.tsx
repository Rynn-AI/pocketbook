import { render, screen } from '@testing-library/react';
import { HomeHero } from '@/components/home/home-hero';

it('sapaan dan tanggal ada di pita gradasi yang dikenali header', () => {
  render(<HomeHero title="Selamat siang, Arya" date="Senin, 14 Desember" />);
  const heading = screen.getByRole('heading', { level: 1, name: 'Selamat siang, Arya' });
  expect(screen.getByText('Senin, 14 Desember')).toBeInTheDocument();
  expect(heading.closest('[data-home-hero]')).toHaveClass('hero-band');
});
