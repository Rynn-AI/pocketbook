/** Sapaan menurut jam WIB: pagi 04–10, siang 11–14, sore 15–17, malam 18–03. */
export function greeting(hour: number, nickname: string | null): string {
  const part = hour >= 4 && hour < 11 ? 'pagi' : hour >= 11 && hour < 15 ? 'siang' : hour >= 15 && hour < 18 ? 'sore' : 'malam';
  return nickname ? `Selamat ${part}, ${nickname}` : `Selamat ${part}!`;
}

// Tanggal "YYYY-MM-DD" dibaca sebagai UTC supaya hari tidak bergeser.
const longDate = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** '2026-12-14' → 'Senin, 14 Desember'. */
export function formatLongDate(date: string): string {
  return longDate.format(new Date(`${date}T00:00:00Z`));
}
