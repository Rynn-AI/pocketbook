import { formatRupiah } from '@/lib/money/format';
import { cn } from '@/lib/utils';

function groupDigits(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

// Jendela setinggi satu digit; isi digit adalah kolom 0–9 yang digeser ke angkanya (lihat .digit-roll).
const WINDOW = 'block h-[1em] overflow-hidden leading-[1em]';
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * Karakter angka yang bergulir naik dari 0 ke digitnya saat tampil (animasi CSS, jadi sudah
 * benar sejak HTML dari server). `start`: urutan digit pertama, untuk jeda bergiliran.
 */
function RollingChars({ text, start = 0 }: { text: string; start?: number }) {
  let index = start;
  return (
    <span className="inline-flex">
      {[...text].map((ch, k) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={k} className={WINDOW}>
              {ch}
            </span>
          );
        }
        const i = index++;
        return (
          // Kunci ikut digitnya: digit yang berubah dipasang ulang dan bergulir lagi.
          <span key={`${k}:${ch}`} className={WINDOW}>
            <span className="digit-roll flex flex-col" style={{ '--d': ch, '--i': i } as React.CSSProperties}>
              {DIGITS.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}


/**
 * Nominal Rupiah untuk tampilan besar: "Rp" kecil di atas, dan kelompok ".000" terakhir
 * diredupkan supaya angka yang penting cepat terbaca (Rp 1.245.000 → 1.245 menonjol).
 * Pembaca layar mendapat teks lengkap dari formatRupiah. `roll`: digit bergulir naik saat tampil (Total saldo).
 */
export function Amount({ value, className, roll = false }: { value: number; className?: string; roll?: boolean }) {
  const digits = groupDigits(Math.abs(value));
  const dimTail = digits.length > 4 && digits.endsWith('.000');
  const head = dimTail ? digits.slice(0, -4) : digits;

  return (
    <span className={cn('inline-flex items-baseline tabular-nums', className)}>
      <span className="sr-only">{formatRupiah(value)}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {value < 0 && (roll ? <RollingChars text="−" /> : <span>−</span>)}
        <span className="mr-[0.15em] self-start pt-[0.18em] text-[0.42em] font-semibold tracking-normal opacity-70">
          Rp
        </span>
        {roll ? <RollingChars text={head} /> : <span>{head}</span>}
        {dimTail && (
          <span className="opacity-40">
            {roll ? <RollingChars text=".000" start={head.replace(/\D/g, '').length} /> : '.000'}
          </span>
        )}
      </span>
    </span>
  );
}
