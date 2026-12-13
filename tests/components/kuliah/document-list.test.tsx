import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentList } from '@/components/kuliah/document-list';
import type { DocumentWithUrls } from '@/lib/kuliah/queries';
import { MAX_DOCUMENT_BYTES } from '@/lib/kuliah/storage';

const upload = vi.fn();
vi.mock('@/lib/supabase/client', () => ({
  createBrowserClient: () => ({ storage: { from: () => ({ upload, remove: vi.fn() }) } }),
}));
const addCourseDocument = vi.fn();
vi.mock('@/lib/kuliah/actions', () => ({
  addCourseDocument: (...args: unknown[]) => addCourseDocument(...args),
  deleteCourseDocument: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const doc: DocumentWithUrls = {
  id: 'd1', course_id: 'c1', title: 'Proposal kelompok', file_name: 'proposal final.pdf', mime_type: 'application/pdf',
  storage_path: 'u1/dokumen/c1/x-proposal-final.pdf', size_bytes: 1536, created_at: '2026-12-13T00:00:00Z',
  url: 'https://example.test/view', downloadUrl: 'https://example.test/download',
};

function setup(documents: DocumentWithUrls[] = [doc]) {
  render(<DocumentList userId="u1" courseId="c1" documents={documents} storageFull={false} />);
  return userEvent.setup();
}

beforeEach(() => {
  upload.mockReset();
  addCourseDocument.mockReset();
});

it('file lebih dari 10 MB ditolak sebelum diunggah', async () => {
  const user = setup();
  await user.type(screen.getByLabelText('Judul dokumen'), 'Laporan');
  const big = new File([new Uint8Array(MAX_DOCUMENT_BYTES + 1)], 'besar.pdf', { type: 'application/pdf' });
  await user.upload(screen.getByLabelText('File'), big);
  await user.click(screen.getByRole('button', { name: 'Unggah' }));
  expect(await screen.findByText('Ukuran file maksimal 10 MB')).toBeInTheDocument();
  expect(upload).not.toHaveBeenCalled();
  expect(addCourseDocument).not.toHaveBeenCalled();
});

it('judul kosong ditolak', async () => {
  const user = setup();
  const file = new File(['isi'], 'a.pdf', { type: 'application/pdf' });
  fireEvent.change(screen.getByLabelText('File'), { target: { files: [file] } });
  fireEvent.submit(screen.getByRole('button', { name: 'Unggah' }).closest('form')!);
  expect(await screen.findByText('Judul dokumen wajib diisi')).toBeInTheDocument();
  expect(upload).not.toHaveBeenCalled();
  await user.click(document.body);
});

it('daftar menampilkan judul, nama file, ukuran, dan tautan buka/unduh', () => {
  setup();
  expect(screen.getByText('Proposal kelompok')).toBeInTheDocument();
  expect(screen.getByText(/proposal final\.pdf · 1,5 KB/)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Buka/ })).toHaveAttribute('href', doc.url);
  expect(screen.getByRole('link', { name: /Unduh/ })).toHaveAttribute('href', doc.downloadUrl);
});

it('dokumen yang tautannya gagal dibuat tetap tampil dan bisa dihapus', () => {
  setup([{ ...doc, url: null, downloadUrl: null }]);
  expect(screen.getByText('Proposal kelompok')).toBeInTheDocument();
  expect(screen.getByText('File tidak ditemukan')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Buka/ })).toBeNull();
  expect(screen.queryByRole('link', { name: /Unduh/ })).toBeNull();
  expect(screen.getByRole('button', { name: /Hapus/ })).toBeInTheDocument();
});
