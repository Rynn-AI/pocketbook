import { render, screen } from '@testing-library/react';
import { Brand } from '@/components/brand';

it('Brand memakai logo asli dan tulisan Pocketbook', () => {
  const { container } = render(<Brand />);
  expect(screen.getByText('Pocketbook')).toBeInTheDocument();
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('viewBox', '171 171 1705 1705');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  expect(screen.queryByText('P')).toBeNull(); // koin sementara hilang
});

it('ukuran besar untuk halaman login', () => {
  const { container } = render(<Brand size="lg" />);
  expect(container.querySelector('svg')).toHaveClass('size-12');
});
