import { render, screen, within } from '@testing-library/react';
import { MoneySummary } from '@/components/home/money-summary';
import { lookupsFrom } from '@/components/money/tx-item';
import { tx } from '../../lib/money/helpers';

const lookups = lookupsFrom([{ id: 'cash', name: 'Tunai' }], [{ id: 'c1', name: 'Makan' }]);
const recent = [tx({ note: 'Nasi goreng' }), tx({ note: 'Fotokopi' }), tx({ note: 'Parkir' })];

it('menampilkan saldo, bulan ini, transaksi terakhir, dan tautan ke Uang', () => {
  render(<MoneySummary hasWallets total={1250000} income={1000000} expense={430000} recent={recent} lookups={lookups} />);
  expect(screen.getByText('Total saldo')).toBeInTheDocument();
  // Total saldo bergulir; pembaca layar tetap mendapat angka lengkap.
  expect(screen.getByText('Rp 1.250.000').parentElement?.querySelector('.digit-roll')).not.toBeNull();
  expect(screen.getByText('Rp 430.000')).toBeInTheDocument();
  expect(screen.getByText('Rp 1.000.000')).toBeInTheDocument();
  expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByRole('link', { name: /Lihat semua/ })).toHaveAttribute('href', '/uang');
});

it('belum ada transaksi', () => {
  render(<MoneySummary hasWallets total={0} income={0} expense={0} recent={[]} lookups={lookups} />);
  expect(screen.getByText('Belum ada transaksi.')).toBeInTheDocument();
});

it('belum ada dompet → ajakan menambah dompet', () => {
  render(<MoneySummary hasWallets={false} total={0} income={0} expense={0} recent={[]} lookups={lookups} />);
  expect(screen.getByRole('link', { name: /Belum ada dompet/ })).toHaveAttribute('href', '/uang/dompet');
  expect(screen.queryByText('Total saldo')).toBeNull();
});
