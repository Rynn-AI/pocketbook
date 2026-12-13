import { fetchAllPages } from '@/lib/fetch-all-pages';

it('mengambil semua halaman sampai halaman terakhir tidak penuh', async () => {
  const source = Array.from({ length: 2500 }, (_, i) => i);
  const fetchPage = vi.fn(async (from: number, to: number) => source.slice(from, to + 1));
  const all = await fetchAllPages(fetchPage, 1000);
  expect(all).toHaveLength(2500);
  expect(all[2499]).toBe(2499);
  expect(fetchPage.mock.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
});

it('sumber kosong → [] dengan satu panggilan', async () => {
  const fetchPage = vi.fn(async () => [] as number[]);
  expect(await fetchAllPages(fetchPage)).toEqual([]);
  expect(fetchPage).toHaveBeenCalledTimes(1);
});

it('pageSize default 1000', async () => {
  const fetchPage = vi.fn(async () => [] as number[]);
  await fetchAllPages(fetchPage);
  expect(fetchPage).toHaveBeenCalledWith(0, 999);
});
