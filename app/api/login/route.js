import { NextResponse } from 'next/server';
import { buatLimiter } from '@/lib/ratelimit';
import { db, throwIfError } from '@/lib/db';
import { hashPassword, signSession, setSessionCookie } from '@/lib/auth';
import { DEMO_MODE, DEMO_USERS } from '@/lib/demoData';
import { statusLisensi } from '@/lib/license';

// Pembatas percobaan gagal tersimpan di database (lib/ratelimit.js), bukan memori satu instance.
const limiter = buatLimiter('login');           // per alamat IP
const limiterUser = buatLimiter('login-user');   // per username — menahan brute force dari banyak IP
const gagalLogin = (ip, username) => Promise.all([limiter.catatGagal(ip), limiterUser.catatGagal(String(username).toLowerCase())]);
const resetLogin = (ip, username) => Promise.all([limiter.reset(ip), limiterUser.reset(String(username).toLowerCase())]);

export async function POST(req) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  if (await limiter.terkunci(ip)) return NextResponse.json({ sukses: false, pesan: 'Terlalu banyak percobaan login gagal, coba lagi 10 menit lagi' }, { status: 429 });

  let lisensi;
  try {
    lisensi = DEMO_MODE ? { expired: false, peringatan: false, hariTersisa: 99, tanggalExpiry: '-' } : await statusLisensi();
  } catch (e) {
    console.error('POST /api/login gagal cek lisensi:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal cek status lisensi, coba lagi: ' + e.message });
  }
  if (lisensi.expired) {
    return NextResponse.json({ sukses: false, expired: true, pesan: `Masa aktif dashboard sudah habis (${lisensi.tanggalExpiry}). Hubungi admin buat perpanjang.` });
  }

  const { username, password } = await req.json();
  if (!username || !password) {
    return NextResponse.json({ sukses: false, pesan: 'Isi username dan password' });
  }
  if (await limiterUser.terkunci(String(username).toLowerCase())) return NextResponse.json({ sukses: false, pesan: 'Terlalu banyak percobaan login gagal untuk akun ini, coba lagi 10 menit lagi' }, { status: 429 });

  const ua = req.headers.get('user-agent') || '';

  if (DEMO_MODE) {
    const u = DEMO_USERS[username];
    if (!u || u.password !== password) { await gagalLogin(ip, username); return NextResponse.json({ sukses: false, pesan: 'Username atau password salah' }); }
    await resetLogin(ip, username);
    const token = signSession({ username, nama: u.nama, role: u.role, ua });
    await setSessionCookie(token);
    return NextResponse.json({ sukses: true, nama: u.nama, role: u.role, lisensi });
  }

  try {
    const hashed = hashPassword(password);
    const row = throwIfError(await db().from('users').select('nama, role, kelas, password_hash').eq('username', username).maybeSingle());

    if (!row || row.password_hash !== hashed) {
      await gagalLogin(ip, username);
      return NextResponse.json({ sukses: false, pesan: 'Username atau password salah' });
    }
    await resetLogin(ip, username);

    // Cuma 2 role yang dipake: admin sama guru (wali kelas). Akun lama role 'staf' gak boleh login lagi.
    if (!['admin', 'guru'].includes(row.role)) {
      await gagalLogin(ip, username);
      return NextResponse.json({ sukses: false, pesan: 'Username atau password salah' });
    }

    const nama = row.nama || username;
    const role = row.role;
    const kelas = row.kelas || null;
    const token = signSession({ username, nama, role, kelas, ua });
    await setSessionCookie(token);

    return NextResponse.json({ sukses: true, nama, role, kelas, lisensi });
  } catch (e) {
    console.error('POST /api/login gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal login: ' + e.message });
  }
}
