'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

/**
 * Simpan `value` otomatis `delayMs` setelah berhenti berubah. `flush()` menyimpan seketika
 * (misalnya saat blur). Nilai awal dianggap sudah tersimpan. Perubahan yang belum tersimpan
 * juga disimpan saat komponen dilepas (pindah halaman).
 */
export function useAutosave<T>(
  value: T,
  save: (v: T) => Promise<{ ok: boolean }>,
  delayMs = 800,
): { status: AutosaveStatus; flush: () => void } {
  const [status, setStatus] = useState<AutosaveStatus>('idle');
  const latest = useRef(value);
  const saved = useRef(value);
  const saveFn = useRef(save);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    saveFn.current = save;
  });

  const run = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const v = latest.current;
    if (Object.is(v, saved.current)) return;
    const previous = saved.current;
    saved.current = v;
    setStatus('saving');
    try {
      const result = await saveFn.current(v);
      if (!result.ok) throw new Error('save failed');
      if (Object.is(latest.current, v)) setStatus('saved');
    } catch {
      // Kembalikan supaya simpan berikutnya (blur atau ketikan baru) mencoba lagi.
      if (Object.is(saved.current, v)) saved.current = previous;
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    latest.current = value;
    if (Object.is(value, saved.current)) return;
    timer.current = setTimeout(() => void run(), delayMs);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [value, delayMs, run]);

  // Pindah halaman sebelum jeda habis: tetap simpan.
  useEffect(() => () => void run(), [run]);

  const flush = useCallback(() => void run(), [run]);
  return { status, flush };
}

export const AUTOSAVE_LABEL: Record<AutosaveStatus, string> = {
  idle: '',
  saving: 'Menyimpan…',
  saved: 'Tersimpan',
  error: 'Gagal menyimpan',
};
