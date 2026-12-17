import { NextResponse } from 'next/server';
import { db, throwIfError, kelasValid } from '@/lib/db';
import { angkatanUntuk } from '@/lib/kelasNama';
import { daftarNamaSiswa } from '@/lib/format';
import { getSession, kelasDiizinkan } from '@/lib/auth';
import { logAction, tanggalJakarta } from '@/lib/log';
import { DEMO_MODE, DEMO_SISWA } from '@/lib/demoData';

export async function GET(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });

  const params = new URL(req.url).searchParams;
  const kelas = params.get('kelas');
  const detail = params.get('detail') === '1'; // detail: balikin {nama, yatim} bukan cuma nama, dipake di Kelola Siswa
  if (DEMO_MODE) {
    const list = (DEMO_SISWA[kelas] || ['Contoh Siswa 1', 'Contoh Siswa 2']).sort((a, b) => a.localeCompare(b, 'id'));
    return NextResponse.json(detail ? list.map(nama => ({ nama, yatim: false })) : list);
  }
  if (!(await kelasValid(kelas)) || !kelasDiizinkan(session, kelas)) return NextResponse.json([]);

  try {
    const rows = throwIfError(await db().from('siswa').select('nama, yatim').eq('kelas', kelas));
    rows.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    return NextResponse.json(detail ? rows.map(r => ({ nama: r.nama, yatim: !!r.yatim })) : rows.map(r => r.nama));
  } catch (e) {
    console.error('GET /api/siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal ambil data siswa: ' + e.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin' }, { status: 403 });

  const { kelas, nama, yatim } = await req.json();
  if (DEMO_MODE) return NextResponse.json({ sukses: true });
  if (!(await kelasValid(kelas)) || !nama) return NextResponse.json({ sukses: false, pesan: 'Data gak valid' });

  try {
    throwIfError(await db().from('siswa').update({ yatim: !!yatim }).eq('kelas', kelas).eq('nama', nama));
    return NextResponse.json({ sukses: true });
  } catch (e) {
    console.error('PATCH /api/siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal update status yatim: ' + e.message }, { status: 500 });
  }
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa mengelola siswa' });

  const { kelas, nama } = await req.json();
  const daftarNama = daftarNamaSiswa(nama);
  if (daftarNama.length === 0) return NextResponse.json({ sukses: false, pesan: 'Nama tidak boleh kosong' });
  if (daftarNama.length > 300) return NextResponse.json({ sukses: false, pesan: 'Maksimal 300 nama sekali tambah' });
  if (daftarNama.some(n => n.length > 100)) return NextResponse.json({ sukses: false, pesan: 'Ada nama lebih dari 100 karakter' });

  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `${daftarNama.length} siswa berhasil ditambahkan ke ${kelas} (demo, gak tersimpan)` });
  if (!(await kelasValid(kelas))) return NextResponse.json({ sukses: false, pesan: 'Kelas gak valid' });

  try {
    const [, bulan, tahun] = tanggalJakarta().tanggal.split('/').map(Number);
    const angkatan = angkatanUntuk(kelas, tahun, bulan);
    // unique(nama, kelas) nolak duplikat — yang sudah ada dilewati (ignoreDuplicates), sisanya masuk. `data` = baris yang benar-benar baru.
    const { data, error } = await db().from('siswa')
      .upsert(daftarNama.map(n => ({ nama: n, kelas, angkatan })), { onConflict: 'nama,kelas', ignoreDuplicates: true })
      .select('nama');
    if (error) throw new Error(error.message);

    const baru = new Set(data.map(r => r.nama));
    const dilewati = daftarNama.filter(n => !baru.has(n));
    if (baru.size === 0) return NextResponse.json({ sukses: false, pesan: daftarNama.length === 1 ? 'Nama siswa sudah ada di kelas ini' : `Semua ${daftarNama.length} nama sudah ada di kelas ini` });

    throwIfError(await db().from('log_aktivitas').insert([...baru].map(n => ({
      waktu: new Date().toISOString(), user_name: session.username, aksi: 'tambah-siswa', kelas, siswa: n, item: '', lama: '', baru: '', metode: '',
    }))));
    return NextResponse.json({
      sukses: true, angkatan,
      pesan: baru.size === 1 && dilewati.length === 0
        ? `${[...baru][0]} berhasil ditambahkan ke ${kelas}`
        : `${baru.size} siswa ditambahkan ke ${kelas} (angkatan ${angkatan})` + (dilewati.length ? `. Dilewati karena sudah ada: ${dilewati.join(', ')}` : ''),
    });
  } catch (e) {
    console.error('POST /api/siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal tambah siswa: ' + e.message });
  }
}

export async function DELETE(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa mengelola siswa' });

  const { kelas, nama } = await req.json();
  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `${nama} berhasil dihapus (demo, gak tersimpan)` });
  if (!(await kelasValid(kelas))) return NextResponse.json({ sukses: false, pesan: 'Kelas gak valid' });

  try {
    // Sebelum dihapus, catat "hapus-pembayaran" buat tiap item yang udah dibayar siswa ini — biar Kas
    // ngurangin balik "uang masuk"-nya, gak keitung masuk selamanya padahal siswanya udah dihapus.
    const siswaRow = throwIfError(await db().from('siswa').select('id').eq('kelas', kelas).eq('nama', nama).maybeSingle());
    if (siswaRow) {
      const pembayaranRows = throwIfError(
        await db().from('pembayaran').select('nominal, item_pembayaran(nama)').eq('siswa_id', siswaRow.id).gt('nominal', 0)
      );
      for (const p of pembayaranRows) {
        await logAction(session.username, 'hapus-pembayaran', kelas, nama, p.item_pembayaran?.nama || '', p.nominal, '');
      }
    }

    // on delete cascade di tabel pembayaran — hapus siswa otomatis ikut hapus semua data pembayarannya
    const { error, count } = await db().from('siswa').delete({ count: 'exact' }).eq('kelas', kelas).eq('nama', nama);
    if (error) throw new Error(error.message);
    if (!count) return NextResponse.json({ sukses: false, pesan: 'Siswa tidak ditemukan' });

    await logAction(session.username, 'hapus-siswa', kelas, nama, '', '', '');
    return NextResponse.json({ sukses: true, pesan: `${nama} berhasil dihapus` });
  } catch (e) {
    console.error('DELETE /api/siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal hapus siswa: ' + e.message });
  }
}

// Pindahin siswa (1 atau banyak) dari 1 kelas ke kelas lain. Data pembayaran ikut otomatis (foreign key siswa_id).
export async function PUT(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ sukses: false, pesan: 'Belum login' }, { status: 401 });
  if (session.role !== 'admin') return NextResponse.json({ sukses: false, pesan: 'Hanya admin yang bisa memindahkan siswa' }, { status: 403 });

  const { kelas, namaList, kelasTujuan } = await req.json();
  if (!Array.isArray(namaList) || namaList.length === 0) return NextResponse.json({ sukses: false, pesan: 'Pilih minimal 1 siswa' });
  if (kelas === kelasTujuan) return NextResponse.json({ sukses: false, pesan: 'Kelas tujuan harus beda dari kelas asal' });
  if (DEMO_MODE) return NextResponse.json({ sukses: true, pesan: `${namaList.length} siswa dipindah ke ${kelasTujuan} (demo, gak tersimpan)` });
  if (!(await kelasValid(kelas)) || !(await kelasValid(kelasTujuan))) return NextResponse.json({ sukses: false, pesan: 'Kelas gak valid' });

  try {
    const pindah = [], gagal = [];
    for (const nama of namaList) {
      // unique(nama, kelas) nolak kalau nama yang sama udah ada di kelas tujuan (error 23505)
      const { data, error } = await db().from('siswa').update({ kelas: kelasTujuan }).eq('kelas', kelas).eq('nama', nama).select('id');
      if (error) { gagal.push(`${nama} (${error.code === '23505' ? `sudah ada di ${kelasTujuan}` : error.message})`); continue; }
      if (!data.length) { gagal.push(`${nama} (tidak ditemukan)`); continue; }
      pindah.push(nama);
      await logAction(session.username, 'pindah-kelas', kelas, nama, `${kelas} → ${kelasTujuan}`, kelas, kelasTujuan);
    }
    const pesan = `${pindah.length} siswa dipindah ke ${kelasTujuan}` + (gagal.length ? `. Gagal: ${gagal.join(', ')}` : '');
    return NextResponse.json({ sukses: pindah.length > 0, pesan });
  } catch (e) {
    console.error('PUT /api/siswa gagal:', e);
    return NextResponse.json({ sukses: false, pesan: 'Gagal pindah kelas: ' + e.message });
  }
}
