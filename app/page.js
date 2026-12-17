'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '@/lib/icons';
import { apiFetch } from '@/lib/api';
import { onlyDigits, BUKU_KELAS_MAP, TAB_META, METODE_TABUNGAN, rp, targetSebenarnya, nominalEfektif, daftarNamaSiswa } from '@/lib/format';
import { angkatanUntuk } from '@/lib/kelasNama';
import { LoadingScreen } from '@/components/LoadingScreen';
import { LisensiExpiredScreen, LoginScreen } from '@/components/LoginScreen';
import { Sidebar } from '@/components/Sidebar';
import { Topbar } from '@/components/Topbar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BayarTab } from '@/components/tabs/BayarTab';
import { SiswaTab } from '@/components/tabs/SiswaTab';
import { ItemTab } from '@/components/tabs/ItemTab';
import { KenaikanTab } from '@/components/tabs/KenaikanTab';
import { KasTab } from '@/components/tabs/KasTab';
import { LogTab } from '@/components/tabs/LogTab';
import { RekapTab } from '@/components/tabs/RekapTab';
import { DashboardTab } from '@/components/dashboard/DashboardTab';
import { AkunTab } from '@/components/tabs/AkunTab';

// Balasan list dari API bisa berupa objek error ({sukses:false}) — jangan sampai masuk state yang di-.map()
const daftar = (x) => (Array.isArray(x) ? x : []);
const fadeSlide = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.22, ease: 'easeOut' },
};

export default function Home() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [nama, setNama] = useState('');
  const [role, setRole] = useState('guru');
  const [kelasGuru, setKelasGuru] = useState(null); // kelas terkunci buat role guru, null buat admin/staf
  const [lisensiExpired, setLisensiExpired] = useState(false);
  const [lisensiPesan, setLisensiPesan] = useState('');
  const [lisensiPeringatan, setLisensiPeringatan] = useState(null);
  const [lisensiInfo, setLisensiInfo] = useState(null);
  const [loginInfo, setLoginInfo] = useState(null);
  const [tab, setTab] = useState('bayar');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cariDashboard, setCariDashboard] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const [kelasList, setKelasList] = useState([]);
  const [kelas, setKelas] = useState('');
  const [siswaList, setSiswaList] = useState([]);
  const [siswa, setSiswa] = useState('');
  const [itemList, setItemList] = useState([]);
  const [hargaSiswa, setHargaSiswa] = useState({}); // { [item_id]: target } buat siswa terpilih — harga beda tiap angkatan
  // Daftar item buat form Pembayaran: target sudah disesuaikan angkatan siswa terpilih (tanpa siswa = harga standar)
  const itemListEfektif = itemList.map(i => (hargaSiswa[i.kolom] != null ? { ...i, target: hargaSiswa[i.kolom] } : i));
  const [kolom, setKolom] = useState('');
  const [checkedItems, setCheckedItems] = useState(new Set());
  const [nominalPerItem, setNominalPerItem] = useState({});
  const [ppdbOn, setPpdbOn] = useState(false);
  const [ppdbGel, setPpdbGel] = useState('');
  const [ppdbGender, setPpdbGender] = useState('');
  const [ppdbNominal, setPpdbNominal] = useState('');
  const [bukuOn, setBukuOn] = useState(false);
  const [bukuKelasPilih, setBukuKelasPilih] = useState('');
  const [bukuNominal, setBukuNominal] = useState('');
  const [sppOn, setSppOn] = useState(false);
  const [sppBulan, setSppBulan] = useState([]);
  const [sppBulananStatus, setSppBulananStatus] = useState({ perBulan: {}, target: 0 }); // { [bulanKe]: nominal }, target = SPP per bulan
  const [sppNominal, setSppNominal] = useState('');
  const [tabunganOn, setTabunganOn] = useState(false);
  const [tabunganNominal, setTabunganNominal] = useState('');
  const [metodeBayar, setMetodeBayar] = useState('Cash');
  const [statusBayar, setStatusBayar] = useState(null);
  const [kwitansi, setKwitansi] = useState(null);
  const [showKwitansiPopup, setShowKwitansiPopup] = useState(false);
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [itemValues, setItemValues] = useState({});
  const [loadingRingkasan, setLoadingRingkasan] = useState(false);

  function toggleCheckedItem(kolomItem) {
    setCheckedItems(prev => {
      const next = new Set(prev);
      if (next.has(kolomItem)) next.delete(kolomItem); else next.add(kolomItem);
      return next;
    });
  }

  const [kelasSiswa, setKelasSiswa] = useState('');
  const [namaBaru, setNamaBaru] = useState('');
  const [siswaHapusList, setSiswaHapusList] = useState([]);
  const [siswaDetailList, setSiswaDetailList] = useState([]); // [{nama, yatim}] buat toggle Yatim di Kelola Siswa
  const [siswaHapus, setSiswaHapus] = useState('');
  const [statusSiswa, setStatusSiswa] = useState(null);
  const [cariSiswaKelola, setCariSiswaKelola] = useState('');
  const [namaKelasBaru, setNamaKelasBaru] = useState('');
  const [rombelBaru, setRombelBaru] = useState('A,B,C');
  const [siswaPilih, setSiswaPilih] = useState([]); // nama siswa yang dicentang buat dipindah kelas
  const [kelasTujuan, setKelasTujuan] = useState('');
  const [namaItemBaru, setNamaItemBaru] = useState('');
  const [targetItemBaru, setTargetItemBaru] = useState('');
  const [kelasItemBaru, setKelasItemBaru] = useState([]);
  const [iconItemBaru, setIconItemBaru] = useState('receipt');
  const [kategoriItemBaru, setKategoriItemBaru] = useState('Wajib');
  const [loadingUrutan, setLoadingUrutan] = useState(false);
  const [statusItem, setStatusItem] = useState(null);
  const [loadingItem, setLoadingItem] = useState(false);
  const [editItemNama, setEditItemNama] = useState(null);
  const [editItemTargetVal, setEditItemTargetVal] = useState('');
  const [cariSiswaDetail, setCariSiswaDetail] = useState('');

  const [rekap, setRekap] = useState(null);
  const [rekapKelasFilter, setRekapKelasFilter] = useState('');
  const [tanggalBayarFilter, setTanggalBayarFilter] = useState(''); // '' = hari ini, else dd/MM/yyyy
  const [varianFilter, setVarianFilter] = useState({});
  const [kelasDetailPilih, setKelasDetailPilih] = useState('');
  const [bulanDetailPilih, setBulanDetailPilih] = useState(new Date().getMonth() + 1);
  const [tahunDetailPilih, setTahunDetailPilih] = useState(new Date().getFullYear());
  const [kelasDetail, setKelasDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [kas, setKas] = useState(null);
  const [loadingKas, setLoadingKas] = useState(false);
  const [ketPengeluaran, setKetPengeluaran] = useState('');
  const [nominalPengeluaran, setNominalPengeluaran] = useState('');
  const [kategoriPengeluaran, setKategoriPengeluaran] = useState('Lainnya');
  const [statusKas, setStatusKas] = useState(null);
  const [tanggalKas, setTanggalKas] = useState(''); // '' = hari ini, 'semua' = semua tanggal, else dd/MM/yyyy
  const [confirmDialog, setConfirmDialog] = useState(null); // {title, message, onConfirm}
  const [infoPopup, setInfoPopup] = useState(null); // {title, message} — popup ringkas abis nambah/simpan data
  function popupSukses(title, res) {
    if (res?.sukses) setInfoPopup({ title, message: res.pesan || 'Berhasil disimpan' });
  }

  const [logData, setLogData] = useState(null);
  const [loadingLog, setLoadingLog] = useState(false);
  const [tanggalLog, setTanggalLog] = useState('');
  const [modePerItem, setModePerItem] = useState({}); // {kolom: 'tambah'|'set'}
  const [showPindah, setShowPindah] = useState(false);
  const [pindahKeKolom, setPindahKeKolom] = useState('');
  const [pindahNominal, setPindahNominal] = useState('');
  const [loadingPindah, setLoadingPindah] = useState(false);
  const [loadingSiswa, setLoadingSiswa] = useState(false);
  const [loadingPengeluaran, setLoadingPengeluaran] = useState(false);
  const [loadingKenaikan, setLoadingKenaikan] = useState(false);
  const [statusKenaikan, setStatusKenaikan] = useState(null);

  const [bannerError, setBannerError] = useState(null); // pesan kegagalan memuat data (jaringan/server), bukan layar kosong

  function askConfirm(title, message, onConfirm, opts = {}) {
    setConfirmDialog({ title, message, onConfirm, ...opts });
  }

  useEffect(() => {
    apiFetch('/api/session').then(r => r.json()).then(res => {
      if (res.expired) { setLisensiExpired(true); setLisensiPesan(res.pesan); setChecking(false); return; }
      if (res.sukses) {
        setNama(res.nama); setRole(res.role); setKelasGuru(res.kelas || null); setLoggedIn(true);
        setTab(res.role === 'admin' ? 'dashboard' : 'bayar');
        setLisensiInfo(res.lisensi || null);
        setLoginInfo(res.loginInfo || null);
        if (res.lisensi?.peringatan) setLisensiPeringatan(res.lisensi);
      }
      setChecking(false);
    });
  }, []);

  // Sesi habis (401 dari API mana pun atau flag sessionExpired) -> logout sekali + pesan; kegagalan baca data -> banner.
  useEffect(() => {
    sesiHabisRef.current = false; // reset tiap status login berubah
    const onApiError = (e) => setBannerError(e.detail?.pesan || 'Gagal memuat data');
    window.addEventListener('sesi-habis', sesiHabis);
    window.addEventListener('api-error', onApiError);
    return () => { window.removeEventListener('sesi-habis', sesiHabis); window.removeEventListener('api-error', onApiError); };
  }, [loggedIn]);


  useEffect(() => {
    if (!loggedIn) return;
    apiFetch('/api/kelas').then(r => r.json()).then(res => {
      const list = daftar(res);
      // Guru dikunci ke kelasnya sendiri — dropdown kelas cuma nampilin 1 pilihan
      const listAkhir = kelasGuru ? [kelasGuru] : list;
      setKelasList(listAkhir);
      setKelas(listAkhir[0] || '');
      setKelasSiswa(listAkhir[0] || '');
      setKelasDetailPilih(listAkhir[0] || '');
    });
  }, [loggedIn]);

  useEffect(() => {
    if (!kelas) return;
    apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(list => { setSiswaList(daftar(list)); setSiswa(''); });
    apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(list => { setItemList(daftar(list)); setKolom(daftar(list)[0]?.kolom || ''); });
  }, [kelas]);

  function loadSiswaKelola() {
    setSiswaPilih([]); setKelasTujuan('');
    if (!kelasSiswa) return;
    apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelasSiswa)}`).then(r => r.json()).then(list => { setSiswaHapusList(daftar(list)); setSiswaHapus(daftar(list)[0] || ''); });
    apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelasSiswa)}&detail=1`).then(r => r.json()).then(list => setSiswaDetailList(Array.isArray(list) ? list : []));
  }
  useEffect(loadSiswaKelola, [kelasSiswa]);

  async function toggleYatim(nama, yatim) {
    setSiswaDetailList(prev => prev.map(s => s.nama === nama ? { ...s, yatim } : s)); // optimistic, dibalikin kalau gagal
    const res = await apiFetch('/api/siswa', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kelas: kelasSiswa, nama, yatim }) }).then(r => r.json());
    if (res.sukses === false) {
      setSiswaDetailList(prev => prev.map(s => s.nama === nama ? { ...s, yatim: !yatim } : s));
      setBannerError(res.pesan || 'Gagal menyimpan status yatim');
    }
  }

  useEffect(() => {
    // Hanya nama yang benar-benar ada di daftar kelas yang dimuat (bukan teks setengah jadi) — gak ada fetch per ketikan
    if (!kelas || !siswa || !siswaList.includes(siswa)) { setItemValues({}); setHargaSiswa({}); return; }
    loadItemValues();
    loadHargaSiswa();
    loadSppBulanan();
  }, [kelas, siswa, siswaList]);

  async function loadHargaSiswa() {
    const res = await apiFetch(`/api/harga-siswa?kelas=${encodeURIComponent(kelas)}&siswa=${encodeURIComponent(siswa)}`).then(r => r.json()).catch(() => ({}));
    setHargaSiswa(res && res.sukses === false ? {} : res);
  }

  async function loadSppBulanan() {
    if (!kelas || !siswa) { setSppBulananStatus({ perBulan: {}, target: 0 }); return; }
    const res = await apiFetch(`/api/spp-bulanan?kelas=${encodeURIComponent(kelas)}&siswa=${encodeURIComponent(siswa)}`).then(r => r.json());
    setSppBulananStatus(res.perBulan ? res : { perBulan: {}, target: 0 });
  }

  useEffect(() => { setShowPindah(false); setPindahKeKolom(''); setPindahNominal(''); }, [kolom, siswa]);

  // 1 panggilan API buat ambil semua nilai item siswa sekaligus (bukan 1 per item) — hindari rate limit Sheets API
  async function loadItemValues() {
    setLoadingRingkasan(true);
    const row = await apiFetch(`/api/payment/row?kelas=${encodeURIComponent(kelas)}&siswa=${encodeURIComponent(siswa)}`).then(r => r.json());
    setItemValues(row.sukses === false ? {} : row);
    setLoadingRingkasan(false);
  }

  const sesiHabisRef = useRef(false);
  function sesiHabis() {
    if (sesiHabisRef.current) return;
    sesiHabisRef.current = true;
    alert('Session habis, silakan login ulang');
    doLogout();
  }
  function cekSessionExpired(res) {
    if (res && res.sessionExpired) { sesiHabis(); return true; }
    return false;
  }

  async function doLogin() {
    if (!username.trim() || !password.trim()) { alert('Isi username dan password'); return; }
    let res;
    try {
      const r = await apiFetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      res = await r.json();
    } catch {
      setLoginMsg('Koneksi ke server gagal, coba lagi');
      return;
    }
    if (res.expired) { setLisensiExpired(true); setLisensiPesan(res.pesan); return; }
    if (res.sukses) {
      setNama(res.nama); setRole(res.role); setKelasGuru(res.kelas || null); setLoggedIn(true); setLoginMsg(null);
      setTab(res.role === 'admin' ? 'dashboard' : 'bayar');
      setLisensiInfo(res.lisensi || null);
      setLoginInfo({ waktu: Date.now(), ua: navigator.userAgent });
      if (res.lisensi?.peringatan) setLisensiPeringatan(res.lisensi);
    } else {
      setLoginMsg(res.pesan);
    }
  }

  async function doLogout() {
    await apiFetch('/api/logout', { method: 'POST' });
    // Bersihkan data user sebelumnya biar gak nyangkut kalau login pakai akun lain
    setRekap(null); setKas(null); setLogData(null); setKelasDetail(null);
    setItemValues({}); setHargaSiswa({}); setSiswa(''); setKwitansi(null); setStatusBayar(null); setBannerError(null); setLoadingBtn(false);
    setLoggedIn(false); setUsername(''); setPassword('');
  }

  async function loadRekap() {
    const params = new URLSearchParams();
    if (rekapKelasFilter) params.set('kelas', rekapKelasFilter);
    if (tanggalBayarFilter) params.set('tanggalBayar', tanggalBayarFilter);
    const qs = params.toString();
    const data = await apiFetch(`/api/rekap${qs ? `?${qs}` : ''}`).then(r => r.json());
    if (data.sukses !== false) setRekap(data); // gagal -> data lama dipertahankan, banner muncul dari apiFetch
  }

  useEffect(() => { if (tab === 'rekap') loadRekap(); }, [rekapKelasFilter, tanggalBayarFilter]);
  // Rekap (316KB) baru dimuat saat tab yang memakainya dibuka, bukan tiap login
  useEffect(() => { if ((tab === 'rekap' || tab === 'kenaikan') && !rekap) loadRekap(); }, [tab]);
  useEffect(() => { setBannerError(null); }, [tab]);

  useEffect(() => {
    // Wali kelas (guru) gak punya tab Rekap — dia liat tabel siswa x item ini langsung di tab Pembayaran,
    // dipicu dari dropdown kelas yang sama (bukan kelasDetailPilih punya Rekap).
    if (role === 'guru') { if (kelas) loadKelasDetail(kelas); return; }
    if (tab !== 'rekap' || !kelasDetailPilih) return;
    loadKelasDetail(kelasDetailPilih);
  }, [tab, kelasDetailPilih, role, kelas, bulanDetailPilih, tahunDetailPilih]);

  async function loadKelasDetail(kelasTarget) {
    setLoadingDetail(true);
    const data = await apiFetch(`/api/kelas-detail?kelas=${encodeURIComponent(kelasTarget)}&bulan=${bulanDetailPilih}&tahun=${tahunDetailPilih}`).then(r => r.json());
    if (Array.isArray(data.items)) setKelasDetail(data); // balasan error tidak boleh masuk state (dulu bikin halaman crash)
    setLoadingDetail(false);
  }

  useEffect(() => {
    if (tab !== 'kas') return;
    loadKas();
  }, [tab, tanggalKas]);

  async function loadKas() {
    setLoadingKas(true);
    const q = tanggalKas ? `?tanggal=${encodeURIComponent(tanggalKas)}` : '';
    const data = await apiFetch(`/api/kas${q}`).then(r => r.json());
    if (cekSessionExpired(data)) { setLoadingKas(false); return; }
    setKas(data.sukses === false ? { error: data.pesan || 'Gagal ambil data kas' } : data);
    setLoadingKas(false);
  }

  useEffect(() => {
    if (tab !== 'log') return;
    loadLog();
  }, [tab, tanggalLog]);

  async function loadLog() {
    setLoadingLog(true);
    const q = tanggalLog ? `?tanggal=${encodeURIComponent(tanggalLog)}` : '';
    const data = await apiFetch(`/api/log${q}`).then(r => r.json());
    if (data.sukses !== false) setLogData(data);
    setLoadingLog(false);
  }

  async function tambahPengeluaran() {
    if (loadingPengeluaran) return; // cegah double-submit (klik dobel/cepat)
    if (!ketPengeluaran.trim() || !nominalPengeluaran) { alert('Isi keterangan dan nominal dulu'); return; }
    askConfirm('Cek Pengeluaran', 'Pastikan data pengeluaran sudah benar sebelum dicatat.', () => { setConfirmDialog(null); kirimPengeluaran(); }, {
      tone: 'primary', confirmLabel: 'Catat Pengeluaran', cancelLabel: 'Periksa Lagi',
      rows: [{ label: 'Keterangan', value: ketPengeluaran.trim() }, { label: 'Kategori', value: kategoriPengeluaran }],
      total: { label: 'Nominal', value: rp(onlyDigits(nominalPengeluaran)) },
    });
  }

  async function kirimPengeluaran() {
    if (loadingPengeluaran) return;
    setLoadingPengeluaran(true);
    const res = await apiFetch('/api/kas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keterangan: ketPengeluaran, nominal: onlyDigits(nominalPengeluaran), kategori: kategoriPengeluaran }) }).then(r => r.json());
    setLoadingPengeluaran(false);
    if (cekSessionExpired(res)) return;
    setStatusKas(res);
    popupSukses('Pengeluaran Tercatat', res);
    if (res.sukses) {
      setKetPengeluaran(''); setNominalPengeluaran(''); setKategoriPengeluaran('Lainnya');
      loadKas();
    }
  }

  async function submitData() {
    if (!siswaList.includes(siswa)) { alert('Pilih nama siswa dari daftar kelas ini dulu'); return; }
    const daftarBayar = Array.from(checkedItems)
      .filter(k => onlyDigits(nominalPerItem[k] || ''))
      .map(k => ({ kolom: k, nominal: onlyDigits(nominalPerItem[k]), mode: modePerItem[k] || 'tambah' }));

    if (ppdbOn && ppdbGel && ppdbGender && onlyDigits(ppdbNominal)) {
      const namaVarian = `PPDB GEL.${ppdbGel} ${ppdbGender === 'L' ? 'LAKI-LAKI' : 'PEREMPUAN'}`;
      const item = itemList.find(i => i.nama === namaVarian);
      if (item) daftarBayar.push({ kolom: item.kolom, nominal: onlyDigits(ppdbNominal), mode: 'tambah' });
    }
    if (bukuOn && bukuKelasPilih && onlyDigits(bukuNominal)) {
      const namaVarian = BUKU_KELAS_MAP[bukuKelasPilih];
      const item = itemList.find(i => i.nama === namaVarian);
      if (item) daftarBayar.push({ kolom: item.kolom, nominal: onlyDigits(bukuNominal), mode: 'tambah' });
    }
    if (sppOn && onlyDigits(sppNominal)) {
      const item = itemList.find(i => i.nama === 'SPP');
      const total = Number(onlyDigits(sppNominal)) || 0;
      const keterangan = sppBulan.length ? `Bulan ${sppBulan.join(', ')}` : undefined;
      if (item && total) daftarBayar.push({ kolom: item.kolom, nominal: String(total), mode: 'tambah', keterangan });
    }

    if (daftarBayar.length === 0 && !(tabunganOn && onlyDigits(tabunganNominal))) { alert('Centang minimal 1 item dan isi nominalnya'); return; }

    // Bayar pakai Tabungan Wajib: saldo harus cukup, dan tidak boleh dipakai buat nyetor tabungan itu sendiri / koreksi nilai
    if (metodeBayar === METODE_TABUNGAN) {
      if (tabunganOn && onlyDigits(tabunganNominal)) { alert('Setoran Tabungan Wajib gak bisa dibayar pakai Tabungan Wajib — ganti metode ke Cash/Transfer/QRIS'); return; }
      if (daftarBayar.some(d => d.mode === 'set')) { alert('Koreksi nilai (mode timpa) gak bisa pakai metode Tabungan Wajib'); return; }
      const butuh = daftarBayar.reduce((s, d) => s + nominalEfektif(d.nominal), 0);
      const saldo = Number(itemValues[itemList.find(i => i.nama === 'TABUNGAN WAJIB')?.kolom]) || 0;
      if (butuh > saldo) { alert(`Saldo Tabungan Wajib ${siswa} Rp ${saldo.toLocaleString('id-ID')} kurang dari total pembayaran Rp ${butuh.toLocaleString('id-ID')}`); return; }
    }
    // Cek dulu: tampilkan rincian apa yang akan disimpan, baru benar-benar disimpan kalau dikonfirmasi.
    const rupiah = nominalEfektif;
    const rows = daftarBayar.map(d => {
      const item = itemListEfektif.find(i => String(i.kolom) === String(d.kolom));
      const nama = item?.nama || `Item #${d.kolom}`;
      const nominal = rupiah(d.nominal);
      const target = targetSebenarnya(nama, d.keterangan, item?.target || 0);
      const sebelum = Number(itemValues[d.kolom]) || 0;
      const sesudah = d.mode === 'set' ? nominal : sebelum + nominal;
      const sub = [
        d.mode === 'set' ? 'KOREKSI: nilai ditimpa jadi nominal ini' : null,
        Number(d.nominal) < 1000 ? `Diketik ${d.nominal} → otomatis dikali 1000` : null,
        d.keterangan || null,
        target > 0 ? `Setelah ini Rp ${sesudah.toLocaleString('id-ID')} dari Rp ${target.toLocaleString('id-ID')} — ${sesudah >= target ? 'lunas' : `sisa Rp ${(target - sesudah).toLocaleString('id-ID')}`}` : null,
      ].filter(Boolean).join(' · ');
      return { label: nama, sub, value: rp(nominal), nominal };
    });
    if (tabunganOn && onlyDigits(tabunganNominal)) {
      const nominal = rupiah(onlyDigits(tabunganNominal));
      rows.push({ label: 'TABUNGAN WAJIB (setoran)', sub: 'Ditambahkan ke saldo tabungan', value: rp(nominal), nominal });
    }
    const totalBayar = rows.reduce((s, r) => s + r.nominal, 0);
    if (metodeBayar === METODE_TABUNGAN) {
      const saldo = Number(itemValues[itemList.find(i => i.nama === 'TABUNGAN WAJIB')?.kolom]) || 0;
      rows.push({ label: 'Saldo Tabungan Wajib', sub: 'Dipotong otomatis', value: `${rp(saldo)} → ${rp(saldo - totalBayar)}` });
    }
    askConfirm('Cek Pembayaran', `${siswa} (${kelas}) — metode ${metodeBayar}. Periksa rincian di bawah sebelum disimpan.`, () => { setConfirmDialog(null); prosesBayar(daftarBayar); }, {
      tone: 'primary', confirmLabel: 'Simpan Pembayaran', cancelLabel: 'Periksa Lagi',
      rows: rows.map(({ nominal, ...r }) => r), total: { label: 'Total dibayar', value: rp(totalBayar) },
    });
  }

  async function prosesBayar(daftarBayar) {
    setLoadingBtn(true);

    // Tabungan Wajib disimpan sebagai item sendiri (laporan terpisah dari SPP) — auto-bikin itemnya kalau belum ada
    if (tabunganOn && onlyDigits(tabunganNominal)) {
      let itemTabungan = itemList.find(i => i.nama === 'TABUNGAN WAJIB');
      if (!itemTabungan) {
        await apiFetch('/api/item', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: 'TABUNGAN WAJIB', target: 0, icon: 'wallet', kategori: 'Lainnya' }) }).then(r => r.json());
        const listBaru = await apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json());
        setItemList(listBaru);
        itemTabungan = listBaru.find(i => i.nama === 'TABUNGAN WAJIB');
      }
      if (itemTabungan) daftarBayar.push({ kolom: itemTabungan.kolom, nominal: onlyDigits(tabunganNominal), mode: 'tambah' });
    }

    const hasil = [];
    for (const { kolom: k, nominal, mode, keterangan } of daftarBayar) {
      const res = await apiFetch('/api/payment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kelas, siswa, kolom: k, nominal, metode: metodeBayar, mode, keterangan }),
      }).then(r => r.json());
      if (cekSessionExpired(res)) { setLoadingBtn(false); return; }
      hasil.push({ ...res, nominalSetor: nominalEfektif(nominal), mode });
      if (res.sukses) setItemValues(prev => ({ ...prev, [k]: res.total, ...(res.tabunganKolom && { [res.tabunganKolom]: res.saldoTabungan }) }));
    }

    // Catet ke tabel spp_bulanan juga (dual-write) — buat nge-lock bulan yang udah lunas di checkbox
    const sppItemBerhasil = hasil.find((h, i) => daftarBayar[i]?.kolom === itemList.find(it => it.nama === 'SPP')?.kolom && h.sukses);
    if (sppOn && sppBulan.length > 0 && onlyDigits(sppNominal) && sppItemBerhasil) {
      await apiFetch('/api/spp-bulanan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kelas, siswa, bulanList: sppBulan, nominal: onlyDigits(sppNominal) }),
      }).then(r => r.json()).catch(() => {});
      loadSppBulanan();
    }

    setLoadingBtn(false);

    const sukses = hasil.filter(h => h.sukses);
    const gagal = hasil.filter(h => !h.sukses);
    setStatusBayar({
      sukses: gagal.length === 0,
      pesan: sukses.length
        ? `Berhasil ${sukses.length} item via ${metodeBayar}: ${sukses.map(h => h.item).join(', ')}`
          + (metodeBayar === METODE_TABUNGAN ? `. Saldo Tabungan Wajib sekarang Rp ${Number(sukses[sukses.length - 1].saldoTabungan).toLocaleString('id-ID')}` : '')
          + (gagal.length ? `. Gagal: ${gagal.map(g => g.pesan).join('; ')}` : '')
        : gagal.map(g => g.pesan).join('; '),
    });

    // Kwitansi cuma buat setoran beneran (mode 'tambah'), bukan koreksi nilai ('set')
    const itemBayar = sukses.filter(h => h.mode !== 'set');
    if (itemBayar.length > 0) {
      setKwitansi({
        siswa, kelas, metode: metodeBayar, petugas: nama,
        waktu: new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' }),
        items: itemBayar.map(h => ({ nama: h.item, nominal: h.nominalSetor })),
        total: itemBayar.reduce((s, h) => s + h.nominalSetor, 0),
      });
      setShowKwitansiPopup(true);
    }

    setCheckedItems(new Set());
    setNominalPerItem({});
    setModePerItem({});
    setPpdbOn(false); setPpdbGel(''); setPpdbGender(''); setPpdbNominal('');
    setBukuOn(false); setBukuKelasPilih(''); setBukuNominal('');
    setSppOn(false); setSppBulan([]); setSppNominal(''); setTabunganOn(false); setTabunganNominal('');
  }

  function hapusData() {
    askConfirm('Hapus Data Pembayaran', `Hapus data pembayaran "${itemList.find(i => String(i.kolom) === String(kolom))?.nama}" milik ${siswa}?`, async () => {
      setConfirmDialog(null);
      setLoadingBtn(true);
      const res = await apiFetch('/api/payment', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kelas, siswa, kolom }) }).then(r => r.json());
      setLoadingBtn(false);
      if (cekSessionExpired(res)) return;
      setStatusBayar(res);
      if (res.sukses) setItemValues(prev => ({ ...prev, [kolom]: '' }));
    });
  }

  async function pindahPembayaran() {
    if (!pindahKeKolom) { alert('Pilih item tujuan dulu'); return; }
    setLoadingPindah(true);
    const res = await apiFetch('/api/payment/pindah', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kelas, siswa, dariKolom: kolom, keKolom: pindahKeKolom, nominal: onlyDigits(pindahNominal) }),
    }).then(r => r.json());
    setLoadingPindah(false);
    if (cekSessionExpired(res)) return;
    setStatusBayar(res);
    if (res.sukses) {
      setItemValues(prev => ({ ...prev, [res.dariKolom]: res.dariBaru, [res.keKolom]: res.keBaru }));
      setShowPindah(false); setPindahKeKolom(''); setPindahNominal('');
    }
  }

  // Boleh tempel banyak nama sekaligus (satu per baris). Angkatan ditentukan otomatis dari tahun ajaran + tingkat kelas.
  function tambahSiswa() {
    if (loadingSiswa) return; // cegah double-submit (klik dobel/cepat)
    const daftar = daftarNamaSiswa(namaBaru);
    if (daftar.length === 0) { alert('Isi nama siswa dulu'); return; }
    const sekarang = new Date();
    const angkatan = angkatanUntuk(kelasSiswa, sekarang.getFullYear(), sekarang.getMonth() + 1);
    const sudahAda = daftar.filter(n => siswaHapusList.includes(n));
    askConfirm(
      'Cek Siswa Baru',
      `${daftar.length} siswa akan ditambahkan ke ${kelasSiswa} (angkatan ${angkatan}).` + (sudahAda.length ? ` ${sudahAda.length} nama sudah ada di kelas ini dan akan dilewati.` : ''),
      () => { setConfirmDialog(null); kirimSiswa(); },
      {
        tone: 'primary', confirmLabel: `Tambahkan ${daftar.length - sudahAda.length} Siswa`, cancelLabel: 'Periksa Lagi',
        rows: daftar.map((n, i) => ({ label: `${i + 1}. ${n}`, value: sudahAda.includes(n) ? 'sudah ada' : '' })),
      },
    );
  }

  async function kirimSiswa() {
    if (loadingSiswa) return;
    setLoadingSiswa(true);
    const res = await apiFetch('/api/siswa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kelas: kelasSiswa, nama: namaBaru }) }).then(r => r.json());
    setLoadingSiswa(false);
    if (cekSessionExpired(res)) return;
    setStatusSiswa(res);
    popupSukses('Siswa Ditambahkan', res);
    if (res.sukses) {
      setNamaBaru('');
      loadSiswaKelola();
      if (kelasSiswa === kelas) apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setSiswaList(daftar(l)));
    }
  }

  function hapusSiswa() {
    if (!siswaHapus) { alert('Pilih siswa dulu'); return; }
    askConfirm('Hapus Siswa', `Yakin hapus ${siswaHapus} dari ${kelasSiswa}? Semua data pembayarannya ikut terhapus.`, async () => {
      if (loadingSiswa) return;
      setConfirmDialog(null);
      setLoadingSiswa(true);
      const res = await apiFetch('/api/siswa', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kelas: kelasSiswa, nama: siswaHapus }) }).then(r => r.json());
      setLoadingSiswa(false);
      if (cekSessionExpired(res)) return;
      setStatusSiswa(res);
      loadSiswaKelola();
      if (kelasSiswa === kelas) apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setSiswaList(daftar(l)));
    });
  }

  // Admin doang yang bisa nambah/hapus kelas, jadi daftar kelas gak perlu dikunci ke kelas guru.
  function refreshKelasList() {
    return apiFetch('/api/kelas').then(r => r.json()).then(list => { if (Array.isArray(list)) setKelasList(list); return list; });
  }

  async function tambahKelas() {
    if (loadingSiswa) return;
    if (!namaKelasBaru.trim()) { alert('Isi nama kelas dulu'); return; }
    setLoadingSiswa(true);
    const res = await apiFetch('/api/kelas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: namaKelasBaru }) }).then(r => r.json());
    setLoadingSiswa(false);
    if (cekSessionExpired(res)) return;
    setStatusSiswa(res);
    popupSukses('Kelas Ditambahkan', res);
    if (res.sukses) { setNamaKelasBaru(''); await refreshKelasList(); setKelasSiswa(res.nama); }
  }

  // Bikin KELAS 1-6 x rombel sekaligus (misal A,B,C -> KELAS 1-A ... KELAS 6-C)
  async function buatRombel() {
    if (loadingSiswa) return;
    if (!rombelBaru.trim()) { alert('Isi kode rombel dulu, misal A,B,C'); return; }
    setLoadingSiswa(true);
    const res = await apiFetch('/api/kelas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rombel: rombelBaru }) }).then(r => r.json());
    setLoadingSiswa(false);
    if (cekSessionExpired(res)) return;
    setStatusSiswa(res);
    popupSukses('Kelas Dibuat', res);
    if (res.sukses) await refreshKelasList();
  }

  function hapusKelas() {
    askConfirm('Hapus Kelas', `Yakin hapus kelas ${kelasSiswa}? Kelas harus sudah kosong.`, async () => {
      if (loadingSiswa) return;
      setConfirmDialog(null);
      setLoadingSiswa(true);
      const res = await apiFetch('/api/kelas', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: kelasSiswa }) }).then(r => r.json());
      setLoadingSiswa(false);
      if (cekSessionExpired(res)) return;
      setStatusSiswa(res);
      if (res.sukses) {
        const list = await refreshKelasList();
        setKelasSiswa(list[0] || '');
        if (kelas === kelasSiswa) setKelas(list[0] || '');
      }
    });
  }

  function pindahKelas() {
    if (siswaPilih.length === 0) { alert('Centang siswa yang mau dipindah dulu'); return; }
    if (!kelasTujuan || kelasTujuan === kelasSiswa) { alert('Pilih kelas tujuan yang beda dari kelas asal'); return; }
    askConfirm('Pindah Kelas', `Pindahkan ${siswaPilih.length} siswa dari ${kelasSiswa} ke ${kelasTujuan}? Data pembayarannya ikut pindah.`, async () => {
      if (loadingSiswa) return;
      setConfirmDialog(null);
      setLoadingSiswa(true);
      const res = await apiFetch('/api/siswa', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kelas: kelasSiswa, namaList: siswaPilih, kelasTujuan }) }).then(r => r.json());
      setLoadingSiswa(false);
      if (cekSessionExpired(res)) return;
      setStatusSiswa(res);
      popupSukses('Siswa Dipindahkan', res);
      loadSiswaKelola();
      if (kelasSiswa === kelas || kelasTujuan === kelas) apiFetch(`/api/siswa?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setSiswaList(daftar(l)));
      loadRekap();
    }, { tone: 'primary', confirmLabel: 'Ya, Pindahkan', cancelLabel: 'Batal' });
  }

  async function tambahItem() {
    if (!namaItemBaru.trim() || !targetItemBaru) { alert('Isi nama item dan target harga dulu'); return; }
    setLoadingItem(true);
    const res = await apiFetch('/api/item', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama: namaItemBaru, target: onlyDigits(targetItemBaru), kelas: kelasItemBaru, icon: iconItemBaru, kategori: kategoriItemBaru }),
    }).then(r => r.json());
    setLoadingItem(false);
    if (cekSessionExpired(res)) return;
    setStatusItem(res);
    popupSukses('Jenis Pembayaran Ditambahkan', res);
    if (res.sukses) {
      setNamaItemBaru(''); setTargetItemBaru(''); setKelasItemBaru([]); setIconItemBaru('receipt'); setKategoriItemBaru('Wajib');
      apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(list => { setItemList(daftar(list)); setKolom(daftar(list)[0]?.kolom || ''); });
    }
  }

  async function simpanTargetItem(namaItem) {
    if (!editItemTargetVal) { alert('Isi target harga dulu'); return; }
    setLoadingItem(true);
    const res = await apiFetch('/api/item', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: namaItem, target: onlyDigits(editItemTargetVal) }) }).then(r => r.json());
    setLoadingItem(false);
    if (cekSessionExpired(res)) return;
    setStatusItem(res);
    if (res.sukses) {
      setEditItemNama(null);
      apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setItemList(daftar(l)));
    }
  }

  async function ubahItemMeta(namaItem, patch) {
    const res = await apiFetch('/api/item', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: namaItem, ...patch }) }).then(r => r.json());
    if (cekSessionExpired(res)) return;
    if (res.sukses) apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setItemList(daftar(l)));
    else setStatusItem(res);
  }

  async function pindahUrutanItem(namaItem, arah) {
    const idx = itemList.findIndex(i => i.nama === namaItem);
    const idxTujuan = idx + arah;
    if (idx === -1 || idxTujuan < 0 || idxTujuan >= itemList.length) return;
    const urutanBaru = [...itemList];
    [urutanBaru[idx], urutanBaru[idxTujuan]] = [urutanBaru[idxTujuan], urutanBaru[idx]];
    setItemList(urutanBaru); // optimistic, langsung keliatan gesernya
    setLoadingUrutan(true);
    const res = await apiFetch('/api/item', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ urutan: urutanBaru.map(i => i.nama) }) }).then(r => r.json());
    setLoadingUrutan(false);
    if (cekSessionExpired(res)) return;
    if (!res.sukses) { setStatusItem(res); apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(l => setItemList(daftar(l))); }
  }

  function hapusItem(namaItem) {
    askConfirm('Hapus Jenis Pembayaran', `Yakin hapus jenis pembayaran "${namaItem}"? Semua data pembayaran item ini di SEMUA kelas ikut terhapus permanen.`, async () => {
      setConfirmDialog(null);
      setLoadingItem(true);
      const res = await apiFetch('/api/item', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama: namaItem }) }).then(r => r.json());
      setLoadingItem(false);
      if (cekSessionExpired(res)) return;
      setStatusItem(res);
      if (res.sukses) {
        apiFetch(`/api/item?kelas=${encodeURIComponent(kelas)}`).then(r => r.json()).then(list => { setItemList(daftar(list)); setKolom(daftar(list)[0]?.kolom || ''); });
      }
    });
  }

  function kenaikanKelas() {
    askConfirm(
      'Kenaikan Kelas Tahunan',
      'Ini bakal mindahin SEMUA siswa naik 1 tingkat, rombel tetap (KELAS 1-A→2-A, … KELAS 6→ALUMNI), sekaligus. Kelas tujuan yang belum ada dibuat otomatis. Data pembayaran (termasuk tunggakan) ikut pindah utuh, gak dihapus. Kelas tingkat 1 bakal kosong siap diisi siswa baru. Aksi ini gak bisa dibatalin gampang — yakin lanjut?',
      async () => {
        setConfirmDialog(null);
        setLoadingKenaikan(true);
        const res = await apiFetch('/api/kenaikan-kelas', { method: 'POST' }).then(r => r.json());
        setLoadingKenaikan(false);
        if (cekSessionExpired(res)) return;
        setStatusKenaikan(res);
        popupSukses('Kenaikan Kelas Selesai', res);
        if (res.sukses) {
          loadSiswaKelola();
        }
      },
      { confirmLabel: 'Ya, Jalankan Kenaikan', cancelLabel: 'Batal' }
    );
  }

  if (checking) return <LoadingScreen />;
  if (lisensiExpired) return <LisensiExpiredScreen pesan={lisensiPesan} />;
  if (!loggedIn) {
    return (
      <LoginScreen
        username={username} setUsername={setUsername}
        password={password} setPassword={setPassword}
        showPassword={showPassword} setShowPassword={setShowPassword}
        loginMsg={loginMsg} doLogin={doLogin}
      />
    );
  }

  const visibleTabs = role === 'admin' ? ['dashboard', 'rekap', 'bayar', 'siswa', 'item', 'kenaikan', 'kas', 'log', 'akun']
    : role === 'guru' ? ['bayar']
    : [];
  const meta = TAB_META[tab];

  // Satu bungkusan prop buat semua tab — daripada nulis puluhan prop manual per komponen.
  const p = {
    nama, role, loginInfo, popupSukses, askConfirm, setConfirmDialog,
    kelas, setKelas, kelasList, siswa, setSiswa, siswaList, siswaValid: siswaList.includes(siswa),
    ppdbOn, setPpdbOn, ppdbGel, setPpdbGel, ppdbGender, setPpdbGender, ppdbNominal, setPpdbNominal,
    bukuOn, setBukuOn, bukuKelasPilih, setBukuKelasPilih, bukuNominal, setBukuNominal,
    sppOn, setSppOn, sppBulan, setSppBulan, sppNominal, setSppNominal, tabunganOn, setTabunganOn, tabunganNominal, setTabunganNominal,
    sppBulananStatus,
    itemList, itemListBayar: itemListEfektif, checkedItems, toggleCheckedItem, nominalPerItem, setNominalPerItem, modePerItem, setModePerItem,
    role, metodeBayar, setMetodeBayar, loadingBtn, submitData, statusBayar, kwitansi, setKwitansi,
    showKwitansiPopup, setShowKwitansiPopup,
    itemValues, loadingRingkasan, kolom, setKolom,
    showPindah, setShowPindah, pindahKeKolom, setPindahKeKolom, pindahNominal, setPindahNominal, loadingPindah, pindahPembayaran, hapusData,

    kelasSiswa, setKelasSiswa, namaBaru, setNamaBaru, tambahSiswa, loadingSiswa,
    siswaHapus, setSiswaHapus, siswaHapusList, hapusSiswa, statusSiswa,
    namaKelasBaru, setNamaKelasBaru, tambahKelas, hapusKelas, rombelBaru, setRombelBaru, buatRombel,
    siswaPilih, setSiswaPilih, kelasTujuan, setKelasTujuan, pindahKelas,
    siswaDetailList, toggleYatim,
    cariSiswaKelola, setCariSiswaKelola,
    namaItemBaru, setNamaItemBaru, targetItemBaru, setTargetItemBaru,
    iconItemBaru, setIconItemBaru, kategoriItemBaru, setKategoriItemBaru,
    kelasItemBaru, setKelasItemBaru, tambahItem, loadingItem, statusItem,
    editItemNama, setEditItemNama, editItemTargetVal, setEditItemTargetVal, simpanTargetItem,
    ubahItemMeta, pindahUrutanItem, loadingUrutan, hapusItem,
    kenaikanKelas, loadingKenaikan, statusKenaikan,

    tanggalKas, setTanggalKas, kas, loadingKas, loadKas,
    ketPengeluaran, setKetPengeluaran, nominalPengeluaran, setNominalPengeluaran,
    kategoriPengeluaran, setKategoriPengeluaran,
    loadingPengeluaran, tambahPengeluaran, statusKas,

    tanggalLog, setTanggalLog, logData, loadingLog, loadLog,

    cariDashboard,
    rekap, loadRekap, rekapKelasFilter, setRekapKelasFilter, tanggalBayarFilter, setTanggalBayarFilter,
    kelasDetailPilih, setKelasDetailPilih, cariSiswaDetail, setCariSiswaDetail,
    bulanDetailPilih, setBulanDetailPilih, tahunDetailPilih, setTahunDetailPilih,
    loadingDetail, kelasDetail, varianFilter, setVarianFilter,
  };

  return (
    <div className="app-shell">
      <Sidebar
        visibleTabs={visibleTabs} tab={tab} setTab={setTab} nama={nama} role={role} doLogout={doLogout}
        mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen}
        lisensiInfo={lisensiInfo}
      />

      <div className="main">
        <Topbar
          tab={tab} meta={meta} nama={nama} role={role} doLogout={doLogout}
          onMenu={() => setMobileMenuOpen(true)} cari={cariDashboard} setCari={setCariDashboard}
        />

        {bannerError && (
          <div className="no-print flex flex-wrap items-center gap-3 border-b border-rose-200 bg-rose-50 px-6 py-2.5 text-[13px] text-rose-800" role="alert">
            <span className="min-w-0 flex-1">⚠️ {bannerError}</span>
            <button type="button" className="secondary" style={{ width: 'auto', padding: '4px 12px', margin: 0 }} onClick={() => window.location.reload()}>Muat ulang halaman</button>
            <button type="button" className="secondary" style={{ width: 'auto', padding: '4px 12px', margin: 0 }} onClick={() => setBannerError(null)}>Tutup</button>
          </div>
        )}

        {lisensiPeringatan && (
          <div className="license-warning no-print">
            ⚠️ Masa aktif dashboard tinggal <b>{lisensiPeringatan.hariTersisa} hari</b> (sampai {lisensiPeringatan.tanggalExpiry}) — hubungi admin buat perpanjang.
          </div>
        )}

        <AnimatePresence>
          <motion.div className="main-content" key={tab} {...fadeSlide}>
            {tab === 'bayar' && <BayarTab p={p} />}
            {tab === 'siswa' && role === 'admin' && <SiswaTab p={p} />}
            {tab === 'item' && role === 'admin' && <ItemTab p={p} />}
            {tab === 'kenaikan' && role === 'admin' && <KenaikanTab p={p} />}
            {tab === 'kas' && <KasTab p={p} />}
            {tab === 'log' && role === 'admin' && <LogTab p={p} />}
            {tab === 'dashboard' && role === 'admin' && <DashboardTab p={p} />}
            {tab === 'rekap' && <RekapTab p={p} />}
            {tab === 'akun' && <AkunTab p={p} />}
          </motion.div>
        </AnimatePresence>
      </div>

      <ConfirmDialog confirmDialog={confirmDialog} setConfirmDialog={setConfirmDialog} />

      {infoPopup && (
        <div className="confirm-backdrop" onClick={() => setInfoPopup(null)}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-icon"><Icon name="check" size={22} /></div>
            <h3>{infoPopup.title}</h3>
            <p>{infoPopup.message}</p>
            <div className="confirm-actions">
              <button className="btn-icon" style={{ maxWidth: 160, margin: '0 auto' }} onClick={() => setInfoPopup(null)}>OK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
