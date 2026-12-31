'use strict';
/* ==========================================================================
 *  SIS Ujian Siswa Demo Engine & Fictional LocalStorage Database (v7.113)
 *  Hanya dimuat oleh ujian-demo.html — ujian.html asli 100% steril.
 *  Nol request ke Google Apps Script / Google Sheets produksi.
 * ======================================================================== */
(function () {
  if (!window.SIS_DEMO_MODE) return;

  var DB_KEY = 'sis_ujian_demo_db_v1';
  var SES_KEY = 'sis_demo_v1_session';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function ensureDemoSession() {
    try {
      var raw = localStorage.getItem(SES_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.token && parsed.user && parsed.user.peran === 'siswa') return parsed;
      }
    } catch (_) {}
    var def = {
      token: 'demo-session-siswa-v750',
      wajibGantiPin: false,
      user: {
        id_user: 'U_SW1',
        username: 'SISWA',
        nama_tampilan: 'Bima Pratama',
        peran: 'siswa',
        kelas: '1',
        relasi_id_siswa: 'SW001'
      }
    };
    try { localStorage.setItem(SES_KEY, JSON.stringify(def)); } catch (_) {}
    return def;
  }

  ensureDemoSession();

  function makeSeedDb() {
    var soalU1 = [
      { id: 'S1_1', no: 1, tipe: 'pg', teks: 'Berapakah hasil dari 7 + 5?', opsi: ['10', '11', '12', '13'], kunci: 2, bobot: 20, pembahasan: '7 + 5 = 12.' },
      { id: 'S1_2', no: 2, tipe: 'pg', teks: 'Bangun datar yang memiliki 3 sisi disebut...', opsi: ['Persegi', 'Segitiga', 'Lingkaran', 'Persegi panjang'], kunci: 1, bobot: 20, pembahasan: 'Segitiga memiliki tepat 3 sisi.' },
      { id: 'S1_3', no: 3, tipe: 'pgk', teks: 'Pilih dua bilangan yang lebih besar dari 10!', opsi: ['8', '12', '15', '9'], kunci: [1, 2], bobot: 20, pembahasan: 'Bilangan yang lebih dari 10 adalah 12 dan 15.' },
      { id: 'S1_4', no: 4, tipe: 'bs', teks: 'Tentukan benar atau salah pernyataan berikut.', pernyataan: ['10 lebih kecil dari 14', '6 + 4 sama dengan 12'], kunci: [true, false], bobot: 20, pembahasan: '10 < 14 benar; 6 + 4 = 10 sehingga pernyataan kedua salah.' },
      { id: 'S1_5', no: 5, tipe: 'uraian', teks: 'Ibu membeli 8 jeruk dan Ayah membeli 6 jeruk. Berapa jumlah jeruk semuanya? Tuliskan langkahnya!', kunci: null, bobot: 20, pembahasan: '8 + 6 = 14 jeruk.' }
    ];

    var soalU2 = [
      { id: 'S2_1', no: 1, tipe: 'pg', teks: 'Huruf kapital digunakan pada awal...', opsi: ['Kata tengah', 'Kalimat', 'Akhir kalimat', 'Tanda koma'], kunci: 1, bobot: 25, pembahasan: 'Setiap awal kalimat diawali huruf kapital.' },
      { id: 'S2_2', no: 2, tipe: 'isian', teks: 'Lawan kata dari "besar" adalah...', kunci: ['kecil'], bobot: 25, pembahasan: 'Antonim besar adalah kecil.' },
      { id: 'S2_3', no: 3, tipe: 'bs', teks: 'Tentukan benar atau salah kalimat berikut.', pernyataan: ['Tanda tanya dipakai untuk kalimat bertanya', 'Nama orang ditulis huruf kecil semua'], kunci: [true, false], bobot: 25, pembahasan: 'Nama orang wajib diawali huruf kapital.' },
      { id: 'S2_4', no: 4, tipe: 'uraian', teks: 'Buatlah satu kalimat sederhana tentang menjaga kebersihan kelas!', kunci: null, bobot: 25, pembahasan: 'Contoh: Saya menyapu kelas setiap pagi.' }
    ];

    var soalU3 = [
      { id: 'S3_1', no: 1, tipe: 'pg', teks: 'Simbol sila pertama Pancasila adalah...', opsi: ['Bintang', 'Rantai', 'Pohon beringin', 'Kepala banteng'], kunci: 0, bobot: 50 },
      { id: 'S3_2', no: 2, tipe: 'pg', teks: 'Saat teman terjatuh di halaman sekolah, kita sebaiknya...', opsi: ['Menertawakan', 'Menolongnya', 'Membiarkannya', 'Pergi bermain'], kunci: 1, bobot: 50 }
    ];

    return {
      ujian: {
        UJ001: {
          id_ujian: 'UJ001',
          judul: 'Sumatif Harian Matematika Bab 3',
          mapel: 'Matematika',
          durasi: 45,
          batas_kejadian: 3,
          boleh_kembali: true,
          boleh_mulai: true,
          status_siswa: 'belum',
          total_bobot: 100,
          sisa_detik: 45 * 60,
          pelanggaran: 0,
          rev: 1,
          jawaban: {},
          komentar: {},
          soal: soalU1,
          nilai_dirilis: true,
          nilai: null,
          skor_total: null
        },
        UJ002: {
          id_ujian: 'UJ002',
          judul: 'Asesmen Bahasa Indonesia — Membaca & Kalimat',
          mapel: 'Bahasa Indonesia',
          durasi: 40,
          batas_kejadian: 3,
          boleh_kembali: true,
          boleh_mulai: true,
          status_siswa: 'dinilai',
          total_bobot: 100,
          sisa_detik: 0,
          pelanggaran: 0,
          rev: 10,
          jawaban: { S2_1: 1, S2_2: 'kecil', S2_3: [true, false], S2_4: 'Saya menyapu kelas setiap pagi.' },
          komentar: { S2_4: 'Kalimat sudah jelas, huruf kapital dan tanda titik tepat!' },
          skor_manual: { S2_4: 15 },
          soal: soalU2,
          nilai_dirilis: true,
          nilai: 90,
          skor_total: 90
        },
        UJ003: {
          id_ujian: 'UJ003',
          judul: 'Latihan Pendidikan Pancasila',
          mapel: 'Pendidikan Pancasila',
          durasi: 30,
          batas_kejadian: 3,
          boleh_kembali: true,
          boleh_mulai: false,
          status_siswa: 'belum',
          total_bobot: 100,
          sisa_detik: 30 * 60,
          pelanggaran: 0,
          rev: 1,
          jawaban: {},
          komentar: {},
          soal: soalU3,
          nilai_dirilis: false,
          nilai: null,
          skor_total: null
        }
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

  function sanitizeSoal(soal) {
    return (soal || []).map(function (q, i) {
      var copy = { id: q.id, no: q.no || (i + 1), tipe: q.tipe, teks: q.teks, bobot: q.bobot };
      if (q.opsi) copy.opsi = clone(q.opsi);
      if (q.pernyataan) copy.pernyataan = clone(q.pernyataan);
      if (q.gambar) copy.gambar = q.gambar;
      return copy;
    });
  }

  function gradeQuestion(q, jaw) {
    if (q.tipe === 'uraian') {
      return null;
    }
    if (q.tipe === 'pg') {
      return Number(jaw) === Number(q.kunci) ? q.bobot : 0;
    }
    if (q.tipe === 'pgk') {
      var a = Array.isArray(jaw) ? jaw.slice().map(Number).sort() : [];
      var k = Array.isArray(q.kunci) ? q.kunci.slice().map(Number).sort() : [];
      return JSON.stringify(a) === JSON.stringify(k) ? q.bobot : 0;
    }
    if (q.tipe === 'bs') {
      var ab = Array.isArray(jaw) ? jaw : [];
      var kb = Array.isArray(q.kunci) ? q.kunci : [];
      if (!kb.length) return 0;
      var benar = 0;
      for (var i = 0; i < kb.length; i++) if (ab[i] === kb[i]) benar++;
      return Math.round((benar / kb.length) * q.bobot);
    }
    if (q.tipe === 'isian') {
      var val = String(jaw || '').trim().toLowerCase();
      var keys = [].concat(q.kunci || []).map(function (x) { return String(x).trim().toLowerCase(); });
      return keys.indexOf(val) >= 0 ? q.bobot : 0;
    }
    return 0;
  }

  function handleAction(action, body) {
    body = body || {};
    var db = loadDb();

    switch (action) {
      case 'get_token_ujian':
        return { ok: true, token: 'demo-ujian-siswa-token-v750', exp: Math.floor(Date.now() / 1000) + 8 * 3600 };

      case 'ujian_masuk_kode': {
        var kode = String(body.kode || '').trim().toUpperCase();
        if (!kode) return { ok: false, message: 'Masukkan kode peserta (contoh: BM101).' };
        var ses = ensureDemoSession();
        return {
          ok: true,
          token: 'demo-kode-token-v750',
          exp: Math.floor(Date.now() / 1000) + 8 * 3600,
          user: Object.assign({}, ses.user, { viaKode: true, kode: kode })
        };
      }

      case 'ujian_daftar': {
        var list = Object.keys(db.ujian).map(function (id) {
          var u = db.ujian[id];
          return {
            id_ujian: u.id_ujian,
            judul: u.judul,
            mapel: u.mapel,
            jumlah_soal: u.soal.length,
            durasi: u.durasi,
            boleh_mulai: !!u.boleh_mulai,
            status_siswa: u.status_siswa,
            selesai: null
          };
        });
        return { ok: true, ujian: list };
      }

      case 'ujian_siapkan': {
        var us = db.ujian[body.id_ujian];
        if (!us) return { ok: false, message: 'Ujian tidak ditemukan.' };
        if (us.status_siswa === 'berjalan' || us.status_siswa === 'terkunci') {
          return { ok: true, status: us.status_siswa };
        }
        if (us.status_siswa === 'selesai' || us.status_siswa === 'dinilai') {
          return { ok: true, status: us.status_siswa };
        }
        if (!us.boleh_mulai) return { ok: false, message: 'Ujian ini belum dibuka oleh guru.' };
        return {
          ok: true,
          status: 'siap',
          ver: 'demo-v1-' + us.id_ujian,
          ujian: {
            id_ujian: us.id_ujian,
            judul: us.judul,
            mapel: us.mapel,
            jumlah_soal: us.soal.length,
            durasi: us.durasi,
            batas_kejadian: us.batas_kejadian,
            boleh_kembali: us.boleh_kembali
          },
          soal: sanitizeSoal(us.soal)
        };
      }

      case 'ujian_mulai': {
        var um = db.ujian[body.id_ujian];
        if (!um) return { ok: false, message: 'Ujian tidak ditemukan.' };
        if (um.status_siswa === 'belum') {
          um.status_siswa = 'berjalan';
          um.started_at = Date.now();
          um.sisa_detik = um.durasi * 60;
          saveDb(db);
        }
        if (um.status_siswa === 'berjalan' && um.started_at) {
          var elapsed = Math.floor((Date.now() - um.started_at) / 1000);
          um.sisa_detik = Math.max(60, um.durasi * 60 - elapsed);
        }
        return {
          ok: true,
          status: um.status_siswa,
          ver: 'demo-v1-' + um.id_ujian,
          rev: um.rev || 1,
          sisa_detik: um.sisa_detik,
          akhir_detik: null,
          pelanggaran: um.pelanggaran || 0,
          jawaban: um.jawaban || {},
          ujian: {
            id_ujian: um.id_ujian,
            judul: um.judul,
            mapel: um.mapel,
            jumlah_soal: um.soal.length,
            durasi: um.durasi,
            batas_kejadian: um.batas_kejadian,
            boleh_kembali: um.boleh_kembali
          },
          soal: sanitizeSoal(um.soal)
        };
      }

      case 'ujian_simpan_jawaban': {
        var uj = db.ujian[body.id_ujian];
        if (uj) {
          uj.jawaban = uj.jawaban || {};
          if (body.jawaban && typeof body.jawaban === 'object') {
            Object.keys(body.jawaban).forEach(function (k) {
              if (body.jawaban[k] === null) delete uj.jawaban[k];
              else uj.jawaban[k] = body.jawaban[k];
            });
          } else if (body.id_soal) {
            if (body.jawaban === null) delete uj.jawaban[body.id_soal];
            else uj.jawaban[body.id_soal] = body.jawaban;
          }
          uj.rev = (uj.rev || 1) + 1;
          saveDb(db);
        }
        return { ok: true, rev: uj ? uj.rev : Date.now(), server_ts: Date.now() };
      }

      case 'ujian_kejadian': {
        var uk = db.ujian[body.id_ujian];
        if (uk && Array.isArray(body.kejadian)) {
          uk.pelanggaran = Math.min(uk.batas_kejadian, (uk.pelanggaran || 0));
          saveDb(db);
        }
        return { ok: true, status: uk ? uk.status_siswa : 'berjalan', pelanggaran: uk ? (uk.pelanggaran || 0) : 0 };
      }

      case 'ujian_kirim': {
        var uK = db.ujian[body.id_ujian];
        if (!uK) return { ok: false, message: 'Ujian tidak ditemukan.' };
        if (body.jawaban && typeof body.jawaban === 'object') {
          uK.jawaban = Object.assign({}, uK.jawaban || {}, body.jawaban);
        }
        var totalSkor = 0;
        var lengkap = true;
        uK.soal.forEach(function (q) {
          var s = gradeQuestion(q, uK.jawaban[q.id]);
          if (s === null) lengkap = false;
          else totalSkor += s;
        });
        uK.status_siswa = lengkap ? 'dinilai' : 'selesai';
        uK.skor_total = totalSkor;
        uK.nilai = Math.round((totalSkor / (uK.total_bobot || 100)) * 100);
        uK.nilai_dirilis = true;
        saveDb(db);
        return { ok: true, status: uK.status_siswa, nilai: uK.nilai, skor_total: totalSkor, total_bobot: uK.total_bobot, lengkap: lengkap };
      }

      case 'ujian_hasil': {
        var uH = db.ujian[body.id_ujian];
        if (!uH) return { ok: false, message: 'Ujian tidak ditemukan.' };
        if (uH.status_siswa === 'belum' || uH.status_siswa === 'berjalan') {
          return { ok: true, tersedia: false, status: uH.status_siswa };
        }
        if (!uH.nilai_dirilis) {
          return { ok: true, tersedia: false, status: uH.status_siswa };
        }
        var total = 0;
        var full = true;
        var soalRv = uH.soal.map(function (q, i) {
          var jaw = (uH.jawaban || {})[q.id];
          var sm = (uH.skor_manual || {})[q.id];
          var sk = sm != null ? sm : gradeQuestion(q, jaw);
          if (sk === null) full = false;
          else total += sk;
          var item = {
            no: q.no || (i + 1),
            tipe: q.tipe,
            teks: q.teks,
            maks: q.bobot,
            skor: sk,
            jawaban: jaw !== undefined ? jaw : null,
            kunci: q.kunci,
            komentar: (uH.komentar || {})[q.id] || '',
            pembahasan: q.pembahasan || ''
          };
          if (q.opsi) item.opsi = clone(q.opsi);
          if (q.pernyataan) item.pernyataan = clone(q.pernyataan);
          return item;
        });
        var nilaiFinal = uH.nilai != null ? uH.nilai : Math.round((total / (uH.total_bobot || 100)) * 100);
        return {
          ok: true,
          tersedia: true,
          status: uH.status_siswa,
          nilai: nilaiFinal,
          skor_total: total,
          total_bobot: uH.total_bobot || 100,
          lengkap: full,
          soal: soalRv
        };
      }

      default:
        return { ok: true, demo: true };
    }
  }

  var origFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  window.fetch = function (url, opt) {
    var u = String(url || '');
    if (u.indexOf('script.google.com') >= 0) {
      var body = {};
      try {
        if (opt && typeof opt.body === 'string') body = JSON.parse(opt.body);
      } catch (_) {}
      var result = handleAction(body.action || '', body);
      return Promise.resolve({
        ok: true,
        status: 200,
        json: function () { return Promise.resolve(result); },
        text: function () { return Promise.resolve(JSON.stringify(result)); }
      });
    }
    return origFetch ? origFetch(url, opt) : Promise.reject(new Error('Offline demo'));
  };

  window.SisUjianDemoApi = { handle: handleAction, DB_KEY: DB_KEY, SES_KEY: SES_KEY };
})();
