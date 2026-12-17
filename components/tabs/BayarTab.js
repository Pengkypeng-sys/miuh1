'use client';
import { useState, useRef } from 'react';
import { Icon } from '@/lib/icons';
import { apiFetch } from '@/lib/api';
import { hitungStatus } from '@/lib/target';
import {
  rp, rpSigned, rpSingkat, formatRibuan, targetSebenarnya,
  BULAN_LIST, BUKU_KELAS_MAP, PPDB_HARGA_ACUAN, BUKU_HARGA_ACUAN, METODE_TABUNGAN,
} from '@/lib/format';

export function BayarTab({ p }) {
  const {
    kelas, setKelas, kelasList, siswa: siswaKetik, setSiswa, siswaList, siswaValid,
    ppdbOn, setPpdbOn, ppdbGel, setPpdbGel, ppdbGender, setPpdbGender, ppdbNominal, setPpdbNominal,
    bukuOn, setBukuOn, bukuKelasPilih, setBukuKelasPilih, bukuNominal, setBukuNominal,
    sppOn, setSppOn, sppBulan, setSppBulan, sppNominal, setSppNominal, tabunganOn, setTabunganOn, tabunganNominal, setTabunganNominal,
    sppBulananStatus,
    itemListBayar: itemList, checkedItems, toggleCheckedItem, nominalPerItem, setNominalPerItem, modePerItem, setModePerItem,
    role, metodeBayar, setMetodeBayar, loadingBtn, submitData, statusBayar, kwitansi, setKwitansi, nama,
    showKwitansiPopup, setShowKwitansiPopup,
    itemValues, loadingRingkasan, kolom, setKolom,
    showPindah, setShowPindah, pindahKeKolom, setPindahKeKolom, pindahNominal, setPindahNominal, loadingPindah, pindahPembayaran, hapusData,
    kelasDetail, loadingDetail, bulanDetailPilih, setBulanDetailPilih, tahunDetailPilih, setTahunDetailPilih,
  } = p;
  // `siswaKetik` = isi kolom (bisa setengah jadi); `siswa` = nama yang benar-benar ada di daftar kelas — dipakai semua
  // ringkasan, tombol hapus, riwayat, dan saldo. Nama sembarang tidak lagi memunculkan siswa palsu.
  const siswa = siswaValid ? siswaKetik : '';
  const [tampilkanLunas, setTampilkanLunas] = useState(true);
  const [bukaKunci, setBukaKunci] = useState(new Set()); // kolom yang dibuka manual sama admin buat koreksi
  const [cariSiswaGuru, setCariSiswaGuru] = useState('');
  const [itemFilterGuru, setItemFilterGuru] = useState([]); // [] = semua item; array of kolom (string)
  const [showItemFilterGuru, setShowItemFilterGuru] = useState(false);
  const [showKwitansiManual, setShowKwitansiManual] = useState(false);
  const [riwayatList, setRiwayatList] = useState([]);
  const [loadingRiwayat, setLoadingRiwayat] = useState(false);
  const [riwayatDipilih, setRiwayatDipilih] = useState([]); // index array

  async function muatRiwayat() {
    if (!siswa) return;
    setLoadingRiwayat(true);
    setRiwayatDipilih([]);
    const res = await apiFetch(`/api/riwayat-transaksi?kelas=${encodeURIComponent(kelas)}&siswa=${encodeURIComponent(siswa)}`).then(r => r.json());
    setRiwayatList(res.transaksi || []);
    setLoadingRiwayat(false);
  }

  function buatKwitansiManual() {
    const dipilih = riwayatDipilih.map(i => riwayatList[i]);
    if (dipilih.length === 0) return;
    setKwitansi({
      siswa, kelas, metode: dipilih[0].metode, petugas: nama,
      waktu: dipilih.length === 1 ? `${dipilih[0].tanggal} (kwitansi ulang)` : `Rangkuman ${dipilih.length} transaksi (kwitansi ulang)`,
      items: dipilih.map(t => ({ nama: `${t.item} (${t.tanggal})`, nominal: t.nominal })),
      total: dipilih.reduce((s, t) => s + t.nominal, 0),
    });
    setShowKwitansiManual(false);
    setShowKwitansiPopup(true);
  }

  const kwitansiRef = useRef(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  async function downloadKwitansiPng() {
    if (!kwitansiRef.current) return;
    setDownloadingPng(true);
    // .print-kop (kop sekolah) defaultnya display:none di layar, cuma nongol pas print — nyalain
    // sementara biar ikut kefoto, matiin lagi abis selesai.
    const kop = kwitansiRef.current.querySelector('.print-kop');
    if (kop) kop.style.display = 'flex';
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(kwitansiRef.current, { scale: 2, backgroundColor: '#ffffff' });
    if (kop) kop.style.display = '';
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `kwitansi-${kwitansi?.siswa || 'siswa'}.png`;
    a.click();
    setDownloadingPng(false);
  }

  // Wali kelas (role guru): akun read-only, cuma pilih kelas terus liat tabel semua siswa x status
  // lunas/belum lunas sekaligus — gak perlu klik satu-satu, gak ada akses input/edit pembayaran.
  if (role === 'guru') {
    const siswaCocok = kelasDetail?.siswa.filter(s => s.nama.toLowerCase().includes(cariSiswaGuru.toLowerCase())) || [];
    const itemsShown = kelasDetail?.items.filter(it => itemFilterGuru.length === 0 || itemFilterGuru.includes(String(it.kolom))) || [];
    return (
      <div className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title"><span className="ic-badge"><Icon name="students" size={14} /></span> Status Pembayaran Siswa — {kelas}</div>
            <div className="panel-desc">Semua siswa sekelas, status lunas/belum lunas per item</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select style={{ width: 'auto', margin: 0 }} value={kelas} onChange={e => setKelas(e.target.value)}>
              {kelasList.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <select style={{ width: 'auto', margin: 0 }} value={bulanDetailPilih} onChange={e => setBulanDetailPilih(e.target.value === 'semua' ? 'semua' : Number(e.target.value))} title="Bulan SPP yang ditampilin">
              {BULAN_LIST.map((b, i) => <option key={b} value={i + 1}>{b}</option>)}
              <option value="semua">Semua Bulan</option>
            </select>
            <input type="number" style={{ width: 90, margin: 0 }} value={tahunDetailPilih} onChange={e => setTahunDetailPilih(Number(e.target.value))} title="Tahun SPP yang ditampilin" />
            {kelasDetail && (
              <button className="secondary action-btn btn-icon" onClick={() => setShowItemFilterGuru(v => !v)}>
                <Icon name="filter" size={14} /> {itemFilterGuru.length === 0 ? 'Semua Item' : `${itemFilterGuru.length} item dipilih`}
              </button>
            )}
          </div>
        </div>

        {kelasDetail && showItemFilterGuru && (
          <div style={{ padding: '10px 12px', marginBottom: 12, background: '#f8faf9', border: '1px solid #e2e8e5', borderRadius: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '4px 8px' }}>
              {kelasDetail.items.map(it => (
                <label key={it.kolom} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 400, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  <input
                    type="checkbox" style={{ flexShrink: 0 }}
                    checked={itemFilterGuru.includes(String(it.kolom))}
                    onChange={() => setItemFilterGuru(cur => {
                      const k = String(it.kolom);
                      return cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k];
                    })}
                  />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.nama}</span>
                </label>
              ))}
            </div>
            {itemFilterGuru.length > 0 && (
              <button className="secondary action-btn" style={{ fontSize: 12, padding: '3px 10px', marginTop: 8 }} onClick={() => setItemFilterGuru([])}>Reset</button>
            )}
          </div>
        )}

        <div className="search-box" style={{ margin: '12px 0' }}>
          <span className="search-ic"><Icon name="search" size={15} /></span>
          <input value={cariSiswaGuru} onChange={e => setCariSiswaGuru(e.target.value)} placeholder="cari nama siswa..." />
        </div>

        {loadingDetail && <div className="hint-text">Memuat...</div>}
        {!loadingDetail && kelasDetail && (
          <div className="table-wrap" style={{ maxHeight: 600, overflowY: 'auto' }}>
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Nama Siswa</th>
                  {itemsShown.map(it => <th key={it.kolom}>{it.nama}</th>)}
                </tr>
              </thead>
              <tbody>
                {siswaCocok.length === 0 && (
                  <tr><td colSpan={itemsShown.length + 1} style={{ textAlign: 'center', color: 'var(--muted)' }}>Tidak ada siswa yang cocok</td></tr>
                )}
                {siswaCocok.map(s => (
                  <tr key={s.nama}>
                    <td>{s.nama}</td>
                    {itemsShown.map(it => {
                      const val = Number(s.values[it.kolom]) || 0;
                      const ket = s.keterangan?.[it.kolom];
                      const target = targetSebenarnya(it.nama, ket, s.targets?.[it.kolom] ?? it.target);
                      const status = hitungStatus(val, target);
                      const sisa = target ? target - val : null;
                      const ketSuffix = ket ? ` (${ket})` : '';
                      const tooltip = status === 'lunas'
                        ? `Lunas${ketSuffix} — ${rp(val)}`
                        : status === 'cicil'
                        ? `Sudah masuk${ketSuffix} ${rp(val)}${target ? `, sisa ${rp(sisa)}` : ''}`
                        : target ? `Belum bayar${ketSuffix} — target ${rp(target)}` : `Belum bayar${ketSuffix}`;
                      const teks = status === 'lunas' ? 'Lunas'
                        : status === 'cicil' ? `${rpSingkat(val)}/${rpSingkat(target)}`
                        : target > 0 ? `-${rpSingkat(target)}` : 'Belum';
                      return (
                        <td key={it.kolom} title={tooltip}>
                          <span className={`status-chip ${status}`}>{teks}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bayar-grid" style={{ alignItems: 'start' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="panel">
        <div className="panel-title"><span className="ic-badge"><Icon name="edit" size={14} /></span> Input Pembayaran</div>
        <div className="panel-desc">Centang item yang dibayar (bisa lebih dari 1), isi nominalnya, pilih metode</div>

        <label>Pilih Kelas</label>
        <select value={kelas} onChange={e => setKelas(e.target.value)}>
          {kelasList.map(k => <option key={k} value={k}>{k}</option>)}
        </select>

        <label htmlFor="bayar-nama-siswa">Nama Siswa</label>
        <input
          id="bayar-nama-siswa"
          list="daftar-siswa-bayar"
          value={siswaKetik}
          onChange={e => setSiswa(e.target.value)}
          onFocus={e => e.target.select()}
          placeholder={siswaList.length === 0 ? 'Belum ada siswa di kelas ini' : 'ketik atau pilih nama siswa...'}
        />
        <datalist id="daftar-siswa-bayar">
          {siswaList.map(s => <option key={s} value={s} />)}
        </datalist>
        {siswaKetik && !siswaValid && (
          <div className="hint-text" style={{ color: 'rgb(var(--c-error))' }}>
            Nama belum cocok dengan daftar siswa {kelas}. Pilih dari daftar yang muncul saat mengetik.
          </div>
        )}

        <hr className="field-divider" />

        <label>Item yang Dibayar <span style={{ fontWeight: 'normal', color: 'var(--muted)' }}>(nominal &lt;1000 otomatis dikali 1000)</span></label>
        <div className="checkout-list" style={{ maxHeight: 480, overflowY: 'auto' }}>
          <div className="checkout-row">
            <label className="checkout-check">
              <input type="checkbox" checked={ppdbOn} onChange={e => { setPpdbOn(e.target.checked); if (!e.target.checked) { setPpdbGel(''); setPpdbGender(''); setPpdbNominal(''); } }} />
              <span className="nm">PPDB</span>
            </label>
            {ppdbOn && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 6 }}>
                <select value={ppdbGel} onChange={e => setPpdbGel(e.target.value)}>
                  <option value="">Pilih Gelombang</option>
                  <option value="1">Gel.1</option>
                  <option value="2">Gel.2</option>
                  <option value="3">Gel.3</option>
                </select>
                <select value={ppdbGender} onChange={e => setPpdbGender(e.target.value)}>
                  <option value="">Pilih Jenis Kelamin</option>
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
                {ppdbGel && ppdbGender && (
                  <>
                    <input
                      type="text" inputMode="numeric" className="checkout-nominal"
                      placeholder="nominal PPDB"
                      value={ppdbNominal}
                      onChange={e => setPpdbNominal(formatRibuan(e.target.value))}
                    />
                    <div className="hint-text" style={{ width: '100%' }}>Harga acuan: Rp {PPDB_HARGA_ACUAN[`${ppdbGel}-${ppdbGender}`].toLocaleString('id-ID')} — bisa diubah kalau beda</div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="checkout-row">
            <label className="checkout-check">
              <input type="checkbox" checked={bukuOn} onChange={e => { setBukuOn(e.target.checked); if (!e.target.checked) { setBukuKelasPilih(''); setBukuNominal(''); } }} />
              <span className="nm">BUKU</span>
            </label>
            {bukuOn && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 6 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, width: '100%' }}>
                  {Object.keys(BUKU_KELAS_MAP).map(k => {
                    const item = itemList.find(i => i.nama === BUKU_KELAS_MAP[k]);
                    const val = Number(itemValues[item?.kolom]) || 0;
                    const lunas = item && item.target > 0 && hitungStatus(val, item.target) === 'lunas';
                    const kunciKey = `buku-${k}`;
                    const terkunci = lunas && !bukaKunci.has(kunciKey);
                    return (
                      <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 400, whiteSpace: 'nowrap', opacity: terkunci ? 0.55 : 1 }} title={terkunci ? 'Udah lunas, gak bisa disetor lagi' : ''}>
                        <input type="checkbox" checked={bukuKelasPilih === k} disabled={terkunci} onChange={() => setBukuKelasPilih(bukuKelasPilih === k ? '' : k)} />
                        {k}
                        {lunas && <span className="status-chip lunas" style={{ fontSize: 9, padding: '0 5px' }}>Lunas</span>}
                        {lunas && role === 'admin' && (
                          <button type="button" onClick={e => { e.preventDefault(); setBukaKunci(prev => terkunci ? new Set(prev).add(kunciKey) : (() => { const n = new Set(prev); n.delete(kunciKey); return n; })()); }}
                            style={{ fontSize: 9, padding: '0 5px', background: 'none', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}>
                            {terkunci ? 'Buka kunci' : 'Kunci lagi'}
                          </button>
                        )}
                      </label>
                    );
                  })}
                </div>
                {bukuKelasPilih && (
                  <>
                    <input
                      type="text" inputMode="numeric" className="checkout-nominal"
                      placeholder={`nominal ${BUKU_KELAS_MAP[bukuKelasPilih]}`}
                      value={bukuNominal}
                      onChange={e => setBukuNominal(formatRibuan(e.target.value))}
                    />
                    <div className="hint-text" style={{ width: '100%' }}>Harga acuan: Rp {BUKU_HARGA_ACUAN[bukuKelasPilih].toLocaleString('id-ID')} — bisa diubah kalau beda</div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="checkout-row">
            <label className="checkout-check">
              <input type="checkbox" checked={sppOn} onChange={e => { setSppOn(e.target.checked); if (!e.target.checked) { setSppBulan([]); setSppNominal(''); setTabunganOn(false); setTabunganNominal(''); } }} />
              <span className="nm">SPP</span>
            </label>
            {sppOn && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%', marginTop: 6 }}>
                {sppBulananStatus.yatim && <div className="hint-text" style={{ width: '100%' }}>Siswa yatim — SPP gratis, semua bulan otomatis lunas</div>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, width: '100%' }}>
                  {BULAN_LIST.map((b, i) => {
                    const nominalBulan = sppBulananStatus.perBulan[i + 1] || 0;
                    const lunas = sppBulananStatus.target > 0 && nominalBulan >= sppBulananStatus.target;
                    const kunciKey = `spp-${b}`;
                    const terkunci = lunas && !bukaKunci.has(kunciKey);
                    return (
                      <label key={b} style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 400, opacity: terkunci ? 0.55 : 1 }} title={terkunci ? `Lunas — ${b} udah disetor penuh` : nominalBulan > 0 ? `Nyicil, udah masuk Rp ${nominalBulan.toLocaleString('id-ID')}` : ''}>
                        <input
                          type="checkbox"
                          checked={sppBulan.includes(b)}
                          disabled={terkunci}
                          onChange={e => setSppBulan(prev => e.target.checked ? [...prev, b] : prev.filter(x => x !== b))}
                        />
                        {b}
                        {lunas && <span className="status-chip lunas" style={{ fontSize: 9, padding: '0 5px' }}>{sppBulananStatus.yatim ? 'Gratis' : 'Lunas'}</span>}
                        {!lunas && nominalBulan > 0 && <span className="status-chip cicil" style={{ fontSize: 9, padding: '0 5px' }}>Nyicil</span>}
                        {lunas && role === 'admin' && !sppBulananStatus.yatim && (
                          <button type="button" onClick={e => { e.preventDefault(); setBukaKunci(prev => terkunci ? new Set(prev).add(kunciKey) : (() => { const n = new Set(prev); n.delete(kunciKey); return n; })()); }}
                            style={{ fontSize: 9, padding: '0 5px', background: 'none', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}>
                            {terkunci ? 'Buka kunci' : 'Kunci lagi'}
                          </button>
                        )}
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text" inputMode="numeric" className="checkout-nominal"
                  placeholder="nominal SPP"
                  value={sppNominal}
                  onChange={e => setSppNominal(formatRibuan(e.target.value))}
                />
                <label className="mode-toggle" style={{ width: '100%' }}>
                  <input type="checkbox" checked={tabunganOn} onChange={e => { setTabunganOn(e.target.checked); if (!e.target.checked) setTabunganNominal(''); }} />
                  Sertakan Tabungan Wajib <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(dicatat terpisah, laporan sendiri)</span>
                </label>
                {tabunganOn && (
                  <input
                    type="text" inputMode="numeric" className="checkout-nominal"
                    placeholder="nominal Tabungan Wajib"
                    value={tabunganNominal}
                    onChange={e => setTabunganNominal(formatRibuan(e.target.value))}
                  />
                )}
              </div>
            )}
          </div>

          <div className="checkout-grid">
          {itemList.filter(i => !i.nama.startsWith('PPDB') && !/^BUKU \d/.test(i.nama) && i.nama !== 'SPP' && i.nama !== 'TABUNGAN WAJIB').map(i => {
            const checked = checkedItems.has(i.kolom);
            const val = Number(itemValues[i.kolom]) || 0;
            const status = hitungStatus(val, i.target);
            // Item yang beneran udah lunas (target asli, bukan "tanpa target") dikunci — staf gak bisa
            // nyetor lagi ke item yang udah kelar. Admin bisa buka manual per item buat koreksi.
            const lunas = i.target > 0 && status === 'lunas';
            const kunciKey = `item-${i.kolom}`;
            const terkunci = lunas && !bukaKunci.has(kunciKey);
            return (
              <div key={i.kolom} className={`checkout-row ${checked ? 'checked full' : ''}`} style={terkunci ? { opacity: 0.55 } : undefined}>
                <label className="checkout-check" title={terkunci ? 'Udah lunas, gak bisa disetor lagi' : ''}>
                  <input type="checkbox" checked={checked} disabled={terkunci} onChange={() => toggleCheckedItem(i.kolom)} />
                  <Icon name={i.icon || 'receipt'} size={13} />
                  <span className="nm">{i.nama}</span>
                  {status !== 'belum' && (
                    <span className={`status-chip ${status}`} style={{ fontSize: 10 }}>{status === 'lunas' ? '✓ Lunas' : 'Nyicil'}</span>
                  )}
                  {lunas && role === 'admin' && (
                    <button type="button" onClick={e => { e.preventDefault(); setBukaKunci(prev => terkunci ? new Set(prev).add(kunciKey) : (() => { const n = new Set(prev); n.delete(kunciKey); return n; })()); }}
                      style={{ fontSize: 9, padding: '0 5px', background: 'none', border: '1px solid var(--border)', borderRadius: 4, cursor: 'pointer' }}>
                      {terkunci ? 'Buka kunci' : 'Kunci lagi'}
                    </button>
                  )}
                </label>
                {checked && (
                  <>
                    <input
                      type="text" inputMode="numeric" className="checkout-nominal"
                      placeholder={modePerItem[i.kolom] === 'set' ? 'nilai total yang benar' : 'nominal setoran'}
                      value={nominalPerItem[i.kolom] || ''}
                      onChange={e => setNominalPerItem(prev => ({ ...prev, [i.kolom]: formatRibuan(e.target.value) }))}
                    />
                    {role === 'admin' && (
                      <label className="mode-toggle">
                        <input
                          type="checkbox"
                          checked={modePerItem[i.kolom] === 'set'}
                          onChange={e => setModePerItem(prev => ({ ...prev, [i.kolom]: e.target.checked ? 'set' : 'tambah' }))}
                        />
                        Timpa nilai langsung (koreksi salah input, bukan nambah)
                      </label>
                    )}
                  </>
                )}
              </div>
            );
          })}
          </div>
        </div>

        <label>Metode Pembayaran</label>
        <select value={metodeBayar} onChange={e => setMetodeBayar(e.target.value)}>
          <option value="Cash">💵 Cash</option>
          <option value="Transfer">🏦 Transfer</option>
          <option value="QRIS">📱 QRIS</option>
          <option value={METODE_TABUNGAN}>🐷 Tabungan Wajib (potong saldo)</option>
        </select>
        {siswa && (() => {
          const itemT = itemList.find(i => i.nama === 'TABUNGAN WAJIB');
          const saldo = Number(itemValues[itemT?.kolom]) || 0;
          return (
            <div className="hint-text" style={{ marginTop: 6 }}>
              Saldo Tabungan Wajib {siswa}: <b>{rp(saldo)}</b>
              {metodeBayar === METODE_TABUNGAN && ' — total pembayaran otomatis dipotong dari saldo ini.'}
            </div>
          );
        })()}

        <button disabled={loadingBtn} onClick={submitData} className="btn-icon">
          {loadingBtn ? <span className="spinner" /> : <Icon name="save" size={16} />} Simpan {checkedItems.size > 0 ? `(${checkedItems.size} item)` : ''}
        </button>
        {statusBayar && <div className={`status ${statusBayar.sukses ? 'sukses' : 'gagal'}`}>{statusBayar.pesan}</div>}
      </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <div className="panel-title"><span className="ic-badge"><Icon name="list" size={14} /></span> Ringkasan Pembayaran Siswa</div>
            <div className="panel-desc">Item yang belum lunas / masih nyicil — yang udah lunas otomatis disembunyiin</div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 400, whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={tampilkanLunas} onChange={e => setTampilkanLunas(e.target.checked)} /> Tampilkan yang lunas
          </label>
        </div>

        {siswa && (
          <div className="siswa-card">
            <div className="avatar">{siswa.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()}</div>
            <div>
              <div className="nm">{siswa}</div>
              <div className="kl">{kelas}</div>
            </div>
          </div>
        )}

        {loadingRingkasan && (
          <div className="item-status-list">
            {[0, 1, 2].map(k => <div key={k} className="skeleton-row" />)}
          </div>
        )}
        {!loadingRingkasan && (() => {
          const rows = itemList.filter(i => {
            // Item varian PPDB/BUKU (6+3 kemungkinan) cuma ditampilin kalau siswa ini emang punya
            // catatan bayar di varian itu — kalau semua ditampilin defaultnya numpuk 9 baris "belum bayar".
            const isVarian = i.nama.startsWith('PPDB') || /^BUKU \d/.test(i.nama);
            if (isVarian && !(Number(itemValues[i.kolom]) > 0)) return false;
            if (tampilkanLunas) return true;
            const ket = itemValues.__keterangan?.[i.kolom];
            const target = targetSebenarnya(i.nama, ket, i.target);
            return hitungStatus(Number(itemValues[i.kolom]) || 0, target) !== 'lunas';
          });
          return (
            <div className="table-wrap" style={{ maxHeight: 480, overflowY: 'auto' }}>
              <table className="matrix-table" style={{ tableLayout: 'auto' }}>
                <thead>
                  <tr><th>Item</th><th>Status</th><th className="num">Dibayar</th><th className="num">Target</th><th className="num">Sisa</th></tr>
                </thead>
                <tbody>
                  {rows.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)' }}>Gak ada item yang cocok</td></tr>}
                  {rows.map(i => {
                    const val = Number(itemValues[i.kolom]) || 0;
                    const ket = itemValues.__keterangan?.[i.kolom];
                    const target = targetSebenarnya(i.nama, ket, i.target);
                    const status = hitungStatus(val, target);
                    const sisa = target ? target - val : null;
                    return (
                      <tr
                        key={i.kolom} className={String(i.kolom) === String(kolom) ? 'selected' : ''}
                        onClick={() => setKolom(i.kolom)} style={{ cursor: 'pointer' }}
                      >
                        <td>{i.nama}{ket ? <span style={{ color: 'var(--muted)', fontWeight: 400 }}> ({ket})</span> : ''}</td>
                        <td><span className={`status-chip ${status}`}>{status === 'lunas' ? 'Lunas' : status === 'cicil' ? 'Nyicil' : 'Belum'}</span></td>
                        <td className="num">{rp(val)}</td>
                        <td className="num">{target ? rp(target) : '—'}</td>
                        <td className="num" style={{ color: sisa > 0 ? 'var(--gold)' : sisa < 0 ? 'var(--primary)' : undefined, fontWeight: sisa ? 600 : 400 }}>
                          {sisa ? rpSigned(sisa) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          );
        })()}

        {role === 'admin' && siswa && kolom && Number(itemValues[kolom]) > 0 && (
          <div className="fix-actions">
            <button className="secondary btn-icon" style={{ width: 'auto' }} onClick={() => setShowPindah(v => !v)}>
              <Icon name="refresh" size={13} /> Salah pilih item? Pindahkan
            </button>

            {showPindah && (
              <div className="pindah-box">
                <div className="hint-text" style={{ marginTop: 0, marginBottom: 8 }}>
                  Pindahkan dari "<b>{itemList.find(i => String(i.kolom) === String(kolom))?.nama}</b>" ke item lain
                </div>
                <select value={pindahKeKolom} onChange={e => setPindahKeKolom(e.target.value)}>
                  <option value="">Pilih item tujuan...</option>
                  {itemList.filter(i => String(i.kolom) !== String(kolom)).map(i => (
                    <option key={i.kolom} value={i.kolom}>{i.nama}</option>
                  ))}
                </select>
                <input
                  type="text" inputMode="numeric"
                  placeholder={`nominal (kosongin = pindah semua Rp ${rp(itemValues[kolom])})`}
                  value={pindahNominal}
                  onChange={e => setPindahNominal(formatRibuan(e.target.value))}
                />
                <button disabled={loadingPindah} onClick={pindahPembayaran} className="btn-icon">
                  {loadingPindah ? <span className="spinner" /> : <Icon name="refresh" size={14} />} Pindahkan Sekarang
                </button>
              </div>
            )}
          </div>
        )}

        {role === 'admin' && siswa && kolom && (
          <button
            className="ghost-danger btn-icon"
            style={{ marginTop: 10 }}
            disabled={loadingBtn}
            onClick={hapusData}
          >
            <Icon name="trash" size={13} /> Hapus data "{itemList.find(i => String(i.kolom) === String(kolom))?.nama}" milik {siswa}
          </button>
        )}
      </div>

      <div className="panel panel-print kwitansi-print">
        <div className="panel-header no-print">
          <div>
            <div className="panel-title"><span className="ic-badge"><Icon name="receipt" size={14} /></span> Kwitansi Terakhir</div>
            <div className="panel-desc">{kwitansi ? `${kwitansi.siswa} — ${kwitansi.kelas}` : 'Belum ada transaksi disimpan sesi ini'}</div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {siswa && (
              <button className="secondary action-btn btn-icon" onClick={() => { setShowKwitansiManual(v => !v); if (!showKwitansiManual) muatRiwayat(); }}>
                <Icon name="clock" size={14} /> Kwitansi Transaksi Lama
              </button>
            )}
            {kwitansi && (
              <>
                <button className="secondary action-btn btn-icon" onClick={() => window.print()}><Icon name="receipt" size={14} /> Cetak Kwitansi</button>
                <button className="secondary action-btn btn-icon" disabled={downloadingPng} onClick={downloadKwitansiPng}>
                  {downloadingPng ? <span className="spinner" /> : <Icon name="save" size={14} />} Download PNG
                </button>
              </>
            )}
          </div>
        </div>

        {showKwitansiManual && (
          <div className="no-print" style={{ padding: '10px 12px', marginBottom: 14, background: '#f8faf9', border: '1px solid #e2e8e5', borderRadius: 8 }}>
            <div className="hint-text" style={{ marginTop: 0, marginBottom: 8 }}>
              Riwayat transaksi {siswa} — centang yang mau dikwitansiin ulang (bisa lebih dari 1)
            </div>
            {loadingRiwayat && <div className="hint-text">Memuat...</div>}
            {!loadingRiwayat && riwayatList.length === 0 && <div className="hint-text">Belum ada riwayat transaksi buat siswa ini</div>}
            {!loadingRiwayat && riwayatList.length > 0 && (
              <>
                <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {riwayatList.map((t, i) => (
                    <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 400, padding: '4px 2px' }}>
                      <input
                        type="checkbox" checked={riwayatDipilih.includes(i)}
                        onChange={() => setRiwayatDipilih(cur => cur.includes(i) ? cur.filter(x => x !== i) : [...cur, i])}
                      />
                      <span style={{ color: 'var(--muted)', minWidth: 90 }}>{t.tanggal}</span>
                      <span style={{ flex: 1 }}>{t.item}</span>
                      <b>{rp(t.nominal)}</b>
                    </label>
                  ))}
                </div>
                <button className="btn-icon" style={{ marginTop: 10, maxWidth: 220 }} disabled={riwayatDipilih.length === 0} onClick={buatKwitansiManual}>
                  <Icon name="receipt" size={14} /> Buat Kwitansi ({riwayatDipilih.length})
                </button>
              </>
            )}
          </div>
        )}

        {!kwitansi && <div className="empty-state no-print">Belum ada kwitansi — muncul otomatis abis simpan pembayaran</div>}

        {kwitansi && (
          <div ref={kwitansiRef} style={{ background: '#fff', padding: '20px 24px' }}>
            <div className="print-only print-kop" style={{ paddingBottom: 16, marginBottom: 20 }}>
              <img src="/logo-mi.png" alt="" className="print-kop-logo" />
              <div>
                <div className="print-kop-sekolah">MI Unwanul Huda 1</div>
                <div className="print-kop-judul">Kwitansi Pembayaran</div>
                <div className="print-kop-tanggal">{kwitansi.waktu}</div>
              </div>
            </div>

            <div style={{ padding: '4px 2px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 10 }}><span>Nama Siswa</span><b>{kwitansi.siswa}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 10 }}><span>Kelas</span><b>{kwitansi.kelas}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 10 }}><span>Metode</span><b>{kwitansi.metode}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 10 }}><span>Diterima Oleh</span><b>{kwitansi.petugas}</b></div>
            </div>

            <div className="table-wrap">
              <table>
                <thead><tr><th style={{ padding: '10px 12px' }}>Item</th><th className="num" style={{ padding: '10px 12px' }}>Nominal</th></tr></thead>
                <tbody>
                  {kwitansi.items.map((it, i) => <tr key={i}><td style={{ padding: '10px 12px' }}>{it.nama}</td><td className="num" style={{ padding: '10px 12px' }}>{rp(it.nominal)}</td></tr>)}
                </tbody>
                <tfoot>
                  <tr><td style={{ fontWeight: 700, padding: '10px 12px' }}>Total</td><td className="num" style={{ fontWeight: 700, padding: '10px 12px' }}>{rp(kwitansi.total)}</td></tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>
      </div>

      {showKwitansiPopup && kwitansi && (
        <div className="confirm-backdrop" onClick={() => setShowKwitansiPopup(false)}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-icon"><img src="/logo-mi.png" alt="" style={{ width: 32, height: 32, objectFit: 'contain' }} /></div>
            <h3>Pembayaran Tersimpan</h3>
            <p>Kwitansi {kwitansi.siswa} udah siap — mau langsung didownload?</p>
            <div className="confirm-actions">
              <button className="secondary btn-icon" onClick={() => { setShowKwitansiPopup(false); window.print(); }}>
                <Icon name="receipt" size={14} /> Download PDF
              </button>
              <button className="btn-icon" disabled={downloadingPng} onClick={() => { setShowKwitansiPopup(false); downloadKwitansiPng(); }}>
                {downloadingPng ? <span className="spinner" /> : <Icon name="save" size={14} />} Download PNG
              </button>
            </div>
            <button className="secondary" style={{ marginTop: 10, width: '100%' }} onClick={() => setShowKwitansiPopup(false)}>Nanti Aja</button>
          </div>
        </div>
      )}
    </div>
  );
}
