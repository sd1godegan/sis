'use strict';
/* ==========================================================================
 *  SIS Ujian Guru Demo Engine & Fictional LocalStorage Database (v7.117)
 *  Hanya dimuat oleh guru-demo.html — guru.html asli 100% steril.
 *  Nol request ke Google Apps Script / Google Sheets produksi.
 * ======================================================================== */
(function () {
  if (!window.SIS_DEMO_MODE) return;

  var DB_KEY = 'sis_guru_demo_db_v1';
  var SES_KEY = 'sis_demo_v1_session';
  var TODAY = (function () {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  })();
  var NOW = Date.now();

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function ensureDemoSession() {
    try {
      var raw = localStorage.getItem(SES_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.token && parsed.user && (parsed.user.peran === 'guru' || parsed.user.peran === 'admin')) {
          return parsed;
        }
      }
    } catch (_) {}
    var def = {
      token: 'demo-session-guru-v750',
      wajibGantiPin: false,
      user: {
        id_user: 'U_G01',
        username: 'GURU',
        nama_tampilan: 'Rina Wulandari, S.Pd.',
        peran: 'guru',
        kelas: '1',
        relasi_id_siswa: '',
        no_hp: '081200000101'
      }
    };
    try { localStorage.setItem(SES_KEY, JSON.stringify(def)); } catch (_) {}
    return def;
  }

  ensureDemoSession();

  function makeSeedDb() {
    var students = [
      { id_siswa: 'SW001', nisn: '0181234501', no_absen: 1, nama: 'Bima Pratama', kelas: '1', kode: 'BM101' },
      { id_siswa: 'SW002', nisn: '0181234502', no_absen: 2, nama: 'Citra Maharani', kelas: '1', kode: 'CM102' },
      { id_siswa: 'SW003', nisn: '0181234503', no_absen: 3, nama: 'Dimas Saputra', kelas: '1', kode: 'DS103' },
      { id_siswa: 'SW004', nisn: '0181234504', no_absen: 4, nama: 'Nadia Azzahra', kelas: '1', kode: 'NA104' },
      { id_siswa: 'SW005', nisn: '0181234505', no_absen: 5, nama: 'Rafi Kurniawan', kelas: '1', kode: 'RK105' },
      { id_siswa: 'SW006', nisn: '0181234506', no_absen: 6, nama: 'Salsa Putri', kelas: '1', kode: 'SP106' }
    ];

    var soalU1 = [
      { id_soal: 'S1_1', tipe: 'pg', teks: 'Berapakah hasil dari 7 + 5?', opsi: ['10', '11', '12', '13'], kunci: 2, bobot: 20 },
      { id_soal: 'S1_2', tipe: 'pg', teks: 'Bangun datar yang memiliki 3 sisi disebut...', opsi: ['Persegi', 'Segitiga', 'Lingkaran', 'Persegi panjang'], kunci: 1, bobot: 20 },
      { id_soal: 'S1_3', tipe: 'pgk', teks: 'Pilih dua bilangan yang lebih besar dari 10!', opsi: ['8', '12', '15', '9'], kunci: [1, 2], bobot: 20 },
      { id_soal: 'S1_4', tipe: 'bs', teks: 'Tentukan benar atau salah pernyataan berikut.', pernyataan: ['10 lebih kecil dari 14', '6 + 4 sama dengan 12'], kunci: [true, false], bobot: 20 },
      { id_soal: 'S1_5', tipe: 'uraian', teks: 'Ibu membeli 8 jeruk dan Ayah membeli 6 jeruk. Berapa jumlah jeruk semuanya? Tuliskan langkahnya!', pedoman: '8 + 6 = 14 jeruk.', bobot: 20 }
    ];

    var soalU2 = [
      { id_soal: 'S2_1', tipe: 'pg', teks: 'Huruf kapital digunakan pada awal...', opsi: ['Kata tengah', 'Kalimat', 'Akhir kalimat', 'Tanda koma'], kunci: 1, bobot: 25 },
      { id_soal: 'S2_2', tipe: 'isian', teks: 'Lawan kata dari "besar" adalah...', kunci: ['kecil'], bobot: 25 },
      { id_soal: 'S2_3', tipe: 'bs', teks: 'Tentukan benar atau salah kalimat berikut.', pernyataan: ['Tanda tanya dipakai untuk kalimat bertanya', 'Nama orang ditulis huruf kecil semua'], kunci: [true, false], bobot: 25 },
      { id_soal: 'S2_4', tipe: 'uraian', teks: 'Buatlah satu kalimat sederhana tentang menjaga kebersihan kelas!', pedoman: 'Kalimat bermakna dengan huruf kapital dan tanda titik.', bobot: 25 }
    ];

    var soalU3 = [
      { id_soal: 'S3_1', tipe: 'pg', teks: 'Simbol sila pertama Pancasila adalah...', opsi: ['Bintang', 'Rantai', 'Pohon beringin', 'Kepala banteng'], kunci: 0, bobot: 50 },
      { id_soal: 'S3_2', tipe: 'pg', teks: 'Saat teman terjatuh di halaman sekolah, kita sebaiknya...', opsi: ['Menertawakan', 'Menolongnya', 'Membiarkannya', 'Pergi bermain'], kunci: 1, bobot: 50 }
    ];

    var ujian = [
      {
        id_ujian: 'UJ001',
        judul: 'Sumatif Harian Matematika Bab 3',
        mapel: 'Matematika',
        kelas: ['1'],
        durasi: 45,
        status: 'terbuka',
        nilai_dirilis: false,
        batas_pelanggaran: 3,
        acak_soal: false,
        acak_opsi: false,
        total_bobot: 100,
        jumlah_soal: soalU1.length,
        dibuat: TODAY,
        soal: soalU1
      },
      {
        id_ujian: 'UJ002',
        judul: 'Asesmen Bahasa Indonesia — Membaca & Kalimat',
        mapel: 'Bahasa Indonesia',
        kelas: ['1'],
        durasi: 40,
        status: 'tutup',
        nilai_dirilis: true,
        batas_pelanggaran: 3,
        acak_soal: false,
        acak_opsi: false,
        total_bobot: 100,
        jumlah_soal: soalU2.length,
        dibuat: TODAY,
        soal: soalU2
      },
      {
        id_ujian: 'UJ003',
        judul: 'Latihan Pendidikan Pancasila (Draft)',
        mapel: 'Pendidikan Pancasila',
        kelas: ['1'],
        durasi: 30,
        status: 'draft',
        nilai_dirilis: false,
        batas_pelanggaran: 3,
        acak_soal: false,
        acak_opsi: false,
        total_bobot: 100,
        jumlah_soal: soalU3.length,
        dibuat: TODAY,
        soal: soalU3
      }
    ];

    var hasil = {
      UJ001: {
        SW001: { status: 'selesai', nilai: 88, skor_total: 88, uraian_belum: 1, pelanggaran: 0, n_jawab: 5, jawaban: { S1_1: 2, S1_2: 1, S1_3: [1, 2], S1_4: [true, false], S1_5: '8 ditambah 6 sama dengan 14 jeruk.' }, skor_manual: {} },
        SW002: { status: 'dinilai', nilai: 96, skor_total: 96, uraian_belum: 0, pelanggaran: 0, n_jawab: 5, jawaban: { S1_1: 2, S1_2: 1, S1_3: [1, 2], S1_4: [true, false], S1_5: '8 + 6 = 14 jeruk semuanya.' }, skor_manual: { S1_5: 16 } },
        SW003: { status: 'berjalan', sisa_detik: 1420, n_jawab: 3, pelanggaran: 0, simpan_ts: NOW - 18000, jawaban: { S1_1: 2, S1_2: 1, S1_3: [1, 2] }, skor_manual: {} },
        SW004: { status: 'terkunci', n_jawab: 2, pelanggaran: 3, jawaban: { S1_1: 2, S1_2: 0 }, skor_manual: {} },
        SW005: { status: 'siap', n_jawab: 0, pelanggaran: 0, jawaban: {}, skor_manual: {} },
        SW006: { status: 'belum', n_jawab: 0, pelanggaran: 0, jawaban: {}, skor_manual: {} }
      },
      UJ002: {
        SW001: { status: 'dinilai', nilai: 90, skor_total: 90, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, false], S2_4: 'Saya menyapu kelas setiap pagi.' }, skor_manual: { S2_4: 15 } },
        SW002: { status: 'dinilai', nilai: 95, skor_total: 95, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, false], S2_4: 'Kami membuang sampah pada tempatnya.' }, skor_manual: { S2_4: 20 } },
        SW003: { status: 'dinilai', nilai: 82, skor_total: 82, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, true], S2_4: 'Ayo jaga kelas bersih.' }, skor_manual: { S2_4: 20 } },
        SW004: { status: 'dinilai', nilai: 88, skor_total: 88, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, false], S2_4: 'Kelas bersih membuat belajar nyaman.' }, skor_manual: { S2_4: 13 } },
        SW005: { status: 'dinilai', nilai: 76, skor_total: 76, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'mungil', S2_3: [true, false], S2_4: 'Buang sampah di tempat sampah.' }, skor_manual: { S2_4: 15 } },
        SW006: { status: 'dinilai', nilai: 92, skor_total: 92, uraian_belum: 0, pelanggaran: 0, n_jawab: 4, jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, false], S2_4: 'Kita harus menjaga kebersihan kelas.' }, skor_manual: { S2_4: 17 } }
      },
      UJ003: {}
    };

    var bank = [
      { id_bank: 'BK001', mapel: 'Matematika', kelas: '1', tipe: 'pg', teks: 'Berapakah hasil dari 9 - 4?', opsi: ['3', '4', '5', '6'], kunci: 2, bobot: 10, status: 'aktif', cakupan: 'pribadi', dipakai: 2, dibuat: TODAY },
      { id_bank: 'BK002', mapel: 'Matematika', kelas: '1', tipe: 'pgk', teks: 'Pilih bilangan genap di bawah ini!', opsi: ['2', '5', '8', '9'], kunci: [0, 2], bobot: 15, status: 'aktif', cakupan: 'sekolah', dipakai: 1, dibuat: TODAY },
      { id_bank: 'BK003', mapel: 'Bahasa Indonesia', kelas: '1', tipe: 'isian', teks: 'Sinonim kata "rajin" adalah...', kunci: ['giat', 'tekun'], bobot: 10, status: 'aktif', cakupan: 'pribadi', dipakai: 3, dibuat: TODAY },
      { id_bank: 'BK004', mapel: 'Pendidikan Pancasila', kelas: '1', tipe: 'pg', teks: 'Warna bendera Indonesia adalah...', opsi: ['Merah Putih', 'Putih Merah', 'Merah Biru', 'Kuning Hijau'], kunci: 0, bobot: 10, status: 'aktif', cakupan: 'sekolah', dipakai: 4, dibuat: TODAY },
      { id_bank: 'BK005', mapel: 'Pendidikan Agama dan Budi Pekerti', kelas: '1', tipe: 'bs', teks: 'Tentukan benar atau salah.', pernyataan: ['Mengucap salam saat bertemu guru adalah sikap baik', 'Berbicara kasar kepada teman adalah sikap terpuji'], kunci: [true, false], bobot: 15, status: 'aktif', cakupan: 'pribadi', dipakai: 1, dibuat: TODAY },
      { id_bank: 'BK006', mapel: 'Matematika', kelas: '1', tipe: 'uraian', teks: 'Ceritakan cara menghitung 6 + 7 dengan jari atau garis bilangan!', pedoman: 'Menjelaskan langkah penjumlahan dengan hasil 13.', bobot: 20, status: 'aktif', cakupan: 'pribadi', dipakai: 0, dibuat: TODAY }
    ];

    var draf = [
      { id_draf: 'DR001', judul: 'Draf Kuis Berhitung Cepat', mapel: 'Matematika', kelas: ['1'], diperbarui: TODAY, data: { step: 1, body: { judul: 'Draf Kuis Berhitung Cepat', mapel: 'Matematika', kelas: ['1'], durasi: 20, soal: [clone(soalU1[0])] } } }
    ];

    var penilaian = [
      {
        id_penilaian: 'PN001',
        judul: 'Tugas Harian Penjumlahan',
        jenis: 'Tugas',
        kelas: '1',
        mapel: 'Matematika',
        tanggal: TODAY,
        kkm: 70,
        bagikan_ortu: 'TERBIT',
        nilai: { SW001: 90, SW002: 95, SW003: 80, SW004: 85, SW005: 78, SW006: 88 }
      },
      {
        id_penilaian: 'PN002',
        judul: 'Praktik Membaca Nyaring',
        jenis: 'Praktik',
        kelas: '1',
        mapel: 'Bahasa Indonesia',
        tanggal: TODAY,
        kkm: 70,
        bagikan_ortu: 'PRIBADI',
        nilai: { SW001: 86, SW002: 92, SW003: 84, SW004: 90, SW005: 75, SW006: 89 }
      }
    ];

    return { students: students, ujian: ujian, hasil: hasil, bank: bank, draf: draf, penilaian: penilaian };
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

  function calcTotalBobot(soal) {
    return (soal || []).reduce(function (a, s) { return a + (Number(s && s.bobot) || 0); }, 0);
  }

  function summarizePantau(db, idU) {
    var u = db.ujian.find(function (x) { return x.id_ujian === idU; });
    if (!u) return { ok: false, message: 'Ujian tidak ditemukan.' };
    var hm = db.hasil[idU] || {};
    var ringkasan = { berjalan: 0, siap: 0, terkunci: 0, selesai: 0, dinilai: 0, belum: 0 };
    var siswa = db.students.map(function (st) {
      var h = hm[st.id_siswa] || { status: 'belum', n_jawab: 0, pelanggaran: 0 };
      var sKey = h.status || 'belum';
      if (Object.prototype.hasOwnProperty.call(ringkasan, sKey)) ringkasan[sKey]++; else ringkasan.belum++;
      return {
        id_siswa: st.id_siswa,
        nama: st.nama,
        kelas: st.kelas,
        status: sKey,
        sisa_detik: h.sisa_detik != null ? h.sisa_detik : 0,
        n_jawab: h.n_jawab || 0,
        pelanggaran: h.pelanggaran || 0,
        simpan_ts: h.simpan_ts || 0,
        nilai: h.nilai,
        skor_total: h.skor_total != null ? h.skor_total : h.nilai,
        uraian_belum: h.uraian_belum || 0
      };
    });
    return {
      ok: true,
      server_now: Date.now(),
      ujian: {
        id_ujian: u.id_ujian,
        judul: u.judul,
        mapel: u.mapel,
        kelas: u.kelas,
        status: u.status,
        durasi: u.durasi,
        jumlah_soal: (u.soal || []).length,
        total_bobot: u.total_bobot || calcTotalBobot(u.soal),
        nilai_dirilis: !!u.nilai_dirilis,
        akhir_detik: 0
      },
      ringkasan: ringkasan,
      soal_koreksi: (u.soal || []).map(function (s, idx) {
        return { s: s, no: idx + 1 };
      }).filter(function (x) { return x.s.tipe === 'uraian' || x.s.tipe === 'isian'; }).map(function (x) {
        return { id: x.s.id_soal || ('S' + x.no), no: x.no, tipe: x.s.tipe, teks: x.s.teks };
      }),
      siswa: siswa
    };
  }

  function handleAction(action, body) {
    body = body || {};
    var db = loadDb();

    switch (action) {
      case 'get_token_ujian':
        return { ok: true, token: 'demo-ujian-token-v750', exp: Math.floor(Date.now() / 1000) + 8 * 3600 };

      case 'ujian_opsi':
        return {
          ok: true,
          terbatas: false,
          kelas: ['1', '2', '3', '4', '5', '6'],
          mapel: ['Pendidikan Agama dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Matematika', 'IPAS', 'PJOK', 'Seni Rupa', 'Bahasa Inggris', 'Bahasa Jawa']
        };

      case 'ujian_daftar':
        return {
          ok: true,
          ujian: db.ujian.map(function (u) {
            return {
              id_ujian: u.id_ujian,
              judul: u.judul,
              mapel: u.mapel,
              kelas: u.kelas || ['1'],
              status: u.status || 'draft',
              durasi: u.durasi || 40,
              jumlah_soal: (u.soal || []).length,
              total_bobot: u.total_bobot || calcTotalBobot(u.soal),
              nilai_dirilis: !!u.nilai_dirilis
            };
          })
        };

      case 'ujian_detail': {
        var ud = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (!ud) return { ok: false, message: 'Ujian tidak ditemukan.' };
        var meta = clone(ud);
        var soalList = clone(ud.soal || []);
        delete meta.soal;
        return { ok: true, ujian: meta, soal: soalList };
      }

      case 'ujian_simpan': {
        var idSim = body.id_ujian || ('UJ' + Date.now().toString(36).toUpperCase());
        var soalArr = Array.isArray(body.soal) ? body.soal : [];
        var obj = {
          id_ujian: idSim,
          judul: body.judul || 'Ujian Baru (Demo)',
          mapel: body.mapel || 'Matematika',
          kelas: Array.isArray(body.kelas) && body.kelas.length ? body.kelas : ['1'],
          durasi: Number(body.durasi) || 40,
          status: body.status || 'draft',
          nilai_dirilis: false,
          batas_pelanggaran: Number(body.batas_pelanggaran) || 3,
          acak_soal: !!body.acak_soal,
          acak_opsi: !!body.acak_opsi,
          total_bobot: calcTotalBobot(soalArr),
          jumlah_soal: soalArr.length,
          dibuat: TODAY,
          soal: soalArr
        };
        var idxU = db.ujian.findIndex(function (x) { return x.id_ujian === idSim; });
        if (idxU >= 0) {
          obj.status = db.ujian[idxU].status || obj.status;
          obj.nilai_dirilis = db.ujian[idxU].nilai_dirilis;
          db.ujian[idxU] = obj;
        } else {
          db.ujian.unshift(obj);
          db.hasil[idSim] = {};
        }
        saveDb(db);
        return { ok: true, id_ujian: idSim, message: 'Ujian demo tersimpan di localStorage.' };
      }

      case 'ujian_status': {
        var us = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (!us) return { ok: false, message: 'Ujian tidak ditemukan.' };
        us.status = body.status || 'draft';
        saveDb(db);
        return { ok: true, status: us.status };
      }

      case 'ujian_hapus': {
        db.ujian = db.ujian.filter(function (x) { return x.id_ujian !== body.id_ujian; });
        saveDb(db);
        return { ok: true };
      }

      case 'ujian_akhiri': {
        var ua = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (ua) ua.status = 'tutup';
        saveDb(db);
        return { ok: true, message: 'Ujian demo diakhiri.' };
      }

      case 'ujian_rilis_nilai': {
        var ur = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (ur) ur.nilai_dirilis = !!body.rilis;
        saveDb(db);
        return { ok: true, nilai_dirilis: !!(ur && ur.nilai_dirilis) };
      }

      case 'ujian_pantau':
        return summarizePantau(db, body.id_ujian);

      case 'ujian_buka_kunci': {
        var hBk = (db.hasil[body.id_ujian] || {})[body.id_siswa];
        if (hBk) {
          hBk.status = 'berjalan';
          hBk.sisa_detik = (Number(body.tambah_menit) || 10) * 60;
          hBk.simpan_ts = Date.now();
        }
        saveDb(db);
        return { ok: true };
      }

      case 'ujian_hasil': {
        var uH = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        var stH = db.students.find(function (x) { return x.id_siswa === body.id_siswa; });
        var rH = (db.hasil[body.id_ujian] || {})[body.id_siswa] || { jawaban: {}, skor_manual: {}, nilai: 0, status: 'belum', pelanggaran: 0 };
        var totalBobot = (uH && (uH.total_bobot || calcTotalBobot(uH.soal))) || 100;
        var skorSum = 0;
        var lengkap = true;
        var soalRv = ((uH && uH.soal) || []).map(function (s, i) {
          var idS = s.id_soal || ('S' + (i + 1));
          var maks = Number(s.bobot) || 10;
          var jaw = (rH.jawaban || {})[idS];
          var sm = (rH.skor_manual || {})[idS];
          var benar = s.tipe !== 'uraian' && jaw !== undefined && JSON.stringify(jaw) === JSON.stringify(s.kunci);
          var skorVal = sm != null ? Number(sm) : (s.tipe === 'uraian' ? null : (benar ? maks : 0));
          if (skorVal === null) lengkap = false; else skorSum += skorVal;
          return {
            id: idS,
            id_soal: idS,
            no: i + 1,
            tipe: s.tipe,
            teks: s.teks,
            opsi: s.opsi,
            pernyataan: s.pernyataan,
            kunci: s.kunci,
            pedoman: s.pedoman,
            maks: maks,
            bobot: maks,
            jawaban: jaw !== undefined ? jaw : null,
            benar: benar,
            skor: skorVal,
            komentar: '',
            override: sm != null
          };
        });
        var nilaiFinal = rH.nilai != null ? rH.nilai : Math.round(skorSum / totalBobot * 100);
        return {
          ok: true,
          siswa: stH ? { id_siswa: stH.id_siswa, nama: stH.nama, kelas: stH.kelas } : { id_siswa: body.id_siswa, nama: 'Siswa Demo', kelas: '1' },
          status: rH.status,
          skor_total: skorSum,
          total_bobot: totalBobot,
          nilai: nilaiFinal,
          lengkap: lengkap,
          pelanggaran: rH.pelanggaran || 0,
          kejadian: [],
          soal: soalRv
        };
      }

      case 'ujian_nilai_uraian': {
        var hNu = (db.hasil[body.id_ujian] || {})[body.id_siswa];
        if (hNu) {
          hNu.skor_manual = hNu.skor_manual || {};
          if (body.id_soal) hNu.skor_manual[body.id_soal] = Number(body.skor) || 0;
          if (body.nilai && typeof body.nilai === 'object') {
            Object.keys(body.nilai).forEach(function (k) { hNu.skor_manual[k] = Number(body.nilai[k]) || 0; });
          }
          hNu.status = 'dinilai';
          hNu.uraian_belum = 0;
        }
        saveDb(db);
        return { ok: true, message: 'Nilai uraian demo tersimpan.' };
      }

      case 'ujian_koreksi': {
        var uKr = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        var soalArrKr = (uKr && uKr.soal) || [];
        var idxKr = soalArrKr.findIndex(function (s) { return s.id_soal === body.id_soal; });
        if (idxKr < 0) idxKr = 0;
        var rawKr = soalArrKr[idxKr] || { id_soal: body.id_soal, tipe: 'uraian', teks: 'Soal', bobot: 20 };
        var soalKr = Object.assign({}, rawKr, { id: rawKr.id_soal || body.id_soal, no: idxKr + 1, bobot: Number(rawKr.bobot) || 20 });
        var siswaKr = db.students.map(function (st) {
          var h = (db.hasil[body.id_ujian] || {})[st.id_siswa] || {};
          var jaw = (h.jawaban || {})[soalKr.id];
          var sm = (h.skor_manual || {})[soalKr.id];
          var oto = (soalKr.tipe === 'isian' && jaw && [].concat(soalKr.kunci || []).map(function (x) { return String(x).trim().toLowerCase(); }).indexOf(String(jaw).trim().toLowerCase()) >= 0) ? soalKr.bobot : 0;
          return {
            id_siswa: st.id_siswa,
            nama: st.nama,
            kelas: st.kelas,
            jawaban: jaw !== undefined ? jaw : '',
            skor: sm != null ? Number(sm) : (soalKr.tipe === 'isian' ? oto : null),
            komentar: '',
            otomatis: oto,
            override: sm != null,
            status: h.status || 'belum'
          };
        });
        return { ok: true, soal: soalKr, siswa: siswaKr, jawaban: siswaKr };
      }

      case 'ujian_nilai_kosong':
      case 'ujian_tambah_kunci':
        return { ok: true, message: 'Perubahan demo tersimpan.' };

      case 'ujian_rekap': {
        var uRk = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (!uRk) return { ok: false, message: 'Ujian tidak ditemukan.' };
        var rowsRk = db.students.map(function (st, i) {
          var h = (db.hasil[body.id_ujian] || {})[st.id_siswa] || {};
          return { no: i + 1, id_siswa: st.id_siswa, nisn: st.nisn, nama: st.nama, kelas: st.kelas, status: h.status || 'belum', nilai: h.nilai != null ? h.nilai : '', skor_total: h.skor_total != null ? h.skor_total : '' };
        });
        return { ok: true, ujian: uRk, rekap: rowsRk, siswa: rowsRk };
      }

      case 'ujian_analisis': {
        var uAn = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; }) || db.ujian[0];
        var hmAn = db.hasil[uAn.id_ujian] || {};
        var nilaiArr = Object.keys(hmAn).map(function (k) { return Number(hmAn[k].nilai); }).filter(function (n) { return !isNaN(n) && n > 0; });
        var rata = nilaiArr.length ? Math.round(nilaiArr.reduce(function (a, b) { return a + b; }, 0) / nilaiArr.length * 10) / 10 : 0;
        var letters = 'ABCDEFGH';
        return {
          ok: true,
          ujian: { id_ujian: uAn.id_ujian, judul: uAn.judul, mapel: uAn.mapel, kelas: uAn.kelas, jumlah_soal: uAn.soal.length, total_bobot: uAn.total_bobot },
          ringkasan: { peserta: nilaiArr.length, rata_rata: rata, rata: rata, tertinggi: nilaiArr.length ? Math.max.apply(null, nilaiArr) : 0, terendah: nilaiArr.length ? Math.min.apply(null, nilaiArr) : 0, tuntas: nilaiArr.filter(function (n) { return n >= 70; }).length, perlu_perhatian: 0 },
          butir: uAn.soal.map(function (s, i) {
            var p = Math.max(0.45, Math.round((0.92 - i * 0.08) * 100) / 100);
            var dist = null;
            var kunciLet = null;
            if (s.tipe === 'pg' && Array.isArray(s.opsi)) {
              dist = {};
              s.opsi.forEach(function (_, oi) { dist[letters[oi]] = oi === s.kunci ? 4 : (oi === 0 ? 1 : 0); });
              kunciLet = letters[s.kunci];
            }
            return {
              urut: i + 1,
              no: i + 1,
              id_soal: s.id_soal,
              tipe: s.tipe,
              ringkas: String(s.teks || '').slice(0, 72),
              teks: s.teks,
              bobot: s.bobot,
              benar: Math.round(p * Math.max(1, nilaiArr.length)),
              sebagian: s.tipe === 'uraian' ? 1 : 0,
              salah: Math.max(0, nilaiArr.length - Math.round(p * Math.max(1, nilaiArr.length))),
              kosong: 0,
              p_benar: p,
              kategori: p >= 0.75 ? 'Mudah' : (p >= 0.45 ? 'Sedang' : 'Sukar'),
              opsi_dist: dist,
              kunci: kunciLet
            };
          })
        };
      }

      case 'ujian_draf_daftar':
        return { ok: true, draf: db.draf };

      case 'ujian_draf_detail': {
        var dd = db.draf.find(function (x) { return x.id_draf === body.id_draf; });
        return dd ? { ok: true, draf: dd } : { ok: false, message: 'Draf tidak ditemukan.' };
      }

      case 'ujian_draf_simpan': {
        var idDr = body.id_draf || ('DR' + Date.now().toString(36).toUpperCase());
        var itemDr = { id_draf: idDr, judul: (body.data && body.data.body && body.data.body.judul) || 'Draf Ujian', mapel: (body.data && body.data.body && body.data.body.mapel) || '', kelas: (body.data && body.data.body && body.data.body.kelas) || ['1'], diperbarui: TODAY, data: body.data || {} };
        var iDr = db.draf.findIndex(function (x) { return x.id_draf === idDr; });
        if (iDr >= 0) db.draf[iDr] = itemDr; else db.draf.unshift(itemDr);
        saveDb(db);
        return { ok: true, id_draf: idDr };
      }

      case 'ujian_draf_hapus':
        db.draf = db.draf.filter(function (x) { return x.id_draf !== body.id_draf; });
        saveDb(db);
        return { ok: true };

      case 'ujian_kartu_peserta':
        return {
          ok: true,
          kode_ver: 1,
          sekolah: 'SD NEGERI 1 GODEGAN (DEMO)',
          siswa: db.students.map(function (st) {
            return { id_siswa: st.id_siswa, nisn: st.nisn, nama: st.nama, kelas: st.kelas, username: st.nisn, kode: st.kode };
          })
        };

      case 'ujian_kartu_acak':
        db.students.forEach(function (st) {
          st.kode = st.nama.slice(0, 2).toUpperCase() + Math.floor(100 + Math.random() * 899);
        });
        saveDb(db);
        return { ok: true, message: 'Kode kartu peserta demo berhasil diacak.' };

      case 'pengguna_sinkron':
        return { ok: true, ditambah: 0, diperbarui: db.students.length, total: db.students.length, message: 'Sinkronisasi demo selesai (6 siswa Kelas 1).' };

      case 'ujian_unggah_gambar':
        return { ok: true, url: 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#e8f4ec"/><text x="200" y="105" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#166534">Gambar Soal Demo</text></svg>') };

      case 'bank_daftar': {
        var q = String(body.q || '').toLowerCase();
        var items = db.bank.filter(function (b) {
          if (body.status && body.status !== 'semua' && b.status !== body.status) return false;
          if (body.tipe && b.tipe !== body.tipe) return false;
          if (body.mapel && b.mapel !== body.mapel) return false;
          if (q && (String(b.teks || '').toLowerCase().indexOf(q) < 0 && String(b.mapel || '').toLowerCase().indexOf(q) < 0)) return false;
          return true;
        });
        var mapels = [];
        db.bank.forEach(function (b) { if (b.mapel && mapels.indexOf(b.mapel) < 0) mapels.push(b.mapel); });
        var normItems = items.map(function (b) {
          return Object.assign({}, b, {
            tingkat: b.tingkat || [b.kelas || '1'],
            akses: b.akses || (b.cakupan === 'sekolah' ? 'bersama' : 'pribadi'),
            tag: b.tag || []
          });
        });
        return { ok: true, item: normItems, items: normItems, bank: normItems, total: normItems.length, facet: { mapel: mapels } };
      }

      case 'bank_detail': {
        var bk = db.bank.find(function (x) { return x.id_bank === body.id_bank; });
        return bk ? { ok: true, item: bk, soal: bk } : { ok: false, message: 'Soal tidak ditemukan.' };
      }

      case 'bank_simpan': {
        var idBk = 'BK' + Date.now().toString(36).toUpperCase();
        var newBk = Object.assign({ id_bank: idBk, status: 'aktif', cakupan: 'pribadi', dipakai: 0, dibuat: TODAY }, body.soal || body);
        db.bank.unshift(newBk);
        saveDb(db);
        return { ok: true, id_bank: idBk, message: 'Soal ditambahkan ke Bank Soal demo.' };
      }

      case 'bank_ubah': {
        var bkU = db.bank.find(function (x) { return x.id_bank === body.id_bank; });
        if (bkU) Object.assign(bkU, body.soal || body);
        saveDb(db);
        return { ok: true };
      }

      case 'bank_hapus': {
        var idsH = Array.isArray(body.ids) ? body.ids : [];
        db.bank.forEach(function (b) { if (idsH.indexOf(b.id_bank) >= 0) b.status = 'arsip'; });
        saveDb(db);
        return { ok: true };
      }

      case 'bank_pulih': {
        var idsP = Array.isArray(body.ids) ? body.ids : [];
        db.bank.forEach(function (b) { if (idsP.indexOf(b.id_bank) >= 0) b.status = 'aktif'; });
        saveDb(db);
        return { ok: true };
      }

      case 'bank_dari_ujian': {
        var uBk = db.ujian.find(function (x) { return x.id_ujian === body.id_ujian; });
        if (!uBk) return { ok: false, message: 'Ujian tidak ditemukan.' };
        var added = 0;
        (uBk.soal || []).forEach(function (s) {
          db.bank.unshift(Object.assign({}, clone(s), { id_bank: 'BK' + Date.now().toString(36).toUpperCase() + (added++), mapel: uBk.mapel, kelas: (uBk.kelas && uBk.kelas[0]) || '1', status: 'aktif', cakupan: 'pribadi', dipakai: 0, dibuat: TODAY }));
        });
        saveDb(db);
        return { ok: true, ditambah: added };
      }

      case 'bank_pakai': {
        var idsUse = Array.isArray(body.ids) ? body.ids : [];
        var picked = db.bank.filter(function (b) { return idsUse.indexOf(b.id_bank) >= 0; }).map(function (b) {
          b.dipakai = (b.dipakai || 0) + 1;
          return clone(b);
        });
        saveDb(db);
        return { ok: true, soal: picked, items: picked };
      }

      case 'bank_impor': {
        var listImp = Array.isArray(body.items || body.soal) ? (body.items || body.soal) : [];
        listImp.forEach(function (s, i) {
          db.bank.unshift(Object.assign({ id_bank: 'BKIMP' + Date.now().toString(36).toUpperCase() + i, status: 'aktif', cakupan: body.cakupan || 'pribadi', dipakai: 0, dibuat: TODAY }, s));
        });
        saveDb(db);
        return { ok: true, ditambah: listImp.length };
      }

      case 'penilaian_daftar':
        return {
          ok: true,
          penilaian: db.penilaian.map(function (p) {
            return {
              id_penilaian: p.id_penilaian,
              judul: p.judul,
              jenis: p.jenis,
              kelas: p.kelas,
              mapel: p.mapel,
              tanggal: p.tanggal,
              kkm: p.kkm,
              bagikan_ortu: p.bagikan_ortu,
              jumlah_nilai: Object.keys(p.nilai || {}).length
            };
          })
        };

      case 'penilaian_simpan': {
        var idPn = body.id_penilaian || ('PN' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase());
        var iPn = db.penilaian.findIndex(function (x) { return x.id_penilaian === idPn; });
        var recPn = {
          id_penilaian: idPn,
          judul: body.judul || 'Penilaian Baru',
          jenis: body.jenis || 'Tugas',
          kelas: body.kelas || '1',
          mapel: body.mapel || 'Matematika',
          tanggal: body.tanggal || TODAY,
          kkm: Number(body.kkm) || 75,
          paket: String(body.paket || '').trim().slice(0, 60),
          bagikan_ortu: body.bagikan_ortu || 'PRIBADI',
          nilai: iPn >= 0 ? (db.penilaian[iPn].nilai || {}) : {}
        };
        if (iPn >= 0) db.penilaian[iPn] = recPn; else db.penilaian.unshift(recPn);
        saveDb(db);
        return { ok: true, id_penilaian: idPn, penilaian: recPn };
      }

      case 'penilaian_bagikan': {
        var pBg = db.penilaian.find(function (x) { return x.id_penilaian === body.id_penilaian; });
        if (pBg) pBg.bagikan_ortu = body.bagikan_ortu || 'PRIBADI';
        saveDb(db);
        return { ok: true };
      }

      case 'penilaian_hapus':
        db.penilaian = db.penilaian.filter(function (x) { return x.id_penilaian !== body.id_penilaian; });
        saveDb(db);
        return { ok: true };

      case 'penilaian_hapus_bulk': {
        var idsB = Array.isArray(body.id_penilaian) ? body.id_penilaian : [];
        db.penilaian = db.penilaian.filter(function (x) { return idsB.indexOf(x.id_penilaian) < 0; });
        saveDb(db);
        return { ok: true };
      }

      case 'penilaian_detail': {
        var pDt = db.penilaian.find(function (x) { return x.id_penilaian === body.id_penilaian; });
        if (!pDt) return { ok: false, message: 'Penilaian tidak ditemukan.' };
        return {
          ok: true,
          penilaian: { id_penilaian: pDt.id_penilaian, judul: pDt.judul, jenis: pDt.jenis, kelas: pDt.kelas, mapel: pDt.mapel, tanggal: pDt.tanggal, kkm: pDt.kkm, bagikan_ortu: pDt.bagikan_ortu },
          siswa: db.students.map(function (st) {
            return { id_siswa: st.id_siswa, nama: st.nama, kelas: st.kelas, nilai: (pDt.nilai || {})[st.id_siswa] ?? '' };
          })
        };
      }

      case 'nilai_manual_simpan': {
        var pSv = db.penilaian.find(function (x) { return x.id_penilaian === body.id_penilaian; });
        if (pSv) {
          pSv.nilai = pSv.nilai || {};
          (body.nilai || []).forEach(function (it) {
            if (it.nilai !== '' && it.nilai != null) pSv.nilai[it.id_siswa] = Number(it.nilai);
          });
        }
        saveDb(db);
        return { ok: true, message: 'Nilai manual demo tersimpan.' };
      }

      case 'rekap_gabungan': {
        var kls = String(body.kelas || '1');
        var mpl = String(body.mapel || '');
        var allMapel = [];
        db.ujian.forEach(function (u) { if (u.mapel && allMapel.indexOf(u.mapel) < 0) allMapel.push(u.mapel); });
        db.penilaian.forEach(function (p) { if (p.mapel && allMapel.indexOf(p.mapel) < 0) allMapel.push(p.mapel); });
        var uList = db.ujian.filter(function (u) {
          return (!body.kelas || (u.kelas || []).indexOf(kls) >= 0) && (!mpl || u.mapel === mpl);
        });
        var pList = db.penilaian.filter(function (p) {
          return (!body.kelas || String(p.kelas) === kls) && (!mpl || p.mapel === mpl);
        });
        var sumberOpsi = [];
        uList.forEach(function (u) { sumberOpsi.push({ sumber: 'digital', id: u.id_ujian, judul: u.judul, mapel: u.mapel, kelas: (u.kelas || ['1']).join(','), tanggal: u.dibuat || TODAY }); });
        pList.forEach(function (p) { sumberOpsi.push({ sumber: 'manual', id: p.id_penilaian, judul: p.judul, mapel: p.mapel, kelas: p.kelas, tanggal: p.tanggal || TODAY }); });
        var selU = Array.isArray(body.id_ujian_list) && body.id_ujian_list.length ? uList.filter(function (u) { return body.id_ujian_list.indexOf(u.id_ujian) >= 0; }) : uList;
        var selP = Array.isArray(body.id_penilaian_list) && body.id_penilaian_list.length ? pList.filter(function (p) { return body.id_penilaian_list.indexOf(p.id_penilaian) >= 0; }) : pList;
        var cols = [];
        selU.forEach(function (u) { cols.push({ id: u.id_ujian, sumber: 'digital', jenis: 'Digital', judul: u.judul }); });
        selP.forEach(function (p) { cols.push({ id: p.id_penilaian, sumber: 'manual', jenis: p.jenis || 'Tugas', judul: p.judul }); });
        var baris = db.students.filter(function (s) { return !body.kelas || String(s.kelas) === kls; }).map(function (st) {
          var vals = {};
          var nums = [];
          selU.forEach(function (u) {
            var h = (db.hasil[u.id_ujian] || {})[st.id_siswa];
            if (h && h.nilai != null) { vals[u.id_ujian] = Number(h.nilai); nums.push(Number(h.nilai)); }
          });
          selP.forEach(function (p) {
            var v = (p.nilai || {})[st.id_siswa];
            if (v != null) { vals[p.id_penilaian] = Number(v); nums.push(Number(v)); }
          });
          var avg = nums.length ? Math.round(nums.reduce(function (a, b) { return a + b; }, 0) / nums.length * 10) / 10 : null;
          return {
            id_siswa: st.id_siswa,
            nama: st.nama,
            kelas: st.kelas,
            nilai: vals,
            rata_rata: avg,
            tertinggi: nums.length ? Math.max.apply(null, nums) : null,
            terendah: nums.length ? Math.min.apply(null, nums) : null,
            terisi: nums.length
          };
        });
        return {
          ok: true,
          kelas: kls,
          mapel: mpl,
          daftar_kelas: ['1', '2', '3', '4', '5', '6'],
          daftar_mapel: allMapel,
          sumber_opsi: sumberOpsi,
          kolom: cols,
          baris: baris,
          siswa: baris
        };
      }

      default:
        return { ok: true, demo: true };
    }
  }

  // Intercept fetch calls targeting Google Apps Script so demo stays 100% offline.
  var origFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  window.fetch = function (url, opt) {
    var u = String(url || '');
    if (u.indexOf('script.google.com') >= 0) {
      var body = {};
      try {
        if (opt && typeof opt.body === 'string') body = JSON.parse(opt.body);
      } catch (_) {}
      var act = body.action || '';
      var result = handleAction(act, body);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: function () { return Promise.resolve(result); },
        text: function () { return Promise.resolve(JSON.stringify(result)); }
      });
    }
    return origFetch ? origFetch(url, opt) : Promise.reject(new Error('Offline demo'));
  };

  window.SisGuruDemoApi = { handle: handleAction, DB_KEY: DB_KEY, SES_KEY: SES_KEY };
})();
