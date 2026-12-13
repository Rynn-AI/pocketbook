import { render, screen } from '@testing-library/react';
import { ArrowLeftRight, Bus, Tag } from 'lucide-react';
import { Amount } from '@/components/money/amount';
import { categoryIconFor } from '@/components/money/category-icon';

describe('Amount', () => {
  it('pembaca layar mendapat nominal lengkap', () => {
    render(<Amount value={1245000} />);
    expect(screen.getByText('Rp 1.245.000')).toHaveClass('sr-only');
  });

  it('meredupkan .000 terakhir', () => {
    const { container } = render(<Amount value={1245000} />);
    const visual = container.querySelector('[aria-hidden="true"]');
    expect(visual?.textContent).toBe('Rp1.245.000');
    expect(visual?.querySelector('.opacity-40')?.textContent).toBe('.000');
  });

  it('tidak meredupkan kalau ribuan terakhir bukan 000', () => {
    const { container } = render(<Amount value={15500} />);
    expect(container.querySelector('.opacity-40')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('Rp15.500');
  });

  it('nominal di bawah seribu tidak diredupkan', () => {
    const { container } = render(<Amount value={0} />);
    expect(container.querySelector('.opacity-40')).toBeNull();
  });

  it('negatif memakai tanda minus', () => {
    render(<Amount value={-25000} />);
    expect(screen.getByText('-Rp 25.000')).toBeInTheDocument();
  });
});

describe('categoryIconFor', () => {
  it('kategori bawaan mendapat ikon sendiri, tanpa peduli huruf besar', () => {
    expect(categoryIconFor('Transport', 'expense')).toBe(Bus);
    expect(categoryIconFor(' transport ', 'expense')).toBe(Bus);
  });

  it('kategori buatan sendiri memakai ikon label', () => {
    expect(categoryIconFor('Jajan kopi', 'expense')).toBe(Tag);
    expect(categoryIconFor(undefined, 'income')).toBe(Tag);
  });

  it('transfer selalu ikon panah dua arah', () => {
    expect(categoryIconFor('Transport', 'transfer')).toBe(ArrowLeftRight);
  });
});
