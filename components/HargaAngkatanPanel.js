'use client';
import { useEffect, useState } from 'react';
import { Icon } from '@/lib/icons';
import { apiFetch } from '@/lib/api';
import { rp, formatRibuan, onlyDigits } from '@/lib/format';

// Harga tiap jenis pembayaran bisa beda per angkatan (siswa.angkatan). Kolom kosong = ikut harga standar item.
// Menyimpan lewat dialog "cek dulu" yang memperlihatkan harga lama → baru.
export function HargaAngkatanPanel({ askConfirm, tutupConfirm, popupSukses }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [angkatan, setAngkatan] = useState(null);
  const [edit, setEdit] = useState({}); // { [item_id]: string berformat ribuan }
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  function muat() {
    setError(null);
    return apiFetch('/api/harga-angkatan').then(r => r.json())
      .then(res => { if (res.items) { setData(res); setAngkatan(a => a ?? res.angkatan[0] ?? null); } else setError(res.pesan || 'Gagal memuat harga angkatan'); })
      .catch(() => setError('Gagal memuat harga angkatan'));
  }
  useEffect(() => { muat(); }, []);
  useEffect(() => { setEdit({}); setStatus(null); }, [angkatan]);

  if (error) return <div className="panel" style={{ gridColumn: '1 / -1' }}><div className="status gagal">{error}</div></div>;
  if (!data) return <div className="panel" style={{ gridColumn: '1 / -1' }}><div className="hint-text">Memuat harga angkatan...</div></div>;

  const tersimpan = (id) => data.harga[`${id}|${angkatan}`];
  const nilai = (id) => (edit[id] !== undefined ? edit[id] : tersimpan(id) != null ? formatRibuan(String(tersimpan(id))) : '');
  const berubah = data.items.filter(it => onlyDigits(nilai(it.id)) !== (tersimpan(it.id) != null ? String(tersimpan(it.id)) : ''));
  const label = (v) => (v === '' ? 'ikut harga standar' : rp(Number(v)));

  function simpan() {
    askConfirm(
      `Cek Harga Angkatan ${angkatan}`,
      'Harga baru dipakai untuk semua siswa angkatan ini — status lunas, sisa, dan tunggakan ikut berubah.',
      async () => {
        tutupConfirm();
        setLoading(true);
        const res = await apiFetch('/api/harga-angkatan', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ angkatan, harga: Object.fromEntries(berubah.map(it => [it.id, onlyDigits(nilai(it.id))])) }),
        }).then(r => r.json()).catch(() => ({ sukses: false, pesan: 'Koneksi gagal, harga belum tersimpan' }));
        setLoading(false);
        setStatus(res);
        popupSukses('Harga Disimpan', res);
        if (res.sukses) { setEdit({}); muat(); }
      },
      {
        tone: 'primary', confirmLabel: 'Simpan Harga', cancelLabel: 'Periksa Lagi',
        rows: berubah.map(it => {
          const lama = tersimpan(it.id) != null ? rp(tersimpan(it.id)) : `${it.nama === 'SPP' ? 'target per kelas' : rp(it.standar)} (standar)`;
          return { label: it.nama, sub: `Sebelumnya: ${lama}`, value: label(onlyDigits(nilai(it.id))) };
        }),
        total: { label: 'Item diubah', value: `${berubah.length}` },
      },
    );
  }

  return (
    <div className="panel" style={{ gridColumn: '1 / -1' }}>
      <div className="panel-title"><span className="ic-badge"><Icon name="layers" size={14} /></span> Harga per Angkatan</div>
      <div className="panel-desc">Harga tiap jenis pembayaran bisa beda untuk tiap angkatan. Kosongkan kolom = ikut harga standar. Angkatan = tahun siswa masuk kelas 1.</div>

      {!data.tersedia && (
        <div className="status gagal" style={{ textAlign: 'left' }}>
          Tabel <b>harga_angkatan</b> belum dibuat — jalankan <b>supabase-harga-angkatan.sql</b> di Supabase SQL Editor dulu. Sebelum itu semua angkatan memakai harga standar.
        </div>
      )}

      {data.angkatan.length === 0 ? <div className="hint-text">Belum ada siswa aktif, jadi belum ada angkatan.</div> : (
        <>
          <label htmlFor="harga-angkatan-pilih">Pilih Angkatan</label>
          <select id="harga-angkatan-pilih" value={angkatan ?? ''} onChange={e => setAngkatan(Number(e.target.value))} style={{ maxWidth: 260 }}>
            {data.angkatan.map(a => <option key={a} value={a}>Angkatan {a}</option>)}
          </select>

          <div className="item-manage-list" style={{ marginTop: 14, maxHeight: 460, overflowY: 'auto' }}>
            {data.items.map(it => {
              const dirubah = berubah.includes(it);
              return (
                <div key={it.id} className="item-manage-row" style={dirubah ? { background: 'rgb(var(--c-accent-container) / .5)' } : undefined}>
                  <label htmlFor={`harga-${it.id}`} style={{ flex: 1, margin: 0, color: 'inherit', fontWeight: 600, fontSize: 13.5 }}>
                    {it.nama}
                    <span className="target" style={{ display: 'block', fontWeight: 400 }}>
                      {it.nama === 'SPP' ? 'SPP per bulan — standar: target per kelas' : it.standar ? `Standar ${rp(it.standar)}` : 'Standar: tanpa target'}
                    </span>
                  </label>
                  <input
                    id={`harga-${it.id}`} type="text" inputMode="numeric" value={nilai(it.id)} placeholder="ikut standar"
                    onChange={e => setEdit(prev => ({ ...prev, [it.id]: formatRibuan(e.target.value) }))}
                    style={{ width: 150, margin: 0 }} disabled={!data.tersedia}
                  />
                </div>
              );
            })}
          </div>

          <button disabled={loading || berubah.length === 0 || !data.tersedia} onClick={simpan} className="btn-icon" style={{ marginTop: 14, maxWidth: 320 }}>
            {loading ? <span className="spinner" /> : <Icon name="save" size={15} />} Simpan Harga Angkatan {angkatan} {berubah.length > 0 ? `(${berubah.length} diubah)` : ''}
          </button>
          {status && <div className={`status ${status.sukses ? 'sukses' : 'gagal'}`}>{status.pesan}</div>}
        </>
      )}
    </div>
  );
}
