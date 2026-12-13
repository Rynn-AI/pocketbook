/** Kelompokkan ribuan dengan titik, tanpa bergantung pada locale Intl. */
function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** 15000 → "Rp 15.000", -25000 → "-Rp 25.000". Spasi biasa setelah "Rp". */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${groupThousands(Math.abs(Math.trunc(amount)))}`;
}
