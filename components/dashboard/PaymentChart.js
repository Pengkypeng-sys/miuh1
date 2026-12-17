'use client';
import { useState } from 'react';
import { Card } from './Card';
import { rp, rpSingkat } from '@/lib/format';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const GARIS = [1, 0.75, 0.5, 0.25, 0];

// Bar SPP terbayar per bulan + garis target. Pakai flex/CSS (bukan SVG ber-viewBox) supaya teks tetap
// terbaca di layar HP. Target SPP satu-satunya target yang punya nilai per bulan di data.
export function PaymentChart({ data, tahun }) {
  const [aktif, setAktif] = useState(null);
  const target = data[0]?.target || 0;
  const puncak = Math.max(target, ...data.map(d => d.terbayar)) * 1.1 || 1;
  const tinggi = v => `${Math.min(100, (v / puncak) * 100)}%`;
  const d = aktif != null ? data[aktif] : null;

  return (
    <Card
      title={`Pembayaran SPP per Bulan vs Target ${tahun}`}
      desc="Terbayar tiap bulan dibanding target SPP seluruh siswa (siswa yatim tidak dihitung)"
      action={
        <div className="flex flex-shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-on-surface-variant">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-primary" /> Terbayar</span>
          {target > 0 && <span className="flex items-center gap-1.5"><i className="h-0 w-4 border-t-2 border-dashed border-accent" /> Target {rp(target)}</span>}
        </div>
      }
    >
      <div className="flex gap-2">
        <div className="relative h-56 w-10 flex-shrink-0 text-right text-[10px] text-on-surface-variant">
          {GARIS.map(g => <span key={g} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - g) * 100}%` }}>{rpSingkat(Math.round(puncak * g))}</span>)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-56" onMouseLeave={() => setAktif(null)}>
            {GARIS.map(g => <div key={g} className="absolute inset-x-0 border-t border-surface-container-high" style={{ top: `${(1 - g) * 100}%` }} />)}
            {target > 0 && <div className="absolute inset-x-0 z-10 border-t-2 border-dashed border-accent" style={{ bottom: tinggi(target) }} />}
            <div className="absolute inset-0 flex items-end gap-1 sm:gap-2">
              {data.map((m, i) => (
                <div
                  key={m.bulan} role="img" tabIndex={0}
                  className="flex h-full flex-1 items-end justify-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  onMouseEnter={() => setAktif(i)} onFocus={() => setAktif(i)} onBlur={() => setAktif(null)}
                  aria-label={`${BULAN[i]}: ${rp(m.terbayar)} dari target ${rp(m.target)}`}
                >
                  <span
                    className={`w-full max-w-[28px] rounded-t-md transition-colors ${aktif === i ? 'bg-primary-dark' : 'bg-primary'}`}
                    style={{ height: tinggi(m.terbayar), minHeight: m.terbayar > 0 ? 3 : 0 }}
                  />
                </div>
              ))}
            </div>
            {d && (
              <div
                className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg bg-primary-container px-2.5 py-1.5 text-[11.5px] text-white shadow-lg"
                style={{ left: `${Math.min(88, Math.max(12, (aktif + 0.5) / 12 * 100))}%` }}
              >
                <b>{BULAN[aktif]}</b> · {rp(d.terbayar)}
                {d.target > 0 && <> · {Math.round((d.terbayar / d.target) * 100)}% target</>}
              </div>
            )}
          </div>
          <div className="mt-1.5 flex gap-1 sm:gap-2">
            {BULAN.map(b => <span key={b} className="flex-1 text-center text-[10px] font-semibold text-on-surface-variant">{b}</span>)}
          </div>
        </div>
      </div>
    </Card>
  );
}
