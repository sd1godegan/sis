SIS v8.41 (2027-01-01)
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
SIS-v8.41 (Updated: 2027-01-02)
===============================
Perubahan di v8.41 (Modern UI Polish):
- Beranda: Agenda Berikutnya & Pengumuman Terbaru memakai single card + hairline divider tanpa nested border; label kategori & tanggal Pengumuman 1 baris; carousel Berita Kegiatan dengan peek tipis di HP.
- Jadwal Pelajaran: info Seragam & Piket Pagi digabung ke 1 kartu ringkas; tombol + Tambah rata kanan; waktu Istirahat konsisten di kolom kiri; jam berurutan dengan mapel+guru sama digabung visual (badge N JP); tombol Edit/Hapus diganti menu titik tiga (⋮).
- Kelas & Kesiswaan: 7 menu dikelompokkan jadi 2 grup (Kehadiran & Harian, Data & Akun) dengan hairline divider; banner libur lebih ringkas; badge angka hanya tampil saat pending > 0.
- Profil: single flat grouped card tanpa nested border; hapus teks instruksi kamera; tombol Simpan Perubahan aktif saat ada perubahan (dirty state); toggle switch modern untuk Notifikasi + tautan ringkas uji notifikasi; Tentang Aplikasi ringkas (expandable); ruang aman bawah di atas navbar.
- Semua Menu: hapus judul ganda, search bar ramping 44px, penataan ulang grup (Kelas pas 8 ikon, Belajar & Pembiasaan, Informasi Sekolah, Layanan & Sistem) tanpa duplikasi Profil/Jadwal.
- Sinkronisasi penuh versi SIS ke v8.41 pada seluruh file paket.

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
