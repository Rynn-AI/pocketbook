import { cn } from '@/lib/utils';

/** <select> bawaan browser: paling cepat dan nyaman di HP. */
export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-11 w-full rounded-xl border border-input bg-white/[0.04] px-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 md:text-sm [&>option]:bg-popover',
        className,
      )}
      {...props}
    />
  );
}
