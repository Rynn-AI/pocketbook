import { createTask, deleteTask, setTaskDone, updateTask } from '@/lib/kuliah/actions';

const COURSE = '11111111-1111-4111-8111-111111111111';
const TASK = '22222222-2222-4222-8222-222222222222';

type Call = [string, ...unknown[]];
const { state, revalidatePath } = vi.hoisted(() => ({
  state: { calls: [] as [string, ...unknown[]][], courseFound: true, rows: [{ id: 'x' }] as unknown[], loggedIn: true },
  revalidatePath: vi.fn(),
}));
vi.mock('next/cache', () => ({ revalidatePath, refresh: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.loggedIn ? { claims: { sub: 'u1' } } : null }) },
    // Pembangun kueri tiruan: mencatat panggilan, lalu memberi hasil menurut tabelnya.
    from(table: string) {
      const result = () =>
        table === 'courses'
          ? { data: state.courseFound ? { id: COURSE } : null, error: null }
          : { data: state.rows, error: null };
      const builder: Record<string, unknown> = {
        then: (resolve: (v: unknown) => void) => resolve(result()),
      };
      for (const m of ['select', 'insert', 'update', 'delete', 'eq', 'maybeSingle']) {
        builder[m] = (...args: unknown[]) => {
          state.calls.push([`${table}.${m}`, ...args]);
          return builder;
        };
      }
      return builder;
    },
  }),
}));
const called = (name: string): Call[] => state.calls.filter((c) => c[0] === name);

const input = { courseId: COURSE, kind: 'tugas', title: ' Laporan ', dueOn: '2026-12-18', dueTime: '23:59', location: 'R.1', notes: '' };

beforeEach(() => {
  Object.assign(state, { calls: [], courseFound: true, rows: [{ id: TASK }], loggedIn: true });
  revalidatePath.mockClear();
});

it('createTask: menyimpan tugas tanpa ruang, judul dirapikan', async () => {
  expect(await createTask(input)).toEqual({ ok: true });
  expect(called('tasks.insert')[0][1]).toEqual({
    course_id: COURSE, kind: 'tugas', title: 'Laporan', due_on: '2026-12-18', due_time: '23:59', location: null, notes: null,
  });
  expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
});

it('createTask: mata kuliah yang bukan miliknya ditolak', async () => {
  state.courseFound = false;
  expect(await createTask(input)).toEqual({ ok: false, error: 'Data tidak ditemukan.' });
  expect(called('tasks.insert')).toEqual([]);
});

it('createTask: input tidak sah dan sesi habis', async () => {
  expect(await createTask({ ...input, title: ' ' })).toEqual({ ok: false, error: 'Judul wajib diisi' });
  state.loggedIn = false;
  expect(await createTask(input)).toEqual({ ok: false, error: 'Sesi berakhir. Silakan masuk lagi.' });
  expect(state.calls).toEqual([]);
});

it('updateTask: diubah menjadi ujian → tanda selesai dibuang dan ruang disimpan', async () => {
  expect(await updateTask(TASK, { ...input, kind: 'ujian' })).toEqual({ ok: true });
  expect(called('tasks.update')[0][1]).toMatchObject({ kind: 'ujian', location: 'R.1', done_at: null });
  expect(called('tasks.eq')).toContainEqual(['tasks.eq', 'id', TASK]);
});

it('updateTask: tetap tugas → tanda selesai tidak disentuh', async () => {
  await updateTask(TASK, input);
  expect(called('tasks.update')[0][1]).not.toHaveProperty('done_at');
});

it('setTaskDone: mencentang dan membatalkan, hanya untuk tugas', async () => {
  expect(await setTaskDone(TASK, true)).toEqual({ ok: true });
  expect(called('tasks.update')[0][1]).toEqual({ done_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/) });
  expect(called('tasks.eq')).toContainEqual(['tasks.eq', 'kind', 'tugas']);
  await setTaskDone(TASK, false);
  expect(called('tasks.update')[1][1]).toEqual({ done_at: null });
});

it('baris tidak ada atau id aneh → "Data tidak ditemukan."', async () => {
  state.rows = [];
  const notFound = { ok: false, error: 'Data tidak ditemukan.' };
  expect(await updateTask(TASK, input)).toEqual(notFound);
  expect(await setTaskDone(TASK, true)).toEqual(notFound);
  expect(await deleteTask(TASK)).toEqual(notFound);
  expect(await deleteTask('bukan-uuid')).toEqual(notFound);
});

it('deleteTask menghapus satu baris itu saja', async () => {
  expect(await deleteTask(TASK)).toEqual({ ok: true });
  expect(called('tasks.delete')).toHaveLength(1);
  expect(called('tasks.eq')).toEqual([['tasks.eq', 'id', TASK]]);
});
