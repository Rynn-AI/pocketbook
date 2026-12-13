/**
 * Supabase mengembalikan maksimal 1000 baris per query. Fungsi ini mengambil
 * halaman demi halaman (range inklusif `from`..`to`) sampai halaman terakhir
 * berisi kurang dari `pageSize` baris, supaya saldo tidak salah diam-diam.
 */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
  pageSize = 1000,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const page = await fetchPage(from, from + pageSize - 1);
    all.push(...page);
    if (page.length < pageSize) return all;
  }
}
