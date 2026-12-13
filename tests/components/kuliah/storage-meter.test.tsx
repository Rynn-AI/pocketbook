import { render, screen } from '@testing-library/react';
import { StorageMeter } from '@/components/kuliah/storage-meter';

const MB = 1024 ** 2;
const WARNING = 'Penyimpanan hampir penuh. Hapus foto atau dokumen yang tidak perlu.';

it('menampilkan pemakaian dari 1 GB', () => {
  render(<StorageMeter usedBytes={100 * MB} />);
  expect(screen.getByText('Terpakai 100 MB dari 1 GB')).toBeInTheDocument();
  expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', String(100 * MB));
  expect(screen.queryByText(WARNING)).toBeNull();
});

it('80% ke atas → peringatan', () => {
  render(<StorageMeter usedBytes={900 * MB} />);
  expect(screen.getByText(WARNING)).toBeInTheDocument();
});
