import { LogoMark } from '@/components/logo-mark';
import { cn } from '@/lib/utils';

/** Logo Pocketbook plus tulisan Pocketbook. */
export function Brand({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={size === 'lg' ? 'size-12' : 'size-8'} />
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
