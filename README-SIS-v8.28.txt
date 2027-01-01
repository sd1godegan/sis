SIS SD Negeri 1 Godegan — Versi 8.28 (2027-01-01)
================================================================

Pembaruan v8.28:
1. guru.html — Perapian Kartu Pratinjau Soal di Layar HP (qHtml):
   - Teks opsi jauh lebih lega: menyembunyikan teks pill "kunci" pada HP (kotak hijau +
     centang sudah jelas) dan mengubah tombol "+ gambar" menjadi ikon gambar ringkas
     dengan label desktop tetap utuh.
   - Baris tombol aksi soal (Ubah, ↑, ↓, Gambar, Duplikat, Hapus) kini muat rapi
     1 baris di HP memakai ikon SVG garis bersih + tombol Hapus rata kanan.
   - Bagian Pembahasan dibungkus kotak callout hijau lembut (.pv-pemb) dengan dukungan
     mode gelap dan jarak baris pertanyaan (.card.pv > p) lebih nyaman dibaca.
2. Seluruh pembaruan v8.22–v8.27 (PG.build() RCTO + BSKAP B1/B2/C + PAI sahih +
   tabel Markdown + web.html 5-tab & kartu kompak) dipertahankan utuh (0 regresi).
3. Bump versi seragam 8.27 -> 8.28 di seluruh berkas paket & Service Worker.
