import Link from 'next/link';
import { formatRupiah } from '@/lib/money/format';
import type { TxRow } from '@/lib/money/types';
import { cn } from '@/lib/utils';

export interface TxLookups {
  walletNames: Record<string, string>;
  categoryNames: Record<string, string>;
}

export function txLabel(t: TxRow, { walletNames, categoryNames }: TxLookups): string {
  if (t.kind === 'transfer') {
    return `Transfer ${walletNames[t.wallet_id] ?? '?'} → ${walletNames[t.to_wallet_id ?? ''] ?? '?'}`;
  }
  return categoryNames[t.category_id ?? ''] ?? 'Tanpa kategori';
}

/** Satu baris transaksi. Mengetuknya membuka halaman edit (biaya admin → transfer induknya). */
export function TxItem({
  tx,
  lookups,
  isFee = false,
  showWallet = true,
}: {
  tx: TxRow;
  lookups: TxLookups;
  isFee?: boolean;
  showWallet?: boolean;
}) {
  const href = `/uang/transaksi/${tx.parent_transfer_id ?? tx.id}`;
  const sign = tx.kind === 'income' ? '+' : tx.kind === 'expense' ? '−' : '';
  const sub = [showWallet && tx.kind !== 'transfer' ? lookups.walletNames[tx.wallet_id] : null, tx.note]
    .filter(Boolean)
    .join(' · ');

  return (
    <li>
      <Link
        href={href}
        className={cn('flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted', isFee && 'pl-8 text-sm')}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate">{isFee ? `↳ ${txLabel(tx, lookups)}` : txLabel(tx, lookups)}</span>
          {sub && <span className="block truncate text-xs text-muted-foreground">{sub}</span>}
        </span>
        <span
          className={cn(
            'shrink-0 font-medium tabular-nums',
            tx.kind === 'income' && 'text-emerald-600 dark:text-emerald-400',
            tx.kind === 'expense' && 'text-red-600 dark:text-red-400',
            tx.kind === 'transfer' && 'text-muted-foreground',
          )}
        >
          {sign}
          {formatRupiah(tx.amount)}
        </span>
      </Link>
    </li>
  );
}

export function lookupsFrom(
  wallets: { id: string; name: string }[],
  categories: { id: string; name: string }[],
): TxLookups {
  return {
    walletNames: Object.fromEntries(wallets.map((w) => [w.id, w.name])),
    categoryNames: Object.fromEntries(categories.map((c) => [c.id, c.name])),
  };
}
