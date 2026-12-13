import { cn } from '@/lib/utils';

/** Logo: koin kuning dengan huruf P, plus tulisan Pocketbook. */
export function Brand({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'grid place-items-center rounded-full bg-primary font-extrabold text-primary-foreground shadow-[inset_0_0_0_2px_rgb(0_0_0/0.14),inset_0_-4px_6px_rgb(0_0_0/0.14)]',
          size === 'lg' ? 'size-12 text-xl' : 'size-8 text-sm',
        )}
      >
        P
      </span>
      <span
        className={cn(
          'font-extrabold tracking-[-0.03em]',
          size === 'lg' ? 'text-[2.5rem] leading-none' : 'text-lg',
        )}
      >
        Pocketbook
      </span>
    </span>
  );
}
