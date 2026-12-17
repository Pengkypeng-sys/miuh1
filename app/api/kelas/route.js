import { NextResponse } from 'next/server';
import { db, KELAS_LIST, daftarKelas } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { logAction } from '@/lib/log';
import { namaKelas } from '@/lib/kelasNama';
import { DEMO_MODE, DEMO_KELAS } from '@/lib/demoData';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });

  if (DEMO_MODE) return NextResponse.json(DEMO_KELAS);

  // 6 kelas baku + kelas tambahan bernama. ALUMNI sengaja gak dimasukin
  // (siswa yang udah lulus gak muncul di listing pembayaran/kelola siswa aktif).
  return NextResponse.json(await daftarKelas());
}

// Tabel kelas_tambahan belum dibuat = penyebab paling umum — kasih petunjuk, bukan pesan teknis Supabase.
const pesanGagal = (awal, e) => /kelas_tambahan/.test(e.message)
  ? 'Tabel kelas_tambahan belum dibuat di Supabase. Buka Supabase → SQL Editor, jalankan isi file supabase-kelas.sql, lalu coba lagi.'
  : `${awal}: ${e.message}`;

// Koma dilarang karena /api/kelas-detail pakai koma buat misahin gabungan kelas.
const NAMA_KELAS_VALID = /^[A-Z0-9][A-Z0-9 .\-]{0,29}$/;

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa menambah kelas' }, { status: 403 });

  const body = await req.json();

  // Mode rombel: bikin KELAS 1-6 x tiap rombel sekaligus ("A,B,C" -> KELAS 1-A ... KELAS 6-C). Yang sudah ada dilewati.
  if (body.rombel) {
    const rombel = [...new Set(String(body.rombel).toUpperCase().split(/[,\s]+/).filter(Boolean))];
    if (rombel.length === 0 || rombel.length > 10 || !rombel.every(r => /^[A-Z0-9]{1,3}$/.test(r))) {
      return NextResponse.json({ sukses: false, pesan: 'Rombel: 1-10 kode (huruf/angka, maks 3 karakter) dipisah koma, misal A,B,C' });
    }
    if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `${rombel.length * 6} kelas dibuat (demo, gak tersimpan)` });
    try {
      const rows = [1, 2, 3, 4, 5, 6].flatMap(t => rombel.map(r => ({ nama: namaKelas(t, r) })));
      const { data, error } = await db().from('kelas_tambahan').upsert(rows, { onConflict: 'nama', ignoreDuplicates: true }).select('nama');
      if (error) throw new Error(error.message);
      await logAction(session.username, 'tambah-kelas', `${data.length} kelas`, '', rombel.join(','), '', '');
      return NextResponse.json({ sukses: true, pesan: `${data.length} kelas dibuat (${rows.length - data.length} sudah ada): KELAS 1-6 x rombel ${rombel.join(', ')}` });
    } catch (e) {
      console.error('POST /api/kelas (rombel) gagal:', e);
      return NextResponse.json({ sukses: false, pesan: pesanGagal('Gagal buat kelas', e) });
    }
  }

  const nama = String(body.nama || '').trim().replace(/\s+/g, ' ').toUpperCase();
  if (!NAMA_KELAS_VALID.test(nama)) return NextResponse.json({ sukses: false, pesan: 'Nama kelas harus 1-30 karakter: huruf, angka, spasi, titik, atau strip' });
  if (nama === 'ALUMNI') return NextResponse.json({ sukses: false, pesan: 'Nama ALUMNI dipakai sistem' });
  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `Kelas ${nama} ditambahkan (demo, gak tersimpan)` });

  try {
    if (KELAS_LIST.includes(nama)) return NextResponse.json({ sukses: false, pesan: 'Kelas sudah ada' });
    const { error } = await db().from('kelas_tambahan').insert({ nama });
    if (error) {
      if (error.code === '23505') return NextResponse.json({ sukses: false, pesan: 'Kelas sudah ada' });
      throw new Error(error.message);
    }
    await logAction(session.username, 'tambah-kelas', nama, '', '', '', '');
    return NextResponse.json({ sukses: true, pesan: `Kelas ${nama} berhasil ditambahkan`, nama });
  } catch (e) {
    console.error('POST /api/kelas gagal:', e);
    return NextResponse.json({ sukses: false, pesan: pesanGagal('Gagal tambah kelas', e) });
  }
}

// Cuma kelas tambahan yang boleh dihapus, dan harus kosong (siswa dipindah dulu).
export async function DELETE(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa menghapus kelas' }, { status: 403 });

  const { nama } = await req.json();
  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `Kelas ${nama} dihapus (demo, gak tersimpan)` });

  try {
    if (KELAS_LIST.includes(nama)) return NextResponse.json({ sukses: false, pesan: 'Kelas baku (KELAS 1-6) gak bisa dihapus' });
    const { count, error: errCount } = await db().from('siswa').select('id', { count: 'exact', head: true }).eq('kelas', nama);
    if (errCount) throw new Error(errCount.message);
    if (count) return NextResponse.json({ sukses: false, pesan: `Kelas ${nama} masih punya ${count} siswa — pindahkan dulu` });
    const { data, error } = await db().from('kelas_tambahan').delete().eq('nama', nama).select('nama');
    if (error) throw new Error(error.message);
    if (!data.length) return NextResponse.json({ sukses: false, pesan: 'Kelas tidak ditemukan' });
    await logAction(session.username, 'hapus-kelas', nama, '', '', '', '');
    return NextResponse.json({ sukses: true, pesan: `Kelas ${nama} berhasil dihapus` });
  } catch (e) {
    console.error('DELETE /api/kelas gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal hapus kelas: ' + e.message });
  }
}
