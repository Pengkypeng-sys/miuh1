import { Card } from './Card';
import { rp } from '@/lib/format';

// Kolom tabel di layar lebar; di HP tiap kelas jadi satu kartu kecil (nama + progres + ringkasan).
const KOLOM = 'sm:grid-cols-[1.1fr_.6fr_.8fr_1.3fr_2fr]';

// Rekap per kelas: jumlah siswa lunas, total tunggakan, dan progres terbayar terhadap target.
export function ClassSummary({ perKelas }) {
  return (
    <Card title="Rekap per Kelas" desc="Siswa lunas, total tunggakan, dan progres pembayaran terhadap target">
      <div className={`hidden gap-3 rounded-lg bg-surface-container-low px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-on-surface-variant sm:grid ${KOLOM}`}>
        <span>Kelas</span><span className="text-right">Siswa</span><span className="text-right">Lunas</span><span className="text-right">Tunggakan</span><span>Progres</span>
      </div>
      <ul className="m-0 list-none p-0">
        {perKelas.map(k => {
          const persen = k.target > 0 ? Math.min(100, Math.round((k.terbayar / k.target) * 100)) : 0;
          return (
            <li key={k.kelas} className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 border-b border-surface-container-high px-1 py-3 text-[13px] last:border-b-0 sm:px-3 ${KOLOM}`}>
              <span className="font-semibold text-on-surface">{k.kelas}</span>
              <span className="text-right text-xs font-bold tabular-nums text-on-surface sm:hidden">{persen}%</span>
              <span className="hidden text-right tabular-nums sm:block">{k.siswa}</span>
              <span className="hidden text-right tabular-nums sm:block"><b className="text-primary-dark">{k.lunas}</b><span className="text-on-surface-variant"> / {k.siswa}</span></span>
              <span className="hidden text-right font-semibold tabular-nums sm:block">{rp(k.tunggakan)}</span>
              <div className="col-span-2 flex items-center gap-2.5 sm:col-span-1">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} aria-label={`Progres ${k.kelas}`}>
                  <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${persen}%` }} />
                </div>
                <span className="hidden w-9 text-right text-xs font-bold tabular-nums text-on-surface sm:block">{persen}%</span>
              </div>
              <div className="col-span-2 flex justify-between text-xs text-on-surface-variant sm:hidden">
                <span><b className="text-primary-dark">{k.lunas}</b> / {k.siswa} siswa lunas</span>
                <span>Tunggakan <b className="text-on-surface">{rp(k.tunggakan)}</b></span>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
