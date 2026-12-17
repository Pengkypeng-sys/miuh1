import { NextResponse } from 'next/server';
import { db, throwIfError } from '@/lib/db';
import { getSession, hashPassword } from '@/lib/auth';
import { DEMO_MODE } from '@/lib/demoData';
import { buatLimiter } from '@/lib/ratelimit';

// Pembatas percobaan salah tersimpan di database (lib/ratelimit.js), per username.
const limiter = buatLimiter('ganti-password');

export async function PUT(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });

  const { passwordLama, passwordBaru } = await req.json();
  if (!passwordLama || !passwordBaru) return NextResponse.json({ sukses: false, pesan: 'Isi password lama dan baru' });
  if (passwordBaru.length < 6) return NextResponse.json({ sukses: false, pesan: 'Password baru minimal 6 karakter' });

  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: 'Password berhasil diganti (demo, gak tersimpan)' });

  if (await limiter.terkunci(session.username)) {
    return NextResponse.json({ sukses: false, pesan: 'Terlalu banyak percobaan salah, coba lagi 10 menit lagi' });
  }

  try {
    const row = throwIfError(await db().from('users').select('password_hash').eq('username', session.username).maybeSingle());
    if (!row || row.password_hash !== hashPassword(passwordLama)) {
      await limiter.catatGagal(session.username);
      return NextResponse.json({ sukses: false, pesan: 'Password lama salah' });
    }
    await limiter.reset(session.username);
    throwIfError(await db().from('users').update({ password_hash: hashPassword(passwordBaru) }).eq('username', session.username));
    return NextResponse.json({ sukses: true, pesan: 'Password berhasil diganti' });
  } catch (e) {
    console.error('PUT /api/account/password gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal ganti password: ' + e.message });
  }
}
