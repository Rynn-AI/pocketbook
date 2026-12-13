'use client';

import { Bold, Heading2, List } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AUTOSAVE_LABEL, useAutosave } from './use-autosave';

const ALLOWED = ['p', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'br'];

/** Catatan sesi (markdown sederhana) yang tersimpan otomatis. */
export function NotesEditor({
  initial,
  onSave,
}: {
  initial: string;
  onSave: (notes: string) => Promise<{ ok: boolean }>;
}) {
  const id = useId();
  const [notes, setNotes] = useState(initial);
  const [mode, setMode] = useState<'tulis' | 'lihat'>('tulis');
  const box = useRef<HTMLTextAreaElement>(null);
  const { status, flush } = useAutosave(notes, onSave);

  /** Ganti teks lalu kembalikan kursor/pilihan ke posisi baru. */
  function apply(next: string, selStart: number, selEnd: number) {
    setNotes(next);
    const el = box.current;
    if (el) {
      el.value = next;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    }
  }

  function prefixLine(prefix: string) {
    const el = box.current;
    if (!el) return;
    const value = el.value;
    const start = el.selectionStart;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    apply(value.slice(0, lineStart) + prefix + value.slice(lineStart), start + prefix.length, el.selectionEnd + prefix.length);
  }

  function bold() {
    const el = box.current;
    if (!el) return;
    const { value, selectionStart: s, selectionEnd: e } = el;
    const picked = value.slice(s, e) || 'teks tebal';
    apply(`${value.slice(0, s)}**${picked}**${value.slice(e)}`, s + 2, s + 2 + picked.length);
  }

  const toolClass = 'h-9 px-2.5';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-notes`} className="text-sm font-medium">
          Catatan
        </label>
        <div className="flex rounded-xl border border-border bg-card/60 p-0.5" role="group" aria-label="Mode catatan">
          {(['tulis', 'lihat'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                if (m === 'lihat') flush();
                setMode(m);
              }}
              className={cn(
                'h-8 rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {m === 'tulis' ? 'Tulis' : 'Lihat'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'tulis' ? (
        <>
          <div className="flex gap-1" role="toolbar" aria-label="Format catatan">
            <Button type="button" variant="ghost" size="sm" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={() => prefixLine('## ')}>
              <Heading2 aria-hidden="true" />
              Judul
            </Button>
            <Button type="button" variant="ghost" size="sm" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={() => prefixLine('- ')}>
              <List aria-hidden="true" />
              Daftar
            </Button>
            <Button type="button" variant="ghost" size="sm" className={toolClass} onMouseDown={(e) => e.preventDefault()} onClick={bold}>
              <Bold aria-hidden="true" />
              Tebal
            </Button>
          </div>
          <textarea
            ref={box}
            id={`${id}-notes`}
            value={notes}
            maxLength={20000}
            rows={12}
            placeholder="Rangkuman materi, poin penting, tugas…"
            onChange={(e) => setNotes(e.target.value)}
            onBlur={flush}
            className="min-h-64 w-full rounded-xl border border-input bg-card px-3.5 py-3 text-base leading-relaxed outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          />
        </>
      ) : (
        <div className="markdown surface min-h-64 space-y-3 p-4 text-[0.95rem] leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
          {notes.trim() ? (
            <ReactMarkdown allowedElements={ALLOWED} unwrapDisallowed>
              {notes}
            </ReactMarkdown>
          ) : (
            <p className="text-muted-foreground">Belum ada catatan.</p>
          )}
        </div>
      )}

      <p role="status" aria-live="polite" className={cn('h-5 text-sm', status === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
        {AUTOSAVE_LABEL[status]}
      </p>
    </div>
  );
}
