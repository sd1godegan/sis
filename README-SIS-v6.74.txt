SIS v6.74 — WIZARD & PERAPIAN TAMPILAN

Isi paket:
- Frontend SIS, termasuk guru.html dengan alur Buat Ujian 5 tahap.
- Backend Ujian Digital disediakan terpisah sebagai Code-ujian-v1.5.0.gs.

Perubahan frontend:
1. Identitas Ujian
2. Pengaturan Ujian
3. Susun Soal
4. Tampilan dan Ketentuan
5. Periksa dan Terbitkan

Draf:
- Perubahan form dijadwalkan tersimpan otomatis melalui endpoint ujian_draf_simpan.
- Tombol Draf tersimpan memuat daftar draf milik akun guru.
- Draf dapat dibuka kembali atau dihapus.
- Setelah ujian berhasil disimpan, draf terkait dihapus.

PENTING — URUTAN PEMASANGAN:
1. Pastikan backend Ujian Digital sudah diperbarui memakai Code-ujian-v1.5.0.gs.
2. Pastikan initializeSystem() sudah dijalankan sekali pada project backend tersebut agar sheet DraftUjian tersedia.
3. Deploy backend sebagai versi baru dan pastikan URL API yang dipakai SIS mengarah ke deployment tersebut.
4. Unggah isi ZIP SIS v6.74 untuk memperbarui frontend.

Backend SIS utama tidak diubah pada rilis ini. Nomor versinya tetap mengikuti rilis backend SIS yang sedang digunakan. Backend Ujian Digital terpisah dari backend SIS utama.

Validasi yang dilakukan:
- Pemeriksaan sintaks JavaScript pada script di guru.html: lulus.
- Pemeriksaan sintaks Code-ujian-v1.5.0.gs: lulus.
- Belum dilakukan uji end-to-end pada spreadsheet/deployment produksi. Uji simpan, daftar, pulihkan, dan hapus draf setelah deployment.


Revisi header layanan: tombol Menu konsisten di kiri dan judul halaman di kanan pada seluruh halaman layanan guru, termasuk tampilan mobile. Tidak mengubah API/backend atau data ujian.


Revisi konsistensi toolbar:
- Menu di kiri dan judul halaman di kanan dipertahankan.
- Aksi utama berada di kiri, tombol Muat ulang di kanan.
- Judul lokal yang berulang di Rekap Nilai, Catat Nilai, dan Bank Soal dihilangkan.
- Analisis Butir Soal memakai pencarian ujian dengan saran (datalist), bukan dropdown panjang; cocok untuk daftar ujian ratusan.
- Tombol penyegaran diseragamkan menggunakan label “Muat ulang”.


Rilis v6.74: pembaruan nomor versi dan cache-busting frontend dari basis v6.73-toolbar-konsisten. Fitur toolbar, header, wizard, dan pencarian analisis dipertahankan. Backend Ujian dan backend SIS utama disediakan sebagai berkas terpisah.


Rilis v6.74: cache-busting frontend diperbarui dari v6.73-toolbar-konsisten. Backend Ujian Digital terpisah sebagai v1.5.0; backend SIS utama tetap v4.22.25.
