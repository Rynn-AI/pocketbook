/** Hasil server action: berhasil, atau gagal dengan pesan untuk ditampilkan. */
export type ActionResult = { ok: true } | { ok: false; error: string };
