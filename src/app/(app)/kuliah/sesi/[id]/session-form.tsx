'use client';

import { Ban, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FormError } from '@/components/form-error';
import { NotesEditor } from '@/components/kuliah/notes-editor';
import { AUTOSAVE_LABEL, useAutosave } from '@/components/kuliah/use-autosave';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAction } from '@/components/use-action';
import type { ActionResult } from '@/lib/action-result';
import { refreshAfterContentSave, saveSessionContent, setSessionCancelled, updateSession } from '@/lib/kuliah/actions';
import { normalizeTime } from '@/lib/kuliah/time';
import type { ClassSessionRow } from '@/lib/kuliah/types';
import { cn } from '@/lib/utils';

/**
 * Topik dan catatan. Keduanya disimpan lewat satu action yang menulis kedua kolom,
 * jadi setiap simpan selalu membawa nilai terbaru yang lain.
 */
export function SessionContent({
  sessionId,
  initialTopic,
  initialNotes,
}: {
  sessionId: string;
  initialTopic: string;
  initialNotes: string;
}) {
  const id = useId();
  const [topic, setTopic] = useState(initialTopic);
  const topicRef = useRef(initialTopic);
  const notesRef = useRef(initialNotes);
  const savedSinceRefresh = useRef(false);
  const lastSave = useRef<Promise<unknown>>(Promise.resolve());

  /** Catat setiap simpan supaya penyegaran menunggu simpan yang sedang berjalan. */
  const track = useCallback((p: Promise<ActionResult>) => {
    const tracked = p.then((r) => {
      if (r.ok) savedSinceRefresh.current = true;
      return r;
    });
    lastSave.current = tracked.catch(() => undefined);
    return tracked;
  }, []);

  /** Setelah ada yang tersimpan: segarkan sekali saat pengguna pergi (blur keluar area / halaman ditutup). */
  const refreshIfSaved = useCallback(() => {
    // Microtask: biarkan flush milik autosave (blur/cleanup anak) memulai simpannya dulu.
    queueMicrotask(() => {
      void lastSave.current.then(() => {
        if (!savedSinceRefresh.current) return;
        savedSinceRefresh.current = false;
        void refreshAfterContentSave();
      });
    });
  }, []);

  useEffect(() => () => refreshIfSaved(), [refreshIfSaved]);

  const topicSave = useAutosave(topic, (t: string) => track(saveSessionContent(sessionId, { topic: t, notes: notesRef.current })));

  return (
    <div
      className="space-y-6"
      onBlur={(e) => {
        // Pindah antara topik dan catatan bukan "pergi".
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) refreshIfSaved();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-topic`}>Topik / materi</Label>
        <Input
          id={`${id}-topic`}
          value={topic}
          maxLength={120}
          placeholder="Misalnya: Rekursi dan backtracking"
          onChange={(e) => {
            topicRef.current = e.target.value;
            setTopic(e.target.value);
          }}
          onBlur={topicSave.flush}
        />
        <p
          role="status"
          aria-live="polite"
          className={cn('h-5 text-sm', topicSave.status === 'error' ? 'text-destructive' : 'text-muted-foreground')}
        >
          {AUTOSAVE_LABEL[topicSave.status]}
        </p>
      </div>
      <NotesEditor
        initial={initialNotes}
        onSave={(notes) => {
          notesRef.current = notes;
          return track(saveSessionContent(sessionId, { topic: topicRef.current, notes }));
        }}
      />
    </div>
  );
}

/** Geser satu sesi (tanggal/jam/ruangan/nomor) dan batalkan atau aktifkan lagi. */
export function SessionScheduleForm({ session }: { session: ClassSessionRow }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({
    number: String(session.number),
    occursOn: session.occurs_on,
    startTime: normalizeTime(session.start_time),
    endTime: normalizeTime(session.end_time),
    location: session.location ?? '',
  });
  const save = useAction();
  const cancel = useAction();
  const cancelled = session.status === 'cancelled';
  const set = (patch: Partial<typeof v>) => setV((x) => ({ ...x, ...patch }));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          Ubah jadwal sesi ini
        </Button>
        <Button
          type="button"
          variant={cancelled ? 'secondary' : 'destructive'}
          disabled={cancel.pending}
          onClick={() => cancel.run(() => setSessionCancelled(session.id, !cancelled))}
        >
          {cancelled ? <RotateCcw aria-hidden="true" /> : <Ban aria-hidden="true" />}
          {cancelled ? 'Aktifkan lagi' : 'Batalkan sesi'}
        </Button>
      </div>
      <FormError message={cancel.error} />

      {open && (
        <form
          className="surface grid grid-cols-2 gap-3 p-4 sm:grid-cols-[5rem_1fr_1fr_1fr]"
          onSubmit={(e) => {
            e.preventDefault();
            save.run(
              () =>
                updateSession(session.id, {
                  number: Number(v.number),
                  occursOn: v.occursOn,
                  startTime: v.startTime,
                  endTime: v.endTime,
                  location: v.location,
                }),
              () => setOpen(false),
            );
          }}
        >
          <p className="col-span-2 text-sm text-muted-foreground sm:col-span-4">
            Sesi yang diubah di sini tidak akan diganti saat jadwal mingguan berubah.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-num`}>Nomor</Label>
            <Input
              id={`${id}-num`}
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={v.number}
              onChange={(e) => set({ number: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-date`}>Tanggal</Label>
            <Input id={`${id}-date`} type="date" value={v.occursOn} onChange={(e) => set({ occursOn: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-start`}>Mulai</Label>
            <Input id={`${id}-start`} type="time" value={v.startTime} onChange={(e) => set({ startTime: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-end`}>Selesai</Label>
            <Input id={`${id}-end`} type="time" value={v.endTime} onChange={(e) => set({ endTime: e.target.value })} required />
          </div>
          <div className="col-span-2 space-y-1.5 sm:col-span-3">
            <Label htmlFor={`${id}-loc`}>Ruangan</Label>
            <Input id={`${id}-loc`} value={v.location} maxLength={60} onChange={(e) => set({ location: e.target.value })} />
          </div>
          <div className="col-span-2 flex items-end sm:col-span-1">
            <Button type="submit" disabled={save.pending} className="w-full">
              Simpan
            </Button>
          </div>
          <div className="col-span-2 sm:col-span-4">
            <FormError message={save.error} />
          </div>
        </form>
      )}
    </div>
  );
}
