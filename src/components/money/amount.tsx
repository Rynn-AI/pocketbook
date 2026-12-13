import { formatRupiah } from '@/lib/money/format';
import { cn } from '@/lib/utils';

function groupDigits(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Nominal Rupiah untuk tampilan besar: "Rp" kecil di atas, dan kelompok ".000" terakhir
 * diredupkan supaya angka yang penting cepat terbaca (Rp 1.245.000 → 1.245 menonjol).
 * Pembaca layar mendapat teks lengkap dari formatRupiah.
 */
export function Amount({ value, className }: { value: number; className?: string }) {
  const digits = groupDigits(Math.abs(value));
  const dimTail = digits.length > 4 && digits.endsWith('.000');
  const head = dimTail ? digits.slice(0, -4) : digits;

  return (
    <span className={cn('inline-flex items-baseline tabular-nums', className)}>
      <span className="sr-only">{formatRupiah(value)}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {value < 0 && <span>−</span>}
        <span className="mr-[0.15em] self-start pt-[0.18em] text-[0.42em] font-semibold tracking-normal opacity-70">
          Rp
        </span>
        <span>{head}</span>
        {dimTail && <span className="opacity-40">.000</span>}
      </span>
    </span>
  );
}
