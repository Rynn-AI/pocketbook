import { cn } from '@/lib/utils';

/** Logo Pocketbook (buku di saku dengan P tersembunyi). Sama dengan public/icons/logo.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="171 171 1705 1705" aria-hidden="true" focusable="false" className={cn('shrink-0', className)}>
      <rect x="171" y="171" width="1705" height="1705" rx="340" fill="#107669" />
      <circle cx="1336" cy="1110" r="85" fill="#f8ca15" />
      <path d="M900 1109 H1449 V1426 A108 108 0 0 1 1341 1534 H900 Z" fill="#f4a00c" />
      <path d="M640 513 H690 V1534 H640 A42 42 0 0 1 598 1492 V555 A42 42 0 0 1 640 513 Z" fill="#165d59" />
      <path
        d="M684 513 H1137 A255 255 0 0 1 1137 1023 H980 A42 42 0 0 0 938 1065 V1494 A40 40 0 0 1 898 1534 H684 Z"
        fill="#fdeec5"
      />
    </svg>
  );
}
