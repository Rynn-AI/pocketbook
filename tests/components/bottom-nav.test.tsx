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
