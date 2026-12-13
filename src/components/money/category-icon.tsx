import {
  ArrowLeftRight,
  Briefcase,
  Bus,
  Clapperboard,
  Gift,
  GraduationCap,
  HandCoins,
  House,
  Receipt,
  Shapes,
  Shirt,
  ShoppingBag,
  Tag,
  UtensilsCrossed,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import { createElement } from 'react';
import type { TxKind } from '@/lib/money/types';
import { cn } from '@/lib/utils';

/** Ikon untuk kategori bawaan (dan beberapa nama umum). Kategori lain memakai ikon label. */
const BY_NAME: Record<string, LucideIcon> = {
  'makan & minum': UtensilsCrossed,
  makan: UtensilsCrossed,
  transport: Bus,
  transportasi: Bus,
  kos: House,
  kuliah: GraduationCap,
  'pulsa & internet': Wifi,
  belanja: ShoppingBag,
  hiburan: Clapperboard,
  'biaya admin': Receipt,
  lainnya: Shapes,
  'uang saku': HandCoins,
  kerja: Briefcase,
  hadiah: Gift,
  laundry: Shirt,
};

const TONE: Record<TxKind, string> = {
  expense: 'bg-expense/12 text-expense',
  income: 'bg-income/12 text-income',
  transfer: 'bg-transfer/12 text-transfer',
};

export function categoryIconFor(name: string | undefined, kind: TxKind): LucideIcon {
  if (kind === 'transfer') return ArrowLeftRight;
  return BY_NAME[(name ?? '').trim().toLowerCase()] ?? Tag;
}

/** Ikon kategori saja (tanpa ubin), misalnya di dalam tombol pilihan kategori. */
export function CategoryGlyph({ name, kind, className }: { name?: string; kind: TxKind; className?: string }) {
  return createElement(categoryIconFor(name, kind), { className, strokeWidth: 2.2, 'aria-hidden': true });
}

/** Ubin ikon berwarna sesuai jenis transaksi. */
export function CategoryIcon({
  name,
  kind,
  className,
}: {
  name?: string;
  kind: TxKind;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-xl', TONE[kind], className)}>
      <CategoryGlyph name={name} kind={kind} className="size-[1.15rem]" />
    </span>
  );
}
