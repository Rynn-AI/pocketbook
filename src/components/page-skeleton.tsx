/** Kerangka abu-abu selagi data halaman dimuat. */
export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Memuat">
      <div className="h-8 w-40 rounded-lg bg-muted" />
      <div className="h-28 rounded-xl bg-muted" />
      <div className="h-48 rounded-xl bg-muted" />
    </div>
  );
}
