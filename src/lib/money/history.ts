import type { TxRow } from './types';

const headingFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12-12" → "Sabtu, 12 Desember 2026". */
export function formatDateHeading(date: string): string {
  return headingFormat.format(new Date(`${date}T00:00:00Z`));
}

export interface HistoryItem {
  tx: TxRow;
  /** Baris biaya admin transfer (ditampilkan menjorok di bawah transfernya). */
  isFee: boolean;
}

export interface HistoryGroup {
  date: string;
  items: HistoryItem[];
}

const newestFirst = (a: TxRow, b: TxRow) =>
  b.occurred_on.localeCompare(a.occurred_on) || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);

/**
 * Menyusun transaksi untuk Riwayat: dikelompokkan per tanggal (terbaru dulu),
 * dan setiap baris biaya admin ditaruh tepat di bawah transfer induknya.
 */
export function arrangeHistory(txs: TxRow[]): HistoryGroup[] {
  const ids = new Set(txs.map((t) => t.id));
  const feesByParent = new Map<string, TxRow[]>();
  const tops: TxRow[] = [];

  for (const t of txs) {
    if (t.parent_transfer_id && ids.has(t.parent_transfer_id)) {
      const list = feesByParent.get(t.parent_transfer_id) ?? [];
      list.push(t);
      feesByParent.set(t.parent_transfer_id, list);
    } else {
      tops.push(t);
    }
  }

  const groups: HistoryGroup[] = [];
  for (const t of tops.sort(newestFirst)) {
    let group = groups[groups.length - 1];
    if (!group || group.date !== t.occurred_on) {
      group = { date: t.occurred_on, items: [] };
      groups.push(group);
    }
    group.items.push({ tx: t, isFee: t.parent_transfer_id !== null });
    for (const fee of feesByParent.get(t.id) ?? []) group.items.push({ tx: fee, isFee: true });
  }
  return groups;
}
