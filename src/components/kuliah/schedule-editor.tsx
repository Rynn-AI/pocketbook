'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useId, useState, useTransition } from 'react';
import { FormError } from '@/components/form-error';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { scheduleListSchema, type ScheduleListValue } from '@/lib/kuliah/schemas';
import { WEEKDAYS, normalizeTime } from '@/lib/kuliah/time';
import type { ScheduleRow } from '@/lib/kuliah/types';

type SaveResult = { ok: true; created: number; removed: number } | { ok: false; error: string };

type RowField = {
  key: number;
  id?: string;
  weekday: number;
  startTime: string;
  endTime: string;
  location: string;
  classCode: string;
};

// Kunci baris lokal untuk React (bukan id database).
let lastRowKey = 0;
const newRowKey = () => ++lastRowKey;

function fromServer(list: ScheduleRow[]): RowField[] {
  return list.map((s) => ({
    key: newRowKey(),
    id: s.id,
    weekday: s.weekday,
    startTime: normalizeTime(s.start_time),
    endTime: normalizeTime(s.end_time),
    location: s.location ?? '',
    classCode: s.class_code ?? '',
  }));
}

function successMessage(created: number, removed: number): string {
  let msg = 'Jadwal disimpan.';
  if (created > 0) msg += ` ${created} sesi baru dibuat.`;
  if (removed > 0) msg += ` ${removed} sesi akan datang dihapus.`;
  return msg;
}

/** Editor jadwal mingguan satu mata kuliah. Menyimpan semua baris sekaligus. */
export function ScheduleEditor({
  initial,
  onSave,
}: {
  initial: ScheduleRow[];
  onSave: (rows: ScheduleListValue) => Promise<SaveResult>;
}) {
  const id = useId();
  const [rows, setRows] = useState<RowField[]>(() => fromServer(initial));
  // Setelah simpan, server mengirim jadwal terbaru (baris baru kini punya id). Ganti baris lokal
  // tanpa memasang ulang komponen, supaya pesan sukses tetap tampil dan simpan berikutnya
  // mengubah jadwal yang sama, bukan menghapus lalu membuatnya lagi.
  const serverKey = initial.map((s) => [s.id, s.weekday, s.start_time, s.end_time, s.location, s.class_code].join(',')).join('|');
  const [seenServerKey, setSeenServerKey] = useState(serverKey);
  if (serverKey !== seenServerKey) {
    setSeenServerKey(serverKey);
    setRows(fromServer(initial));
  }
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const setRow = (key: number, patch: Partial<RowField>) => {
    setNotice(null);
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  };

  function save() {
    setError(null);
    setNotice(null);
    const parsed = scheduleListSchema.safeParse(
      rows.map((r) => ({
        id: r.id,
        weekday: r.weekday,
        startTime: r.startTime,
        endTime: r.endTime,
        location: r.location,
        classCode: r.classCode,
      })),
    );
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Jadwal tidak valid');
      return;
    }
    startTransition(async () => {
      try {
        const result = await onSave(parsed.data);
        if (result.ok) setNotice(successMessage(result.created, result.removed));
        else setError(result.error);
      } catch {
        setError('Gagal menyimpan, coba lagi.');
      }
    });
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending) save();
      }}
    >
      {rows.length === 0 && <p className="text-sm text-muted-foreground">Belum ada jadwal mingguan.</p>}
      <ul className="space-y-3">
        {rows.map((r) => {
          const f = `${id}-${r.key}`;
          return (
            <li key={r.key} className="surface grid grid-cols-2 gap-3 p-3 sm:grid-cols-[1.2fr_1fr_1fr]">
              <div className="col-span-2 space-y-1.5 sm:col-span-1">
                <Label htmlFor={`${f}-day`}>Hari</Label>
                <NativeSelect id={`${f}-day`} value={r.weekday} onChange={(e) => setRow(r.key, { weekday: Number(e.target.value) })}>
                  {WEEKDAYS.map((day, i) => (
                    <option key={day} value={i + 1}>
                      {day}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${f}-start`}>Mulai</Label>
                <Input
                  id={`${f}-start`}
                  type="time"
                  value={r.startTime}
                  onChange={(e) => setRow(r.key, { startTime: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${f}-end`}>Selesai</Label>
                <Input
                  id={`${f}-end`}
                  type="time"
                  value={r.endTime}
                  onChange={(e) => setRow(r.key, { endTime: e.target.value })}
                  required
                />
              </div>
              <div className="col-span-2 space-y-1.5 sm:col-span-1">
                <Label htmlFor={`${f}-loc`}>Ruangan / online</Label>
                <Input
                  id={`${f}-loc`}
                  value={r.location}
                  maxLength={60}
                  placeholder="R. 701 atau Zoom"
                  onChange={(e) => setRow(r.key, { location: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${f}-class`}>Kelas</Label>
                <Input
                  id={`${f}-class`}
                  value={r.classCode}
                  maxLength={20}
                  placeholder="LA01"
                  onChange={(e) => setRow(r.key, { classCode: e.target.value })}
                />
              </div>
              <div className="flex items-end justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNotice(null);
                    setRows((list) => list.filter((x) => x.key !== r.key));
                  }}
                >
                  <Trash2 aria-hidden="true" />
                  Hapus jadwal
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {rows.length < 7 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setNotice(null);
              setRows((list) => [
                ...list,
                { key: newRowKey(), weekday: 1, startTime: '08:00', endTime: '09:40', location: '', classCode: '' },
              ]);
            }}
          >
            <Plus aria-hidden="true" />
            Tambah jadwal
          </Button>
        )}
        <Button type="submit" disabled={pending}>
          Simpan jadwal
        </Button>
      </div>
      <FormError message={error} />
      {notice && (
        <p role="status" className="text-sm font-medium text-primary-ink">
          {notice}
        </p>
      )}
    </form>
  );
}
