'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon } from '@/lib/icons';
import { TAB_META, NAV_GROUPS, initials } from '@/lib/format';

function NavRow({ t, tab, setTab, onClick, pillId }) {
  return (
    <div className={`nav-item ${tab === t ? 'active' : ''}`} onClick={onClick || (() => setTab(t))} style={{ position: 'relative' }}>
      {tab === t && <motion.div layoutId={pillId} className="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
      <span className="ic" style={{ position: 'relative' }}><Icon name={TAB_META[t].icon} size={17} /></span>
      <span style={{ position: 'relative' }}>{TAB_META[t].title}</span>
    </div>
  );
}

function NavList({ visibleTabs, tab, setTab, onNavigate, pillId }) {
  const groupedTabs = new Set(NAV_GROUPS.flatMap(g => g.tabs));
  const [openGroup, setOpenGroup] = useState(() => {
    const active = NAV_GROUPS.find(g => g.tabs.includes(tab));
    return active ? active.key : null;
  });

  return (
    <nav>
      {visibleTabs.filter(t => !groupedTabs.has(t)).map(t => (
        <NavRow key={t} t={t} tab={tab} setTab={setTab} pillId={pillId} onClick={() => { setTab(t); onNavigate?.(); }} />
      ))}

      {NAV_GROUPS.map(g => {
        const tabsInGroup = g.tabs.filter(t => visibleTabs.includes(t));
        if (!tabsInGroup.length) return null;
        const isOpen = openGroup === g.key;
        return (
          <div key={g.key} style={{ marginBottom: 2 }}>
            <div className="nav-item nav-group-header" onClick={() => setOpenGroup(isOpen ? null : g.key)}>
              <span className="ic"><Icon name={g.icon} size={17} /></span>
              <span style={{ flex: 1 }}>{g.label}</span>
              <span style={{ display: 'flex', transition: 'transform .2s', transform: isOpen ? 'rotate(180deg)' : 'none' }}>
                <Icon name="chevronDown" size={14} />
              </span>
            </div>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="nav-subgroup">
                    {tabsInGroup.map(t => (
                      <NavRow key={t} t={t} tab={tab} setTab={setTab} pillId={pillId} onClick={() => { setTab(t); onNavigate?.(); }} />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="sidebar-brand">
      <img src="/logo-mi.png" alt="Logo MI Unwanul Huda 1" className="logo-img" />
      <div>Dashboard<br /><small>MI Unwanul Huda 1</small></div>
    </div>
  );
}

// Sidebar desktop + drawer HP memakai isi yang sama; drawer dibuka dari tombol menu di Topbar.
export function Sidebar({ visibleTabs, tab, setTab, nama, role, doLogout, mobileMenuOpen, setMobileMenuOpen, lisensiInfo }) {
  const tutup = () => setMobileMenuOpen(false);
  const footer = lisensiInfo && !lisensiInfo.expired && (
    <div className="sidebar-footer">Masa aktif: <b>{lisensiInfo.hariTersisa} hari</b> lagi</div>
  );

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  return (
    <>
      <aside className="sidebar">
        <Brand />
        <div className="nav-section-label">Menu</div>
        <NavList visibleTabs={visibleTabs} tab={tab} setTab={setTab} pillId="navPillDesktop" />
        {footer}
      </aside>

      <div className={`drawer-backdrop ${mobileMenuOpen ? 'open' : ''}`} onClick={tutup} />
      <aside className={`sidebar-drawer ${mobileMenuOpen ? 'open' : ''}`} aria-hidden={!mobileMenuOpen} aria-label="Menu navigasi">
        <button type="button" className="drawer-close" onClick={tutup} aria-label="Tutup menu"><Icon name="x" size={18} /></button>
        <Brand />
        <div className="nav-section-label">Menu</div>
        <NavList visibleTabs={visibleTabs} tab={tab} setTab={setTab} onNavigate={tutup} pillId="navPillDrawer" />
        <div className="drawer-user">
          <div className="avatar">{initials(nama)}</div>
          <div><div className="n">{nama}</div><div className="r">{role}</div></div>
        </div>
        <div className="nav-item drawer-logout" onClick={doLogout}><span className="ic"><Icon name="logout" size={17} /></span> Logout</div>
        {footer}
      </aside>
    </>
  );
}
