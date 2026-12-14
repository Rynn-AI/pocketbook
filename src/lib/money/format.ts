/** Kelompokkan ribuan dengan titik, tanpa bergantung pada locale Intl. */
function groupThousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Isi awal field nominal: 25000 → "25.000" (tanpa "Rp"). */
export function formatAmountField(amount: number): string {
  return groupThousands(Math.abs(Math.trunc(amount)));
}

/** 15000 → "Rp 15.000", -25000 → "-Rp 25.000". Spasi biasa setelah "Rp". */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${groupThousands(Math.abs(Math.trunc(amount)))}`;
}

/** Nominal singkat untuk label: 15000 → "15rb", 1500 → "1,5rb", 1250000 → "1,25jt". */
export function formatShortRupiah(amount: number): string {
  const n = Math.abs(Math.trunc(amount));
  const short = (v: number, digits: number) => String(Number(v.toFixed(digits))).replace('.', ',');
  // 999.950 ke atas dibulatkan ke juta, supaya tidak tertulis "1000rb".
  if (n >= 999_950) return `${short(n / 1_000_000, 2)}jt`;
  if (n >= 1000) return `${short(n / 1000, 1)}rb`;
  return String(n);
}

const PLAIN_DIGITS = /^\d+$/;
// Ribuan dengan pemisah yang konsisten: 15.000, 2.500.000, 15,000.
const GROUPED = /^\d{1,3}([.,])\d{3}(?:\1\d{3})*$/;

/**
 * Membaca nominal yang diketik orang Indonesia.
 * "15.000", "Rp 15.000", "rp15.000", "15,000" → 15000.
 * Desimal, negatif, nol, singkatan ("15rb"), dan pengelompokan salah → null.
 */
export function parseRupiahInput(input: string): number | null {
  const s = input.trim().replace(/^rp\s*/i, '');
  if (!PLAIN_DIGITS.test(s) && !GROUPED.test(s)) return null;
  const n = Number(s.replace(/[.,]/g, ''));
  if (!Number.isSafeInteger(n) || n <= 0) return null;
  return n;
}

/**
 * Saldo awal dompet: seperti parseRupiahInput, tetapi kosong/"0" → 0 dan
 * boleh negatif dengan tanda "-" di depan (misalnya "-25.000", "- Rp 1.000").
 */
export function parseBalanceInput(input: string): number | null {
  let s = input.trim();
  if (s === '' || s === '0') return 0;
  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1);
  }
  const n = parseRupiahInput(s);
  return n === null ? null : sign * n;
}
