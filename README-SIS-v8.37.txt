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
