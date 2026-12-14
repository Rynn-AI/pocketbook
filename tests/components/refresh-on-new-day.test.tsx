import { fireEvent, render } from '@testing-library/react';
import { RefreshOnNewDay } from '@/components/refresh-on-new-day';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

let visibility: DocumentVisibilityState = 'visible';
Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });

const showPage = () => {
  visibility = 'visible';
  fireEvent(document, new Event('visibilitychange'));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T15:00:00Z')); // 22.00 WIB
  refresh.mockClear();
  visibility = 'visible';
});
afterEach(() => vi.useRealTimers());

it('dibuka lagi esok pagi → halaman disegarkan sekali', () => {
  render(<RefreshOnNewDay />);
  vi.setSystemTime(new Date('2026-12-15T00:00:00Z')); // 07.00 WIB besoknya
  showPage();
  expect(refresh).toHaveBeenCalledTimes(1);
  showPage();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('masih malam yang sama → tidak disegarkan', () => {
  render(<RefreshOnNewDay />);
  vi.setSystemTime(new Date('2026-12-14T16:00:00Z')); // 23.00 WIB
  showPage();
  expect(refresh).not.toHaveBeenCalled();
});

it('pergantian sapaan di hari yang sama (pagi → siang) → disegarkan', () => {
  vi.setSystemTime(new Date('2026-12-14T03:00:00Z')); // 10.00 WIB
  render(<RefreshOnNewDay />);
  vi.setSystemTime(new Date('2026-12-14T05:00:00Z')); // 12.00 WIB
  showPage();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('saat halaman tersembunyi tidak menyegarkan', () => {
  render(<RefreshOnNewDay />);
  vi.setSystemTime(new Date('2026-12-15T00:00:00Z'));
  visibility = 'hidden';
  fireEvent(document, new Event('visibilitychange'));
  expect(refresh).not.toHaveBeenCalled();
});

it('kembali lewat back/forward cache (pageshow) → disegarkan', () => {
  render(<RefreshOnNewDay />);
  vi.setSystemTime(new Date('2026-12-15T00:00:00Z'));
  fireEvent(window, new Event('pageshow'));
  expect(refresh).toHaveBeenCalledTimes(1);
});
