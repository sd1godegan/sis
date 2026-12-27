# sd1godegan-web v139

Paket aset publik Website SD Negeri 1 Godegan (GODEGAN BERSINAR), dibangun dari seluruh aset v139 dengan revisi tampilan tombol media sosial.

## Isi Paket
- `base-legacy.css` — dipertahankan dari v120.
- `theme.css` — gaya tema utama, termasuk perbaikan tombol media sosial v121.
- `app.js` — dipertahankan identik dari v120.
- `welcome.css` — dipertahankan identik dari v120.
- `welcome.js` — dipertahankan identik dari v120.
- `welcome-preload.js` — dipertahankan identik dari v120.
- `home.json`, `slide-1.webp`, `logo-sd1godegan.webp` — dipertahankan dari v120.

## Perbaikan v121
- Desktop: tombol utama lebar 158 px dan label satu baris.
- HP: tombol utama bulat 50 × 50 px.
- Posisi tombol disesuaikan dengan jarak tepi dan safe area perangkat.
- Fungsi JavaScript menu media sosial tetap menggunakan `app.js` v120 tanpa perubahan.


Versi v122: navigasi tablet landscape menggunakan hamburger dengan menu grid tiga kolom; tablet portrait dua kolom. Menu tampil penuh tanpa scroll horizontal maupun scroll internal. Desktop mulai 1280px. Fitur JavaScript dan aset v121 dipertahankan.


## v130
- Header 3-zona (Logo+Judul kiri, 5 menu tengah dengan dropdown submenu, tombol kanan SPMB).
- File `home.json` sengaja tidak disertakan agar data live di GitHub Pages tidak tertimpa.
