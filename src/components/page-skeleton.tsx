/** Kerangka selagi data halaman dimuat. */
export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6 motion-reduce:animate-none" aria-busy="true" aria-label="Memuat">
      <div className="space-y-3">
        <div className="h-4 w-24 rounded-full bg-foreground/8" />
        <div className="h-10 w-56 rounded-xl bg-foreground/8" />
      </div>
      <div className="flex gap-3 overflow-hidden">
        <div className="aspect-[1.62] w-[78%] shrink-0 rounded-[1.35rem] bg-foreground/8 sm:w-64" />
        <div className="aspect-[1.62] w-[78%] shrink-0 rounded-[1.35rem] bg-foreground/5 sm:w-64" />
      </div>
      <div className="h-56 rounded-3xl bg-foreground/5" />
    </div>
  );
}
