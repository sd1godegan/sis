============================================================
SIS v8.57 (2027-01-02) — Reset Login, Live Badge & Analisis
============================================================
- Pantau Ujian: hapus kartu dropdown 'Pilih Ujian:' agar layar
  mobile/tablet/desktop lebih lega; ganti badge teknis
  'Live Firebase' menjadi 'Live' (atau 'Sinkron berkala' saat
  fallback polling) sejajar kanan tombol kembali.
- Reset Login (butuh Code-ujian-v1.5.14.gs): tombol 'Reset login'
  pada baris siswa berstatus Mengerjakan/Terkunci lengkap dengan
  modal konfirmasi kustom & opsi tambahan menit, tanpa menghapus
  jawaban siswa yang sudah tersimpan.
- Analisis Ujian: tampilkan catatan 'X belum dinilai' untuk soal
  uraian yang belum dikoreksi (desktop & mobile).
- Pasangan backend: Code-ujian-v1.5.14.gs.

============================================================
SIS v8.57 (2027-01-02) — Proporsi Responsif Guru & Ujian
============================================================
- Desktop (100% zoom): kontainer guru.html diperlebar ke 1360px,
  sub-tab ganda Analisis disembunyikan di desktop (tetap tampil di
  tablet/mobile).
- Beranda: dropdown Kelas ringkas sejajar kanan judul (termasuk
  wrapper custom select), di mobile tombol '+ Buat Ujian' lebar penuh
  dan 4 tombol lainnya tersusun 2x2 tanpa tombol yatim.
- Buat Ujian: rasio Judul & Mapel seimbang di tablet/desktop, pil
  'Draf tersimpan' ringkas, judul ganda Prompt Generator AI dihapus.
- Pantau Ujian: tombol kartu 'Daftar Semua Ujian' proporsional,
  7 tombol aksi dirampingkan menjadi 3 tombol utama + ikon muat ulang
  + menu kustom 'Lainnya' (Rekap Excel, Cetak rekap, Akhiri semua
  sekarang di bawah garis pemisah), perataan kartu murid mobile rapi.
- Rekap Nilai: pil 'Per Ujian | Gabungan' fit-content (tanpa strip
  kosong panjang).
- Analisis Ujian: ruang putih besar di kartu mobile dihilangkan,
  filter bar mobile jadi 2 baris rapi (cari + ikon refresh / 2 select),
  tombol Unduh Excel & Cetak/PDF rata kanan di desktop.
- Catat Nilai: label 'Nama Paket (opsional)' diperpendek agar pas di HP.
- ujian.html: konsistensi breakpoint tablet (641-959px) & mobile,
  tanpa penambahan kunci keamanan baru.

============================================================
SIS v8.57 (2027-01-02) — Modern UI Ujian & Panel Guru
============================================================
- ujian.html (Lobi Siswa): logo SDN 1 Godegan di header, kartu sambutan
  Emerald-Gold beravatar inisial, badge status + chip ikon (jumlah soal,
  durasi, batas tutup), tombol Mulai Ujian penuh di mobile.
- ujian.html (Mobile): status simpan digabung rapi di subtitle header,
  tombol Benar/Salah dipisah tegas dengan warna aktif hijau/merah lembut,
  badge bobot dipindah ke pojok kanan atas kartu soal.
- ujian.html (Desktop): lebar kontainer diperluas (1340px), kartu identitas
  murid di atas Daftar soal & chip di header, kotak callout teks Arab RTL,
  label tombol 'Selesai & kirim' disamakan, banner koneksi diubah menjadi
  amber/kuning lembut ramah siswa + tombol 'Coba kirim ulang'.
- guru.html (Desktop): hilangkan duplikasi pil Admin & Kembali ke SIS di
  header desktop, ikon & skeleton loading pada KPI Beranda, pemilih kelas
  ringkas di kanan judul, pil 'Belum mulai'/'Siap mulai' netral abu-abu,
  tombol aksi kartu murid sejajar kanan, pengelompokan 7 tombol aksi Pantau,
  perbaikan teks 'menunggu sinkron', badge Live Firebase sejajar label
  Pilih Ujian, header Koreksi 2 kolom, tombol kembali cerdas.
- Tidak ada penambahan kunci keamanan baru (sesuai permintaan).

SIS-v8.57 (2027-01-02)
- Perbaikan tombol Back ganda pada Kartu Pelajar tampilan Staf/Guru/Admin (js/20-kartu-pelajar.js): hapus sisBackBtn duplikat di dalam <h1> staf dan pasang pada tampilan kosong siswa/ortu sehingga ketiga state (staf, kosong, siswa) masing-masing tepat memiliki 1 tombol Kembali.
- Sinkronisasi versi penuh ke v8.57 di seluruh file paket & rebuild js/app.bundle.js.

SIS-v8.47 (2027-01-02)
- Pengaman race condition terpusat: sisCancelDebounces() di js/01-core.js (dipanggil di awal switchTab() & logout), helper reqGuard/reqOk/resetReqGuards di js/02-api-state.js, ApiClient.clearPending() saat logout (js/05-auth-shell.js), hapus double-debounce _dokCariT di js/09-dokumen.js, pasang reqGuard + cek token pasca-await pada 10 loader di js/04-sync.js (loadDasbor, loadDokumen, loadGaleri, loadKarya, loadBerita, loadLaporan, loadPresensi, loadRekapPresensi, loadDaftarSiswa, loadDaftarUsers) serta cek token di loadRiwayatPresensiAnak(), dan guard double-tap di prosesVerifikasiIzin() (js/12-operasional.js) & srtUploadArsip() (js/21-persuratan.js).
- Tombol Back / Kembali seragam (sisBackBtn / sisGoBack berbasis _prevTab fallback ke 'menu') pada 11 halaman sekunder: Kartu Pelajar (staff, kosong, siswa), Pusat Dokumen, Agenda Sekolah, Berita Kegiatan (daftar), Galeri Foto (daftar), Karya Siswa, Lapor BSAN, Survei SKM, Belajar, Ujian (staff & siswa), dan Akademik.
- Sinkronisasi versi penuh ke v8.47 di seluruh file paket & rebuild js/app.bundle.js.

SIS-v8.46 (2027-01-02)
- Perbaikan race condition Presensi Siswa (js/07-ananda.js, js/15-biodata-koreksi.js, js/04-sync.js): set AppState.presensiAnakLoading = true secara sinkron SEBELUM renderApp() pada geserBulanPresensi(), selectChild(), dan setAnakSub('presensi'), serta tambahkan penomoran request (_presAnakSeq) di loadRiwayatPresensiAnak() agar respons bulan lama yang terlambat tidak mematikan status loading lebih cepat. Menghilangkan total kedipan data fallback '20 Des 2026 · Izin disetujui' dan catatan 'backend diperbarui' sebelum data asli bulan tersebut masuk.
- Sinkronisasi versi penuh ke v8.46 di seluruh file paket & rebuild js/app.bundle.js.

SIS-v8.45 (2027-01-02)
- Perbaikan Presensi Siswa (js/07-ananda.js): saat loading (AppState.presensiAnakLoading && !data) tampilkan skeleton loading tanpa menjalankan mode fallback, tanpa tulisan 'Memuat...', tanpa empty state 'Belum ada catatan...', dan tanpa catatan fallback backend. Pengaman fallback: baris presToday hanya masuk jika status valid (H/S/I/A), tidak pernah menampilkan 'Belum dicatat · Tercatat guru kelas'.
- Perbaikan Kartu Pelajar (css/app.css & js/20-kartu-pelajar.js): hapus mix-blend-mode: multiply dan globalCompositeOperation='multiply' pada cap/stempel sekolah (.kp-sign-cap), gunakan normal blending (source-over) dengan opacity 0.88, dan kunci z-index: 10 pada .kp-sign-area agar cap benar-benar tampil paling depan di preview, cetak CR80, dan unduh PNG.
- Filter Kategori Opsi 1 (Dropdown / Select Pill tunggal non-geser): mengganti chip geser (.sis-chip-strip) dengan .sis-filter-wrap / .sis-filter-select ('Kategori: Semua ▾') di Dokumen (js/09-dokumen.js), Berita Kegiatan (js/10-galeri.js), Agenda Sekolah (js/14-agenda.js, lengkap indikator titik warna), dan Karya Siswa (js/18-karya.js).
- Sinkronisasi versi penuh ke v8.45 di seluruh file paket & rebuild js/app.bundle.js.

SIS-v8.44 (2027-01-02)
- Perbaikan posisi tombol kamera ganti foto profil (.sis-avatar-cam): menambahkan position: absolute, bottom: -4px, right: -4px, z-index: 2, serta inline-flex center eksplisit di css/app.css karena utility Tailwind -bottom-1 tidak tersedia di css/tw.css pra-kompilasi.
- Membersihkan class mati -bottom-1 -right-1 pada tombol kamera di js/13-profil.js agar bebas benturan CSS dan tampil menempel rapi di pojok kanan bawah avatar dalam kartu header hijau.
- Sinkronisasi versi penuh ke v8.44 di seluruh file paket & rebuild js/app.bundle.js.

SIS v8.43 (2027-01-02)
======================
Penyempurnaan UI Modern Lintas Peran (Admin, Guru, Orang Tua/Wali, Siswa) & Perbaikan CSS
- Ganti PIN dari Profil: Dipisahkan dari alur wajib ganti PIN bawaan (judul ramah, ikon kunci, tombol Batal kembali ke Profil tanpa logout).
- Jadwal Pelajaran: Jam Istirahat 09.20/09.40 kini vertikal, badge 2 JP/3 JP rata kanan di semua peran, tombol + Tambah rata kanan (Admin), label Kelas di subjudul (Ortu/Siswa), banner libur 1 baris ramping, sis-safe-pb.
- Ananda (6 layar): Menu utama jadi 2 kartu hairline divider; warna Sakit (kuning) & Izin (biru) Presensi Siswa disamakan dengan Admin/Guru; 7KAIH diringkas (hapus heading ganda, Salat 7/7 ringkas, Kebiasaan flat divider); GEMBIRA Opsi 2 (Apresiasi | Pembinaan | Total Poin sejajar); Pengajuan Izin tanpa divider kosong & tombol rapi; Biodata Ananda tombol Koreksi lembut.
- Survei SKM: Perbaiki bug default Peran Anda (sekarang otomatis Orang Tua / Wali Murid untuk akun ortu, Murid untuk siswa), strip anonim ringkas, hanging indent nomor soal, label skor proporsional.
- Lapor BSAN: Filter 1 baris sis-seg, header kartu 1 baris (kategori kiri + status kanan), format tanggal Indonesia ramah.
- Dokumen, Karya, Agenda, Berita: Chip kategori/legenda 1 baris geser horizontal (sis-chip-strip), Agenda daftar flat divider tanpa tanggal ganda, Galeri foto count sejajar lurus, Pengumuman format tanggal Indonesia & flat divider.
- CSS Anti-Tumbuk: Kecualikan .sis-chip dari aturan global min-height: 44px agar chip tetap ramping (36px), pastikan .sis-tl-row.is-break .sis-tl-time vertikal.

---
SIS v8.43 (2027-01-02)
======================
Perbaikan Visual Profil & Tombol Ikon Kecil (Global 44px min-height override)
- Halaman Profil: Perbaiki tombol ikon kamera pada avatar agar tetap bulat sempurna (28x28px) dan tidak memanjang keluar kartu header hijau.
- Toggle Switch Notifikasi: Perbaiki `.sis-switch` agar tetap berbentuk kapsul horizontal rapi (46x26px) dengan geseran thumb pas (20px), tidak lagi tertarik menjadi lingkaran besar 44x44px.
- Menu Kebab (⋮): Kecualikan `.sis-kebab-btn` dari aturan global `min-height: 44px` agar tetap proporsional persegi di Jadwal & Akun Pengguna.

---
SIS v8.43 (2027-01-01)
======================
Pembaruan UI Modern: 7 Sub-Modul Kelas & Kesiswaan (Admin & Guru) + Menu Siswa & Orang Tua
- Presensi Harian: Input Catatan otomatis muncul saat S/I/A atau ada catatan, tombol Simpan Presensi sticky di bawah (progress X/Y terisi), tanggal & Hadir Semua 1 baris, kartu libur bersih tanpa tombol.
- Rekap Presensi: Hapus judul ganda, bulan di kiri & Excel/Cetak di kanan, tabular-nums, angka 0 diredupkan agar ketidakhadiran menonjol.
- Izin Siswa: Segmented control Menunggu | Semua Riwayat, 1 kartu terkelompok dengan hairline divider, hilangkan divider kosong.
- Buku Saku Siswa: Hapus judul ganda, progress bar kelengkapan, baris bisa diklik langsung ke modal biodata, tombol ikon WA hanya jika ada nomor, centang hijau untuk 100%.
- Koreksi Data: Segmented control Menunggu | Semua, 1 kartu terkelompok dengan diff strip lama -> baru, tombol aksi hanya untuk status BARU.
- Kabar Pulang: Tombol Kirim nonaktif saat mode Siswa Tertentu belum ada siswa dipilih, hapus tombol Kembali ganda.
- Akun Pengguna: Tombol + Akun pindah ke header atas, hapus judul ganda, pill warna peran (Admin/Guru/Ortu/Siswa), menu kebab (⋮) menggantikan tombol Edit & Reset PIN berulang.
- Semua Menu (Siswa & Orang Tua/Wali): Hapus duplikat Jadwal & Profil (sudah ada di bottom nav) dan rapikan grup ikon menjadi baris 4 kolom seimbang.

---
SIS-v8.43 (Updated: 2027-01-02)
===============================
Perubahan di v8.43 (Modern UI Polish):
- Beranda: Agenda Berikutnya & Pengumuman Terbaru memakai single card + hairline divider tanpa nested border; label kategori & tanggal Pengumuman 1 baris; carousel Berita Kegiatan dengan peek tipis di HP.
- Jadwal Pelajaran: info Seragam & Piket Pagi digabung ke 1 kartu ringkas; tombol + Tambah rata kanan; waktu Istirahat konsisten di kolom kiri; jam berurutan dengan mapel+guru sama digabung visual (badge N JP); tombol Edit/Hapus diganti menu titik tiga (⋮).
- Kelas & Kesiswaan: 7 menu dikelompokkan jadi 2 grup (Kehadiran & Harian, Data & Akun) dengan hairline divider; banner libur lebih ringkas; badge angka hanya tampil saat pending > 0.
- Profil: single flat grouped card tanpa nested border; hapus teks instruksi kamera; tombol Simpan Perubahan aktif saat ada perubahan (dirty state); toggle switch modern untuk Notifikasi + tautan ringkas uji notifikasi; Tentang Aplikasi ringkas (expandable); ruang aman bawah di atas navbar.
- Semua Menu: hapus judul ganda, search bar ramping 44px, penataan ulang grup (Kelas pas 8 ikon, Belajar & Pembiasaan, Informasi Sekolah, Layanan & Sistem) tanpa duplikasi Profil/Jadwal.
- Sinkronisasi penuh versi SIS ke v8.43 pada seluruh file paket.

Perubahan di v8.39:
- guru.html: perbaiki bug `List.items` → `List.data` di 3 tempat (`Tabs.renderPantauPick`, `Beranda.render`, dan `Dok.render`) agar dropdown Pilih Ujian di Pantau Ujian, ringkasan Beranda, dan pilihan ujian Daftar Hadir/Berita Acara tidak lagi tampil kosong ("Belum ada ujian dibuat...").
- guru.html & guru-demo.html: selaraskan teks notifikasi/petunjuk dari "tab Ujian saya" ke "tab Pantau".
- Sinkronisasi penuh versi SIS ke v8.39 pada seluruh file paket.

Perubahan di v8.38:
- guru.html & guru-demo.html: setelah "Simpan ujian" berhasil, editor otomatis di-reset dan langsung pindah ke tab "Ujian saya" agar tidak membingungkan atau tersimpan ganda.
- guru.html & guru-demo.html: cegah klik ganda dengan guard `_saving` selama proses simpan berjalan.
- guru.html & guru-demo.html: perjelas label bobot menjadi `bobot N (skala 0–100)` di ringkasan soal dan `bobot N (otomatis dikonversi ke nilai 0–100)` di notifikasi tersimpan ketika total bobot ≠ 100.
- Sinkronisasi penuh versi SIS ke v8.38 pada seluruh file paket.

SIS SD Negeri 1 Godegan — Versi 8.37 (2027-01-01)
================================================================

Pembaruan v8.37 (pasangan Code-v4.22.49.gs):
1. Ruang Persuratan — penambahan jenis **Surat Keputusan (KPTS)** dengan format
   nomor otomatis `×××/KPTS/SRA.D.01/bulan_romawi/tahun` (contoh: `001/KPTS/SRA.D.01/I/2027`).
2. Kartu **Nomor SK berikutnya** di Ruang Persuratan, pilihan filter & form Tambah/Edit Agenda,
   serta kolom pengaturan **Kode SK** (`SURAT_KODE_SK`, default `KPTS`) di modal Kop & KS.

SIS SD Negeri 1 Godegan — Versi 8.36 (2027-01-01)
================================================================

Pembaruan v8.36:
1. Formatter rich() lintas mapel di ujian.html, ujian-demo.html, guru.html, dan guru-demo.html:
   - Matematika: pecahan bertumpuk (1/2, 2 1/2), pangkat (cm2/m3/10^2), akar (√144/∛27).
   - IPAS: subskrip kimia (H2O, CO2, O2, N2, CH4) & satuan majemuk (km/jam, g/cm3) aman.
   - PAI: Arab RTL berharakat (.ar).
   - Mulok Bahasa Jawa: Aksara Jawa (.jv) + fallback Noto Sans Javanese.
   - KKA: blok kode (```...```), kode inline (`...`), dan biner (1010_2) terlindungi.
   - Pengecualian otomatis: URL, tanggal, nomor UU/surat, fonetik Inggris, pasangan kata (dan/atau, is/are), dan tarif.
2. Prompt Generator AI di guru.html menambahkan kaidah notasi lintas mapel.

SIS SD Negeri 1 Godegan — Versi 8.29 (2027-01-01)
================================================================

Pembaruan v8.29:
1. guru.html — Dropdown jumlah pernyataan Benar / Salah (pg_bs_o):
   - Menambahkan pilihan dropdown "3 opsi" / "4 opsi" tepat di samping kotak jumlah
     soal Benar / Salah (seragam dengan PG dan PG Kompleks).
   - Terhubung dinamis ke PG.build() pada Komposisi Soal, Kaidah Khusus BS,
     variasi pola B/S, serta contoh array "pernyataan" & "kunci" di JSON.
2. Membawa seluruh pembaruan v8.22–v8.28 (kartu pratinjau soal rapi di HP,
   PG.build() RCTO + BSKAP B1/B2/C + PAI sahih, tabel Markdown, web.html 5-tab
   & kartu kompak).
3. Bump versi seragam 8.28 -> 8.29 di seluruh berkas paket & Service Worker.


=== v8.57 (2027-01-02) ===
- Fitur Notifikasi HP guru (OneSignal Push) opsional per ujian: tersedia di Buat/Edit Ujian dan menu Lainnya -> Notifikasi HP guru di Pantau Ujian.
- Pilihan kustom: Mati, Saat mulai, Saat kumpul, Semua (mulai, kumpul, terkunci).
- Menggunakan web_push_topic per id_ujian agar notifikasi menumpuk rapi tanpa spam.
- Pasangkan dengan Code-ujian-v1.5.15.gs (menu Sheet: Ujian Digital -> Atur OneSignal Push).


=== v8.57 (2027-01-02) ===
- Optimasi performa Beranda: stale-while-revalidate dengan localStorage agar daftar ujian tampil instan saat dibuka.
- Optimasi Pantau Ujian: payload Firebase Live langsung memperbarui status & progres kartu siswa di memori tanpa menembak ulang ujian_pantau ke GAS tiap 600 ms.
- Siswa (ujian.html) tetap tanpa koneksi streaming permanen Firebase agar aman dari batas 100 koneksi Spark saat 6 kelas serentak.
- Pasangkan dengan Code-ujian-v1.5.16.gs.


=== v8.57 (2027-01-02) ===
- Perbaikan sticky header (.gs-top): ganti overflow-x:hidden menjadi overflow-x:clip pada html, body agar header benar-benar menempel saat digulir.
- Percepat Beranda: cache localStorage untuk DataSiswa.load() (Daftar Murid) serta panggil Beranda.render() langsung dari cache List.load() agar KPI dan Daftar Murid tampil instan (<100 ms) pada kunjungan berikutnya.
