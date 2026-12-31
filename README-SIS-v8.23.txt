SIS SD Negeri 1 Godegan — Versi 8.23 (2026-12-31)
================================================================

Pembaruan v8.23:
1. Kelola Website (web.html) — Navigasi HP ala SIS & Fix Scroll:
   - Menu bawah 5 tab (khusus HP <=768px) dengan ikon SVG garis bersih:
     Beranda, Konten, Semua, Layanan, Pengaturan (+ badge merah jumlah
     kiriman SIS yang belum ditinjau).
   - Desktop tetap lapang dengan tab pil horizontal di bagian atas.
   - Beranda menampilkan 3 kartu statistik Antrean Tayang (Belum Ditinjau,
     Perlu Revisi, Sudah Tayang) yang langsung di-cache 3 menit dari
     endpoint web_pub_list tanpa mengubah GAS, plus pintasan ikon cepat.
   - Tab Semua menampilkan kotak pencarian instan + seluruh 31 menu dalam
     grid ikon SVG 3–4 kolom (ala js/19-menu.js SIS).
   - Mengganti istilah "Moderasi" menjadi "Antrean Tayang".
   - Fix bug scroll tertinggal/terpotong di balik header sticky dengan
     auto window.scrollTo(0, 0) di openMod()/renderMenu(), offset sticky
     dinamis --wh (ResizeObserver), dan padding-bottom aman untuk menu bawah.
2. Membawa seluruh pembaruan v8.22 (Generator Prompt Fase A/B/C, Jenis
   Stimulus, dan parser tabel Markdown teks di ujian.html/guru.html).
3. Bump versi seragam 8.22 -> 8.23 di seluruh berkas paket & Service Worker.

Catatan Unggah:
- Unggah seluruh isi ZIP ke hosting GitHub Pages /web seperti biasa (tanpa mengubah GAS).
- Pastikan hard-refresh / buka ulang aplikasi agar Service Worker memperbarui cache ke v8.23.
