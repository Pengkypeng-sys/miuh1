'use client';
import { useEffect, useState } from 'react';
import { rp } from '@/lib/format';
import { apiFetch } from '@/lib/api';
import { StatCard } from './StatCard';
import { PaymentChart } from './PaymentChart';
import { StatusDonut } from './StatusDonut';
import { ClassSummary } from './ClassSummary';
import { TopArrears } from './TopArrears';
import { RecentPayments } from './RecentPayments';

const cocok = (q, ...teks) => teks.some(t => String(t || '').toLowerCase().includes(q));

// Halaman utama admin. Semua angka dari /api/dashboard. Panel tanpa data tidak ditampilkan.
export function DashboardTab({ p }) {
  const { cariDashboard } = p;
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  function muat() {
    setError(null);
    apiFetch('/api/dashboard').then(r => r.json())
      .then(res => (res.totals ? setData(res) : setError(res.pesan || 'Data dashboard belum tersedia')))
      .catch(() => setError('Gagal memuat dashboard'));
  }
  useEffect(muat, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-surface-container-high bg-white p-8 text-center shadow-sm">
        <p className="m-0 mb-4 text-sm text-on-surface-variant">{error}</p>
        <button onClick={muat}>Coba lagi</button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Memuat dashboard">
        {[0, 1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl bg-surface-container" />)}
        <div className="h-72 rounded-2xl bg-surface-container sm:col-span-2 xl:col-span-3" />
        <div className="h-72 rounded-2xl bg-surface-container" />
      </div>
    );
  }

  const { totals, perKelas, sppBulanan, terbaru, siswaTunggakan, tahun, bulanIni } = data;
  const q = (cariDashboard || '').trim().toLowerCase();

  const persenTarget = totals.target > 0 ? Math.round((totals.terbayar / totals.target) * 100) : null;
  const adaChart = sppBulanan.some(m => m.target > 0 || m.terbayar > 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
        <StatCard icon="students" label="Total Siswa" value={totals.siswa.toLocaleString('id-ID')} hint={`${perKelas.filter(k => k.siswa > 0).length} kelas berisi siswa`} />
        <StatCard icon="money" tone="accent" label="Pembayaran Bulan Ini" value={rp(bulanIni.total)} hint={bulanIni.label} />
        <StatCard icon="wallet" tone="danger" label="Total Tunggakan" value={rp(totals.tunggakan)} hint={`${totals.menunggak} siswa belum lunas`} />
        {persenTarget != null && <StatCard icon="chart" tone="neutral" label="Target Tercapai" value={`${persenTarget}%`} hint={`${rp(totals.terbayar)} dari ${rp(totals.target)}`} />}
      </div>

      {(adaChart || totals.siswa > 0) && (
        <div className="grid gap-5 lg:grid-cols-3">
          {adaChart && <div className="min-w-0 lg:col-span-2"><PaymentChart data={sppBulanan} tahun={tahun} /></div>}
          {totals.siswa > 0 && (
            <div className={`min-w-0 ${adaChart ? '' : 'lg:col-span-3'}`}>
              <StatusDonut lunas={totals.lunas} menunggak={totals.menunggak} tanpaTagihan={totals.siswa - totals.lunas - totals.menunggak} />
            </div>
          )}
        </div>
      )}

      {perKelas.some(k => k.siswa > 0) && <ClassSummary perKelas={perKelas.filter(k => k.siswa > 0)} />}

      {(siswaTunggakan.length > 0 || terbaru.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {siswaTunggakan.length > 0 && <TopArrears cari={cariDashboard?.trim()} daftar={q ? siswaTunggakan.filter(s => cocok(q, s.siswa, s.kelas)) : siswaTunggakan} />}
          {terbaru.length > 0 && <RecentPayments cari={cariDashboard?.trim()} daftar={q ? terbaru.filter(t => cocok(q, t.siswa, t.kelas, t.item)) : terbaru} />}
        </div>
      )}
    </div>
  );
}
