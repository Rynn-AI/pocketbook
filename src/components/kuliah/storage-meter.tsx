import { formatBytes, storageStatus } from '@/lib/kuliah/storage';
import { cn } from '@/lib/utils';

/** "Terpakai X dari 1 GB" dengan bilah, plus peringatan mulai 80%. */
export function StorageMeter({ usedBytes }: { usedBytes: number }) {
  const s = storageStatus(usedBytes);
  const label = `Terpakai ${formatBytes(s.usedBytes)} dari ${formatBytes(s.limitBytes)}`;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium tabular-nums">{label}</p>
      <div
        role="meter"
        aria-label="Penyimpanan terpakai"
        aria-valuemin={0}
        aria-valuemax={s.limitBytes}
        aria-valuenow={s.usedBytes}
        aria-valuetext={label}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn('h-full rounded-full', s.warn ? 'bg-destructive' : 'bg-primary')}
          style={{ width: `${Math.min(100, s.ratio * 100)}%` }}
        />
      </div>
      {s.warn && (
        <p className="text-sm font-medium text-destructive">
          Penyimpanan hampir penuh. Hapus foto atau dokumen yang tidak perlu.
        </p>
      )}
    </div>
  );
}
