'use client';

import { useCallback, useRef, useState, useTransition } from 'react';
import type { ActionResult } from '@/lib/money/actions';

/**
 * Menjalankan server action sekali pada satu waktu dan menyimpan pesan error-nya.
 * Panggilan kedua selama yang pertama belum selesai diabaikan (anti ketuk dua kali).
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const run = useCallback((action: () => Promise<ActionResult>, onSuccess?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onSuccess?.();
        else setError(result.error);
      } catch {
        setError('Gagal menyimpan, coba lagi.');
      } finally {
        busy.current = false;
      }
    });
  }, []);

  return { run, pending, error, setError };
}
