'use client';
import { useEffect } from 'react';

// Menghubungkan <label> dengan kolom di sebelahnya (htmlFor + id) supaya pembaca layar membacakan nama kolom dan
// klik label memfokuskan kolomnya. Label di app ini ditulis tanpa htmlFor (`<label>Nama</label><input/>`); daripada
// mengubah puluhan form satu per satu, pasangan label→kolom dilengkapi otomatis saat DOM berubah.
// Label yang sudah punya htmlFor, atau kolom yang sudah punya id, tidak disentuh.
const KONTROL = 'input:not([type=checkbox]):not([type=radio]), select, textarea';
let urut = 0;

function hubungkan(root) {
  root.querySelectorAll('label:not([for])').forEach(label => {
    if (label.querySelector(KONTROL)) return; // label yang membungkus kolomnya sudah terhubung
    const sebelah = label.nextElementSibling;
    if (!sebelah) return;
    const kolom = sebelah.matches(KONTROL) ? sebelah : sebelah.querySelector(KONTROL);
    if (!kolom) return;
    if (!kolom.id) kolom.id = `auto-field-${++urut}`;
    label.htmlFor = kolom.id;
  });
}

export function AutoLabel() {
  useEffect(() => {
    let jadwal = null;
    const jalankan = () => { jadwal = null; hubungkan(document.body); };
    const observer = new MutationObserver(() => { if (!jadwal) jadwal = requestAnimationFrame(jalankan); });
    observer.observe(document.body, { childList: true, subtree: true });
    jalankan();
    return () => { observer.disconnect(); if (jadwal) cancelAnimationFrame(jadwal); };
  }, []);
  return null;
}
