import Link from 'next/link';
import { formatRupiah } from '@/lib/money/format';
import type { TxRow } from '@/lib/money/types';
import { cn } from '@/lib/utils';
import { FALLBACK_WALLET_COLOR } from './banknote-card';
import { CategoryIcon } from './category-icon';

export interface TxLookups {
  walletNames: Record<string, string>;
  walletColors: Record<string, string | null>;
  categoryNames: Record<string, string>;
}

export function txLabel(t: TxRow, { walletNames, categoryNames }: Pick<TxLookups, 'walletNames' | 'categoryNames'>): string {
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
  const walletName = showWallet && tx.kind !== 'transfer' ? lookups.walletNames[tx.wallet_id] : undefined;
  const label = txLabel(tx, lookups);

  return (
    <li>
      <Link
        href={href}
        className={cn(
          'flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors outline-none hover:bg-foreground/[0.05] focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-foreground/[0.08]',
          isFee && 'min-h-11 py-1.5 pl-8',
        )}
      >
        <CategoryIcon
          name={lookups.categoryNames[tx.category_id ?? '']}
          kind={tx.kind}
          className={cn(isFee && 'size-7 rounded-lg [&_svg]:size-3.5')}
        />
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate font-medium', isFee && 'text-sm text-muted-foreground')}>{label}</span>
          {(walletName || tx.note) && (
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              {walletName && (
                <span className="flex shrink-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: lookups.walletColors[tx.wallet_id] ?? FALLBACK_WALLET_COLOR }}
                  />
                  {walletName}
                </span>
              )}
              {tx.note && <span className="truncate italic">“{tx.note}”</span>}
            </span>
          )}
        </span>
        <span
          className={cn(
            'shrink-0 font-semibold tabular-nums',
            tx.kind === 'income' && 'text-income',
            tx.kind === 'expense' && 'text-expense',
            tx.kind === 'transfer' && 'text-transfer',
            isFee && 'text-sm font-medium',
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
  wallets: { id: string; name: string; color?: string | null }[],
  categories: { id: string; name: string }[],
): TxLookups {
  return {
    walletNames: Object.fromEntries(wallets.map((w) => [w.id, w.name])),
    walletColors: Object.fromEntries(wallets.map((w) => [w.id, w.color ?? null])),
    categoryNames: Object.fromEntries(categories.map((c) => [c.id, c.name])),
  };
}
