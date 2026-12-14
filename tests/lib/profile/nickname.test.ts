import { NICKNAME_MAX, nicknameFrom, nicknameSchema } from '@/lib/profile/nickname';

it('batas 30', () => expect(NICKNAME_MAX).toBe(30));
it('trim', () => expect(nicknameSchema.parse('  Rina  ')).toBe('Rina'));
it('spasi saja → null', () => expect(nicknameSchema.parse('   ')).toBeNull());
it('30 karakter boleh', () => expect(nicknameSchema.parse('a'.repeat(30))).toBe('a'.repeat(30)));
it('31 karakter ditolak', () => {
  const r = nicknameSchema.safeParse('a'.repeat(31));
  expect(r.success).toBe(false);
  expect(r.error?.issues[0].message).toBe('Nama panggilan maksimal 30 karakter.');
});
it('dari metadata', () => {
  expect(nicknameFrom({ nickname: ' Rina ' })).toBe('Rina');
  expect(nicknameFrom({ nickname: 42 })).toBeNull();
  expect(nicknameFrom({ nickname: '  ' })).toBeNull();
  expect(nicknameFrom({})).toBeNull();
  expect(nicknameFrom(null)).toBeNull();
});
