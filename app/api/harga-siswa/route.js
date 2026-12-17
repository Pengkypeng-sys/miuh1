import { NextResponse } from 'next/server';
import { db, throwIfError, kelasValid, targetSppKelas } from '@/lib/db';
import { getSession, kelasDiizinkan } from '@/lib/auth';
import { muatHargaAngkatan, hargaItem, hargaSpp } from '@/lib/harga';
import { DEMO_MODE } from '@/lib/demoData';

// Harga tiap item buat 1 siswa sesuai angkatannya: { [item_id]: target }. Dipakai form Pembayaran biar status
// lunas/sisa pakai harga angkatan siswa itu, bukan harga standar. SPP = target per bulan (harga angkatan > target kelas).
export async function GET(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });

  const params = new URL(req.url).searchParams;
  const kelas = params.get('kelas'), siswa = params.get('siswa');
  if (DEMO_MODE || !(await kelasValid(kelas)) || !siswa || !kelasDiizinkan(session, kelas)) return NextResponse.json({});

  try {
    const siswaRow = throwIfError(await db().from('siswa').select('angkatan').eq('kelas', kelas).eq('nama', siswa).maybeSingle());
    if (!siswaRow) return NextResponse.json({});
    const [items, harga, targetKelas] = await Promise.all([
      db().from('item_pembayaran').select('id, nama, target').then(r => throwIfError(r)),
      muatHargaAngkatan(),
      targetSppKelas(kelas),
    ]);
    return NextResponse.json(Object.fromEntries(items.map(it => [
      it.id, it.nama === 'SPP' ? hargaSpp(siswaRow.angkatan, harga, targetKelas) : hargaItem(it, siswaRow.angkatan, harga),
    ])));
  } catch (e) {
    console.error('GET /api/harga-siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal ambil harga siswa: ' + e.message }, { status: 500 });
  }
}
