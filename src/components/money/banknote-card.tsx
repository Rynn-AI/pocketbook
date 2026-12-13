import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Amount } from './amount';

export const FALLBACK_WALLET_COLOR = '#5b6b8c';

/** Latar kartu dari warna dompet, diredam ke arah "malam" supaya teks putih tetap terbaca. */
export function banknoteBackground(color: string | null): string {
  const c = color ?? FALLBACK_WALLET_COLOR;
  return [
    'linear-gradient(to top, rgb(0 0 0 / 0.38), transparent 62%)',
    `linear-gradient(135deg, color-mix(in oklab, ${c} 72%, #0e1424) 0%, color-mix(in oklab, ${c} 40%, #0e1424) 100%)`,
  ].join(', ');
}

/** Pola garis guilloche seperti di uang kertas. Dekorasi saja. */
export function Guilloche({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 bg-[url(/patterns/guilloche.svg)] bg-cover bg-center opacity-[0.22]',
        className,
      )}
    />
  );
}

/** Dompet sebagai kartu bergaya uang kertas Rupiah. Mengetuknya membuka riwayat dompet itu. */
export function BanknoteCard({
  href,
  name,
  groupName,
  balance,
  color,
  archived = false,
  className,
}: {
  href: string;
  name: string;
  groupName: string;
  balance: number;
  color: string | null;
  archived?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'relative isolate flex aspect-[1.62] flex-col justify-between overflow-hidden rounded-[1.35rem] p-4 text-white shadow-[0_18px_40px_-22px_rgb(0_0_0/0.9)] ring-1 ring-white/12 transition-transform outline-none active:scale-[0.98] focus-visible:ring-3 focus-visible:ring-ring',
        archived && 'opacity-70',
        className,
      )}
      style={{ background: banknoteBackground(color) }}
    >
      <Guilloche className="-z-10" />
      <span className="flex items-start justify-between gap-2 text-xs font-medium text-white/75">
        <span className="truncate">{groupName}</span>
        {archived && <span className="shrink-0 rounded-full bg-black/30 px-2 py-0.5">Diarsipkan</span>}
      </span>
      <span className="space-y-0.5">
        <span className="block truncate text-sm font-semibold">{name}</span>
        <Amount value={balance} className="text-[1.65rem] leading-none font-extrabold tracking-[-0.02em]" />
      </span>
    </Link>
  );
}
