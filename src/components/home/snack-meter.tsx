import { formatRupiah } from '@/lib/money/format';
import type { SnackProgress } from '@/lib/money/snack-limit';
import { cn } from '@/lib/utils';

const BAR: Record<SnackProgress['state'], string> = {
  ok: 'bg-ring',
  warn: 'bg-warning',
  over: 'bg-destructive',
};

/** Pemakaian batas jajan bulan ini: sisa (atau lewat berapa), batang, dan jatah per hari. */
export function SnackMeter({ progress }: { progress: SnackProgress }) {
  const { limit, spent, remaining, ratio, state, perDay } = progress;
  const used = `${formatRupiah(spent)} dari ${formatRupiah(limit)}`;
  const over = state === 'over';
  const left = formatRupiah(Math.abs(remaining));

  return (
    <div className="surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-sm font-medium text-muted-foreground">Jajan bulan ini</p>
        <p className={cn('text-sm', over && 'font-semibold text-destructive')}>
          {over ? 'Lewat' : 'sisa'} <span className="text-lg font-bold tabular-nums">{left}</span>
        </p>
      </div>
      <div
        role="meter"
        aria-label="Jajan bulan ini"
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(spent, limit)}
        aria-valuetext={`${used}, ${over ? 'lewat' : 'sisa'} ${left}`}
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn('h-full rounded-full', BAR[state])} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground tabular-nums">
        {used}
        {perDay !== null && (
          <>
            {' · '}
            <span className="whitespace-nowrap">± {formatRupiah(perDay)}/hari</span>
          </>
        )}
      </p>
    </div>
  );
}
