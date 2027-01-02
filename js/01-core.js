'use strict';

/* ==========================================================================
 *  1. KONFIGURASI & KONSTANTA APLIKASI
 * ======================================================================== */
const API_URL = 'https://script.google.com/macros/s/AKfycbxLtaTJ6lnYi6sDyLkhAUg90QWj5LW_w3n6d3rMS7FwKAuh7WPGOYeABaTSY4cVy_ggLw/exec';
const STORAGE_PREFIX = (window.SIS_DEMO_MODE ? 'sis_demo_v1_' : 'sis_sdn1godegan_v52_');

const ROLE_META = Object.freeze({
  ortu:  { label: 'Orang Tua / Wali', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'ph-users-three' },
  siswa: { label: 'Siswa', badge: 'bg-sky-50 text-sky-700 border-sky-200', icon: 'ph-student' },
  guru:  { label: 'Guru / Wali Kelas', badge: 'bg-amber-50 text-amber-700 border-amber-200', icon: 'ph-chalkboard-teacher' },
  admin: { label: 'Administrator', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: 'ph-shield-check' }
});

const PRESENSI_META = Object.freeze({
  H: { label: 'Hadir', short: 'H', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300', active: 'bg-emerald-600 text-white border-emerald-600' },
  S: { label: 'Sakit', short: 'S', cls: 'bg-amber-100 text-amber-800 border-amber-300', active: 'bg-amber-500 text-white border-amber-500' },
  I: { label: 'Izin',  short: 'I', cls: 'bg-sky-100 text-sky-800 border-sky-300', active: 'bg-sky-600 text-white border-sky-600' },
  A: { label: 'Alpa',  short: 'A', cls: 'bg-rose-100 text-rose-800 border-rose-300', active: 'bg-rose-600 text-white border-rose-600' }
});

const STATUS_IZIN_META = Object.freeze({
  MENUNGGU:   { label: 'Menunggu Verifikasi', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  DITERIMA:   { label: 'Diterima', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DITOLAK:    { label: 'Ditolak', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  DIBATALKAN: { label: 'Dibatalkan', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
});

const STATUS_LAPORAN_META = Object.freeze({
  BARU:       { label: 'Baru Masuk', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  DIPROSES:   { label: 'Sedang Diproses', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  SELESAI:    { label: 'Selesai Ditangani', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DIBATALKAN: { label: 'Dibatalkan', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
});

const HARI_LIST = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const KATEGORI_INFO_LIST = ['Pengumuman', 'Agenda', 'Edaran', 'Penting'];
const KATEGORI_DOK_LIST = [
  'Surat Edaran', 'Formulir', 'Kalender & Jadwal', 'Panduan',
  'Materi Belajar', 'Laporan & Dokumen Resmi', 'Lainnya'
];
const KATEGORI_BSAN_LIST = [
  'Keamanan Fisik & Sarpras',
  'Kenyamanan Psikologis & Perundungan',
  'Keamanan Digital',
  'Layanan & Pembelajaran',
  'Saran & Apresiasi'
];

/* ==========================================================================
 *  2. UTILITAS KEAMANAN, FORMATTER & KOMPRESI GAMBAR
 * ======================================================================== */
const esc = (str) => {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

/** Literal string JS aman untuk dipakai di dalam atribut on*="..." (mencegah XSS lewat tanda kutip). */
/** Hanya tautan yang diizinkan (Rumah MPI). Gembira & 7KAIH sengaja tidak ditautkan dari aplikasi ini. */
const onlyLinks = (l) => ({ mpi: (l && l.mpi) || '' });

/* ==========================================================================
 *  SPLASH (layer 1) & PWA (pemasangan, service worker)
 * ======================================================================== */
const Splash = {
  MIN_MS: 2800, MIN_MS_KEMBALI: 1000, _done: false,
  /* Pengguna yang sudah masuk (data tampil dari cache) cukup melihat logo sebentar; layar masuk/pertama kali tetap lebih lama agar logo terbaca. */
  minMs() { try { return AppState && AppState.token ? this.MIN_MS_KEMBALI : this.MIN_MS; } catch (_) { return this.MIN_MS; } },
  done() {
    if (this._done) return; this._done = true;
    const el = document.getElementById('splash');
    if (!el) return;
    const wait = Math.max(0, this.minMs() - (window.performance && performance.now ? performance.now() : this.minMs()));
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 500); }, wait);
  }
};
setTimeout(() => Splash.done(), 8000);   // pengaman: splash tidak boleh menutup aplikasi selamanya

/* ---- Lencana (badge) di ikon aplikasi: jumlah notifikasi + pengumuman belum dibaca ---- */
const Badge = {
  _last: null,
  set(n) {
    n = Math.max(0, parseInt(n, 10) || 0);
    if (n === this._last) return; this._last = n;
    try { if (n > 0 && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {}); else if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); } catch (_) {}
    try { if (window.caches) caches.open('sis-badge').then(c => c.put('n', new Response(String(n)))).catch(() => {}); } catch (_) {}
  },
  sync() {
    const b = AppState.beranda;
    this.set(AppState.token && b ? (b.belum_dibaca || 0) + (b.info_belum_dibaca || 0) : 0);
  }
};

/* ---- Ketuk notifikasi push -> langsung ke berita / pengumuman / daftar notifikasi ---- */
const Notif = {
  pending: null,
  fromUrl() {
    try {
      const u = new URL(location.href); const v = u.searchParams.get('n');
      if (!v) return;
      const i = v.indexOf('~');
      this.pending = { src: (i < 0 ? v : v.slice(0, i)).toUpperCase().slice(0, 40), ref: i < 0 ? '' : v.slice(i + 1).slice(0, 80) };
      u.searchParams.delete('n');
      history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    } catch (_) {}
  },
  set(d) {
    if (!d) return;
    this.pending = { src: String(d.sumber || '').toUpperCase().slice(0, 40), ref: String(d.ref_id || '').slice(0, 80) };
  },
  proses() {
    const p = this.pending;
    if (!p || !AppState.token || !AppState.user || AppState.wajibGantiPin) return;
    this.pending = null;
    const b = AppState.beranda || {};
    if (p.src === 'BERITA' && p.ref) { openBeritaDetail(p.ref); return; }
    if (p.src === 'INFO_SEKOLAH' && p.ref) {
      switchTab('info', { infoSubTab: 'pengumuman' });
      if ((b.info || []).some(i => i.id_info === p.ref)) openInfoDetailModal(p.ref);
      return;
    }
    if (p.src === 'AGENDA') { AppState.agendaFocus = p.ref; switchTab('agenda', { force: true }); return; }
    if (p.src === 'KOREKSI_DATA') {
      if (isStaff()) switchTab('operasional', { guruSubTab: 'koreksi' }); else switchTab('anak', { anakSubTab: 'biodata' });
      return;
    }
    if (p.src === 'IZIN_SISWA') {
      if (isStaff()) switchTab('operasional', { guruSubTab: 'izin' }); else switchTab('anak', { anakSubTab: 'presensi' });
      return;
    }
    if (p.src === 'PERSURATAN') { switchTab('persuratan'); return; }
    if (p.src === 'DOKUMEN') { switchTab('dokumen'); return; }
    if (p.src === 'KARYA') { switchTab('karya'); return; }
    if (p.src === 'GALERI') { switchTab('galeri'); return; }
    if (p.src === 'LAPORAN_BSAN') { switchTab('laporan'); return; }
    switchTab('info', { infoSubTab: 'notifikasi' });
  }
};
Notif.fromUrl();

const Pwa = {
  _evt: null,
  standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; },
  isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  isInApp() { return /WhatsApp|FBAN|FBAV|Instagram|Line|Twitter/i.test(navigator.userAgent || ''); },
  init() {
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this._evt = e; refreshPwaUi(); });
    window.addEventListener('appinstalled', () => { this._evt = null; refreshPwaUi(); showToast('Aplikasi terpasang di layar utama.', 'success'); });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => { navigator.serviceWorker.register('OneSignalSDKWorker.js').catch(() => {}); });
    }
  },
  state() { return this.standalone() ? 'installed' : this._evt ? 'prompt' : this.isIos() ? 'ios' : 'none'; },
  async install() {
    if (!this._evt) {
      if (this.isIos()) this.showIosGuide();
      return;
    }
    this._evt.prompt();
    try { await this._evt.userChoice; } catch (_) {}
    this._evt = null; refreshPwaUi();
  },
  showIosGuide() {
    const old = document.getElementById('ios-install-guide');
    if (old) old.remove();
    const warn = this.isInApp()
      ? '<div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:#fef3c7;color:#92400e;font-size:12px;font-weight:600">Tautan terbuka di dalam aplikasi lain. Ketuk ikon kompas/browser agar terbuka di <b>Safari</b> dulu.</div>'
      : '';
    const el = document.createElement('div');
    el.id = 'ios-install-guide';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center;padding:16px;';
    el.innerHTML = `<div style="width:100%;max-width:420px;background:#fff;color:#0f172a;border-radius:20px;padding:18px 18px 16px;box-shadow:0 20px 45px rgba(0,0,0,.28);font-family:inherit">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
        <div style="font-size:15px;font-weight:800">Cara Pasang di iPhone / iPad</div>
        <button type="button" id="ios-guide-close" aria-label="Tutup" style="width:32px;height:32px;border:none;border-radius:999px;background:#f1f5f9;color:#334155;font-size:18px;font-weight:700;cursor:pointer">&times;</button>
      </div>
      ${warn}
      <ol style="margin:0 0 14px 18px;padding:0;font-size:13px;line-height:1.55;color:#334155">
        <li style="margin-bottom:6px">Pastikan halaman dibuka lewat browser <b>Safari</b>.</li>
        <li style="margin-bottom:6px">Ketuk ikon <b>Bagikan (Share)</b> &mdash; kotak dengan panah ke atas di bagian bawah layar Safari.</li>
        <li>Gulir ke bawah, pilih <b>Tambah ke Layar Utama</b> (<i>Add to Home Screen</i>), lalu ketuk <b>Tambah</b>.</li>
      </ol>
      <button type="button" id="ios-guide-ok" style="width:100%;padding:11px;border:none;border-radius:12px;background:#15803d;color:#fff;font-size:13px;font-weight:700;cursor:pointer">Mengerti</button>
    </div>`;
    const close = () => el.remove();
    el.addEventListener('click', (ev) => { if (ev.target === el) close(); });
    document.body.appendChild(el);
    document.getElementById('ios-guide-close').addEventListener('click', close);
    document.getElementById('ios-guide-ok').addEventListener('click', close);
  }
};
function pwaRowHtml() {
  const st = Pwa.state();
  if (st === 'installed' || st === 'none') return '<div id="pwa-row" class="hidden" aria-hidden="true"></div>';
  const info = st === 'prompt'
    ? 'Pasang di layar utama agar lebih cepat dibuka tanpa mengetik alamat.'
    : 'Di iPhone/iPad, ketuk Cara Pasang untuk panduan 3 langkah lewat Safari.';
  const btn = st === 'prompt'
    ? `<button type="button" onclick="Pwa.install()" data-nobusy class="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 bg-brand-700 hover:bg-brand-800 text-white shadow-sm cursor-pointer">Pasang</button>`
    : `<button type="button" onclick="Pwa.showIosGuide()" data-nobusy class="px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 bg-brand-700 hover:bg-brand-800 text-white shadow-sm cursor-pointer">Cara Pasang</button>`;
  return `<div id="pwa-row" class="mt-4 flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60">
    <i class="ph-fill ph-download-simple text-xl text-brand-700 shrink-0"></i>
    <div class="min-w-0 flex-1">
      <div class="text-xs font-bold text-slate-800 dark:text-slate-100">Pasang aplikasi</div>
      <div class="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">${info}</div>
    </div>
    ${btn}
  </div>`;
}
function refreshPwaUi() {
  const el = document.getElementById('pwa-row');
  if (el) {
    const t = document.createElement('div');
    t.innerHTML = pwaRowHtml();
    if (t.firstElementChild) el.replaceWith(t.firstElementChild);
  }
}

/* ==========================================================================
 *  TEMA (TERANG / GELAP / OTOMATIS)
 * ======================================================================== */
const Theme = {
  KEY: 'sis_theme',
  mode() { try { return localStorage.getItem(this.KEY) || 'auto'; } catch (_) { return 'auto'; } },
  isDark() {
    const m = this.mode();
    return m === 'dark' || (m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  },
  apply() {
    const d = this.isDark();
    document.documentElement.classList.toggle('dark', d);
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', d ? '#0b1220' : '#0b4f6c');
  },
  set(mode) {
    try { localStorage.setItem(this.KEY, mode); } catch (_) {}
    this.apply();
  },
  toggle() { this.set(this.isDark() ? 'light' : 'dark'); refreshThemeUi(); },
  init() {
    this.apply();
    try {
      const mq = matchMedia('(prefers-color-scheme: dark)');
      const fn = () => { if (this.mode() === 'auto') { this.apply(); refreshThemeUi(); } };
      mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn);
    } catch (_) {}
  }
};
function refreshThemeUi() {
  document.querySelectorAll('[data-theme-icon]').forEach(el => {
    el.className = (Theme.isDark() ? 'ph-fill ph-sun' : 'ph-fill ph-moon') + ' text-lg';
  });
  document.querySelectorAll('[data-theme-opt]').forEach(el => {
    const on = el.getAttribute('data-theme-opt') === Theme.mode();
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.classList.toggle('bg-brand-700', on);
    el.classList.toggle('text-white', on);
    el.classList.toggle('text-slate-600', !on);
  });
}
function themeButtonHtml(extra = '') {
  return `<button type="button" onclick="Theme.toggle()" aria-label="Ganti tema terang/gelap" title="Ganti tema"
    class="${extra} w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition">
    <i data-theme-icon class="${Theme.isDark() ? 'ph-fill ph-sun' : 'ph-fill ph-moon'} text-lg"></i></button>`;
}

/* ==========================================================================
 *  NOTIFIKASI PUSH (OneSignal Web SDK v16) — App ID diambil dari sheet Konfigurasi via `ping`
 * ======================================================================== */
const Push = {
  CFG_KEY: 'push_cfg',
  sdk: null, _init: null, appId: '', lastError: '',
  supported() { return typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window; },
  isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); },
  standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; },
  perm() { try { return Notification.permission; } catch (_) { return 'default'; } },
  _basePath() { return location.pathname.replace(/[^/]*$/, ''); },
  _synced(v) {
    const k = `sis_push_${(AppState.user && AppState.user.id_user) || ''}`;
    try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (_) {}
    return '';
  },
  /** App ID dari Konfigurasi (di-cache 7 hari agar hemat kuota). */
  async configure() {
    if (this.appId) return this.appId;
    const c = CacheStore.get(this.CFG_KEY);
    if (c && c.data && c.data.app_id !== undefined && (Date.now() - (c.ts || 0)) < 7 * 864e5) { this.appId = c.data.app_id; return this.appId; }
    const res = await ApiClient.post('ping', {});
    this.appId = (res && res.ok && res.onesignal_app_id) ? String(res.onesignal_app_id).trim() : '';
    if (res && res.ok) CacheStore.set(this.CFG_KEY, { app_id: this.appId });
    return this.appId;
  },
  /** 'unsupported' | 'ios-install' | 'unconfigured' | 'blocked' | 'off' | 'on' */
  async status() {
    if (!this.supported()) return (this.isIos() && !this.standalone()) ? 'ios-install' : 'unsupported';
    const id = await this.configure();
    if (!id) return 'unconfigured';
    if (this.perm() === 'denied') return 'blocked';
    if (this.perm() === 'granted' && this.sdk) {
      try { if (this.sdk.User.PushSubscription.optedIn) return 'on'; } catch (_) {}
      return 'off';
    }
    if (this.perm() === 'granted') return this._synced() ? 'on' : 'off';
    return 'off';
  },
  /** Muat SDK (sekali saja). Hanya dipanggil bila pengguna sudah/akan mengaktifkan notifikasi. */
  init() {
    if (this._init) return this._init;
    this._init = new Promise(async (resolve) => {
      try {
        const id = await this.configure();
        if (!id || !this.supported()) return resolve(null);
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        window.OneSignalDeferred.push(async (OneSignal) => {
          try {
            await OneSignal.init({
              appId: id,
              serviceWorkerPath: this._basePath() + 'OneSignalSDKWorker.js',
              serviceWorkerParam: { scope: this._basePath() },
              notifyButton: { enable: false },
              allowLocalhostAsSecureOrigin: true
            });
            this.sdk = OneSignal;
            try { OneSignal.User.PushSubscription.addEventListener('change', () => this.sync()); } catch (_) {}
            try { OneSignal.Notifications.addEventListener('click', (e) => { Notif.set(e && e.notification && e.notification.additionalData); Notif.proses(); }); } catch (_) {}
            resolve(OneSignal);
          } catch (e) { this.lastError = 'Gagal memulai OneSignal: ' + ((e && e.message) || e) + ' (cek Site URL di dashboard OneSignal harus sama dengan alamat GitHub Pages)'; resolve(null); }
        });
        const sc = document.createElement('script');
        sc.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
        sc.defer = true;
        sc.onerror = () => { this.lastError = 'Skrip OneSignal tidak bisa dimuat (koneksi atau pemblokir iklan).'; resolve(null); };
        document.head.appendChild(sc);
        setTimeout(() => { if (!this.sdk && !this.lastError) this.lastError = 'OneSignal terlalu lama merespons.'; resolve(null); }, 15000);
      } catch (_) { resolve(null); }
    });
    return this._init;
  },
  _syncing: null,
  /** Simpan subscription id perangkat ini ke akun (idempoten; hanya bila berubah, kunci in-flight). */
  async sync() {
    if (!AppState.token || !this.sdk) return false;
    let id = '';
    try { id = this.sdk.User.PushSubscription.id || ''; } catch (_) {}
    if (!id || id === this._synced()) return !!id;
    if (this._syncing) return this._syncing;
    this._syncing = (async () => {
      try {
        const res = await ApiClient.post('simpan_token_push', { onesignal_id: id });
        if (res && res.ok) { this._synced(id); return true; }
        return false;
      } finally {
        this._syncing = null;
      }
    })();
    return this._syncing;
  },
  currentId() { try { return (this.sdk && this.sdk.User.PushSubscription.id) || this._synced() || ''; } catch (_) { return this._synced() || ''; } },
  /** Dipanggil dari tombol (butuh gestur pengguna agar izin dapat diminta). */
  async enable() {
    const sdk = await this.init();
    if (!sdk) throw new Error(this.lastError || 'Layanan notifikasi belum dapat dimuat. Periksa koneksi lalu coba lagi.');
    await sdk.Notifications.requestPermission();
    if (this.perm() !== 'granted') throw new Error('Izin notifikasi tidak diberikan. Ubah di Pengaturan HP → Aplikasi → izin Notifikasi.');
    try { await sdk.User.PushSubscription.optIn(); } catch (_) {}
    for (let i = 0; i < 20 && !this.currentId(); i++) await new Promise(r => setTimeout(r, 400));
    if (!(await this.sync())) throw new Error(this.currentId() ? 'Perangkat belum tersimpan di server. Periksa koneksi lalu coba lagi.' : 'OneSignal belum memberi ID perangkat. Pastikan Site URL di OneSignal sama dengan alamat aplikasi, lalu coba lagi.');
    try { localStorage.removeItem('sis_push_dismiss'); } catch (_) {}
    return true;
  },
  async disable() {
    const sdk = await this.init();
    if (sdk) { try { await sdk.User.PushSubscription.optOut(); } catch (_) {} }
  },
  /** Setelah login/boot: bila izin sudah diberikan sebelumnya, pastikan perangkat tercatat. */
  async resume() {
    if (!this.supported() || this.perm() !== 'granted') return;
    const sdk = await this.init();
    if (sdk) await this.sync();
  },
  dismissed() { try { return localStorage.getItem('sis_push_dismiss') === '1'; } catch (_) { return false; } },
  dismiss() { try { localStorage.setItem('sis_push_dismiss', '1'); } catch (_) {} renderApp(); }
};

async function aktifkanPush(btn) {
  const box = document.getElementById('push-status');
  try {
    await Push.enable();
    showToast('Notifikasi aktif di perangkat ini.', 'success');
  } catch (err) {
    showToast(err.message, 'error', 5000);
  }
  renderApp();
  if (document.getElementById('push-status')) renderPushSetting();
}
async function kirimTesPush(btn) {
  if (btn) { btn.disabled = true; btn.classList.add('opacity-60'); }
  try {
    if (Push.currentId()) await Push.sync();
    const res = await ApiClient.post('tes_push', {});
    if (res && res.ok) showToast(res.message || 'Notifikasi uji dikirim.', 'success', 6000);
    else showToast((res && res.message) || 'Gagal mengirim notifikasi uji.', 'error', 7000);
  } catch (e) { showToast('Gagal mengirim notifikasi uji.', 'error'); }
  if (btn) { btn.disabled = false; btn.classList.remove('opacity-60'); }
}
async function matikanPush() {
  await Push.disable();
  showToast('Notifikasi dimatikan di perangkat ini.', 'info');
  if (document.getElementById('push-status')) renderPushSetting();
}
async function renderPushSetting() {
  const el = document.getElementById('push-status');
  if (!el) return;
  const st = await Push.status();
  const row = (icon, title, sub, btnHtml) => `<div class="flex items-center gap-3"><i class="ph-fill ${icon} text-xl text-brand-700 shrink-0"></i><div class="min-w-0 flex-1"><div class="text-xs font-bold text-slate-800">${title}</div><div class="text-[11px] text-slate-500">${sub}</div></div>${btnHtml || ''}</div>`;
  const b = (js, label, cls = 'bg-brand-700 hover:bg-brand-800 text-white') => `<button type="button" onclick="${js}" class="px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${cls}">${label}</button>`;
  const sw = (on, js, lbl) => `<button type="button" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${lbl}" onclick="${js}" class="sis-switch ${on ? 'on' : ''}"></button>`;
  el.innerHTML = ({
    on: row('ph-bell-ringing', 'Notifikasi aktif', 'Menerima pengumuman & kabar sekolah.', sw(true, 'matikanPush()', 'Matikan notifikasi')) + `<div class="mt-2 pl-8"><button type="button" id="btn-tes-push" onclick="kirimTesPush(this)" class="text-xs font-bold text-brand-700 hover:opacity-80 inline-flex items-center gap-1"><i class="ph-bold ph-paper-plane-tilt"></i> Kirim notifikasi uji</button></div>`,
    off: row('ph-bell-slash', 'Notifikasi belum aktif', 'Aktifkan agar tidak ketinggalan info sekolah.', sw(false, 'aktifkanPush()', 'Aktifkan notifikasi')),
    blocked: row('ph-bell-slash', 'Notifikasi diblokir', 'Buka pengaturan situs di browser, ubah Notifikasi menjadi Izinkan.'),
    'ios-install': row('ph-device-mobile', 'Pasang ke Layar Utama dulu', 'Di iPhone/iPad: tombol Bagikan → "Tambah ke Layar Utama", lalu buka dari ikon aplikasi.'),
    unsupported: row('ph-prohibit', 'Browser belum mendukung', 'Gunakan Chrome/Edge/Safari versi terbaru.'),
    unconfigured: row('ph-gear', 'Belum disiapkan sekolah', 'Admin perlu mengisi ONESIGNAL_APP_ID di sheet Konfigurasi.')
  })[st] || '';
}

/** Banner ajakan di beranda (hanya bila bisa & belum aktif). */
function renderPushBanner() {
  if (!Push.supported() || Push.perm() !== 'default' || Push.dismissed() || !Push.appId) return '';
  return `<div class="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3 shadow-sm">
    <div class="w-10 h-10 rounded-xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0"><i class="ph-fill ph-bell-ringing text-xl"></i></div>
    <div class="min-w-0 flex-1"><div class="text-sm font-bold text-slate-900">Aktifkan notifikasi</div><div class="text-[11px] text-slate-500">Dapatkan kabar sekolah langsung di HP, tanpa membuka aplikasi.</div></div>
    <button type="button" onclick="aktifkanPush()" class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0">Aktifkan</button>
    <button type="button" onclick="Push.dismiss()" data-nobusy aria-label="Tutup" class="w-8 h-8 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"><i class="ph ph-x"></i></button>
  </div>`;
}

/* ==========================================================================
 *  INDIKATOR LOADING: progress bar atas, spinner tombol, skeleton
 * ======================================================================== */
const Busy = {
  _n: 0, _timer: null, _last: { el: null, t: 0 }, _q: false,
  /** Jalankan fn (bagian sinkronnya) sebagai pekerjaan latar: permintaan yang dimulai di dalamnya tidak menyalakan bar atas. */
  quiet(fn) { this._q = true; try { return fn(); } finally { this._q = false; } },
  track(delta) {
    this._n = Math.max(0, this._n + delta);
    const bar = document.getElementById('topbar');
    if (!bar) return;
    if (this._n > 0) {
      if (!this._timer && !bar.classList.contains('on')) this._timer = setTimeout(() => { this._timer = null; if (this._n > 0) bar.classList.add('on'); }, 350);
    } else {
      if (this._timer) { clearTimeout(this._timer); this._timer = null; }
      bar.classList.remove('on');
    }
  },
  /** Tombol yang baru saja ditekan → diberi spinner sampai permintaan tulis selesai. */
  begin() {
    const { el, t } = this._last;
    if (!el || !el.isConnected || Date.now() - t > 1500 || el.disabled || el.dataset.origHtml || el.classList.contains('is-busy') || el.hasAttribute('data-nobusy')) return null;
    el.classList.add('is-busy');
    return () => { el.classList.remove('is-busy'); };
  },
  init() {
    const mark = (e) => {
      const b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (b) this._last = { el: b, t: Date.now() };
    };
    document.addEventListener('click', mark, true);
    document.addEventListener('submit', (e) => { if (e.submitter) this._last = { el: e.submitter, t: Date.now() }; }, true);
    const net = () => {
      const el = document.getElementById('net-banner');
      if (el) el.classList.toggle('hidden', navigator.onLine !== false);
    };
    window.addEventListener('online', net); window.addEventListener('offline', net); net();
  }
};

const Skel = {
  line(w = 'w-full', h = 'h-3') { return `<div class="skel ${w} ${h}"></div>`; },
  card(inner = '') { return `<div class="bg-white rounded-3xl border border-slate-200 p-5 space-y-3" role="status" aria-busy="true">${inner}</div>`; },
  /** Daftar kartu generik (judul + 2 baris) */
  list(n = 3) {
    return Array.from({ length: n }, () => this.card(`${this.line('w-1/3', 'h-4')}${this.line()}${this.line('w-4/5')}`)).join('');
  },
  /** Halaman penuh dengan judul + daftar */
  page(n = 3, label = 'Memuat…') {
    return `<div class="space-y-4" role="status" aria-live="polite" aria-label="${esc(label)}">
      <div class="space-y-2">${this.line('w-56', 'h-5')}${this.line('w-72 max-w-full', 'h-3')}</div>
      ${this.list(n)}
    </div>`;
  },
  grid(n = 6) {
    return `<div class="grid grid-cols-2 sm:grid-cols-3 gap-3" role="status" aria-live="polite">${Array.from({ length: n }, () => '<div class="skel h-36 rounded-2xl"></div>').join('')}</div>`;
  },
  beranda() {
    return `<div class="space-y-5" role="status" aria-live="polite" aria-label="Memuat beranda">
      <div class="skel h-36 rounded-3xl"></div>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4"><div class="lg:col-span-2 space-y-4">${this.list(2)}</div><div>${this.list(1)}</div></div>
    </div>`;
  },
  fail(retryJs, text = 'Data belum dapat dimuat.') {
    return `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center">
      <i class="ph ph-cloud-slash text-4xl text-slate-400"></i>
      <p class="text-sm font-bold text-slate-900 mt-2">${esc(text)}</p>
      <p class="text-xs text-slate-500 mt-1">Periksa koneksi internet Anda lalu coba lagi.</p>
      <button type="button" onclick="${retryJs}" class="mt-4 px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  }
};

/** Label sasaran kelas untuk pengumuman/dokumen: SEMUA menjadi "Seluruh sekolah". */
function sasaranLabel(k) { return !k || ['SEMUA', 'ALL'].includes(String(k).toUpperCase()) ? 'Seluruh sekolah' : 'Kelas ' + k; }

const ja = (v) => esc(JSON.stringify(String(v == null ? '' : v)));

const safeHref = (url) => {
  const u = String(url || '').trim();
  if (window.SIS_DEMO_MODE && /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(u)) return u;
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
};

function namaHariIni(isoDate) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  if (!isoDate) return days[new Date().getDay()];
  const [y, m, d] = isoDate.split('-').map(Number);
  return days[new Date(y, m - 1, d).getDay()];
}

function formatTanggalId(isoDate) {
  if (!isoDate) return '-';
  const clean = String(isoDate).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return isoDate;
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const [y, m, d] = clean.split('-').map(Number);
  return `${d} ${bulan[m - 1] || m} ${y}`;
}

function todayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function currentMonthIso() {
  return todayIso().slice(0, 7);
}

function getInitials(name) {
  const clean = String(name || 'U').replace(/\([^)]*\)/g, ' ').replace(/[^A-Za-zÀ-ÿ\s]+/g, ' ').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/* Kompresi gambar otomatis di sisi klien agar unggahan ringan & cepat */
function compressImageFile(file, maxDim = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih bukan gambar.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

/* Debounce ringan untuk input pencarian agar tidak merender ulang tiap 1 ketukan. */
const _sisDebounceTimers = {};
function sisDebounce(key, fn, ms = 200) {
  if (_sisDebounceTimers[key]) clearTimeout(_sisDebounceTimers[key]);
  _sisDebounceTimers[key] = setTimeout(() => { delete _sisDebounceTimers[key]; fn(); }, ms);
}
function sisCancelDebounces() {
  Object.keys(_sisDebounceTimers).forEach(k => {
    clearTimeout(_sisDebounceTimers[k]);
    delete _sisDebounceTimers[k];
  });
}
function sisGoBack(curTab) {
  const prev = AppState._prevTab;
  switchTab(prev && prev !== curTab ? prev : 'menu');
}
function sisBackBtn(curTab, label = 'Kembali') {
  return `<button type="button" onclick="sisGoBack(${ja(curTab)})" data-nobusy aria-label="${esc(label)}" class="sis-back-btn shrink-0">${sisIcon('i-back', 20)}</button>`;
}
