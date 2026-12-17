'use client';
import { Icon } from '@/lib/icons';
import { UserMenu } from '@/components/UserMenu';

// Topbar: tombol menu (HP), judul halaman, pencarian (cuma di Dashboard), dan profil.
export function Topbar({ tab, meta, nama, role, doLogout, onMenu, cari, setCari }) {
  return (
    <header className="main-topbar">
      <button type="button" className="topbar-menu-btn no-print" onClick={onMenu} aria-label="Buka menu"><Icon name="menu" size={20} /></button>
      <div className="topbar-title">
        <div className="breadcrumb">{tab === 'dashboard' ? 'Ringkasan' : <>Dashboard <span>/</span> <span className="current">{meta.title}</span></>}</div>
        <h1><span className="ic-badge"><Icon name={meta.icon} size={16} /></span> {meta.title}</h1>
        <div className="desc">{meta.desc}</div>
      </div>
      {tab === 'dashboard' && (
        <div className="topbar-search no-print">
          <span className="search-ic"><Icon name="search" size={16} /></span>
          <input
            type="search" value={cari} onChange={e => setCari(e.target.value)}
            placeholder="Cari siswa, kelas, atau item…" aria-label="Cari di dashboard"
          />
        </div>
      )}
      <UserMenu nama={nama} role={role} doLogout={doLogout} />
    </header>
  );
}
