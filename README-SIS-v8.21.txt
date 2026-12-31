SIS v8.21 — OPTIMASI SERVICE WORKER & TARGETED REFRESH (2026-12-31)

Perubahan utama pada rilis v8.21:
1. Service Worker (sw.js):
   - Aset lokal berversi (?v=8.21) & ikon/gambar lokal memakai Cache-First.
   - Aset CDN dipisah ke cache tersendiri (sis-cdn-v1) agar tidak ikut terhapus tiap rilis SIS.
   - Fallback offline navigasi diperluas mencakup catatan.html dan kegiatan.html.
   - Guard eksplisit Network-Only untuk Apps Script, OneSignal, Firebase RTDB, dan /signals.
   - Menghapus js/23-select.js dari daftar SHELL (sudah ada di js/app.bundle.js).
2. Manifest (manifest.json):
   - Menyeragamkan seluruh versi ikon (?v=6.42 -> ?v=8.21).
3. Targeted Refresh Firebase (js/04-sync.js & js/app.bundle.js):
   - Poller REST GET 45 detik tetap 0 koneksi persisten (aman kuota Spark 100).
   - Menambahkan listener terpusat untuk event 'sis:signal' dengan throttle 5 detik:
     sinyal beranda/kegiatan/agenda/berita/web/info/pengumuman memicu refreshBeranda(false),
     sementara modul terpisah (gembira/7kaih/catatan/ujian) hanya menandai __SIS_DIRTY_MODS + toast.
4. Seluruh referensi versi pada file paket diseragamkan ke v8.21.

Perbaikan v8.21:
- Perapian header mobile gembira.html dengan pengukuran dinamis --gmb-hdr-h (ResizeObserver).
