'use strict';

/* ==========================================================================
 *  3. SISTEM CACHE PERSISTEN (SWR) & ENGINE API ANTI-BOTTLENECK
 * ======================================================================== */
const CacheStore = {
  _uid() {
    return (AppState.user && AppState.user.id_user) ? AppState.user.id_user : 'guest';
  },
  _key(name) {
    return `${STORAGE_PREFIX}${this._uid()}_${name}`;
  },
  get(name) {
    try {
      const raw = localStorage.getItem(this._key(name));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  },
  set(name, data) {
    try {
      localStorage.setItem(this._key(name), JSON.stringify({
        ts: Date.now(),
        data
      }));
    } catch (_) {
      // Bersihkan cache lama jika localStorage penuh
      this.pruneOld();
    }
  },
  remove(name) {
    try { localStorage.removeItem(this._key(name)); } catch (_) {}
  },
  pruneOld() {
    try {
      const keys = Object.keys(localStorage).filter(k => k.startsWith(STORAGE_PREFIX) && !k.endsWith('_session'));
      keys.slice(0, Math.ceil(keys.length / 2)).forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  },
  clearUserCache() {
    try {
      const prefix = `${STORAGE_PREFIX}${this._uid()}_`;
      Object.keys(localStorage)
        .filter(k => k.startsWith(prefix))
        .forEach(k => localStorage.removeItem(k));
    } catch (_) {}
  }
};

const ApiClient = {
  _inflight: new Map(),
  _activeCount: 0,
  _queue: [],
  MAX_CONCURRENT: 2,

  _enqueue(task) {
    return new Promise((resolve, reject) => {
      const run = () => {
        this._activeCount++;
        task()
          .then(resolve, reject)
          .finally(() => {
            this._activeCount--;
            if (this._queue.length > 0) {
              const next = this._queue.shift();
              next();
            }
          });
      };
      if (this._activeCount < this.MAX_CONCURRENT) run();
      else this._queue.push(run);
    });
  },

  async post(action, payload = {}, opts = {}) {
    const isWrite = !(action.startsWith('get_') || action.startsWith('daftar_') || action.startsWith('rekap_') ||
      action.startsWith('hasil_') || action.startsWith('statistik_') || action === 'ping' || action === 'detail_anak' ||
      action === 'get_detail_anak' || action === 'dasbor_kelas' || action === 'detail_berita');
    const rel = isWrite ? Busy.begin() : null;   // tombol yang ditekan diberi spinner; bar atas tidak ikut menyala (tidak dobel)
    const release = rel || (() => {});
    // Pekerjaan latar (prefetch, penyegaran beranda yang isinya sudah tampil) tidak menyalakan bar atas: cukup lencana Sinkronisasi.
    const quiet = !!(opts && opts.quiet) || (Busy._q && !isWrite) || !!rel;
    if (!quiet) Busy.track(1);
    try { return await this._post(action, payload, opts); }
    finally { if (!quiet) Busy.track(-1); release(); }
  },

  async _post(action, payload = {}, opts = {}) {
    const body = Object.assign({ action }, payload);
    if (AppState.token && !body.token) body.token = AppState.token;

    const isRead = action.startsWith('get_') || action.startsWith('daftar_') ||
                   action.startsWith('rekap_') || action.startsWith('hasil_') ||
                   action.startsWith('statistik_') || action === 'ping' || action === 'dasbor_kelas' || action === 'detail_berita';

    const dedupeKey = isRead ? `${action}:${JSON.stringify(body)}` : '';
    if (dedupeKey && this._inflight.has(dedupeKey)) {
      return this._inflight.get(dedupeKey);
    }

    const noExpire = action === 'login' || action === 'ganti_pin' || action === 'ping';
    const execFetch = async (attempt = 0) => {
      let json;
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(body),
          redirect: 'follow'
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        json = await res.json();
      } catch (err) {
        // Permintaan baca aman diulang sekali; permintaan tulis tidak diulang (hindari data ganda).
        if (isRead && attempt < 1) {
          await new Promise(r => setTimeout(r, 700));
          return execFetch(attempt + 1);
        }
        return { ok: false, error: 'network', message: 'Koneksi terganggu. Periksa internet Anda lalu coba lagi.' };
      }

      // Server sedang mengunci data sebentar (permintaan belum diproses) → aman diulang.
      if (json && (json.error === 'busy' || json.error === 'server_busy') && attempt < 3) {
        await new Promise(r => setTimeout(r, 450 * (attempt + 1)));
        return execFetch(attempt + 1);
      }
      if (json && json.error === 'unauthorized' && !noExpire) {
        handleSessionExpired();
      }
      if (json && json.error === 'wajib_ganti_pin') {
        AppState.wajibGantiPin = true;
        renderApp();
      }
      return json;
    };

    const promise = this._enqueue(() => execFetch())
      .finally(() => {
        if (dedupeKey) this._inflight.delete(dedupeKey);
      });

    if (dedupeKey) this._inflight.set(dedupeKey, promise);
    return promise;
  }
};

/* ==========================================================================
 *  4. STATE GLOBAL APLIKASI (SINGLE SOURCE OF TRUTH)
 * ======================================================================== */
const AppState = {
  token: '',
  user: null,
  wajibGantiPin: false,
  links: { mpi: '' },
  activeTab: 'beranda',
  syncing: false,

  // Data utama (beranda)
  beranda: null,

  // Sub-state halaman & filter
  selectedChildId: '',
  anakSubTab: 'kaih',       // 'biodata' | 'kaih' | 'gembira' | 'izin'
  selectedKaihWeekIdx: 0,
  detailAnak: null,         // Hasil get_detail_anak (berisi semua anak)
  detailError: false,       // true bila pemuatan detail anak gagal
  detailLoading: false,     // true selama get_detail_anak berjalan
  loadErr: {},              // kegagalan muat per modul (beranda/dokumen/galeri/laporan)
  dasbor: null,             // hasil dasbor_kelas (guru: 1 kelas, admin: seluruh kelas)
  dasborKelas: '',          // kelas terpilih (guru dengan banyak kelas)

  selectedHariJadwal: '',
  selectedKelasJadwal: '',

  infoSubTab: 'pengumuman', // 'pengumuman' | 'notifikasi'

  dokumenData: null,        // { v, items, kategori_daftar }
  dokumenKategori: '',
  dokumenSearch: '',

  galeriData: null,         // { items, total, album_daftar }
  galeriAlbumData: null, galIdx: 0,
  galeriAlbum: '',
  galeriKelola: false,
  beritaData: null,         // { items, total, kategori_daftar }
  beritaKategori: '',

  laporanData: null,        // { items, ringkasan, kategori_bsan }
  laporanFilterStatus: '',

  skmForm: null,            // Hasil get_skm
  skmHasil: null,           // Hasil hasil_skm
  skmSubTab: 'isi',         // 'isi' | 'hasil'
  skmAnswers: {},
  skmSaran: '',
  skmStep: 0,               // indeks bagian survei yang sedang diisi
  skmSelectedPeriode: '',

  // State Operasional Guru / Admin
  guruSubTab: 'presensi',   // 'presensi' | 'rekap' | 'izin' | 'biodata' | 'koreksi' | 'akun'
  selectedKelasOps: '',
  presensiTanggal: todayIso(),
  presensiData: null,
  presensiDraft: {},        // { [id_siswa]: { status, keterangan } }
  rekapBulan: currentMonthIso(),
  rekapData: null,
  siswaData: null,
  siswaSearch: '',
  usersData: null,
  usersSearch: '',
  izinFilter: 'MENUNGGU',

  agendaBulan: currentMonthIso(), agendaData: null, agendaSel: '', agendaKategori: '', agendaKelola: false, agendaFocus: '',
  ujianData: null, _ujianBusy: false, _ujianTok: null, belajarData: {}, belajarErr: {}, belajarKelas: '', belajarMapel: '', belajarQ: '', belajarLimit: 24, _belajarBusy: {}, _belajarList: [],
  biodataData: null, biodataErr: false,
  koreksiData: null, koreksiFilter: 'BARU', koreksiMenunggu: 0, koreksiErr: false
};
