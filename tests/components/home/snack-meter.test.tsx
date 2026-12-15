import { render, screen } from '@testing-library/react';
import { SnackMeter } from '@/components/home/snack-meter';
import type { SnackProgress } from '@/lib/money/snack-limit';

const ok: SnackProgress = { limit: 800_000, spent: 480_000, remaining: 320_000, ratio: 0.6, state: 'ok', perDay: 18_000 };
const over: SnackProgress = { limit: 800_000, spent: 840_000, remaining: -40_000, ratio: 1.05, state: 'over', perDay: null };
const meter = () => screen.getByRole('meter', { name: 'Jajan bulan ini' });

it('menampilkan sisa, pemakaian, dan jatah per hari', () => {
  const { container } = render(<SnackMeter progress={ok} />);
  expect(screen.getByText('Jajan bulan ini')).toBeInTheDocument();
  expect(container).toHaveTextContent('sisa Rp 320.000');
  expect(container).toHaveTextContent('Rp 480.000 dari Rp 800.000 · ± Rp 18.000/hari');
  expect(meter()).toHaveAttribute('aria-valuenow', '480000');
  expect(meter()).toHaveAttribute('aria-valuemax', '800000');
  expect(meter()).toHaveAttribute('aria-valuetext', 'Rp 480.000 dari Rp 800.000, sisa Rp 320.000');
  expect(meter().firstElementChild).toHaveStyle({ width: '60%' });
});

it('tanpa jatah per hari → tidak ada "/hari"', () => {
  const { container } = render(<SnackMeter progress={{ ...ok, perDay: null }} />);
  expect(container).not.toHaveTextContent('/hari');
});

it('habis tepat di batas → "sisa Rp 0", bukan "Lewat"', () => {
  const { container } = render(
    <SnackMeter progress={{ ...ok, spent: 800_000, remaining: 0, ratio: 1, state: 'warn', perDay: null }} />,
  );
  expect(container).toHaveTextContent('sisa Rp 0');
  expect(container).not.toHaveTextContent('Lewat');
});

it('lewat batas: tertulis "Lewat", batang penuh, dan nilai meter tidak melebihi maksimum', () => {
  const { container } = render(<SnackMeter progress={over} />);
  expect(container).toHaveTextContent('Lewat Rp 40.000');
  expect(container).not.toHaveTextContent('sisa');
  expect(container).toHaveTextContent('Rp 840.000 dari Rp 800.000');
  expect(meter()).toHaveAttribute('aria-valuenow', '800000');
  expect(meter()).toHaveAttribute('aria-valuetext', 'Rp 840.000 dari Rp 800.000, lewat Rp 40.000');
  expect(meter().firstElementChild).toHaveStyle({ width: '100%' });
});
