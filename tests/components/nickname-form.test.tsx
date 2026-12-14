import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NicknameForm } from '@/app/(app)/pengaturan/nickname-form';

const updateNickname = vi.fn();
vi.mock('@/lib/profile/actions', () => ({
  updateNickname: (...a: unknown[]) => updateNickname(...a),
}));

beforeEach(() => updateNickname.mockReset());

it('menyimpan nama dan menampilkan "Tersimpan."', async () => {
  updateNickname.mockResolvedValue({ ok: true });
  const user = userEvent.setup();
  render(<NicknameForm nickname={null} />);
  await user.type(screen.getByLabelText('Nama panggilan'), 'Rina');
  await user.click(screen.getByRole('button', { name: 'Simpan' }));
  expect(updateNickname).toHaveBeenCalledWith({ nickname: 'Rina' });
  expect(await screen.findByRole('status')).toHaveTextContent('Tersimpan.');
});

it('menampilkan pesan error dari server', async () => {
  updateNickname.mockResolvedValue({ ok: false, error: 'Nama panggilan maksimal 30 karakter.' });
  const user = userEvent.setup();
  render(<NicknameForm nickname="Rina" />);
  expect(screen.getByLabelText('Nama panggilan')).toHaveValue('Rina');
  await user.click(screen.getByRole('button', { name: 'Simpan' }));
  expect(await screen.findByText('Nama panggilan maksimal 30 karakter.')).toBeInTheDocument();
  expect(screen.queryByRole('status')).toBeNull();
});
