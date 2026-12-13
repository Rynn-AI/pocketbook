import {
  MAX_DOCUMENT_BYTES, documentPath, fitWithin, formatBytes, isOwnedPath, photoPath,
  sanitizeFileName, storageStatus, validateDocumentFile,
} from '@/lib/kuliah/storage';

describe('fitWithin', () => {
  it('foto lanskap 4000×3000 → 1600×1200', () => expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 }));
  it('foto potret 3000×4000 → 1200×1600', () => expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 }));
  it('dibulatkan', () => expect(fitWithin(1000, 3000, 1600)).toEqual({ width: 533, height: 1600 }));
  it('foto kecil tidak diperbesar', () => expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 }));
});

describe('sanitizeFileName', () => {
  it('path traversal dan tanda baca dibuang', () => expect(sanitizeFileName('../tugas akhir (final)!.pdf')).toBe('tugas-akhir-final.pdf'));
  it('huruf besar dipertahankan, ekstensi huruf kecil', () => expect(sanitizeFileName('Laporan Proyek.DOCX')).toBe('Laporan-Proyek.docx'));
  it('nama tanpa huruf aman → berkas', () => expect(sanitizeFileName('🙂.pdf')).toBe('berkas.pdf'));
  it('backslash Windows juga dianggap folder', () => expect(sanitizeFileName('C:\\Users\\a\\b.pdf')).toBe('b.pdf'));
  it('nama panjang dipotong ke 80 karakter, ekstensi tetap', () => {
    const long = sanitizeFileName(`${'a'.repeat(200)}.pdf`);
    expect(long.length).toBeLessThanOrEqual(80);
    expect(long.endsWith('.pdf')).toBe(true);
  });
});

describe('path', () => {
  it('photoPath', () => expect(photoPath('u1', 's1', 'f1')).toBe('u1/foto/s1/f1.jpg'));
  it('documentPath memakai nama aman', () =>
    expect(documentPath('u1', 'c1', 'f1', 'Laporan Proyek.DOCX')).toBe('u1/dokumen/c1/f1-Laporan-Proyek.docx'));
  it('path milik sendiri diterima', () => expect(isOwnedPath('u1/foto/s1/x.jpg', 'u1', 'foto', 's1')).toBe(true));
  it('path hasil documentPath diterima', () =>
    expect(isOwnedPath(documentPath('u1', 'c1', 'f1', 'a b.pdf'), 'u1', 'dokumen', 'c1')).toBe(true));
  it('user lain ditolak', () => expect(isOwnedPath('u2/foto/s1/x.jpg', 'u1', 'foto', 's1')).toBe(false));
  it('traversal ditolak', () => expect(isOwnedPath('u1/foto/s1/../../u2/x.jpg', 'u1', 'foto', 's1')).toBe(false));
  it('jenis salah ditolak', () => expect(isOwnedPath('u1/dokumen/s1/x.jpg', 'u1', 'foto', 's1')).toBe(false));
  it('induk lain ditolak', () => expect(isOwnedPath('u1/foto/s2/x.jpg', 'u1', 'foto', 's1')).toBe(false));
  it('nama file kosong ditolak', () => expect(isOwnedPath('u1/foto/s1/', 'u1', 'foto', 's1')).toBe(false));
  it('nama file ".." ditolak', () => expect(isOwnedPath('u1/foto/s1/..', 'u1', 'foto', 's1')).toBe(false));
});

describe('validateDocumentFile', () => {
  it('tepat 10 MiB diterima', () => expect(validateDocumentFile({ name: 'a.pdf', size: MAX_DOCUMENT_BYTES })).toBeNull());
  it('lebih dari 10 MiB ditolak', () =>
    expect(validateDocumentFile({ name: 'a.pdf', size: MAX_DOCUMENT_BYTES + 1 })).toBe('Ukuran file maksimal 10 MB'));
  it('file kosong ditolak', () => expect(validateDocumentFile({ name: 'a.pdf', size: 0 })).toBe('File kosong'));
});

describe('formatBytes & storageStatus', () => {
  it('0 B', () => expect(formatBytes(0)).toBe('0 B'));
  it('1,5 KB', () => expect(formatBytes(1536)).toBe('1,5 KB'));
  it('10 MB', () => expect(formatBytes(10 * 1024 ** 2)).toBe('10 MB'));
  it('1 GB', () => expect(formatBytes(1024 ** 3)).toBe('1 GB'));
  it('900 MB → peringatan', () => expect(storageStatus(900 * 1024 ** 2)).toMatchObject({ warn: true, full: false }));
  it('1 GB → penuh', () => expect(storageStatus(1024 ** 3)).toMatchObject({ warn: true, full: true }));
  it('100 MB → aman', () => expect(storageStatus(100 * 1024 ** 2).warn).toBe(false));
});
