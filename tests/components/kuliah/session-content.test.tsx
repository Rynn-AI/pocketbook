import { act, fireEvent, render, screen } from '@testing-library/react';
import { SessionContent } from '@/app/(app)/kuliah/sesi/[id]/session-form';

const saveSessionContent = vi.fn(async () => ({ ok: true as const }));
const refreshAfterContentSave = vi.fn(async () => {});
vi.mock('@/lib/kuliah/actions', () => ({
  saveSessionContent: (...args: unknown[]) => saveSessionContent(...(args as [])),
  refreshAfterContentSave: () => refreshAfterContentSave(),
  setSessionCancelled: vi.fn(),
  updateSession: vi.fn(),
}));

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  saveSessionContent.mockClear();
  refreshAfterContentSave.mockClear();
});
afterEach(() => vi.useRealTimers());

function setup() {
  render(<SessionContent sessionId="s1" initialTopic="" initialNotes="lama" />);
  return { notes: screen.getByLabelText('Catatan'), topic: screen.getByLabelText('Topik / materi') };
}

it('keluar dari area catatan setelah tersimpan → halaman back/forward disegarkan sekali', async () => {
  const { notes } = setup();
  fireEvent.change(notes, { target: { value: 'lama + baru' } });
  await advance(800);
  expect(saveSessionContent).toHaveBeenCalledWith('s1', { topic: '', notes: 'lama + baru' });
  fireEvent.blur(notes);
  await advance(0);
  expect(refreshAfterContentSave).toHaveBeenCalledTimes(1);
  fireEvent.focus(notes);
  fireEvent.blur(notes);
  await advance(0);
  expect(refreshAfterContentSave).toHaveBeenCalledTimes(1);
});

it('blur sebelum jeda habis: simpan dulu, lalu segarkan', async () => {
  const { notes } = setup();
  fireEvent.change(notes, { target: { value: 'baru' } });
  fireEvent.blur(notes);
  await advance(0);
  expect(saveSessionContent).toHaveBeenCalledTimes(1);
  expect(refreshAfterContentSave).toHaveBeenCalledTimes(1);
});

it('tanpa perubahan tidak menyegarkan', async () => {
  const { notes } = setup();
  fireEvent.blur(notes);
  await advance(0);
  expect(refreshAfterContentSave).not.toHaveBeenCalled();
});

it('pindah dari topik ke catatan tidak menyegarkan', async () => {
  const { topic, notes } = setup();
  fireEvent.change(topic, { target: { value: 'Rekursi' } });
  await advance(800);
  fireEvent.blur(topic, { relatedTarget: notes });
  await advance(0);
  expect(refreshAfterContentSave).not.toHaveBeenCalled();
});
