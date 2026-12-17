import { NextResponse } from 'next/server';
import { naikkanKelas } from '@/lib/db';
import { buatBackup } from '@/lib/backup';
import { getSession } from '@/lib/auth';
import { logAction } from '@/lib/log';
import { DEMO_MODE } from '@/lib/demoData';

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa jalankan kenaikan kelas' });

  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: 'Kenaikan kelas dijalankan (demo, gak tersimpan)', ringkasan: [] });

  try {
    // Pengaman: kenaikan kelas mengubah kelas SEMUA siswa — backup dulu, batalkan kalau backup gagal.
    try { await buatBackup({ label: 'sebelum-kenaikan' }); }
    catch (e) { return NextResponse.json({ sukses: false, pesan: 'Kenaikan kelas dibatalkan: backup otomatis gagal (' + e.message + '). Data belum diubah.' }); }
    const ringkasan = await naikkanKelas();
    await logAction(session.username, 'kenaikan-kelas', '-', '-', ringkasan.join(' | '), '-', '-');
    return NextResponse.json({ sukses: true, pesan: 'Kenaikan kelas selesai', ringkasan });
  } catch (e) {
    console.error('POST /api/kenaikan-kelas gagal:', e);
    return NextResponse.json({ sukses: false, pesan: e.message });
  }
}
