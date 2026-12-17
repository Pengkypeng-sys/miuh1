'use client';
import { Icon } from '@/lib/icons';
import { initials } from '@/lib/format';

export function SiswaTab({ p }) {
  const {
    kelasSiswa, setKelasSiswa, kelasList, namaBaru, setNamaBaru, tambahSiswa, loadingSiswa,
    siswaHapus, setSiswaHapus, siswaHapusList, hapusSiswa, statusSiswa,
    cariSiswaKelola, setCariSiswaKelola,
    siswaDetailList, toggleYatim,
    namaKelasBaru, setNamaKelasBaru, tambahKelas, hapusKelas, rombelBaru, setRombelBaru, buatRombel,
    siswaPilih, setSiswaPilih, kelasTujuan, setKelasTujuan, pindahKelas,
  } = p;

  return (
    <div className="bayar-grid">
      <div className="panel">
        <div className="panel-title"><span className="ic-badge"><Icon name="userPlus" size={14} /></span> Kelola Siswa</div>
        <div className="panel-desc">Tambah atau hapus siswa dari kelas tertentu</div>

        <label>Pilih Kelas</label>
        <select value={kelasSiswa} onChange={e => setKelasSiswa(e.target.value)}>
          {kelasList.map(k => <option key={k} value={k}>{k}</option>)}
        </select>
        {!/^KELAS [1-6]$/.test(kelasSiswa) && kelasSiswa && (
          <button disabled={loadingSiswa} className="ghost-danger btn-icon" style={{ width: '100%' }} onClick={hapusKelas}>
            <Icon name="trash" size={14} /> Hapus Kelas {kelasSiswa} (harus kosong)
          </button>
        )}

        <label>Buat Rombel KELAS 1–6 Sekaligus</label>
        <input value={rombelBaru} onChange={e => setRombelBaru(e.target.value)} placeholder="rombel dipisah koma: A,B,C" maxLength={30} onKeyDown={e => e.key === 'Enter' && buatRombel()} />
        <div className="hint-text">Contoh A,B,C → KELAS 1-A, 1-B, 1-C … 6-A, 6-B, 6-C. Yang sudah ada dilewati.</div>
        <button disabled={loadingSiswa} onClick={buatRombel} className="btn-icon">
          {loadingSiswa ? <span className="spinner" /> : <Icon name="plus" size={15} />} Buat Kelas Berombel
        </button>

        <hr className="field-divider" />

        <label htmlFor="kelas-nama-baru">Tambah Kelas Baru (beri nama)</label>
        <input id="kelas-nama-baru" value={namaKelasBaru} onChange={e => setNamaKelasBaru(e.target.value)} placeholder="contoh: KELAS 1-D" maxLength={30} onKeyDown={e => e.key === 'Enter' && tambahKelas()} />
        <button disabled={loadingSiswa} onClick={tambahKelas} className="btn-icon">
          {loadingSiswa ? <span className="spinner" /> : <Icon name="plus" size={15} />} Tambah Kelas
        </button>

        <hr className="field-divider" />

        <label htmlFor="siswa-nama-baru">Tambah Nama Siswa Baru</label>
        <textarea
          id="siswa-nama-baru" rows={4} value={namaBaru} onChange={e => setNamaBaru(e.target.value)}
          placeholder={'Satu nama per baris — boleh tempel banyak nama sekaligus dari Excel/Word\nAHMAD FAUZI\nSITI AMINAH'}
        />
        <div className="hint-text">Angkatan terisi otomatis dari tahun ajaran dan tingkat kelas — angkatan baru muncul sendiri tiap tahun ajaran.</div>
        <button disabled={loadingSiswa} onClick={tambahSiswa} className="btn-icon">
          {loadingSiswa ? <span className="spinner" /> : <Icon name="plus" size={15} />} Tambah Siswa
        </button>

        <hr className="field-divider" />

        <label htmlFor="siswa-kelas-tujuan">Pindah {siswaPilih.length} Siswa Tercentang ke Kelas</label>
        <select id="siswa-kelas-tujuan" value={kelasTujuan} onChange={e => setKelasTujuan(e.target.value)}>
          <option value="">— pilih kelas tujuan —</option>
          {kelasList.filter(k => k !== kelasSiswa).map(k => <option key={k} value={k}>{k}</option>)}
        </select>
        <button disabled={loadingSiswa || siswaPilih.length === 0 || !kelasTujuan} onClick={pindahKelas} className="btn-icon">
          {loadingSiswa ? <span className="spinner" /> : <Icon name="trendingUp" size={15} />} Pindahkan Kelas
        </button>

        <hr className="field-divider" />

        <label htmlFor="siswa-hapus-pilih">Siswa Dipilih untuk Dihapus</label>
        <select id="siswa-hapus-pilih" value={siswaHapus} onChange={e => setSiswaHapus(e.target.value)}>
          {siswaHapusList.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button disabled={loadingSiswa} className="ghost-danger btn-icon" style={{ width: '100%' }} onClick={hapusSiswa}>
          {loadingSiswa ? <span className="spinner" /> : <Icon name="trash" size={14} />} Hapus Siswa Ini
        </button>

        {statusSiswa && <div className={`status ${statusSiswa.sukses ? 'sukses' : 'gagal'}`}>{statusSiswa.pesan}</div>}
      </div>

      <div className="panel">
        <div className="panel-title"><span className="ic-badge"><Icon name="list" size={14} /></span> Daftar Siswa — {kelasSiswa}</div>
        <div className="panel-desc">{siswaHapusList.length} siswa terdaftar — klik untuk pilih target hapus</div>

        <div className="search-box" style={{ marginBottom: 12 }}>
          <span className="search-ic"><Icon name="search" size={15} /></span>
          <input value={cariSiswaKelola} onChange={e => setCariSiswaKelola(e.target.value)} placeholder="cari nama siswa..." />
        </div>

        <div className="table-wrap" style={{ maxHeight: 420, overflowY: 'auto' }}>
          <table className="matrix-table" style={{ tableLayout: 'auto' }}>
            <thead><tr>
              <th style={{ width: 36 }}><input type="checkbox" checked={siswaHapusList.length > 0 && siswaPilih.length === siswaHapusList.length} onChange={e => setSiswaPilih(e.target.checked ? siswaHapusList : [])} title="Pilih semua" /></th>
              <th style={{ textAlign: 'left' }}>Nama Siswa</th><th>Yatim (SPP Gratis)</th>
            </tr></thead>
            <tbody>
              {siswaHapusList.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--muted)' }}>Belum ada siswa di kelas ini</td></tr>}
              {siswaHapusList.filter(s => s.toLowerCase().includes(cariSiswaKelola.toLowerCase())).map(s => {
                const yatim = siswaDetailList.find(d => d.nama === s)?.yatim || false;
                return (
                  <tr key={s} className={s === siswaHapus ? 'selected' : ''} onClick={() => setSiswaHapus(s)} style={{ cursor: 'pointer' }}>
                    <td onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={siswaPilih.includes(s)} onChange={e => setSiswaPilih(e.target.checked ? [...siswaPilih, s] : siswaPilih.filter(n => n !== s))} />
                    </td>
                    <td style={{ textAlign: 'left' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="avatar-sm">{initials(s)}</span> {s}
                      </span>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={yatim} onChange={e => toggleYatim(s, e.target.checked)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
