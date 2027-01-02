'use strict';
/* ==========================================================================
 *  SIS Demo Mode Engine & Fictional LocalStorage Database (v8.55)
 *  Hanya dimuat oleh demo.html — index.html asli 100% steril & ringan.
 *  Semua data disimpan lokal di browser (sis_demo_db_v5 & sis_demo_v1_*).
 *  Nol request ke Google Apps Script / Google Sheets produksi.
 * ======================================================================== */
(function () {
  if (!window.SIS_DEMO_MODE) return;

  var DB_KEY = 'sis_demo_db_v5';
  var ROLE_KEY = 'sis_demo_role_v1';
  var HIDE_KEY = 'sis_demo_bar_hidden_v1';
  var TODAY = (function () {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  })();
  var THIS_MONTH = TODAY.slice(0, 7);
  var THIS_YEAR = TODAY.slice(0, 4);

  function nowStr() {
    var d = new Date();
    return TODAY + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function makeSeedDb() {
    var students = [
      { id_siswa: 'SW001', nisn: '0181234501', no_absen: 1, nama_siswa: 'Bima Pratama', kelas: '1', jenis_kelamin: 'L', nama_ortu: 'Budi Santoso', no_hp: '081200001101', alamat: 'Jl. Melati No. 12, Bantul', tanggal_lahir: '2019-03-14' },
      { id_siswa: 'SW002', nisn: '0181234502', no_absen: 2, nama_siswa: 'Citra Maharani', kelas: '1', jenis_kelamin: 'P', nama_ortu: 'Dewi Lestari', no_hp: '081200001102', alamat: 'Jl. Mawar No. 5, Bantul', tanggal_lahir: '2019-06-21' },
      { id_siswa: 'SW003', nisn: '0181234503', no_absen: 3, nama_siswa: 'Dimas Saputra', kelas: '1', jenis_kelamin: 'L', nama_ortu: 'Hendra Wijaya', no_hp: '081200001103', alamat: 'Jl. Kenanga No. 8, Bantul', tanggal_lahir: '2019-01-09' },
      { id_siswa: 'SW004', nisn: '0181234504', no_absen: 4, nama_siswa: 'Nadia Azzahra', kelas: '1', jenis_kelamin: 'P', nama_ortu: 'Sri Rahayu', no_hp: '081200001104', alamat: 'Jl. Dahlia No. 19, Bantul', tanggal_lahir: '2019-08-30' },
      { id_siswa: 'SW005', nisn: '0181234505', no_absen: 5, nama_siswa: 'Rafi Kurniawan', kelas: '1', jenis_kelamin: 'L', nama_ortu: 'Agus Setiawan', no_hp: '081200001105', alamat: 'Jl. Flamboyan No. 3, Bantul', tanggal_lahir: '2019-05-11' },
      { id_siswa: 'SW006', nisn: '0181234506', no_absen: 6, nama_siswa: 'Salsa Putri', kelas: '1', jenis_kelamin: 'P', nama_ortu: 'Yuni Kartika', no_hp: '', alamat: 'Jl. Anggrek No. 7, Bantul', tanggal_lahir: '2019-11-02' },
      { id_siswa: 'SW007', nisn: '0171234507', no_absen: 1, nama_siswa: 'Galang Ramadhan', kelas: '2', jenis_kelamin: 'L', nama_ortu: 'Eko Prasetyo', no_hp: '081200001201', alamat: 'Jl. Merpati No. 4, Bantul', tanggal_lahir: '2018-04-12' },
      { id_siswa: 'SW008', nisn: '0171234508', no_absen: 2, nama_siswa: 'Hana Permata', kelas: '2', jenis_kelamin: 'P', nama_ortu: 'Lina Marlina', no_hp: '081200001202', alamat: 'Jl. Cendana No. 11, Bantul', tanggal_lahir: '2018-07-19' },
      { id_siswa: 'SW009', nisn: '0161234509', no_absen: 1, nama_siswa: 'Ilham Nugroho', kelas: '3', jenis_kelamin: 'L', nama_ortu: 'Bambang Sutrisno', no_hp: '081200001301', alamat: 'Jl. Kamboja No. 2, Bantul', tanggal_lahir: '2017-02-28' },
      { id_siswa: 'SW010', nisn: '0151234510', no_absen: 1, nama_siswa: 'Kirana Puspita', kelas: '4', jenis_kelamin: 'P', nama_ortu: 'Dian Pertiwi', no_hp: '081200001401', alamat: 'Jl. Teratai No. 15, Bantul', tanggal_lahir: '2016-09-07' },
      { id_siswa: 'SW011', nisn: '0141234511', no_absen: 1, nama_siswa: 'M. Arya Wibowo', kelas: '5', jenis_kelamin: 'L', nama_ortu: 'Slamet Riyadi', no_hp: '081200001501', alamat: 'Jl. Bougenville No. 9, Bantul', tanggal_lahir: '2015-10-16' },
      { id_siswa: 'SW012', nisn: '0131234512', no_absen: 1, nama_siswa: 'Tiara Andini', kelas: '6', jenis_kelamin: 'P', nama_ortu: 'Wati Wulansari', no_hp: '081200001601', alamat: 'Jl. Sakura No. 6, Bantul', tanggal_lahir: '2014-12-03' }
    ];

    var users = [
      { id_user: 'U_ADM', username: 'ADMIN', nama_tampilan: 'Administrator Sekolah (Demo)', peran: 'admin', kelas: 'ALL', relasi_id_siswa: '', no_hp: '081200000001', foto_url: '', aktif: true },
      { id_user: 'U_G01', username: 'GURU', nama_tampilan: 'Rina Wulandari, S.Pd.', peran: 'guru', kelas: '1', relasi_id_siswa: '', no_hp: '081200000101', foto_url: '', aktif: true },
      { id_user: 'U_G02', username: 'G002', nama_tampilan: 'Ahmad Fauzi, S.Pd.', peran: 'guru', kelas: '2', relasi_id_siswa: '', no_hp: '081200000102', foto_url: '', aktif: true },
      { id_user: 'U_G03', username: 'G003', nama_tampilan: 'Siti Aminah, S.Pd.', peran: 'guru', kelas: '3', relasi_id_siswa: '', no_hp: '081200000103', foto_url: '', aktif: true },
      { id_user: 'U_G04', username: 'G004', nama_tampilan: 'Candra Wijaya, S.Pd.', peran: 'guru', kelas: '4', relasi_id_siswa: '', no_hp: '081200000104', foto_url: '', aktif: true },
      { id_user: 'U_G05', username: 'G005', nama_tampilan: 'Indah Permatasari, S.Pd.', peran: 'guru', kelas: '5', relasi_id_siswa: '', no_hp: '081200000105', foto_url: '', aktif: true },
      { id_user: 'U_G06', username: 'G006', nama_tampilan: 'Bagus Santoso, S.Pd.', peran: 'guru', kelas: '6', relasi_id_siswa: '', no_hp: '081200000106', foto_url: '', aktif: true },
      { id_user: 'U_OT1', username: 'ORTU', nama_tampilan: 'Budi Santoso (Wali Bima)', peran: 'ortu', kelas: '1', relasi_id_siswa: 'SW001', no_hp: '081200001101', foto_url: '', aktif: true },
      { id_user: 'U_OT2', username: 'OT002', nama_tampilan: 'Dewi Lestari (Wali Citra)', peran: 'ortu', kelas: '1', relasi_id_siswa: 'SW002', no_hp: '081200001102', foto_url: '', aktif: true },
      { id_user: 'U_SW1', username: 'SISWA', nama_tampilan: 'Bima Pratama', peran: 'siswa', kelas: '1', relasi_id_siswa: 'SW001', no_hp: '', foto_url: '', aktif: true }
    ];

    var jadwal = [
      { id_jadwal: 'J1', kelas: '1', hari: 'Senin', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'Upacara & Pancasila', guru: 'Rina Wulandari, S.Pd.', seragam: 'Merah Putih' },
      { id_jadwal: 'J2', kelas: '1', hari: 'Senin', jam_mulai: '08.55', jam_selesai: '09.35', mapel: 'Bahasa Indonesia', guru: 'Rina Wulandari, S.Pd.', seragam: 'Merah Putih' },
      { id_jadwal: 'J3', kelas: '1', hari: 'Selasa', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'Matematika', guru: 'Rina Wulandari, S.Pd.', seragam: 'Merah Putih' },
      { id_jadwal: 'J4', kelas: '1', hari: 'Rabu', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'PJOK', guru: 'Rina Wulandari, S.Pd.', seragam: 'Kaos Olahraga' },
      { id_jadwal: 'J5', kelas: '1', hari: 'Kamis', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'Seni Budaya', guru: 'Rina Wulandari, S.Pd.', seragam: 'Batik' },
      { id_jadwal: 'J6', kelas: '1', hari: 'Jumat', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'PAI & Budi Pekerti', guru: 'Ahmad Fauzi, S.Pd.', seragam: 'Muslim' },
      { id_jadwal: 'J7', kelas: '2', hari: 'Senin', jam_mulai: '07.15', jam_selesai: '08.55', mapel: 'PAI & Budi Pekerti', guru: 'Ahmad Fauzi, S.Pd.', seragam: 'Merah Putih' }
    ];

    var info = [
      { id_info: 'INF1', judul: 'Pengumpulan Buku Tugas Semester', isi: 'Mohon seluruh siswa mengumpulkan buku tugas paling lambat hari Jumat pukul 09.00 WIB.', target_kelas: 'ALL', kategori: 'Pengumuman', tanggal: TODAY, penulis: 'Administrator Sekolah (Demo)', dibaca: false },
      { id_info: 'INF2', judul: 'Kegiatan Jumat Sehat & Bersih', isi: 'Seluruh siswa Kelas 1–6 memakai seragam olahraga untuk kegiatan senam pagi bersama.', target_kelas: '1', kategori: 'Kegiatan', tanggal: TODAY, penulis: 'Rina Wulandari, S.Pd.', dibaca: false }
    ];

    var izin = [
      { id_izin: 'IZ1', id_siswa: 'SW002', nama_siswa: 'Citra Maharani', kelas: '1', tanggal_izin: TODAY, jenis_izin: 'SAKIT', keterangan: 'Demam ringan, istirahat di rumah.', bukti_url: '', status_verifikasi: 'MENUNGGU', catatan_guru: '', waktu_kirim: nowStr(), id_pengirim: 'U_OT2' },
      { id_izin: 'IZ2', id_siswa: 'SW001', nama_siswa: 'Bima Pratama', kelas: '1', tanggal_izin: TODAY, jenis_izin: 'IZIN', keterangan: 'Keperluan keluarga di luar kota.', bukti_url: '', status_verifikasi: 'DITERIMA', catatan_guru: 'Sudah dicatat pada presensi.', waktu_kirim: nowStr(), id_pengirim: 'U_OT1' }
    ];

    var laporan = [
      { id_laporan: 'LAP1', kategori_bsan: 'Saran & Apresiasi', judul: 'Lampu Lorong Kelas 2 Redup', uraian: 'Mohon dibantu pengecekan lampu lorong sebelah timur karena agak redup saat pagi mendung.', lokasi_kejadian: 'Lorong Kelas 2', nama_siswa_terkait: 'Bima Pratama', nama_pelapor: 'Budi Santoso (Wali Bima)', anonim: false, status_laporan: 'BARU', tanggapan_sekolah: '', ditangani_oleh: '', bukti_url: '', bukti_tindak_lanjut: '', waktu_kirim: nowStr(), id_pelapor: 'U_OT1', milik_saya: true, bisa_tindak_lanjut: true },
      { id_laporan: 'LAP2', kategori_bsan: 'Keamanan Fisik & Sarpras', judul: 'Area Parkir Sepeda Rapi & Aman', uraian: 'Terima kasih, penataan parkir sepeda siswa pagi ini sangat tertib dan aman.', lokasi_kejadian: 'Halaman Parkir', nama_siswa_terkait: '', nama_pelapor: 'Pelapor Anonim', anonim: true, status_laporan: 'SELESAI', tanggapan_sekolah: 'Terima kasih atas masukannya, akan terus kami pertahankan.', ditangani_oleh: 'Administrator Sekolah (Demo)', bukti_url: '', bukti_tindak_lanjut: '', waktu_kirim: nowStr(), id_pelapor: 'U_OT2', milik_saya: false, bisa_tindak_lanjut: true }
    ];

    var agenda = [
      { id_agenda: 'AG1', judul: 'Rapat Koordinasi Komite Sekolah', tanggal_mulai: TODAY, tanggal_selesai: TODAY, waktu: '09.00 WIB', lokasi: 'Ruang Guru', kategori: 'Rapat', libur: false, deskripsi: 'Koordinasi program sekolah semester genap.' },
      { id_agenda: 'AG2', judul: 'Classmeeting & Pentas Karya', tanggal_mulai: TODAY, tanggal_selesai: TODAY, waktu: '07.30 WIB', lokasi: 'Halaman Sekolah', kategori: 'Kegiatan', libur: false, deskripsi: 'Lomba antarkelas dan pameran karya siswa.' }
    ];

    var surat_agenda = [
      { id_agenda: 'SA1', arah: 'KELUAR', nomor_surat: '422/001/SRA.D.01/XII/' + THIS_YEAR, tanggal_surat: TODAY, pihak: 'Dinas Pendidikan Bantul', perihal: 'Laporan Kegiatan Semester 1', keterangan: 'Arsip contoh', arsip_url: '' },
      { id_agenda: 'SA2', arah: 'UNDANGAN', nomor_surat: '005/001/SRA.D.01/XII/' + THIS_YEAR, tanggal_surat: TODAY, pihak: 'Wali Murid Kelas 1–6', perihal: 'Undangan Pengambilan Rapor', keterangan: 'Contoh surat undangan', arsip_url: '' },
      { id_agenda: 'SA3', arah: 'MASUK', nomor_surat: '420/118/DIKBUD/' + THIS_YEAR, tanggal_surat: TODAY, pihak: 'Korwil Kapanewon', perihal: 'Edaran Kalender Pendidikan', keterangan: 'Sudah didisposisi', arsip_url: '' }
    ];

    var surat_permohonan = [
      { id_surat: 'SP1', jenis_surat: 'Keterangan Siswa Aktif', id_siswa: 'SW001', nama_siswa: 'Bima Pratama', kelas: '1', nama_ortu: 'Budi Santoso', keperluan: 'Administrasi kependudukan', status: 'MENUNGGU', nomor_surat: '', catatan_admin: '', tanggal_aju: TODAY, id_pemohon: 'U_OT1' },
      { id_surat: 'SP2', jenis_surat: 'Keterangan Siswa Aktif', id_siswa: 'SW002', nama_siswa: 'Citra Maharani', kelas: '1', nama_ortu: 'Dewi Lestari', keperluan: 'Kelengkapan beasiswa', status: 'SIAP', nomor_surat: '422/002/SRA.D.01/XII/' + THIS_YEAR, catatan_admin: 'Silakan diambil di sekolah.', tanggal_aju: TODAY, id_pemohon: 'U_OT2' }
    ];

    var notifikasi = [
      { id_notif: 'N1', target_role: 'ortu', id_siswa: 'SW001', judul: 'Pembelajaran Selesai', pesan: 'Pembelajaran hari ini telah berakhir. Mohon segera menjemput ananda.', waktu: nowStr(), pengirim: 'Rina Wulandari, S.Pd.', dibaca: false }
    ];

    // Hari ini sengaja dikosongkan agar guru bisa mencoba simulasi isi & simpan presensi secara langsung
    var presensi = {};


    var berita = [
      { id_berita: 'BR1', judul: 'Semarak Classmeeting & Pentas Karya Akhir Semester', ringkasan: 'Siswa Kelas 1–6 mengikuti lomba persahabatan dan pameran karya kreatif di halaman sekolah.', isi: 'Kegiatan classmeeting akhir semester berlangsung meriah di halaman sekolah.\n\nBerbagai cabang lomba persahabatan diikuti seluruh kelas dengan penuh sportivitas, dilanjutkan pameran karya siswa seperti gambar, poster, dan puisi sederhana.', kategori: 'Kegiatan', tanggal: TODAY, penulis: 'Administrator Sekolah (Demo)', foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTAzZDI3Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5DbGFzc21lZXRpbmcgMjAyNjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbWFuZ2F0IHNwb3J0aWZpdGFzIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTAzZDI3Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5DbGFzc21lZXRpbmcgMjAyNjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbWFuZ2F0IHNwb3J0aWZpdGFzIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTAzZDI3Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5DbGFzc21lZXRpbmcgMjAyNjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbWFuZ2F0IHNwb3J0aWZpdGFzIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=' },
      { id_berita: 'BR2', judul: 'Jumat Sehat: Senam Pagi dan Kerja Bakti Bersama', ringkasan: 'Seluruh warga sekolah membiasakan hidup sehat melalui senam pagi dan bersih-bersih lingkungan.', isi: 'Setiap Jumat pagi, seluruh siswa dan guru melaksanakan senam bersama di lapangan sekolah.\n\nSetelah beristirahat sejenak, siswa membersihkan ruang kelas dan taman sekitar sebagai wujud kepedulian lingkungan.', kategori: 'Sekolah', tanggal: TODAY, penulis: 'Rina Wulandari, S.Pd.', foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMGY3NjZlIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTE1ZTU5Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5KdW1hdCBTZWhhdDwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbmFtIHBhZ2kgYmVyc2FtYSBkaSBoYWxhbWFuPC90ZXh0Pgo8L3N2Zz4=', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMGY3NjZlIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTE1ZTU5Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5KdW1hdCBTZWhhdDwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbmFtIHBhZ2kgYmVyc2FtYSBkaSBoYWxhbWFuPC90ZXh0Pgo8L3N2Zz4=', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMGY3NjZlIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTE1ZTU5Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5KdW1hdCBTZWhhdDwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPlNlbmFtIHBhZ2kgYmVyc2FtYSBkaSBoYWxhbWFuPC90ZXh0Pgo8L3N2Zz4=' },
      { id_berita: 'BR3', judul: 'Penguatan Literasi Lewat Pojok Baca Kelas', ringkasan: 'Pembiasaan membaca 15 menit sebelum pelajaran meningkatkan minat baca siswa sejak dini.', isi: 'Setiap kelas menata pojok baca dengan buku cerita bergambar dan bacaan pengetahuan populer.\n\nOrang tua turut diajak mendampingi kebiasaan membaca di rumah agar kemampuan literasi anak makin kuat.', kategori: 'Akademik', tanggal: TODAY, penulis: 'Ahmad Fauzi, S.Pd.', foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMWQ0ZWQ4Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWUzYThhIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb2pvayBCYWNhIEtlbGFzPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+QnVkYXlhIGxpdGVyYXNpIHBhZ2kgMTUgbWVuaXQ8L3RleHQ+Cjwvc3ZnPg==', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMWQ0ZWQ4Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWUzYThhIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb2pvayBCYWNhIEtlbGFzPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+QnVkYXlhIGxpdGVyYXNpIHBhZ2kgMTUgbWVuaXQ8L3RleHQ+Cjwvc3ZnPg==', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMWQ0ZWQ4Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMWUzYThhIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb2pvayBCYWNhIEtlbGFzPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+QnVkYXlhIGxpdGVyYXNpIHBhZ2kgMTUgbWVuaXQ8L3RleHQ+Cjwvc3ZnPg==' }
    ];

    var galeri = [
      { id_galeri: 'GL1', judul: 'Upacara Bendera Hari Senin', album: 'Kegiatan Sekolah', keterangan: 'Suasana tertib upacara bendera di halaman sekolah.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5VcGFjYXJhIEJlbmRlcmE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5IYWxhbWFuIFNEIE5lZ2VyaSAxIEdvZGVnYW48L3RleHQ+Cjwvc3ZnPg==', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5VcGFjYXJhIEJlbmRlcmE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5IYWxhbWFuIFNEIE5lZ2VyaSAxIEdvZGVnYW48L3RleHQ+Cjwvc3ZnPg==', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTY2NTM0Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5VcGFjYXJhIEJlbmRlcmE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5IYWxhbWFuIFNEIE5lZ2VyaSAxIEdvZGVnYW48L3RleHQ+Cjwvc3ZnPg==' },
      { id_galeri: 'GL2', judul: 'Belajar Kelompok Kelas 1', album: 'Pembelajaran', keterangan: 'Siswa berdiskusi aktif saat pembelajaran tematik.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDM2OWExIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDc1OTg1Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5CZWxhamFyIEtlbG9tcG9rPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+RGlza3VzaSBha3RpZiBLZWxhcyAxPC90ZXh0Pgo8L3N2Zz4=', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDM2OWExIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDc1OTg1Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5CZWxhamFyIEtlbG9tcG9rPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+RGlza3VzaSBha3RpZiBLZWxhcyAxPC90ZXh0Pgo8L3N2Zz4=', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDM2OWExIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDc1OTg1Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5CZWxhamFyIEtlbG9tcG9rPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+RGlza3VzaSBha3RpZiBLZWxhcyAxPC90ZXh0Pgo8L3N2Zz4=' },
      { id_galeri: 'GL3', judul: 'Senam Pagi Jumat Sehat', album: 'Jumat Sehat', keterangan: 'Gerak bersama menjaga kebugaran warga sekolah.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDQ3ODU3Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDY1ZjQ2Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5TZW5hbSBQYWdpPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2VnaWF0YW4gSnVtYXQgU2VoYXQ8L3RleHQ+Cjwvc3ZnPg==', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDQ3ODU3Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDY1ZjQ2Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5TZW5hbSBQYWdpPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2VnaWF0YW4gSnVtYXQgU2VoYXQ8L3RleHQ+Cjwvc3ZnPg==', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDQ3ODU3Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDY1ZjQ2Ii8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5TZW5hbSBQYWdpPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2VnaWF0YW4gSnVtYXQgU2VoYXQ8L3RleHQ+Cjwvc3ZnPg==' },
      { id_galeri: 'GL4', judul: 'Pameran Karya Siswa', album: 'Pentas Karya', keterangan: 'Apresiasi kreativitas siswa akhir semester.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjN2MyZDEyIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOWEzNDEyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QZW50YXMgS2FyeWE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5QYW1lcmFuIGhhc2lsIGthcnlhIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjN2MyZDEyIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOWEzNDEyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QZW50YXMgS2FyeWE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5QYW1lcmFuIGhhc2lsIGthcnlhIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjN2MyZDEyIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjOWEzNDEyIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QZW50YXMgS2FyeWE8L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyNTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE5IiBmb250LXdlaWdodD0iNTAwIiBmaWxsPSIjZTJlOGYwIj5QYW1lcmFuIGhhc2lsIGthcnlhIHNpc3dhPC90ZXh0Pgo8L3N2Zz4=' }
    ];

    var karya = [
      { id_karya: 'KR1', judul: 'Jaga Sekolahku Tetap Bersih', jenis: 'GAMBAR', nama_siswa: 'Bima Pratama', kelas: '1', deskripsi: 'Poster ajakan membuang sampah pada tempatnya.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTU4MDNkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb3N0ZXIgTGluZ2t1bmdhbjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPkthcnlhIEJpbWEgUHJhdGFtYSAoS2xzIDEpPC90ZXh0Pgo8L3N2Zz4=', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTU4MDNkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb3N0ZXIgTGluZ2t1bmdhbjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPkthcnlhIEJpbWEgUHJhdGFtYSAoS2xzIDEpPC90ZXh0Pgo8L3N2Zz4=', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMTU4MDNkIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTQ1MzJkIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5Qb3N0ZXIgTGluZ2t1bmdhbjwvdGV4dD4KPHRleHQgeD0iNDQiIHk9IjI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTkiIGZvbnQtd2VpZ2h0PSI1MDAiIGZpbGw9IiNlMmU4ZjAiPkthcnlhIEJpbWEgUHJhdGFtYSAoS2xzIDEpPC90ZXh0Pgo8L3N2Zz4=' },
      { id_karya: 'KR2', judul: 'Pagi Cerah di Sekolah', jenis: 'PUISI', nama_siswa: 'Citra Maharani', kelas: '1', deskripsi: 'Puisi pendek tentang semangat berangkat sekolah.', tanggal: TODAY, foto_url: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNDMzOGNhIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMzEyZTgxIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QdWlzaSBQYWdpIENlcmFoPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2FyeWEgQ2l0cmEgTWFoYXJhbmkgKEtscyAxKTwvdGV4dD4KPC9zdmc+', foto_kecil: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNDMzOGNhIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMzEyZTgxIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QdWlzaSBQYWdpIENlcmFoPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2FyeWEgQ2l0cmEgTWFoYXJhbmkgKEtscyAxKTwvdGV4dD4KPC9zdmc+', foto_besar: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgMzYwIj4KPGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNDMzOGNhIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMzEyZTgxIi8+PC9saW5lYXJHcmFkaWVudD48L2RlZnM+CjxyZWN0IHdpZHRoPSI2NDAiIGhlaWdodD0iMzYwIiBmaWxsPSJ1cmwoI2cpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcwIiByPSI5NSIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjE4Ii8+CjxjaXJjbGUgY3g9IjkwIiBjeT0iMzEwIiByPSIxMjAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCIvPgo8cmVjdCB4PSI0NCIgeT0iNDQiIHdpZHRoPSIxMjgiIGhlaWdodD0iMzIiIHJ4PSIxNiIgZmlsbD0iI2VhYjMwOCIgZmlsbC1vcGFjaXR5PSIwLjkyIi8+Cjx0ZXh0IHg9IjEwOCIgeT0iNjUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjMTAzZDI3IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5ERU1PIEZPVE88L3RleHQ+Cjx0ZXh0IHg9IjQ0IiB5PSIyMTAiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjM0IiBmb250LXdlaWdodD0iODAwIiBmaWxsPSIjZmZmZmZmIj5QdWlzaSBQYWdpIENlcmFoPC90ZXh0Pgo8dGV4dCB4PSI0NCIgeT0iMjUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxOSIgZm9udC13ZWlnaHQ9IjUwMCIgZmlsbD0iI2UyZThmMCI+S2FyeWEgQ2l0cmEgTWFoYXJhbmkgKEtscyAxKTwvdGV4dD4KPC9zdmc+' }
    ];

    var dokumen = [
      { id_dokumen: 'DK1', judul: 'Kalender Pendidikan Contoh 2026/2027', kategori: 'Akademik', deskripsi: 'Dokumen simulasi kalender akademik tahun ajaran berjalan.', tipe: 'pdf', ukuran_kb: 420, url: 'https://demo.local/kalender-demo.pdf', unduh_url: 'https://demo.local/kalender-demo.pdf', tanggal: TODAY },
      { id_dokumen: 'DK2', judul: 'Tata Tertib Siswa (Contoh)', kategori: 'Kesiswaan', deskripsi: 'Panduan singkat kedisiplinan dan budaya positif sekolah.', tipe: 'pdf', ukuran_kb: 280, url: 'https://demo.local/tata-tertib-demo.pdf', unduh_url: 'https://demo.local/tata-tertib-demo.pdf', tanggal: TODAY }
    ];

    var koreksi = [
      { id_koreksi: 'KOR1', id_siswa: 'SW001', nama_siswa: 'Bima Pratama', kelas: '1', field: 'no_hp', nilai_lama: '081200001101', nilai_baru: '081299990001', alasan: 'Pembaruan nomor WhatsApp wali murid (contoh)', status: 'MENUNGGU', waktu: nowStr(), id_pengirim: 'U_OT1' }
    ];

    function buildKaihLog(mingguKe, bulan, tahun, salat, lain) {
      var sTot = salat.subuh + salat.dzuhur + salat.ashar + salat.maghrib + salat.isya;
      var lTot = lain.bangun + lain.tidur + lain.mengaji + lain.olahraga + lain.makan + lain.belajar + lain.sosial;
      var total = sTot + lTot;
      var maks = 63;
      var persen = Math.round(total / maks * 100);
      var pred = persen >= 85 ? 'Sangat Baik' : persen >= 70 ? 'Baik' : persen >= 50 ? 'Cukup' : 'Perlu Pendampingan';
      return {
        minggu_ke: mingguKe,
        bulan: bulan,
        tahun: tahun,
        skor: {
          salat: salat,
          salat_total: sTot,
          salat_maks: 35,
          bangun: lain.bangun,
          tidur: lain.tidur,
          mengaji: lain.mengaji,
          olahraga: lain.olahraga,
          makan: lain.makan,
          belajar: lain.belajar,
          sosial: lain.sosial,
          lain_total: lTot,
          lain_maks: 28,
          total: total,
          maks: maks,
          persen: persen,
          predikat: pred
        }
      };
    }

    function addSelisih(logs) {
      for (var i = 0; i < logs.length; i++) {
        if (logs[i + 1]) logs[i].skor.selisih = logs[i].skor.persen - logs[i + 1].skor.persen;
      }
      return logs;
    }

    var kaihSkala = { salat_per_waktu: 7, lain_per_kebiasaan: 4, ambang: [85, 70, 50] };
    var kebiasaan = {
      SW001: {
        tersedia: true,
        skala: kaihSkala,
        logs: addSelisih([
          buildKaihLog(4, 'Desember', 2026,
            { subuh: 6, dzuhur: 7, ashar: 6, maghrib: 7, isya: 6 },
            { bangun: 4, tidur: 3, mengaji: 4, olahraga: 3, makan: 4, belajar: 4, sosial: 3 }),
          buildKaihLog(3, 'Desember', 2026,
            { subuh: 5, dzuhur: 6, ashar: 6, maghrib: 7, isya: 5 },
            { bangun: 4, tidur: 3, mengaji: 3, olahraga: 3, makan: 4, belajar: 3, sosial: 3 }),
          buildKaihLog(2, 'Desember', 2026,
            { subuh: 5, dzuhur: 6, ashar: 5, maghrib: 6, isya: 5 },
            { bangun: 3, tidur: 2, mengaji: 3, olahraga: 2, makan: 4, belajar: 3, sosial: 3 }),
          buildKaihLog(1, 'Desember', 2026,
            { subuh: 4, dzuhur: 5, ashar: 5, maghrib: 6, isya: 4 },
            { bangun: 3, tidur: 2, mengaji: 3, olahraga: 2, makan: 3, belajar: 3, sosial: 2 })
        ])
      },
      SW002: {
        tersedia: true,
        skala: kaihSkala,
        logs: addSelisih([
          buildKaihLog(4, 'Desember', 2026,
            { subuh: 7, dzuhur: 7, ashar: 6, maghrib: 7, isya: 6 },
            { bangun: 4, tidur: 4, mengaji: 4, olahraga: 3, makan: 4, belajar: 4, sosial: 4 }),
          buildKaihLog(3, 'Desember', 2026,
            { subuh: 6, dzuhur: 7, ashar: 6, maghrib: 7, isya: 5 },
            { bangun: 4, tidur: 3, mengaji: 4, olahraga: 3, makan: 4, belajar: 3, sosial: 3 }),
          buildKaihLog(2, 'Desember', 2026,
            { subuh: 5, dzuhur: 6, ashar: 5, maghrib: 6, isya: 5 },
            { bangun: 3, tidur: 3, mengaji: 3, olahraga: 3, makan: 3, belajar: 4, sosial: 3 })
        ])
      }
    };

    function buildGembira(catatan) {
      var pos = 0, neg = 0, poin = 0;
      catatan.forEach(function (c) {
        if (c.jenis === 'Positif') pos++; else neg++;
        poin += Number(c.poin) || 0;
      });
      return {
        tersedia: true,
        ringkasan: { positif: pos, negatif: neg, poin: poin },
        catatan: catatan
      };
    }

    var gembira = {
      SW001: buildGembira([
        { tanggal: TODAY, jenis: 'Positif', kategori: 'Gotong Royong', poin: 10, deskripsi: 'Membantu teman merapikan buku perpustakaan kelas tanpa diminta.', pencatat: 'Rina Wulandari, S.Pd.' },
        { tanggal: THIS_MONTH + '-21', jenis: 'Positif', kategori: 'Disiplin', poin: 5, deskripsi: 'Datang tepat waktu dan langsung mempersiapkan peralatan belajar.', pencatat: 'Rina Wulandari, S.Pd.' },
        { tanggal: THIS_MONTH + '-16', jenis: 'Negatif', kategori: 'Fokus Belajar', poin: -2, deskripsi: 'Sempat mengobrol saat penjelasan tugas kelompok; sudah diingatkan dan kembali tertib.', pencatat: 'Rina Wulandari, S.Pd.' },
        { tanggal: THIS_MONTH + '-10', jenis: 'Positif', kategori: 'Peduli Lingkungan', poin: 5, deskripsi: 'Inisiatif membuang sampah plastik yang ditemukan di depan kelas.', pencatat: 'Ahmad Fauzi, S.Pd.' }
      ]),
      SW002: buildGembira([
        { tanggal: TODAY, jenis: 'Positif', kategori: 'Kemandirian', poin: 10, deskripsi: 'Menyelesaikan tugas membaca nyaring dengan percaya diri dan membantu teman yang kesulitan.', pencatat: 'Rina Wulandari, S.Pd.' },
        { tanggal: THIS_MONTH + '-18', jenis: 'Positif', kategori: 'Sopan Santun', poin: 5, deskripsi: 'Selalu memberi salam kepada guru dan petugas sekolah saat tiba di gerbang.', pencatat: 'Rina Wulandari, S.Pd.' }
      ])
    };

    return {
      students: students,
      users: users,
      jadwal: jadwal,
      info: info,
      izin: izin,
      laporan: laporan,
      agenda: agenda,
      surat_agenda: surat_agenda,
      surat_permohonan: surat_permohonan,
      notifikasi: notifikasi,
      presensi: presensi,
      berita: berita,
      galeri: galeri,
      karya: karya,
      dokumen: dokumen,
      koreksi: koreksi,
      kebiasaan: kebiasaan,
      gembira: gembira,
      pengaturan_sekolah: {
        nama_sekolah: 'SD NEGERI 1 GODEGAN (DEMO)',
        nama_ks: 'Kepala Sekolah (Demo)',
        nip_ks: '19700101 199503 1 001',
        alamat: 'Godegan, Trimurti, Srandakan, Bantul',
        kode_surat: 'SRA.D.01'
      }
    };
  }

  function loadDb() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    var fresh = makeSeedDb();
    saveDb(fresh);
    return fresh;
  }

  function saveDb(db) {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (_) {}
  }

  function getActiveRole() {
    try {
      var rawS = localStorage.getItem('sis_demo_v1_session');
      if (rawS) {
        var ps = JSON.parse(rawS);
        if (ps && ps.user && ps.user.peran) return String(ps.user.peran).toLowerCase();
      }
      var saved = localStorage.getItem(ROLE_KEY);
      if (saved && ['admin', 'guru', 'ortu', 'siswa'].indexOf(saved) !== -1) return saved;
    } catch (_) {}
    return 'admin';
  }

  function userForRole(role, db) {
    if (role === 'admin') return db.users[0];
    if (role === 'guru') return db.users[1];
    if (role === 'ortu') return db.users[7];
    if (role === 'siswa') return db.users[9];
    return db.users[0];
  }

  function buildBeranda(u, db) {
    var isStaff = u.peran === 'admin' || u.peran === 'guru';
    var anakIds = u.relasi_id_siswa ? String(u.relasi_id_siswa).split(',').filter(Boolean) : [];
    var daftarAnak = anakIds.map(function (sid) {
      var s = db.students.find(function (x) { return x.id_siswa === sid; });
      return s ? { id_siswa: s.id_siswa, nama_siswa: s.nama_siswa, kelas: s.kelas, no_absen: s.no_absen, nama_ortu: s.nama_ortu } : null;
    }).filter(Boolean);
    var notifs = db.notifikasi.filter(function (n) {
      if (isStaff) return true;
      return !n.id_siswa || anakIds.indexOf(n.id_siswa) !== -1 || n.target_role === u.peran || n.target_role === 'ALL';
    });
    var izinList = isStaff ? db.izin : db.izin.filter(function (i) { return anakIds.indexOf(i.id_siswa) !== -1 || i.id_pengirim === u.id_user; });
    return {
      ok: true,
      v: 'demo-' + Date.now(),
      hari_ini: TODAY,
      lima_hari_sekolah: true,
      user: u,
      kelas_tersedia: ['1', '2', '3', '4', '5', '6'],
      daftar_anak: daftarAnak,
      info: db.info,
      jadwal: db.jadwal,
      izin: izinList,
      notifikasi: notifs,
      agenda: db.agenda,
      berita_terbaru: (db.berita || []).slice(0, 3),
      galeri_slider: (db.galeri || []).slice(0, 4),
      karya_pilihan: (db.karya || []).slice(0, 3),
      unread_info: db.info.filter(function (x) { return !x.dibaca; }).length,
      unread_notif: notifs.filter(function (x) { return !x.dibaca; }).length,
      demo: true
    };
  }

  function handleAction(action, body) {
    body = body || {};
    var db = loadDb();
    var role = getActiveRole();
    var u = userForRole(role, db);

    if (action === 'multi' && (Array.isArray(body.items) || Array.isArray(body.calls))) {
      var arrM = Array.isArray(body.items) ? body.items : body.calls;
      var results = arrM.map(function (c) {
        var subBody = c.payload ? c.payload : c;
        return handleAction(c.action, subBody || {});
      });
      return { ok: true, results: results };
    }

    switch (action) {
      case 'ping':
        return { ok: true, demo: true, versi: '8.55-demo' };

      case 'login': {
        var r = String(body.username || '').trim().toLowerCase();
        var picked = '';
        if (r === 'admin') picked = 'admin';
        else if (r === 'guru' || r.indexOf('g00') === 0) picked = 'guru';
        else if (r === 'ortu' || r.indexOf('ot') === 0) picked = 'ortu';
        else if (r === 'siswa' || r.indexOf('sw') === 0) picked = 'siswa';
        if (!picked) {
          return { ok: false, message: 'Akun demo tidak dikenal. Gunakan username ADMIN, GURU, ORTU, atau SISWA (PIN awal: 123456).' };
        }
        if (!db.pins) db.pins = { admin: '123456', guru: '123456', ortu: '123456', siswa: '123456' };
        if (!db.forcePin) db.forcePin = {};
        var enteredPin = String(body.pin || body.password || '').trim();
        var expectedPin = String(db.pins[picked] || '123456');
        if (enteredPin && enteredPin !== expectedPin) {
          return { ok: false, message: 'PIN salah untuk akun ' + picked.toUpperCase() + '. (PIN demo saat ini: ' + (expectedPin === '123456' ? '123456' : 'sudah diganti') + ' — klik Reset Demo untuk kembali ke 123456.)' };
        }
        var uu = userForRole(picked, db);
        var needPinChange = !!db.forcePin[picked] || !!window.__SIS_DEMO_FORCE_PIN__;
        try {
          if (window.location.search.indexOf('force_pin=1') >= 0) needPinChange = true;
        } catch (_) {}
        try {
          localStorage.setItem(ROLE_KEY, picked);
          localStorage.setItem('sis_demo_v1_session', JSON.stringify({ token: 'DEMO_TOKEN_' + picked.toUpperCase(), user: uu }));
        } catch (_) {}
        return { ok: true, token: 'DEMO_TOKEN_' + picked.toUpperCase(), user: uu, wajib_ganti_pin: needPinChange };
      }

      case 'logout':
        try {
          localStorage.removeItem('sis_demo_v1_session');
          localStorage.removeItem(ROLE_KEY);
        } catch (_) {}
        return { ok: true };

      case 'get_beranda':
        return buildBeranda(u, db);

      case 'detail_anak':
      case 'get_detail_anak': {
        var buildAnakDetail = function (stObj) {
          var cnt = { H: 0, S: 0, I: 0, A: 0 };
          Object.keys(db.presensi || {}).forEach(function (pk) {
            var v = db.presensi[pk][stObj.id_siswa];
            var st = typeof v === 'string' ? v : (v ? v.status : '');
            if (st && Object.prototype.hasOwnProperty.call(cnt, st)) cnt[st]++;
          });
          var kb = (db.kebiasaan && db.kebiasaan[stObj.id_siswa]) || { tersedia: true, skala: { salat_per_waktu: 7, lain_per_kebiasaan: 4, ambang: [85, 70, 50] }, logs: [] };
          var gm = (db.gembira && db.gembira[stObj.id_siswa]) || { tersedia: true, ringkasan: { positif: 0, negatif: 0, poin: 0 }, catatan: [] };
          return {
            siswa: stObj,
            presensi_bulan: cnt,
            izin: db.izin.filter(function (i) { return i.id_siswa === stObj.id_siswa; }),
            kebiasaan: kb,
            gembira: gm
          };
        };
        var sid = body.id_siswa || (u.relasi_id_siswa || 'SW001');
        var sw = db.students.find(function (x) { return x.id_siswa === sid; }) || db.students[0];
        var primary = buildAnakDetail(sw);
        var semuaAnak = {};
        if (u.peran === 'ortu' || u.peran === 'siswa') {
          var targetIds = [u.relasi_id_siswa || 'SW001'];
          targetIds.forEach(function (tid) {
            var found = db.students.find(function (x) { return x.id_siswa === tid; }) || sw;
            semuaAnak[found.id_siswa] = buildAnakDetail(found);
          });
        } else {
          semuaAnak[sw.id_siswa] = primary;
        }
        return {
          ok: true,
          v: 'demo-v5',
          siswa: primary.siswa,
          presensi_bulan: primary.presensi_bulan,
          izin: primary.izin,
          kebiasaan: primary.kebiasaan,
          gembira: primary.gembira,
          semua_anak: semuaAnak
        };
      }

      case 'daftar_siswa': {
        var k = String(body.kelas || '1');
        var list = db.students.filter(function (x) { return String(x.kelas) === k; });
        return { ok: true, kelas: k, siswa: list };
      }

      case 'get_presensi': {
        var kp = String(body.kelas || '1');
        var tgl = body.tanggal || TODAY;
        var rec = db.presensi[tgl + '_' + kp] || null;
        var pencatat = '';
        var stus = db.students.filter(function (x) { return String(x.kelas) === kp; }).map(function (x) {
          var v = rec && rec[x.id_siswa];
          var st = typeof v === 'string' ? v : (v ? (v.status || '') : '');
          var ket = (v && typeof v === 'object') ? (v.keterangan || '') : '';
          var wkt = (v && typeof v === 'object') ? (v.waktu || '') : '';
          if (v && typeof v === 'object' && v.pencatat) pencatat = v.pencatat;
          return Object.assign({}, x, { status: st, keterangan: ket, waktu: wkt });
        });
        return {
          ok: true,
          v: 'p-' + tgl + '-' + kp + '-' + (rec ? JSON.stringify(rec).length : 0),
          kelas: kp,
          tanggal: tgl,
          boleh_simpan: (u.peran === 'admin' || u.peran === 'guru'),
          pencatat_terakhir: pencatat,
          siswa: stus,
          sudah_diisi: !!rec
        };
      }

      case 'simpan_presensi': {
        var ksp = String(body.kelas || '1');
        var tsp = body.tanggal || TODAY;
        var prev = db.presensi[tsp + '_' + ksp] || {};
        var savedMap = {};
        var ditambah = 0, diubah = 0;
        (body.items || body.data || []).forEach(function (it) {
          var existed = Object.prototype.hasOwnProperty.call(prev, it.id_siswa);
          if (existed) diubah++; else ditambah++;
          savedMap[it.id_siswa] = { status: it.status || 'H', keterangan: it.keterangan || '', waktu: nowStr().slice(11), pencatat: u.nama_tampilan };
        });
        db.presensi[tsp + '_' + ksp] = savedMap;
        saveDb(db);
        return { ok: true, ditambah: ditambah, diubah: diubah, message: 'Presensi demo tersimpan di localStorage.' };
      }

      case 'rekap_presensi': {
        var kr = String(body.kelas || '1');
        var bln = body.bulan || THIS_MONTH;
        var rList = db.students.filter(function (x) { return String(x.kelas) === kr; }).map(function (x) {
          var cnt = { H: 0, S: 0, I: 0, A: 0 };
          Object.keys(db.presensi || {}).forEach(function (key) {
            if (key.indexOf(bln) === 0 && key.slice(-('_' + kr).length) === '_' + kr) {
              var v = db.presensi[key][x.id_siswa];
              var st = typeof v === 'string' ? v : (v ? v.status : '');
              if (st && Object.prototype.hasOwnProperty.call(cnt, st)) cnt[st]++;
            }
          });
          return { id_siswa: x.id_siswa, no_absen: x.no_absen, nama_siswa: x.nama_siswa, H: cnt.H, S: cnt.S, I: cnt.I, A: cnt.A };
        });
        var hariSet = {};
        Object.keys(db.presensi || {}).forEach(function (key) {
          if (key.indexOf(bln) === 0 && key.slice(-('_' + kr).length) === '_' + kr) hariSet[key.split('_')[0]] = true;
        });
        var waliObj = db.users.find(function (x) { return x.peran === 'guru' && String(x.kelas) === kr; });
        return {
          ok: true,
          kelas: kr,
          bulan: bln,
          sekolah: (db.pengaturan_sekolah && db.pengaturan_sekolah.nama_sekolah) || 'SD NEGERI 1 GODEGAN (DEMO)',
          wali_kelas: waliObj ? waliObj.nama_tampilan : 'Wali Kelas',
          hari_tercatat: Object.keys(hariSet).length,
          siswa: rList
        };
      }

      case 'kirim_izin': {
        var idIz = 'IZ' + Date.now();
        var sIz = db.students.find(function (x) { return x.id_siswa === (body.id_siswa || u.relasi_id_siswa); }) || db.students[0];
        db.izin.unshift({
          id_izin: idIz,
          id_siswa: sIz.id_siswa,
          nama_siswa: sIz.nama_siswa,
          kelas: sIz.kelas,
          tanggal_izin: body.tanggal_izin || TODAY,
          jenis_izin: body.jenis_izin || 'IZIN',
          keterangan: body.keterangan || '-',
          bukti_url: body.bukti_url || '',
          status_verifikasi: 'MENUNGGU',
          catatan_guru: '',
          waktu_kirim: nowStr(),
          id_pengirim: u.id_user
        });
        db.notifikasi.unshift({ id_notif: 'N' + Date.now(), target_role: 'guru', id_siswa: sIz.id_siswa, judul: 'Pengajuan Izin Baru', pesan: sIz.nama_siswa + ' mengajukan ' + (body.jenis_izin || 'IZIN') + '.', waktu: nowStr(), pengirim: u.nama_tampilan, dibaca: false });
        saveDb(db);
        return { ok: true, id_izin: idIz };
      }

      case 'verifikasi_izin': {
        var fi = db.izin.find(function (x) { return x.id_izin === body.id_izin; });
        if (fi) {
          fi.status_verifikasi = body.status || 'DITERIMA';
          fi.catatan_guru = body.catatan_guru || 'Diverifikasi oleh ' + u.nama_tampilan;
          db.notifikasi.unshift({ id_notif: 'N' + Date.now(), target_role: 'ortu', id_siswa: fi.id_siswa, judul: 'Status Izin: ' + fi.status_verifikasi, pesan: 'Pengajuan izin ' + fi.nama_siswa + ' telah ' + fi.status_verifikasi.toLowerCase() + '.', waktu: nowStr(), pengirim: u.nama_tampilan, dibaca: false });
          saveDb(db);
        }
        return { ok: true };
      }

      case 'kirim_pesan_siswa':
      case 'kirim_kabar_pulang': {
        db.notifikasi.unshift({
          id_notif: 'N' + Date.now(),
          target_role: 'ortu',
          id_siswa: body.id_siswa || '',
          judul: body.judul || 'Pemberitahuan Sekolah',
          pesan: body.pesan || '',
          waktu: nowStr(),
          pengirim: u.nama_tampilan,
          dibaca: false
        });
        saveDb(db);
        return { ok: true, terkirim: 1 };
      }

      case 'get_laporan': {
        var stF = String(body.status || '').toUpperCase();
        var itemsL = db.laporan.filter(function (l) { return !stF || l.status_laporan === stF; }).map(function (l) {
          return Object.assign({}, l, {
            milik_saya: l.id_pelapor === u.id_user,
            bisa_tindak_lanjut: u.peran === 'admin' || u.peran === 'guru'
          });
        });
        return {
          ok: true,
          items: itemsL,
          ringkasan: {
            total: db.laporan.length,
            baru: db.laporan.filter(function (x) { return x.status_laporan === 'BARU'; }).length,
            diproses: db.laporan.filter(function (x) { return x.status_laporan === 'DIPROSES'; }).length,
            selesai: db.laporan.filter(function (x) { return x.status_laporan === 'SELESAI'; }).length
          }
        };
      }

      case 'kirim_laporan': {
        var idL = 'LAP' + Date.now();
        db.laporan.unshift({
          id_laporan: idL,
          kategori_bsan: body.kategori_bsan || 'Saran & Apresiasi',
          judul: body.judul || '',
          uraian: body.uraian || '',
          lokasi_kejadian: body.lokasi_kejadian || '',
          nama_siswa_terkait: body.nama_siswa_terkait || '',
          nama_pelapor: body.anonim ? 'Pelapor Anonim' : u.nama_tampilan,
          anonim: !!body.anonim,
          status_laporan: 'BARU',
          tanggapan_sekolah: '',
          ditangani_oleh: '',
          bukti_url: body.bukti_url || '',
          bukti_tindak_lanjut: '',
          waktu_kirim: nowStr(),
          id_pelapor: u.id_user
        });
        saveDb(db);
        return { ok: true, id_laporan: idL };
      }

      case 'tindak_lanjut_laporan': {
        var fl = db.laporan.find(function (x) { return x.id_laporan === body.id_laporan; });
        if (fl) {
          fl.status_laporan = body.status_laporan || 'DIPROSES';
          fl.tanggapan_sekolah = body.tanggapan_sekolah || '';
          fl.ditangani_oleh = u.nama_tampilan;
          saveDb(db);
        }
        return { ok: true };
      }

      case 'daftar_users':
        return { ok: true, users: db.users };

      case 'simpan_user': {
        if (body.id_user) {
          var fu = db.users.find(function (x) { return x.id_user === body.id_user; });
          if (fu) Object.assign(fu, { nama_tampilan: body.nama_tampilan || fu.nama_tampilan, peran: body.peran || fu.peran, kelas: body.kelas || fu.kelas });
        } else {
          db.users.push({
            id_user: 'U' + Date.now(),
            username: body.username || ('USR' + (db.users.length + 1)),
            nama_tampilan: body.nama_tampilan || 'Pengguna Demo',
            peran: body.peran || 'ortu',
            kelas: body.kelas || '1',
            relasi_id_siswa: '',
            no_hp: body.no_hp || '',
            foto_url: '',
            aktif: true
          });
        }
        saveDb(db);
        return { ok: true };
      }

      case 'reset_pin_user': {
        if (!db.pins) db.pins = { admin: '123456', guru: '123456', ortu: '123456', siswa: '123456' };
        if (!db.forcePin) db.forcePin = {};
        var targetRole = String(body.peran || body.role || '').toLowerCase();
        if (['admin', 'guru', 'ortu', 'siswa'].indexOf(targetRole) >= 0) {
          db.pins[targetRole] = '123456';
          db.forcePin[targetRole] = true;
        } else {
          db.pins = { admin: '123456', guru: '123456', ortu: '123456', siswa: '123456' };
          db.forcePin = { admin: false, guru: false, ortu: false, siswa: false };
        }
        saveDb(db);
        return { ok: true, message: 'PIN akun demo direset ke 123456 (simulasi lokal).' };
      }

      case 'get_surat_agenda': {
        var nK = String(db.surat_agenda.filter(function (x) { return x.arah === 'KELUAR'; }).length + 1).padStart(3, '0');
        var nU = String(db.surat_agenda.filter(function (x) { return x.arah === 'UNDANGAN'; }).length + 1).padStart(3, '0');
        return {
          ok: true,
          items: db.surat_agenda,
          saran: {
            keluar_nomor: '422/' + nK + '/SRA.D.01/XII/' + THIS_YEAR,
            undangan_nomor: '005/' + nU + '/SRA.D.01/I/' + THIS_YEAR,
      sk_nomor: nU + '/KPTS/SRA.D.01/I/' + THIS_YEAR
          }
        };
      }

      case 'simpan_surat_agenda': {
        if (body.id_agenda) {
          var fa = db.surat_agenda.find(function (x) { return x.id_agenda === body.id_agenda; });
          if (fa) Object.assign(fa, body);
        } else {
          db.surat_agenda.unshift({
            id_agenda: 'SA' + Date.now(),
            arah: body.arah || 'KELUAR',
            nomor_surat: body.nomor_surat || ('422/00' + (db.surat_agenda.length + 1) + '/SRA.D.01/XII/' + THIS_YEAR),
            tanggal_surat: body.tanggal_surat || TODAY,
            pihak: body.pihak || '',
            perihal: body.perihal || '',
            keterangan: body.keterangan || '',
            arsip_url: body.arsip_url || ''
          });
        }
        saveDb(db);
        return { ok: true };
      }

      case 'hapus_surat_agenda':
        db.surat_agenda = db.surat_agenda.filter(function (x) { return x.id_agenda !== body.id_agenda; });
        saveDb(db);
        return { ok: true };

      case 'get_surat_permohonan':
        return { ok: true, items: u.peran === 'admin' || u.peran === 'guru' ? db.surat_permohonan : db.surat_permohonan.filter(function (x) { return x.id_pemohon === u.id_user; }) };

      case 'ajukan_surat_permohonan': {
        var sp = {
          id_surat: 'SP' + Date.now(),
          jenis_surat: body.jenis_surat || 'Keterangan Siswa Aktif',
          id_siswa: body.id_siswa || u.relasi_id_siswa || 'SW001',
          nama_siswa: body.nama_siswa || 'Bima Pratama',
          kelas: body.kelas || '1',
          nama_ortu: u.nama_tampilan,
          keperluan: body.keperluan || '',
          status: 'MENUNGGU',
          nomor_surat: '',
          catatan_admin: '',
          tanggal_aju: TODAY,
          id_pemohon: u.id_user
        };
        db.surat_permohonan.unshift(sp);
        saveDb(db);
        return { ok: true, item: sp };
      }

      case 'proses_surat_permohonan': {
        var fsp = db.surat_permohonan.find(function (x) { return x.id_surat === body.id_surat; });
        if (fsp) {
          fsp.status = body.status || 'SIAP';
          fsp.catatan_admin = body.catatan_admin || '';
          if (body.nomor_surat) fsp.nomor_surat = body.nomor_surat;
          saveDb(db);
        }
        return { ok: true };
      }

      case 'get_pengaturan_sekolah':
        return { ok: true, config: db.pengaturan_sekolah };

      case 'simpan_pengaturan_sekolah':
        db.pengaturan_sekolah = Object.assign({}, db.pengaturan_sekolah, body);
        saveDb(db);
        return { ok: true };

      case 'get_agenda':
        return { ok: true, items: db.agenda };

      case 'upload_gambar':
      case 'upload_dokumen':
        return {
          ok: true,
          file_id: 'demo_' + Date.now(),
          url: 'https://demo.local/' + encodeURIComponent(body.nama_file || 'arsip-demo.pdf'),
          view_url: 'https://demo.local/' + encodeURIComponent(body.nama_file || 'arsip-demo.pdf'),
          demo: true
        };

      case 'get_galeri':
        return { ok: true, items: db.galeri || [], total: (db.galeri || []).length };

      case 'get_karya':
        return { ok: true, items: db.karya || [], total: (db.karya || []).length };

      case 'get_berita':
        return { ok: true, items: db.berita || [], total: (db.berita || []).length };

      case 'detail_berita': {
        var br = (db.berita || []).find(function (x) { return x.id_berita === body.id_berita; }) || (db.berita || [])[0];
        return { ok: !!br, item: br };
      }

      case 'get_dokumen':
        return { ok: true, items: db.dokumen || [], total: (db.dokumen || []).length, kategori: ['Akademik', 'Kesiswaan', 'Umum'], kategori_daftar: ['Akademik', 'Kesiswaan', 'Umum'] };

      case 'get_koreksi':
        return { ok: true, items: db.koreksi || [], menunggu: (db.koreksi || []).filter(function (x) { return x.status === 'MENUNGGU'; }).length };

      case 'proses_koreksi': {
        var fk = (db.koreksi || []).find(function (x) { return x.id_koreksi === body.id_koreksi; });
        if (fk) { fk.status = body.status || 'DISETUJUI'; saveDb(db); }
        return { ok: true };
      }

      case 'edit_izin': {
        var eiz = db.izin.find(function (x) { return x.id_izin === body.id_izin; });
        if (eiz) {
          if (body.tanggal_izin) eiz.tanggal_izin = body.tanggal_izin;
          if (body.jenis_izin) eiz.jenis_izin = body.jenis_izin;
          if (body.keterangan != null) eiz.keterangan = body.keterangan;
          if (body.bukti_url != null) eiz.bukti_url = body.bukti_url;
          saveDb(db);
        }
        return { ok: true };
      }

      case 'batal_izin':
        db.izin = db.izin.filter(function (x) { return x.id_izin !== body.id_izin; });
        saveDb(db);
        return { ok: true };

      case 'edit_laporan': {
        var elp = db.laporan.find(function (x) { return x.id_laporan === body.id_laporan; });
        if (elp) {
          ['kategori_bsan', 'judul', 'uraian', 'lokasi_kejadian', 'bukti_url'].forEach(function (k) {
            if (body[k] != null) elp[k] = body[k];
          });
          if (body.anonim != null) { elp.anonim = !!body.anonim; elp.nama_pelapor = body.anonim ? 'Pelapor Anonim' : u.nama_tampilan; }
          saveDb(db);
        }
        return { ok: true };
      }

      case 'batal_laporan':
        db.laporan = db.laporan.filter(function (x) { return x.id_laporan !== body.id_laporan; });
        saveDb(db);
        return { ok: true };

      case 'tandai_baca':
        if (body.id_info) {
          var bi = db.info.find(function (x) { return x.id_info === body.id_info; });
          if (bi) bi.dibaca = true;
        }
        if (body.id_notif) {
          var bn = db.notifikasi.find(function (x) { return x.id_notif === body.id_notif; });
          if (bn) bn.dibaca = true;
        }
        saveDb(db);
        return { ok: true };

      case 'tambah_info':
        db.info.unshift({ id_info: 'INF' + Date.now(), judul: body.judul || '', isi: body.isi || '', target_kelas: body.target_kelas || 'ALL', kategori: body.kategori || 'Pengumuman', tanggal: TODAY, penulis: u.nama_tampilan, dibaca: false });
        saveDb(db);
        return { ok: true };

      case 'edit_info': {
        var ein = db.info.find(function (x) { return x.id_info === body.id_info; });
        if (ein) { Object.assign(ein, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_info':
        db.info = db.info.filter(function (x) { return x.id_info !== body.id_info; });
        saveDb(db);
        return { ok: true };

      case 'tambah_jadwal':
        db.jadwal.push(Object.assign({ id_jadwal: 'J' + Date.now(), kelas: '1', hari: 'Senin', jam_mulai: '07.15', jam_selesai: '08.55', mapel: '', guru: u.nama_tampilan, seragam: '' }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_jadwal': {
        var ej = db.jadwal.find(function (x) { return x.id_jadwal === body.id_jadwal; });
        if (ej) { Object.assign(ej, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_jadwal':
        db.jadwal = db.jadwal.filter(function (x) { return x.id_jadwal !== body.id_jadwal; });
        saveDb(db);
        return { ok: true };

      case 'tambah_agenda':
        db.agenda.unshift(Object.assign({ id_agenda: 'AG' + Date.now(), tanggal_mulai: TODAY, tanggal_selesai: TODAY, waktu: '08.00 WIB', lokasi: 'Sekolah', kategori: 'Kegiatan', libur: false, deskripsi: '' }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_agenda': {
        var eag = db.agenda.find(function (x) { return x.id_agenda === body.id_agenda; });
        if (eag) { Object.assign(eag, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_agenda':
        db.agenda = db.agenda.filter(function (x) { return x.id_agenda !== body.id_agenda; });
        saveDb(db);
        return { ok: true };

      case 'tambah_galeri':
        db.galeri.unshift(Object.assign({ id_galeri: 'GL' + Date.now(), judul: '', album: 'Kegiatan Sekolah', keterangan: '', tanggal: TODAY, foto_url: body.foto_url || (db.galeri[0] && db.galeri[0].foto_url) || '', foto_kecil: body.foto_url || (db.galeri[0] && db.galeri[0].foto_kecil) || '', foto_besar: body.foto_url || (db.galeri[0] && db.galeri[0].foto_besar) || '' }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_galeri': {
        var egl = db.galeri.find(function (x) { return x.id_galeri === body.id_galeri; });
        if (egl) { Object.assign(egl, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_galeri':
        db.galeri = db.galeri.filter(function (x) { return x.id_galeri !== body.id_galeri; });
        saveDb(db);
        return { ok: true };

      case 'tambah_karya':
        db.karya.unshift(Object.assign({ id_karya: 'KR' + Date.now(), judul: '', jenis: 'GAMBAR', nama_siswa: u.nama_tampilan, kelas: u.kelas || '1', deskripsi: '', tanggal: TODAY, foto_url: body.foto_url || (db.karya[0] && db.karya[0].foto_url) || '', foto_kecil: body.foto_url || (db.karya[0] && db.karya[0].foto_kecil) || '', foto_besar: body.foto_url || (db.karya[0] && db.karya[0].foto_besar) || '' }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_karya': {
        var ekr = db.karya.find(function (x) { return x.id_karya === body.id_karya; });
        if (ekr) { Object.assign(ekr, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_karya':
        db.karya = db.karya.filter(function (x) { return x.id_karya !== body.id_karya; });
        saveDb(db);
        return { ok: true };

      case 'tambah_berita':
        db.berita.unshift(Object.assign({ id_berita: 'BR' + Date.now(), judul: '', ringkasan: '', isi: '', kategori: 'Kegiatan', tanggal: TODAY, penulis: u.nama_tampilan, foto_url: body.foto_url || (db.berita[0] && db.berita[0].foto_url) || '', foto_kecil: body.foto_url || (db.berita[0] && db.berita[0].foto_kecil) || '', foto_besar: body.foto_url || (db.berita[0] && db.berita[0].foto_besar) || '' }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_berita': {
        var ebr = db.berita.find(function (x) { return x.id_berita === body.id_berita; });
        if (ebr) { Object.assign(ebr, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_berita':
        db.berita = db.berita.filter(function (x) { return x.id_berita !== body.id_berita; });
        saveDb(db);
        return { ok: true };

      case 'tambah_dokumen':
        db.dokumen.unshift(Object.assign({ id_dokumen: 'DK' + Date.now(), judul: '', kategori: 'Umum', deskripsi: '', tipe: 'pdf', ukuran_kb: 250, url: body.url || 'https://demo.local/dokumen-demo.pdf', unduh_url: body.url || 'https://demo.local/dokumen-demo.pdf', tanggal: TODAY }, body));
        saveDb(db);
        return { ok: true };

      case 'edit_dokumen': {
        var edk = db.dokumen.find(function (x) { return x.id_dokumen === body.id_dokumen; });
        if (edk) { Object.assign(edk, body); saveDb(db); }
        return { ok: true };
      }

      case 'hapus_dokumen':
        db.dokumen = db.dokumen.filter(function (x) { return x.id_dokumen !== body.id_dokumen; });
        saveDb(db);
        return { ok: true };

      case 'simpan_kontak':
      case 'simpan_biodata_anak': {
        var sbio = db.students.find(function (x) { return x.id_siswa === (body.id_siswa || u.relasi_id_siswa); });
        if (sbio) {
          ['no_hp', 'nama_ortu', 'alamat', 'tanggal_lahir', 'nisn'].forEach(function (k) {
            if (body[k] != null) sbio[k] = body[k];
          });
          saveDb(db);
        }
        return { ok: true, siswa: sbio };
      }

      case 'get_biodata_anak': {
        var gb = db.students.find(function (x) { return x.id_siswa === (body.id_siswa || u.relasi_id_siswa || 'SW001'); }) || db.students[0];
        return { ok: true, biodata: gb, siswa: gb };
      }

      case 'ajukan_koreksi': {
        var sKor = db.students.find(function (x) { return x.id_siswa === (body.id_siswa || u.relasi_id_siswa); }) || db.students[0];
        db.koreksi.unshift({
          id_koreksi: 'KOR' + Date.now(),
          id_siswa: sKor.id_siswa,
          nama_siswa: sKor.nama_siswa,
          kelas: sKor.kelas,
          field: body.field || 'no_hp',
          nilai_lama: body.nilai_lama || sKor[body.field || 'no_hp'] || '',
          nilai_baru: body.nilai_baru || '',
          alasan: body.alasan || '',
          status: 'MENUNGGU',
          waktu: nowStr(),
          id_pengirim: u.id_user
        });
        saveDb(db);
        return { ok: true };
      }

      case 'tambah_siswa_baru': {
        var kNew = String(body.kelas || '1');
        var noNew = db.students.filter(function (x) { return String(x.kelas) === kNew; }).length + 1;
        var ns = Object.assign({ id_siswa: 'SW' + Date.now(), nisn: '', no_absen: noNew, nama_siswa: 'Siswa Baru', kelas: kNew, jenis_kelamin: 'L', nama_ortu: '', no_hp: '', alamat: '', tanggal_lahir: '' }, body);
        db.students.push(ns);
        saveDb(db);
        return { ok: true, siswa: ns };
      }

      case 'get_skm':
        return { ok: true, aktif: true, sudah_isi: false, periode: THIS_YEAR + '-S1', pertanyaan: [] };

      case 'kirim_skm':
        return { ok: true, message: 'Terima kasih, jawaban SKM demo tersimpan.' };

      case 'hasil_skm':
        return { ok: true, periode: THIS_YEAR + '-S1', total_responden: 28, ikm: 91.5, mutu: 'A (Sangat Baik)', unsur: [] };

      case 'dasbor_kelas': {
        var dk = String(body.kelas || (u.kelas && u.kelas !== 'ALL' ? u.kelas : '1'));
        var stuList = db.students.filter(function (x) { return String(x.kelas) === dk; });
        var recDk = db.presensi[TODAY + '_' + dk] || null;
        var hCnt = 0, sCnt = 0, iCnt = 0, aCnt = 0;
        if (recDk) {
          stuList.forEach(function (sw2) {
            var v = recDk[sw2.id_siswa];
            var st = typeof v === 'string' ? v : (v ? v.status : '');
            if (st === 'H') hCnt++; else if (st === 'S') sCnt++; else if (st === 'I') iCnt++; else if (st === 'A') aCnt++;
          });
        }
        return {
          ok: true, kelas: dk, tanggal: TODAY,
          total_siswa: stuList.length,
          presensi_sudah_diisi: !!recDk,
          presensi: { H: hCnt, S: sCnt, I: iCnt, A: aCnt },
          izin_menunggu: db.izin.filter(function (x) { return x.status_verifikasi === 'MENUNGGU'; }).length,
          koreksi_menunggu: (db.koreksi || []).filter(function (x) { return x.status === 'MENUNGGU'; }).length,
          laporan_baru: db.laporan.filter(function (x) { return x.status_laporan === 'BARU'; }).length
        };
      }

      case 'get_riwayat_presensi_anak': {
        var rSid = body.id_siswa || u.relasi_id_siswa || 'SW001';
        var rItems = [];
        var rCnt = { H: 0, S: 0, I: 0, A: 0 };
        Object.keys(db.presensi || {}).sort().reverse().forEach(function (pk) {
          var v = db.presensi[pk][rSid];
          if (!v) return;
          var st = typeof v === 'string' ? v : (v.status || '');
          var ket = (v && typeof v === 'object') ? (v.keterangan || '') : '';
          var tglR = pk.split('_')[0];
          if (st && Object.prototype.hasOwnProperty.call(rCnt, st)) rCnt[st]++;
          rItems.push({ tanggal: tglR, status: st, keterangan: ket });
        });
        return { ok: true, id_siswa: rSid, ringkasan: rCnt, items: rItems };
      }

      case 'ubah_profil': {
        var uProf = db.users.find(function (x) { return x.id_user === u.id_user; });
        if (uProf) {
          if (body.nama_tampilan != null) uProf.nama_tampilan = body.nama_tampilan;
          if (body.no_hp != null) uProf.no_hp = body.no_hp;
          if (body.foto_url != null) uProf.foto_url = body.foto_url;
          saveDb(db);
          try {
            localStorage.setItem('sis_demo_v1_session', JSON.stringify({ token: 'DEMO_TOKEN_' + role.toUpperCase(), user: uProf }));
          } catch (_) {}
          return { ok: true, user: uProf, message: 'Profil demo berhasil diperbarui.' };
        }
        return { ok: true };
      }

      case 'ganti_pin': {
        if (!db.pins) db.pins = { admin: '123456', guru: '123456', ortu: '123456', siswa: '123456' };
        if (!db.forcePin) db.forcePin = {};
        var gpRole = getActiveRole() || 'guru';
        var oldP = String(body.pin_lama || body.old_pin || '').trim();
        var newP = String(body.pin_baru || body.new_pin || '').trim();
        var curP = String(db.pins[gpRole] || '123456');
        if (oldP && oldP !== curP) {
          return { ok: false, message: 'PIN lama tidak sesuai (simulasi lokal).' };
        }
        if (newP.length < 4) {
          return { ok: false, message: 'PIN baru minimal 4 karakter.' };
        }
        db.pins[gpRole] = newP;
        db.forcePin[gpRole] = false;
        window.__SIS_DEMO_FORCE_PIN__ = false;
        saveDb(db);
        return { ok: true, message: 'PIN demo berhasil diperbarui! Saat login ulang, gunakan PIN baru Anda (simulasi lokal).' };
      }

      case 'statistik_baca':
        return {
          ok: true,
          id_info: body.id_info || '',
          total_target: db.students.length,
          sudah_baca: Math.max(1, Math.floor(db.students.length * 0.7)),
          belum_baca: Math.max(0, db.students.length - Math.max(1, Math.floor(db.students.length * 0.7))),
          daftar: db.students.slice(0, 6).map(function (sw3, idx) {
            return { nama: sw3.nama_ortu || sw3.nama_siswa, kelas: sw3.kelas, sudah: idx < 4, waktu: idx < 4 ? nowStr() : '' };
          })
        };

      case 'get_aset_base64':
        return { ok: true, base64: '', demo: true };

      case 'get_token_ujian':
        return { ok: true, token: 'DEMO_UJIAN_TOKEN', demo: true };

      case 'simpan_token_push':
      case 'tes_push':
        return { ok: true, message: 'Notifikasi push disimulasikan (mode demo).', demo: true };

      case 'admin_backup':
        return { ok: true, message: 'Backup disimulasikan — data demo aman di localStorage.', demo: true };

      case 'admin_sync_data':
      case 'admin_sync_akun':
        return { ok: true, message: 'Sinkronisasi disimulasikan (mode demo tidak mengubah Google Sheets).', demo: true };

      case 'admin_nonaktifkan_lulus':
        return { ok: true, message: 'Aksi lulus dinonaktifkan di mode demo agar data contoh tetap utuh.', demo: true };

      default:
        return { ok: true, demo: true, items: [] };
    }
  }

  function applyRole(role, reload) {
    var db = loadDb();
    var u = userForRole(role, db);
    try {
      localStorage.setItem(ROLE_KEY, role);
      localStorage.setItem('sis_demo_v1_session', JSON.stringify({
        token: 'DEMO_TOKEN_' + role.toUpperCase(),
        user: u
      }));
    } catch (_) {}
    if (window.AppState) {
      AppState.token = 'DEMO_TOKEN_' + role.toUpperCase();
      AppState.user = u;
      AppState.beranda = null;
      AppState.activeTab = 'beranda';
      AppState.guruSubTab = 'menu';
    }
    if (reload) {
      window.location.reload();
    }
  }

  function stampDemoLabel() {
    var vEl = document.getElementById('app-version');
    if (vEl && vEl.textContent.indexOf('DEMO') === -1) {
      vEl.textContent = vEl.textContent.trim() + ' • DEMO';
    }
    // Tambahkan teks kecil di footer halaman login bila sedang di layar login
    var lgFoot = document.querySelector('.lg-foot, .login-foot, footer');
    if (lgFoot && !lgFoot.querySelector('.sis-demo-tag')) {
      var sp = document.createElement('span');
      sp.className = 'sis-demo-tag';
      sp.style.cssText = 'display:block;font-size:10px;opacity:.65;margin-top:4px;letter-spacing:.04em;';
      sp.textContent = 'Mode Demo • Data Simulasi Lokal';
      lgFoot.appendChild(sp);
    }
  }

  function initDemoObserver() {
    stampDemoLabel();
    try {
      var mo = new MutationObserver(function () { stampDemoLabel(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (_) {}
  }

  window.SisDemoApi = {
    handle: function (action, payload) {
      return Promise.resolve(handleAction(action, payload));
    },
    handleAkademik: function (action, extra) {
      var items = [
        { id: 'T3M', sumber: 'manual', paket: 'Try Out TKA 3', mapel: 'Matematika', judul: 'Try Out TKA 3 — Matematika', jenis: 'Try Out', nilai: 86, kkm: 75, tanggal: '2026-12-22', catatan: 'Peningkatan bagus di soal cerita pecahan.' },
        { id: 'T3B', sumber: 'manual', paket: 'Try Out TKA 3', mapel: 'Bahasa Indonesia', judul: 'Try Out TKA 3 — Bahasa Indonesia', jenis: 'Try Out', nilai: 90, kkm: 75, tanggal: '2026-12-22', catatan: '' },
        { id: 'T3I', sumber: 'manual', paket: 'Try Out TKA 3', mapel: 'IPA', judul: 'Try Out TKA 3 — IPA', jenis: 'Try Out', nilai: 84, kkm: 75, tanggal: '2026-12-22', catatan: '' },
        { id: 'T2M', sumber: 'manual', paket: 'Try Out TKA 2', mapel: 'Matematika', judul: 'Try Out TKA 2 — Matematika', jenis: 'Try Out', nilai: 78, kkm: 75, tanggal: '2026-12-12', catatan: '' },
        { id: 'T2B', sumber: 'manual', paket: 'Try Out TKA 2', mapel: 'Bahasa Indonesia', judul: 'Try Out TKA 2 — Bahasa Indonesia', jenis: 'Try Out', nilai: 86, kkm: 75, tanggal: '2026-12-12', catatan: '' },
        { id: 'T2I', sumber: 'manual', paket: 'Try Out TKA 2', mapel: 'IPA', judul: 'Try Out TKA 2 — IPA', jenis: 'Try Out', nilai: 76, kkm: 75, tanggal: '2026-12-12', catatan: '' },
        { id: 'T1M', sumber: 'manual', paket: 'Try Out TKA 1', mapel: 'Matematika', judul: 'Try Out TKA 1 — Matematika', jenis: 'Try Out', nilai: 72, kkm: 75, tanggal: '2026-12-01', catatan: 'Perlu latihan perkalian & pembagian.' },
        { id: 'T1B', sumber: 'manual', paket: 'Try Out TKA 1', mapel: 'Bahasa Indonesia', judul: 'Try Out TKA 1 — Bahasa Indonesia', jenis: 'Try Out', nilai: 82, kkm: 75, tanggal: '2026-12-01', catatan: '' },
        { id: 'T1I', sumber: 'manual', paket: 'Try Out TKA 1', mapel: 'IPA', judul: 'Try Out TKA 1 — IPA', jenis: 'Try Out', nilai: 74, kkm: 75, tanggal: '2026-12-01', catatan: '' },
        { id: 'S1', sumber: 'digital', paket: 'SAS Ganjil 2026/2027', mapel: 'Pendidikan Agama Islam dan Budi Pekerti', judul: 'SAS Ganjil PAI', jenis: 'Digital', nilai: 94, kkm: 75, tanggal: '2026-12-08', catatan: '' },
        { id: 'S2', sumber: 'digital', paket: 'SAS Ganjil 2026/2027', mapel: 'Matematika', judul: 'SAS Ganjil Matematika', jenis: 'Digital', nilai: 84, kkm: 75, tanggal: '2026-12-07', catatan: '' },
        { id: 'S3', sumber: 'manual', paket: 'SAS Ganjil 2026/2027', mapel: 'Bahasa Indonesia', judul: 'SAS Ganjil Bahasa Indonesia', jenis: 'PAS', nilai: 88, kkm: 75, tanggal: '2026-12-06', catatan: '' },
        { id: 'S4', sumber: 'manual', paket: 'SAS Ganjil 2026/2027', mapel: 'Pendidikan Pancasila', judul: 'SAS Ganjil PPKn', jenis: 'PAS', nilai: 90, kkm: 75, tanggal: '2026-12-05', catatan: '' },
        { id: 'U1', sumber: 'manual', paket: '', mapel: 'Pendidikan Agama Islam dan Budi Pekerti', judul: 'PH Bab 1', jenis: 'UH', nilai: 90, kkm: 75, tanggal: '2026-12-21', catatan: 'Sangat baik.' },
        { id: 'U2', sumber: 'digital', paket: '', mapel: 'Pendidikan Agama Islam dan Budi Pekerti', judul: 'Sumatif Harian Kelas 6', jenis: 'Digital', nilai: 76.7, kkm: 75, tanggal: '2026-12-19', catatan: '' },
        { id: 'U3', sumber: 'manual', paket: '', mapel: 'Matematika', judul: 'Latihan Pecahan Harian', jenis: 'Tugas', nilai: 68, kkm: 75, tanggal: '2026-12-15', catatan: 'Ulangi bagian menyamakan penyebut.' }
      ];
      return Promise.resolve({ ok: true, id_siswa: (extra && extra.id_siswa) || 'DEMO-01', item: items, items: items, demo: true });
    },
    getBelajar: function (kelas) {
      var k = String(kelas || '1');
      var items = [
        { id: 'MPI1', judul: 'Mengenal Bilangan 1–20', mapel: 'Matematika', kelas: k, guru: 'Rina Wulandari, S.Pd.', tipe: 'interaktif', deskripsi: 'Latihan interaktif berhitung (data demo).', url: '' },
        { id: 'MPI2', judul: 'Membaca Nyaring & Suku Kata', mapel: 'Bahasa Indonesia', kelas: k, guru: 'Rina Wulandari, S.Pd.', tipe: 'interaktif', deskripsi: 'Materi membaca seru untuk siswa (data demo).', url: '' },
        { id: 'MPI3', judul: 'Rukun Islam & Doa Harian', mapel: 'PAI & BP', kelas: k, guru: 'Ahmad Fauzi, S.Pd.', tipe: 'interaktif', deskripsi: 'Ringkasan materi & kuis singkat (data demo).', url: '' }
      ];
      return Promise.resolve({ ok: true, kelas: k, items: items, materi: items, version: 'demo-1', demo: true });
    },
    getUjian: function () {
      return Promise.resolve({ ok: true, items: [], ujian: [], demo: true });
    },
    switchRole: function (role) {
      applyRole(role, true);
    },
    resetDb: function () {
      localStorage.removeItem(DB_KEY);
      applyRole(getActiveRole(), true);
    }
  };


  /* v8.55: Jembatan ringan untuk coba.html (IFP / Presentasi) */
  (function initCobaBridge() {
    function goTab(tab) {
      if (!tab) return;
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        if (typeof window.switchTab === 'function' && document.querySelector('#app-main, main, .app-shell, #view-root, #content')) {
          try { window.switchTab(tab); } catch (_) {}
          clearInterval(t);
        } else if (tries > 25) {
          clearInterval(t);
        }
      }, 150);
    }
    try {
      var sp = new URLSearchParams(window.location.search);
      var qView = String(sp.get('view') || '').toLowerCase();
      var qRole = String(sp.get('role') || '').toLowerCase();
      var qTab = String(sp.get('tab') || '').toLowerCase();
      if (qView === 'login') {
        try {
          localStorage.removeItem('sis_demo_v1_session');
          localStorage.removeItem(ROLE_KEY);
        } catch (_) {}
        if (window.AppState) {
          AppState.token = null;
          AppState.user = null;
          AppState.beranda = null;
        }
      } else if (['admin', 'guru', 'ortu', 'siswa'].indexOf(qRole) >= 0) {
        if (getActiveRole() !== qRole) {
          applyRole(qRole, false);
        }
      }
      if (qTab) {
      
  /* v8.55: Blokir navigasi Kelola Web, Input GEMBIRA, & Input 7KAIH khusus di mode demo */
  (function initDemoBlockedMenus() {
    function showDemoUnavailable(label) {
      var msg = 'Fitur ' + label + ' tidak tersedia di mode demo (simulasi lokal).';
      if (typeof window.showToast === 'function') {
        try { window.showToast(msg, 'info'); return; } catch (_) {}
      }
      var old = document.getElementById('sisDemoUnavailModal');
      if (old) old.remove();
      var ov = document.createElement('div');
      ov.id = 'sisDemoUnavailModal';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#fff;border-radius:18px;max-width:320px;width:100%;padding:20px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.22);';
      var t = document.createElement('div');
      t.style.cssText = 'font-size:15px;font-weight:800;color:#103d27;margin-bottom:6px;';
      t.textContent = 'Tidak Tersedia di Demo';
      var p = document.createElement('p');
      p.style.cssText = 'margin:0 0 16px;font-size:13px;line-height:1.5;color:#475569;';
      p.textContent = msg;
      var b = document.createElement('button');
      b.type = 'button';
      b.style.cssText = 'height:38px;padding:0 22px;border:0;border-radius:999px;background:#166534;color:#fff;font-size:13px;font-weight:700;cursor:pointer;';
      b.textContent = 'Mengerti';
      b.addEventListener('click', function () { ov.remove(); });
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      box.appendChild(t); box.appendChild(p); box.appendChild(b); ov.appendChild(box);
      document.body.appendChild(ov);
    }

    function detectLabel(el) {
      if (!el) return '';
      var oc = String(el.getAttribute('onclick') || '').toLowerCase();
      var hr = String(el.getAttribute('href') || '').toLowerCase();
      var tx = String(el.textContent || '').trim().toLowerCase();
      if (oc.indexOf('web.html') >= 0 || hr.indexOf('web.html') >= 0) return 'Kelola Web';
      if (oc.indexOf('gembira.html') >= 0 || oc.indexOf('bukagembira') >= 0 || hr.indexOf('gembira.html') >= 0) return 'Input GEMBIRA';
      if (oc.indexOf('7kaih.html') >= 0 || oc.indexOf('buka7kaih') >= 0 || hr.indexOf('7kaih.html') >= 0) return 'Input 7KAIH';
      if (tx === 'kelola web' || tx === 'kelola website') return 'Kelola Web';
      if (tx === 'input gembira' || tx === 'gembira') return 'Input GEMBIRA';
      if (tx === 'input 7kaih' || tx === '7kaih') return 'Input 7KAIH';
      return '';
    }

    document.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('a,button,[onclick],[role="button"]') : null;
      var lbl = detectLabel(target);
      if (lbl) {
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        showDemoUnavailable(lbl);
      }
    }, true);

    /* Override global auto-SSO openers setelah app.bundle.js dimuat */
    function patchOpeners() {
      window.bukaGembira = function () { showDemoUnavailable('Input GEMBIRA'); };
  window.bukaKegiatan = function () { showDemoUnavailable('Catatan Kegiatan'); };
      window.buka7Kaih = function () { showDemoUnavailable('Input 7KAIH'); };
    }
    patchOpeners();
    document.addEventListener('DOMContentLoaded', patchOpeners);
    window.addEventListener('load', patchOpeners);
  })();

  if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', function () { goTab(qTab); });
        } else {
          goTab(qTab);
        }
      }
    } catch (_) {}

    window.addEventListener('message', function (ev) {
      if (window.location.protocol !== 'file:' && ev.origin !== 'null' && ev.origin !== window.location.origin) return;
      var d = ev.data || {};
      if (d.type === 'SIS_COBA_NAV') {
        if (['admin', 'guru', 'ortu', 'siswa'].indexOf(d.role) >= 0 && getActiveRole() !== d.role) {
          applyRole(d.role, false);
          if (typeof window.switchTab === 'function') {
            try { window.switchTab(d.tab || 'beranda'); } catch (_) {}
            return;
          }
          var u = new URL(window.location.href);
          u.searchParams.set('role', d.role);
          if (d.tab) u.searchParams.set('tab', d.tab);
          else u.searchParams.delete('tab');
          window.location.replace(u.toString());
          return;
        }
        if (d.tab) goTab(d.tab);
      } else if (d.type === 'SIS_COBA_LOGIN_VIEW') {
        try {
          localStorage.removeItem('sis_demo_v1_session');
          localStorage.removeItem(ROLE_KEY);
        } catch (_) {}
        window.location.replace('demo.html?view=login' + (d.forcePin ? '&force_pin=1' : ''));
      } else if (d.type === 'SIS_COBA_RESET') {
        try {
          localStorage.removeItem(DB_KEY);
          localStorage.removeItem('sis_demo_v1_session');
          localStorage.removeItem(ROLE_KEY);
        } catch (_) {}
        window.__SIS_DEMO_FORCE_PIN__ = false;
        window.location.replace('demo.html?view=login');
      }
    });
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDemoObserver);
  } else {
    initDemoObserver();
  }
})();
