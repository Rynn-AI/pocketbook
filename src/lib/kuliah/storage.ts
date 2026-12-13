// Aturan file Kuliah: batas ukuran, nama file aman, path di bucket privat `kuliah`.
// Fungsi murni; dipakai di browser (sebelum unggah) dan di server action (sebelum mencatat metadata).

export const STORAGE_BUCKET = 'kuliah';
/** Paket gratis Supabase: 1 GiB penyimpanan; peringatan mulai 80%. */
export const STORAGE_LIMIT_BYTES = 1024 ** 3;
export const STORAGE_WARN_RATIO = 0.8;
/** Dokumen maksimal 10 MiB per file (sama dengan file_size_limit bucket). */
export const MAX_DOCUMENT_BYTES = 10 * 1024 ** 2;
export const PHOTO_MAX_SIDE = 1600;
export const PHOTO_QUALITY = 0.8;

const MAX_FILE_NAME = 80;

export function storageStatus(usedBytes: number) {
  const ratio = usedBytes / STORAGE_LIMIT_BYTES;
  return {
    usedBytes,
    limitBytes: STORAGE_LIMIT_BYTES,
    ratio,
    warn: ratio >= STORAGE_WARN_RATIO,
    full: ratio >= 1,
  };
}

const UNITS = ['B', 'KB', 'MB', 'GB'] as const;
const oneDecimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

/** 1536 → "1,5 KB" (basis 1024). */
export function formatBytes(n: number): string {
  let value = n;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${unit === 0 ? value : oneDecimal.format(value)} ${UNITS[unit]}`;
}

/** Perkecil supaya sisi terpanjang ≤ max; tidak pernah memperbesar. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Nama file aman untuk path storage: huruf/angka/tanda hubung, ekstensi huruf kecil, ≤ 80 karakter. */
export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  const rawStem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) : '';
  const suffix = ext ? `.${ext}` : '';
  const stem =
    rawStem
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, MAX_FILE_NAME - suffix.length)
      .replace(/-+$/, '') || 'berkas';
  return `${stem}${suffix}`;
}

export function photoPath(userId: string, sessionId: string, fileId: string): string {
  return `${userId}/foto/${sessionId}/${fileId}.jpg`;
}

export function documentPath(userId: string, courseId: string, fileId: string, fileName: string): string {
  return `${userId}/dokumen/${courseId}/${fileId}-${sanitizeFileName(fileName)}`;
}

/** Path harus tepat `<userId>/<kind>/<parentId>/<nama aman>`. */
export function isOwnedPath(path: string, userId: string, kind: 'foto' | 'dokumen', parentId: string): boolean {
  const parts = path.split('/');
  if (parts.length !== 4) return false;
  const [owner, k, parent, file] = parts;
  return (
    owner === userId &&
    k === kind &&
    parent === parentId &&
    /^[A-Za-z0-9._-]+$/.test(file) &&
    file !== '.' &&
    file !== '..'
  );
}

/** Pesan error untuk dokumen yang tidak boleh diunggah, atau null. */
export function validateDocumentFile(f: { name: string; size: number }): string | null {
  if (f.size <= 0) return 'File kosong';
  if (f.size > MAX_DOCUMENT_BYTES) return 'Ukuran file maksimal 10 MB';
  return null;
}
