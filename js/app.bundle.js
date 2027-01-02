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

/* Pengukur kinerja ringan: sampel waktu respons dikirim berkala ke Log_Kinerja (sunyi, tanpa loader). */
const Perf = {
  buf: [],
  _on: null,
  _timer: 0,
  enabled() {
    if (this._on !== null) return this._on;
    const u = AppState && AppState.user;
    if (!u || !u.peran) return false;               // tunda sampai peran diketahui
    const p = String(u.peran).toLowerCase();
    this._on = (p === 'guru' || p === 'admin') ? true : Math.random() < 0.1;
    return this._on;
  },
  rec(action, ms, json) {
    try {
      if (!action || action === 'catat_kinerja' || action === 'ping') return;
      if (!json || typeof json._ms !== 'number' || !this.enabled()) return;
      this.buf.push({ a: action, t: Math.round(ms), s: json._ms, c: json._cold ? 1 : 0 });
      if (this.buf.length > 60) this.buf.splice(0, this.buf.length - 60);
      if (this.buf.length >= 30) this.flush();
      else if (!this._timer) this._timer = setTimeout(() => { this._timer = 0; this.flush(); }, 300000);
    } catch (_) {}
  },
  flush() {
    try {
      if (this._timer) { clearTimeout(this._timer); this._timer = 0; }
      if (window.SIS_DEMO_MODE || !this.buf.length || !AppState.token) return;
      const s = this.buf.splice(0, 30);
      fetch(API_URL, {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'catat_kinerja', token: AppState.token, s }),
        redirect: 'follow'
      }).then(r => r.json()).then(j => { if (j && j.off) { this._on = false; this.buf = []; } }).catch(() => {});
    } catch (_) {}
  },
  reset() { this.buf = []; this._on = null; }
};

/* Pembacaan yang boleh digabung ke satu permintaan `multi` (biaya tetap ±1,5 dtk per permintaan Apps Script dibayar sekali). */
const BATCHABLE = new Set(['get_beranda', 'detail_anak', 'get_galeri', 'get_berita', 'get_karya', 'get_agenda', 'get_laporan', 'get_dokumen',
  'get_presensi', 'get_riwayat_presensi_anak', 'get_biodata_anak', 'get_koreksi', 'dasbor_kelas', 'daftar_siswa']);

const ApiClient = {
  _bp: [],            // antrean batch: { action, payload, opts, resolve }
  _bt: 0,
  _inflight: new Map(),
  _activeCount: 0,
  _queue: [],
  clearPending() {
    if (this._bt) { clearTimeout(this._bt); this._bt = null; }
    this._bp = [];
    this._queue = [];
  },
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
    if (window.SIS_DEMO_MODE && window.SisDemoApi && typeof window.SisDemoApi.handle === 'function') {
      return window.SisDemoApi.handle(action, payload, opts);
    }
    const isWrite = !(action.startsWith('get_') || action.startsWith('daftar_') || action.startsWith('rekap_') ||
      action.startsWith('hasil_') || action.startsWith('statistik_') || action === 'ping' || action === 'detail_anak' ||
      action === 'get_detail_anak' || action === 'dasbor_kelas' || action === 'detail_berita' || action === 'multi');
    const rel = isWrite ? Busy.begin() : null;   // tombol yang ditekan diberi spinner; bar atas tidak ikut menyala (tidak dobel)
    const release = rel || (() => {});
    // Pekerjaan latar (prefetch, penyegaran beranda yang isinya sudah tampil) tidak menyalakan bar atas: cukup lencana Sinkronisasi.
    const quiet = !!(opts && opts.quiet) || (Busy._q && !isWrite) || !!rel;
    if (!quiet) Busy.track(1);
    try { return await this._post(action, payload, opts); }
    finally { if (!quiet) Busy.track(-1); release(); }
  },

  /** Masuk antrean batch; semua pembacaan yang tiba dalam ±60 ms dikirim sebagai satu `multi`. */
  _batchAdd(action, body) {
    return new Promise((resolve) => {
      this._bp.push({ action, body, resolve });
      if (this._bp.length >= 10) { this._batchFlush(); return; }
      if (!this._bt) this._bt = setTimeout(() => this._batchFlush(), 60);
    });
  },

  async _batchFlush() {
    if (this._bt) { clearTimeout(this._bt); this._bt = 0; }
    const lot = this._bp.splice(0, 10);
    if (!lot.length) return;
    const sendiri = (it) => this._post(it.action, (() => { const b = Object.assign({}, it.body); delete b.action; return b; })(), { nobatch: true });
    if (lot.length === 1) { lot[0].resolve(sendiri(lot[0])); return; }
    const token = lot[0].body.token;
    const kirim = lot.filter(it => it.body.token === token);
    const lain = lot.filter(it => it.body.token !== token);
    lain.forEach(it => it.resolve(sendiri(it)));
    let res = null;
    try {
      res = await this._post('multi', {
        token,
        items: kirim.map(it => { const b = Object.assign({}, it.body); delete b.token; return b; })
      }, { nobatch: true, quiet: true });
    } catch (_) { res = null; }
    if (!res || !res.ok || !Array.isArray(res.results) || res.results.length !== kirim.length) {
      // Backend lama (belum mengenal `multi`), jaringan, atau galat: kembali ke permintaan satuan.
      kirim.forEach(it => it.resolve(sendiri(it)));
      return;
    }
    kirim.forEach((it, i) => {
      const r = res.results[i];
      const ulang = !r || r.error === 'busy' || r.error === 'server_busy' || r.error === 'unauthorized' || r.error === 'wajib_ganti_pin';
      it.resolve(ulang ? sendiri(it) : r);
    });
  },

  async _post(action, payload = {}, opts = {}) {
    const body = Object.assign({ action }, payload);
    if (AppState.token && !body.token) body.token = AppState.token;

    const isRead = action.startsWith('get_') || action.startsWith('daftar_') ||
                   action.startsWith('rekap_') || action.startsWith('hasil_') ||
                   action.startsWith('statistik_') || action === 'ping' || action === 'dasbor_kelas' || action === 'detail_berita';

    const dedupeKey = (isRead && !(opts && opts.nobatch)) ? `${action}:${JSON.stringify(body)}` : '';   // nobatch = pemanggil internal batch (sudah di-dedupe oleh pemanggil luar)
    if (dedupeKey && this._inflight.has(dedupeKey)) {
      return this._inflight.get(dedupeKey);
    }

    const noExpire = action === 'login' || action === 'ganti_pin' || action === 'ping';
    const execFetch = async (attempt = 0) => {
      let json;
      const tMulai = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      try {
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(body),
          redirect: 'follow'
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        json = await res.json();
        if (json && typeof json._t === 'number') AppState._clockOffset = json._t - Date.now();
        Perf.rec(action, ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - tMulai, json);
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
        // Token permintaan ini sudah usang karena sesi dirotasi (mis. ganti PIN) saat permintaan menunggu/berjalan:
        // itu BUKAN sesi berakhir. Permintaan baca diulang dengan token terbaru; permintaan tulis tidak memicu keluar.
        if (body.token && AppState.token && body.token !== AppState.token) {
          if (isRead && attempt < 2) { body.token = AppState.token; return execFetch(attempt + 1); }
          return json;
        }
        handleSessionExpired();
      }
      if (json && json.error === 'wajib_ganti_pin') {
        AppState.wajibGantiPin = true;
        renderApp();
      }
      return json;
    };

    const gabung = isRead && BATCHABLE.has(action) && !(opts && opts.nobatch) && typeof body.token === 'string' && body.token;
    const promise = (gabung ? this._batchAdd(action, body) : this._enqueue(() => execFetch()))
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
  anakSubTab: 'menu',       // 'menu' | 'presensi' | 'kaih' | 'gembira' | 'izin' | 'biodata'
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

  karyaData: null,          // { v, total, items, jenis_daftar }
  karyaJenis: '',
  karyaKelas: '',
  karyaKelola: false,
  karyaSiswa: '',
  _clockOffset: 0,
  menuSearch: '',
  _prevTab: 'beranda',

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
  guruSubTab: 'menu',       // 'menu' | 'presensi' | 'rekap' | 'izin' | 'biodata' | 'koreksi' | 'akun'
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
  presensiAnakData: null, presensiAnakBulan: currentMonthIso(), presensiAnakLoading: false,
  koreksiData: null, koreksiFilter: 'BARU', koreksiMenunggu: 0, koreksiErr: false,
  _reqSeq: {}
};
function reqGuard(key) {
  if (!AppState._reqSeq) AppState._reqSeq = {};
  const seq = (AppState._reqSeq[key] = (AppState._reqSeq[key] || 0) + 1);
  return { seq, tok: AppState.token || '' };
}
function reqOk(key, g) {
  if (!g) return true;
  if (g.tok && AppState.token !== g.tok) return false;
  return !!AppState._reqSeq && AppState._reqSeq[key] === g.seq;
}
function resetReqGuards() {
  const cur = AppState._reqSeq || {};
  Object.keys(cur).forEach(k => { cur[k] = (cur[k] || 0) + 1; });
  AppState._reqSeq = cur;
}

/** Jam server terestimasi (ms) untuk perhitungan jadwal/pelajaran aktif yang akurat. */
function serverNow() {
  return Date.now() + (AppState._clockOffset || 0);
}

/** Helper ikon SVG garis bersih (v5.46) agar selaras dengan mockup. */
function sisIcon(name, size = 24, cls = '') {
  const id = String(name || 'i-grid').startsWith('i-') ? name : `i-${name}`;
  return `<svg width="${size}" height="${size}" class="${cls}" aria-hidden="true" style="display:block;flex:none"><use href="#${id}"/></svg>`;
}

'use strict';

/* ---- potongan HTML modal yang dipakai berulang ---- */
const BTN_BATAL = '<button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700">Batal</button>';
/** Judul modal + tombol tutup (judul berupa HTML yang sudah aman). */
function modalHeader(judulHtml) {
  return `<div class="flex items-center justify-between pb-3 border-b border-slate-100">
    <h3 class="text-base font-bold text-slate-900">${judulHtml}</h3>
    <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
  </div>`;
}

/* ==========================================================================
 *  5. TOAST & MODAL ENGINE (TANPA alert() / confirm())
 * ======================================================================== */
function showToast(message, type = 'info', duration = 3500) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const styles = {
    success: 'bg-emerald-900 text-white border-emerald-700',
    error:   'bg-rose-900 text-white border-rose-700',
    warning: 'bg-amber-900 text-white border-amber-700',
    info:    'bg-slate-900 text-white border-slate-700'
  };
  const icons = {
    success: 'ph-check-circle text-emerald-300',
    error:   'ph-warning-circle text-rose-300',
    warning: 'ph-warning text-amber-300',
    info:    'ph-info text-sky-300'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium view-enter ${styles[type] || styles.info}`;
  el.innerHTML = `
    <i class="ph-fill ${icons[type] || icons.info} text-lg shrink-0 mt-0.5"></i>
    <div class="flex-1 leading-snug">${esc(message)}</div>
    <button type="button" class="text-white/70 hover:text-white p-0.5" aria-label="Tutup">
      <i class="ph ph-x text-base"></i>
    </button>
  `;
  el.querySelector('button').onclick = () => el.remove();
  root.appendChild(el);
  if (duration > 0) {
    setTimeout(() => { if (el.parentNode) el.remove(); }, duration);
  }
}

function openModal(html, maxWidthClass = 'max-w-lg') {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]';
  root.innerHTML = `
    <div class="w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-y-auto overscroll-contain view-enter" style="max-height:calc(100dvh - 2rem);max-height:min(88vh,calc(100dvh - 2rem));padding-bottom:env(safe-area-inset-bottom,0px)" role="dialog" aria-modal="true">
      ${html}
    </div>
  `;
  root.onclick = (e) => {
    if (e.target === root) closeModal();
  };
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.className = 'fixed inset-0 z-50 hidden';
  root.innerHTML = '';
}


/* ==========================================================================
 *  KOMPONEN TEMA: dropdown, pemilih tanggal/bulan, pemilih berkas
 *  Mengganti tampilan bawaan peramban. Elemen asli tetap ada (tersembunyi)
 *  sehingga nilai, validasi form, dan event `change` tetap bekerja.
 * ======================================================================== */
const UI = {
  _anchor: null, _raf: 0,
  init() {
    const run = () => {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = 0; this.scan(); });
    };
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this._anchor) this.close(); });
    window.addEventListener('resize', () => this.close());
    this.scan();
  },
  scan() {
    if (this._anchor && !document.contains(this._anchor)) this.close();
    document.querySelectorAll('select:not([data-ui])').forEach(el => this.wrapSelect(el));
    document.querySelectorAll('input[type="date"]:not([data-ui]),input[type="month"]:not([data-ui])').forEach(el => this.wrapDate(el));
    document.querySelectorAll('input[type="file"]:not([data-ui]):not(.hidden):not(.sr-only)').forEach(el => this.wrapFile(el));
  },
  _wrap(el) {
    const full = /\bw-full\b/.test(el.className);
    const w = document.createElement('div');
    w.className = 'relative ' + (full ? 'w-full' : 'inline-block');
    el.parentNode.insertBefore(w, el);
    w.appendChild(el);
    return w;
  },
  _btn(el, iconCls) {
    const b = document.createElement('button');
    b.type = 'button';
    const base = el.className.replace(/\bui-hide\b/g, '').replace(/\bbg-white\b/g, '').replace(/\bw-full\b/g, '');
    b.className = base + ' bg-white w-full flex items-center justify-between gap-2 text-left transition hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-60 disabled:cursor-not-allowed';
    b.innerHTML = `<span class="ui-label truncate min-w-0"></span><i class="ph ${iconCls} text-slate-400 shrink-0"></i>`;
    if (el.getAttribute('aria-label')) b.setAttribute('aria-label', el.getAttribute('aria-label'));
    b.disabled = el.disabled;
    return b;
  },
  /* ---- dropdown ---- */
  wrapSelect(sel) {
    sel.dataset.ui = '1';
    const w = this._wrap(sel);
    sel.classList.add('ui-hide'); sel.tabIndex = -1;
    const b = this._btn(sel, 'ph-caret-down');
    w.appendChild(b);
    const sync = () => {
      const o = sel.options[sel.selectedIndex];
      const lbl = b.querySelector('.ui-label');
      lbl.textContent = o ? o.textContent.trim() : '';
      lbl.classList.toggle('text-slate-400', !o || !o.value);
    };
    sync();
    sel.addEventListener('change', sync);
    b.addEventListener('click', () => { if (this._anchor === b) { this.close(); return; } this.openList(b, sel, sync); });
  },
  openList(b, sel, sync) {
    const title = sel.getAttribute('aria-label') || (sel.closest('div') && sel.closest('div').querySelector('label') ? sel.closest('div').querySelector('label').textContent.trim() : 'Pilih');
    const items = Array.from(sel.options).map((o, i) => `
      <button type="button" role="option" data-i="${i}" aria-selected="${i === sel.selectedIndex}" ${o.disabled ? 'disabled' : ''}
        class="ui-pop-item w-full flex items-center justify-between gap-3 text-left px-3.5 py-3 sm:py-2.5 rounded-xl text-sm ${i === sel.selectedIndex ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'} disabled:opacity-40">
        <span class="min-w-0 break-words">${esc(o.textContent.trim() || '—')}</span>
        ${i === sel.selectedIndex ? '<i class="ph-bold ph-check text-brand-700 shrink-0"></i>' : ''}
      </button>`).join('');
    const panel = this.open(b, `<div role="listbox" class="space-y-0.5">${items}</div>`, title);
    panel.addEventListener('click', (e) => {
      const it = e.target.closest('.ui-pop-item'); if (!it || it.disabled) return;
      sel.selectedIndex = Number(it.dataset.i);
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync(); this.close(); b.focus();
    });
    panel.addEventListener('keydown', (e) => {
      const list = Array.from(panel.querySelectorAll('.ui-pop-item:not([disabled])'));
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list[list.length - 1]).focus(); }
    });
    const cur = panel.querySelector('[aria-selected="true"]'); if (cur) { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'nearest' }); }
  },
  /* ---- pop-up umum: kartu di tengah layar di HP, panel melayang di layar lebar ---- */
  open(anchor, html, title) {
    this.close();
    this._anchor = anchor;
    const layer = document.createElement('div');
    layer.id = 'ui-layer';
    layer.className = 'fixed inset-0 z-[80]' + (window.innerWidth < 640 ? ' flex items-center justify-center p-4' : '');
    const mobile = window.innerWidth < 640;
    layer.innerHTML = `<div class="absolute inset-0 ${mobile ? 'bg-slate-950/50' : ''}" data-close="1"></div>
      <div id="ui-panel" class="${mobile ? 'ui-popcenter relative w-full max-w-sm rounded-2xl' : 'absolute rounded-2xl'} bg-white border border-slate-200 shadow-2xl overflow-y-auto" ${mobile ? 'style="max-height:min(78vh,calc(100dvh - 2rem))"' : ''}>
        ${mobile ? `<div class="sticky top-0 bg-white pt-3 pb-2 px-4 border-b border-slate-100 z-10"><div class="text-sm font-bold text-slate-900 truncate">${esc(title || '')}</div></div>` : ''}
        <div class="${mobile ? 'p-2.5' : 'p-1.5'}" id="ui-body">${html}</div>
      </div>`;
    layer.addEventListener('click', (e) => { if (e.target.dataset && e.target.dataset.close) this.close(); });
    document.body.appendChild(layer);
    const panel = layer.querySelector('#ui-panel');
    if (!mobile) {
      const r = anchor.getBoundingClientRect();
      const w = Math.max(r.width, 224);
      panel.style.width = Math.min(w, window.innerWidth - 16) + 'px';
      panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
      const below = window.innerHeight - r.bottom - 12, above = r.top - 12;
      const h = Math.min(panel.scrollHeight, 360);
      if (below >= h || below >= above) { panel.style.top = (r.bottom + 6) + 'px'; panel.style.maxHeight = Math.max(160, Math.min(360, below)) + 'px'; }
      else { panel.style.bottom = (window.innerHeight - r.top + 6) + 'px'; panel.style.maxHeight = Math.max(160, Math.min(360, above)) + 'px'; }
    }
    return layer.querySelector('#ui-body').parentElement.querySelector('#ui-body');
  },
  close() {
    const l = document.getElementById('ui-layer'); if (l) l.remove();
    this._anchor = null;
  },
  /* ---- tanggal & bulan ---- */
  wrapDate(inp) {
    inp.dataset.ui = '1';
    const isMonth = inp.type === 'month';
    const w = this._wrap(inp);
    inp.classList.add('ui-hide'); inp.tabIndex = -1;
    const b = this._btn(inp, isMonth ? 'ph-calendar-blank' : 'ph-calendar-blank');
    w.appendChild(b);
    const MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const fmt = () => {
      const v = inp.value; const lbl = b.querySelector('.ui-label');
      if (!v) { lbl.textContent = isMonth ? 'Pilih bulan' : 'Pilih tanggal'; lbl.classList.add('text-slate-400'); return; }
      lbl.classList.remove('text-slate-400');
      const [y, m, d] = v.split('-').map(Number);
      lbl.textContent = isMonth ? `${MON[m - 1]} ${y}` : `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${MON[m - 1].slice(0, 3)} ${y}`;
    };
    fmt();
    inp.addEventListener('change', fmt);
    const pad = (n) => String(n).padStart(2, '0');
    b.addEventListener('click', () => {
      if (this._anchor === b) { this.close(); return; }
      const today = new Date(); const base = inp.value ? inp.value.split('-').map(Number) : [today.getFullYear(), today.getMonth() + 1, today.getDate()];
      let vy = base[0], vm = base[1];
      const min = inp.min || '', max = inp.max || '';
      const body = this.open(b, '<div id="ui-cal"></div>', isMonth ? 'Pilih bulan' : 'Pilih tanggal');
      const pick = (val) => {
        inp.value = val;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        this.close(); b.focus();
      };
      const draw = () => {
        const cal = body.querySelector('#ui-cal'); if (!cal) return;
        const nav = (label, prevJs, nextJs) => `<div class="flex items-center justify-between px-1 pb-2">
          <button type="button" data-nav="-1" class="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
          <div class="text-sm font-extrabold text-slate-900">${label}</div>
          <button type="button" data-nav="1" class="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button></div>`;
        if (isMonth) {
          const sel = inp.value ? inp.value.split('-').map(Number) : [0, 0];
          cal.innerHTML = nav(String(vy)) + `<div class="grid grid-cols-3 gap-1.5">${MON.map((n, i) => {
            const v = `${vy}-${pad(i + 1)}`; const off = (min && v < min.slice(0, 7)) || (max && v > max.slice(0, 7));
            const on = sel[0] === vy && sel[1] === i + 1;
            return `<button type="button" data-v="${v}" ${off ? 'disabled' : ''} class="py-2.5 rounded-xl text-sm font-semibold ${on ? 'bg-brand-700 text-white' : 'text-slate-700 hover:bg-slate-100'} disabled:opacity-30">${n.slice(0, 3)}</button>`;
          }).join('')}</div>`;
        } else {
          const first = new Date(vy, vm - 1, 1).getDay(); const days = new Date(vy, vm, 0).getDate();
          const sel = inp.value || ''; const tdy = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
          let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
          for (let d = 1; d <= days; d++) {
            const v = `${vy}-${pad(vm)}-${pad(d)}`; const off = (min && v < min) || (max && v > max);
            const cls = v === sel ? 'bg-brand-700 text-white' : (v === tdy ? 'border border-brand-300 text-brand-800 hover:bg-brand-50' : 'text-slate-700 hover:bg-slate-100');
            cells += `<button type="button" data-v="${v}" ${off ? 'disabled' : ''} class="h-10 rounded-xl text-sm font-semibold ${cls} disabled:opacity-30 disabled:hover:bg-transparent">${d}</button>`;
          }
          cal.innerHTML = nav(`${MON[vm - 1]} ${vy}`) + `<div class="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 pb-1">${HARI.map(h => `<span>${h}</span>`).join('')}</div><div class="grid grid-cols-7 gap-1 text-center">${cells}</div>
            <div class="flex justify-between pt-2 px-1"><button type="button" data-today="1" class="text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Hari ini</button><button type="button" data-close="1" class="text-xs font-semibold text-slate-500 no-underline hover:opacity-80 transition-opacity">Tutup</button></div>`;
        }
      };
      body.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.nav) {
          const d = Number(t.dataset.nav);
          if (isMonth) vy += d; else { vm += d; if (vm < 1) { vm = 12; vy--; } if (vm > 12) { vm = 1; vy++; } }
          draw();
        } else if (t.dataset.v) pick(t.dataset.v);
        else if (t.dataset.today) { const v = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`; if (!(max && v > max) && !(min && v < min)) pick(v); }
        else if (t.dataset.close) this.close();
      });
      draw();
    });
  },
  /* ---- pemilih berkas ---- */
  wrapFile(inp) {
    inp.dataset.ui = '1';
    const w = this._wrap(inp);
    inp.classList.add('ui-hide'); inp.tabIndex = -1;
    const multi = inp.multiple;
    const isImg = /image/.test(inp.accept || '');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 hover:bg-brand-50 text-left transition';
    b.innerHTML = `<span class="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0"><i class="ph-bold ${isImg ? 'ph-camera' : 'ph-paperclip'} text-lg"></i></span>
      <span class="min-w-0"><span class="block text-xs font-bold text-brand-800">${isImg ? (multi ? 'Pilih foto' : 'Pilih foto') : 'Pilih berkas'}</span><span class="ui-fname block text-[11px] text-slate-500 truncate">Belum ada yang dipilih</span></span>`;
    w.appendChild(b);
    b.addEventListener('click', () => inp.click());
    inp.addEventListener('change', () => {
      const f = inp.files; const el = b.querySelector('.ui-fname');
      if (f && f.length) el.textContent = f.length === 1 ? f[0].name : f.length + ' berkas dipilih';
    }, true);
  }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => UI.init()); else UI.init();

function openConfirmModal({ title, message, confirmLabel = 'Ya, Lanjutkan', danger = false, onConfirm }) {
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-start gap-3.5">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-rose-100 text-rose-600' : 'bg-brand-100 text-brand-700'}">
          <i class="ph-fill ${danger ? 'ph-warning' : 'ph-question'} text-xl"></i>
        </div>
        <div class="flex-1">
          <h3 class="text-base font-bold text-slate-900">${esc(title)}</h3>
          <p class="text-sm text-slate-600 mt-1 leading-relaxed">${esc(message)}</p>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2.5 mt-6">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
          Batal
        </button>
        <button type="button" id="btn-confirm-ok" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-700 hover:bg-brand-800'}">
          ${esc(confirmLabel)}
        </button>
      </div>
    </div>
  `, 'max-w-md');
  document.getElementById('btn-confirm-ok').onclick = async () => {
    const btn = document.getElementById('btn-confirm-ok');
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    try {
      await onConfirm();
      closeModal();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = confirmLabel;
    }
  };
}

'use strict';

/* ==========================================================================
 *  6. SINKRONISASI DATA, INSTANT HYDRATION & BACKGROUND PREFETCH
 * ======================================================================== */
function isStaff() {
  return AppState.user && (AppState.user.peran === 'guru' || AppState.user.peran === 'admin');
}

function getAvailableClasses() {
  const set = new Set();
  const isAllUser = !!(AppState.user && (AppState.user.peran === 'admin' || /^(ALL|SEMUA|\*)$/i.test(String(AppState.user.kelas || '').trim())));
  const isLockedGuru = !!(AppState.user && AppState.user.peran === 'guru' && !isAllUser && String(AppState.user.kelas || '').trim());
  if (AppState.user) {
    if (isAllUser) {
      const kd = AppState.beranda && Array.isArray(AppState.beranda.kelas_daftar) ? AppState.beranda.kelas_daftar : [];
      (kd.length ? kd : ['1', '2', '3', '4', '5', '6']).forEach(k => set.add(String(k).trim().toUpperCase()));
    } else if (AppState.user.kelas) {
      String(AppState.user.kelas).split(',').map(s => s.trim().replace(/^KELAS\s*/i, '').toUpperCase()).filter(k => k && !/^(ALL|SEMUA|\*)$/.test(k)).forEach(k => set.add(k));
    }
  }
  // Jangan mencampur kelas jadwal lintas kelas ke daftar milik wali kelas tunggal
  if (!isLockedGuru) {
    if (AppState.beranda && Array.isArray(AppState.beranda.daftar_anak)) {
      AppState.beranda.daftar_anak.forEach(a => {
        if (a.kelas) set.add(String(a.kelas).trim().toUpperCase());
      });
    }
    if (AppState.beranda && Array.isArray(AppState.beranda.jadwal)) {
      AppState.beranda.jadwal.forEach(j => {
        if (j.kelas) set.add(String(j.kelas).trim().toUpperCase());
      });
    }
    if (AppState.detailAnak && Array.isArray(AppState.detailAnak.anak)) {
      AppState.detailAnak.anak.forEach(a => { if (a && a.kelas) set.add(String(a.kelas).trim().toUpperCase()); });
    }
  }
  // Daftar 1–6 hanya sebagai cadangan staf; orang tua/siswa tidak boleh "kebagian" kelas tebakan.
  if (!set.size && isStaff()) ['1', '2', '3', '4', '5', '6'].forEach(k => set.add(k));
  return Array.from(set).sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b, 'id'));
}

/** Pilihan kelas yang tersimpan dipakai bila ada; bila kosong, utamakan kelas akun guru sebelum kelas pertama. */
function kelasTerpilih(val, classes) {
  const v = String(val || '').trim().toUpperCase();
  if (v && classes.some(k => String(k).toUpperCase() === v)) return classes.find(k => String(k).toUpperCase() === v);
  if (AppState.user && AppState.user.kelas) {
    const own = String(AppState.user.kelas).split(',').map(s => s.trim().replace(/^KELAS\s*/i, '').toUpperCase()).filter(k => k && !/^(ALL|SEMUA|\*)$/.test(k));
    const hit = own.find(k => classes.some(c => String(c).toUpperCase() === k));
    if (hit) return classes.find(c => String(c).toUpperCase() === hit);
  }
  return classes[0] || '';
}

/** Kosongkan pilihan tampilan milik pengguna sebelumnya (kelas jadwal/presensi, hari, anak terpilih). */
function resetPilihanPengguna() {
  AppState.selectedKelasJadwal = '';
  AppState.selectedKelasOps = '';
  AppState.selectedHariJadwal = '';
  AppState.selectedChildId = '';
}

function hydrateAllFromCache() {
  const cBeranda = CacheStore.get('beranda');
  if (cBeranda && cBeranda.data) {
    AppState.beranda = cBeranda.data;
    if (cBeranda.data.links) AppState.links = onlyLinks(cBeranda.data.links);
    ensureDefaultSelections();
  }
  const cAnak = CacheStore.get('detail_anak');
  if (cAnak && cAnak.data) AppState.detailAnak = cAnak.data;

  const cDok = CacheStore.get('dokumen');
  if (cDok && cDok.data) AppState.dokumenData = cDok.data;

  const cGal = CacheStore.get('galeri');
  if (cGal && cGal.data) AppState.galeriData = cGal.data;
  const cBrt = CacheStore.get('berita');
  if (cBrt && cBrt.data) AppState.beritaData = cBrt.data;
  const cKry = CacheStore.get('karya');
  if (cKry && cKry.data) AppState.karyaData = cKry.data;

  const cLap = CacheStore.get('laporan');
  if (cLap && cLap.data) AppState.laporanData = cLap.data;

  const cSkm = CacheStore.get('skm_form');
  if (cSkm && cSkm.data) AppState.skmForm = cSkm.data;

  const cSkmHasil = CacheStore.get('skm_hasil');
  if (cSkmHasil && cSkmHasil.data) AppState.skmHasil = cSkmHasil.data;

  const cSiswa = CacheStore.get('daftar_siswa');
  if (cSiswa && cSiswa.data) AppState.siswaData = cSiswa.data;

  const cUsers = CacheStore.get('daftar_users');
  if (cUsers && cUsers.data) AppState.usersData = cUsers.data;

  const cAg = CacheStore.get('agenda');
  if (cAg && cAg.data && cAg.data.tahun && cAg.data.tahun === agTahunKey(AppState.agendaBulan)) AppState.agendaData = cAg.data;
  const cBio = CacheStore.get('biodata');
  if (cBio && cBio.data) AppState.biodataData = cBio.data;
}

function ensureDefaultSelections() {
  const b = AppState.beranda;
  if (!b) return;
  if (!AppState.selectedChildId && Array.isArray(b.daftar_anak) && b.daftar_anak.length) {
    AppState.selectedChildId = b.daftar_anak[0].id_siswa;
  }
  if (!AppState.selectedHariJadwal) {
    const hari = namaHariIni(b.hari_ini);
    const maxHari = b.lima_hari_sekolah ? HARI_LIST.slice(0, 5) : HARI_LIST;
    AppState.selectedHariJadwal = maxHari.includes(hari) ? hari : 'Senin';
  }
  const classes = getAvailableClasses();
  if (!AppState.selectedKelasJadwal && classes.length) {
    AppState.selectedKelasJadwal = classes[0];
  }
  if (!AppState.selectedKelasOps && classes.length) {
    AppState.selectedKelasOps = classes[0];
  }
}

/** Pasang data beranda dari server (get_beranda atau yang dibawa respons login). */
function applyBeranda(res) {
  AppState.beranda = res;
  if (res.user) {
    AppState.user = res.user;
    saveSession();
  }
  if (res.links) AppState.links = onlyLinks(res.links);
  CacheStore.set('beranda', res);
  ensureDefaultSelections();
  AppState.loadErr.beranda = false;
}
function berandaSesudahTerpasang() {
  if (isSiswa()) { belajarHangatkan(); ujianMuat(false); }
}

async function refreshBeranda(forceFull = false, _try = 0) {
  if (!AppState.token) return;
  AppState.syncing = true;
  updateSyncBadge();
  try {
    const since = (!forceFull && AppState.beranda && AppState.beranda.v) ? AppState.beranda.v : '';
    const res = await ApiClient.post('get_beranda', { since }, { quiet: true });   // kerangka/isi cache sudah tampil + lencana Sinkronisasi → tanpa bar atas
    if (res && res.ok) {
      if (!res.notModified) {
        applyBeranda(res);
        renderApp();
      }
      berandaSesudahTerpasang();
    } else if (!AppState.beranda) {
      if (!berandaUlang(forceFull, _try)) { AppState.loadErr.beranda = true; renderApp(); }
    }
  } catch (_) {
    if (!AppState.beranda && !berandaUlang(forceFull, _try)) { AppState.loadErr.beranda = true; renderApp(); }
  } finally {
    AppState.syncing = false;
    AppState._lastBeranda = Date.now();
    updateSyncBadge();
  }
}

/** Gagal memuat beranda saat belum ada data: ulangi diam-diam (kerangka tetap tampil), baru tampilkan pesan gagal setelah beberapa kali. */
function berandaUlang(forceFull, n) {
  if (n >= 3 || !AppState.token) return false;
  setTimeout(() => { if (AppState.token && !AppState.beranda) refreshBeranda(forceFull, n + 1); }, [900, 1800, 3000][n]);
  return true;
}

/* Umur cache lokal (ms); Infinity bila belum ada. */
function cacheAge(name) {
  const c = CacheStore.get(name);
  return c && c.ts ? Date.now() - c.ts : Infinity;
}

/* Koneksi hemat data / sangat lambat: jangan prefetch apa pun. */
function koneksiHemat() {
  try {
    const c = navigator.connection;
    return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
  } catch (_) { return false; }
}

/* Prefetch modul di latar belakang. Hemat kuota: modul yang cache lokalnya masih segar (<20 menit)
 * dilewati; data yang tidak berubah dijawab server singkat lewat parameter `since`. */
function scheduleBackgroundPrefetch() {
  if (!AppState.token || AppState.wajibGantiPin) return;
  if (koneksiHemat()) { if (isStaff()) loadDasbor(true).catch(() => {}); return; }
  const tasks = [];
  const FRESH = 20 * 60 * 1000;
  const perlu = (name) => cacheAge(name) > FRESH;

  const hasAnak = (AppState.beranda && AppState.beranda.daftar_anak && AppState.beranda.daftar_anak.length > 0) ||
                  (AppState.user && AppState.user.relasi_id_siswa);
  if (hasAnak && perlu('detail_anak')) tasks.push(() => loadDetailAnak(true));
  if (perlu('dokumen')) tasks.push(() => loadDokumen(true));
  if (AppState.beranda && AppState.beranda.skm && perlu('skm_form')) tasks.push(() => loadSkmForm(true));
  if (perlu('galeri')) tasks.push(() => loadGaleri(true));
  if (perlu('karya')) tasks.push(() => loadKarya(true));
  if (perlu('laporan')) tasks.push(() => loadLaporan(true));

  if (isStaff()) {
    if (Date.now() - (AppState._dasborTs || 0) > 60000) tasks.unshift(() => loadDasbor(true));   // konten utama beranda staf (dilewati bila baru dimuat)
    tasks.push(() => loadPresensi(true));
    if (perlu('skm_hasil')) tasks.push(() => loadSkmHasil(true));
    tasks.push(() => loadKoreksi(true));
  } else if (hasAnak && perlu('biodata')) {
    tasks.push(() => loadBiodata(true));
  }

  // Semua dimulai bersamaan: ApiClient menggabungkannya menjadi SATU permintaan `multi` (bukan antrean 5–8 permintaan ±1,5 dtk).
  setTimeout(() => {
    if (!AppState.token) return;
    tasks.forEach(fn => { Busy.quiet(fn).catch(() => {}); });
  }, 150);
}

async function loadRiwayatPresensiAnak(silent = false) {
  const b = AppState.beranda || {};
  const list = b.daftar_anak || [];
  const sid = AppState.selectedChildId || (list[0] && list[0].id_siswa) || '';
  const bulan = AppState.presensiAnakBulan || currentMonthIso();
  if (!sid || !AppState.token) return null;
  const cacheKey = `pres_anak_${sid}_${bulan}`;
  const cached = CacheStore.get(cacheKey);
  if (cached && cached.data && !AppState.presensiAnakData) {
    AppState.presensiAnakData = cached.data;
  }
  const since = (AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === sid && AppState.presensiAnakData.bulan === bulan && AppState.presensiAnakData.v) || '';
  const _seq = (AppState._presAnakSeq = (AppState._presAnakSeq || 0) + 1);
  AppState.presensiAnakLoading = true;
  let res = null;
  try {
    res = await ApiClient.post('get_riwayat_presensi_anak', { id_siswa: sid, bulan, since }, { quiet: silent });
  } catch (_) {
    res = null;
  } finally {
    if (AppState._presAnakSeq === _seq) AppState.presensiAnakLoading = false;
  }
  // Jawaban terlambat untuk anak/bulan yang sudah ditinggalkan: simpan di cache saja, jangan timpa tampilan sekarang.
  const sidNow = AppState.selectedChildId || (list[0] && list[0].id_siswa) || '';
  if (!AppState.token) return res;
  if (res && res.ok && Array.isArray(res.items) && (sidNow !== sid || (AppState.presensiAnakBulan || currentMonthIso()) !== bulan)) {
    CacheStore.set(cacheKey, Object.assign({ id_siswa: sid, bulan }, res));
    return res;
  }
  if (res && res.ok && res.notModified && AppState.presensiAnakData) {
    if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') renderApp();
  } else if (res && res.ok && Array.isArray(res.items)) {
    const payload = Object.assign({ id_siswa: sid, bulan }, res);
    AppState.presensiAnakData = payload;
    CacheStore.set(cacheKey, payload);
    if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') renderApp();
  } else if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') {
    // Graceful fallback (rute belum ada di Code.gs lama): tetap render data lokal tanpa pesan error kasar.
    renderApp();
  }
  return res;
}

async function loadDetailAnak(silent = false, force = false) {
  if (AppState._detailAnakInFlight) return AppState._detailAnakInFlight;
  const _selId = AppState.selectedChildId || '';
  const _hasAllForSel = !_selId || !!(AppState.detailAnak && AppState.detailAnak.semua_anak && AppState.detailAnak.semua_anak[_selId]);
  if (!force && AppState.detailAnak && _hasAllForSel && (Date.now() - (AppState._detailAnakAt || 0) < 60000)) {
    return AppState.detailAnak;
  }
  const sudahAda = !!AppState.detailAnak;
  AppState.detailLoading = true;
  AppState._detailAnakInFlight = (async () => {
    let res;
    try { const _reqAll = (AppState.user && (AppState.user.peran === 'ortu' || AppState.user.peran === 'siswa')); res = await ApiClient.post('detail_anak', { id_siswa: _reqAll ? '' : (AppState.selectedChildId || ''), since: (_hasAllForSel && AppState.detailAnak && AppState.detailAnak.v) || '' }); }
    finally { AppState.detailLoading = false; AppState._detailAnakInFlight = null; }
    if (res && res.ok && res.notModified && AppState.detailAnak) {
      AppState.detailError = false;
      AppState._detailAnakAt = Date.now();
    } else if (res && res.ok) {
      AppState.detailAnak = res;
      AppState.detailError = false;
      AppState._detailAnakAt = Date.now();
      CacheStore.set('detail_anak', res);
      // Render ulang bila pengguna sedang melihat tab ini (juga saat sebelumnya masih tampil "memuat")
      if ((!silent || !sudahAda) && AppState.activeTab === 'anak') renderApp();
    } else if (!AppState.detailAnak || (AppState.activeTab === 'anak')) {
      AppState.detailError = true;
      if (AppState.activeTab === 'anak') renderApp();
    }
    return res;
  })();
  return AppState._detailAnakInFlight;
}

async function loadDasbor(silent = false) {
  if (!AppState.token || !isStaff()) return null;
  const first = !AppState.dasbor;
  const _g = reqGuard('dasbor');
  const res = await ApiClient.post('dasbor_kelas', { kelas: AppState.dasborKelas || '' });
  if (!reqOk('dasbor', _g)) return res;
  if (res && res.ok) {
    AppState.dasbor = res; AppState._dasborTs = Date.now();
    if ((!silent || first) && AppState.activeTab === 'beranda') renderApp();
  } else if (first) {
    AppState.dasbor = { _gagal: true, message: (res && res.message) || '' };
    if (AppState.activeTab === 'beranda') renderApp();
  }
  return res;
}

function pilihKelasDasbor(k) {
  AppState.dasborKelas = k;
  AppState.dasbor = null;
  renderApp();
  loadDasbor(false);
}

function renderDasborStaf(hariLibur = false) {
  const d = AppState.dasbor;
  const head = (judul, sub) => `
    <div class="flex items-center justify-between gap-2 mb-3">
      <div><h3 class="text-sm font-bold text-slate-900">${esc(judul)}</h3><p class="text-[11px] text-slate-500">${esc(sub)}</p></div>
      <button type="button" onclick="AppState.dasbor=null; renderApp(); loadDasbor(false)" data-nobusy aria-label="Segarkan ringkasan"
        class="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"><i class="ph ph-arrows-clockwise"></i></button>
    </div>`;
  if (!d) return hariLibur ? '' : `<div class="bg-white rounded-3xl border border-slate-200 p-5" role="status" aria-label="Memuat ringkasan">${Skel.line('w-40', 'h-4')}<div class="grid grid-cols-5 gap-2 mt-3">${'<div class="skel h-14 rounded-xl"></div>'.repeat(5)}</div></div>`;
  if (d._gagal) return '';   // data induk siswa belum terhubung / tidak tersedia: sembunyikan kartu
  const chip = (k, n) => {
    const m = PRESENSI_META[k] || { label: 'Belum', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    return `<div class="rounded-xl border px-2 py-2 text-center ${m.cls}"><div class="text-lg font-extrabold leading-none">${esc(n)}</div><div class="text-[11px] font-semibold mt-1">${esc(m.label)}</div></div>`;
  };
  const chips = (r) => `<div class="grid grid-cols-5 gap-2">${['H', 'S', 'I', 'A'].map(k => chip(k, r[k] || 0)).join('')}${chip('belum', r.belum || 0)}</div>`;

  const izinBanner = (n, label) => `
    <button type="button" onclick="switchTab('operasional', { guruSubTab: 'izin' })"
      class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 transition shadow-sm">
      <span class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold"><i class="ph-bold ph-warning-circle text-amber-600 text-base"></i>${esc(n)} ${label}</span>
      <span class="text-[11px] font-bold text-amber-700 inline-flex items-center gap-1 shrink-0">Tinjau <i class="ph-bold ph-caret-right"></i></span>
    </button>`;

  // Admin: ringkasan seluruh kelas
  if (Array.isArray(d.kelas)) {
    const total = d.kelas.reduce((a, k) => a + (k.jumlah_siswa || 0), 0);
    const hadir = d.kelas.reduce((a, k) => a + ((k.presensi && k.presensi.H) || 0), 0);
    const izin = d.kelas.reduce((a, k) => a + (k.izin_menunggu || 0), 0);
    if (hariLibur) return izin > 0 ? izinBanner(izin, 'izin siswa menunggu ditinjau') : '';
    return `<div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      ${head('Ringkasan Sekolah Hari Ini', `${formatTanggalId(d.tanggal)} • ${hadir} hadir dari ${total} siswa${izin ? ` • ${izin} izin menunggu` : ''}`)}
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        ${d.kelas.map(k => {
          const r = k.presensi || {};
          const pct = k.jumlah_siswa ? Math.round(((r.H || 0) / k.jumlah_siswa) * 100) : 0;
          return `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'presensi' })" class="text-left p-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition">
            <div class="flex items-center justify-between"><span class="text-sm font-extrabold text-slate-900">Kelas ${esc(k.kelas)}</span>${k.izin_menunggu ? `<span class="px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">${esc(k.izin_menunggu)}</span>` : ''}</div>
            <div class="text-[11px] text-slate-500 mt-0.5">${esc(r.H || 0)} / ${esc(k.jumlah_siswa)} hadir${r.belum ? ` • ${esc(r.belum)} belum dicatat` : ''}</div>
            <div class="h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div>
          </button>`;
        }).join('')}
      </div>
    </div>`;
  }

  // Guru: ringkasan satu kelas
  const kd = (AppState.beranda && Array.isArray(AppState.beranda.kelas_daftar)) ? AppState.beranda.kelas_daftar : [];
  const picker = kd.length > 1 ? `<select onchange="pilihKelasDasbor(this.value)" aria-label="Pilih kelas" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">${kd.map(k => `<option value="${esc(k)}" ${k === d.kelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}</select>` : '';
  const r = d.presensi || {};
  const k7 = d.kaih || {};
  const belumIsi = (k7.siswa || []).filter(x => !x.jumlah_log).map(x => x.nama_siswa);
  const izinN = (d.izin_menunggu || []).length;
  if (hariLibur) return izinN > 0 ? izinBanner(izinN, 'izin menunggu verifikasi') : '';
  return `<div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3.5">
    <div class="flex items-start justify-between gap-2">
      <div><h3 class="text-sm font-bold text-slate-900">Ringkasan Kelas ${esc(d.kelas)} Hari Ini</h3>
      <p class="text-[11px] text-slate-500">${esc(formatTanggalId(d.tanggal))} • ${esc(d.jumlah_siswa)} siswa${d.pencatat_presensi ? ` • presensi dicatat ${esc(d.pencatat_presensi.nama)}` : ''}</p></div>
      <div class="flex items-center gap-1.5">${picker}
        <button type="button" onclick="AppState.dasbor=null; renderApp(); loadDasbor(false)" data-nobusy aria-label="Segarkan ringkasan" class="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"><i class="ph ph-arrows-clockwise"></i></button></div>
    </div>
    ${chips(r)}
    <div class="flex flex-wrap gap-2">
      ${(r.belum || 0) > 0 ? `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'presensi' })" class="px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Catat Presensi (${esc(r.belum)} belum)</button>` : ''}
      ${izinN ? `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'izin' })" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">${izinN} izin menunggu verifikasi</button>` : ''}
    </div>
    ${k7.tersedia !== false && (k7.siswa || []).length ? `
      <div class="pt-3 border-t border-slate-100">
        <div class="text-xs font-bold text-slate-800">Pengisian 7KAIH: ${esc(k7.aktif || 0)} dari ${esc((k7.siswa || []).length)} siswa sudah memiliki jurnal</div>
        ${belumIsi.length ? `<p class="text-[11px] text-slate-500 mt-1">Belum ada jurnal: ${esc(belumIsi.slice(0, 6).join(', '))}${belumIsi.length > 6 ? ` dan ${belumIsi.length - 6} lainnya` : ''}.</p>` : '<p class="text-[11px] text-emerald-700 mt-1">Semua siswa sudah memiliki jurnal.</p>'}
      </div>` : ''}
  </div>`;
}

async function loadDokumen(silent = false) {
  const since = (AppState.dokumenData && AppState.dokumenData.v && !AppState.dokumenKategori && !AppState.dokumenSearch)
    ? AppState.dokumenData.v : '';
  const first = !AppState.dokumenData;
  const _g = reqGuard('dokumen');
  const res = await ApiClient.post('get_dokumen', {
    since,
    kategori: AppState.dokumenKategori,
    q: AppState.dokumenSearch
  });
  if (!reqOk('dokumen', _g)) return res;
  if (res && res.ok && !res.notModified) {
    AppState.dokumenData = res;
    if (!AppState.dokumenKategori && !AppState.dokumenSearch) {
      CacheStore.set('dokumen', res);
    }
    AppState.loadErr.dokumen = false;
    if ((!silent || first) && AppState.activeTab === 'dokumen') renderApp();
  } else if (first && !(res && res.ok)) {
    AppState.loadErr.dokumen = true;
    if (AppState.activeTab === 'dokumen') renderApp();
  }
  return res;
}

async function loadGaleri(silent = false) {
  const first = AppState.galeriAlbum ? !AppState.galeriAlbumData : !AppState.galeriData;
  const _g = reqGuard('galeri');
  const res = await ApiClient.post('get_galeri', {
    album: AppState.galeriAlbum,
    kelola: AppState.galeriKelola,
    halaman: 1,
    limit: 48,
    since: ((AppState.galeriAlbum ? AppState.galeriAlbumData : AppState.galeriData) || {}).v || ''
  });
  if (!reqOk('galeri', _g)) return res;
  if (res && res.ok) {
    if (res.notModified) { if (!silent && AppState.activeTab === 'galeri') renderApp(); return res; }
    if (AppState.galeriAlbum) AppState.galeriAlbumData = res; else AppState.galeriData = res;
    if (!AppState.galeriAlbum && !AppState.galeriKelola) {
      CacheStore.set('galeri', res);
    }
    AppState.loadErr.galeri = false;
    if ((!silent || first) && AppState.activeTab === 'galeri') renderApp();
  } else if (first) {
    AppState.loadErr.galeri = true;
    if (AppState.activeTab === 'galeri') renderApp();
  }
  return res;
}

async function loadKarya(silent = false) {
  const first = !AppState.karyaData;
  const unfiltered = !AppState.karyaJenis && !AppState.karyaKelas && !AppState.karyaKelola && !AppState.karyaSiswa;
  const _g = reqGuard('karya');
  const res = await ApiClient.post('get_karya', {
    jenis: AppState.karyaJenis,
    kelas: AppState.karyaKelas,
    id_siswa: AppState.karyaSiswa,
    kelola: AppState.karyaKelola,
    halaman: 1,
    limit: 30,
    since: (unfiltered && AppState.karyaData && AppState.karyaData.v) || ''
  });
  if (!reqOk('karya', _g)) return res;
  if (res && res.ok && res.notModified && AppState.karyaData) {
    AppState.loadErr.karya = false;
    if (!silent && AppState.activeTab === 'karya') renderApp();
  } else if (res && res.ok) {
    AppState.karyaData = res;
    if (unfiltered) CacheStore.set('karya', res);
    AppState.loadErr.karya = false;
    if ((!silent || first) && AppState.activeTab === 'karya') renderApp();
  } else if (first) {
    AppState.loadErr.karya = true;
    if (AppState.activeTab === 'karya') renderApp();
  }
  return res;
}

async function loadBerita(silent = false) {
  const first = !AppState.beritaData;
  const _g = reqGuard('berita');
  const res = await ApiClient.post('get_berita', { kategori: AppState.beritaKategori, kelola: isStaff(), halaman: 1, limit: 12, since: (AppState.beritaData && AppState.beritaData.v) || '' });
  if (!reqOk('berita', _g)) return res;
  if (res && res.ok && res.notModified && AppState.beritaData) {
    AppState.loadErr.berita = false;
    if (!silent && AppState.activeTab === 'berita') renderApp();
  } else if (res && res.ok) {
    AppState.beritaData = res;
    if (!AppState.beritaKategori) CacheStore.set('berita', res);
    AppState.loadErr.berita = false;
    if ((!silent || first) && AppState.activeTab === 'berita') renderApp();
  } else if (first) {
    AppState.loadErr.berita = true;
    if (AppState.activeTab === 'berita') renderApp();
  }
  return res;
}

async function loadLaporan(silent = false) {
  const first = !AppState.laporanData;
  const _g = reqGuard('laporan');
  const res = await ApiClient.post('get_laporan', {
    status_laporan: AppState.laporanFilterStatus,
    since: (AppState.laporanData && AppState.laporanData.v) || ''
  });
  if (!reqOk('laporan', _g)) return res;
  if (res && res.ok && res.notModified && AppState.laporanData) {
    AppState.loadErr.laporan = false;
    if (!silent && AppState.activeTab === 'laporan') renderApp();
  } else if (res && res.ok) {
    AppState.laporanData = res;
    if (!AppState.laporanFilterStatus) {
      CacheStore.set('laporan', res);
    }
    AppState.loadErr.laporan = false;
    if ((!silent || first) && AppState.activeTab === 'laporan') renderApp();
  } else if (first) {
    AppState.loadErr.laporan = true;
    if (AppState.activeTab === 'laporan') renderApp();
  }
  return res;
}

const WEB_SKM_API = 'https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
const WEB_SKM_FALLBACK_UNSUR = [
  { kode: 'u1', nama: 'Persyaratan', deskripsi: 'Kejelasan dan kesesuaian syarat pengurusan layanan.' },
  { kode: 'u2', nama: 'Sistem, Mekanisme, dan Prosedur', deskripsi: 'Alur dan kemudahan langkah pelayanan hingga selesai.' },
  { kode: 'u3', nama: 'Waktu Penyelesaian', deskripsi: 'Ketepatan dan kecepatan proses penyelesaian layanan.' },
  { kode: 'u4', nama: 'Biaya / Tarif', deskripsi: 'Keterbukaan informasi biaya dan kepastian bebas pungutan liar.' },
  { kode: 'u5', nama: 'Produk Layanan', deskripsi: 'Kesesuaian dan kerapian hasil layanan yang diterima.' },
  { kode: 'u6', nama: 'Kompetensi Pelaksana', deskripsi: 'Penguasaan, ketelitian, dan keterampilan petugas melayani.' },
  { kode: 'u7', nama: 'Perilaku Pelaksana', deskripsi: 'Kesopanan, keramahan, dan keadilan petugas saat melayani.' },
  { kode: 'u8', nama: 'Penanganan Pengaduan, Saran, dan Masukan', deskripsi: 'Kemudahan akses dan ketanggapan sekolah menindaklanjuti masukan.' },
  { kode: 'u9', nama: 'Sarana dan Prasarana', deskripsi: 'Kebersihan, kenyamanan, dan kelayakan fasilitas layanan.' }
];
const WEB_SKM_FALLBACK_SKALA = [
  { nilai: 1, label: 'Kurang' }, { nilai: 2, label: 'Cukup' },
  { nilai: 3, label: 'Baik' }, { nilai: 4, label: 'Sangat Baik' }
];

function _skmPeriodeNow() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function _buildSkmFormFromWeb(cfg) {
  const rawU = Array.isArray(cfg && cfg.unsur) && cfg.unsur.length ? cfg.unsur : WEB_SKM_FALLBACK_UNSUR;
  const rawS = Array.isArray(cfg && cfg.soal) ? cfg.soal : [];
  const peranList = Array.isArray(cfg && cfg.peran) && cfg.peran.length
    ? cfg.peran
    : ['Orang Tua / Wali Murid', 'Tamu / Masyarakat Umum', 'Alumni', 'Murid', 'Instansi / Mitra'];
  const layananList = Array.isArray(cfg && cfg.layanan) && cfg.layanan.length
    ? cfg.layanan
    : ['Informasi Umum & Kegiatan', 'SPMB / Pendaftaran Murid Baru', 'Legalisasi & Surat Keterangan', 'Mutasi & Administrasi Murid', 'Perpustakaan & UKS', 'Konsultasi & Komunikasi Orang Tua', 'Pengaduan / Aspirasi'];
  const skala = Array.isArray(cfg && cfg.skala) && cfg.skala.length ? cfg.skala : WEB_SKM_FALLBACK_SKALA;

  const roleCode = String((AppState.user && AppState.user.peran) || '').toLowerCase();
  const defaultPeran = roleCode === 'ortu'
    ? (peranList.find(p => /orang tua|wali/i.test(p)) || peranList[0])
    : roleCode === 'siswa'
      ? (peranList.find(p => /murid|siswa/i.test(p)) || peranList[0])
      : (peranList.find(p => /guru|tendik|pegawai/i.test(p)) || peranList[0]);
  if (!AppState.skmPeran) AppState.skmPeran = defaultPeran;
  if (!AppState.skmLayanan) AppState.skmLayanan = layananList[0];

  const roleLow = String(AppState.skmPeran || '').trim().toLowerCase();
  const svcLow = String(AppState.skmLayanan || '').trim().toLowerCase();
  const periode = _skmPeriodeNow();
  let sudah = false;
  try { sudah = localStorage.getItem('sis_skm_web_done_' + periode) === '1'; } catch (_) {}

  const bagian = rawU.map((u, i) => {
    const k = String(u.kode || u.kode_unsur || ('u' + (i + 1))).trim().toLowerCase();
    const nama = String(u.nama || u.nama_unsur || ('Unsur ' + (i + 1))).trim();
    const ket = String(u.deskripsi || '').trim();
    let qs = rawS.filter(s => {
      const sk = String(s.unsur || s.kode_unsur || '').trim().toLowerCase();
      if (sk !== k) return false;
      const tp = String(s.target_peran || 'semua').trim().toLowerCase();
      const okP = !tp || tp === 'semua' || tp.split(',').map(x => x.trim()).includes(roleLow);
      const tl = String(s.target_layanan || 'semua').trim().toLowerCase();
      const okL = !tl || tl === 'semua' || tl.split(',').map(x => x.trim()).includes(svcLow);
      return okP && okL;
    }).sort((a, b) => Number(a.urutan || 0) - Number(b.urutan || 0));

    if (!qs.length) {
      qs = [{ id: k.toUpperCase() + '.1', unsur: k, pertanyaan: 'Bagaimana penilaian Anda terhadap ' + nama + ' untuk layanan {layanan}?' }];
    }
    return {
      kode: k.toUpperCase(),
      nama,
      keterangan: ket,
      soal: qs.map(q => ({
        id: String(q.id || q.id_soal || '').trim(),
        teks: String(q.pertanyaan || '').replace(/\{layanan\}/gi, AppState.skmLayanan || 'sekolah'),
        tipe: 'SKALA',
        wajib: true
      }))
    };
  });

  const canFill = !(typeof isSiswa === 'function' && isSiswa());
  return {
    ok: true,
    sumber: 'web',
    v: 'web-' + periode,
    periode,
    label: 'Terintegrasi Website (' + periode + ')',
    buka: true,
    boleh_mengisi: canFill,
    sudah_mengisi: sudah,
    skala,
    peran_opsi: peranList,
    layanan_opsi: layananList,
    bagian,
    raw_cfg: { unsur: rawU, soal: rawS, peran: peranList, layanan: layananList, skala },
    saran_maks: 1000
  };
}

async function loadSkmForm(silent = false) {
  try {
    const resp = await fetch(WEB_SKM_API + '?action=publicSkmConfig', { mode: 'cors', credentials: 'omit' });
    const cfg = await resp.json();
    const mapped = _buildSkmFormFromWeb(cfg);
    AppState.skmForm = mapped;
    CacheStore.set('skm_form', mapped);
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return mapped;
  } catch (e) {
    if (!AppState.skmForm) {
      const fb = _buildSkmFormFromWeb(null);
      AppState.skmForm = fb;
    }
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return AppState.skmForm;
  }
}

async function loadSkmHasil(silent = false) {
  if (!isStaff()) return null;
  try {
    const resp = await fetch(WEB_SKM_API + '?action=publicSkmSummary', { mode: 'cors', credentials: 'omit' });
    const s = await resp.json();
    const n = Number(s && s.total_responden || 0);
    const mutuObj = (s && s.mutu) || {};
    const mapped = {
      ok: true,
      sumber: 'web',
      periode: (s && s.periode_terakhir) || _skmPeriodeNow(),
      label: 'Gabungan Web Publik + SIS',
      periode_tersedia: [{ periode: (s && s.periode_terakhir) || _skmPeriodeNow(), label: 'Semua Responden (Web + SIS)' }],
      min_responden: 1,
      buka: true,
      mutu_tabel: [
        { min: 88.47, mutu: 'A', kategori: 'Sangat Baik' },
        { min: 76.61, mutu: 'B', kategori: 'Baik' },
        { min: 65.00, mutu: 'C', kategori: 'Kurang Baik' },
        { min: 0, mutu: 'D', kategori: 'Tidak Baik' }
      ],
      sekolah: {
        n,
        ikm: s && s.ikm != null ? Number(s.ikm).toFixed(2) : null,
        mutu: mutuObj.kode || '',
        kategori: mutuObj.label || '',
        disamarkan: n < 1,
        unsur: ((s && s.unsur) || []).map(u => ({
          kode: u.kode,
          nama: u.nama,
          rata: u.rata,
          indeks: u.indeks != null ? Number(u.indeks).toFixed(2) : null,
          mutu: u.indeks == null ? '' : (u.indeks >= 88.47 ? 'A' : u.indeks >= 76.61 ? 'B' : u.indeks >= 65 ? 'C' : 'D')
        })),
        butir: []
      },
      partisipasi: { responden: n, sasaran: n, persen: 100 },
      per_peran: [],
      per_kelas: [],
      tren: [],
      saran_disamarkan: false,
      saran: []
    };
    AppState.skmHasil = mapped;
    CacheStore.set('skm_hasil', mapped);
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return mapped;
  } catch (e) {
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return null;
  }
}

async function loadPresensi(silent = false) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const _g = reqGuard('presensi');
  const res = await ApiClient.post('get_presensi', {
    kelas,
    tanggal: AppState.presensiTanggal,
    since: (AppState.presensiData && AppState.presensiData.v) || ''
  });
  if (!reqOk('presensi', _g)) return res;
  if (res && res.ok && res.notModified && AppState.presensiData) {
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  } else if (res && res.ok) {
    AppState.presensiData = res;
    AppState.presensiDraft = {};
    (res.siswa || []).forEach(sw => {
      AppState.presensiDraft[sw.id_siswa] = {
        status: sw.status || '',
        keterangan: sw.keterangan || ''
      };
    });
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadRekapPresensi(silent = false) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const _g = reqGuard('rekap_presensi');
  const res = await ApiClient.post('rekap_presensi', {
    kelas,
    bulan: AppState.rekapBulan
  });
  if (!reqOk('rekap_presensi', _g)) return res;
  if (res && res.ok) {
    AppState.rekapData = res;
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadDaftarSiswa(silent = false, kelasOpt = null) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(kelasOpt || AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const sameKelas = AppState.siswaData && String(AppState.siswaData.kelas || '') === String(kelas);
  const _g = reqGuard('daftar_siswa');
  const res = await ApiClient.post('daftar_siswa', { kelas, since: (sameKelas && AppState.siswaData.v) || '' });
  if (!reqOk('daftar_siswa', _g)) return res;
  if (res && res.ok && res.notModified && sameKelas) {
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  } else if (res && res.ok) {
    AppState.siswaData = res;
    CacheStore.set('daftar_siswa', res);
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadDaftarUsers(silent = false) {
  if (!AppState.user || AppState.user.peran !== 'admin') return null;
  const _g = reqGuard('daftar_users');
  const res = await ApiClient.post('daftar_users', {});
  if (!reqOk('daftar_users', _g)) return res;
  if (res && res.ok) {
    AppState.usersData = res;
    CacheStore.set('daftar_users', res);
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

function updateSyncBadge() {
  const el = document.getElementById('sync-indicator');
  if (!el) return;
  if (AppState.syncing) {
    el.innerHTML = `<span class="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200"><i class="ph ph-arrows-clockwise animate-spin"></i><span class="hidden sm:inline">Sinkronisasi</span></span>`;
  } else {
    el.innerHTML = `<button type="button" onclick="manualSyncAll()" title="Segarkan data terbaru" class="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-brand-700 bg-slate-100 hover:bg-brand-50 px-2.5 py-1.5 rounded-full transition"><i class="ph ph-arrows-clockwise text-sm"></i><span class="hidden sm:inline">Segarkan</span></button>`;
  }
}

async function manualSyncAll() {
  showToast('Menyegarkan data terbaru...', 'info', 1800);
  await refreshBeranda(true);
  if (AppState.activeTab === 'anak') await loadDetailAnak(false, true);
  else if (AppState.activeTab === 'dokumen') await loadDokumen(false);
  else if (AppState.activeTab === 'galeri') await loadGaleri(false);
  else if (AppState.activeTab === 'berita') await loadBerita(false);
  else if (AppState.activeTab === 'agenda') await loadAgenda(false);
  else if (AppState.activeTab === 'laporan') await loadLaporan(false);
  else if (AppState.activeTab === 'skm') {
    await loadSkmForm(false);
    if (isStaff()) await loadSkmHasil(false);
  } else if (AppState.activeTab === 'operasional') {
    if (AppState.guruSubTab === 'presensi') await loadPresensi(false);
    else if (AppState.guruSubTab === 'rekap') await loadRekapPresensi(false);
    else if (AppState.guruSubTab === 'biodata') await loadDaftarSiswa(false);
    else if (AppState.guruSubTab === 'akun') await loadDaftarUsers(false);
    else if (AppState.guruSubTab === 'koreksi') await loadKoreksi(false);
  }
  if (AppState.activeTab === 'anak' && AppState.anakSubTab === 'biodata') await loadBiodata(false);
}

/* ==========================================================================
 *  7. NAVIGASI TAB & REVALIDASI SENYAP SAAT PERPINDAHAN MENU
 * ======================================================================== */
function getNavItems() {
  const b = AppState.beranda || {};
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const laporanAktif = b.laporan_aktif || 0;
  const skmPerlu = b.skm && b.skm.perlu_diisi ? 1 : 0;

  if (isStaff()) {
    return [
      { id: 'beranda',       label: 'Beranda',       icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'operasional',   label: 'Kelas',         icon: 'ph-clipboard-text',      badge: pendingIzin + (AppState.koreksiMenunggu || 0), primary: true, group: 'Utama' },
      { id: 'info',          label: 'Info & Pesan',  icon: 'ph-megaphone',           badge: unreadInfo, primary: true, group: 'Utama' },
      { id: 'dokumen',       label: 'Dokumen',       icon: 'ph-folder-open',         badge: 0, primary: true,  group: 'Utama' },
      { id: 'gembira',       label: 'GEMBIRA',       icon: 'ph-star',                badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'bukaGembira()' },
  { id: 'kegiatan',      label: 'Kegiatan',      icon: 'ph-flag',                badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'bukaKegiatan()' },
      { id: 'kaih7',         label: '7KAIH',         icon: 'ph-check-square',        badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'buka7Kaih()' },
      { id: 'catatan',       label: 'Jurnal',       icon: 'ph-notebook',            badge: 0, primary: false, group: 'Aplikasi & Layanan', go: "location.href='catatan.html'" },
      { id: 'akademik',      label: 'Akademik',      icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      { id: 'ujian',         label: 'Ujian',         icon: 'ph-pencil-simple-line',  badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      ...(isAdminUser() ? [{ id: 'persuratan', label: 'Persuratan', icon: 'ph-file-text', badge: 0, primary: false, group: 'Aplikasi & Layanan' }] : []),
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', icon: 'ph-identification-card', badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      ...(isAdminUser() ? [{ id: 'web', label: 'Kelola Web', icon: 'ph-globe', badge: 0, primary: false, group: 'Aplikasi & Layanan', go: "location.href='web.html'" }] : []),
      { id: 'jadwal',        label: 'Jadwal',        icon: 'ph-calendar-blank',      badge: 0, primary: false, group: 'Informasi' },
      { id: 'agenda',        label: 'Agenda',        icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
      { id: 'berita',        label: 'Berita',        icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
      { id: 'galeri',        label: 'Galeri',        icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
      { id: 'karya',         label: 'Karya',         icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' },
      { id: 'laporan',       label: 'Laporan BSAN',  icon: 'ph-shield-warning',      badge: laporanAktif, primary: false, group: 'Informasi' },
      { id: 'skm',           label: 'Survei SKM',    icon: 'ph-chart-bar',           badge: skmPerlu, primary: false, group: 'Informasi' }
    ];
  }

  // Siswa: menu sendiri, tanpa urusan orang tua (Ananda, Lapor BSAN, SKM, Dokumen)
  if (isSiswa()) {
    return [
      { id: 'beranda',       label: 'Beranda',       icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'belajar',       label: 'Belajar',       icon: 'ph-books',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'ujian',         label: 'Ujian',         icon: 'ph-pencil-simple-line',  badge: ujianAktifCount(), primary: true, group: 'Utama' },
      { id: 'akademik',      label: 'Akademik',      icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Utama' },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', icon: 'ph-identification-card', badge: 0, primary: false, group: 'Utama' },
      { id: 'jadwal',        label: 'Jadwal',        icon: 'ph-calendar-blank',      badge: 0, primary: false, group: 'Informasi' },
      { id: 'agenda',        label: 'Agenda',        icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
      { id: 'info',          label: 'Info Sekolah',  icon: 'ph-megaphone',           badge: unreadInfo, primary: false, group: 'Informasi' },
      { id: 'berita',        label: 'Berita',        icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
      { id: 'galeri',        label: 'Galeri',        icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
      { id: 'karya',         label: 'Karya',         icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' }
    ];
  }

  // Fokus utama Orang Tua / Wali
  return [
    { id: 'beranda',       label: 'Beranda',          icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
    { id: 'anak',          label: 'Ananda',           icon: 'ph-heart-half',          badge: 0, primary: true,  group: 'Utama' },
    { id: 'jadwal',        label: 'Jadwal',           icon: 'ph-calendar-blank',      badge: 0, primary: true,  group: 'Utama' },
    { id: 'info',          label: 'Info Sekolah',     icon: 'ph-megaphone',           badge: unreadInfo, primary: true, group: 'Utama' },
    { id: 'akademik',      label: 'Akademik',         icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'kartu_pelajar', label: 'Kartu Pelajar',    icon: 'ph-identification-card', badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'persuratan',    label: 'Permohonan Surat', icon: 'ph-file-text',           badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'belajar',       label: 'Belajar',          icon: 'ph-books',               badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'laporan',       label: 'Lapor BSAN',       icon: 'ph-shield-warning',      badge: laporanAktif, primary: false, group: 'Akademik & Layanan' },
    ...(b.skm ? [{ id: 'skm', label: 'Survei SKM', icon: 'ph-star', badge: skmPerlu, primary: false, group: 'Akademik & Layanan' }] : []),
    { id: 'agenda',        label: 'Agenda',           icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
    { id: 'dokumen',       label: 'Dokumen',          icon: 'ph-folder-open',         badge: 0, primary: false, group: 'Informasi' },
    { id: 'berita',        label: 'Berita',           icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
    { id: 'galeri',        label: 'Galeri',           icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
    { id: 'karya',         label: 'Karya',            icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' }
  ];
}

function switchTab(tabId, subOpts = {}) {
  if (typeof sisCancelDebounces === 'function') sisCancelDebounces();
  if (AppState.beritaOpen) {
    AppState.beritaOpen = ''; AppState.beritaPage = null;
    try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {}
  }
  if (tabId === 'ujian' && isStaff() && typeof ujianBuka === 'function') { ujianBuka(); return; }
  if (AppState.activeTab && AppState.activeTab !== tabId) AppState._prevTab = AppState.activeTab;
  AppState.activeTab = tabId;
  if (tabId !== 'menu') AppState.menuSearch = '';
  if (tabId === 'agenda' && AppState.agendaFocus) {
    const ag = findAgenda(AppState.agendaFocus); AppState.agendaFocus = '';
    if (ag) { AppState.agendaBulan = ag.tanggal_mulai.slice(0, 7); AppState.agendaSel = ag.tanggal_mulai; if (!agPakai(AppState.agendaBulan)) AppState.agendaData = null; setTimeout(() => { if (AppState.activeTab === 'agenda') openAgendaDetail(ag.id_agenda); }, 200); }
  }
  if (tabId === 'galeri' && !subOpts.keepAlbum) { AppState.galeriAlbum = ''; AppState.galeriAlbumData = null; AppState.galIdx = 0; }
  if (subOpts.anakSubTab) AppState.anakSubTab = subOpts.anakSubTab;
  else if (tabId === 'anak') AppState.anakSubTab = 'menu';
  if (subOpts.infoSubTab) AppState.infoSubTab = subOpts.infoSubTab;
  else if (tabId === 'info') AppState.infoSubTab = 'pengumuman';
  if (subOpts.guruSubTab) AppState.guruSubTab = subOpts.guruSubTab;
  else if (tabId === 'operasional') AppState.guruSubTab = 'menu';
  if (subOpts.skmSubTab) AppState.skmSubTab = subOpts.skmSubTab;

  // 1. Render SEKETIKA dari cache lokal (0ms tanpa spinner)
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // 2. Revalidasi senyap di latar belakang (dilewati bila baru saja disinkronkan: hemat kuota)
  const _kunci = { beranda: 'beranda', anak: 'detailAnak', agenda: 'agendaData', dokumen: 'dokumenData', galeri: 'galeriData', karya: 'karyaData', berita: 'beritaData', laporan: 'laporanData', skm: 'skmForm' }[tabId];
  AppState._tabSync = AppState._tabSync || {};
  const _baru = _kunci && AppState[_kunci] && !subOpts.force && (Date.now() - (AppState._tabSync[tabId] || 0) < 45000);
  if (_kunci) AppState._tabSync[tabId] = Date.now();
  if (_baru) return;
  if (tabId === 'beranda') {
    refreshBeranda(false);
    if (isStaff()) loadDasbor(false);
  } else if (tabId === 'anak') {
    loadDetailAnak(false);
    loadBiodata(AppState.anakSubTab !== 'biodata');
    if (AppState.anakSubTab === 'presensi') loadRiwayatPresensiAnak(false);
  } else if (tabId === 'agenda') {
    loadAgenda(false);
  } else if (tabId === 'belajar') {
    belajarHangatkan();
  } else if (tabId === 'kartu_pelajar') {
    kpLoad(false);
  } else if (tabId === 'persuratan') {
    srtLoad(false);
  } else if (tabId === 'ujian') {
    ujianMuat(false);
  } else if (tabId === 'akademik') {
    akademikLoad(false);
  } else if (tabId === 'dokumen') {
    loadDokumen(false);
  } else if (tabId === 'galeri') {
    loadGaleri(false);
  } else if (tabId === 'karya') {
    loadKarya(false);
  } else if (tabId === 'berita') {
    loadBerita(false);
  } else if (tabId === 'laporan') {
    loadLaporan(false);
  } else if (tabId === 'skm') {
    loadSkmForm(false);
    if (isStaff()) {
      if (!AppState.skmForm || !AppState.skmForm.boleh_mengisi) AppState.skmSubTab = 'hasil';
      loadSkmHasil(false);
    }
  } else if (tabId === 'operasional' && isStaff()) {
    if (AppState.guruSubTab === 'presensi') loadPresensi(false);
    else if (AppState.guruSubTab === 'rekap') loadRekapPresensi(false);
    else if (AppState.guruSubTab === 'biodata') loadDaftarSiswa(false);
    else if (AppState.guruSubTab === 'akun') loadDaftarUsers(false);
    else if (AppState.guruSubTab === 'koreksi') loadKoreksi(false);
  }
}

function openMoreMenuDrawer() {
  switchTab('menu');
}


/* ==================== FIREBASE RTDB SIGNAL POLLER (0 KONEKSI PERSISTEN, v8.47) ==================== */
(function () {
  if (typeof window === 'undefined' || !window.fetch) return;
  if (location.search.indexOf('demo=1') >= 0) return;
  var FB_SIGNALS_URL = 'https://sdn1godegan-sis-default-rtdb.asia-southeast1.firebasedatabase.app/signals.json';
  var POLL_MS = 45000;
  var seenVer = {};
  var initialized = false;
  var pollTimer = null;
  var busy = false;

  function handleSignal(mod, data) {
    if (!mod || !data || !data.ver) return;
    var prev = seenVer[mod];
    seenVer[mod] = data.ver;
    if (!initialized || prev === undefined || String(prev) === String(data.ver)) return;
    try {
      localStorage.setItem('sis_fb_sig_' + mod, String(data.ver));
      window.dispatchEvent(new CustomEvent('sis:signal', { detail: { modul: mod, ver: data.ver, label: data.label || '', updated_at: data.updated_at || '' } }));
    } catch (_) {}
    var role = '';
    try { role = String((window.AppState && AppState.user && AppState.user.role) || localStorage.getItem('sis_role') || '').toLowerCase(); } catch (_) {}
    var isOrtu = role === 'ortu' || role === 'orang_tua' || role === 'wali';
    var aud = String(data.audience || 'guru').toLowerCase();
    if (isOrtu && aud === 'guru') return;
    if (!isOrtu && aud === 'ortu') return;
    if (typeof showToast === 'function' && data.label) {
      showToast('Pembaruan ' + mod.toUpperCase() + ': ' + data.label, 'info');
    }
  }

  function pollOnce() {
    if (busy || document.hidden) return;
    busy = true;
    fetch(FB_SIGNALS_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data !== 'object') { initialized = true; return; }
        Object.keys(data).forEach(function (k) { handleSignal(k, data[k]); });
        initialized = true;
      })
      .catch(function () {})
      .then(function () { busy = false; });
  }

  function startPoll() {
    stopPoll();
    if (document.hidden) return;
    pollOnce();
    pollTimer = setInterval(pollOnce, POLL_MS);
  }

  function stopPoll() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(startPoll, 1200); });
  } else {
    setTimeout(startPoll, 1200);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPoll();
    else startPoll();
  });
  window.addEventListener('pagehide', stopPoll);
  window.addEventListener('beforeunload', stopPoll);
  /* Router Targeted Refresh untuk event 'sis:signal' (v8.47) */
  var REFRESH_THROTTLE_MS = 5000;
  var lastRefreshAt = {};
  var BERANDA_MODS = { beranda: 1, kegiatan: 1, agenda: 1, berita: 1, web: 1, info: 1, pengumuman: 1, sis: 1 };
  window.__SIS_DIRTY_MODS = window.__SIS_DIRTY_MODS || {};
  window.addEventListener('sis:signal', function (ev) {
    var d = (ev && ev.detail) || {};
    var mod = String(d.modul || '').toLowerCase();
    if (!mod) return;
    window.__SIS_DIRTY_MODS[mod] = d.ver || Date.now();
    if (document.hidden) return;
    var now = Date.now();
    if (now - (lastRefreshAt[mod] || 0) < REFRESH_THROTTLE_MS) return;
    lastRefreshAt[mod] = now;
    if (BERANDA_MODS[mod] && typeof refreshBeranda === 'function' && window.AppState && AppState.token) {
      refreshBeranda(false);
    }
  });
})();

'use strict';

/* ==========================================================================
 *  8. AUTENTIKASI: LOGIN, SESI & WAJIB GANTI PIN
 * ======================================================================== */
function saveSession() {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}session`, JSON.stringify({
      token: AppState.token,
      user: AppState.user,
      wajibGantiPin: AppState.wajibGantiPin,
      links: AppState.links
    }));
  } catch (_) {}
}

function loadSession() {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}session`);
    if (!raw) return false;
    const s = JSON.parse(raw);
    if (!s || !s.token || !s.user) return false;
    AppState.token = s.token;
    AppState.user = s.user;
    AppState.wajibGantiPin = Boolean(s.wajibGantiPin);
    if (s.links) AppState.links = onlyLinks(s.links);
    return true;
  } catch (_) {
    return false;
  }
}

function handleSessionExpired() {
  Perf.reset();
  resetPilihanPengguna();
  AppState.token = '';
  AppState.user = null;
  AppState.beranda = null;
  AppState._ujianTok = null; try { localStorage.removeItem('ujian_tok'); } catch (_) {} if (typeof akResetState === 'function') akResetState();
  try { localStorage.removeItem(`${STORAGE_PREFIX}session`); } catch (_) {}
  renderApp();
  showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'warning');
}

const LOGIN_ROLE_META = {
  ortu:  { label: 'Ortu',  userLbl: 'Username / NIS Anak', ph: 'Contoh: ortu_budi atau NIS' },
  siswa: { label: 'Siswa', userLbl: 'NIS Siswa',           ph: 'Masukkan NIS siswa' },
  guru:  { label: 'Guru',  userLbl: 'ID / Username Guru',   ph: 'Masukkan ID guru' },
  admin: { label: 'Admin', userLbl: 'ID / Username Admin',  ph: 'Masukkan ID admin' }
};

function getLastLoginRole() {
  try {
    const r = localStorage.getItem('sis_last_role');
    return LOGIN_ROLE_META[r] ? r : 'ortu';
  } catch (_) { return 'ortu'; }
}

function syncLoginRoleUi(role) {
  const m = LOGIN_ROLE_META[role] || LOGIN_ROLE_META.ortu;
  const lbl = document.getElementById('login-user-lbl');
  const inp = document.getElementById('login-username');
  if (lbl) lbl.textContent = m.userLbl;
  if (inp) inp.placeholder = m.ph;
  try { localStorage.setItem('sis_last_role', role); } catch (_) {}
}

function renderLoginView() {
  const selRole = getLastLoginRole();
  const meta = LOGIN_ROLE_META[selRole];
  return `
    <div class="lg-page">
      <div class="lg-theme">${themeButtonHtml()}</div>
      <div class="lg-shell view-enter">
        <aside class="lg-brand">
          <div class="lg-logo-box">
            <img src="logo-sekolah.png?v=6.81" alt="Logo SD Negeri 1 Godegan" />
          </div>
          <div>
            <h1 class="lg-brand-title">SD Negeri 1 Godegan</h1>
            <p class="lg-brand-sub">Satu Pintu Digital Sekolah · Srandakan, Bantul</p>
          </div>
          <div class="lg-feats">
            <div class="lg-feat"><i class="ph-bold ph-check-circle"></i><span>Presensi harian, perilaku &amp; 7KAIH</span></div>
            <div class="lg-feat"><i class="ph-bold ph-exam"></i><span>Ujian Digital &amp; Bank Soal</span></div>
            <div class="lg-feat"><i class="ph-bold ph-identification-card"></i><span>Kartu Pelajar &amp; Persuratan resmi</span></div>
          </div>
        </aside>

        <section class="lg-form-pane">
          <h2 class="lg-head-title">Masuk ke Portal</h2>
          <p class="lg-head-sub">Pilih peran lalu masukkan akun dan PIN Anda.</p>

          <form id="form-login" novalidate>
            <div class="lg-roles" id="role-selector" role="radiogroup" aria-label="Pilih peran">
              ${Object.entries(LOGIN_ROLE_META).map(([id, r]) => `
                <label class="lg-role">
                  <input type="radio" name="peran" value="${id}" class="sr-only" ${id === selRole ? 'checked' : ''} />
                  <span>${r.label}</span>
                </label>
              `).join('')}
            </div>

            <div style="margin-bottom:12px">
              <label id="login-user-lbl" for="login-username" class="lg-lbl">${meta.userLbl}</label>
              <div class="lg-inp-wrap">
                <i class="ph ph-user lg-inp-ico"></i>
                <input id="login-username" name="username" type="text" required autocomplete="username"
                  placeholder="${meta.ph}" class="lg-inp" />
              </div>
            </div>

            <div>
              <label for="login-pin" class="lg-lbl">PIN</label>
              <div class="lg-inp-wrap">
                <i class="ph ph-lock-key lg-inp-ico"></i>
                <input id="login-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" required autocomplete="current-password"
                  placeholder="4–8 digit PIN" class="lg-inp lg-inp-pin" />
                <button type="button" id="toggle-pin-vis" aria-label="Tampilkan PIN" class="lg-eye">
                  <i class="ph ph-eye text-lg"></i>
                </button>
              </div>
            </div>

            <div id="login-err" class="lg-err" role="alert"></div>

            <button type="submit" id="btn-login-submit" data-nobusy class="lg-btn">
              <span>Masuk</span>
            </button>
          </form>

          <div class="lg-foot">
            <span>Lupa PIN? Hubungi wali kelas/operator.</span>
            <a href="ujian.html" class="lg-ujian-link"><i class="ph-bold ph-arrow-square-out"></i> Kode Ujian</a>
          </div>
          ${typeof pwaRowHtml === 'function' ? pwaRowHtml() : ''}
        </section>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = document.getElementById('form-login');
  const toggleBtn = document.getElementById('toggle-pin-vis');
  const pinInput = document.getElementById('login-pin');
  const errBox = document.getElementById('login-err');
  const showErr = (msg) => {
    if (errBox) { errBox.textContent = msg; errBox.classList.add('on'); }
    showToast(msg, 'error');
  };
  const clearErr = () => {
    if (errBox) { errBox.textContent = ''; errBox.classList.remove('on'); }
  };

  document.querySelectorAll('#role-selector input[name="peran"]').forEach(el => {
    el.addEventListener('change', () => { clearErr(); syncLoginRoleUi(el.value); });
  });
  if (toggleBtn && pinInput) {
    toggleBtn.onclick = () => {
      const isPass = pinInput.type === 'password';
      pinInput.type = isPass ? 'text' : 'password';
      toggleBtn.innerHTML = `<i class="ph ${isPass ? 'ph-eye-slash' : 'ph-eye'} text-lg"></i>`;
    };
  }
  if (!form) return;
  form.addEventListener('input', clearErr);
  form.onsubmit = async (e) => {
    e.preventDefault();
    clearErr();
    const btn = document.getElementById('btn-login-submit');
    const fd = new FormData(form);
    const username = String(fd.get('username') || '').trim();
    const pin = String(fd.get('pin') || '').trim();
    const peran = String(fd.get('peran') || '').trim();

    if (!username || !pin) {
      showErr('ID pengguna dan PIN wajib diisi.');
      return;
    }
    try { localStorage.setItem('sis_last_role', peran); } catch (_) {}
    btn.disabled = true;
    btn.innerHTML = `<i class="ph ph-spinner animate-spin text-lg"></i><span>Memverifikasi Akun...</span>`;

    try {
      const res = await ApiClient.post('login', { username, pin, peran }, { quiet: true });
      if (!res || !res.ok) {
        showErr((res && res.message) || 'Gagal masuk. Periksa kembali ID dan PIN Anda.');
        btn.disabled = false;
        btn.innerHTML = `<span>Masuk</span>`;
        return;
      }

      AppState.loadErr = {};
      AppState.beranda = null;
      resetPilihanPengguna();
      AppState.token = res.token;
      AppState.user = res.user;
      AppState.wajibGantiPin = Boolean(res.wajib_ganti_pin);
      if (res.links) AppState.links = onlyLinks(res.links);
      saveSession();

      // Muat cache lama user ini jika ada agar langsung tampil 0ms
      hydrateAllFromCache();
      // Server menyertakan data beranda di respons login (hemat satu putaran): langsung tampil lengkap tanpa kerangka.
      const bawa = !!(res.beranda && res.beranda.ok && !res.wajib_ganti_pin);
      if (bawa) applyBeranda(res.beranda);
      AppState.activeTab = 'beranda';
      renderApp();

      // Sapaan tampil bersamaan dengan menu (tidak menunggu server); data beranda menyusul di latar belakang
      showToast(`Selamat datang, ${res.user.nama_tampilan}!`, 'success');
      if (bawa) berandaSesudahTerpasang(); else await refreshBeranda(true);
      scheduleBackgroundPrefetch();
      Push.configure().then(() => { renderApp(); return Push.resume(); }).catch(() => {});
      Notif.proses();
    } catch (err) {
      showErr('Koneksi ke server terganggu. Periksa jaringan internet Anda.');
      btn.disabled = false;
      btn.innerHTML = `<span>Masuk</span>`;
    }
  };
}

function renderForcePinChangeView() {
  const sukarela = Boolean(AppState.gantiPinSukarela);
  return `
    <div class="min-h-screen flex items-center justify-center p-4 bg-slate-900/95">
      <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-7 view-enter">
        <div class="w-12 h-12 rounded-2xl ${sukarela ? 'bg-brand-50 text-brand-700' : 'bg-amber-100 text-amber-700'} flex items-center justify-center mb-4">
          <i class="ph-fill ${sukarela ? 'ph-lock-key' : 'ph-shield-warning'} text-2xl"></i>
        </div>
        <h2 class="text-lg font-bold text-slate-900">${sukarela ? 'Ganti PIN Akun' : 'Perbarui PIN Keamanan Anda'}</h2>
        <p class="text-sm text-slate-600 mt-1.5 leading-relaxed">
          ${sukarela ? 'Masukkan PIN saat ini lalu buat PIN baru yang mudah Anda ingat.' : 'Demi keamanan data keluarga dan sekolah, Anda wajib mengganti PIN bawaan sebelum menggunakan layanan portal.'}
        </p>
        <form id="form-force-pin" class="mt-5 space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">PIN Lama / Bawaan</label>
            <input type="password" name="pin_lama" inputmode="numeric" maxlength="8" required
              placeholder="Masukkan PIN saat ini"
              class="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">PIN Baru (4–8 Digit Angka)</label>
            <input type="password" name="pin_baru" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required
              placeholder="Buat PIN baru yang mudah diingat"
              class="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Konfirmasi PIN Baru</label>
            <input type="password" name="pin_konfirm" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required
              placeholder="Ulangi PIN baru"
              class="w-full px-3.5 py-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
          </div>
          <div class="flex gap-2.5 pt-2">
            ${sukarela
              ? `<button type="button" onclick="AppState.wajibGantiPin=false; AppState.gantiPinSukarela=false; renderApp()" class="px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200">Batal</button>`
              : `<button type="button" onclick="doLogout()" class="px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200">Keluar</button>`}
            <button type="submit" id="btn-save-force-pin" class="flex-1 py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm shadow-lg shadow-brand-700/20">
              Simpan PIN Baru
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function bindForcePinEvents() {
  const form = document.getElementById('form-force-pin');
  if (!form) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const pinLama = String(fd.get('pin_lama') || '').trim();
    const pinBaru = String(fd.get('pin_baru') || '').trim();
    const pinKonf = String(fd.get('pin_konfirm') || '').trim();
    if (!/^\d{4,8}$/.test(pinBaru)) {
      showToast('PIN baru harus 4 sampai 8 digit angka.', 'warning');
      return;
    }
    if (pinBaru !== pinKonf) {
      showToast('Konfirmasi PIN baru tidak cocok.', 'warning');
      return;
    }
    const btn = document.getElementById('btn-save-force-pin');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const res = await ApiClient.post('ganti_pin', { pin_lama: pinLama, pin_baru: pinBaru });
    if (!res || !res.ok) {
      showToast((res && res.message) || 'Gagal mengganti PIN.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan PIN Baru';
      return;
    }
    AppState.token = res.token;
    if (res.user) AppState.user = res.user;   // server hanya mengirim token baru; data pengguna tetap yang lama (jangan dikosongkan → halaman login)
    AppState.wajibGantiPin = false;
    AppState.gantiPinSukarela = false;
    saveSession();
    showToast('PIN berhasil diperbarui!', 'success');
    renderApp();
    await refreshBeranda(true);
    scheduleBackgroundPrefetch();
  };
}

async function doLogout() {
  const token = AppState.token;
  Perf.flush(); Perf.reset(); resetPilihanPengguna();
  const pushSub = Push.currentId();
  try { localStorage.removeItem(`sis_push_${(AppState.user && AppState.user.id_user) || ''}`); } catch (_) {}
  if (typeof sisCancelDebounces === 'function') sisCancelDebounces();
  if (typeof resetReqGuards === 'function') resetReqGuards();
  if (typeof ApiClient !== 'undefined' && typeof ApiClient.clearPending === 'function') ApiClient.clearPending();
  CacheStore.clearUserCache();
  AppState.token = '';
  AppState.user = null;
  AppState.beranda = null;
  AppState.detailAnak = null;
  AppState.dasbor = null;
  AppState.dasborKelas = '';
  AppState.detailError = false;
  AppState.dokumenData = null;
  AppState.galeriData = null; AppState.galeriAlbumData = null; AppState.galeriAlbum = '';
  AppState.beritaData = null;
  AppState.karyaData = null; AppState.karyaJenis = ''; AppState.karyaKelas = ''; AppState.karyaKelola = false; AppState.karyaSiswa = '';
  AppState.menuSearch = ''; AppState._prevTab = 'beranda'; AppState.anakSubTab = 'menu';
  AppState.presensiAnakData = null; AppState.presensiAnakBulan = currentMonthIso(); AppState.presensiAnakLoading = false;
  AppState.laporanData = null;
  AppState.skmForm = null;
  AppState.skmHasil = null;
  AppState.ujianData = null; AppState._ujianBusy = false; AppState._ujianTok = null; try { localStorage.removeItem('ujian_tok'); } catch (_) {} if (typeof akResetState === 'function') akResetState(); AppState.belajarData = {}; AppState.belajarErr = {}; AppState.belajarKelas = ''; AppState.belajarMapel = ''; AppState.belajarQ = ''; AppState._belajarList = [];
  AppState.loadErr = {}; AppState.biodataErr = false; AppState.koreksiErr = false;
  AppState.agendaData = null; AppState.biodataData = null; AppState.koreksiData = null; AppState.koreksiMenunggu = 0; AppState.agendaBulan = currentMonthIso(); AppState.agendaSel = '';
  AppState.srtPermohonan = null; AppState.srtAgenda = null; AppState.srtPermohonanErr = ''; AppState.srtAgendaErr = ''; AppState.srtLoading = false; AppState.srtTab = ''; AppState.srtStatus = 'ALL'; AppState.srtQ = ''; AppState.srtOwnerId = '';
  try { localStorage.removeItem(`${STORAGE_PREFIX}session`); } catch (_) {}
  renderApp();
  if (token) {
    ApiClient.post('logout', pushSub ? { token, onesignal_id: pushSub } : { token }).catch(() => {});
  }
}

/* ==========================================================================
 *  9. KOMPONEN SHELL UTAMA (HEADER, SIDEBAR & BOTTOM NAV)
 * ======================================================================== */
function renderAppShell(contentHtml) {
  const u = AppState.user;
  const roleInfo = ROLE_META[u.peran] || ROLE_META.ortu;
  const navItems = getNavItems();
  const primaryNav = navItems.filter(n => n.primary);
  const b = AppState.beranda || {};
  const totalNotifUnread = (b.belum_dibaca || 0) + (b.info_belum_dibaca || 0);

  return `
    <div class="min-h-screen flex bg-slate-50">
      <!-- Sidebar Desktop (lg+) -->
      <aside class="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div class="p-5 border-b border-slate-100 flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-sm">
            <img src="logo-sekolah.png?v=6.81" alt="Logo SDN 1 Godegan" class="w-full h-full object-contain" />
          </div>
          <div class="min-w-0">
            <div class="text-sm font-extrabold text-slate-900 truncate">SDN 1 Godegan</div>
            <div class="text-[11px] font-medium text-slate-500 truncate">Sistem Informasi Terpadu</div>
          </div>
        </div>

        <nav class="flex-1 p-3 space-y-1 overflow-y-auto">
          <button type="button" onclick="switchTab('menu')"
            class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${AppState.activeTab === 'menu' ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
            <span class="flex items-center gap-3 min-w-0">
              ${sisIcon('i-grid', 20)}
              <span class="truncate">Semua Menu</span>
            </span>
          </button>
          ${(() => {
            let lastGrp = '';
            return navItems.map(it => {
              const active = !it.go && AppState.activeTab === it.id;
              const sideSvg = { beranda:'i-home', operasional:'i-check', info:'i-mega', dokumen:'i-doc', jadwal:'i-clock', agenda:'i-cal', berita:'i-news', galeri:'i-img', karya:'i-palette', ujian:'i-edit', belajar:'i-book', laporan:'i-shield', skm:'i-chart', anak:'i-kids', akademik:'i-chart', kartu_pelajar:'i-doc', persuratan:'i-doc', gembira:'i-star', kaih7:'i-check', web:'i-news' }[it.id] || 'i-grid';
              const grpHdr = (it.group && it.group !== lastGrp)
                ? `<div class="px-3.5 pt-3 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">${esc(it.group)}</div>`
                : '';
              if (it.group) lastGrp = it.group;
              const clickJs = it.go ? esc(it.go) : `switchTab('${it.id}')`;
              return `${grpHdr}
                <button type="button" onclick="${clickJs}"
                  class="w-full flex items-center justify-between px-3.5 py-2 rounded-2xl text-sm font-semibold transition ${active ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
                  <span class="flex items-center gap-3 min-w-0">
                    ${sisIcon(sideSvg, 20)}
                    <span class="truncate">${esc(it.label)}</span>
                  </span>
                  ${it.badge > 0 ? `<span class="px-2 py-0.5 text-[11px] font-bold rounded-full ${active ? 'bg-white text-brand-800' : 'bg-amber-400 text-amber-950'}">${it.badge}</span>` : ''}
                </button>`;
            }).join('');
          })()}
        </nav>

        <!-- Kartu Profil di Bawah Sidebar -->
        <div class="p-3 border-t border-slate-100">
          <button type="button" onclick="switchTab('profil')"
            class="w-full flex items-center gap-3 p-2.5 rounded-2xl transition text-left ${AppState.activeTab === 'profil' ? 'bg-brand-50' : 'hover:bg-slate-100'}">
            ${renderAvatar(u, 'w-10 h-10 text-xs')}
            <div class="min-w-0 flex-1">
              <div class="text-xs font-bold text-slate-900 truncate">${esc(u.nama_tampilan)}</div>
              <div class="text-[11px] text-slate-500 truncate">${esc(roleInfo.label)}</div>
            </div>
            <i class="ph ph-gear text-slate-400 text-lg"></i>
          </button>
        </div>
      </aside>

      <!-- Area Konten Utama -->
      <div class="flex-1 lg:pl-64 flex flex-col min-w-0">
        <!-- Header Atas (mobile disembunyikan di Beranda agar tidak dobel dengan hero) -->
        <header class="sis-hdr sticky top-0 z-20 px-4 sm:px-6 h-16 ${AppState.activeTab === 'beranda' ? 'hidden lg:flex' : 'flex'} items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="lg:hidden sis-hdr-logo w-9 h-9 p-1 flex items-center justify-center shrink-0">
              <img src="logo-sekolah.png?v=6.81" alt="Logo SDN 1 Godegan" class="w-full h-full object-contain" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h1 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${esc(AppState.activeTab === 'info' && AppState.infoSubTab === 'notifikasi' ? 'Notifikasi' : (navItems.find(n => n.id === AppState.activeTab) || {}).label || (AppState.activeTab === 'menu' ? 'Semua Menu' : AppState.activeTab === 'profil' ? 'Profil' : 'SDN 1 Godegan'))}</h1>
                <span class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${roleInfo.badge}">
                  <i class="ph-fill ${roleInfo.icon}"></i>
                  ${esc(roleInfo.label)}
                </span>
              </div>
              ${AppState.activeTab === 'beranda' ? '' : `<p class="text-[11px] text-slate-500 flex items-center gap-1.5 truncate">
                <span class="sis-hdr-dot" aria-hidden="true"></span>
                <span class="truncate">${b.hari_ini ? esc(formatTanggalId(b.hari_ini)) : 'SDN 1 Godegan'}</span>
                <span class="hidden sm:inline opacity-60">·</span>
                <span class="hidden sm:inline font-semibold text-slate-600 sis-live-clock-short">${sisFormatClock(false)}</span>
              </p>`}
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <div id="sync-indicator" class="hidden sm:block"></div>
            <span class="hidden sm:block">${themeButtonHtml()}</span>

            <button type="button" onclick="switchTab('info', { infoSubTab: 'notifikasi' })" aria-label="Notifikasi"
              class="sis-hdr-pill relative w-9 h-9 flex items-center justify-center">
              ${sisIcon('i-bell', 18)}
              ${totalNotifUnread > 0 ? `<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[11px] font-bold flex items-center justify-center">${totalNotifUnread > 99 ? '99+' : totalNotifUnread}</span>` : ''}
            </button>

            <button type="button" onclick="switchTab('profil')" aria-label="Profil Pengguna"
              class="lg:hidden flex items-center gap-2 p-0.5 rounded-full hover:bg-slate-100 transition">
              ${renderAvatar(u, 'w-9 h-9 text-xs')}
            </button>
          </div>
        </header>

        <!-- Konten Dinamis Halaman -->
        <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 ${AppState.activeTab === 'beranda' ? 'pt-0 lg:pt-5' : 'pt-5'} safe-pb">
          ${contentHtml}
        </main>
      </div>

      <!-- Navigasi Bawah Mobile (< lg): Beranda · Jadwal · [Menu] · Peran · Profil -->
      <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 sis-tab5" aria-label="Navigasi utama">
        ${(() => {
          const navSvg = { beranda: 'i-home', jadwal: 'i-clock', operasional: 'i-check', belajar: 'i-book', anak: 'i-kids' };
          const btn = (it) => {
            if (!it) return '';
            const active = AppState.activeTab === it.id;
            return `<button type="button" onclick="switchTab('${it.id}')" class="sis-tab5-btn ${active ? 'on' : ''}">
              <span class="b">${sisIcon(navSvg[it.id] || 'i-home', 23)}
              ${it.badge > 0 ? `<span class="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center justify-center">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
              <span class="truncate max-w-[68px]">${esc(it.label)}</span></button>`;
          };
          const homeItem = navItems.find(n => n.id === 'beranda');
          const jadwalItem = navItems.find(n => n.id === 'jadwal') || { id: 'jadwal', label: 'Jadwal', badge: 0 };
          const roleTabId = isStaff() ? 'operasional' : isSiswa() ? 'belajar' : 'anak';
          const roleItem = navItems.find(n => n.id === roleTabId) || navItems[1];
          const menuOn = AppState.activeTab === 'menu';
          const profilOn = AppState.activeTab === 'profil';
          return btn(homeItem)
            + btn(jadwalItem)
            + `<button type="button" onclick="switchTab('menu')" aria-label="Semua Menu" class="sis-tab5-fab ${menuOn ? 'on' : ''}">
                <span class="c">${sisIcon('i-grid', 26)}</span>
                <span>Menu</span></button>`
            + btn(roleItem)
            + `<button type="button" onclick="switchTab('profil')" class="sis-tab5-btn ${profilOn ? 'on' : ''}">
                <span class="b">${sisIcon('i-user', 23)}</span>
                <span>Profil</span></button>`;
        })()}
      </nav>
    </div>
  `;
}

function renderAvatar(u, sizeClass = 'w-10 h-10 text-sm') {
  const url = safeHref(u && u.foto_url);
  if (url) {
    return `<img src="${esc(url)}" alt="${esc(u.nama_tampilan)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" class="${sizeClass} rounded-xl object-cover border border-slate-200 shrink-0" />
            <div style="display:none" class="${sizeClass} rounded-xl bg-brand-100 text-brand-800 font-bold items-center justify-center shrink-0">${esc(getInitials(u.nama_tampilan))}</div>`;
  }
  return `<div class="${sizeClass} rounded-xl bg-brand-100 text-brand-800 font-bold flex items-center justify-center shrink-0">${esc(getInitials(u && u.nama_tampilan))}</div>`;
}

function renderExternalAppsGrid() {
  const l = AppState.links || {};
  const apps = [
    { key: 'mpi', url: safeHref(l.mpi), title: 'Rumah MPI', desc: 'Media Pembelajaran Interaktif', icon: 'ph-book-open-text', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
  ].filter(a => a.url);

  if (!apps.length) return '';
  return `
    <div class="mt-4 pt-4 border-t border-slate-100">
      <div class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">Ekosistem Aplikasi Sekolah</div>
      <div class="grid grid-cols-1 gap-2">
        ${apps.map(a => `
          <a href="${esc(a.url)}" target="_blank" rel="noopener noreferrer"
            class="flex items-center justify-between p-3 rounded-2xl border ${a.cls} hover:opacity-90 transition">
            <div class="flex items-center gap-3 min-w-0">
              <i class="ph-fill ${a.icon} text-xl shrink-0"></i>
              <div class="min-w-0">
                <div class="text-xs font-bold truncate">${esc(a.title)}</div>
                <div class="text-[11px] opacity-80 truncate">${esc(a.desc)}</div>
              </div>
            </div>
            <i class="ph-bold ph-arrow-up-right text-base shrink-0"></i>
          </a>
        `).join('')}
      </div>
    </div>
  `;
}

/* ---------- JAM DIGITAL WIB (berbasis serverNow(), 1 interval global) ---------- */
function sisFormatClock(withSec = true) {
  const ms = typeof serverNow === 'function' ? serverNow() : Date.now();
  const d = new Date(ms + (7 * 3600 * 1000)); // WIB (UTC+7)
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return withSec ? `${hh}:${mm}:${ss} WIB` : `${hh}:${mm} WIB`;
}
function sisTickClock() {
  const full = sisFormatClock(true);
  const short = sisFormatClock(false);
  document.querySelectorAll('.sis-live-clock').forEach(el => { if (el.textContent !== full) el.textContent = full; });
  document.querySelectorAll('.sis-live-clock-short').forEach(el => { if (el.textContent !== short) el.textContent = short; });
}
if (!window._sisClockTimer) {
  window._sisClockTimer = setInterval(sisTickClock, 1000);
}

'use strict';

/* ==========================================================================
 *  10. HALAMAN BERANDA (ORANG TUA / SISWA & OPERASIONAL GURU/ADMIN)
 * ======================================================================== */

/* ===== Desain gaya aplikasi layanan: ubin menu berwarna ===== */
const TILE_STYLE = {
  beranda: 'bg-brand-50 text-brand-700', operasional: 'bg-emerald-50 text-emerald-600', info: 'bg-amber-50 text-amber-600',
  dokumen: 'bg-sky-50 text-sky-600', jadwal: 'bg-indigo-50 text-indigo-600', berita: 'bg-rose-50 text-rose-600',
  galeri: 'bg-violet-50 text-violet-600', laporan: 'bg-orange-50 text-orange-600', skm: 'bg-teal-50 text-teal-600',
  anak: 'bg-pink-50 text-pink-600', agenda: 'bg-cyan-50 text-cyan-700', karya: 'bg-fuchsia-50 text-fuchsia-600'
};
const TILE_SVG = {
  beranda: 'i-home', operasional: 'i-check', rekap: 'i-chart', izin: 'i-send', info: 'i-mega',
  dokumen: 'i-doc', jadwal: 'i-clock', agenda: 'i-cal', berita: 'i-news', galeri: 'i-img',
  karya: 'i-palette', laporan: 'i-shield', skm: 'i-chart', anak: 'i-kids', belajar: 'i-book',
  ujian: 'i-edit', mpi: 'i-book', profil: 'i-user', persuratan: 'i-doc', kartu_pelajar: 'i-doc', akun: 'i-shield', koreksi: 'i-edit', akademik: 'i-chart', gembira: 'i-star', kaih7: 'i-check', web: 'i-news', perilaku: 'i-star', _: 'i-grid'
};
const TILE_TONE = {
  operasional: 'sis-tone-t1', rekap: 'sis-tone-t2', izin: 'sis-tone-t3', info: 'sis-tone-t4',
  berita: 'sis-tone-t5', jadwal: 'sis-tone-t1', agenda: 'sis-tone-t3', galeri: 'sis-tone-t4',
  karya: 'sis-tone-t5', dokumen: 'sis-tone-t6', laporan: 'sis-tone-t5', skm: 'sis-tone-t6',
  anak: 'sis-tone-t1', belajar: 'sis-tone-t2', ujian: 'sis-tone-t3', mpi: 'sis-tone-t6',
  profil: 'sis-tone-t2', persuratan: 'sis-tone-t3', kartu_pelajar: 'sis-tone-t2', akun: 'sis-tone-t6', koreksi: 'sis-tone-t6', akademik: 'sis-tone-t1', gembira: 'sis-tone-t5', kaih7: 'sis-tone-t2', web: 'sis-tone-t1', perilaku: 'sis-tone-t5'
};
function tileHtml(it, onclickJs) {
  const svgId = TILE_SVG[it.id] || 'i-grid';
  const tone = TILE_TONE[it.id] || 'sis-tone-t1';
  return `
    <button type="button" onclick="${onclickJs}" class="sis-menu-tile">
      <span class="sis-menu-ic ${tone}">${sisIcon(svgId, 26)}${it.badge > 0 ? `<span class="sis-menu-dot">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
      <span class="sis-menu-lbl">${esc(it.label)}</span>
    </button>`;
}
/** Ubin layanan di beranda: pintasan utama menurut peran + tombol "Semua Menu". */
function renderLayananGrid() {
  const b = AppState.beranda || {};
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const koreksi = AppState.koreksiMenunggu || 0;
  const laporanAktif = b.laporan_aktif || 0;
  const ujianAktif = typeof ujianAktifCount === 'function' ? ujianAktifCount() : 0;
  let tiles;
  if (isAdminUser()) {
    tiles = [
      { id: 'operasional', label: 'Presensi', badge: 0, go: "switchTab('operasional',{guruSubTab:'presensi'})" },
      { id: 'rekap', label: 'Rekap', badge: 0, go: "switchTab('operasional',{guruSubTab:'rekap'})" },
      { id: 'izin', label: 'Izin Siswa', badge: pendingIzin, go: "switchTab('operasional',{guruSubTab:'izin'})" },
      { id: 'gembira', label: 'GEMBIRA', badge: 0, go: "bukaGembira()" },
      { id: 'kaih7', label: '7KAIH', badge: 0, go: "buka7Kaih()" },
      { id: 'web', label: 'Kelola Web', badge: 0, go: "location.href='web.html'" },
      { id: 'persuratan', label: 'Persuratan', badge: 0, go: "switchTab('persuratan')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" }
    ];
  } else if (isStaff()) {
    tiles = [
      { id: 'operasional', label: 'Presensi', badge: 0, go: "switchTab('operasional',{guruSubTab:'presensi'})" },
      { id: 'rekap', label: 'Rekap', badge: 0, go: "switchTab('operasional',{guruSubTab:'rekap'})" },
      { id: 'izin', label: 'Izin Siswa', badge: pendingIzin, go: "switchTab('operasional',{guruSubTab:'izin'})" },
      { id: 'gembira', label: 'GEMBIRA', badge: 0, go: "bukaGembira()" },
      { id: 'kaih7', label: '7KAIH', badge: 0, go: "buka7Kaih()" },
      { id: 'ujian', label: 'Ujian', badge: 0, go: "switchTab('ujian')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'jadwal', label: 'Jadwal', badge: 0, go: "switchTab('jadwal')" }
    ];
  } else if (isSiswa()) {
    tiles = [
      { id: 'belajar', label: 'Belajar', badge: 0, go: "switchTab('belajar')" },
      { id: 'ujian', label: 'Ujian', badge: ujianAktif, go: "switchTab('ujian')" },
      { id: 'jadwal', label: 'Jadwal', badge: 0, go: "switchTab('jadwal')" },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', badge: 0, go: "switchTab('kartu_pelajar')" },
      { id: 'agenda', label: 'Agenda', badge: 0, go: "switchTab('agenda')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'karya', label: 'Karya', badge: 0, go: "switchTab('karya')" },
      { id: 'akademik', label: 'Akademik', badge: 0, go: "switchTab('akademik')" }
    ];
  } else {
    tiles = [
      { id: 'anak', label: 'Ananda', badge: 0, go: "switchTab('anak')" },
      { id: 'izin', label: 'Ajukan Izin', badge: 0, go: "switchTab('anak',{anakSubTab:'izin'})" },
      { id: 'perilaku', label: 'Perilaku', badge: 0, go: "switchTab('anak',{anakSubTab:'gembira'})" },
      { id: 'akademik', label: 'Akademik', badge: 0, go: "switchTab('akademik')" },
      { id: 'persuratan', label: 'Surat', badge: 0, go: "switchTab('persuratan')" },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', badge: 0, go: "switchTab('kartu_pelajar')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'laporan', label: 'Lapor BSAN', badge: laporanAktif, go: "switchTab('laporan')" }
    ];
  }
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-extrabold text-slate-900">Layanan</h3>
        <button type="button" onclick="switchTab('menu')" class="text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua menu →</button>
      </div>
      <div class="sis-card p-4">
        <div class="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-4">
          ${tiles.slice(0, 8).map(t => tileHtml(t, t.go, t.st)).join('')}
        </div>
      </div>
    </section>`;
}

let _bslideIdx = 0, _bslidePauseUntil = 0, _bslideTimer = null;
function sisBeritaGo(idx) {
  const track = document.getElementById('sis-bslide-track');
  if (!track) return;
  const total = track.children.length;
  if (total <= 1) return;
  _bslideIdx = ((idx % total) + total) % total;
  track.scrollTo({ left: _bslideIdx * (track.clientWidth + 12), behavior: 'smooth' });
  sisBeritaSyncDots();
}
function sisBeritaSyncDots() {
  const dots = document.querySelectorAll('#sis-bslide-dots .sis-bslide-dot');
  dots.forEach((d, i) => d.classList.toggle('on', i === _bslideIdx));
}
function sisBeritaPause() { _bslidePauseUntil = Date.now() + 8000; }
function sisBeritaOnScroll(el) {
  if (!el || !el.clientWidth || window.innerWidth >= 640) return;
  const idx = Math.round(el.scrollLeft / (el.clientWidth + 12));
  if (idx !== _bslideIdx && idx >= 0 && idx < el.children.length) {
    _bslideIdx = idx;
    sisBeritaSyncDots();
  }
}
function sisBeritaInitAuto() {
  if (_bslideTimer) return;
  _bslideTimer = setInterval(() => {
    if (document.hidden || window.innerWidth >= 640 || AppState.activeTab !== 'beranda') return;
    if (Date.now() < _bslidePauseUntil) return;
    const track = document.getElementById('sis-bslide-track');
    if (track && track.children.length > 1) sisBeritaGo(_bslideIdx + 1);
  }, 5000);
}

/** Slider berita terbaru di beranda: maks. 3 berita, full-width auto-slide di HP, grid 3 kolom di desktop. */
function renderBeritaSlider() {
  const list = ((AppState.beranda && AppState.beranda.berita_terbaru) || []).slice(0, 3);
  if (!list.length) return '';
  if (_bslideIdx >= list.length) _bslideIdx = 0;
  sisBeritaInitAuto();
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-news', 20)}</span><span>Berita Kegiatan</span></h3>
        <button type="button" onclick="switchTab('berita')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua Berita →</button>
      </div>
      <div id="sis-bslide-track" class="sis-bslide-track no-scrollbar pb-1"
        ontouchstart="sisBeritaPause()" onpointerdown="sisBeritaPause()" onscroll="sisBeritaOnScroll(this)">
        ${list.map(x => {
          const img = safeHref(x.foto_kecil || x.foto_url);
          return `
          <button type="button" onclick="openBeritaDetail(${ja(x.id_berita)})"
            class="sis-bslide-card snap-center shrink-0 rounded-3xl overflow-hidden relative text-left bg-brand-800 shadow-sm active:scale-[.99] transition">
            ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover" onerror="this.style.display='none'" />` : `<div class="absolute inset-0 flex items-center justify-center text-white/30">${sisIcon('i-news', 40)}</div>`}
            <div class="absolute inset-0 sis-bslide-scrim"></div>
            <div class="absolute left-0 right-0 bottom-0 p-3.5 text-white">
              <span class="inline-block text-[11px] font-bold uppercase tracking-wide bg-white/20 backdrop-blur px-2 py-0.5 rounded-full">${esc(x.kategori)}</span>
              <div class="text-sm font-extrabold leading-snug mt-1.5 line-clamp-2">${esc(x.judul)}</div>
              <div class="text-[11px] text-white/80 mt-0.5">${esc(x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '')}${x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase()) ? ' • Kelas ' + esc(x.target_kelas) : ''}</div>
            </div>
          </button>`;
        }).join('')}
      </div>
      ${list.length > 1 ? `<div id="sis-bslide-dots" class="sis-bslide-dots">${list.map((_, i) => `<button type="button" data-nobusy aria-label="Berita ${i + 1}" onclick="sisBeritaPause(); sisBeritaGo(${i})" class="sis-bslide-dot${i === _bslideIdx ? ' on' : ''}"></button>`).join('')}</div>` : ''}
    </section>`;
}

/** Bagian Karya Pilihan di beranda (maks. 3 karya unggulan dari get_beranda). */
function renderKaryaPilihan() {
  const list = ((AppState.beranda && AppState.beranda.karya_pilihan) || []);
  if (!list.length) return '';
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-palette', 20)}</span><span>Karya Pilihan Siswa</span></h3>
        <button type="button" onclick="switchTab('karya')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua Karya →</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${list.slice(0, 3).map(it => {
          const img = safeHref(it.foto_kecil || it.foto_url || it.foto_besar);
          const meta = typeof karyaJenisMeta === 'function' ? karyaJenisMeta(it.jenis) : { label: it.jenis || 'Karya', icon: 'ph-palette', cls: 'bg-fuchsia-50 text-fuchsia-700' };
          return `
            <button type="button" onclick="openKaryaDetail(${ja(it.id_karya)})"
              class="text-left bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md active:scale-[.99] transition flex flex-col">
              <div class="relative w-full bg-slate-100" style="aspect-ratio:16/10">
                ${img ? `<img src="${esc(img)}" alt="${esc(it.judul)}" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'" />`
                      : `<div class="absolute inset-0 flex items-center justify-center ${meta.cls}"><i class="ph-fill ${meta.icon} text-4xl opacity-80"></i></div>`}
                <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-amber-950 shadow-sm inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>
              </div>
              <div class="p-3">
                <div class="text-xs font-extrabold text-slate-900 line-clamp-1">${esc(it.judul)}</div>
                <div class="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">${esc(it.nama_panggilan || 'Siswa')}${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}</div>
              </div>
            </button>`;
        }).join('')}
      </div>
    </section>`;
}

function renderBerandaView() {
  if (!AppState.beranda) {
    if (AppState.loadErr.beranda) return Skel.fail("retryLoad('beranda')", 'Beranda belum dapat dimuat.');
    // Belum ada data server: sapaan, tanggal, dan menu layanan tidak bergantung pada data → tampil langsung; hanya isinya yang menunggu.
    const iso = todayIso();
    return `
    <div class="space-y-5 view-enter">
      ${berandaBanner({ hari_ini: iso }, namaHariIni(iso))}
      ${renderLayananGrid()}
      <div role="status" aria-label="Memuat beranda" class="space-y-3"><div class="skel h-5 w-40 rounded-lg"></div><div class="skel h-24 rounded-3xl"></div><div class="skel h-40 rounded-3xl"></div></div>
    </div>`;
  }
  const b = AppState.beranda;
  const hariSekarang = namaHariIni(b.hari_ini);
  const infoHari = getInfoHariIni(b, hariSekarang);
  const hariLibur = infoHari.hariLibur;

  return `
    <div class="space-y-5 view-enter">
      ${berandaBanner(b, hariSekarang, infoHari)}

      ${infoHari.liburAgenda ? '' : renderLiburBanner()}

      ${isStaff() ? renderDasborStaf(infoHari.hariLibur) : ''}
      ${berandaStatusAnak(b, infoHari)}

      ${renderLayananGrid()}

      ${isSiswa() ? berandaMateri() : ''}

      ${renderAgendaTerdekat()}

      ${renderBeritaSlider()}

      ${renderKaryaPilihan()}

      ${hariLibur
        ? berandaInfo(b)
        : `<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            ${berandaJadwal(b, hariSekarang, hariLibur, infoHari)}
            ${berandaInfo(b)}
          </div>`}

      ${renderPushBanner()}

      ${isSiswa() ? '' : berandaSkm(b)}

      ${berandaGaleri(b)}
    </div>
  `;
}

function parseJamRange(str) {
  const m = String(str || '').match(/(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  return { start: (+m[1]) * 60 + (+m[2]), end: (+m[3]) * 60 + (+m[4]), label: `${m[1].padStart(2,'0')}.${m[2]} – ${m[3].padStart(2,'0')}.${m[4]}` };
}

function fmtMenit(total) {
  const h = Math.floor(total / 60), m = total % 60;
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

/** Sisipkan baris "Istirahat" otomatis bila ada jeda >= 10 menit antar pelajaran di kelas yang sama. */
function withIstirahatRows(list) {
  if (!Array.isArray(list) || list.length < 2) return list || [];
  const kelasSet = new Set(list.map(j => String(j.kelas || '').toUpperCase()).filter(Boolean));
  if (kelasSet.size > 1) return list;
  const withR = list.map((j, i) => ({ j, r: parseJamRange(j.waktu_belajar), i }));
  withR.sort((a, b) => {
    if (a.r && b.r) return a.r.start - b.r.start;
    if (a.r) return -1;
    if (b.r) return 1;
    return a.i - b.i;
  });
  const out = [];
  for (let i = 0; i < withR.length; i++) {
    out.push(withR[i].j);
    const cur = withR[i], nxt = withR[i + 1];
    if (cur.r && nxt && nxt.r && nxt.r.start - cur.r.end >= 10) {
      out.push({
        _istirahat: true,
        durasi: nxt.r.start - cur.r.end,
        label: `${fmtMenit(cur.r.end)} – ${fmtMenit(nxt.r.start)}`
      });
    }
  }
  return out;
}

function findJadwalBerlangsung(b, hariSekarang) {
  const list = ((b && b.jadwal) || []).filter(j => j.hari === hariSekarang);
  if (!list.length) return { current: null, next: null, mode: 'empty' };
  const nowMs = typeof serverNow === 'function' ? serverNow() : Date.now();
  const d = new Date(nowMs);
  const mins = d.getHours() * 60 + d.getMinutes();
  const parsed = list.map(j => ({ j, r: parseJamRange(j.waktu_belajar) })).filter(x => x.r).sort((a, b) => a.r.start - b.r.start);
  if (!parsed.length) return { current: null, next: list[0], mode: 'upcoming' };
  const curIdx = parsed.findIndex(x => mins >= x.r.start && mins < x.r.end);
  if (curIdx >= 0) {
    return { current: parsed[curIdx].j, currentTime: parsed[curIdx].r.label, next: parsed[curIdx + 1] ? parsed[curIdx + 1].j : null, nextTime: parsed[curIdx + 1] ? parsed[curIdx + 1].r.label.split(' – ')[0] : '', mode: 'live' };
  }
  const nextIdx = parsed.findIndex(x => x.r.start > mins);
  if (nextIdx >= 0) {
    const nextItem = parsed[nextIdx];
    const prevItem = nextIdx > 0 ? parsed[nextIdx - 1] : null;
    const sameKelas = prevItem && (!prevItem.j.kelas || !nextItem.j.kelas || String(prevItem.j.kelas).toUpperCase() === String(nextItem.j.kelas).toUpperCase());
    if (prevItem && sameKelas && prevItem.r.end <= mins && nextItem.r.start - prevItem.r.end >= 10) {
      return {
        current: null,
        mode: 'break',
        breakRange: `${fmtMenit(prevItem.r.end)} – ${fmtMenit(nextItem.r.start)}`,
        breakMins: nextItem.r.start - prevItem.r.end,
        next: nextItem.j,
        nextTime: nextItem.r.label.split(' – ')[0]
      };
    }
    return { current: null, next: nextItem.j, nextTime: nextItem.r.label.split(' – ')[0], mode: 'upcoming' };
  }
  return { current: null, next: null, mode: 'done' };
}

function getInfoHariIni(b, hariSekarang) {
  const isWeekend = hariSekarang === 'Minggu' || (hariSekarang === 'Sabtu' && !!(b && b.lima_hari_sekolah));
  const liburAgenda = String((b && b.libur_hari_ini) || '').trim();
  const hariLibur = isWeekend || !!liburAgenda;
  const today = String((b && b.hari_ini) || '');
  const agendaHariIni = ((b && b.agenda_terdekat) || []).filter(a =>
    a && a.kategori !== 'Libur' && a.tanggal_mulai && a.tanggal_selesai && today &&
    a.tanggal_mulai <= today && a.tanggal_selesai >= today
  );
  return { isWeekend, liburAgenda, hariLibur, agendaHariIni };
}

/** Kepala beranda hijau sekolah + kartu melayang "Sedang berlangsung" berbasis serverNow(). */
function berandaBanner(b, hariSekarang, infoHariOpt) {
  const u = AppState.user;
  const totalNotif = (b.belum_dibaca || 0) + (b.info_belum_dibaca || 0);
  const infoHari = infoHariOpt || getInfoHariIni(b, hariSekarang);
  const hariLibur = infoHari.hariLibur;
  const st = hariLibur ? { mode: 'holiday' } : findJadwalBerlangsung(b, hariSekarang);
  const _wibH = new Date(((typeof serverNow === 'function' ? serverNow() : Date.now()) + 7 * 3600 * 1000)).getUTCHours();
  const sapaanWaktu = _wibH < 11 ? 'Selamat pagi,' : _wibH < 15 ? 'Selamat siang,' : _wibH < 18 ? 'Selamat sore,' : 'Selamat malam,';

  let heroInner = '';
  if (st.mode === 'live' && st.current) {
    const j = st.current;
    heroInner = `
      <span class="sis-live-badge"><i class="sis-live-dot"></i>Sedang berlangsung</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">${esc(j.mata_pelajaran)}</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(st.currentTime || j.waktu_belajar || '-')}</span>
        ${j.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(j.kelas)}</span>` : ''}
        ${j.guru_pengampu ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(j.guru_pengampu)}</span>` : ''}
      </div>
      ${st.next ? `<div class="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-between text-xs"><span class="sis-mute">Berikutnya</span><b class="font-bold truncate ml-2">${esc(st.next.mata_pelajaran)}${st.nextTime ? ` · ${esc(st.nextTime)}` : ''}</b></div>` : ''}`;
  } else if (st.mode === 'break' && st.next) {
    heroInner = `
      <span class="sis-live-badge !bg-amber-100 !text-amber-900"><i class="ph-bold ph-coffee"></i>Waktu istirahat</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">Istirahat (${esc(st.breakMins)} menit)</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(st.breakRange)}</span>
        ${st.next.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(st.next.kelas)}</span>` : ''}
      </div>
      <div class="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-between text-xs"><span class="sis-mute">Berikutnya</span><b class="font-bold truncate ml-2">${esc(st.next.mata_pelajaran)}${st.nextTime ? ` · ${esc(st.nextTime)}` : ''}</b></div>`;
  } else if (st.mode === 'upcoming' && st.next) {
    const j = st.next;
    heroInner = `
      <span class="sis-live-badge"><i class="ph-bold ph-clock"></i>Pelajaran berikutnya</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">${esc(j.mata_pelajaran)}</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(j.waktu_belajar || st.nextTime || '-')}</span>
        ${j.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(j.kelas)}</span>` : ''}
        ${j.guru_pengampu ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(j.guru_pengampu)}</span>` : ''}
      </div>`;
  } else if (st.mode === 'holiday') {
    const isAgendaLibur = !!infoHari.liburAgenda;
    heroInner = `
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-start gap-2.5 min-w-0 flex-1">
          <span class="w-8 h-8 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 mt-0.5"><i class="ph-bold ph-sun text-sm"></i></span>
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold text-slate-800 leading-snug">Tidak ada pembelajaran hari ini</div>
            <div class="text-[11px] font-medium sis-mute mt-0.5 leading-snug break-words">${isAgendaLibur ? esc(infoHari.liburAgenda) : 'Hari libur akhir pekan'}</div>
          </div>
        </div>
        <button type="button" onclick="switchTab('${isAgendaLibur ? 'agenda' : 'jadwal'}')" class="px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-bold shrink-0 hover:bg-brand-100 transition">${isAgendaLibur ? 'Agenda' : 'Jadwal'}</button>
      </div>`;
  } else {
    heroInner = `
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="sis-live-badge"><i class="ph-bold ph-calendar-check"></i>${st.mode === 'done' ? 'Pelajaran hari ini selesai' : 'Jadwal hari ini'}</span>
          <h3 class="text-base sm:text-lg font-extrabold mt-2">${st.mode === 'done' ? 'Waktunya beristirahat & mengulang materi' : 'Belum ada jadwal aktif saat ini'}</h3>
        </div>
        <button type="button" onclick="switchTab('jadwal')" class="px-3 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold shrink-0">Lihat Jadwal</button>
      </div>`;
  }

  const _namaRaw = String(u.nama_tampilan || '').trim();
  const _mWali = _namaRaw.match(/^([^(]+?)\s*\([^)]+\)\s*$/);
  const namaUtama = _mWali ? _mWali[1].trim() : _namaRaw;
  const _sudahAdaSapaan = /^(bapak|ibu|bp\.?|bpk\.?|bu)\b/i.test(namaUtama);
  const sapaanTampil = (u.peran === 'ortu' && !_sudahAdaSapaan)
    ? `${sapaanWaktu} Bapak/Ibu`
    : sapaanWaktu;

  return `
  <div>
    <div class="sis-hero-top">
      <div class="flex items-center justify-between gap-3 relative z-10">
        <div class="flex-1 min-w-0">
          <div class="text-xs font-medium text-emerald-100/85">${esc(sapaanTampil)}</div>
          <div class="text-[17px] sm:text-xl font-extrabold truncate leading-tight mt-0.5">${esc(namaUtama)}</div>
        </div>
        <div class="flex lg:hidden items-center gap-2 shrink-0">
          <button type="button" onclick="switchTab('info', { infoSubTab: 'notifikasi' })" aria-label="Notifikasi" class="sis-hero-bell">
            ${sisIcon('i-bell', 21)}
            ${totalNotif > 0 ? '<span class="dot"></span>' : ''}
          </button>
          <button type="button" onclick="switchTab('profil')" aria-label="Profil" class="shrink-0 rounded-full overflow-hidden ring-2 ring-amber-300/70 shadow-sm">
            ${renderAvatar(u, 'w-10 h-10 text-xs font-extrabold')}
          </button>
        </div>
      </div>
    </div>
    <div class="sis-hero-card">
      <div class="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
        <span class="inline-flex items-center gap-1.5 min-w-0 truncate">
          <i class="ph ph-calendar-blank text-brand-700 text-sm shrink-0"></i>
          <span class="truncate">${esc(hariSekarang)}, ${esc(formatTanggalId(b.hari_ini))}</span>
        </span>
        <span class="sis-live-clock-short inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold tabular-nums shrink-0">${typeof sisFormatClock === 'function' ? sisFormatClock(false) : ''}</span>
      </div>
      ${heroInner}
      ${!hariLibur && infoHari.agendaHariIni.length ? `
        <button type="button" onclick="openAgendaDetail(${ja(infoHari.agendaHariIni[0].id_agenda)})"
          class="mt-3 pt-2.5 w-full text-left border-t border-dashed border-slate-200 flex items-center justify-between gap-2 text-xs hover:opacity-80 transition">
          <span class="inline-flex items-center gap-1.5 min-w-0 text-slate-700">
            <span class="text-brand-700 shrink-0">${sisIcon('i-cal', 14)}</span>
            <span class="font-semibold shrink-0">Agenda hari ini:</span>
            <span class="font-bold text-slate-900 truncate">${esc(infoHari.agendaHariIni[0].judul)}</span>
          </span>
          <span class="text-[11px] font-bold text-brand-700 shrink-0">${infoHari.agendaHariIni.length > 1 ? `+${infoHari.agendaHariIni.length - 1} lainnya` : 'Detail →'}</span>
        </button>` : ''}
    </div>
  </div>`;
}

/** Ajakan mengisi SKM bila survei aktif dan belum diisi. */
function berandaSkm(b) {
  return `
  ${b.skm && b.skm.perlu_diisi ? `
    <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
          <i class="ph-fill ph-star text-xl"></i>
        </div>
        <div>
          <div class="text-sm font-bold text-amber-950">Survei Kepuasan Masyarakat (${esc(b.skm.label)})</div>
          <p class="text-xs text-amber-800 mt-0.5">Isi ±1 menit untuk membantu sekolah meningkatkan layanan.</p>
        </div>
      </div>
      <button type="button" onclick="switchTab('skm', { skmSubTab: 'isi' })"
        class="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition">
        Isi Survei Sekarang
      </button>
    </div>
  ` : ''}
  `;
}

/** Kartu status presensi tiap anak (orang tua/siswa) — adaptif 1 anak penuh / >1 anak 2 kolom. */
function berandaStatusAnak(b, infoHariOpt) {
  const list = (b && b.daftar_anak) || [];
  if (!list.length) return '';
  const single = list.length === 1;
  const hariSekarang = namaHariIni(b.hari_ini);
  const hariLibur = (infoHariOpt || getInfoHariIni(b, hariSekarang)).hariLibur;
  if (hariLibur) return '';
  return `
    <section>
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-kids', 20)}</span>
          <span>${isSiswa() ? 'Kehadiranmu Hari Ini' : 'Status Ananda Hari Ini'}</span>
        </h3>
        ${isSiswa() ? '' : `<button type="button" onclick="openFormIzinModal()"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition whitespace-nowrap shrink-0">
          ${sisIcon('i-send', 15)}
          <span>Ajukan Izin</span>
        </button>`}
      </div>
      <div class="grid grid-cols-1 ${single ? '' : 'md:grid-cols-2'} gap-3.5">
        ${list.map(anak => {
          const pres = (b.presensi_hari_ini || []).find(p => p.id_siswa === anak.id_siswa);
          const st = pres && pres.status ? PRESENSI_META[pres.status] : null;
          const badgeCls = st ? st.cls : (hariLibur ? 'bg-brand-50 text-brand-700 border-brand-200' : 'bg-slate-100 text-slate-600 border-slate-200');
          const badgeTxt = st ? st.label : (hariLibur ? 'Hari Libur' : 'Belum Tercatat');
          return `
            <div class="sis-card p-4 sm:p-5 hover:border-brand-300 transition ${single ? 'flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4' : ''}">
              <div class="flex items-center justify-between gap-3 ${single ? 'lg:flex-1 min-w-0' : ''}">
                <div class="flex items-center gap-3.5 min-w-0">
                  <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 font-extrabold text-sm flex items-center justify-center border border-brand-100 shrink-0">
                    ${esc(getInitials(anak.nama_siswa))}
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${esc(anak.nama_siswa)}</div>
                    <div class="text-xs sis-mute">Kelas ${esc(anak.kelas)} • Absen #${esc(anak.no_absen)}</div>
                  </div>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold border shrink-0 ${badgeCls}">
                  ${esc(badgeTxt)}
                </span>
              </div>
              ${pres && pres.keterangan ? `<div class="${single ? 'lg:hidden' : 'mt-2.5'} text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">${esc(pres.keterangan)}</div>` : ''}
              ${isSiswa() ? '' : `<button type="button" onclick="AppState.selectedChildId=${ja(anak.id_siswa)}; switchTab('anak', { anakSubTab: 'menu' })"
                class="${single ? 'w-full lg:w-auto lg:px-5 lg:shrink-0 mt-0' : 'w-full mt-3.5'} py-2.5 px-4 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition whitespace-nowrap">
                <span>Lihat Perkembangan</span>
                <span aria-hidden="true">→</span>
              </button>`}
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function berandaJadwal(b, hariSekarang, hariLibur, infoHariOpt) {
  const infoHari = infoHariOpt || getInfoHariIni(b, hariSekarang);
  const isLibur = hariLibur || infoHari.hariLibur;
  if (isLibur) return '';
  const jadwalHariIni = (b.jadwal || []).filter(j => j.hari === hariSekarang);
  const agToday = infoHari.agendaHariIni;
  return `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-clock', 20)}</span>
          <span>Jadwal Belajar (${esc(hariSekarang)})</span>
        </h3>
        <button type="button" onclick="switchTab('jadwal')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Semua Hari →
        </button>
      </div>
      ${agToday.length ? `
        <div class="mb-3 space-y-1.5">
          ${agToday.slice(0, 2).map(a => `
            <button type="button" onclick="openAgendaDetail(${ja(a.id_agenda)})"
              class="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100/70 transition">
              <span class="flex items-center gap-2 min-w-0">
                <span class="text-amber-700 shrink-0">${sisIcon('i-cal', 15)}</span>
                <span class="text-xs font-bold text-amber-950 truncate">${esc(a.judul)}</span>
              </span>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-200 shrink-0">${esc(a.kategori || 'Agenda')}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
      ${jadwalHariIni.length ? `
        <div class="space-y-2.5">
          ${withIstirahatRows(jadwalHariIni.slice(0, 5)).map(j => j._istirahat ? `
            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-dashed border-amber-200 text-amber-900">
              <span class="inline-flex items-center gap-1.5 text-xs font-bold"><i class="ph-bold ph-coffee"></i>Istirahat</span>
              <span class="text-[11px] font-semibold">${esc(j.label)} (${esc(j.durasi)} menit)</span>
            </div>` : `
            <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-brand-100 text-brand-800">Kls ${esc(j.kelas)}</span>
                  <span class="text-xs font-semibold text-slate-500">${esc(j.waktu_belajar || '-')}</span>
                </div>
                <div class="text-sm font-bold text-slate-900 mt-1 truncate">${esc(j.mata_pelajaran)}</div>
                <div class="text-[11px] text-slate-500 truncate">
                  ${esc(j.guru_pengampu || '')} ${(() => { const sLbl = typeof resolveSeragamPekan === 'function' ? resolveSeragamPekan(j.seragam, hariSekarang, typeof jadwalMingguKe === 'function' ? jadwalMingguKe(b.hari_ini, hariSekarang) : 1, j.mata_pelajaran, b.hari_ini) : j.seragam; return sLbl ? `• Seragam: ${esc(sLbl)}` : ''; })()}
                </div>
              </div>
              ${safeHref(j.link_mpi) ? `
                <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                  class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0 transition">
                  MPI
                </a>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="text-center py-5 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          ${isLibur
            ? `<div class="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-brand-50 text-brand-700 mb-2">${sisIcon('i-cal', 20)}</div>
               <p class="text-sm font-extrabold text-brand-800">${esc(infoHari.liburAgenda || 'Selamat berlibur!')}</p>
               <p class="text-xs text-slate-500 mt-0.5">${infoHari.liburAgenda ? `Sesuai agenda sekolah, tidak ada pembelajaran hari ${esc(hariSekarang)}.` : `Hari ${esc(hariSekarang)} libur sekolah. Sampai jumpa hari Senin.`}</p>
               ${infoHari.liburAgenda ? `<button type="button" onclick="switchTab('agenda')" class="mt-3 px-3.5 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition">Lihat Agenda</button>` : ''}`
            : `<i class="ph ph-sun text-2xl text-slate-400"></i><p class="text-xs font-medium text-slate-500 mt-1">Tidak ada jadwal pelajaran terjadwal untuk hari ${esc(hariSekarang)}.</p>`}
        </div>
      `}
    </section>
  `;
}

function berandaInfo(b) {
  const infoTerbaru = (b.info || []).slice(0, 3);
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-1">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-mega', 18)}</span>
          <span>Pengumuman Terbaru</span>
        </h3>
        <button type="button" onclick="switchTab('info')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Lihat Semua →
        </button>
      </div>
      ${infoTerbaru.length ? `
        <div class="sis-list-card">
          ${infoTerbaru.map(inf => {
            const scope = (isStaff() || (inf.target_kelas && !['SEMUA','ALL'].includes(String(inf.target_kelas).toUpperCase()))) ? sasaranLabel(inf.target_kelas) : '';
            const wkt = String(sisFormatWaktuIndo(inf.waktu_buat) || '').replace(/\s*20\d{2},?\s*/, ' · ').replace(/^\s*·\s*/, '');
            return `
            <button type="button" onclick="openInfoDetailModal(${ja(inf.id_info)})"
              class="sis-list-row flex-col items-stretch gap-1 ${inf._sudah_baca ? '' : 'is-unread'}">
              <div class="flex items-center justify-between gap-2 w-full">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 truncate min-w-0">
                  ${!inf._sudah_baca ? `<span class="w-1.5 h-1.5 rounded-full bg-brand-600 shrink-0"></span>` : ''}
                  <span class="truncate">${esc(scope || inf.kategori)}</span>
                </span>
                <span class="text-[11px] text-slate-400 whitespace-nowrap shrink-0">${esc(wkt)}</span>
              </div>
              <div class="text-sm font-bold text-slate-900 truncate w-full">${esc(inf.judul)}</div>
              <p class="text-xs text-slate-500 line-clamp-1 m-0 w-full">${esc(inf.isi_pesan)}</p>
            </button>`;
          }).join('')}
        </div>
      ` : `
        <div class="sis-list-card text-center py-5 px-4">
          <i class="ph ph-newspaper text-2xl text-slate-400"></i>
          <p class="text-xs font-medium text-slate-500 mt-1">Belum ada pengumuman sekolah terbaru.</p>
        </div>
      `}
    </section>
  `;
}

/** Sorotan galeri (bila ada foto). */
function berandaGaleri(b) {
  const slider = b.galeri_slider || [];
  return `
  ${slider.length ? `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-img', 20)}</span>
          <span>Sorotan Kegiatan Sekolah</span>
        </h3>
        <button type="button" onclick="switchTab('galeri')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Buka Galeri →
        </button>
      </div>
      <div class="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
        ${slider.map(g => `
          <button type="button" onclick="openLightboxModal(${ja(g.foto_besar || g.foto_url)}, ${ja(g.judul)}, ${ja(g.keterangan || g.album)})"
            class="w-56 sm:w-64 shrink-0 group text-left rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
            <div class="aspect-[16/10] w-full overflow-hidden bg-slate-200">
              <img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="${esc(g.judul)}" loading="lazy"
                onerror="this.src='https://placehold.co/480x300/e2e8f0/475569?text=Galeri+Sekolah'"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
            </div>
            <div class="p-3 bg-white">
              <div class="text-[11px] font-bold text-brand-700 uppercase">${esc(g.album)}</div>
              <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(g.judul)}</div>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  ` : ''}
  `;
}

function sisFormatWaktuIndo(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return s;
  const bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const mm = parseInt(m[2], 10);
  const dd = parseInt(m[3], 10);
  const tgl = `${dd} ${bln[mm - 1] || m[2]} ${m[1]}`;
  return (m[4] && m[5]) ? `${tgl}, ${m[4]}.${m[5]}` : tgl;
}

'use strict';

/* ==========================================================================
 *  11. HALAMAN ANANDA: 7KAIH (0–7 SALAT, 0–4 NON-SALAT), GEMBIRA & IZIN
 * ======================================================================== */
function presensiStatusMeta(code) {
  const k = String(code || '').toUpperCase().trim();
  if (k === 'H' || k === 'HADIR') return { code: 'H', label: 'Hadir', cls: 'h' };
  if (k === 'I' || k === 'IZIN')  return { code: 'I', label: 'Izin',  cls: 'i' };
  if (k === 'S' || k === 'SAKIT') return { code: 'S', label: 'Sakit', cls: 's' };
  if (k === 'A' || k === 'ALPHA' || k === 'ALPA') return { code: 'A', label: 'Alpha', cls: 'a' };
  return { code: '', label: 'Belum dicatat', cls: '' };
}

function geserBulanPresensi(delta) {
  const cur = String(AppState.presensiAnakBulan || currentMonthIso()).split('-').map(Number);
  const d = new Date(cur[0], (cur[1] || 1) - 1 + delta, 1);
  AppState.presensiAnakBulan = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  AppState.presensiAnakData = null;
  AppState.presensiAnakLoading = true;
  renderApp();
  loadRiwayatPresensiAnak(false);
}

function labelBulanId(ym) {
  const NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const p = String(ym || currentMonthIso()).split('-').map(Number);
  return `${NAMA[(p[1] || 1) - 1] || ''} ${p[0] || ''}`.trim();
}

function renderPresensiAnakPanel(anak, b, izinAnak) {
  const bulan = AppState.presensiAnakBulan || currentMonthIso();
  const data = (AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === anak.id_siswa && AppState.presensiAnakData.bulan === bulan)
    ? AppState.presensiAnakData : null;

  // Saat loading, jangan jalankan fallback agar baris kosong / catatan backend tidak berkedip
  const isLoading = !!AppState.presensiAnakLoading && !data;
  let items = data && Array.isArray(data.items) ? data.items.slice() : [];
  let sum = (data && data.ringkasan) ? Object.assign({ H: 0, I: 0, S: 0, A: 0 }, data.ringkasan) : { H: 0, I: 0, S: 0, A: 0 };
  const usingFallback = !data && !isLoading;
  if (usingFallback) {
    const presToday = (b.presensi_hari_ini || []).find(p => p.id_siswa === anak.id_siswa);
    const todayCode = presToday ? presensiStatusMeta(presToday.status).code : '';
    if (todayCode && b.hari_ini && String(b.hari_ini).slice(0, 7) === bulan) {
      items.push({ tanggal: b.hari_ini, status: presToday.status, keterangan: presToday.keterangan || 'Tercatat guru kelas', jam_masuk: presToday.jam_masuk || '' });
    }
    (izinAnak || []).filter(iz => iz.status_verifikasi === 'DITERIMA' && String(iz.tanggal_izin || '').slice(0, 7) === bulan).forEach(iz => {
      if (!items.some(x => x.tanggal === iz.tanggal_izin)) {
        items.push({ tanggal: iz.tanggal_izin, status: String(iz.jenis || 'I').toUpperCase().startsWith('S') ? 'S' : 'I', keterangan: iz.alasan || 'Izin disetujui', jam_masuk: '' });
      }
    });
    items.sort((a, z) => String(z.tanggal).localeCompare(String(a.tanggal)));
    items.forEach(it => { const m = presensiStatusMeta(it.status); if (m.code && sum[m.code] != null) sum[m.code]++; });
  }
  const kpiVal = (n) => isLoading ? '–' : (n || 0);

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-4 gap-2 sis-tabnum">
        <div class="sis-kpi h"><b>${kpiVal(sum.H)}</b><small>Hadir</small></div>
        <div class="sis-kpi s"><b>${kpiVal(sum.S)}</b><small>Sakit</small></div>
        <div class="sis-kpi i"><b>${kpiVal(sum.I)}</b><small>Izin</small></div>
        <div class="sis-kpi a"><b>${kpiVal(sum.A)}</b><small>Alpha</small></div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <div class="inline-flex items-center gap-1 sis-card px-2 py-1.5 rounded-2xl">
          <button type="button" onclick="geserBulanPresensi(-1)" aria-label="Bulan sebelumnya" class="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center font-bold">‹</button>
          <span class="text-xs font-extrabold px-2 whitespace-nowrap">${esc(labelBulanId(bulan))}</span>
          <button type="button" onclick="geserBulanPresensi(1)" ${bulan >= currentMonthIso() ? 'disabled' : ''} aria-label="Bulan berikutnya" class="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center font-bold disabled:opacity-35 disabled:cursor-not-allowed">›</button>
        </div>
        ${isSiswa() ? '' : `<button type="button" onclick="setAnakSub('izin')" class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 whitespace-nowrap shrink-0">+ Ajukan Izin</button>`}
      </div>

      <div class="sis-card p-5">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-base font-extrabold">Riwayat kehadiran</h3>
        </div>
        ${isLoading ? `
          <div class="space-y-3 py-2" role="status" aria-label="Memuat riwayat kehadiran">
            <div class="skel h-11 rounded-xl"></div>
            <div class="skel h-11 rounded-xl"></div>
            <div class="skel h-11 rounded-xl"></div>
          </div>` : (items.length ? `
          <div class="divide-y divide-slate-100">
            ${items.map(it => {
              const m = presensiStatusMeta(it.status);
              const sub = it.jam_masuk ? `Jam masuk ${esc(it.jam_masuk)}` : (it.keterangan ? esc(it.keterangan) : (m.code === 'H' ? 'Tercatat guru kelas' : 'Tidak ada keterangan'));
              return `
                <div class="flex items-center justify-between gap-3 py-3.5">
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold">${esc(formatTanggalId(it.tanggal))}</div>
                    <div class="text-xs sis-mute mt-0.5 truncate">${sub}</div>
                  </div>
                  ${m.cls ? `<span class="sis-pill ${m.cls}">${esc(m.label)}</span>` : `<span class="text-xs sis-mute font-semibold">${esc(m.label)}</span>`}
                </div>`;
            }).join('')}
          </div>` : `
          <div class="text-center py-6">
            <div class="flex justify-center sis-mute mb-2">${sisIcon('i-check', 30)}</div>
            <p class="text-xs font-semibold">Belum ada catatan kehadiran di bulan ${esc(labelBulanId(bulan))}.</p>
          </div>`)}
        ${usingFallback && items.length ? `<p class="text-[11px] sis-mute mt-3 pt-3 border-t border-dashed border-slate-200">Menampilkan status terbaru & izin disetujui. Riwayat bulanan lengkap akan otomatis aktif setelah backend diperbarui.</p>` : ''}
      </div>
    </div>`;
}

function renderAnakView() {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    return `
      <div class="sis-card p-8 text-center view-enter">
        <div class="w-14 h-14 rounded-2xl sis-tone-t1 flex items-center justify-center mx-auto mb-3">${sisIcon('i-kids', 28)}</div>
        <h2 class="text-base font-extrabold">Belum Ada Data Siswa Terhubung</h2>
        <p class="text-xs sis-mute mt-1">Hubungi operator sekolah apabila akun Anda belum ditautkan dengan data putra/putri Anda.</p>
      </div>
    `;
  }

  const activeId = AppState.selectedChildId || anakList[0].id_siswa;
  const activeAnak = anakList.find(a => a.id_siswa === activeId) || anakList[0];
  const detail = AppState.detailAnak && AppState.detailAnak.semua_anak
    ? AppState.detailAnak.semua_anak[activeAnak.id_siswa]
    : AppState.detailAnak;

  const kaih = detail && detail.kebiasaan ? detail.kebiasaan : { tersedia: false, logs: [] };
  const gmb = detail && detail.gembira ? detail.gembira : { tersedia: false, ringkasan: { positif: 0, negatif: 0, poin: 0 }, catatan: [] };
  const izinAnak = (b.izin || []).filter(iz => iz.id_siswa === activeAnak.id_siswa);
  const menungguIzin = izinAnak.filter(iz => iz.status_verifikasi === 'MENUNGGU').length;
  const presToday = (b.presensi_hari_ini || []).find(p => p.id_siswa === activeAnak.id_siswa);
  const todayMeta = presensiStatusMeta(presToday && presToday.status);
  const memuat = !detail && !AppState.detailError && (AppState.detailLoading || !AppState.detailAnak);
  const sub = AppState.anakSubTab || 'menu';

  const childSwitcher = anakList.length > 1 ? `
    <div class="grid ${anakList.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:flex sm:flex-wrap'} gap-2">
      ${anakList.map(a => `
        <button type="button" onclick="selectChild(${ja(a.id_siswa)})"
          class="px-3 py-2.5 rounded-2xl text-xs font-bold border text-center truncate transition ${a.id_siswa === activeAnak.id_siswa ? 'bg-brand-700 text-white border-brand-700 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
          ${esc(String(a.nama_siswa || '').split(' ').slice(0, 2).join(' '))} (Kls ${esc(a.kelas)})
        </button>
      `).join('')}
    </div>` : '';

  // 1. Halaman Utama (Hub Ananda — 5 Kartu Menu Vertikal + Ringkasan 1 Baris)
  if (sub === 'menu') {
    const kaihLog = (kaih.logs && kaih.logs[0]) || null;
    const kaihSub = kaihLog && kaihLog.skor && kaihLog.skor.persen != null
      ? `${kaihLog.skor.persen}% pekan terakhir${kaihLog.skor.predikat ? ' · ' + kaihLog.skor.predikat : ''}`
      : (memuat ? 'Memuat capaian pekan ini…' : 'Pembiasaan & ibadah mingguan');
    const gmbPoin = gmb && gmb.ringkasan ? Number(gmb.ringkasan.poin) || 0 : 0;
    const gmbCnt = (gmb && Array.isArray(gmb.catatan)) ? gmb.catatan.length : 0;
    const gmbSub = gmbCnt ? `${gmbPoin >= 0 ? '+' : ''}${gmbPoin} poin · ${gmbCnt} catatan` : (memuat ? 'Memuat catatan perilaku…' : 'Catatan sikap & karakter');
    const izinSub = menungguIzin > 0 ? `${menungguIzin} menunggu verifikasi` : (izinAnak.length ? `${izinAnak.length} riwayat pengajuan` : 'Tidak ada pengajuan aktif');

    const menuCards = [
      { id: 'presensi', title: 'Presensi Siswa', desc: todayMeta.code ? `Hari ini: ${todayMeta.label}` : 'Riwayat kehadiran bulanan', icon: 'i-check', tone: 't1', badge: 0 },
      { id: 'kaih',     title: '7KAIH',          desc: kaihSub, icon: 'i-star', tone: 't3', badge: 0 },
      { id: 'gembira',  title: 'GEMBIRA',        desc: gmbSub,  icon: 'i-shield', tone: 't4', badge: 0 },
      { id: 'izin',     title: 'Ajukan Izin',    desc: izinSub, icon: 'i-send', tone: 't2', badge: menungguIzin },
      { id: 'biodata',  title: 'Biodata Ananda', desc: 'Lihat & perbarui kontak darurat', icon: 'i-user', tone: 't5', badge: 0 }
    ];

    return `
      <div class="max-w-4xl mx-auto space-y-4 pb-28 sm:pb-8 view-enter">
        <div>
          <h2 class="text-2xl font-extrabold tracking-tight">Ananda</h2>
          <p class="text-xs sis-mute mt-0.5">Pantau kehadiran, pembiasaan, perilaku, dan data putra/putri Anda.</p>
        </div>
        ${childSwitcher}

        ${(() => {
          const fotoUrl = String(activeAnak.foto_url || '').trim();
          const avatarHtml = fotoUrl
            ? `<img src="${esc(fotoUrl)}" alt="${esc(activeAnak.nama_siswa)}" class="w-14 h-14 rounded-full object-cover shrink-0 border-2 border-white/40 bg-white" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="w-14 h-14 rounded-full items-center justify-center font-extrabold text-base shrink-0 border-2 border-amber-200/70" style="display:none;background:#fde68a;color:#78350f">${esc(getInitials(activeAnak.nama_siswa))}</div>`
            : `<div class="w-14 h-14 rounded-full flex items-center justify-center font-extrabold text-base shrink-0 border-2 border-amber-200/70" style="background:#fde68a;color:#78350f">${esc(getInitials(activeAnak.nama_siswa))}</div>`;
          const kaihChip = (kaihLog && kaihLog.skor && kaihLog.skor.persen != null) ? `${kaihLog.skor.persen}%` : '—';
          const gmbChip = gmbCnt ? `${gmbPoin >= 0 ? '+' : ''}${gmbPoin} poin` : '—';
          const absenTxt = activeAnak.no_absen ? `Absen ${esc(activeAnak.no_absen)}` : '';
          return `
        <div class="relative overflow-hidden rounded-2xl p-4 text-white shadow-md" style="background:linear-gradient(135deg,#166534 0%,#14532d 100%)">
          <div style="position:absolute;top:-28px;right:-24px;width:110px;height:110px;border-radius:999px;background:rgba(255,255,255,.08);pointer-events:none"></div>
          <div class="relative z-10 flex items-center gap-3.5">
            ${avatarHtml}
            <div class="flex-1 min-w-0">
              <div class="text-base font-extrabold leading-snug text-white truncate">${esc(activeAnak.nama_siswa)}</div>
              <div class="flex flex-wrap items-center gap-1.5 mt-1">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:rgba(255,255,255,.18);color:#fff">Kelas ${esc(activeAnak.kelas)}</span>
                ${activeAnak.nisn ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" style="background:rgba(255,255,255,.12);color:#ecfdf5">NISN ${esc(activeAnak.nisn)}</span>` : ''}
                ${absenTxt ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" style="background:rgba(255,255,255,.12);color:#ecfdf5">${absenTxt}</span>` : ''}
              </div>
            </div>
            ${todayMeta.cls ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0" style="background:#fef3c7;color:#78350f">${esc(todayMeta.label)}</span>` : ''}
          </div>
          <div class="relative z-10 grid grid-cols-2 gap-2 mt-3.5 pt-3" style="border-top:1px solid rgba(255,255,255,.18)">
            <div class="rounded-xl px-3 py-1.5 flex items-center justify-between" style="background:rgba(255,255,255,.1)">
              <span class="text-[11px] font-semibold" style="color:#d1fae5">7KAIH</span>
              <strong class="text-xs font-extrabold text-white">${esc(kaihChip)}</strong>
            </div>
            <div class="rounded-xl px-3 py-1.5 flex items-center justify-between" style="background:rgba(255,255,255,.1)">
              <span class="text-[11px] font-semibold" style="color:#d1fae5">GEMBIRA</span>
              <strong class="text-xs font-extrabold text-white">${esc(gmbChip)}</strong>
            </div>
          </div>
        </div>`;
        })()}

        ${(() => {
          const grp1 = menuCards.filter(c => ['presensi', 'kaih', 'gembira'].includes(c.id));
          const grp2 = menuCards.filter(c => ['izin', 'biodata'].includes(c.id));
          const renderGrp = (title, arr) => `
            <div>
              <div class="sis-sec-lbl">${esc(title)}</div>
              <div class="sis-list-card">
                ${arr.map(c => `
                  <button type="button" onclick="setAnakSub(${ja(c.id)})" data-nobusy class="sis-list-row">
                    <span class="w-10 h-10 rounded-xl sis-tone-${c.tone} flex items-center justify-center shrink-0">${sisIcon(c.icon, 20)}</span>
                    <span class="flex-1 min-w-0">
                      <span class="block text-sm font-bold text-slate-900 truncate">${esc(c.title)}</span>
                      <span class="block text-xs sis-mute truncate">${esc(c.desc)}</span>
                    </span>
                    ${c.badge > 0 ? `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">${c.badge}</span>` : ''}
                    <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
                  </button>`).join('')}
              </div>
            </div>`;
          return `<div class="space-y-4 pt-1">${renderGrp('Kehadiran & Karakter', grp1)}${renderGrp('Administrasi & Data', grp2)}</div>`;
        })()}
      </div>`;
  }

  // 2. Halaman Dalam Fokus (Tombol Kembali ← ke Hub Ananda)
  const TITLES = {
    presensi: 'Presensi Siswa',
    kaih: '7KAIH',
    gembira: 'GEMBIRA',
    izin: 'Pengajuan Izin',
    biodata: 'Biodata Ananda'
  };

  return `
    <div class="max-w-4xl mx-auto space-y-5 view-enter">
      <div class="flex items-center gap-3.5 pt-1">
        <button type="button" onclick="setAnakSub('menu')" aria-label="Kembali ke Ananda" class="sis-back-btn shrink-0">
          ${sisIcon('i-back', 22)}
        </button>
        <div class="min-w-0 flex-1">
          <h2 class="text-2xl font-extrabold tracking-tight leading-tight">${esc(TITLES[sub] || 'Ananda')}</h2>
          <p class="text-xs font-medium sis-mute mt-0.5 truncate">${esc(activeAnak.nama_siswa)} · Kelas ${esc(activeAnak.kelas)}</p>
        </div>
      </div>
      ${childSwitcher}

      ${sub === 'presensi' ? renderPresensiAnakPanel(activeAnak, b, izinAnak) : ''}
      ${['kaih', 'gembira'].includes(sub) ? (AppState.detailError && !detail ? Skel.fail("retryLoad('anak')", 'Data ananda belum dapat dimuat.') : memuat ? renderAnakSkeleton() : `
        ${sub === 'kaih' ? renderKaihPanel(kaih) : ''}
        ${sub === 'gembira' ? renderGembiraPanel(gmb) : ''}`) : ''}
      ${sub === 'izin' ? renderIzinAnakPanel(activeAnak, izinAnak) : ''}
      ${sub === 'biodata' ? renderBiodataPanel(activeAnak) : ''}
    </div>
  `;
}

function renderAnakSkeleton() {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-6 space-y-4" role="status" aria-live="polite" aria-label="Memuat data ananda">
      ${Skel.line('w-32', 'h-3')}${Skel.line('w-40', 'h-9')}${Skel.line('w-full', 'h-3')}
      <div class="grid grid-cols-5 gap-2">${'<div class="skel h-20 rounded-2xl"></div>'.repeat(5)}</div>
    </div>`;
}

function retryLoad(key) {
  AppState.loadErr[key] = false;
  if (key === 'anak') AppState.detailError = false;
  renderApp();
  const fn = {
    beranda: () => refreshBeranda(true), dokumen: () => loadDokumen(false), galeri: () => loadGaleri(false), berita: () => loadBerita(false),
    laporan: () => loadLaporan(false), anak: () => loadDetailAnak(false), karya: () => loadKarya(false)
  }[key];
  if (fn) fn();
}

function selectChild(sid) {
  AppState.detailError = false;
  AppState.selectedChildId = sid;
  AppState.selectedKaihWeekIdx = 0;
  AppState.karyaSiswa = '';
  const _inPres = AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi';
  if (_inPres) { AppState.presensiAnakData = null; AppState.presensiAnakLoading = true; }
  renderApp();
  if (_inPres) loadRiwayatPresensiAnak(false);
  if (!AppState.detailLoading && (!AppState.detailAnak || !AppState.detailAnak.semua_anak || !AppState.detailAnak.semua_anak[sid])) {
    loadDetailAnak(false);
  }
}

function renderKaihPanel(kaih) {
  const logs = kaih.logs || [];

  if (!logs.length) {
    return `
      <div class="bg-white rounded-3xl border border-slate-200 p-7 text-center">
        <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <i class="ph-fill ph-sun-horizon text-2xl"></i>
        </div>
        <h3 class="text-sm font-bold text-slate-900">${kaih.tersedia === false ? 'Data 7KAIH Belum Tersedia' : 'Belum Ada Catatan Mingguan 7KAIH'}</h3>
        <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          ${kaih.tersedia === false
            ? 'Data 7KAIH belum tersedia di sistem. Silakan hubungi admin sekolah.'
            : 'Belum ada jurnal mingguan yang tercatat atas nama ananda. Jika ananda sudah mengisi, hubungi guru kelas untuk memeriksa kecocokan NISN/ID siswa.'}
          <br><br>Skor pembiasaan anak menggunakan skala <strong>0–7 per waktu salat</strong> (maks. 35) dan <strong>0–4 untuk 7 kebiasaan lainnya</strong> (maks. 28).
        </p>
      </div>
    `;
  }

  const sc = kaih.skala || {};
  const salatPer = Number(sc.salat_per_waktu) || 7;
  const lainPer = Number(sc.lain_per_kebiasaan) || 4;
  const ambang = (sc.ambang && sc.ambang.length === 3) ? sc.ambang : [85, 70, 50];
  const KAIH_KEBIASAAN = [
    { key: 'bangun', label: 'Bangun Pagi', icon: 'ph-alarm', color: 'bg-sky-500' },
    { key: 'tidur', label: 'Tidur Cepat', icon: 'ph-moon-stars', color: 'bg-indigo-500' },
    { key: 'mengaji', label: 'Mengaji / Ibadah', icon: 'ph-book-open', color: 'bg-emerald-500' },
    { key: 'olahraga', label: 'Berolahraga', icon: 'ph-person-simple-run', color: 'bg-orange-500' },
    { key: 'makan', label: 'Makan Sehat & Bergizi', icon: 'ph-bowl-food', color: 'bg-lime-600' },
    { key: 'belajar', label: 'Gemar Belajar', icon: 'ph-pencil-ruler', color: 'bg-cyan-600' },
    { key: 'sosial', label: 'Bermasyarakat', icon: 'ph-hand-heart', color: 'bg-rose-500' }
  ];
  const WAKTU_SALAT = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
  const predCls = (p) => ({
    'Sangat Baik': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Baik': 'bg-sky-100 text-sky-800 border-sky-200',
    'Cukup': 'bg-amber-100 text-amber-800 border-amber-200'
  }[p] || 'bg-rose-100 text-rose-800 border-rose-200');
  const predText = (pct) => pct >= ambang[0] ? 'Sangat Baik' : pct >= ambang[1] ? 'Baik' : pct >= ambang[2] ? 'Cukup' : 'Perlu Pendampingan';
  // Lengkapi total/persen di sisi klien bila backend lama belum mengirimnya.
  const norm = (lg) => {
    const s = Object.assign({}, lg.skor || {});
    const sl = s.salat || {};
    if (s.salat_total == null) s.salat_total = WAKTU_SALAT.reduce((a, [k]) => a + (Number(sl[k]) || 0), 0);
    const salatMaks = salatPer * 5, lainMaks = lainPer * 7, maks = salatMaks + lainMaks;
    const lain = KAIH_KEBIASAAN.reduce((a, it) => a + (Number(s[it.key]) || 0), 0);
    if (s.total == null) s.total = s.salat_total + lain;
    s.lain_total = s.lain_total != null ? s.lain_total : lain;
    s.maks = s.maks || maks;
    if (s.persen == null) s.persen = Math.round(Math.min(s.total, s.maks) / s.maks * 100);
    s.predikat = s.predikat || predText(s.persen);
    return Object.assign({}, lg, { skor: s });
  };
  const nlogs = logs.map(norm);
  nlogs.forEach((l, i) => { if (l.skor.selisih === undefined && nlogs[i + 1]) l.skor.selisih = l.skor.persen - nlogs[i + 1].skor.persen; });

  const idx = Math.min(AppState.selectedKaihWeekIdx, nlogs.length - 1);
  const cur = nlogs[idx];
  const sk = cur.skor;
  const salat = sk.salat || {};
  const salatMaks = sk.salat_maks || salatPer * 5;
  const lainMaks = sk.lain_maks || lainPer * 7;

  const waktuSalat = WAKTU_SALAT.map(([k, label]) => ({ label, val: Number(salat[k]) || 0 }));
  const items = KAIH_KEBIASAAN.map(it => Object.assign({ val: Number(sk[it.key]) || 0, max: lainPer }, it));

  // Catatan otomatis: apa yang sudah baik & apa yang perlu dibantu
  const semua = [
    ...waktuSalat.map(w => ({ nama: 'Salat ' + w.label, rasio: w.val / salatPer })),
    ...items.map(it => ({ nama: it.label, rasio: it.val / it.max }))
  ];
  const perlu = semua.filter(x => x.rasio < 0.5).sort((a, b) => a.rasio - b.rasio).slice(0, 3);
  const kuat = semua.filter(x => x.rasio >= 0.85).slice(0, 3);
  const sel = sk.selisih;

  // Tren beberapa minggu terakhir (lama → baru)
  const tren = nlogs.slice(0, 8).map((l, i) => ({ i, l })).reverse();

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-slate-100">
          <span class="self-start text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">7 Kebiasaan Anak Indonesia Hebat</span>
          <div class="flex items-center gap-2">
            <select onchange="AppState.selectedKaihWeekIdx=Number(this.value); renderApp()" aria-label="Pilih Minggu 7KAIH"
              class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:ring-2 focus:ring-brand-500">
              ${nlogs.map((lg, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>Minggu ${esc(lg.minggu_ke)} (${esc(lg.bulan)} ${esc(lg.tahun)})</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span class="text-xs font-semibold text-slate-500">Capaian pekan ini</span>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-extrabold text-slate-900">${esc(sk.persen)}%</span>
              <span class="text-xs text-slate-500">(${esc(sk.total)} dari ${esc(sk.maks)} poin)</span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1">
            <div class="flex flex-wrap items-center justify-end gap-1.5">
              <span class="px-3 py-1 rounded-xl text-xs font-extrabold border ${predCls(sk.predikat)}">${esc(sk.predikat)}</span>
              <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${(Number(sk.persen) || 0) >= (200 / 3) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}">${(Number(sk.persen) || 0) >= (200 / 3) ? 'Sudah Terbiasa' : 'Belum Terbiasa'}</span>
            </div>
            ${sel == null ? '' : `<span class="text-[11px] font-semibold ${sel > 0 ? 'text-emerald-700' : sel < 0 ? 'text-rose-700' : 'text-slate-500'}">
              ${sel > 0 ? '▲ naik ' + esc(sel) + '%' : sel < 0 ? '▼ turun ' + esc(Math.abs(sel)) + '%' : '■ sama'} dari pekan sebelumnya</span>`}
          </div>
        </div>
        <div class="w-full h-3 rounded-full bg-slate-100 overflow-hidden mt-3">
          <div class="h-full rounded-full bg-brand-700" style="width:${Math.min(100, Number(sk.persen) || 0)}%"></div>
        </div>

        ${(perlu.length || kuat.length) ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            ${kuat.length ? `<div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"><strong>👍 Sudah baik:</strong> ${esc(kuat.map(x => x.nama).join(', '))}</div>` : ''}
            ${perlu.length ? `<div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><strong>💡 Perlu didampingi:</strong> ${esc(perlu.map(x => x.nama).join(', '))}</div>` : ''}
          </div>` : ''}

        <details class="mt-3 text-[11px] text-slate-500">
          <summary class="cursor-pointer font-semibold text-slate-600">Cara membaca angka</summary>
          <ul class="mt-1.5 list-disc pl-5 space-y-1">
            <li><strong>Salat:</strong> nilai 0–${salatPer} per waktu salat (misal <em>5/${salatPer}</em> = 5 dari ${salatPer} hari). Lima waktu → maksimum ${salatMaks} poin.</li>
            <li><strong>Kebiasaan lain:</strong> nilai 0–${lainPer} untuk tiap dari 7 kebiasaan → maksimum ${lainMaks} poin.</li>
            <li><strong>Persen</strong> = total poin ÷ ${sk.maks}. Predikat: Sangat Baik ≥ ${ambang[0]}%, Baik ≥ ${ambang[1]}%, Cukup ≥ ${ambang[2]}%, di bawahnya Perlu Pendampingan. Status kebiasaan (Panduan 2025): <strong>Sudah Terbiasa</strong> ≥ 2/3 (66,7%).</li>
          </ul>
        </details>
      </div>

      ${tren.length > 1 ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Perkembangan ${tren.length} Pekan Terakhir</h4>
        <div class="mt-3 flex items-end gap-2 h-28">
          ${tren.map(({ i, l }) => `
            <button type="button" onclick="AppState.selectedKaihWeekIdx=${i}; renderApp()" aria-label="Minggu ${esc(l.minggu_ke)}"
              class="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span class="text-[11px] font-bold text-slate-600">${esc(l.skor.persen)}</span>
              <div class="w-full rounded-t-lg ${i === idx ? 'bg-amber-500' : 'bg-slate-300'}" style="height:${Math.max(6, Math.min(100, Number(l.skor.persen) || 0))}%"></div>
              <span class="text-[11px] text-slate-500">M${esc(l.minggu_ke)}</span>
            </button>`).join('')}
        </div>
      </div>` : ''}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="ph-fill ph-mosque text-lg"></i></div>
            <div>
              <h4 class="text-sm font-bold text-slate-900">Beribadah: Salat 5 Waktu</h4>
              <p class="text-[11px] text-slate-500">Jumlah hari salat dilaksanakan (maks. ${salatPer} hari per waktu)</p>
            </div>
          </div>
          <span class="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold whitespace-nowrap shrink-0">${esc(sk.salat_total)} / ${salatMaks}</span>
        </div>
        <div class="grid grid-cols-5 gap-2">
          ${waktuSalat.map(w => `
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <div class="text-[11px] font-semibold text-slate-500">${esc(w.label)}</div>
              <div class="text-base sm:text-lg font-extrabold text-slate-900 mt-1">${esc(w.val)}<span class="text-[11px] font-medium text-slate-400">/${salatPer}</span></div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden"><div class="h-full rounded-full ${w.val / salatPer < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'}" style="width:${Math.round(w.val / salatPer * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div>
            <h4 class="text-sm font-bold text-slate-900">Kebiasaan Harian Lainnya</h4>
            <p class="text-[11px] text-slate-500">Skala 0–${lainPer} per kebiasaan — makin tinggi makin konsisten</p>
          </div>
          <span class="text-xs font-bold text-slate-600 whitespace-nowrap shrink-0 ml-2">${esc(sk.lain_total)} / ${lainMaks}</span>
        </div>
        <div class="divide-y divide-slate-100">
          ${items.map(it => `
            <div class="py-3 first:pt-1 last:pb-1">
              <div class="flex items-center justify-between mb-1.5">
                <span class="flex items-center gap-2 text-xs font-bold text-slate-800"><i class="ph-fill ${it.icon} text-base text-brand-700"></i><span>${esc(it.label)}</span></span>
                <span class="text-xs font-extrabold text-slate-900 sis-tabnum">${esc(it.val)} <span class="text-slate-400 font-medium">/ ${it.max}</span></span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full ${it.color}" style="width:${Math.round(Math.min(1, it.val / it.max) * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderGembiraPanel(gmb) {
  const r = gmb.ringkasan || { positif: 0, negatif: 0, poin: 0 };
  const catatan = gmb.catatan || [];

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-2.5">
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">Apresiasi</div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-1.5">${esc(r.positif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold text-amber-700 whitespace-nowrap">Pembinaan</div>
          <div class="text-2xl font-extrabold text-amber-600 mt-1.5">${esc(r.negatif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold ${Number(r.poin) < 0 ? 'text-rose-700' : 'text-brand-700'} whitespace-nowrap">Total Poin</div>
          <div class="text-2xl font-extrabold ${Number(r.poin) < 0 ? 'text-rose-600' : 'text-brand-800'} mt-1.5">${esc(r.poin)}</div>
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <h3 class="text-sm font-bold text-slate-900">Riwayat Catatan Perilaku (GEMBIRA)</h3>
        </div>
        ${catatan.length ? `
          <div class="space-y-2.5">
            ${catatan.map(c => {
              const isPos = c.jenis === 'Positif';
              return `
                <div class="p-3.5 rounded-2xl border ${isPos ? 'bg-emerald-50/40 border-emerald-200' : 'bg-amber-50/40 border-amber-200'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                      ${esc(c.kategori)} (${c.poin > 0 ? '+' : ''}${esc(c.poin)} poin)
                    </span>
                    <span class="text-[11px] text-slate-500">${esc(formatTanggalId(c.tanggal))}</span>
                  </div>
                  <p class="text-xs sm:text-sm text-slate-800 mt-2">${esc(c.deskripsi || '-')}</p>
                  <div class="text-[11px] text-slate-500 mt-1.5">Dicatat oleh: ${esc(c.pencatat)}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
            <i class="ph ph-shield-star text-3xl text-slate-300"></i>
            <p class="text-xs text-slate-500">Belum ada catatan perilaku GEMBIRA untuk ananda.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function renderIzinAnakPanel(anak, izinList) {
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p class="text-xs text-slate-500">Izin yang diterima otomatis tercatat ke presensi kelas.</p>
        <button type="button" onclick="openFormIzinModal(${ja(anak.id_siswa)})"
          class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition">
          <i class="ph-bold ph-plus"></i>
          <span>Ajukan Izin</span>
        </button>
      </div>

      ${izinList.length ? `
        <div class="sis-list-card">
          ${izinList.map(iz => {
            const st = STATUS_IZIN_META[iz.status_verifikasi] || STATUS_IZIN_META.MENUNGGU;
            const hasProof = !!safeHref(iz.bukti_url);
            const isWait = iz.status_verifikasi === 'MENUNGGU';
            return `
              <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-md shrink-0 ${iz.jenis_izin === 'Sakit' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}">
                      ${esc(iz.jenis_izin)}
                    </span>
                    <span class="text-xs font-bold text-slate-800 truncate">${esc(formatTanggalId(iz.tanggal_izin))}</span>
                  </div>
                  <span class="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.cls}">${esc(st.label)}</span>
                </div>
                <p class="text-xs text-slate-700">${esc(iz.keterangan)}</p>
                ${iz.catatan_guru ? `
                  <div class="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70 text-xs text-emerald-950">
                    <span class="font-bold text-emerald-800">Catatan Wali Kelas:</span> ${esc(iz.catatan_guru)}
                  </div>
                ` : ''}
                ${(hasProof || isWait) ? `
                  <div class="flex items-center justify-between pt-1">
                    ${hasProof ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(iz.bukti_url))}, 'Lampiran Surat Izin', ${ja(iz.nama_siswa)})"
                        class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity flex items-center gap-1">
                        <i class="ph ph-image"></i><span>Lihat Lampiran</span>
                      </button>
                    ` : `<span></span>`}
                    ${isWait ? `
                      <div class="flex gap-2">
                        <button type="button" onclick="openFormIzinModal(${ja(iz.id_siswa)}, ${ja(iz.id_izin)})"
                          class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100">Ubah</button>
                        <button type="button" onclick="confirmBatalIzin(${ja(iz.id_izin)})"
                          class="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100">Batalkan</button>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p class="text-xs text-slate-500">Belum ada riwayat pengajuan izin untuk ${esc(anak.nama_siswa)}.</p>
        </div>
      `}
    </div>
  `;
}

function openFormIzinModal(defaultSid = '', editIdIzin = '') {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    showToast('Tidak ada data siswa yang terhubung dengan akun Anda.', 'warning');
    return;
  }
  const existing = editIdIzin ? (b.izin || []).find(x => x.id_izin === editIdIzin) : null;
  const selSid = existing ? existing.id_siswa : (defaultSid || AppState.selectedChildId || anakList[0].id_siswa);

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Ubah Pengajuan Izin' : 'Ajukan Izin / Sakit Digital'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <form id="form-izin" class="mt-4 space-y-4">
        ${!existing ? `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Siswa</label>
            <select name="id_siswa" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${anakList.map(a => `<option value="${esc(a.id_siswa)}" ${a.id_siswa === selSid ? 'selected' : ''}>${esc(a.nama_siswa)} (Kelas ${esc(a.kelas)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Tidak Masuk</label>
            <input type="date" name="tanggal_izin" required value="${esc(existing ? existing.tanggal_izin : todayIso())}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Keterangan</label>
            <select name="jenis_izin" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="Sakit" ${existing && existing.jenis_izin === 'Sakit' ? 'selected' : ''}>Sakit</option>
              <option value="Izin" ${existing && existing.jenis_izin === 'Izin' ? 'selected' : ''}>Izin Keluarga / Acara</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Alasan / Keterangan Lengkap</label>
          <textarea name="keterangan" rows="3" required minlength="3" maxlength="500"
            placeholder="Tuliskan alasan ketidakhadiran ananda secara jelas..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.keterangan : '')}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto Surat Dokter / Bukti (Opsional)</label>
          <input type="file" id="izin-file-input" accept="image/*"
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          <input type="hidden" name="bukti_url" id="izin-bukti-url" value="${esc(existing ? existing.bukti_url : '')}" />
          <div id="izin-upload-status" class="text-[11px] text-slate-500 mt-1">
            ${existing && existing.bukti_url ? 'Lampiran sebelumnya tersimpan.' : 'Format JPG/PNG/WebP (otomatis dikompresi).'}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-submit-izin" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 hover:bg-brand-800 text-white">
            ${existing ? 'Simpan Perubahan' : 'Kirim Pengajuan'}
          </button>
        </div>
      </form>
    </div>
  `);

  const fileInp = document.getElementById('izin-file-input');
  fileInp.onchange = async () => {
    const f = fileInp.files && fileInp.files[0];
    if (!f) return;
    const stEl = document.getElementById('izin-upload-status');
    stEl.textContent = 'Mengompresi & mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'izin' });
      if (up && up.ok) {
        document.getElementById('izin-bukti-url').value = up.url;
        stEl.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        stEl.innerHTML = `<span class="text-rose-600">${esc((up && up.message) || 'Gagal mengunggah.')}</span>`;
      }
    } catch (err) {
      stEl.innerHTML = `<span class="text-rose-600">${esc(err.message)}</span>`;
    }
  };

  document.getElementById('form-izin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-izin');
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    const fd = new FormData(e.target);
    const payload = {
      tanggal_izin: fd.get('tanggal_izin'),
      jenis_izin: fd.get('jenis_izin'),
      keterangan: fd.get('keterangan'),
      bukti_url: fd.get('bukti_url')
    };
    let res;
    if (existing) {
      payload.id_izin = existing.id_izin;
      res = await ApiClient.post('edit_izin', payload);
    } else {
      payload.id_siswa = fd.get('id_siswa');
      res = await ApiClient.post('kirim_izin', payload);
    }
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengajuan izin diperbarui.' : 'Pengajuan izin berhasil dikirim ke wali kelas.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim izin.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan Perubahan' : 'Kirim Pengajuan';
    }
  };
}

function confirmBatalIzin(idIzin) {
  openConfirmModal({
    title: 'Batalkan Pengajuan Izin?',
    message: 'Pengajuan izin yang dibatalkan tidak akan diproses oleh wali kelas.',
    confirmLabel: 'Ya, Batalkan',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('batal_izin', { id_izin: idIzin });
      if (res && res.ok) {
        showToast('Pengajuan izin telah dibatalkan.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal membatalkan izin.', 'error');
      }
    }
  });
}

'use strict';

/* ==========================================================================
 *  12. HALAMAN JADWAL PELAJARAN & RUMAH MPI
 * ======================================================================== */

/* ---------- SERAGAM PEKAN KE-1..5 & PIKET PAGI (override via Konfigurasi Sheet) ---------- */
const DEF_BATIK_PEKAN = ['Batik Merah', 'Batik Hitam', 'Batik Kuning', 'Batik Coklat', 'Batik Kuning Lama'];
const DEF_OR_PEKAN    = ['Kaos Merah', 'Kaos Hijau', 'Kaos Orange', 'Kaos Kuning', 'Kaos Hijau Tosca'];
const DEF_PIKET_PAGI  = {
  Senin:  'Jumaryati, S.Pd.; Liliana Fitriani, S.Pd.',
  Selasa: 'Prihwiyatiningsih, S.Pd.; Wahyuningrum Pratiwi, S.Pd.',
  Rabu:   'Ardika Riski Rahmawan, S.Pd.; Erni Palupi, S.Pd.',
  Kamis:  'Diah Nurhidayati, S.Pd.; Nur Wahyuni, S.Pd.',
  Jumat:  'Nur Ika Sudaryani, S.Pd.; Fitriyana, S.Pd.'
};

function jadwalCfgList(raw, fallback) {
  const arr = String(raw || '').split('|').map(s => s.trim()).filter(Boolean);
  return arr.length >= 1 ? arr : fallback;
}

function jadwalMingguKe(hariIniIso, selHari) {
  const iso = String(hariIniIso || todayIso()).slice(0, 10);
  const parts = iso.split('-').map(n => parseInt(n, 10));
  const d = (parts.length === 3 && !isNaN(parts[0])) ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  const idxMap = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6, Minggu: 0 };
  const targetDow = idxMap[selHari];
  if (typeof targetDow === 'number') {
    const curDow = d.getDay();
    const diff = targetDow === 0 ? (curDow === 0 ? 0 : 7 - curDow) : (targetDow - (curDow === 0 ? 7 : curDow));
    d.setDate(d.getDate() + diff);
  }
  return Math.min(5, Math.max(1, Math.ceil(d.getDate() / 7)));
}

const JAWA_PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
const JAWA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** Hitung hari & pasaran Jawa untuk tanggal ISO YYYY-MM-DD (patokan 1945-08-17 = Jumat Legi). */
function getPasaranJawa(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return { hari: '', pasaran: '', label: '' };
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const anchor = Date.UTC(1945, 7, 17);
  const diffDays = Math.round((utc - anchor) / 86400000);
  const p = JAWA_PASARAN[((diffDays % 5) + 5) % 5];
  const h = JAWA_HARI[new Date(utc).getUTCDay()];
  return { hari: h, pasaran: p, label: `${h === 'Minggu' ? 'Ahad' : h} ${p}` };
}

/** Tanggal ISO terdekat (mulai dari hariIniIso) yang jatuh pada nama hari target. */
function getIsoUntukHari(hariIniIso, targetHari) {
  const m = String(hariIniIso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  const base = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : new Date();
  const curIdx = base.getUTCDay();
  const tgtIdx = JAWA_HARI.indexOf(targetHari);
  if (tgtIdx >= 0) {
    let diff = tgtIdx - curIdx;
    if (diff < -3) diff += 7;
    if (diff > 3) diff -= 7;
    base.setUTCDate(base.getUTCDate() + diff);
  }
  return base.toISOString().slice(0, 10);
}

/** Agenda otomatis berdasarkan weton Jawa: Kamis Pon & Ahad Pahing (siklus 35 hari). */
function getAgendaPasaran(iso) {
  const jw = getPasaranJawa(iso);
  if (jw.hari === 'Kamis' && jw.pasaran === 'Pon') {
    return {
      id_agenda: `auto-kamis-pon-${iso}`,
      judul: 'Pakaian Adat Kamis Pon',
      kategori: 'Kegiatan',
      tanggal_mulai: iso,
      tanggal_selesai: iso,
      jam_mulai: '',
      jam_selesai: '',
      deskripsi: 'Hari Kamis Pon: guru, pegawai, dan siswa mengenakan pakaian adat.',
      target_kelas: '',
      milik_saya: false,
      tampil: true,
      _otomatis: true
    };
  }
  if (jw.hari === 'Minggu' && jw.pasaran === 'Pahing') {
    return {
      id_agenda: `auto-ahad-pahing-${iso}`,
      judul: 'Pengajian Ahad Pahing',
      kategori: 'Kegiatan',
      tanggal_mulai: iso,
      tanggal_selesai: iso,
      jam_mulai: '',
      jam_selesai: '',
      deskripsi: 'Pengajian rutin Ahad Pahing.',
      target_kelas: '',
      milik_saya: false,
      tampil: true,
      _otomatis: true
    };
  }
  return null;
}

/** Penanda agenda otomatis khusus guru/pegawai: Tgl 17 (Korpri) & Tgl 25 (PGRI) jika bukan libur & bukan Kamis Pon. */
function getAgendaSeragamTanggal(iso) {
  if (!isStaff()) return null;
  const m = String(iso || '').match(/^\d{4}-\d{2}-(\d{2})$/);
  if (!m) return null;
  const tgl = Number(m[1]);
  if (tgl !== 17 && tgl !== 25) return null;
  const jw = getPasaranJawa(iso);
  const b = AppState.beranda || {};
  if (jw.hari === 'Minggu' || (jw.hari === 'Sabtu' && !!b.lima_hari_sekolah)) return null;
  if (jw.hari === 'Kamis' && jw.pasaran === 'Pon') return null;
  const nama = tgl === 17 ? 'Korpri' : 'PGRI';
  return {
    id_agenda: `auto-${nama.toLowerCase()}-${iso}`,
    judul: `Seragam ${nama}`,
    kategori: 'Kegiatan',
    tanggal_mulai: iso,
    tanggal_selesai: iso,
    jam_mulai: '',
    jam_selesai: '',
    deskripsi: `Tanggal ${tgl}: guru/pegawai mengenakan seragam ${nama}.`,
    target_kelas: '',
    milik_saya: false,
    tampil: true,
    _otomatis: true
  };
}

function isSeragamBerotasi(rawSeragam, hari, mapel) {
  if (!isStaff()) return false;
  const cfg = ((AppState.beranda || {}).jadwal_cfg) || {};
  if (hari === 'Kamis') return true;
  if (hari === 'Jumat' && !String(cfg.guru_jumat || '').trim()) return true;
  return false;
}

function resolveSeragamPekan(rawSeragam, hari, mingguKe, mapel, tanggalIso) {
  const s = String(rawSeragam || '').trim();
  const b = AppState.beranda || {};
  const cfg = b.jadwal_cfg || {};
  const iso = tanggalIso || getIsoUntukHari(b.hari_ini, hari);
  const jw = getPasaranJawa(iso);
  // Kamis Pon berlaku untuk semua (guru & siswa), prioritas di atas tgl 17/25
  if (hari === 'Kamis' && jw.pasaran === 'Pon') {
    return String(cfg.kamis_pon || 'Pakaian Adat (Kamis Pon)').trim();
  }
  // Aturan seragam khusus guru/pegawai (siswa mengikuti Sheet)
  if (!isStaff()) return s;
  // Tanggal 17 = Korpri, tanggal 25 = PGRI (hanya jika tidak libur)
  const dm = String(iso || '').match(/^\d{4}-\d{2}-(\d{2})$/);
  const tglNum = dm ? Number(dm[1]) : 0;
  const isLiburIni = (jw.hari === 'Minggu') || (jw.hari === 'Sabtu' && !!b.lima_hari_sekolah) || (iso === b.hari_ini && !!String(b.libur_hari_ini || '').trim());
  if (!isLiburIni && tglNum === 17) return String(cfg.tgl_17 || 'Korpri (Tgl 17)').trim();
  if (!isLiburIni && tglNum === 25) return String(cfg.tgl_25 || 'PGRI (Tgl 25)').trim();
  const batikList = jadwalCfgList(cfg.seragam_batik, DEF_BATIK_PEKAN);
  const orList = jadwalCfgList(cfg.seragam_olahraga, DEF_OR_PEKAN);
  const idx = Math.min(Math.max(1, mingguKe || 1), 5) - 1;
  // Seragam harian guru/pegawai dari Konfigurasi Sheet (Kaos Olahraga hanya Jumat; jam PJOK ikut siswa di Sheet)
  if (hari === 'Senin') return String(cfg.guru_senin || 'Keki').trim();
  if (hari === 'Selasa') return String(cfg.guru_selasa || 'Biru').trim();
  if (hari === 'Rabu') return String(cfg.guru_rabu || 'Putih Hitam').trim();
  if (hari === 'Kamis') return batikList[idx] || batikList[batikList.length - 1] || s;
  if (hari === 'Jumat') {
    const customJumat = String(cfg.guru_jumat || '').trim();
    return customJumat || orList[idx] || orList[orList.length - 1] || s;
  }
  return s;
}

function getPiketHari(hari) {
  const cfgPiket = ((AppState.beranda || {}).jadwal_cfg || {}).piket || {};
  const raw = String(cfgPiket[hari] || DEF_PIKET_PAGI[hari] || '').trim();
  return raw ? raw.split(';').map(s => s.trim()).filter(Boolean) : [];
}

function normNamaGuru(s) {
  return String(s || '').toLowerCase()
    .replace(/\b(s\.pd(\.sd|\.i)?|m\.pd|s\.ag|s\.si|s\.kom|s\.or|gr|hj|h)\b\.?/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function isJadwalGuruCocok(guruPengampu, namaUser) {
  const g = normNamaGuru(guruPengampu);
  const u = normNamaGuru(namaUser);
  if (!g || !u) return false;
  if (g.includes(u) || u.includes(g)) return true;
  const ut = u.split(' ').filter(w => w.length >= 3);
  return ut.length >= 1 && ut.every(w => g.includes(w));
}

function renderJadwalView() {
  const b = AppState.beranda || {};
  const allJadwal = b.jadwal || [];
  const classes = getAvailableClasses();
  if (!classes.length) {
    return `<div class="space-y-4 view-enter">
      <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran</h2>
      <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Kelas ananda belum terdeteksi, jadi jadwal belum bisa ditampilkan. Hubungi guru kelas atau admin untuk memeriksa data siswa pada akun Anda.
      </div></div>`;
  }
  const selKelas = kelasTerpilih(AppState.selectedKelasJadwal, classes);
  const hariAktif = b.lima_hari_sekolah ? HARI_LIST.slice(0, 5) : HARI_LIST;
  const hariIniNama = namaHariIni(b.hari_ini);
  const selHari = hariAktif.includes(AppState.selectedHariJadwal) ? AppState.selectedHariJadwal : (hariAktif.includes(hariIniNama) ? hariIniNama : hariAktif[0]);
  const PENDEK = { Senin: 'Sen', Selasa: 'Sel', Rabu: 'Rab', Kamis: 'Kam', Jumat: 'Jum', Sabtu: 'Sab', Minggu: 'Min' };

  const canMySched = isStaff() && classes.length > 1;
  const modeSaya = canMySched && AppState.jadwalMode === 'saya';
  const namaLogin = (AppState.user && AppState.user.nama_tampilan) || '';
  const selIso = getIsoUntukHari(b.hari_ini, selHari);
  const selPasaran = getPasaranJawa(selIso);
  const isKamisPon = selHari === 'Kamis' && selPasaran.pasaran === 'Pon';
  const mingguKe = jadwalMingguKe(b.hari_ini, selHari);
  const piketList = isStaff() ? getPiketHari(selHari) : [];

  let filtered = allJadwal.filter(j => j.hari === selHari);
  if (modeSaya) {
    filtered = filtered.filter(j => isJadwalGuruCocok(j.guru_pengampu, namaLogin));
    filtered.sort((a, b2) => {
      const ra = typeof parseJamRange === 'function' ? parseJamRange(a.waktu_belajar) : null;
      const rb = typeof parseJamRange === 'function' ? parseJamRange(b2.waktu_belajar) : null;
      return (ra ? ra.start : 9999) - (rb ? rb.start : 9999);
    });
  } else {
    filtered = filtered.filter(j => String(j.kelas).toUpperCase() === String(selKelas).toUpperCase());
  }
  const ordered = (!modeSaya && typeof withIstirahatRows === 'function') ? withIstirahatRows(filtered) : filtered;
  const seragamResolved = filtered.map(j => resolveSeragamPekan(j.seragam, selHari, mingguKe, j.mata_pelajaran, selIso)).filter(Boolean);
  const seragamUnik = Array.from(new Set(seragamResolved));
  const seragamUtama = (!modeSaya && seragamUnik.length) ? seragamUnik.join(' · ') : '';
  const selTglNum = Number((selIso.match(/-(\d{2})$/) || [])[1] || 0);
  const isKorpriPgri = isStaff() && (selTglNum === 17 || selTglNum === 25);
  const showMingguKe = isStaff() && !isKamisPon && !isKorpriPgri && filtered.some(j => isSeragamBerotasi(j.seragam, selHari, j.mata_pelajaran));

  const nowMs = typeof serverNow === 'function' ? serverNow() : Date.now();
  const dNow = new Date(nowMs);
  const minsNow = dNow.getHours() * 60 + dNow.getMinutes();
  const liburAgenda = String(b.libur_hari_ini || '').trim();
  const isWeekend = hariIniNama === 'Minggu' || (hariIniNama === 'Sabtu' && b.lima_hari_sekolah);
  const isTodayHoliday = selHari === hariIniNama && (isWeekend || !!liburAgenda);

  return `
    <div class="max-w-4xl mx-auto space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="min-w-0">
          <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran</h2>
          <p class="text-xs text-slate-500">${(!modeSaya && classes.length <= 1) ? `Kelas ${esc(selKelas)} • ` : ''}Urutan jam belajar harian &amp; info seragam.</p>
        </div>
        ${(canMySched || (!modeSaya && classes.length > 1) || isAdminUser()) ? `
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
          ${canMySched ? `
            <div class="sis-seg w-full sm:w-auto">
              <button type="button" class="${!modeSaya ? 'is-active' : ''}" onclick="AppState.jadwalMode='kelas'; renderApp()">Per Kelas</button>
              <button type="button" class="${modeSaya ? 'is-active' : ''}" onclick="AppState.jadwalMode='saya'; renderApp()">Jadwal Saya</button>
            </div>
          ` : ''}
          ${((!modeSaya && classes.length > 1) || isAdminUser()) ? `
          <div class="flex items-center justify-between gap-2 w-full sm:w-auto">
            ${(!modeSaya && classes.length > 1) ? `
              <select data-tone="emerald" onchange="AppState.selectedKelasJadwal=this.value; renderApp()" aria-label="Pilih Kelas"
                class="min-w-0 px-3.5 py-2 rounded-xl border border-emerald-200 text-xs font-bold bg-emerald-50 text-emerald-900">
                ${classes.map(k => `<option value="${esc(k)}" ${k === selKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
              </select>
            ` : '<span></span>'}
            ${isAdminUser() ? `
              <button type="button" onclick="openFormJadwalModal()"
                class="ml-auto shrink-0 justify-center px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <i class="ph-bold ph-plus"></i><span>Tambah</span>
              </button>
            ` : ''}
          </div>` : ''}
        </div>` : ''}
      </div>

      ${(liburAgenda || isWeekend) ? `
        <div class="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0 text-xs text-brand-900">
            <i class="ph-fill ph-calendar-blank text-brand-700 text-base shrink-0"></i>
            <span class="truncate"><strong>${esc(liburAgenda || 'Hari libur sekolah')}</strong>${liburAgenda ? '' : ` • ${esc(namaHariIni(hariIniServer()))}`}</span>
          </div>
          ${liburAgenda ? `<button type="button" onclick="switchTab('agenda')" class="text-[11px] font-bold text-brand-800 hover:underline shrink-0">Agenda</button>` : ''}
        </div>
      ` : ''}

      <!-- Tab Hari model kapsul -->
      <div class="sis-card p-1.5 grid gap-1" style="grid-template-columns:repeat(${Math.min(hariAktif.length,6)},minmax(0,1fr))">
        ${hariAktif.map(h => {
          const aktif = h === selHari;
          const isToday = h === hariIniNama;
          return `
            <button type="button" onclick="AppState.selectedHariJadwal='${h}'; renderApp()"
              class="relative py-2.5 px-1 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${aktif ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">
              <span class="sis-day-short">${esc(PENDEK[h] || h)}</span>
              <span class="sis-day-long">${esc(h)}</span>
              ${isToday ? `<span class="w-1.5 h-1.5 rounded-full ${aktif ? 'bg-amber-300' : 'bg-brand-600'} shrink-0" aria-label="Hari ini"></span>` : ''}
            </button>`;
        }).join('')}
      </div>

      ${(seragamUtama || piketList.length) ? `
        <div class="sis-info-strip">
          ${seragamUtama ? `
            <div class="sis-info-strip-row">
              <span class="inline-flex items-center gap-1.5 text-amber-800 font-bold shrink-0">
                ${sisIcon('i-star', 15)}
                <span>Seragam${showMingguKe ? ` <span class="font-medium opacity-75">(Mgg ${mingguKe})</span>` : ''}</span>
              </span>
              <span class="font-extrabold text-slate-900 text-right">${esc(seragamUtama)}</span>
            </div>
          ` : ''}
          ${piketList.length ? `
            <div class="sis-info-strip-row">
              <span class="text-brand-800 font-bold shrink-0">Piket Pagi</span>
              <span class="font-semibold text-slate-700 text-right leading-snug">${piketList.map(esc).join(' · ')}</span>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Timeline Harian (dengan penggabungan visual jam berurutan sama) -->
      ${(() => {
        const grouped = [];
        for (const item of ordered) {
          if (item._istirahat) { grouped.push(item); continue; }
          const prev = grouped[grouped.length - 1];
          const rng = typeof parseJamRange === 'function' ? parseJamRange(item.waktu_belajar) : null;
          if (prev && !prev._istirahat &&
              String(prev.mata_pelajaran || '').trim() === String(item.mata_pelajaran || '').trim() &&
              String(prev.guru_pengampu || '').trim() === String(item.guru_pengampu || '').trim() &&
              String(prev.kelas || '') === String(item.kelas || '') &&
              String(prev.link_mpi || '') === String(item.link_mpi || '') &&
              prev._endMin !== undefined && rng && rng.start === prev._endMin) {
            prev._slots.push(item);
            prev._endMin = rng.end;
            prev._endLbl = rng.label.split('–').map(s => s.trim())[1] || '';
          } else {
            const tp = rng ? rng.label.split('–').map(s => s.trim()) : [item.waktu_belajar || '-', ''];
            grouped.push(Object.assign({}, item, {
              _slots: [item],
              _startMin: rng ? rng.start : undefined,
              _endMin: rng ? rng.end : undefined,
              _startLbl: tp[0] || '',
              _endLbl: tp[1] || ''
            }));
          }
        }
        return grouped.length ? `
        <div class="sis-tl">
          ${grouped.map((j, idx) => {
            const posCls = grouped.length === 1 ? 'is-only' : (idx === 0 ? 'is-first' : (idx === grouped.length - 1 ? 'is-last' : ''));
            if (j._istirahat) {
              const parts = String(j.label || '').split('–').map(s => s.trim());
              return `
                <div class="sis-tl-row is-break ${posCls}">
                  <div class="sis-tl-time">
                    <div class="t-start">${esc(parts[0] || '')}</div>
                    ${parts[1] ? `<div class="t-end">${esc(parts[1])}</div>` : ''}
                  </div>
                  <div class="sis-tl-rail"><span class="sis-tl-dot"></span></div>
                  <div class="sis-tl-body">
                    <div class="sis-tl-break">
                      <span class="inline-flex items-center gap-1.5 text-xs font-bold"><i class="ph-bold ph-coffee"></i>Istirahat</span>
                      <span class="text-xs font-semibold">${esc(j.durasi)} mnt</span>
                    </div>
                  </div>
                </div>`;
            }
            const isLive = !isTodayHoliday && selHari === hariIniNama && j._startMin !== undefined && minsNow >= j._startMin && minsNow < j._endMin;
            const seragamItem = resolveSeragamPekan(j.seragam, selHari, mingguKe, j.mata_pelajaran, selIso);
            const showSeragam = seragamItem && (!seragamUtama || modeSaya);
            const jpCount = j._slots.length;
            const menuId = 'jdl-kb-' + idx;
            return `
              <div class="sis-tl-row ${isLive ? 'is-live' : ''} ${posCls}">
                <div class="sis-tl-time">
                  <div class="t-start">${esc(j._startLbl)}</div>
                  ${j._endLbl ? `<div class="t-end">${esc(j._endLbl)}</div>` : ''}
                </div>
                <div class="sis-tl-rail"><span class="sis-tl-dot"></span></div>
                <div class="sis-tl-body">
                  <div class="sis-tl-card">
                    <div class="min-w-0 flex-1">
                      ${isLive ? `<span class="sis-live-badge mb-1.5"><i class="sis-live-dot"></i>Sedang berlangsung</span>` : ''}
                      <h3 class="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">${esc(j.mata_pelajaran)}</h3>
                      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sis-mute mt-0.5">
                        ${modeSaya ? `<span class="px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 text-[11px] font-bold">Kls ${esc(j.kelas)}</span>` : ''}
                        <span class="inline-flex items-start gap-1 leading-snug"><span class="mt-0.5 shrink-0">${sisIcon('i-user', 13)}</span><span>${esc(j.guru_pengampu || '-')}</span></span>
                        ${showSeragam ? `<span class="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">${esc(seragamItem)}</span>` : ''}
                      </div>
                    </div>
                    <div class="flex items-center justify-end gap-1.5 shrink-0">
                      ${jpCount > 1 ? `<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold sis-tabnum whitespace-nowrap">${jpCount} JP</span>` : ''}
                      ${safeHref(j.link_mpi) ? `
                        <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                          class="px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition">
                          MPI
                        </a>
                      ` : ''}
                      ${isAdminUser() ? `
                        <div class="sis-kebab-wrap">
                          <button type="button" class="sis-kebab-btn" aria-label="Menu jadwal" onclick="event.stopPropagation();document.querySelectorAll('.sis-kebab-pop').forEach(p=>{if(p.id!=='${menuId}')p.hidden=true});const m=document.getElementById('${menuId}');if(m)m.hidden=!m.hidden">
                            <i class="ph-bold ph-dots-three-vertical"></i>
                          </button>
                          <div id="${menuId}" class="sis-kebab-pop" hidden>
                            ${j._slots.map((sl, si) => `
                              <button type="button" onclick="openFormJadwalModal(${ja(sl.id_jadwal)})">
                                <i class="ph ph-pencil-simple"></i><span>Ubah${jpCount > 1 ? ' jam ' + (si + 1) : ''}</span>
                              </button>
                              <button type="button" class="is-danger" onclick="confirmHapusJadwal(${ja(sl.id_jadwal)})">
                                <i class="ph ph-trash"></i><span>Hapus${jpCount > 1 ? ' jam ' + (si + 1) : ''}</span>
                              </button>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>
      ` : `
        <div class="sis-card p-10 text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mb-2">${sisIcon('i-clock', 24)}</div>
          <p class="text-sm font-bold text-slate-700">Belum ada jadwal</p>
          <p class="text-xs sis-mute mt-0.5">Tidak ada jadwal pelajaran untuk Kelas ${esc(selKelas)} pada hari ${esc(selHari)}.</p>
        </div>
      `; })()}
    </div>
  `;
}

function openFormJadwalModal(idJadwal = '') {
  if (!isAdminUser()) return;
  const b = AppState.beranda || {};
  const existing = idJadwal ? (b.jadwal || []).find(x => x.id_jadwal === idJadwal) : null;
  const classes = getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-jadwal" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
            <select name="kelas" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${(existing ? existing.kelas : AppState.selectedKelasJadwal) === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Hari</label>
            <select name="hari" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${HARI_LIST.map(h => `<option value="${h}" ${(existing ? existing.hari : AppState.selectedHariJadwal) === h ? 'selected' : ''}>${h}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Waktu Belajar</label>
          <input type="text" name="waktu_belajar" value="${esc(existing ? existing.waktu_belajar : '07.30 - 09.00')}"
            placeholder="Contoh: 07.30 - 09.00" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
          <input type="text" name="mata_pelajaran" required value="${esc(existing ? existing.mata_pelajaran : '')}"
            placeholder="Contoh: Matematika / IPAS" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Guru Pengampu</label>
            <input type="text" name="guru_pengampu" value="${esc(existing ? existing.guru_pengampu : AppState.user.nama_tampilan)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Seragam</label>
            <input type="text" name="seragam" value="${esc(existing ? existing.seragam : '')}"
              placeholder="Contoh: Merah Putih / Batik" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tautan Materi MPI (Opsional, https://)</label>
          <input type="url" name="link_mpi" value="${esc(existing ? existing.link_mpi : '')}"
            placeholder="https://..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-jadwal" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Jadwal</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-jadwal').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-jadwal');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    const res = existing
      ? await ApiClient.post('edit_jadwal', Object.assign({ id_jadwal: existing.id_jadwal }, payload))
      : await ApiClient.post('tambah_jadwal', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Jadwal berhasil disimpan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan jadwal.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Jadwal';
    }
  };
}

function confirmHapusJadwal(idJadwal) {
  if (!isAdminUser()) return;
  openConfirmModal({
    title: 'Hapus Jadwal Pelajaran?',
    message: 'Data jadwal ini akan dihapus permanen.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_jadwal', { id_jadwal: idJadwal });
      if (res && res.ok) {
        showToast('Jadwal dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus jadwal.', 'error');
      }
    }
  });
}

/* ==========================================================================
 *  13. HALAMAN INFO SEKOLAH, NOTIFIKASI & STATISTIK BACA
 * ======================================================================== */
function renderInfoView() {
  const b = AppState.beranda || { info: [], notifikasi: [] };
  const infos = b.info || [];
  const notifs = b.notifikasi || [];

  // Halaman khusus Notifikasi (dibuka dari ikon lonceng)
  if (AppState.infoSubTab === 'notifikasi') {
    const unread = notifs.filter(n => !n._sudah_baca).length;
    const backTab = AppState._prevTab && AppState._prevTab !== 'info' ? AppState._prevTab : 'beranda';
    return `
      <div class="max-w-3xl mx-auto space-y-4 view-enter">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" onclick="switchTab(${ja(backTab)})" aria-label="Kembali" class="sis-back-btn shrink-0">
              ${sisIcon('i-back', 20)}
            </button>
            <div class="min-w-0">
              <h2 class="text-lg font-extrabold text-slate-900 truncate">Notifikasi Masuk</h2>
              <p class="text-xs text-slate-500 truncate">${unread ? `${unread} belum dibaca` : 'Semua notifikasi sudah dibaca'}</p>
            </div>
          </div>
          ${unread ? `<button type="button" onclick="tandaiSemuaNotifDibaca()" class="px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold whitespace-nowrap shrink-0 transition">Tandai dibaca</button>` : ''}
        </div>

        <div class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2.5">
          ${notifs.length ? notifs.map(n => `
            <button type="button" onclick="openNotifDetail(${ja(n.id_notif)})" class="w-full text-left p-3.5 rounded-2xl border transition ${n._sudah_baca ? 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/60' : 'border-brand-200 bg-brand-50/60 hover:bg-brand-50'}">
              <div class="flex items-center justify-between gap-2">
                <span class="flex items-center gap-1.5">
                  ${n._sudah_baca ? '' : '<span class="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>'}
                  <span class="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-100 text-brand-800">${esc(n.sumber_app)}</span>
                </span>
                <span class="text-[11px] text-slate-400">${esc(n.waktu)}</span>
              </div>
              <div class="text-sm ${n._sudah_baca ? 'font-semibold' : 'font-extrabold'} text-slate-900 mt-1">${esc(n.judul)}</div>
              <p class="text-xs text-slate-600 mt-0.5 line-clamp-2">${esc(n.ringkasan)}</p>
            </button>
          `).join('') : `
            <div class="text-center py-10">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mb-2">${sisIcon('i-bell', 24)}</div>
              <p class="text-sm font-bold text-slate-700">Belum ada notifikasi</p>
              <p class="text-xs text-slate-500 mt-0.5">Pemberitahuan izin, koreksi data, dan info baru akan muncul di sini.</p>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // Halaman khusus Pengumuman Sekolah
  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Pengumuman Sekolah</h2>
          <p class="text-xs text-slate-500">Informasi dan pemberitahuan resmi dari sekolah untuk kelas Anda.</p>
        </div>
        ${isStaff() ? `
          <div class="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
            <button type="button" onclick="openStatistikBacaModal()"
              class="px-3.5 py-2.5 sm:py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5">
              ${sisIcon('i-chart', 16)}
              <span>Statistik Baca</span>
            </button>
            <button type="button" onclick="openFormInfoModal()"
              class="px-3.5 py-2.5 sm:py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <i class="ph-bold ph-plus"></i>
              <span>Buat Info</span>
            </button>
          </div>
        ` : ''}
      </div>

      <div class="sis-safe-pb">
        ${infos.length ? `
        <div class="sis-list-card">
          ${infos.map(inf => {
            const canEdit = isStaff() && (AppState.user.peran === 'admin' || inf._milik);
            const hasLamp = !!safeHref(inf.lampiran_url);
            return `
            <article class="px-4 py-4 border-b border-slate-100 last:border-b-0 cursor-pointer hover:bg-slate-50/70 transition ${!inf._sudah_baca ? 'bg-brand-50/35' : ''}" onclick="if(!event.target.closest('a,button'))openInfoDetailModal(${ja(inf.id_info)})">
              <div class="flex items-center justify-between gap-2">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-800 border border-brand-200 shrink-0">${esc(inf.kategori)}</span>
                <span class="text-[11px] text-slate-400 sis-tabnum truncate">${esc(formatWaktuId(inf.waktu_buat))}</span>
              </div>
              <h3 class="text-sm sm:text-base font-extrabold text-slate-900 mt-2 leading-snug">${!inf._sudah_baca ? '<span class="inline-block w-2 h-2 rounded-full bg-brand-600 mr-1.5 align-middle"></span>' : ''}${esc(inf.judul)}</h3>
              <p class="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed line-clamp-2">${esc(inf.isi_pesan)}</p>
              <div class="flex flex-wrap items-center justify-between gap-2 mt-2">
                <span class="text-[11px] text-slate-500 truncate">${esc(inf.nama_penulis)}${isStaff() ? ` • ${esc(sasaranLabel(inf.target_kelas))}` : ''}</span>
                ${(hasLamp || canEdit) ? `
                  <div class="flex items-center gap-2 shrink-0">
                    ${hasLamp ? `<a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:underline"><i class="ph-bold ph-paperclip"></i><span>Lampiran</span></a>` : ''}
                    ${canEdit ? `<button type="button" onclick="openFormInfoModal(${ja(inf.id_info)})" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-700">Edit</button><button type="button" onclick="confirmHapusInfo(${ja(inf.id_info)})" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700">Hapus</button>` : ''}
                  </div>
                ` : ''}
              </div>
            </article>`;
          }).join('')}
        </div>` : `
          <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <p class="text-xs text-slate-500">Belum ada pengumuman yang tersedia.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function tandaiNotifLokal(ids) {
  const b = AppState.beranda; if (!b) return [];
  const baru = [];
  (b.notifikasi || []).forEach(n => {
    if (ids.includes(n.id_notif) && !n._sudah_baca) { n._sudah_baca = true; baru.push(n.id_notif); }
  });
  if (baru.length) {
    b.belum_dibaca = Math.max(0, (b.belum_dibaca || 0) - baru.length);
    CacheStore.set('beranda', b);
    try { Badge.sync(); } catch (_) {}
    ApiClient.post('tandai_baca', { ids: baru }).catch(() => {});
  }
  return baru;
}
function tandaiSemuaNotifDibaca() {
  const b = AppState.beranda; if (!b) return;
  const n = tandaiNotifLokal((b.notifikasi || []).map(x => x.id_notif));
  if (n.length) showToast(n.length + ' notifikasi ditandai sudah dibaca.', 'success');
  renderApp();
}
function openNotifDetail(idNotif) {
  const b = AppState.beranda || {};
  const n = (b.notifikasi || []).find(x => x.id_notif === idNotif);
  if (!n) return;
  const ref = n.ref_id || '';
  const src = String(n.sumber_app || '').toUpperCase();
  let buka = '';
  if (ref && src === 'INFO_SEKOLAH' && (b.info || []).some(i => i.id_info === ref)) buka = `closeModal(); openInfoDetailModal(${ja(ref)})`;
  else if (ref && src === 'BERITA') buka = `closeModal(); openBeritaDetail(${ja(ref)})`;
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div class="min-w-0">
          <span class="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-sky-100 text-sky-800">${esc(n.sumber_app)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-2 leading-snug">${esc(n.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(n.waktu)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(n.ringkasan)}</div>
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        ${buka ? `<button type="button" onclick="${buka}" class="px-4 py-2.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-100 text-xs font-bold">Buka selengkapnya</button>` : ''}
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${n._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiNotifLokal([${ja(idNotif)}]); closeModal(); renderApp(); showToast('Ditandai sudah dibaca.','success')" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>`, 'max-w-md');
}
function tandaiInfoDibaca(idInfo) {
  const b = AppState.beranda; if (!b) return;
  const inf = (b.info || []).find(x => x.id_info === idInfo);
  if (inf && !inf._sudah_baca) {
    inf._sudah_baca = true;
    if (b.info_belum_dibaca > 0) b.info_belum_dibaca--;
    CacheStore.set('beranda', b);
    ApiClient.post('tandai_baca', { ids: [idInfo] }).catch(() => {});
  }
  closeModal(); renderApp(); showToast('Ditandai sudah dibaca.', 'success');
}

function openInfoDetailModal(idInfo) {
  const inf = (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo);
  if (!inf) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-800">${esc(inf.kategori)} • ${esc(sasaranLabel(inf.target_kelas))}</span>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-2">${esc(inf.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(inf.waktu_buat)} • Oleh ${esc(inf.nama_penulis)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(inf.isi_pesan)}</div>
      ${safeHref(inf.lampiran_url) ? `
        <div class="mt-4 pt-3 border-t border-slate-100">
          <a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold">
            <i class="ph-bold ph-paperclip"></i><span>Buka Lampiran</span>
          </a>
        </div>
      ` : ''}
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${inf._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiInfoDibaca(${ja(idInfo)})" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>
  `);
}

function openFormInfoModal(idInfo = '') {
  const existing = idInfo ? (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo) : null;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Pengumuman' : 'Terbitkan Pengumuman Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-info" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_INFO_LIST.map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
            <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${existing && existing.target_kelas === k ? 'selected' : ''}>${k === 'SEMUA' ? 'Semua Kelas' : 'Kelas ' + esc(k)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Pengumuman</label>
          <input type="text" name="judul" required minlength="3" maxlength="160" value="${esc(existing ? existing.judul : '')}"
            placeholder="Judul pengumuman..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
          <textarea name="isi_pesan" rows="4" required minlength="5"
            placeholder="Tuliskan isi pengumuman secara lengkap..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.isi_pesan : '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lampiran Gambar (Opsional)</label>
          <input type="file" id="info-file-input" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="lampiran_url" id="info-lampiran-url" value="${esc(existing ? existing.lampiran_url : '')}" />
          <div id="info-upload-st" class="text-[11px] text-slate-500 mt-1">${existing && existing.lampiran_url ? 'Lampiran terpasang.' : ''}</div>
        </div>
        ${!existing ? `
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="kirim_notif" checked class="rounded text-brand-700" />
            <span>Kirim notifikasi push ke orang tua / siswa sasaran</span>
          </label>
        ` : ''}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-info" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">
            ${existing ? 'Simpan' : 'Terbitkan'}
          </button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('info-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('info-upload-st');
    st.textContent = 'Mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'info' });
      if (up && up.ok) {
        document.getElementById('info-lampiran-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-info').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-info');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = {
      kategori: fd.get('kategori'),
      target_kelas: fd.get('target_kelas'),
      judul: fd.get('judul'),
      isi_pesan: fd.get('isi_pesan'),
      lampiran_url: fd.get('lampiran_url'),
      kirim_notif: Boolean(fd.get('kirim_notif'))
    };
    const res = existing
      ? await ApiClient.post('edit_info', Object.assign({ id_info: existing.id_info }, payload))
      : await ApiClient.post('tambah_info', payload);
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengumuman diperbarui.' : 'Pengumuman diterbitkan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan pengumuman.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan' : 'Terbitkan';
    }
  };
}

function confirmHapusInfo(idInfo) {
  openConfirmModal({
    title: 'Hapus Pengumuman?',
    message: 'Pengumuman beserta lampirannya akan dihapus.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_info', { id_info: idInfo });
      if (res && res.ok) {
        showToast('Pengumuman dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus.', 'error');
      }
    }
  });
}

async function openStatistikBacaModal() {
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Statistik Keterbacaan Pengumuman</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div id="stat-baca-body" class="mt-4 space-y-3 text-xs text-slate-500">${Skel.list(2)}</div>
    </div>
  `, 'max-w-xl');

  const res = await ApiClient.post('statistik_baca', {});
  const container = document.getElementById('stat-baca-body');
  if (!container) return;
  if (!res || !res.ok || !res.statistik || !res.statistik.length) {
    container.innerHTML = '<p class="text-center py-6">Belum ada data statistik keterbacaan.</p>';
    return;
  }
  container.innerHTML = res.statistik.map(st => `
    <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50">
      <div class="flex items-center justify-between gap-2">
        <div class="font-bold text-slate-900 text-sm">${esc(st.judul)}</div>
        <span class="px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 font-bold">${st.dibaca}/${st.total} (${st.persen}%)</span>
      </div>
      <div class="w-full h-2 rounded-full bg-slate-200 mt-2 overflow-hidden">
        <div class="h-full bg-emerald-500" style="width:${st.persen}%"></div>
      </div>
      ${st.belum_dibaca && st.belum_dibaca.length ? `
        <details class="mt-2">
          <summary class="cursor-pointer text-[11px] font-semibold text-amber-700">Belum membaca (${st.belum_dibaca.length} wali murid)</summary>
          <p class="mt-1 text-[11px] text-slate-600 leading-relaxed">${esc(st.belum_dibaca.join(', '))}</p>
        </details>
      ` : `<div class="mt-1.5 text-[11px] text-emerald-700 font-semibold">✓ Seluruh sasaran telah membaca.</div>`}
    </div>
  `).join('');
}

if (typeof document !== 'undefined' && !window._sisKebabBound) { window._sisKebabBound = true; document.addEventListener('click', () => document.querySelectorAll('.sis-kebab-pop').forEach(p => { p.hidden = true; })); }

'use strict';

/* ==========================================================================
 *  14. HALAMAN PUSAT DOKUMEN (UNGGAH & UNDUH)
 * ======================================================================== */
function renderDokumenView() {
  if (!AppState.dokumenData) {
    return AppState.loadErr.dokumen ? Skel.fail("retryLoad('dokumen')", 'Dokumen belum dapat dimuat.') : Skel.page(4, 'Memuat dokumen');
  }
  const data = AppState.dokumenData || { items: [], kategori_daftar: KATEGORI_DOK_LIST };
  const items = data.items || [];
  const cats = data.kategori_daftar || KATEGORI_DOK_LIST;

  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('dokumen')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Pusat Dokumen Sekolah</h2>
            <p class="text-xs text-slate-500">Unduh surat edaran, formulir, kalender akademik, dan materi belajar resmi.</p>
          </div>
        </div>
        ${isStaff() ? `
          <button type="button" onclick="openFormDokumenModal()"
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
            <i class="ph-bold ph-upload-simple"></i>
            <span>Unggah Dokumen</span>
          </button>
        ` : ''}
      </div>

      <!-- Pencarian & Filter Kategori -->
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div class="relative">
          <i class="ph ph-magnifying-glass text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input type="search" value="${esc(AppState.dokumenSearch)}"
            oninput="sisDebounce('dok', () => dokumenCari(this.value), 200)"
            placeholder="Cari judul dokumen atau nama file..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>
        <div class="flex items-center">
          <label class="sis-filter-wrap">
            <span class="sis-filter-label">Kategori:</span>
            <select aria-label="Filter kategori dokumen" class="sis-filter-select"
              onchange="AppState.dokumenKategori=this.value; loadDokumen(false)">
              <option value="" ${!AppState.dokumenKategori ? 'selected' : ''}>Semua</option>
              ${cats.map(c => `<option value="${esc(c)}" ${AppState.dokumenKategori === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            <i class="ph-bold ph-caret-down sis-filter-caret"></i>
          </label>
        </div>
      </div>

      <!-- Daftar Dokumen -->
      ${items.length ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${items.map(d => {
            const tipeColors = {
              PDF: 'bg-rose-100 text-rose-700',
              DOCX: 'bg-sky-100 text-sky-700',
              XLSX: 'bg-emerald-100 text-emerald-700',
              PPTX: 'bg-amber-100 text-amber-700'
            };
            const tipeU = String(d.tipe || '').toUpperCase();
            const badgeCls = tipeColors[tipeU] || 'bg-slate-100 text-slate-700';
            return `
              <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div class="flex items-start justify-between gap-2">
                    <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold uppercase ${badgeCls}">
                      ${esc(tipeU || 'FILE')} ${d.ukuran_kb ? `• ${esc(d.ukuran_kb)} KB` : ''}
                    </span>
                    <span class="text-[11px] text-slate-400">${esc(d.waktu)}</span>
                  </div>
                  <h3 class="text-sm font-bold text-slate-900 mt-2">${esc(d.judul)}</h3>
                  ${d.deskripsi ? `<p class="text-xs text-slate-600 mt-1 line-clamp-2">${esc(d.deskripsi)}</p>` : ''}
                  <div class="text-[11px] text-slate-400 mt-2">
                    ${esc(d.kategori)} • ${esc(sasaranLabel(d.target_kelas))} • Oleh ${esc(d.nama_penulis)}
                  </div>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                  <div class="flex gap-2">
                    ${safeHref(d.file_url) ? `
                      <a href="${esc(safeHref(d.file_url))}" target="_blank" rel="noopener noreferrer"
                        class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1">
                        <i class="ph ph-eye"></i><span>Lihat</span>
                      </a>
                    ` : ''}
                    ${safeHref(d.unduh_url) ? `
                      <a href="${esc(safeHref(d.unduh_url))}" target="_blank" rel="noopener noreferrer"
                        class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1">
                        <i class="ph-bold ph-download-simple"></i><span>Unduh</span>
                      </a>
                    ` : ''}
                  </div>

                  ${d.milik_saya ? `
                    <div class="flex gap-1.5">
                      <button type="button" onclick="openFormDokumenModal(${ja(d.id_dokumen)})" aria-label="Edit Dokumen"
                        class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700">
                        <i class="ph ph-pencil-simple"></i>
                      </button>
                      <button type="button" onclick="confirmHapusDokumen(${ja(d.id_dokumen)})" aria-label="Hapus Dokumen"
                        class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 flex items-center justify-center text-rose-700">
                        <i class="ph ph-trash"></i>
                      </button>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-folder-open text-4xl text-slate-300"></i>
          <p class="text-xs font-medium text-slate-500 mt-2">Tidak ada dokumen yang sesuai dengan filter saat ini.</p>
        </div>
      `}
    </div>
  `;
}

function openFormDokumenModal(idDok = '') {
  const existing = idDok && AppState.dokumenData ? (AppState.dokumenData.items || []).find(x => x.id_dokumen === idDok) : null;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Dokumen' : 'Unggah Dokumen Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-dokumen" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Berkas (PDF, DOCX, XLSX, PPTX — Maks. 5 MB)</label>
          <input type="file" id="dok-file-input" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" ${existing ? '' : 'required'}
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="file_url" id="dok-file-url" value="${esc(existing ? existing.file_url : '')}" />
          <input type="hidden" name="nama_file" id="dok-nama-file" value="${esc(existing ? existing.nama_file : '')}" />
          <input type="hidden" name="tipe_file" id="dok-tipe-file" value="${esc(existing ? existing.tipe : '')}" />
          <input type="hidden" name="ukuran_kb" id="dok-ukuran-kb" value="${esc(existing ? existing.ukuran_kb : 0)}" />
          <div id="dok-upload-st" class="text-[11px] text-slate-500 mt-1">${existing ? `File saat ini: ${esc(existing.nama_file)}` : ''}</div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Dokumen</label>
          <input type="text" name="judul" id="dok-judul-input" required minlength="3" maxlength="160" value="${esc(existing ? existing.judul : '')}"
            placeholder="Contoh: Surat Edaran Libur Semester" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_DOK_LIST.map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
            <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${existing && existing.target_kelas === k ? 'selected' : ''}>${k === 'SEMUA' ? 'Semua Kelas' : 'Kelas ' + esc(k)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Singkat (Opsional)</label>
          <textarea name="deskripsi" rows="2" maxlength="400" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.deskripsi : '')}</textarea>
        </div>

        ${!existing ? `
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="kirim_notif" checked class="rounded text-brand-700" />
            <span>Kirim notifikasi push ke sasaran dokumen</span>
          </label>
        ` : ''}

        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-dok" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Dokumen</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('dok-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      showToast('Ukuran dokumen maksimal 5 MB.', 'warning');
      e.target.value = '';
      return;
    }
    const st = document.getElementById('dok-upload-st');
    st.textContent = 'Mengunggah berkas ke Google Drive...';
    try {
      const b64 = await fileToBase64(f);
      const up = await ApiClient.post('upload_dokumen', { base64: b64, nama_file: f.name });
      if (up && up.ok) {
        document.getElementById('dok-file-url').value = up.url;
        document.getElementById('dok-nama-file').value = f.name;
        document.getElementById('dok-tipe-file').value = up.tipe || '';
        document.getElementById('dok-ukuran-kb').value = up.ukuran_kb;
        const judulInp = document.getElementById('dok-judul-input');
        if (!judulInp.value.trim()) {
          judulInp.value = f.name.replace(/\.[^.]+$/, '');
        }
        st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${esc(f.name)} (${esc(up.ukuran_kb)} KB) siap disimpan.</span>`;
      } else {
        st.innerHTML = `<span class="text-rose-600">${esc((up && up.message) || 'Gagal mengunggah.')}</span>`;
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-dokumen').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!fd.get('file_url')) {
      showToast('Silakan tunggu berkas selesai diunggah terlebih dahulu.', 'warning');
      return;
    }
    const btn = document.getElementById('btn-save-dok');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const payload = {
      judul: fd.get('judul'),
      deskripsi: fd.get('deskripsi'),
      kategori: fd.get('kategori'),
      target_kelas: fd.get('target_kelas'),
      file_url: fd.get('file_url'),
      nama_file: fd.get('nama_file'),
      tipe_file: fd.get('tipe_file'),
      ukuran_kb: Number(fd.get('ukuran_kb')) || 0,
      kirim_notif: Boolean(fd.get('kirim_notif'))
    };
    const res = existing
      ? await ApiClient.post('edit_dokumen', Object.assign({ id_dokumen: existing.id_dokumen }, payload))
      : await ApiClient.post('tambah_dokumen', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Dokumen berhasil disimpan.', 'success');
      await loadDokumen(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan dokumen.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Dokumen';
    }
  };
}

function confirmHapusDokumen(idDok) {
  openConfirmModal({
    title: 'Hapus Dokumen?',
    message: 'Dokumen akan dihapus dari daftar unduhan.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_dokumen', { id_dokumen: idDok });
      if (res && res.ok) {
        showToast('Dokumen dihapus.', 'success');
        await loadDokumen(false);
      } else {
        showToast((res && res.message) || 'Gagal menghapus dokumen.', 'error');
      }
    }
  });
}

/** Cari dokumen: tunggu pengguna berhenti mengetik (±350 ms) agar tidak memanggil server tiap huruf. */
let _dokCariT = null;
function dokumenCari(v) {
  AppState.dokumenSearch = v;
  clearTimeout(_dokCariT);
  loadDokumen(false);
}

'use strict';

/* ==========================================================================
 *  15. HALAMAN GALERI KEGIATAN
 * ======================================================================== */
/* ---- Galeri: daftar ALBUM (satu kartu per album) -> buka album = slider foto ---- */
function bukaAlbum(nama) {
  AppState.galeriAlbum = nama; AppState.galeriAlbumData = null; AppState.galIdx = 0;
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  loadGaleri(false);
}
function tutupAlbum() {
  AppState.galeriAlbum = ''; AppState.galeriAlbumData = null; AppState.galIdx = 0;
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  loadGaleri(true);
}
function galCaptionHtml(g) {
  if (!g) return '';
  return `
    <div class="min-w-0">
      <h3 class="text-sm font-extrabold text-slate-900 break-words">${esc(g.judul)}</h3>
      ${g.keterangan ? `<p class="text-xs text-slate-600 mt-1 whitespace-pre-line">${esc(g.keterangan)}</p>` : ''}
      ${g.nama_penulis ? `<p class="text-[11px] text-slate-400 mt-1">Oleh ${esc(g.nama_penulis)}</p>` : ''}
    </div>
    <div class="flex flex-wrap gap-2 mt-3">
      ${g.dari_berita ? `<button type="button" onclick="openBeritaDetail(${ja(g.dari_berita)})" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-100"><i class="ph-bold ph-newspaper"></i>Baca berita</button>` : ''}
      ${g.milik_saya ? `
        <button type="button" onclick="openEditGaleriModal(${ja(g.id_galeri)})" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Edit</button>
        <button type="button" onclick="confirmHapusGaleri(${ja(g.id_galeri)})" class="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-100">Hapus</button>` : ''}
    </div>`;
}
function galSet(i) {
  const d = AppState.galeriAlbumData; const items = (d && d.items) || [];
  if (!items.length) return;
  i = Math.max(0, Math.min(items.length - 1, i));
  AppState.galIdx = i;
  const cap = document.getElementById('gal-caption'); if (cap) cap.innerHTML = galCaptionHtml(items[i]);
  const cnt = document.getElementById('gal-count'); if (cnt) cnt.textContent = `${i + 1} / ${items.length}`;
  document.querySelectorAll('[data-gal-thumb]').forEach(t => {
    const on = Number(t.dataset.galThumb) === i;
    t.classList.toggle('ring-2', on); t.classList.toggle('ring-brand-600', on); t.classList.toggle('opacity-60', !on);
    if (on && t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (_) {} }
  });
}
function galGo(i) {
  const el = document.getElementById('gal-slider'); if (!el) return;
  el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
}
function galNext(dir) { galGo(Math.max(0, (AppState.galIdx || 0) + dir)); }
function galBind() {
  const el = document.getElementById('gal-slider'); if (!el) return;
  if (AppState.galIdx) el.scrollLeft = AppState.galIdx * el.clientWidth;
  let t = 0;
  el.addEventListener('scroll', () => {
    clearTimeout(t);
    t = setTimeout(() => { const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (i !== AppState.galIdx) galSet(i); }, 70);
  }, { passive: true });
  galSet(AppState.galIdx || 0);
}

function renderGaleriView() {
  const data = AppState.galeriData;
  const album = AppState.galeriAlbum;
  const addBtn = isStaff() ? `
    <button type="button" onclick="openFormGaleriModal()"
      class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
      <i class="ph-bold ph-camera-plus"></i><span>Unggah Foto</span>
    </button>` : '';

  /* --- dalam sebuah album --- */
  if (album) {
    const ad = AppState.galeriAlbumData;
    const back = `<button type="button" onclick="tutupAlbum()" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold shadow-sm hover:bg-slate-50"><i class="ph-bold ph-arrow-left"></i>Semua Album</button>`;
    if (!ad) {
      return `<div class="space-y-4 max-w-3xl mx-auto">${back}${AppState.loadErr.galeri ? Skel.fail("retryLoad('galeri')", 'Album belum dapat dimuat.') : `<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-64')}<div class="p-4">${Skel.line('w-1/2', 'h-5')}</div></div>`}</div>`;
    }
    const items = ad.items || [];
    return `
      <div class="space-y-4 max-w-3xl mx-auto view-enter">
        <div class="flex items-center justify-between gap-2">${back}${addBtn}</div>
        <div>
          <h2 class="text-lg font-extrabold text-slate-900 break-words">${esc(album)}</h2>
          <p class="text-xs text-slate-500">${items.length} foto${ad.total > items.length ? ` (menampilkan ${items.length} terbaru)` : ''}</p>
        </div>
        ${items.length ? `
          <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div class="relative bg-slate-950">
              <div id="gal-slider" class="flex overflow-x-auto snap-x snap-mandatory" style="scrollbar-width:none;-webkit-overflow-scrolling:touch">
                ${items.map((g, i) => `
                  <button type="button" onclick="openLightboxModal(${ja(g.foto_besar || g.foto_url)}, ${ja(g.judul)}, ${ja(g.keterangan || g.album)})"
                    class="min-w-full snap-center flex items-center justify-center bg-slate-950" style="height:min(62vh,420px)">
                    <img src="${esc(safeHref(i < 2 ? (g.foto_besar || g.foto_url) : (g.foto_kecil || g.foto_url)))}" ${i < 2 ? '' : 'loading="lazy"'} alt="${esc(g.judul)}" class="max-w-full max-h-full object-contain"
                      onerror="this.style.opacity=.2" />
                  </button>`).join('')}
              </div>
              ${items.length > 1 ? `
                <button type="button" onclick="galNext(-1)" aria-label="Sebelumnya" class="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/60 text-white flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
                <button type="button" onclick="galNext(1)" aria-label="Berikutnya" class="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/60 text-white flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button>` : ''}
              <span id="gal-count" class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-bold">1 / ${items.length}</span>
            </div>
            ${items.length > 1 ? `
              <div class="flex flex-wrap gap-2 p-3 border-b border-slate-100 max-h-[7.5rem] overflow-y-auto">
                ${items.map((g, i) => `<button type="button" data-gal-thumb="${i}" onclick="galGo(${i})" class="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100 opacity-60 transition"><img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="" loading="lazy" class="w-full h-full object-cover" /></button>`).join('')}
              </div>` : ''}
            <div id="gal-caption" class="p-4 sm:p-5"></div>
          </div>
        ` : `
          <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <i class="ph ph-images text-4xl text-slate-300"></i>
            <p class="text-xs text-slate-500 mt-2">Belum ada foto pada album ini.</p>
          </div>`}
      </div>`;
  }

  /* --- daftar album --- */
  if (!data) {
    return AppState.loadErr.galeri ? Skel.fail("retryLoad('galeri')", 'Galeri belum dapat dimuat.') : `<div class="space-y-4">${Skel.line('w-56', 'h-5')}${Skel.grid(6)}</div>`;
  }
  const albums = data.album_daftar || [];
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('galeri')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Galeri Kegiatan Sekolah</h2>
            <p class="text-xs text-slate-500">Dokumentasi pembelajaran, prestasi, dan momen kebersamaan siswa.</p>
          </div>
        </div>
        ${addBtn}
      </div>
      ${albums.length ? `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          ${albums.map(al => `
            <button type="button" onclick="bukaAlbum(${ja(al.album)})" class="group h-full flex flex-col text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition active:scale-[.98]">
              <div class="aspect-[4/3] w-full overflow-hidden bg-slate-100 relative shrink-0">
                ${al.cover_kecil ? `<img src="${esc(safeHref(al.cover_kecil))}" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" onerror="this.style.display='none'" />` : '<div class="w-full h-full flex items-center justify-center"><i class="ph ph-images text-4xl text-slate-300"></i></div>'}
                <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-bold inline-flex items-center gap-1"><i class="ph-fill ph-images"></i>${al.jumlah}</span>
                ${al.dari_berita ? '<span class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 text-brand-800 text-[11px] font-bold inline-flex items-center gap-1"><i class="ph-fill ph-newspaper"></i>Berita</span>' : ''}
              </div>
              <div class="p-3 flex-1 flex flex-col justify-between gap-1">
                <h3 class="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">${esc(al.album)}</h3>
                <p class="text-[11px] text-slate-500 sis-tabnum">${al.jumlah} foto</p>
              </div>
            </button>`).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-images text-4xl text-slate-300"></i>
          <p class="text-xs text-slate-500 mt-2">Belum ada album foto.</p>
        </div>`}
    </div>`;
}

function openEditGaleriModal(idGal) {
  const items = ((AppState.galeriAlbumData && AppState.galeriAlbumData.items) || (AppState.galeriData && AppState.galeriData.items) || []);
  const g = items.find(x => x.id_galeri === idGal);
  if (!g) { showToast('Foto tidak ditemukan. Segarkan halaman.', 'error'); return; }
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Edit Foto Galeri</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-edit-galeri" class="mt-4 space-y-3.5">
        <img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="" class="w-full h-40 object-cover rounded-2xl border border-slate-200" />
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Foto</label>
          <input type="text" name="judul" required minlength="2" maxlength="120" value="${esc(g.judul)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Album</label>
            <input type="text" name="album" maxlength="40" value="${esc(g.album)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Urutan</label>
            <input type="number" name="urutan" min="0" max="999" value="${esc(g.urutan)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
          <textarea name="keterangan" rows="2" maxlength="300" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(g.keterangan)}</textarea>
        </div>
        <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" name="tampil" ${g.tampil !== false ? 'checked' : ''} class="rounded text-brand-700" />
          <span>Tampilkan di galeri & slider beranda</span>
        </label>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  `);
  document.getElementById('form-edit-galeri').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await ApiClient.post('edit_galeri', {
      id_galeri: idGal, judul: fd.get('judul'), album: fd.get('album'), keterangan: fd.get('keterangan'),
      urutan: fd.get('urutan'), tampil: fd.get('tampil') ? 'YA' : 'TIDAK'
    });
    if (res && res.ok) {
      closeModal(); showToast('Foto galeri diperbarui.', 'success');
      await loadGaleri(false); refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal memperbarui foto.', 'error');
    }
  };
}


/* ==========================================================================
 *  BERITA KEGIATAN
 * ======================================================================== */
function beritaCardHtml(x, compact) {
  const img = safeHref(x.foto_kecil || x.foto_url);
  const tgl = x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '';
  return `
    <button type="button" onclick="openBeritaDetail(${ja(x.id_berita)})"
      class="w-full text-left flex gap-3 p-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 transition ${x.tampil === false ? 'opacity-60' : ''}">
      <div class="${compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28'} rounded-xl overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'" />` : `<span class="text-slate-300">${sisIcon('i-news', 28)}</span>`}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] font-bold text-brand-700 uppercase">${esc(x.kategori)}</span>
          ${x.tampil === false ? '<span class="text-[11px] font-bold text-slate-500 bg-slate-200 px-1.5 rounded">Disembunyikan</span>' : ''}
          ${x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase()) ? `<span class="text-[11px] font-semibold text-slate-500">Kelas ${esc(x.target_kelas)}</span>` : ''}
        </div>
        <div class="text-sm font-bold text-slate-900 leading-snug line-clamp-2">${esc(x.judul)}</div>
        ${compact ? '' : `<p class="text-xs text-slate-500 mt-0.5 line-clamp-2">${esc(x.ringkasan)}</p>`}
        <div class="text-[11px] text-slate-400 mt-1">${esc(tgl)}${x.nama_penulis ? ` • ${esc(x.nama_penulis)}` : ''}</div>
      </div>
    </button>`;
}

function renderBeritaView() {
  if (!AppState.beritaData && !((AppState.beranda && AppState.beranda.berita_terbaru) || []).length) {
    return AppState.loadErr.berita ? Skel.fail("retryLoad('berita')", 'Berita belum dapat dimuat.') : `<div class="space-y-3">${Skel.line('w-48', 'h-5')}${Skel.list(4)}</div>`;
  }
  const data = AppState.beritaData || { items: (AppState.beranda && AppState.beranda.berita_terbaru) || [], kategori_daftar: [] };
  const items = data.items || [];
  const kats = data.kategori_daftar || [];
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('berita')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Berita Kegiatan</h2>
            <p class="text-xs text-slate-500">Kabar kegiatan dan prestasi siswa dari sekolah dan kelas.</p>
          </div>
        </div>
        ${isStaff() ? `<button type="button" onclick="openFormBeritaModal()" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"><i class="ph-bold ph-plus"></i><span>Tulis Berita</span></button>` : ''}
      </div>
      ${kats.length ? `<div class="flex items-center">
        <label class="sis-filter-wrap">
          <span class="sis-filter-label">Kategori:</span>
          <select aria-label="Filter kategori berita" class="sis-filter-select"
            onchange="AppState.beritaKategori=this.value; renderApp(); loadBerita(false)">
            <option value="" ${!AppState.beritaKategori ? 'selected' : ''}>Semua</option>
            ${kats.map(k => `<option value="${esc(k)}" ${AppState.beritaKategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
          </select>
          <i class="ph-bold ph-caret-down sis-filter-caret"></i>
        </label>
      </div>` : ''}
      ${items.length
        ? `<div class="sis-berita-grid">${items.map(x => beritaCardHtml(x, false)).join('')}</div>`
        : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><div class="inline-flex text-slate-300">${sisIcon('i-news', 36)}</div><div class="text-sm font-bold text-slate-800 mt-2">Belum ada berita</div><p class="text-xs text-slate-500 mt-1">${isStaff() ? 'Tekan "Tulis Berita" untuk menerbitkan kegiatan terbaru.' : 'Berita kegiatan akan muncul di sini.'}</p></div>`}
    </div>`;
}

/* ---- Berita sebagai HALAMAN PENUH (dibaca dari atas, seperti artikel web) ---- */
function openBeritaDetail(id) {
  closeModal();
  if (!AppState.beritaOpen) AppState.beritaFrom = AppState.activeTab === 'berita' ? 'berita' : AppState.activeTab;
  AppState.beritaOpen = id;
  AppState.activeTab = 'berita';
  AppState.beritaPageErr = '';
  AppState.beritaPage = (AppState._beritaCache && AppState._beritaCache[id]) || null;
  try { history.pushState({ sisBerita: id }, ''); } catch (_) {}
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
  muatBeritaPage(id);
}
async function muatBeritaPage(id) {
  const res = await ApiClient.post('detail_berita', { id_berita: id });
  if (AppState.beritaOpen !== id) return;
  if (res && res.ok) {
    AppState._beritaCache = AppState._beritaCache || {};
    AppState._beritaCache[id] = res.berita;
    AppState._beritaDetail = res.berita;
    AppState.beritaPage = res.berita;
    AppState.beritaPageErr = '';
  } else if (!AppState.beritaPage) {
    AppState.beritaPageErr = (res && res.message) || 'Berita tidak dapat dimuat.';
  }
  if (AppState.beritaOpen === id && AppState.activeTab === 'berita') renderApp();
}
function tutupBerita(viaPop) {
  if (!AppState.beritaOpen) return;
  if (!viaPop && history.state && history.state.sisBerita) { history.back(); return; }
  AppState.beritaOpen = ''; AppState.beritaPage = null; AppState.beritaPageErr = '';
  AppState.activeTab = AppState.beritaFrom || 'berita';
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
window.addEventListener('popstate', () => { if (AppState.beritaOpen) tutupBerita(true); });
function lihatAlbumBerita(judul) {
  AppState.beritaOpen = ''; AppState.beritaPage = null;
  try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {}
  AppState.galeriAlbum = String(judul || '').trim().slice(0, 40); AppState.galeriAlbumData = null; AppState.galIdx = 0;
  switchTab('galeri', { keepAlbum: true });
}
function renderBeritaPage() {
  const x = AppState.beritaPage;
  const back = `<button type="button" onclick="tutupBerita()" aria-label="Kembali" class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-brand-700"><span class="sis-back-btn shrink-0">${sisIcon('i-back', 20)}</span><span>Kembali</span></button>`;
  if (!x) {
    if (AppState.beritaPageErr) return `<div class="space-y-4 max-w-3xl mx-auto">${back}<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><i class="ph ph-warning-circle text-4xl text-slate-300"></i><p class="text-sm text-slate-700 mt-2">${esc(AppState.beritaPageErr)}</p></div></div>`;
    return `<div class="space-y-4 max-w-3xl mx-auto">${back}<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-56')}<div class="p-5 space-y-3">${Skel.line('w-2/3', 'h-6')}${Skel.list(4)}</div></div></div>`;
  }
  const fotos = x.foto || [];
  const tgl = x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '';
  const paras = String(x.isi || x.ringkasan || '').split(/\n{2,}/).map(t => t.trim()).filter(Boolean)
    .map(t => `<p class="text-slate-700">${esc(t)}</p>`).join('');
  const isKelas = x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase());
  const kelasTxt = isKelas ? 'Kelas ' + esc(x.target_kelas) : (isStaff() ? 'Seluruh sekolah' : '');
  return `
    <article class="max-w-3xl mx-auto space-y-4 view-enter">
      <div class="sticky top-16 z-10 -mx-4 px-4 py-2 bg-slate-50/90 backdrop-blur flex items-center gap-2">
        ${back}
      </div>
      <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        ${fotos.length ? `<button type="button" onclick="openLightboxModal(${ja(fotos[0].besar)}, ${ja(x.judul)}, '')" class="block w-full bg-slate-100">
          <img src="${esc(safeHref(fotos[0].besar))}" alt="" class="sis-berita-hero" onerror="this.style.display='none'" /></button>` : ''}
        <div class="p-5 sm:p-8 space-y-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-800 border border-brand-200">${esc(x.kategori)}</span>
            ${x.tampil === false ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600">Disembunyikan</span>' : ''}
          </div>
          <h1 class="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${esc(x.judul)}</h1>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            ${tgl ? `<span class="inline-flex items-center gap-1"><i class="ph ph-calendar-blank"></i>${esc(tgl)}</span>` : ''}
            ${x.nama_penulis ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(x.nama_penulis)}</span>` : ''}
            ${kelasTxt ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>${kelasTxt}</span>` : ''}
          </div>
          <div class="sis-berita-prose space-y-3.5 pt-1">${paras}</div>
          ${fotos.length > 1 ? `
            <div class="pt-2">
              <div class="text-xs font-bold text-slate-800 mb-2">Foto kegiatan</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                ${fotos.slice(1).map(f => `<button type="button" onclick="openLightboxModal(${ja(f.besar)}, ${ja(x.judul)}, '')" class="sis-berita-thumb rounded-xl overflow-hidden bg-slate-100 border border-slate-200"><img src="${esc(safeHref(f.kecil))}" alt="" loading="lazy" class="w-full h-full object-cover" /></button>`).join('')}
              </div>
            </div>` : ''}
          ${fotos.length ? `<button type="button" onclick="lihatAlbumBerita(${ja(x.judul)})" class="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity"><i class="ph-bold ph-images"></i>Lihat di Galeri</button>` : ''}
          ${x.milik_saya ? `<div class="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
            <button type="button" onclick="openFormBeritaModal(${ja(x.id_berita)})" class="px-3.5 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-100">Ubah</button>
            <button type="button" onclick="toggleTampilBerita(${ja(x.id_berita)}, ${x.tampil === false ? 'true' : 'false'})" class="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">${x.tampil === false ? 'Tampilkan' : 'Sembunyikan'}</button>
            <button type="button" onclick="hapusBerita(${ja(x.id_berita)})" class="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-100">Hapus</button>
          </div>` : ''}
        </div>
      </div>
      <div class="pb-2">${back}</div>
    </article>`;
}

async function toggleTampilBerita(id, tampil) {
  const res = await ApiClient.post('edit_berita', { id_berita: id, tampil });
  if (res && res.ok) { closeModal(); showToast(tampil ? 'Berita ditampilkan.' : 'Berita disembunyikan.', 'success'); if (AppState._beritaCache) delete AppState._beritaCache[id]; await loadBerita(false); refreshBeranda(true); if (AppState.beritaOpen === id) muatBeritaPage(id); }
  else showToast((res && res.message) || 'Gagal mengubah berita.', 'error');
}
async function hapusBerita(id) {
  openConfirmModal({
    title: 'Hapus berita?', message: 'Berita beserta fotonya akan dihapus dan tidak dapat dikembalikan.',
    confirmLabel: 'Ya, Hapus', danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_berita', { id_berita: id });
      if (res && res.ok) { showToast('Berita dihapus.', 'success'); if (AppState._beritaCache) delete AppState._beritaCache[id]; if (AppState.beritaOpen === id) { AppState.beritaOpen = ''; AppState.beritaPage = null; try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {} AppState.activeTab = 'berita'; renderApp(); } await loadBerita(false); refreshBeranda(true); }
      else { showToast((res && res.message) || 'Gagal menghapus berita.', 'error'); }
    }
  });
}

const BeritaForm = { fotos: [], uploading: 0 };
function beritaRenderFotoDraft() {
  const el = document.getElementById('brt-fotos'); if (!el) return;
  el.innerHTML = BeritaForm.fotos.map((u, i) => `
    <div class="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
      <img src="${esc(safeHref(u))}" alt="" class="w-full h-full object-cover" />
      ${i === 0 ? '<span class="absolute bottom-0 inset-x-0 text-[11px] font-bold text-white bg-black/50 text-center">Sampul</span>' : ''}
      <button type="button" onclick="BeritaForm.fotos.splice(${i},1); beritaRenderFotoDraft()" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-[11px] flex items-center justify-center"><i class="ph-bold ph-x"></i></button>
    </div>`).join('');
}

async function openFormBeritaModal(idEdit) {
  let cur = null;
  if (idEdit) {
    cur = AppState._beritaDetail && AppState._beritaDetail.id_berita === idEdit ? AppState._beritaDetail : null;
    if (!cur) { const r = await ApiClient.post('detail_berita', { id_berita: idEdit }); if (r && r.ok) cur = r.berita; }
    if (!cur) { showToast('Berita tidak dapat dimuat.', 'error'); return; }
  }
  BeritaForm.fotos = cur ? (cur.foto || []).map(f => f.foto_url) : [];
  BeritaForm.uploading = 0;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  const kats = (AppState.beritaData && AppState.beritaData.kategori_daftar && AppState.beritaData.kategori_daftar.length) ? AppState.beritaData.kategori_daftar : ['Kegiatan', 'Prestasi', 'Pembelajaran', 'Ekstrakurikuler', 'Lainnya'];
  const v = (k) => cur ? esc(cur[k] || '') : '';
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto max-h-[92vh]">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${cur ? 'Ubah Berita' : 'Tulis Berita Kegiatan'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-berita" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul</label>
          <input type="text" name="judul" required minlength="3" maxlength="150" value="${v('judul')}" placeholder="Contoh: Siswa Kelas 4 Juara Lomba Kebersihan" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${kats.map(k => `<option value="${esc(k)}" ${cur && cur.kategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Kegiatan</label>
            <input type="date" name="tanggal_kegiatan" max="${esc(todayIso())}" value="${esc(cur && cur.tanggal_kegiatan ? cur.tanggal_kegiatan : todayIso())}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk</label>
          <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            ${classes.map(k => `<option value="${esc(k)}" ${cur && cur.target_kelas === k ? 'selected' : ''}>${k === 'SEMUA' ? 'Seluruh sekolah' : 'Kelas ' + esc(k)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Berita</label>
          <textarea name="isi" rows="6" required minlength="10" maxlength="3000" placeholder="Ceritakan kegiatan: apa, kapan, siapa yang terlibat, dan hasilnya." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${v('isi')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto (maks. 5, foto pertama jadi sampul)</label>
          <input type="file" id="brt-file" accept="image/*" multiple class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <div id="brt-st" class="text-[11px] text-slate-500 mt-1">Foto dikompresi otomatis.</div>
          <div id="brt-fotos" class="flex flex-wrap gap-2 mt-2"></div>
        </div>
        ${cur ? '' : `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="kirim_notif" class="rounded text-brand-700" /><span>Kirim notifikasi ke orang tua</span></label>`}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-brt" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${cur ? 'Simpan Perubahan' : 'Terbitkan'}</button>
        </div>
      </form>
    </div>`, 'max-w-2xl');
  beritaRenderFotoDraft();

  document.getElementById('brt-file').onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const st = document.getElementById('brt-st');
    const room = 5 - BeritaForm.fotos.length;
    if (!room) { st.textContent = 'Maksimal 5 foto.'; return; }
    const pick = files.slice(0, room);
    BeritaForm.uploading += pick.length;
    let okN = 0;
    for (const f of pick) {
      st.textContent = `Mengunggah foto ${okN + 1} dari ${pick.length}...`;
      try {
        const b64 = await compressImageFile(f);
        const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'berita' });
        if (up && up.ok) { BeritaForm.fotos.push(up.url); okN++; beritaRenderFotoDraft(); }
        else { st.textContent = (up && up.message) || 'Gagal mengunggah foto.'; }
      } catch (err) { st.textContent = err.message; }
      BeritaForm.uploading--;
    }
    if (okN === pick.length) st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${okN} foto siap.</span>${files.length > room ? ' Sebagian foto dilewati (maks. 5).' : ''}`;
  };

  document.getElementById('form-berita').onsubmit = async (e) => {
    e.preventDefault();
    if (BeritaForm.uploading > 0) { showToast('Tunggu hingga unggah foto selesai.', 'warning'); return; }
    const fd = new FormData(e.target);
    const btn = document.getElementById('btn-save-brt');
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    const body = {
      judul: fd.get('judul'), kategori: fd.get('kategori'), tanggal_kegiatan: fd.get('tanggal_kegiatan'),
      target_kelas: fd.get('target_kelas'), isi: fd.get('isi'), fotos: BeritaForm.fotos.slice()
    };
    let res;
    if (cur) res = await ApiClient.post('edit_berita', Object.assign({ id_berita: cur.id_berita }, body));
    else res = await ApiClient.post('tambah_berita', Object.assign(body, { kirim_notif: Boolean(fd.get('kirim_notif')) }));
    if (res && res.ok) {
      closeModal(); showToast(cur ? 'Berita diperbarui.' : 'Berita diterbitkan.', 'success');
      AppState._beritaDetail = null;
      const idOpen = AppState.beritaOpen; if (idOpen && AppState._beritaCache) delete AppState._beritaCache[idOpen];
      await loadBerita(false); refreshBeranda(true);
      if (idOpen) muatBeritaPage(idOpen);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan berita.', 'error');
      btn.disabled = false; btn.textContent = cur ? 'Simpan Perubahan' : 'Terbitkan';
    }
  };
}

function openLightboxModal(url, title, desc) {
  const cleanUrl = safeHref(url);
  if (!cleanUrl) return;
  openModal(`
    <div class="bg-slate-950 text-white flex flex-col max-h-[92vh]">
      <div class="flex items-center justify-between p-4 border-b border-white/10">
        <div class="min-w-0">
          <h3 class="text-sm font-bold truncate">${esc(title || 'Pratinjau Gambar')}</h3>
          ${desc ? `<p class="text-xs text-slate-400 truncate">${esc(desc)}</p>` : ''}
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <div class="flex-1 overflow-auto flex items-center justify-center p-2 bg-black">
        <img src="${esc(cleanUrl)}" alt="${esc(title)}" class="max-w-full max-h-[76vh] object-contain rounded-lg" />
      </div>
    </div>
  `, 'max-w-3xl');
}

function openFormGaleriModal() {
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Unggah Foto Galeri Kegiatan</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-galeri" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Foto Kegiatan</label>
          <input type="file" id="gal-file-input" accept="image/*" required
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="foto_url" id="gal-foto-url" />
          <div id="gal-upload-st" class="text-[11px] text-slate-500 mt-1">Otomatis dikompresi agar cepat dimuat di ponsel wali murid.</div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Foto</label>
          <input type="text" name="judul" required minlength="2" maxlength="140" placeholder="Contoh: Praktik Sains Kelas 4"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Album</label>
            <input type="text" name="album" value="Kegiatan Belajar" maxlength="60"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
            <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}">${k === 'SEMUA' ? 'Semua Kelas' : 'Kelas ' + esc(k)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan (Opsional)</label>
          <textarea name="keterangan" rows="2" maxlength="300" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-gal" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Foto</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('gal-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('gal-upload-st');
    st.textContent = 'Mengompresi & mengunggah foto...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'galeri' });
      if (up && up.ok) {
        document.getElementById('gal-foto-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Foto siap diterbitkan.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah foto.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-galeri').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!fd.get('foto_url')) {
      showToast('Tunggu hingga proses unggah foto selesai.', 'warning');
      return;
    }
    const btn = document.getElementById('btn-save-gal');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const res = await ApiClient.post('tambah_galeri', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Foto ditambahkan ke galeri.', 'success');
      await loadGaleri(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan foto.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Foto';
    }
  };
}

function confirmHapusGaleri(idGal) {
  openConfirmModal({
    title: 'Hapus Foto Galeri?',
    message: 'Foto akan dihapus dari galeri sekolah.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_galeri', { id_galeri: idGal });
      if (res && res.ok) {
        showToast('Foto dihapus.', 'success');
        await loadGaleri(false);
      } else {
        showToast((res && res.message) || 'Gagal menghapus foto.', 'error');
      }
    }
  });
}

'use strict';

/* ==========================================================================
 *  16. HALAMAN KANAL LAPORAN BSAN (BUDAYA SEKOLAH AMAN & NYAMAN)
 * ======================================================================== */
function renderLaporanView() {
  if (!AppState.laporanData) {
    return AppState.loadErr.laporan ? Skel.fail("retryLoad('laporan')", 'Laporan belum dapat dimuat.') : Skel.page(3, 'Memuat laporan');
  }
  const data = AppState.laporanData || { items: [], ringkasan: { total: 0, baru: 0, diproses: 0, selesai: 0 } };
  const items = data.items || [];
  const r = data.ringkasan || {};

  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('laporan')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Kanal Budaya Sekolah Aman &amp; Nyaman (BSAN)</h2>
            <p class="text-xs text-slate-500">Saluran pengaduan, saran keselamatan, dan pencegahan perundungan (mendukung mode anonim).</p>
          </div>
        </div>
        <button type="button" onclick="openFormLaporanModal()"
          class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <i class="ph-bold ph-plus-circle"></i>
          <span>Kirim Laporan / Saran</span>
        </button>
      </div>

      <!-- Filter Status -->
      <div class="sis-seg w-full overflow-x-auto">
        ${[
          { id: '', label: `Semua (${r.total || 0})` },
          { id: 'BARU', label: `Baru${r.baru ? ' (' + r.baru + ')' : ''}` },
          { id: 'DIPROSES', label: `Proses${r.diproses ? ' (' + r.diproses + ')' : ''}` },
          { id: 'SELESAI', label: `Selesai${r.selesai ? ' (' + r.selesai + ')' : ''}` }
        ].map(f => `
          <button type="button" class="${AppState.laporanFilterStatus === f.id ? 'is-active' : ''}" onclick="AppState.laporanFilterStatus='${f.id}'; loadLaporan(false)">
            ${esc(f.label)}
          </button>
        `).join('')}
      </div>

      ${items.length ? `
        <div class="space-y-3">
          ${items.map(lap => {
            const st = STATUS_LAPORAN_META[lap.status_laporan] || STATUS_LAPORAN_META.BARU;
            return `
              <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 truncate">
                    ${esc(lap.kategori_bsan)}
                  </span>
                  <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.cls}">${esc(st.label)}</span>
                </div>

                <div>
                  <h3 class="text-base font-extrabold text-slate-900">${esc(lap.judul)}</h3>
                  <p class="text-xs sm:text-sm text-slate-700 mt-1 whitespace-pre-line">${esc(lap.uraian)}</p>
                  <div class="text-[11px] text-slate-400 mt-2">
                    ${esc(formatWaktuId(lap.waktu_kirim))} • ${esc(lap.nama_pelapor)}${lap.lokasi_kejadian ? ` • Lokasi: ${esc(lap.lokasi_kejadian)}` : ''}${lap.nama_siswa_terkait ? ` • Siswa: ${esc(lap.nama_siswa_terkait)}` : ''}
                  </div>
                </div>

                ${lap.tanggapan_sekolah ? `
                  <div class="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                    <div class="text-xs font-bold text-emerald-900">Tindak Lanjut Sekolah (${esc(lap.ditangani_oleh || 'Tim Sekolah')}):</div>
                    <p class="text-xs text-emerald-950 mt-1">${esc(lap.tanggapan_sekolah)}</p>
                  </div>
                ` : ''}

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <div class="flex gap-3">
                    ${safeHref(lap.bukti_url) ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(lap.bukti_url))}, 'Bukti Laporan BSAN', ${ja(lap.judul)})"
                        class="text-xs font-semibold text-brand-700 hover:underline flex items-center gap-1">
                        <i class="ph ph-image"></i><span>Bukti Pelapor</span>
                      </button>
                    ` : ''}
                    ${safeHref(lap.bukti_tindak_lanjut) ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(lap.bukti_tindak_lanjut))}, 'Bukti Tindak Lanjut', ${ja(lap.judul)})"
                        class="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1">
                        <i class="ph ph-check-circle"></i><span>Bukti Penanganan</span>
                      </button>
                    ` : ''}
                  </div>

                  <div class="flex gap-2">
                    ${lap.milik_saya && lap.status_laporan === 'BARU' ? `
                      <button type="button" onclick="openFormLaporanModal(${ja(lap.id_laporan)})"
                        class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">
                        Ubah
                      </button>
                      <button type="button" onclick="confirmBatalLaporan(${ja(lap.id_laporan)})"
                        class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold">
                        Batalkan
                      </button>
                    ` : ''}
                    ${lap.bisa_tindak_lanjut ? `
                      <button type="button" onclick="openTindakLanjutModal(${ja(lap.id_laporan)})"
                        class="px-3.5 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">
                        Tindak Lanjuti
                      </button>
                    ` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-shield-check text-4xl text-emerald-400"></i>
          <p class="text-xs font-medium text-slate-500 mt-2">Tidak ada laporan BSAN pada status ini.</p>
        </div>
      `}
    </div>
  `;
}

function openFormLaporanModal(editId = '') {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  const ex = editId ? ((AppState.laporanData && AppState.laporanData.items) || []).find(x => x.id_laporan === editId) : null;
  if (editId && !ex) { showToast('Laporan tidak ditemukan. Segarkan halaman.', 'error'); return; }
  const sel = (a, b2) => (a === b2 ? 'selected' : '');
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${ex ? 'Ubah Laporan / Saran BSAN' : 'Kirim Laporan / Saran BSAN'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-laporan" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori_bsan" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_BSAN_LIST.map(k => `<option value="${esc(k)}" ${ex ? sel(ex.kategori_bsan, k) : ''}>${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tujuan Penerima</label>
            <select name="tujuan_penerima" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="SEMUA" ${ex ? sel(ex.tujuan_penerima, 'SEMUA') : ''}>Wali Kelas & Kepala Sekolah</option>
              <option value="GURU" ${ex ? sel(ex.tujuan_penerima, 'GURU') : ''}>Wali Kelas</option>
              <option value="ADMIN" ${ex ? sel(ex.tujuan_penerima, 'ADMIN') : ''}>Kepala Sekolah / Admin</option>
            </select>
          </div>
        </div>

        ${anakList.length ? `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Siswa Terkait (Opsional)</label>
            <select name="id_siswa_terkait" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${anakList.map(a => `<option value="${esc(a.id_siswa)}" ${ex ? sel(ex.id_siswa_terkait, a.id_siswa) : ''}>${esc(a.nama_siswa)} (Kelas ${esc(a.kelas)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Laporan</label>
          <input type="text" name="judul" required minlength="4" maxlength="160" placeholder="Ringkasan topik laporan..." value="${esc(ex ? ex.judul : '')}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lokasi Kejadian (Opsional)</label>
          <input type="text" name="lokasi_kejadian" maxlength="120" placeholder="Contoh: Halaman sekolah / Ruang kelas" value="${esc(ex ? ex.lokasi_kejadian : '')}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Uraian Kronologi / Saran</label>
          <textarea name="uraian" rows="4" required minlength="10" maxlength="2000"
            placeholder="Jelaskan kejadian atau masukan secara rinci..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(ex ? ex.uraian : '')}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto Pendukung (Opsional)</label>
          <input type="file" id="lap-file-input" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="bukti_url" id="lap-bukti-url" value="${esc(ex ? ex.bukti_url : '')}" />
          <div id="lap-upload-st" class="text-[11px] text-slate-500 mt-1">${ex && ex.bukti_url ? 'Foto pendukung sebelumnya dipertahankan (pilih foto baru untuk mengganti).' : ''}</div>
        </div>

        <label class="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
          <input type="checkbox" name="anonim" ${ex && ex.anonim ? 'checked' : ''} class="mt-0.5 rounded text-brand-700" />
          <div class="text-xs">
            <span class="font-bold text-slate-800">Kirim sebagai Pelapor Anonim</span>
            <p class="text-[11px] text-slate-500">Identitas nama Anda akan disembunyikan dari penerima laporan.</p>
          </div>
        </label>

        <div class="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-3 pb-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-lap" class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${ex ? 'Simpan Perubahan' : 'Kirim Laporan'}</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('lap-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('lap-upload-st');
    st.textContent = 'Mengunggah foto bukti...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'bsan' });
      if (up && up.ok) {
        document.getElementById('lap-bukti-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Foto bukti terunggah.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-laporan').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-lap');
    btn.disabled = true;
    btn.textContent = ex ? 'Menyimpan...' : 'Mengirim...';
    const fd = new FormData(e.target);
    const payload = {
      kategori_bsan: fd.get('kategori_bsan'),
      tujuan_penerima: fd.get('tujuan_penerima'),
      id_siswa_terkait: fd.get('id_siswa_terkait') || '',
      judul: fd.get('judul'),
      lokasi_kejadian: fd.get('lokasi_kejadian'),
      uraian: fd.get('uraian'),
      bukti_url: fd.get('bukti_url'),
      anonim: Boolean(fd.get('anonim'))
    };
    if (ex) { payload.id_laporan = ex.id_laporan; payload.kelas = ex.kelas; }
    const res = await ApiClient.post(ex ? 'edit_laporan' : 'kirim_laporan', payload);
    if (res && res.ok) {
      closeModal();
      showToast(ex ? 'Laporan BSAN diperbarui.' : 'Laporan BSAN berhasil dikirim.', 'success');
      await loadLaporan(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim laporan.', 'error');
      btn.disabled = false;
      btn.textContent = ex ? 'Simpan Perubahan' : 'Kirim Laporan';
    }
  };
}

function confirmBatalLaporan(idLap) {
  openConfirmModal({
    title: 'Batalkan Laporan?',
    message: 'Laporan yang dibatalkan tidak akan diproses lebih lanjut.',
    confirmLabel: 'Batalkan',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('batal_laporan', { id_laporan: idLap });
      if (res && res.ok) {
        showToast('Laporan dibatalkan.', 'success');
        await loadLaporan(false);
      } else {
        showToast((res && res.message) || 'Gagal membatalkan laporan.', 'error');
      }
    }
  });
}

function openTindakLanjutModal(idLap) {
  const lap = (AppState.laporanData && AppState.laporanData.items || []).find(x => x.id_laporan === idLap);
  if (!lap) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Tindak Lanjut Laporan BSAN</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="font-bold text-slate-900">${esc(lap.judul)}</div>
        <p class="text-slate-600 mt-1">${esc(lap.uraian)}</p>
      </div>
      <form id="form-tl-bsan" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Status Penanganan</label>
          <select name="status_laporan" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="DIPROSES" ${lap.status_laporan === 'DIPROSES' ? 'selected' : ''}>Sedang Diproses</option>
            <option value="SELESAI" ${lap.status_laporan === 'SELESAI' ? 'selected' : ''}>Selesai Ditangani</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggapan / Hasil Penanganan Sekolah</label>
          <textarea name="tanggapan_sekolah" rows="4" required minlength="5" maxlength="2000"
            placeholder="Tuliskan langkah penyelesaian atau tanggapan resmi sekolah..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(lap.tanggapan_sekolah || '')}</textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-tl" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Tanggapan</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-tl-bsan').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-tl');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('tindak_lanjut_laporan', {
      id_laporan: idLap,
      status_laporan: fd.get('status_laporan'),
      tanggapan_sekolah: fd.get('tanggapan_sekolah')
    });
    if (res && res.ok) {
      closeModal();
      showToast('Tindak lanjut laporan disimpan.', 'success');
      await loadLaporan(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan tindak lanjut.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Tanggapan';
    }
  };
}

/* ==========================================================================
 *  17. HALAMAN SURVEI KEPUASAN MASYARAKAT (ISI SURVEI DARI SHEET + HASIL IKM)
 *  Pertanyaan, skala, unsur & mutu sepenuhnya dikirim backend dari tab SKM_* di Google Sheet.
 * ======================================================================== */
const PERAN_LABEL = { ortu: 'Orang Tua / Wali', guru: 'Guru', siswa: 'Siswa', admin: 'Kepala Sekolah / Admin' };

function mutuCls(m) {
  const c = String(m || '').trim().charAt(0).toUpperCase();
  if (c === 'A') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (c === 'B') return 'bg-sky-100 text-sky-800 border-sky-200';
  if (c === 'C') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (c === 'D') return 'bg-rose-100 text-rose-800 border-rose-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function renderSkmView() {
  const form = AppState.skmForm;
  const canSeeHasil = isStaff();
  const bolehIsi = Boolean(form && form.boleh_mengisi);
  const tampilHasil = canSeeHasil && (!bolehIsi || AppState.skmSubTab === 'hasil');

  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('skm')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Survei Kepuasan Masyarakat (SKM)</h2>
            <p class="text-xs text-slate-500">Evaluasi mutu layanan SD Negeri 1 Godegan${form && form.label ? ' — ' + esc(form.label) : ''}.</p>
          </div>
        </div>
        ${canSeeHasil && bolehIsi ? `
          <div class="bg-white p-1 rounded-xl border border-slate-200 flex gap-1">
            <button type="button" onclick="AppState.skmSubTab='isi'; renderApp()"
              class="px-3 py-1.5 rounded-lg text-xs font-bold ${AppState.skmSubTab !== 'hasil' ? 'bg-brand-700 text-white' : 'text-slate-600'}">Isi Survei</button>
            <button type="button" onclick="AppState.skmSubTab='hasil'; loadSkmHasil(false); renderApp()"
              class="px-3 py-1.5 rounded-lg text-xs font-bold ${AppState.skmSubTab === 'hasil' ? 'bg-brand-700 text-white' : 'text-slate-600'}">Hasil & IKM</button>
          </div>
        ` : ''}
      </div>
      ${tampilHasil ? renderSkmHasilPanel() : renderSkmFormPanel(form)}
    </div>
  `;
}

function skmBox(icon, color, title, text) {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
      <div class="w-14 h-14 rounded-2xl ${color} flex items-center justify-center mx-auto mb-3"><i class="ph-fill ${icon} text-3xl"></i></div>
      <h3 class="text-base font-extrabold text-slate-900">${esc(title)}</h3>
      <p class="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">${esc(text)}</p>
    </div>`;
}

function renderSkmFormPanel(form) {
  if (!form) return Skel.page(3, 'Memuat survei');
  if (!form.boleh_mengisi) return skmBox('ph-info', 'bg-slate-100 text-slate-500', 'Survei tidak ditujukan untuk akun ini', 'Survei kepuasan diisi oleh orang tua/wali dan guru.');
  if (!form.buka) return skmBox('ph-lock-simple', 'bg-slate-100 text-slate-500', 'Survei sedang ditutup', 'Survei akan dibuka kembali pada periode berikutnya.');
  if (form.sudah_mengisi) return skmBox('ph-check-circle', 'bg-emerald-100 text-emerald-600', 'Terima kasih, survei sudah terisi', `Jawaban Anda untuk ${form.label || 'periode ini'} telah kami terima dan tersimpan secara anonim.`);
  if (!(form.bagian || []).length) return skmBox('ph-clipboard-text', 'bg-amber-50 text-amber-600', 'Belum ada pertanyaan', 'Pertanyaan survei untuk peran Anda belum diisi oleh sekolah.');

  const A = AppState.skmAnswers;
  const skala = form.skala || [];
  const renderSoal = (q, no) => {
    const val = A[q.id] == null ? '' : String(A[q.id]);
    let input = '';
    if (q.tipe === 'SKALA') {
      input = `<div class="${skala.length <= 5 ? 'grid' : 'flex flex-wrap'} gap-2 mt-2.5" ${skala.length <= 5 ? `style="grid-template-columns:repeat(${skala.length},minmax(0,1fr))"` : ''}>${skala.map(k => `
        <label class="${skala.length <= 5 ? '' : 'flex-1 min-w-[4.6rem]'} cursor-pointer">
          <input type="radio" class="peer sr-only" name="j:${esc(q.id)}" value="${esc(k.nilai)}" ${val === String(k.nilai) ? 'checked' : ''} />
          <div class="h-full flex flex-col justify-center text-center px-1 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 transition">
            <div class="text-sm font-extrabold">${esc(k.nilai)}</div>
            <div class="text-[10px] font-semibold leading-tight mt-0.5">${esc(k.label)}</div>
          </div>
        </label>`).join('')}</div>`;
    } else if (q.tipe === 'PILIHAN') {
      input = `<div class="flex flex-wrap gap-2 mt-2.5">${(q.pilihan || []).map(o => `
        <label class="cursor-pointer">
          <input type="radio" class="peer sr-only" name="j:${esc(q.id)}" value="${esc(o)}" ${val === o ? 'checked' : ''} />
          <div class="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 transition">${esc(o)}</div>
        </label>`).join('')}</div>`;
    } else {
      input = `<textarea name="j:${esc(q.id)}" rows="3" maxlength="${esc(form.teks_maks || 500)}" placeholder="Tulis jawaban Anda..."
        class="mt-2.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(val)}</textarea>`;
    }
    return `
      <div class="py-3.5 border-t border-slate-100 first:border-t-0" data-soal="${esc(q.id)}" data-wajib="${q.wajib ? '1' : '0'}">
        <div class="flex items-start gap-1.5 text-sm font-semibold text-slate-900"><span class="text-slate-400 shrink-0 w-4 sis-tabnum">${no}.</span><span class="min-w-0 flex-1">${esc(q.teks)}${q.wajib ? '' : ' <span class="text-[11px] font-medium text-slate-400">(opsional)</span>'}</span></div>
        ${input}
      </div>`;
  };

  const bagian = form.bagian || [];
  const nStep = bagian.length + 1;                       // + langkah terakhir (Saran & Masukan)
  const step = Math.min(Math.max(AppState.skmStep || 0, 0), nStep - 1);
  const last = step === nStep - 1;
  const wajibIds = bagian.flatMap(b => b.soal.filter(q => q.wajib).map(q => q.id));
  const terjawab = wajibIds.filter(id => A[id] != null && String(A[id]).trim() !== '').length;
  const pct = wajibIds.length ? Math.round((terjawab / wajibIds.length) * 100) : 0;
  const offset = bagian.slice(0, Math.min(step, bagian.length)).reduce((a, b) => a + b.soal.length, 0);
  const judulLangkah = last ? 'Saran & Masukan' : bagian[step].nama;

  const isiLangkah = last ? `
      <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <label class="block text-sm font-extrabold text-slate-900" for="skm-saran">Saran & Masukan (opsional)</label>
        <p class="text-xs text-slate-500 mt-0.5">Bagian terakhir. Tuliskan bila ada hal yang ingin kami perbaiki.</p>
        <textarea id="skm-saran" name="saran" rows="4" maxlength="${esc(form.saran_maks || 500)}" placeholder="Tuliskan saran agar layanan sekolah semakin baik..."
          class="mt-3 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(AppState.skmSaran)}</textarea>
        <div class="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <span class="font-bold text-slate-800">${terjawab} dari ${wajibIds.length}</span> pertanyaan wajib sudah terjawab.
        </div>
      </section>` : `
      <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h3 class="text-base font-extrabold text-slate-900">${esc(bagian[step].nama)}</h3>
        ${bagian[step].keterangan ? `<p class="text-xs text-slate-500 mt-0.5">${esc(bagian[step].keterangan)}</p>` : ''}
        <div class="mt-2">${bagian[step].soal.map((q, k) => renderSoal(q, offset + k + 1)).join('')}</div>
      </section>`;

  return `
    <form id="form-skm" class="space-y-3.5 sis-safe-pb" novalidate>
      ${step === 0 ? `
      <div class="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-sky-900 flex items-center gap-2">
        <i class="ph-fill ph-shield-check text-base shrink-0"></i>
        <span>Anonim • Terintegrasi survei SKM website sekolah.</span>
      </div>
      ${form.sumber === 'web' ? `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="skm-peran-sel">Peran Anda</label>
          <select id="skm-peran-sel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            ${(form.peran_opsi || []).map(p => `<option value="${esc(p)}" ${p === AppState.skmPeran ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="skm-layanan-sel">Layanan yang Dinilai</label>
          <select id="skm-layanan-sel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            ${(form.layanan_opsi || []).map(l => `<option value="${esc(l)}" ${l === AppState.skmLayanan ? 'selected' : ''}>${esc(l)}</option>`).join('')}
          </select>
        </div>
      </div>` : ''}` : ''}
      <div class="bg-white rounded-2xl border border-slate-200 px-4 py-3" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Kemajuan pengisian survei">
        <div class="flex items-center justify-between gap-3 text-xs">
          <span class="font-bold text-slate-800">Bagian ${step + 1} dari ${nStep} <span class="font-semibold text-slate-500">• ${esc(judulLangkah)}</span></span>
          <span class="font-extrabold text-brand-700 shrink-0">${pct}%</span>
        </div>
        <div class="h-2 rounded-full bg-slate-200 mt-2 overflow-hidden"><div class="h-full bg-brand-700 rounded-full transition-all" style="width:${pct}%"></div></div>
      </div>
      ${isiLangkah}
      <div class="sticky bottom-[4.75rem] sm:bottom-4 z-10 bg-white/95 backdrop-blur rounded-2xl border border-slate-200 shadow-lg p-2.5 flex items-center gap-2.5">
        <button type="button" id="btn-skm-prev" data-nobusy class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold ${step === 0 ? 'invisible' : ''}">Kembali</button>
        <div class="flex-1 text-center text-xs text-slate-500 whitespace-nowrap"><span id="skm-progress" class="font-extrabold text-slate-900">${terjawab}</span> / ${wajibIds.length} terjawab</div>
        ${last
          ? `<button type="submit" id="btn-skm-submit" class="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-50 whitespace-nowrap">Kirim</button>`
          : `<button type="button" id="btn-skm-next" data-nobusy class="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold whitespace-nowrap">Lanjut</button>`}
      </div>
    </form>`;
}

function bindSkmFormEvents() {
  const formEl = document.getElementById('form-skm');
  const form = AppState.skmForm;
  if (!formEl || !form) return;
  const bagian = form.bagian || [];
  const kosong = (id) => { const v = AppState.skmAnswers[id]; return v === undefined || v === null || String(v).trim() === ''; };
  const wajibKosong = (b) => b.soal.filter(q => q.wajib && kosong(q.id));
  const goto = (n) => { AppState.skmStep = n; renderApp(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const updateProgress = () => {
    const ids = bagian.flatMap(b => b.soal.filter(q => q.wajib).map(q => q.id));
    const done = ids.filter(id => !kosong(id)).length;
    const el = document.getElementById('skm-progress');
    if (el) el.textContent = done;
    return { done, total: ids.length };
  };
  const tandaiKosong = (qs) => {
    formEl.querySelectorAll('[data-soal]').forEach(d => d.classList.remove('ring-2', 'ring-rose-400', 'rounded-2xl'));
    let first = null;
    qs.forEach(q => { const d = formEl.querySelector(`[data-soal="${CSS.escape(q.id)}"]`); if (d) { d.classList.add('ring-2', 'ring-rose-400', 'rounded-2xl'); first = first || d; } });
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const sync = (e) => {
    const t = e.target;
    if (!t.name) return;
    if (t.name === 'saran') { AppState.skmSaran = t.value; return; }
    if (t.name.startsWith('j:')) {
      AppState.skmAnswers[t.name.slice(2)] = t.value;
      const d = t.closest('[data-soal]'); if (d) d.classList.remove('ring-2', 'ring-rose-400', 'rounded-2xl');
    }
    updateProgress();
  };
  formEl.addEventListener('change', sync);
  formEl.addEventListener('input', sync);

  const peranSel = document.getElementById('skm-peran-sel');
  if (peranSel) peranSel.onchange = () => {
    AppState.skmPeran = peranSel.value;
    if (AppState.skmForm && AppState.skmForm.raw_cfg) {
      AppState.skmForm = _buildSkmFormFromWeb(AppState.skmForm.raw_cfg);
      AppState.skmAnswers = {};
      renderApp();
    }
  };
  const laySel = document.getElementById('skm-layanan-sel');
  if (laySel) laySel.onchange = () => {
    AppState.skmLayanan = laySel.value;
    if (AppState.skmForm && AppState.skmForm.raw_cfg) {
      AppState.skmForm = _buildSkmFormFromWeb(AppState.skmForm.raw_cfg);
      AppState.skmAnswers = {};
      renderApp();
    }
  };
  const prev = document.getElementById('btn-skm-prev');
  if (prev) prev.onclick = () => goto(Math.max(0, (AppState.skmStep || 0) - 1));
  const next = document.getElementById('btn-skm-next');
  if (next) next.onclick = () => {
    const b = bagian[AppState.skmStep || 0];
    const sisa = b ? wajibKosong(b) : [];
    if (sisa.length) {
      showToast(`Masih ada ${sisa.length} pertanyaan wajib di bagian ini.`, 'warning');
      tandaiKosong(sisa);
      return;
    }
    goto((AppState.skmStep || 0) + 1);
  };

  formEl.onsubmit = async (e) => {
    e.preventDefault();
    const idx = bagian.findIndex(b => wajibKosong(b).length);
    if (idx >= 0) {
      showToast(`Bagian ${idx + 1} masih memiliki pertanyaan wajib yang belum dijawab.`, 'warning');
      goto(idx);
      setTimeout(() => tandaiKosong(wajibKosong(bagian[idx])), 350);
      return;
    }
    const btn = document.getElementById('btn-skm-submit');
    btn.disabled = true; btn.textContent = 'Mengirim...';
    let res = null;
    try {
      const resp = await fetch(WEB_SKM_API, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'public_skm_submit',
          sumber: 'SIS',
          nama: 'Anonim',
          unsur_hubungan: AppState.skmPeran || 'Orang Tua / Wali Murid',
          jenis_layanan: AppState.skmLayanan || 'Informasi Umum & Kegiatan',
          saran: AppState.skmSaran || '',
          detail_jawaban: AppState.skmAnswers
        })
      });
      res = await resp.json();
    } catch (err) {
      res = { ok: false, message: 'Koneksi terputus saat mengirim survei.' };
    }
    if (res && res.ok) {
      showToast('Terima kasih! Survei tersimpan dan tergabung dengan rekap Website.', 'success');
      const per = (AppState.skmForm && AppState.skmForm.periode) || _skmPeriodeNow();
      try { localStorage.setItem('sis_skm_web_done_' + per, '1'); } catch (_) {}
      AppState.skmAnswers = {}; AppState.skmSaran = ''; AppState.skmStep = 0;
      if (AppState.skmForm) AppState.skmForm.sudah_mengisi = true;
      if (AppState.beranda && AppState.beranda.skm) AppState.beranda.skm.perlu_diisi = false;
      CacheStore.set('skm_form', AppState.skmForm);
      if (AppState.beranda) CacheStore.set('beranda', AppState.beranda);
      renderApp();
      if (isStaff()) loadSkmHasil(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim survei.', 'error');
      btn.disabled = false; btn.textContent = 'Kirim';
    }
  };
}

function skmIkmCard(ag, label, extra) {
  if (!ag) return '';
  if (ag.disamarkan || ag.ikm == null) {
    return `<div class="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
      <strong class="text-slate-700">${esc(label)}</strong> — ${esc(ag.n)} responden. Nilai ditampilkan setelah minimal ${esc((AppState.skmHasil || {}).min_responden || 5)} responden (menjaga anonimitas).</div>`;
  }
  return `<div class="p-4 rounded-2xl border border-slate-200 bg-white">
    <div class="flex items-center justify-between gap-2">
      <div class="text-xs font-bold text-slate-700">${esc(label)}</div>
      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${mutuCls(ag.mutu)}">${esc(ag.mutu)} • ${esc(ag.kategori || '')}</span>
    </div>
    <div class="text-2xl font-extrabold text-slate-900 mt-1">${esc(ag.ikm)}<span class="text-xs font-semibold text-slate-400"> / 100</span></div>
    <div class="text-[11px] text-slate-500">${esc(ag.n)} responden${extra ? ' • ' + esc(extra) : ''}</div>
  </div>`;
}

function renderSkmHasilPanel() {
  const h = AppState.skmHasil;
  if (!h) return Skel.page(3, 'Memuat hasil survei');
  const periodeSel = `
    <select onchange="AppState.skmSelectedPeriode=this.value; loadSkmHasil(false)" aria-label="Pilih periode"
      class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
      ${(h.periode_tersedia || []).map(p => `<option value="${esc(p.periode)}" ${p.periode === h.periode ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
    </select>`;

  // Tampilan guru: hanya per kelas
  if (!h.sekolah) {
    const kel = h.per_kelas || [];
    return `
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2"><h3 class="text-sm font-extrabold text-slate-900">Hasil Survei Kelas Anda</h3>${periodeSel}</div>
        ${kel.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${kel.map(k => skmIkmCard(k, 'Kelas ' + k.kelas)).join('')}</div>`
          : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Belum ada responden dari kelas Anda pada periode ini.</div>`}
        <p class="text-[11px] text-slate-400">Dihitung dari responden ${esc(h.per_kelas_dari || 'selain guru')}.</p>
      </div>`;
  }

  const sk = h.sekolah, pt = h.partisipasi || {};
  const unsurAda = (sk.unsur || []).filter(u => u.indeks != null);
  const terendah = unsurAda.length ? unsurAda.reduce((a, b) => (b.indeks < a.indeks ? b : a)) : null;

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-extrabold text-slate-900">Hasil Survei — ${esc(h.label)}</h3>${periodeSel}
      </div>

      ${(h.peringatan || []).length ? `
        <details class="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900">
          <summary class="cursor-pointer font-bold">⚠ ${h.peringatan.length} catatan pada konfigurasi survei (di Google Sheet)</summary>
          <ul class="mt-2 list-disc pl-5 space-y-1">${h.peringatan.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
          <p class="mt-2 text-[11px]">Perbaiki di tab <strong>SKM_Unsur</strong>, <strong>SKM_Soal</strong>, <strong>SKM_Skala</strong>, atau <strong>SKM_Mutu</strong>.</p>
        </details>` : ''}

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${skmIkmCard(sk, 'IKM Sekolah', `partisipasi ${pt.persen || 0}% (${pt.responden || 0}/${pt.sasaran || 0})`)}
        ${(h.per_peran || []).map(p => skmIkmCard(p, PERAN_LABEL[p.peran] || p.peran, `terisi ${p.persen}% (${p.n}/${p.sasaran})`)).join('')}
      </div>

      ${sk.disamarkan ? '' : `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Nilai per Unsur Pelayanan</h4>
        <p class="text-[11px] text-slate-500">Indeks 0–100 (skala jawaban dinormalisasi). Semakin tinggi semakin baik.${terendah ? ` Perlu perhatian: <strong>${esc(terendah.nama)}</strong>.` : ''}</p>
        <div class="mt-3 space-y-2.5">
          ${(sk.unsur || []).map(u => `
            <div>
              <div class="flex items-center justify-between text-xs gap-2">
                <span class="font-semibold text-slate-800">${esc(u.kode)} • ${esc(u.nama)}</span>
                <span class="font-extrabold text-slate-900 shrink-0">${u.indeks == null ? '—' : esc(u.indeks)} ${u.mutu ? `<span class="ml-1 px-1.5 py-0.5 rounded border text-[11px] ${mutuCls(u.mutu)}">${esc(u.mutu)}</span>` : ''}</span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-100 mt-1 overflow-hidden">
                <div class="h-full rounded-full ${terendah && u.kode === terendah.kode ? 'bg-amber-500' : 'bg-brand-600'}" style="width:${Math.max(0, Math.min(100, Number(u.indeks) || 0))}%"></div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Rincian per Pertanyaan</h4>
        <div class="mt-2 divide-y divide-slate-100">
          ${(sk.butir || []).map(b => `
            <details class="py-2.5">
              <summary class="cursor-pointer text-xs font-semibold text-slate-800 flex items-center justify-between gap-2">
                <span>${esc(b.id)} • ${esc(b.teks)}</span>
                <span class="shrink-0 text-slate-500">${b.rata != null ? 'rata-rata ' + esc(b.rata) : esc(b.n) + ' jawaban'}</span>
              </summary>
              <div class="mt-2 space-y-1.5">
                ${(b.distribusi || []).map(d => `
                  <div class="flex items-center gap-2 text-[11px]">
                    <span class="w-28 shrink-0 text-slate-600 truncate">${esc(d.label != null ? d.nilai + ' • ' + d.label : d.pilihan)}</span>
                    <div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${Math.min(100, Number(d.persen) || 0)}%"></div></div>
                    <span class="w-14 text-right text-slate-500">${esc(d.n)} (${esc(d.persen)}%)</span>
                  </div>`).join('')}
              </div>
            </details>`).join('')}
        </div>
      </div>`}

      ${(h.per_kelas || []).length ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Per Kelas <span class="text-[11px] font-medium text-slate-400">(responden selain guru)</span></h4>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">${h.per_kelas.map(k => skmIkmCard(k, 'Kelas ' + k.kelas)).join('')}</div>
      </div>` : ''}

      ${(h.tren || []).length > 1 ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Tren IKM</h4>
        <div class="mt-3 flex items-end gap-3 h-28">
          ${h.tren.map(t => `
            <div class="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span class="text-[11px] font-bold text-slate-700">${t.ikm == null ? '—' : esc(t.ikm)}</span>
              <div class="w-full rounded-t-lg ${t.ikm == null ? 'bg-slate-200' : 'bg-brand-600'}" style="height:${t.ikm == null ? 6 : Math.max(6, Math.min(100, t.ikm))}%"></div>
              <span class="text-[11px] text-slate-500 text-center leading-tight">${esc(t.periode)}</span>
            </div>`).join('')}
        </div>
      </div>` : ''}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Saran & Masukan</h4>
        ${h.saran_disamarkan ? `<p class="text-xs text-slate-500 mt-2">Ditampilkan setelah minimal ${esc(h.min_responden)} responden agar identitas tetap terjaga.</p>`
          : (h.saran || []).length ? `<div class="mt-2 space-y-2">${h.saran.map(s => `
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div class="text-[11px] font-bold text-slate-400 uppercase">${esc(PERAN_LABEL[s.peran] || s.peran)} • ${esc(s.soal)}</div>
              <p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(s.teks)}</p>
            </div>`).join('')}</div>`
          : `<p class="text-xs text-slate-500 mt-2">Belum ada saran tertulis.</p>`}
      </div>

      <details class="text-[11px] text-slate-500">
        <summary class="cursor-pointer font-semibold">Cara membaca nilai IKM</summary>
        <p class="mt-1.5">IKM = rata-rata nilai unsur (dinormalisasi ke 0–100). Kategori mutu: ${(h.mutu_tabel || []).map(m => `${esc(m.mutu)} ≥ ${esc(m.min)} (${esc(m.kategori)})`).join(', ')}. Tabel ini dapat diubah sekolah di sheet SKM_Mutu.</p>
      </details>
    </div>`;
}

'use strict';

/* ==========================================================================
 *  18. HALAMAN OPERASIONAL GURU & ADMIN (PRESENSI, REKAP, IZIN, BIODATA, AKUN)
 * ======================================================================== */
function renderOperasionalView() {
  const classes = getAvailableClasses();
  const selKelas = kelasTerpilih(AppState.selectedKelasOps, classes) || '1';
  const isAdm = AppState.user && AppState.user.peran === 'admin';
  const b = AppState.beranda || {};
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const koreksiN = AppState.koreksiMenunggu || 0;
  let sub = AppState.guruSubTab || 'menu';
  if (!isAdm && sub === 'akun') sub = 'menu';

  const cards = [
    { id: 'presensi', label: 'Presensi Harian', sub: 'Presensi per tanggal', icon: 'i-check', tone: 'sis-tone-t1', badge: 0 },
    { id: 'rekap',    label: 'Rekap Presensi',  sub: 'Kehadiran bulanan', icon: 'i-chart', tone: 'sis-tone-t2', badge: 0 },
    { id: 'izin',     label: 'Izin Siswa',      sub: pendingIzin ? `${pendingIzin} pengajuan menunggu verifikasi` : 'Verifikasi surat izin wali murid', icon: 'i-send', tone: 'sis-tone-t3', badge: pendingIzin },
    { id: 'biodata',  label: 'Buku Saku Siswa', sub: 'Biodata & kontak ortu', icon: 'i-user', tone: 'sis-tone-t4', badge: 0 },
    { id: 'koreksi',  label: 'Koreksi Data',    sub: koreksiN ? `${koreksiN} usulan koreksi menunggu` : 'Tinjau permintaan perbaikan biodata', icon: 'i-edit', tone: 'sis-tone-t6', badge: koreksiN },
    { id: 'pulang',   label: 'Kabar Pulang',    sub: 'Notifikasi pulang & jemput', icon: 'i-bell', tone: 'sis-tone-t3', badge: 0 },
    ...(isAdm ? [{ id: 'akun', label: 'Akun Pengguna', sub: 'Akun guru, ortu & murid', icon: 'i-shield', tone: 'sis-tone-t5', badge: 0 }] : [])
  ];
  const kelasSelect = classes.length ? `
    <div class="flex items-center shrink-0">
      <select data-tone="emerald" onchange="changeKelasOperasional(this.value)" aria-label="Pilih Kelas Operasional"
        class="px-3.5 h-11 rounded-2xl border border-emerald-200 text-xs font-bold bg-emerald-50 text-emerald-900">
        ${classes.map(k => `<option value="${esc(k)}" ${k === selKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
      </select>
    </div>` : '';

  if (sub === 'menu') {
    const lib = presensiLiburInfo(b.hari_ini);
    const grpHarian = cards.filter(c => ['presensi', 'rekap', 'izin', 'pulang'].includes(c.id));
    const grpData = cards.filter(c => ['biodata', 'koreksi', 'akun'].includes(c.id));
    const renderGrp = (title, items) => items.length ? `
      <div>
        <div class="sis-sec-lbl">${esc(title)}</div>
        <div class="sis-list-card">
          ${items.map(c => `
            <button type="button" onclick="switchTab('operasional', { guruSubTab: '${c.id}' })" class="sis-list-row">
              <span class="w-10 h-10 rounded-xl ${c.tone} flex items-center justify-center shrink-0">${sisIcon(c.icon, 20)}</span>
              <span class="flex-1 min-w-0">
                <span class="block text-sm font-bold text-slate-900 truncate">${esc(c.label)}</span>
                <span class="block text-xs text-slate-500 truncate">${esc(c.sub)}</span>
              </span>
              ${c.badge > 0 ? `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">${c.badge > 99 ? '99+' : c.badge}</span>` : ''}
              <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
            </button>
          `).join('')}
        </div>
      </div>` : '';
    return `
      <div class="max-w-3xl mx-auto space-y-4 view-enter">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Kelas & Kesiswaan</h2>
            <p class="text-xs text-slate-500">Kelola data dan presensi Kelas ${esc(selKelas)}.</p>
          </div>
          ${kelasSelect}
        </div>
        ${lib.isLibur ? `
          <div class="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 flex items-center gap-2 text-xs text-brand-900">
            <i class="ph-fill ph-calendar-blank text-brand-700 text-base shrink-0"></i>
            <span class="font-bold truncate">${esc(lib.nama || `Libur (${namaHariIni(b.hari_ini)})`)}</span>
          </div>` : ''}
        <div class="space-y-4">
          ${renderGrp('Kehadiran & Harian', grpHarian)}
          ${renderGrp('Data & Akun', grpData)}
        </div>
      </div>`;
  }

  const activeMeta = cards.find(c => c.id === sub) || cards[0];
  return `
    <div class="space-y-4 view-enter">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" onclick="switchTab('operasional', { guruSubTab: 'menu' })" aria-label="Kembali ke Kelas" class="sis-back-btn shrink-0">
            ${sisIcon('i-back', 20)}
          </button>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 truncate">${esc(activeMeta.label)}</h2>
            <p class="text-xs text-slate-500 truncate">${sub === 'akun' ? 'Semua Akun Sekolah' : (['presensi', 'rekap', 'izin', 'biodata', 'pulang'].includes(sub) ? esc(activeMeta.sub) : 'Kelas ' + esc(selKelas))}</p>
          </div>
        </div>
        ${['presensi', 'rekap', 'izin', 'biodata', 'pulang'].includes(sub) ? kelasSelect : (sub === 'akun' && isAdm ? `<button type="button" onclick="openFormUserModal()" class="px-3.5 h-10 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1">+ Akun</button>` : '')}
      </div>

      ${sub === 'presensi' ? renderPresensiPanel() : ''}
      ${sub === 'rekap'    ? renderRekapPresensiPanel() : ''}
      ${sub === 'izin'     ? renderVerifikasiIzinPanel() : ''}
      ${sub === 'biodata'  ? renderBiodataSiswaPanel() : ''}
      ${sub === 'koreksi'  ? renderKoreksiPanel() : ''}
      ${sub === 'pulang'   ? renderKabarPulangPanel() : ''}
      ${sub === 'akun'     ? renderManajemenAkunPanel() : ''}
    </div>
  `;
}

function changeKelasOperasional(k) {
  AppState.selectedKelasOps = k;
  if (AppState.siswaData && String(AppState.siswaData.kelas || '') !== String(k)) {
    AppState.siswaData = null;
  }
  renderApp();
  if (AppState.guruSubTab === 'presensi') loadPresensi(false);
  else if (AppState.guruSubTab === 'rekap') loadRekapPresensi(false);
  else if (AppState.guruSubTab === 'biodata') loadDaftarSiswa(false, k);
  else if (AppState.guruSubTab === 'pulang') { _kpState.selectedIds.clear(); _kpEnsureSiswa(k); }
}

function presensiLiburInfo(tglOpt) {
  const tgl = String(tglOpt || AppState.presensiTanggal || '');
  const b = AppState.beranda || {};
  const h = namaHariIni(tgl);
  const isWeekend = h === 'Sabtu' || h === 'Minggu';
  let nama = '';
  if (tgl && b.hari_ini && tgl === b.hari_ini && String(b.libur_hari_ini || '').trim()) {
    nama = String(b.libur_hari_ini).trim();
  } else if (tgl) {
    const pools = [(AppState.agendaData && AppState.agendaData.items) || [], b.agenda_terdekat || []];
    for (const list of pools) {
      const hit = list.find(a => a && a.kategori === 'Libur' && a.tanggal_mulai && a.tanggal_selesai && a.tanggal_mulai <= tgl && a.tanggal_selesai >= tgl);
      if (hit) { nama = hit.judul || 'Libur Sekolah'; break; }
    }
  }
  return { isLibur: isWeekend || !!nama, nama, isWeekend };
}
function presensiLibur() {
  return presensiLiburInfo(AppState.presensiTanggal).isLibur;
}
function renderPresensiPanel() {
  const p = AppState.presensiData;
  const siswa = (p && p.siswa) || [];
  const bolehSimpan = p ? p.boleh_simpan : true;
  const lib = presensiLiburInfo(AppState.presensiTanggal);
  const belum = presensiBelumDiisi();
  const terisi = Math.max(0, siswa.length - belum);

  if (lib.isLibur) {
    return `
      <div class="space-y-3 sis-safe-pb">
        <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-2.5">
          <input type="date" value="${esc(AppState.presensiTanggal)}"
            onchange="AppState.presensiTanggal=this.value; loadPresensi(false)"
            class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold" />
        </div>
        <div class="rounded-3xl border border-brand-200 bg-brand-50 px-5 py-8 text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white text-brand-700 border border-brand-200 mb-3">${sisIcon('i-cal', 24)}</div>
          <div class="text-base font-extrabold text-brand-900">${esc(lib.nama || 'Hari libur sekolah')}</div>
          <div class="text-xs text-brand-800 mt-1 max-w-xs mx-auto">${lib.nama ? `Sesuai agenda sekolah, tanggal ini tidak ada kegiatan belajar mengajar dan presensi tidak diisi.` : `${esc(namaHariIni(AppState.presensiTanggal))} bukan hari sekolah, presensi tidak diisi. Pilih tanggal Senin–Jumat.`}</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2.5">
          <input type="date" value="${esc(AppState.presensiTanggal)}"
            onchange="AppState.presensiTanggal=this.value; loadPresensi(false)"
            class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold min-w-0" />
          ${bolehSimpan && siswa.length ? `
            <button type="button" onclick="setSemuaHadir()"
              class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold shrink-0">
              Hadir Semua
            </button>
          ` : ''}
        </div>
        ${p && p.pencatat_terakhir ? `<div class="text-[11px] text-slate-500">Terakhir dicatat: <strong>${esc(p.pencatat_terakhir)}</strong></div>` : ''}
        ${siswa.length && bolehSimpan ? (belum ? `<div class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2"><strong>${belum} siswa belum diisi.</strong> Tekan <strong>Hadir Semua</strong> lalu ubah yang tidak hadir.</div>` : `<div class="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">Semua siswa sudah terisi. Tekan <strong>Simpan Presensi</strong> di bawah.</div>`) : ''}
      </div>

      ${siswa.length ? `
        <div class="sis-list-card">
          ${siswa.map(sw => {
            const draft = AppState.presensiDraft[sw.id_siswa] || { status: sw.status || '', keterangan: sw.keterangan || '' };
            const showNote = ['S', 'I', 'A'].includes(draft.status) || String(draft.keterangan || '').trim().length > 0;
            return `
              <div class="px-4 py-3 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-bold text-slate-900">
                      <span class="text-slate-400 font-semibold mr-1.5 sis-tabnum">${esc(sw.no_absen)}.</span>${esc(sw.nama_siswa)}
                    </div>
                    ${sw.status ? `<div class="text-[11px] text-slate-400">Tersimpan: ${esc(PRESENSI_META[sw.status]?.label || sw.status)} ${sw.waktu ? `(${esc(sw.waktu)})` : ''}</div>` : ''}
                  </div>
                  <div class="grid grid-cols-4 gap-1.5 sm:flex shrink-0">
                    ${['H', 'S', 'I', 'A'].map(kode => {
                      const meta = PRESENSI_META[kode];
                      const isSel = draft.status === kode;
                      return `
                        <button type="button" ${bolehSimpan ? '' : 'disabled'}
                          onclick="setDraftPresensi(${ja(sw.id_siswa)}, '${kode}')"
                          class="h-10 sm:h-9 sm:w-10 rounded-xl text-sm sm:text-xs font-extrabold border transition ${isSel ? meta.active : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
                          ${kode}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
                ${showNote ? `
                  <input type="text" placeholder="Catatan (${draft.status === 'S' ? 'sakit' : draft.status === 'I' ? 'izin' : 'keterangan'})..." value="${esc(draft.keterangan)}" ${bolehSimpan ? '' : 'disabled'}
                    onchange="setDraftKetPresensi(${ja(sw.id_siswa)}, this.value)"
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs" />
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          ${p ? 'Tidak ada data siswa aktif pada kelas ini.' : 'Memuat daftar siswa kelas...'}
        </div>
      `}

      ${bolehSimpan && siswa.length ? `
        <div class="sis-sticky-save">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 sis-tabnum">${terisi}/${siswa.length} terisi</div>
            <div class="text-[11px] text-slate-500 truncate">${belum ? `${belum} siswa lagi` : 'Siap disimpan'}</div>
          </div>
          <button type="button" id="btn-save-presensi" onclick="submitPresensi()" ${belum ? 'disabled' : ''}
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
            Simpan Presensi
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function presensiBelumDiisi() {
  const siswa = (AppState.presensiData && AppState.presensiData.siswa) || [];
  return siswa.filter(sw => !(AppState.presensiDraft[sw.id_siswa] && AppState.presensiDraft[sw.id_siswa].status)).length;
}

function setDraftPresensi(sid, status) {
  if (!AppState.presensiDraft[sid]) AppState.presensiDraft[sid] = { status: '', keterangan: '' };
  AppState.presensiDraft[sid].status = status;
  renderApp();
}

function setDraftKetPresensi(sid, ket) {
  if (!AppState.presensiDraft[sid]) AppState.presensiDraft[sid] = { status: '', keterangan: '' };
  AppState.presensiDraft[sid].keterangan = ket;
}

function setSemuaHadir() {
  const siswa = (AppState.presensiData && AppState.presensiData.siswa) || [];
  siswa.forEach(sw => {
    if (!AppState.presensiDraft[sw.id_siswa]) AppState.presensiDraft[sw.id_siswa] = { status: 'H', keterangan: '' };
    else if (!AppState.presensiDraft[sw.id_siswa].status) AppState.presensiDraft[sw.id_siswa].status = 'H';
  });
  renderApp();
}

async function submitPresensi() {
  const p = AppState.presensiData;
  if (!p || !p.siswa) return;
  if (presensiBelumDiisi()) { showToast(presensiBelumDiisi() + ' siswa belum diisi.', 'warning'); return; }
  const btn = document.getElementById('btn-save-presensi');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
  const items = p.siswa.map(sw => {
    const d = AppState.presensiDraft[sw.id_siswa] || { status: '', keterangan: '' };
    return { id_siswa: sw.id_siswa, status: d.status, keterangan: d.keterangan || '' };
  });
  const res = await ApiClient.post('simpan_presensi', {
    kelas: p.kelas,
    tanggal: p.tanggal,
    items,
    wajib_lengkap: true
  });
  if (res && res.ok) {
    showToast(`Presensi tersimpan (${res.ditambah} baru, ${res.diubah} diperbarui).`, 'success');
    await loadPresensi(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal menyimpan presensi.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Presensi'; }
  }
}

function persenHadir(sw) {
  const t = (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0);
  return t ? Math.round((+sw.H || 0) / t * 100) : null;
}
/* ---- Pembuat berkas .xlsx minimal (tanpa pustaka; dibuat di perangkat, tanpa kuota server) ---- */
const Xlsx = {
  _crcT: null,
  crc32(b) {
    if (!this._crcT) { this._crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this._crcT[n] = c >>> 0; } }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < b.length; i++) c = this._crcT[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  },
  zip(files) {   // penyimpanan tanpa kompresi
    const enc = new TextEncoder(); const parts = []; const cen = []; let off = 0;
    const u16 = (v) => [v & 255, (v >> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach(f => {
      const name = enc.encode(f.name), data = enc.encode(f.data), crc = this.crc32(data);
      const head = new Uint8Array([0x50, 0x4B, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      parts.push(head, name, data);
      cen.push(new Uint8Array([0x50, 0x4B, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += head.length + name.length + data.length;
    });
    let cs = 0; cen.forEach(c => { cs += c.length; });
    const end = new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), 0, 0]);
    return new Blob([...parts, ...cen, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },
  colName(i) { let n = ''; i++; while (i > 0) { const m = (i - 1) % 26; n = String.fromCharCode(65 + m) + n; i = Math.floor((i - 1) / 26); } return n; },
  x(v) { return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); },
  /** rows: array of arrays; sel: angka → numerik; objek {t:'b'} → tebal. widths: lebar kolom. */
  build(rows, widths, sheetName) {
    const sd = rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((c, ci) => {
      if (c === null || c === undefined || c === '') return '';
      const ref = this.colName(ci) + (ri + 1);
      const bold = c && typeof c === 'object' && c.b; const v = c && typeof c === 'object' ? c.v : c;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${bold ? ' s="1"' : ''}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ''}><is><t xml:space="preserve">${this.x(v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    const cols = (widths || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    return this.zip([
      { name: '[Content_Types].xml', data: head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: head + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${this.x(String(sheetName || 'Sheet1').replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: head + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: head + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols ? '<cols>' + cols + '</cols>' : ''}<sheetData>${sd}</sheetData></worksheet>` }
    ]);
  },
  save(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
};

function namaBulanId(ym) {
  const b = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '')); return m ? `${b[+m[2] - 1] || m[2]} ${m[1]}` : String(ym || '');
}
function persenHadirRekap(sw) {
  if (sw.persen_hadir !== undefined && sw.persen_hadir !== null) return sw.persen_hadir;
  const t = (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0);
  return t ? Math.round((+sw.H || 0) / t * 1000) / 10 : null;
}
/** Unduh rekap bulan ini sebagai Excel (.xlsx), dibuat di perangkat. */
function unduhRekapXlsx() {
  const r = AppState.rekapData;
  if (!r || !(r.siswa || []).length) { showToast('Belum ada data untuk diunduh.', 'error'); return; }
  const rows = [
    [{ v: `Rekap Kehadiran Siswa — ${r.sekolah || ''}`, b: 1 }],
    [`Kelas ${r.kelas}`, namaBulanId(r.bulan)],
    [`Wali kelas: ${r.wali_kelas || '-'}`, `Hari efektif tercatat: ${r.hari_tercatat || 0}`],
    [],
    ['No', 'Nama Siswa', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Jumlah', 'Persen Hadir (%)'].map(v => ({ v, b: 1 }))
  ];
  r.siswa.forEach(sw => {
    const p = persenHadirRekap(sw);
    rows.push([+sw.no_absen || sw.no_absen, sw.nama_siswa, +sw.H || 0, +sw.S || 0, +sw.I || 0, +sw.A || 0,
      (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0), p === null ? '' : p]);
  });
  Xlsx.save(Xlsx.build(rows, [6, 34, 9, 9, 9, 9, 9, 16], 'Kelas ' + r.kelas), `Rekap Presensi Kelas ${r.kelas} ${r.bulan}.xlsx`);
}
/** Cetak rekap (kop + tabel) lewat dialog cetak bawaan peramban. */
function cetakRekap() {
  const r = AppState.rekapData;
  if (!r || !(r.siswa || []).length) { showToast('Belum ada data untuk dicetak.', 'error'); return; }
  const old = document.getElementById('print-sheet'); if (old) old.remove();
  const d = document.createElement('div');
  d.id = 'print-sheet';
  d.innerHTML = `<div style="text-align:center;margin-bottom:10px"><div style="font-size:15px;font-weight:700">REKAP KEHADIRAN SISWA</div><div style="font-size:13px">${esc(r.sekolah || '')}</div><div style="font-size:12px">Kelas ${esc(r.kelas)} · ${esc(namaBulanId(r.bulan))}</div></div>
    <table><thead><tr><th>No</th><th style="text-align:left">Nama Siswa</th><th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>
    ${r.siswa.map(sw => { const p = persenHadirRekap(sw); return `<tr><td>${esc(sw.no_absen)}</td><td style="text-align:left">${esc(sw.nama_siswa)}</td><td>${sw.H}</td><td>${sw.S}</td><td>${sw.I}</td><td>${sw.A}</td><td>${p === null ? '-' : p}</td></tr>`; }).join('')}
    </tbody></table>
    <div style="margin-top:8px;font-size:11px">Hari efektif tercatat: ${esc(r.hari_tercatat || 0)}. H=Hadir, S=Sakit, I=Izin, A=Alpa.</div>
    <div style="margin-top:36px;display:flex;justify-content:flex-end;font-size:12px"><div style="text-align:center;min-width:180px">Wali Kelas<br><br><br><br><u>${esc(r.wali_kelas || '................................')}</u></div></div>`;
  document.body.appendChild(d);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); d.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(() => { if (document.getElementById('print-sheet')) done(); }, 1500); }, 60);
}
function renderRekapPresensiPanel() {
  const r = AppState.rekapData;
  const list = (r && r.siswa) || [];
  const cntCls = (val, activeCls) => Number(val) > 0 ? activeCls : 'text-slate-300 font-normal';
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <input type="month" value="${esc(AppState.rekapBulan)}"
            onchange="AppState.rekapBulan=this.value; loadRekapPresensi(false)"
            class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold min-w-0" />
          ${list.length ? `
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="unduhRekapXlsx()" class="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1"><i class="ph-bold ph-file-xls"></i><span>Excel</span></button>
              <button type="button" onclick="cetakRekap()" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1"><i class="ph-bold ph-printer"></i><span>Cetak</span></button>
            </div>
          ` : ''}
        </div>
        ${list.length ? `
          <div class="overflow-x-auto -mx-1 px-1">
            <table class="w-full text-left border-collapse text-xs sis-tabnum">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-2 pr-2 w-7">No</th>
                  <th class="py-2 pr-2">Nama Siswa</th>
                  <th class="py-2 px-1.5 text-center text-emerald-700">H</th>
                  <th class="py-2 px-1.5 text-center text-amber-700">S</th>
                  <th class="py-2 px-1.5 text-center text-sky-700">I</th>
                  <th class="py-2 px-1.5 text-center text-rose-700">A</th>
                  <th class="py-2 pl-1.5 text-center">%</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${list.map(sw => {
                  const pct = persenHadirRekap(sw);
                  return `
                  <tr>
                    <td class="py-2.5 pr-2 text-slate-400">${esc(sw.no_absen)}</td>
                    <td class="py-2.5 pr-2 font-semibold text-slate-800">${esc(sw.nama_siswa)}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.H, 'text-emerald-700')}">${sw.H}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.S, 'text-amber-700')}">${sw.S}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.I, 'text-sky-700')}">${sw.I}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.A, 'text-rose-700')}">${sw.A}</td>
                    <td class="py-2.5 pl-1.5 text-center font-bold ${pct === null ? 'text-slate-300' : pct < 80 ? 'text-rose-700' : 'text-slate-700'}">${pct === null ? '-' : Math.round(pct) + '%'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : Skel.list(2)}
      </div>
    </div>
  `;
}

function renderVerifikasiIzinPanel() {
  const allIzin = (AppState.beranda && AppState.beranda.izin) || [];
  const menungguN = allIzin.filter(i => i.status_verifikasi === 'MENUNGGU').length;
  const filtered = AppState.izinFilter === 'SEMUA'
    ? allIzin
    : allIzin.filter(i => i.status_verifikasi === 'MENUNGGU');

  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div class="sis-seg w-full sm:w-auto">
          <button type="button" class="${AppState.izinFilter !== 'SEMUA' ? 'is-active' : ''}" onclick="AppState.izinFilter='MENUNGGU'; renderApp()">
            Menunggu (${menungguN})
          </button>
          <button type="button" class="${AppState.izinFilter === 'SEMUA' ? 'is-active' : ''}" onclick="AppState.izinFilter='SEMUA'; renderApp()">
            Semua Riwayat (${allIzin.length})
          </button>
        </div>
        <button type="button" onclick="openKirimPesanWaliModal()"
          class="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0">
          <i class="ph-bold ph-paper-plane-tilt"></i><span>Kirim Pesan ke Wali</span>
        </button>
      </div>

      ${filtered.length ? `
        <div class="sis-list-card">
          ${filtered.map(iz => {
            const st = STATUS_IZIN_META[iz.status_verifikasi] || STATUS_IZIN_META.MENUNGGU;
            const hasProof = !!safeHref(iz.bukti_url);
            const isWait = iz.status_verifikasi === 'MENUNGGU';
            return `
              <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${esc(iz.nama_siswa)}</div>
                    <div class="text-[11px] text-slate-500">Kls ${esc(iz.kelas)} • ${esc(formatTanggalId(iz.tanggal_izin))}</div>
                  </div>
                  <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.cls}">${esc(st.label)}</span>
                </div>
                <p class="text-xs text-slate-700">
                  <strong class="text-brand-800">[${esc(iz.jenis_izin)}]</strong> ${esc(iz.keterangan)}
                </p>
                ${(hasProof || isWait) ? `
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    ${hasProof ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(iz.bukti_url))}, ${ja('Bukti Izin ' + iz.nama_siswa)}, '')"
                        class="text-xs font-semibold text-brand-700 hover:underline">Lihat Bukti</button>
                    ` : `<span></span>`}
                    ${isWait ? `
                      <div class="flex gap-2">
                        <button type="button" onclick="prosesVerifikasiIzin(${ja(iz.id_izin)}, 'DITOLAK')"
                          class="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold">
                          Tolak
                        </button>
                        <button type="button" onclick="prosesVerifikasiIzin(${ja(iz.id_izin)}, 'DITERIMA')"
                          class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                          Terima &amp; Sinkron
                        </button>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Tidak ada pengajuan izin pada kategori ini.</div>`}
    </div>
  `;
}

const _izinVerifBusy = new Set();
async function prosesVerifikasiIzin(idIzin, status) {
  const key = String(idIzin || '');
  if (_izinVerifBusy.has(key)) return;
  _izinVerifBusy.add(key);
  let res;
  try {
    res = await ApiClient.post('verifikasi_izin', { id_izin: idIzin, status, catatan_guru: '' });
  } finally {
    _izinVerifBusy.delete(key);
  }
  if (res && res.ok) {
    showToast(`Pengajuan izin ${status === 'DITERIMA' ? 'diterima & disinkronkan ke presensi' : 'ditolak'}.`, 'success');
    await refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memverifikasi izin.', 'error');
  }
}

async function openKirimPesanWaliModal(kelasOpt = null) {
  const classes = getAvailableClasses();
  const selKelas = kelasTerpilih(kelasOpt || AppState.selectedKelasOps, classes) || '1';
  AppState.selectedKelasOps = selKelas;
  if (!AppState.siswaData || String(AppState.siswaData.kelas || '') !== String(selKelas)) {
    await loadDaftarSiswa(true, selKelas);
  }
  const list = (AppState.siswaData && String(AppState.siswaData.kelas || '') === String(selKelas) && Array.isArray(AppState.siswaData.siswa))
    ? AppState.siswaData.siswa : [];
  const kelasField = classes.length > 1 ? `
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Kelas</label>
          <select id="pw-kelas-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-semibold">
            ${classes.map(k => `<option value="${esc(k)}" ${String(k) === String(selKelas) ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
          </select>
        </div>` : '';
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Kirim Pesan / Notifikasi ke Wali Murid</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-pesan-wali" class="mt-4 space-y-3.5">
        ${kelasField}
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Siswa (Kelas ${esc(selKelas)})</label>
          <select id="pw-siswa-select" name="id_siswa" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            ${list.length
              ? list.map(sw => `<option value="${esc(sw.id_siswa)}">${esc(sw.no_absen)}. ${esc(sw.nama_siswa)} (Kls ${esc(sw.kelas)})</option>`).join('')
              : `<option value="">Memuat / tidak ada siswa…</option>`}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Template Pesan Cepat</label>
          <select id="pw-tpl-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="">— Pilih template (atau tulis sendiri) —</option>
            <option value="belajar">Informasi Perkembangan Belajar</option>
            <option value="tugas">Pengingat Tugas / PR</option>
            <option value="kehadiran">Konfirmasi Kehadiran &amp; Kedisiplinan</option>
            <option value="undangan">Undangan Komunikasi Orang Tua</option>
            <option value="jemput">Konfirmasi Penjemputan</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Pesan</label>
          <input type="text" id="pw-judul-input" name="judul" required minlength="2" maxlength="120" placeholder="Contoh: Informasi Perkembangan Belajar"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
          <textarea id="pw-pesan-input" name="pesan" rows="3" required minlength="3" maxlength="400" placeholder="Tulis pesan untuk wali murid..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea>
        </div>
        <div class="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-send-pw" class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Kirim Notifikasi</button>
        </div>
      </form>
    </div>
  `);

  const PW_TEMPLATES = {
    belajar:   { judul: 'Informasi Perkembangan Belajar', pesan: 'Mohon perhatian Bapak/Ibu wali murid terkait perkembangan belajar ananda di kelas minggu ini. Mari kita dampingi bersama di rumah.' },
    tugas:     { judul: 'Pengingat Tugas / PR', pesan: 'Mengingatkan bahwa ananda memiliki tugas yang perlu diselesaikan di rumah dan dikumpulkan pada pertemuan berikutnya. Terima kasih.' },
    kehadiran: { judul: 'Konfirmasi Kehadiran & Kedisiplinan', pesan: 'Mohon konfirmasi kehadiran atau hal terkait kedisiplinan ananda hari ini. Bapak/Ibu dapat membalas atau menghubungi wali kelas.' },
    undangan:  { judul: 'Undangan Komunikasi Orang Tua', pesan: 'Kami mengundang Bapak/Ibu untuk berdiskusi singkat mengenai perkembangan ananda di sekolah sesuai waktu yang disepakati bersama.' },
    jemput:    { judul: 'Konfirmasi Penjemputan', pesan: 'Mohon konfirmasi rencana penjemputan ananda hari ini. Ananda saat ini berada dalam pengawasan guru di sekolah.' }
  };
  const pwTplEl = document.getElementById('pw-tpl-select');
  if (pwTplEl) {
    pwTplEl.onchange = () => {
      const t = PW_TEMPLATES[pwTplEl.value];
      if (!t) return;
      const j = document.getElementById('pw-judul-input');
      const p = document.getElementById('pw-pesan-input');
      if (j) j.value = t.judul;
      if (p) p.value = t.pesan;
    };
  }
  const pwKelasEl = document.getElementById('pw-kelas-select');
  if (pwKelasEl) {
    pwKelasEl.onchange = async () => {
      const k = pwKelasEl.value;
      AppState.selectedKelasOps = k;
      const selEl = document.getElementById('pw-siswa-select');
      const lblEl = selEl ? selEl.previousElementSibling : null;
      if (lblEl) lblEl.textContent = `Pilih Siswa (Kelas ${k})`;
      if (selEl) { selEl.disabled = true; selEl.innerHTML = '<option value="">Memuat daftar siswa…</option>'; }
      const res = await loadDaftarSiswa(true, k);
      const nextList = (res && res.ok && Array.isArray(res.siswa)) ? res.siswa : ((AppState.siswaData && String(AppState.siswaData.kelas || '') === String(k) && Array.isArray(AppState.siswaData.siswa)) ? AppState.siswaData.siswa : []);
      if (selEl) {
        selEl.innerHTML = nextList.length
          ? nextList.map(sw => `<option value="${esc(sw.id_siswa)}">${esc(sw.no_absen)}. ${esc(sw.nama_siswa)} (Kls ${esc(sw.kelas)})</option>`).join('')
          : '<option value="">Tidak ada siswa di kelas ini</option>';
        selEl.disabled = false;
      }
      renderApp();
    };
  }

  document.getElementById('form-pesan-wali').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-send-pw');
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('kirim_pesan_siswa', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Notifikasi berhasil dikirim ke orang tua siswa.', 'success');
    } else {
      showToast((res && res.message) || 'Gagal mengirim pesan.', 'error');
      btn.disabled = false;
      btn.textContent = 'Kirim Notifikasi';
    }
  };
}

function siswaListHtml() {
  const data = AppState.siswaData;
  const list = (data && data.siswa) || [];
  const q = String(AppState.siswaSearch || '').trim().toLowerCase();
  const filtered = q ? list.filter(s => `${s.nama_siswa} ${s.nisn} ${s.nama_wali}`.toLowerCase().includes(q)) : list;
  if (!filtered.length) {
    return data ? `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Data siswa tidak ditemukan.</div>` : Skel.list(3);
  }
  return `
    <div class="sis-list-card">
      ${filtered.map(sw => {
        const wa = safeHref(sw.wa_link);
        const isFull = Number(sw.kelengkapan) >= 100;
        return `
          <div class="sis-list-row" role="button" tabindex="0" onclick="openEditKontakSiswaModal(${ja(sw.id_siswa)})">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 min-w-0">
                <div class="text-sm font-bold text-slate-900 truncate"><span class="text-slate-400 font-semibold mr-1 sis-tabnum">${esc(sw.no_absen)}.</span>${esc(sw.nama_siswa)}</div>
                ${isFull
                  ? `<i class="ph-fill ph-check-circle text-emerald-500 text-sm shrink-0" title="Lengkap 100%"></i>`
                  : `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 sis-tabnum">${sw.kelengkapan}%</span>`}
              </div>
              <div class="text-[11px] text-slate-500 truncate">NISN: ${esc(sw.nisn || '-')} • Wali: ${esc(sw.nama_wali || '-')}</div>
              ${sw.alergi_penyakit ? `<div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-800 max-w-full truncate">⚠ ${esc(sw.alergi_penyakit)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${wa ? `
                <a href="${esc(wa)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" aria-label="Chat WhatsApp Wali"
                  class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <i class="ph-fill ph-whatsapp-logo text-base"></i>
                </a>
              ` : ''}
              <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}
function siswaCariInput(val) {
  AppState.siswaSearch = val;
  const el = document.getElementById('sis-siswa-list-wrap');
  if (el) el.innerHTML = siswaListHtml();
  else renderApp();
}
function renderBiodataSiswaPanel() {
  const data = AppState.siswaData;
  const rk = data && data.ringkasan;
  const pct = rk && rk.total ? Math.round((rk.lengkap / rk.total) * 100) : 0;
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
        ${rk ? `
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-600">Biodata lengkap</span>
              <strong class="text-slate-900 sis-tabnum">${rk.lengkap} / ${rk.total} siswa</strong>
            </div>
            <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div class="h-full rounded-full bg-emerald-500 transition-all" style="width:${pct}%"></div>
            </div>
          </div>
        ` : ''}
        <input type="search" value="${esc(AppState.siswaSearch)}" oninput="sisDebounce('siswa', () => siswaCariInput(this.value), 200)"
          placeholder="Cari nama siswa / NISN / wali..."
          class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs outline-none" />
      </div>
      <div id="sis-siswa-list-wrap">${siswaListHtml()}</div>
    </div>
  `;
}

function openEditKontakSiswaModal(sid) {
  const sw = (AppState.siswaData && AppState.siswaData.siswa || []).find(x => x.id_siswa === sid);
  if (!sw) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h3 class="text-base font-bold text-slate-900">Biodata & Kontak Darurat</h3>
          <p class="text-xs text-slate-500">${esc(sw.nama_siswa)} (Kelas ${esc(sw.kelas)})</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-kontak-siswa" class="mt-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">NISN (10 Digit)</label>
            <input type="text" name="nisn" maxlength="10" value="${esc(sw.nisn)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
            <input type="date" name="tanggal_lahir" value="${esc(sw.tanggal_lahir)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Wali Utama</label>
            <input type="text" name="nama_wali" value="${esc(sw.nama_wali)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">No. WhatsApp Wali</label>
            <input type="tel" name="no_hp_wali" value="${esc(sw.no_hp_wali)}" placeholder="08..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Alamat Domisili</label>
          <input type="text" name="alamat" value="${esc(sw.alamat)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kontak Darurat (Nama)</label>
            <input type="text" name="darurat_nama" value="${esc(sw.darurat_nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">No. HP Darurat</label>
            <input type="tel" name="darurat_hp" value="${esc(sw.darurat_hp)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Riwayat Alergi / Catatan Medis</label>
          <input type="text" name="alergi_penyakit" value="${esc(sw.alergi_penyakit)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-save-kontak" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Biodata</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-kontak-siswa').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-kontak');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = Object.assign({ id_siswa: sid }, sw, Object.fromEntries(fd.entries()));
    const res = await ApiClient.post('simpan_kontak', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Biodata siswa berhasil diperbarui.', 'success');
      await loadDaftarSiswa(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan biodata.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Biodata';
    }
  };
}

function usersListHtml() {
  const data = AppState.usersData;
  const list = (data && data.users) || [];
  const roleF = String(AppState.usersRoleFilter || 'ALL').toLowerCase();
  const q = String(AppState.usersSearch || '').trim().toLowerCase();
  const byRole = roleF === 'all' ? list : list.filter(u => String(u.peran || '').toLowerCase() === roleF);
  const filtered = q ? byRole.filter(u => `${u.nama_tampilan} ${u.username} ${u.kelas || ''} ${u.peran}`.toLowerCase().includes(q)) : byRole;
  if (!filtered.length) {
    return data ? `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Akun tidak ditemukan.</div>` : Skel.list(3);
  }
  const lim = Math.max(20, Number(AppState.usersLimit) || 20);
  const shown = filtered.slice(0, lim);
  const rem = filtered.length - shown.length;
  const isAdm = AppState.user && AppState.user.peran === 'admin';
  const roleCls = r => {
    const k = String(r || '').toLowerCase();
    return ['admin', 'guru', 'ortu', 'siswa'].includes(k) ? `sis-role-${k}` : 'bg-slate-100 text-slate-700';
  };
  return `
    <div class="text-[11px] text-slate-500 px-1">Menampilkan <b class="sis-tabnum">${shown.length}</b> dari <b class="sis-tabnum">${filtered.length}</b> akun</div>
    <div class="sis-list-card overflow-visible">
      ${shown.map((u, idx) => {
        const menuId = `akun-kb-${idx}`;
        return `
          <div class="px-4 py-3 border-b border-slate-100 last:border-b-0 flex items-center justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs sm:text-sm font-bold text-slate-900 break-words">${esc(u.nama_tampilan)}</span>
                <span class="sis-role-pill ${roleCls(u.peran)}">${esc(u.peran)}</span>
              </div>
              <div class="text-[11px] text-slate-500 truncate mt-0.5">
                @${esc(u.username)}${u.kelas ? ` • ${String(u.kelas).toUpperCase() === 'ALL' ? 'Semua kelas' : 'Kls ' + esc(u.kelas)}` : ''}
              </div>
            </div>
            ${isAdm ? `
              <div class="sis-kebab-wrap shrink-0">
                <button type="button" class="sis-kebab-btn" aria-label="Menu akun ${esc(u.nama_tampilan)}"
                  onclick="event.stopPropagation();document.querySelectorAll('.sis-kebab-pop').forEach(p=>{if(p.id!=='${menuId}')p.hidden=true});const m=document.getElementById('${menuId}');if(m)m.hidden=!m.hidden">
                  <i class="ph-bold ph-dots-three-vertical"></i>
                </button>
                <div id="${menuId}" class="sis-kebab-pop" hidden>
                  <button type="button" onclick="event.stopPropagation();document.getElementById('${menuId}').hidden=true;openFormUserModal(${ja(u.id_user)})">
                    <i class="ph-bold ph-pencil-simple"></i><span>Edit Akun</span>
                  </button>
                  <button type="button" class="is-danger" onclick="event.stopPropagation();document.getElementById('${menuId}').hidden=true;confirmResetPin(${ja(u.id_user)}, ${ja(u.nama_tampilan)})">
                    <i class="ph-bold ph-key"></i><span>Reset PIN</span>
                  </button>
                </div>
              </div>
            ` : ''}
          </div>`;
      }).join('')}
    </div>
    ${rem > 0 ? `
      <div class="pt-1">
        <button type="button" onclick="usersLoadMore()"
          class="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
          Tampilkan lebih banyak (${rem} lagi)
        </button>
      </div>` : ''}`;
}
function usersCariInput(val) {
  AppState.usersSearch = val;
  AppState.usersLimit = 20;
  const el = document.getElementById('sis-users-list-wrap');
  if (el) el.innerHTML = usersListHtml();
  else renderApp();
}
function usersSetRoleFilter(r) {
  AppState.usersRoleFilter = r;
  AppState.usersLimit = 20;
  renderApp();
}
function usersLoadMore() {
  AppState.usersLimit = (Number(AppState.usersLimit) || 20) + 20;
  const el = document.getElementById('sis-users-list-wrap');
  if (el) el.innerHTML = usersListHtml();
  else renderApp();
}

function renderManajemenAkunPanel() {
  const curRole = String(AppState.usersRoleFilter || 'ALL');
  const roles = [
    { id: 'ALL', label: 'Semua' },
    { id: 'guru', label: 'Guru' },
    { id: 'ortu', label: 'Ortu' },
    { id: 'siswa', label: 'Siswa' },
    { id: 'admin', label: 'Admin' }
  ];
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
        <div class="sis-seg w-full overflow-x-auto">
          ${roles.map(r => `
            <button type="button" class="${curRole === r.id ? 'is-active' : ''}" onclick="usersSetRoleFilter('${r.id}')">${r.label}</button>
          `).join('')}
        </div>
        <input type="search" value="${esc(AppState.usersSearch)}" oninput="sisDebounce('users', () => usersCariInput(this.value), 200)"
          placeholder="Cari nama / username..."
          class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs outline-none" />
      </div>
      <div id="sis-users-list-wrap" class="space-y-2">${usersListHtml()}</div>
    </div>
  `;
}

function openFormUserModal(uid = '') {
  const existing = uid && AppState.usersData ? (AppState.usersData.users || []).find(x => x.id_user === uid) : null;
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-user-admin" class="mt-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">ID User Unik</label>
            <input type="text" name="id_user" required ${existing ? 'readonly' : ''} value="${esc(existing ? existing.id_user : 'USR-' + Date.now().toString().slice(-5))}"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-slate-50" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
            <select name="peran" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              ${['ortu', 'siswa', 'guru', 'admin'].map(p => `<option value="${p}" ${existing && existing.peran === p ? 'selected' : ''}>${p.toUpperCase()}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Username Login</label>
          <input type="text" name="username" required value="${esc(existing ? existing.username : '')}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan</label>
          <input type="text" name="nama_tampilan" required value="${esc(existing ? existing.nama_tampilan : '')}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas (mis. 1 atau ALL)</label>
            <input type="text" name="kelas" value="${esc(existing ? existing.kelas : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Relasi ID Siswa (koma)</label>
            <input type="text" name="relasi_id_siswa" value="${esc(existing ? existing.relasi_id_siswa : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-save-usr" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Akun</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-user-admin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-usr');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('simpan_user', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Akun pengguna disimpan.', 'success');
      await loadDaftarUsers(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan akun.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Akun';
    }
  };
}

function confirmResetPin(uid, nama) {
  openConfirmModal({
    title: `Reset PIN ${nama}?`,
    message: 'PIN pengguna akan dikembalikan ke PIN bawaan sekolah dan wajib diganti saat login berikutnya.',
    confirmLabel: 'Reset PIN',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('reset_pin_user', { id_user: uid });
      if (res && res.ok) {
        showToast(`PIN berhasil direset ke: ${res.pin_default || res.pin_bawaan}`, 'success', 6000);
      } else {
        showToast((res && res.message) || 'Gagal mereset PIN.', 'error');
      }
    }
  });
}


const KABAR_PULANG_TEMPLATES = [
  { id: 'belajar', label: 'Belajar selesai', judul: 'Pembelajaran Selesai', pesan: 'Pembelajaran hari ini telah berakhir. Mohon segera menjemput ananda.' },
  { id: 'ekstra',  label: 'Ekstra selesai',       judul: 'Ekstrakurikuler Selesai', pesan: 'Kegiatan ekstrakurikuler telah selesai. Ananda siap dijemput di sekolah.' },
  { id: 'jemput',  label: 'Belum dijemput',       judul: 'Menunggu Penjemputan', pesan: 'Ananda masih menunggu penjemputan di sekolah. Mohon segera menjemput atau menghubungi guru.' }
];

const _kpState = {
  mode: 'kelas',
  tplId: 'belajar',
  judul: KABAR_PULANG_TEMPLATES[0].judul,
  pesan: KABAR_PULANG_TEMPLATES[0].pesan,
  search: '',
  selectedIds: new Set(),
  cacheSiswa: {},
  sending: false
};

function _kpCurKelas() {
  const classes = getAvailableClasses();
  return kelasTerpilih(AppState.selectedKelasOps, classes) || classes[0] || '1';
}

function renderKabarPulangPanel() {
  const k = _kpCurKelas();
  const isKelas = _kpState.mode === 'kelas';
  const q = (_kpState.search || '').trim().toLowerCase();
  const listRaw = _kpState.cacheSiswa[k];
  const loading = !isKelas && listRaw === undefined;
  const arr = (listRaw || []).filter(sw => !q || String(sw.nama_siswa || '').toLowerCase().includes(q));

  // Trigger fetch siswa automatically when entering Siswa Tertentu mode
  if (loading) setTimeout(() => _kpEnsureSiswa(k), 0);

  const summary = isKelas
    ? `Akan dikirim ke seluruh wali murid Kelas ${esc(k)}.`
    : (_kpState.selectedIds.size > 0
      ? `Akan dikirim ke wali murid ${_kpState.selectedIds.size} siswa terpilih (Kelas ${esc(k)}).`
      : 'Pilih minimal 1 siswa di atas sebelum mengirim.');

  return `
    <form onsubmit="_kpSubmit(event)" class="max-w-2xl mx-auto space-y-4 sis-safe-pb">
      <div class="sis-card p-4 sm:p-5 space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Sasaran Penerima</label>
          <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button type="button" onclick="_kpSetMode('kelas')"
              class="py-2 rounded-lg text-xs font-bold transition ${isKelas ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Satu Kelas</button>
            <button type="button" onclick="_kpSetMode('siswa')"
              class="py-2 rounded-lg text-xs font-bold transition ${!isKelas ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Siswa Tertentu</button>
          </div>
        </div>

        ${!isKelas ? `
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label class="text-xs font-semibold text-slate-700">Pilih Siswa Kelas ${esc(k)} <span class="text-brand-700 font-extrabold">(${_kpState.selectedIds.size})</span></label>
              ${_kpState.selectedIds.size ? `<button type="button" onclick="_kpClearSiswa()" class="text-[11px] font-bold text-slate-500 hover:text-slate-700">Kosongkan</button>` : ''}
            </div>
            <input type="search" value="${esc(_kpState.search)}" oninput="_kpSearch(this.value)" placeholder="Cari nama siswa..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:border-brand-500 outline-none" />
            <div class="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
              ${loading ? `<div class="p-4 text-xs text-slate-500 text-center">Memuat daftar siswa Kelas ${esc(k)}...</div>`
                : arr.length ? arr.map(sw => {
                  const id = String(sw.id_siswa || '');
                  const checked = _kpState.selectedIds.has(id) ? 'checked' : '';
                  return `
                    <label class="flex items-center gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50 transition">
                      <input type="checkbox" ${checked} onchange="_kpToggleSiswa(${ja(id)}, this.checked)" class="w-4 h-4 rounded border-slate-300 text-brand-700 shrink-0" />
                      <span class="text-xs sm:text-sm font-semibold text-slate-800 truncate">${esc(sw.no_absen ? sw.no_absen + '. ' : '')}${esc(sw.nama_siswa)}</span>
                    </label>`;
                }).join('')
                : `<div class="p-4 text-xs text-slate-500 text-center">Tidak ada siswa yang cocok.</div>`}
            </div>
          </div>
        ` : ''}

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Template Cepat</label>
          <div class="grid grid-cols-3 gap-1.5">
            ${KABAR_PULANG_TEMPLATES.map(t => `
              <button type="button" onclick="_kpPickTpl(${ja(t.id)})"
                class="w-full px-1.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold border text-center leading-tight transition ${t.id === _kpState.tplId ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'}">${esc(t.label)}</button>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Notifikasi</label>
          <input type="text" required minlength="2" maxlength="120" value="${esc(_kpState.judul)}"
            oninput="_kpState.judul = this.value"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white" />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-xs font-semibold text-slate-700">Isi Pesan</label>
            <span id="kp-char-count" class="text-[11px] text-slate-400">${_kpState.pesan.length}/240</span>
          </div>
          <textarea rows="3" required minlength="3" maxlength="240"
            oninput="_kpState.pesan = this.value; const c = document.getElementById('kp-char-count'); if (c) c.textContent = this.value.length + '/240';"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${esc(_kpState.pesan)}</textarea>
        </div>

        <div class="rounded-xl bg-brand-50 border border-brand-100 px-3.5 py-2.5 text-xs font-semibold text-brand-800">${summary}</div>

        <div class="pt-1">
          <button type="submit" id="btn-send-kp" data-nobusy="1" ${(_kpState.sending || (!isKelas && _kpState.selectedIds.size === 0)) ? 'disabled' : ''}
            class="w-full px-4 py-3 rounded-xl text-sm font-bold bg-brand-700 text-white hover:bg-brand-800 transition inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
            ${sisIcon('i-send', 15)}<span>${_kpState.sending ? 'Mengirim...' : 'Kirim Notifikasi'}</span>
          </button>
        </div>
      </div>
    </form>`;
}

function _kpSetMode(m) {
  _kpState.mode = m;
  renderApp();
  if (m === 'siswa') _kpEnsureSiswa(_kpCurKelas());
}

function _kpPickTpl(id) {
  const tpl = KABAR_PULANG_TEMPLATES.find(t => t.id === id);
  if (!tpl) return;
  _kpState.tplId = id;
  _kpState.judul = tpl.judul;
  _kpState.pesan = tpl.pesan;
  renderApp();
}

function _kpToggleSiswa(id, checked) {
  if (checked) _kpState.selectedIds.add(id);
  else _kpState.selectedIds.delete(id);
  renderApp();
}

function _kpClearSiswa() {
  _kpState.selectedIds.clear();
  renderApp();
}

function _kpSearch(v) {
  sisDebounce('kabar_pulang_search', () => {
    _kpState.search = v || '';
    renderApp();
  }, 160);
}

async function _kpEnsureSiswa(k) {
  if (_kpState.cacheSiswa[k] !== undefined) return;
  if (AppState.siswaData && String(AppState.siswaData.kelas || '') === String(k) && Array.isArray(AppState.siswaData.siswa)) {
    _kpState.cacheSiswa[k] = AppState.siswaData.siswa;
    if (AppState.activeTab === 'operasional' && AppState.guruSubTab === 'pulang') renderApp();
    return;
  }
  const res = await ApiClient.post('daftar_siswa', { kelas: k, since: '' });
  if (res && res.ok && Array.isArray(res.siswa)) {
    _kpState.cacheSiswa[k] = res.siswa;
  } else {
    _kpState.cacheSiswa[k] = [];
    showToast((res && res.message) || 'Gagal memuat daftar siswa.', 'error');
  }
  if (AppState.activeTab === 'operasional' && AppState.guruSubTab === 'pulang' && _kpCurKelas() === k) renderApp();
}

async function _kpSubmit(e) {
  e.preventDefault();
  if (_kpState.sending) return;
  const k = _kpCurKelas();
  if (_kpState.mode === 'siswa' && _kpState.selectedIds.size === 0) {
    showToast('Pilih minimal 1 siswa terlebih dahulu.', 'error');
    return;
  }
  const judul = (_kpState.judul || '').trim();
  const pesan = (_kpState.pesan || '').trim();
  if (!judul || !pesan) {
    showToast('Judul dan isi pesan wajib diisi.', 'error');
    return;
  }
  _kpState.sending = true;
  renderApp();
  const payload = _kpState.mode === 'kelas'
    ? { mode: 'kelas', kelas: k, judul, pesan }
    : { mode: 'siswa', kelas: k, id_siswa_list: Array.from(_kpState.selectedIds), judul, pesan };
  const res = await ApiClient.post('kirim_kabar_pulang', payload);
  _kpState.sending = false;
  if (res && res.ok) {
    const label = _kpState.mode === 'kelas' ? `wali murid Kelas ${k}` : `wali murid ${_kpState.selectedIds.size} siswa`;
    _kpState.selectedIds.clear();
    showToast(`Kabar pulang terkirim ke ${label}.`, 'success');
  } else {
    showToast((res && res.message) || 'Gagal mengirim kabar pulang.', 'error');
  }
  renderApp();
}

'use strict';

/* ==========================================================================
 *  19b. PROFIL (HALAMAN PENUH), AGENDA SEKOLAH, BIODATA ANANDA & KOREKSI DATA
 * ======================================================================== */
const APP_VERSION = '8.47';
const isAdminUser = () => !!(AppState.user && AppState.user.peran === 'admin');

/* ---- util tanggal ---- */
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function isoUtc(iso) { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d); }
function isoDiff(a, b) { return Math.round((isoUtc(b) - isoUtc(a)) / 86400000); }
function bulanGeser(bulan, n) {
  const [y, m] = bulan.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
function formatWaktuId(val) {
  const s = String(val || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/);
  if (!m) return s;
  const mon = (typeof BULAN_PENDEK !== 'undefined' && BULAN_PENDEK[Number(m[2]) - 1]) || m[2];
  return `${Number(m[3])} ${mon} ${m[1]}${m[4] ? ', ' + m[4] : ''}`;
}
function hariIniServer() { return (AppState.beranda && AppState.beranda.hari_ini) || todayIso(); }

/* ======================= PROFIL ======================= */
function openProfilModal() { switchTab('profil'); }

function renderProfilView() {
  const u = AppState.user;
  const roleInfo = ROLE_META[u.peran] || ROLE_META.ortu;
  const b = AppState.beranda || {};
  const anakTxt = (b.daftar_anak || []).map(a => `${a.nama_siswa} (Kls ${a.kelas})`).join(', ');
  const info = isStaff() ? (String(u.kelas || '').toUpperCase() === 'ALL' ? 'Semua Kelas' : u.kelas ? `Kelas ${u.kelas}` : '') : anakTxt;
  const sec = (judul, icon, inner, raw = false) => `
    <section>
      <div class="sis-sec-lbl"><i class="ph-fill ${icon} text-brand-700 text-sm"></i><span>${judul}</span></div>
      ${raw ? inner : `<div class="sis-list-card">${inner}</div>`}
    </section>`;
  const row = (icon, judul, desc, onclick, cls = '') => `
    <button type="button" onclick="${onclick}" data-nobusy class="sis-list-row ${cls}">
      <i class="ph-fill ${icon} text-xl text-brand-700 shrink-0"></i>
      <span class="min-w-0 flex-1"><span class="block text-sm font-bold text-slate-900">${judul}</span><span class="block text-xs text-slate-500">${desc}</span></span>
      <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0"></i>
    </button>`;
  return `
    <div class="max-w-2xl mx-auto space-y-5 view-enter" style="padding-bottom:calc(88px + env(safe-area-inset-bottom))">
      <div class="bg-brand-700 rounded-3xl p-5 text-white shadow-lg shadow-brand-900/10">
        <div class="flex items-center gap-4">
          <div class="relative shrink-0">
            <div id="profil-avatar">${renderAvatar(u, 'w-16 h-16 text-lg')}</div>
            <button type="button" onclick="document.getElementById('profil-foto-input').click()" aria-label="Ganti foto profil" data-nobusy
              class="sis-avatar-cam rounded-full bg-white text-brand-700 border-2 border-brand-700 shadow">
              <i class="ph-fill ph-camera text-xs"></i>
            </button>
            <input type="file" id="profil-foto-input" accept="image/jpeg,image/png,image/webp" class="hidden" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-base font-extrabold truncate">${esc(u.nama_tampilan)}</div>
            <div class="text-xs text-sky-100/90 truncate">@${esc(u.username)} • ${esc(roleInfo.label)}</div>
            ${info ? `<div class="text-[11px] text-sky-100/80 mt-0.5 line-clamp-1">${esc(info)}</div>` : ''}
            <div id="profil-foto-status" class="text-[11px] text-sky-100/90 mt-0.5"></div>
            ${safeHref(u.foto_url) ? `<button type="button" id="btn-hapus-foto" data-nobusy class="text-[11px] font-semibold text-rose-200 no-underline hover:opacity-80 transition-opacity mt-0.5">Hapus foto</button>` : ''}
          </div>
        </div>
      </div>

      ${sec('Akun', 'ph-user-circle', `
        <form id="form-ubah-profil" data-keep oninput="this.dataset.dirty='1';const bt=document.getElementById('btn-save-profil');if(bt)bt.disabled=false" onsubmit="simpanProfil(event)" class="p-4 space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan</label>
            <input type="text" name="nama_tampilan" required minlength="3" maxlength="80" value="${esc(u.nama_tampilan)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp / HP</label>
            <input type="tel" name="no_hp" inputmode="tel" value="${esc(u.no_hp || '')}" placeholder="08..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <button type="submit" id="btn-save-profil" disabled class="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold transition">Simpan Perubahan</button>
        </form>`)}

      ${sec('Keamanan', 'ph-shield-check', row('ph-lock-key', 'Ganti PIN', 'Ubah PIN masuk akun Anda.', 'AppState.wajibGantiPin=true; AppState.gantiPinSukarela=true; renderApp()'))}

      ${sec('Notifikasi & Aplikasi', 'ph-bell-ringing', `
        <div class="px-4 py-3.5">
          <div id="push-status"><div class="skel h-9"></div></div>
        </div>
        ${pwaRowHtml().replace('mt-4 ', '')}
        ${row('ph-arrows-clockwise', 'Segarkan data', 'Ambil data terbaru dari server sekarang.', 'manualSyncAll()')}`)}

      ${sec('Tampilan', 'ph-palette', `
        <div class="p-2">
          <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100">
            ${[['light', 'Terang', 'ph-sun'], ['dark', 'Gelap', 'ph-moon'], ['auto', 'Otomatis', 'ph-device-mobile']].map(([k, l, ic]) => `
              <button type="button" data-theme-opt="${k}" data-nobusy onclick="Theme.set('${k}'); refreshThemeUi()"
                class="min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition text-slate-600">
                <i class="ph-fill ${ic} text-sm"></i><span>${l}</span>
              </button>`).join('')}
          </div>
        </div>`)}

      ${sec('Tentang Aplikasi', 'ph-info', `
        <details class="sis-about-det p-4">
          <summary class="flex items-center gap-3">
            <img src="logo-sekolah.png?v=8.47" alt="Logo SD Negeri 1 Godegan" class="w-10 h-10 rounded-xl shrink-0 object-contain bg-white p-0.5" onerror="this.style.display='none'" />
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-slate-900">SIS — Sistem Informasi Sekolah</div>
              <div class="text-xs text-slate-500">SD Negeri 1 Godegan • Versi <span id="app-version">${APP_VERSION}</span></div>
            </div>
            <i class="ph-bold ph-caret-down text-slate-400 text-sm shrink-0"></i>
          </summary>
          <p class="text-xs text-slate-600 leading-relaxed mt-3 mb-0">Aplikasi pusat pengelolaan akademik dan administrasi kelas SD Negeri 1 Godegan untuk guru, wali kelas, murid, dan orang tua.</p>
        </details>`)}

      <button type="button" onclick="doLogout()" class="w-full min-h-[44px] py-2.5 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-sm font-bold flex items-center justify-center gap-2">
        <i class="ph-bold ph-sign-out"></i><span>Keluar dari Aplikasi</span>
      </button>
    </div>`;
}

function bindProfilPage() {
  refreshThemeUi();
  bindFotoProfil();
  renderPushSetting();
}

async function simpanProfil(e) {
  e.preventDefault();
  const f = e.target;
  const btn = document.getElementById('btn-save-profil');
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  const res = await ApiClient.post('ubah_profil', Object.fromEntries(new FormData(f).entries()));
  if (res && res.ok) {
    f.dataset.dirty = '';
    AppState.user = res.user; saveSession(); renderApp();
    showToast('Profil berhasil diperbarui.', 'success');
  } else {
    showToast((res && res.message) || 'Gagal memperbarui profil.', 'error');
    btn.disabled = false; btn.textContent = 'Simpan Perubahan';
  }
}

/* ==========================================================================
 *  19. FOTO PROFIL
 * ======================================================================== */
function bindFotoProfil() {
  const input = document.getElementById('profil-foto-input');
  const st = document.getElementById('profil-foto-status');
  const setSt = (html) => { if (st) st.innerHTML = html; };
  const applyUser = (user) => {
    AppState.user = user; saveSession(); renderApp();
    const box = document.getElementById('profil-avatar');
    if (box) box.innerHTML = renderAvatar(user, 'w-20 h-20 text-xl');
  };
  if (input) input.onchange = async () => {
    const f = input.files && input.files[0];
    input.value = '';
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { setSt('<span class="text-rose-600">Gunakan foto JPG, PNG, atau WebP.</span>'); return; }
    const box = document.getElementById('profil-avatar');
    if (box) box.classList.add('opacity-60');
    setSt('<span class="inline-flex items-center gap-1.5"><span class="skel inline-block w-3 h-3 rounded-full"></span>Mengompres & mengunggah foto…</span>');
    try {
      const b64 = await compressImageFile(f, 512, 0.85);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'profil' });
      if (!(up && up.ok)) throw new Error((up && up.message) || 'Gagal mengunggah foto.');
      const res = await ApiClient.post('ubah_profil', { foto_url: up.url });
      if (!(res && res.ok)) throw new Error((res && res.message) || 'Gagal menyimpan foto profil.');
      applyUser(res.user);
      showToast('Foto profil diperbarui.', 'success');
    } catch (err) {
      setSt(`<span class="text-rose-600">${esc(err.message)}</span>`);
    } finally {
      if (box) box.classList.remove('opacity-60');
    }
  };
  const del = document.getElementById('btn-hapus-foto');
  if (del) del.onclick = () => {
    openConfirmModal({
      title: 'Hapus foto profil?', message: 'Foto akan dihapus dan diganti inisial nama Anda.', confirmLabel: 'Ya, Hapus', danger: true,
      onConfirm: async () => {
        const res = await ApiClient.post('ubah_profil', { foto_url: '' });
        if (res && res.ok) { applyUser(res.user); showToast('Foto profil dihapus.', 'success'); }
        else showToast((res && res.message) || 'Gagal menghapus foto.', 'error');
      }
    });
  };
}

'use strict';

/* ======================= AGENDA ======================= */
const AGENDA_META = {
  Kegiatan: { cls: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500', icon: 'ph-flag' },
  Ujian:    { cls: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', icon: 'ph-pencil-line' },
  'Ulangan Harian': { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', icon: 'ph-pencil-simple-line' },
  Rapat:    { cls: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500', icon: 'ph-users-three' },
  Lomba:    { cls: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500', icon: 'ph-trophy' },
  Rapor:    { cls: 'bg-teal-50 text-teal-700 border-teal-200', dot: 'bg-teal-500', icon: 'ph-notebook' },
  Libur:    { cls: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', icon: 'ph-sun-horizon' },
  Lainnya:  { cls: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400', icon: 'ph-dots-three-circle' }
};
const agMeta = (k) => AGENDA_META[k] || AGENDA_META.Lainnya;
const AGENDA_KATEGORI = ['Kegiatan', 'Ujian', 'Ulangan Harian', 'Rapat', 'Lomba', 'Rapor', 'Libur', 'Lainnya'];

const agKelas = (a) => String(a.target_kelas || '').split(',').map(x => x.trim()).filter(Boolean).join(', ');
function agJam(a) { return a.jam_mulai ? `${a.jam_mulai}${a.jam_selesai ? '–' + a.jam_selesai : ''} WIB` : ''; }
function agRentang(a) {
  return a.tanggal_selesai && a.tanggal_selesai !== a.tanggal_mulai
    ? `${formatTanggalId(a.tanggal_mulai)} – ${formatTanggalId(a.tanggal_selesai)}` : formatTanggalId(a.tanggal_mulai);
}
function agLabelHari(a, today) {
  if (today < a.tanggal_mulai) { const d = isoDiff(today, a.tanggal_mulai); return d === 1 ? 'Besok' : `${d} hari lagi`; }
  if (today <= a.tanggal_selesai) return a.tanggal_mulai === a.tanggal_selesai ? 'Hari ini' : 'Berlangsung';
  return 'Selesai';
}
function findAgenda(id) {
  const pools = [(AppState.agendaData && AppState.agendaData.items) || [], (AppState.beranda && AppState.beranda.agenda_terdekat) || []];
  for (const p of pools) { const a = p.find(x => x.id_agenda === id); if (a) return a; }
  const mAuto = String(id || '').match(/^auto-(?:kamis-pon|ahad-pahing|korpri|pgri)-(\d{4}-\d{2}-\d{2})$/);
  if (mAuto) {
    const iso = mAuto[1];
    if (typeof getAgendaPasaran === 'function') {
      const a1 = getAgendaPasaran(iso);
      if (a1 && a1.id_agenda === id) return a1;
    }
    if (typeof getAgendaSeragamTanggal === 'function') {
      const a2 = getAgendaSeragamTanggal(iso);
      if (a2 && a2.id_agenda === id) return a2;
    }
  }
  return null;
}

/* Admin mengelola semua agenda; guru hanya agenda kelasnya (hak ubah/hapus per item: a.milik_saya). */
const isAgendaPengelola = () => !!(AppState.user && (AppState.user.peran === 'admin' || AppState.user.peran === 'guru'));

/* Agenda dimuat SATU TAHUN AJARAN (Juli–Juni) sekali jalan; pindah bulan murni lokal (tanpa loading). */
const agTahunKey = bulan => { const [y, m] = bulan.split('-').map(Number); return String(m >= 7 ? y : y - 1); };
const agTahunRentang = bulan => { const t = Number(agTahunKey(bulan)); return { dari: `${t}-07-01`, sampai: `${t + 1}-06-30` }; };
const agKelolaAktif = () => !!(AppState.agendaKelola && isAgendaPengelola());
function agPakai(bulan) {
  const d = AppState.agendaData;
  return d && d.tahun === agTahunKey(bulan) && !!d.kelola === agKelolaAktif() ? d : null;
}

async function loadAgenda(silent = false) {
  if (!AppState.token) return null;
  const bulan = AppState.agendaBulan, kel = agKelolaAktif(), tahun = agTahunKey(bulan), r = agTahunRentang(bulan);
  const ada = agPakai(bulan);
  const res = await ApiClient.post('get_agenda', { dari: r.dari, sampai: r.sampai, kelola: kel, since: (ada && ada.v) || '' });
  if (agTahunKey(AppState.agendaBulan) !== tahun || kel !== agKelolaAktif()) return res;   // pengguna sudah pindah tahun ajaran / mode
  if (res && res.ok && res.notModified && ada) {
    AppState.loadErr.agenda = false;
    if (!silent && AppState.activeTab === 'agenda') renderApp();
  } else if (res && res.ok) {
    res.tahun = tahun; res.kelola = kel;
    AppState.agendaData = res; AppState.loadErr.agenda = false;
    if (tahun === agTahunKey(currentMonthIso()) && !kel) CacheStore.set('agenda', res);
    if ((!silent || !ada) && AppState.activeTab === 'agenda') renderApp();
  } else if (!ada) {
    AppState.loadErr.agenda = true;
    if (AppState.activeTab === 'agenda') renderApp();
  }
  return res;
}

function agendaPatch() {
  const el = document.getElementById('sis-agenda-body');
  if (el && AppState.activeTab === 'agenda') el.innerHTML = renderAgendaBodyHtml();
  else renderApp();
}
function agendaGeser(n) {
  AppState.agendaBulan = n === 0 ? currentMonthIso() : bulanGeser(AppState.agendaBulan, n);
  AppState.agendaSel = '';
  const ada = agPakai(AppState.agendaBulan);
  if (!ada) { AppState.agendaData = null; AppState.loadErr.agenda = false; }
  agendaPatch();
  if (!ada) loadAgenda(false);
}
function agendaPilih(iso) { AppState.agendaSel = iso; agendaPatch(); }
function agendaKategoriSet(k) { AppState.agendaKategori = AppState.agendaKategori === k ? '' : k; agendaPatch(); }
function agendaToggleKelola() { AppState.agendaKelola = !AppState.agendaKelola; AppState.agendaData = null; agendaPatch(); loadAgenda(false); }

function agendaKartu(a, today, opsi = {}) {
  const m = agMeta(a.kategori);
  const lbl = agLabelHari(a, today);
  const jam = agJam(a);
  const multiDay = a.tanggal_selesai && a.tanggal_selesai !== a.tanggal_mulai;
  const clsWrap = opsi.flat
    ? 'sis-list-row items-center gap-3'
    : `w-full text-left flex items-stretch gap-3 p-3 rounded-2xl border ${a.tampil ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50'} hover:border-brand-300 transition`;
  return `
    <button type="button" onclick="openAgendaDetail(${ja(a.id_agenda)})" class="${clsWrap}">
      <div class="w-11 shrink-0 rounded-xl border ${m.cls} flex flex-col items-center justify-center py-1.5">
        <span class="text-base font-extrabold leading-none">${esc(String(Number(a.tanggal_mulai.slice(8, 10))))}</span>
        <span class="text-[10px] font-bold uppercase mt-0.5">${esc(BULAN_PENDEK[Number(a.tanggal_mulai.slice(5, 7)) - 1])}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-2">
          <div class="text-sm font-bold text-slate-900 leading-snug line-clamp-2">${esc(a.judul)}</div>
          ${opsi.tanpaLabel || lbl === 'Selesai' ? '' : `<span class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${lbl === 'Hari ini' || lbl === 'Berlangsung' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600'}">${esc(lbl)}</span>`}
        </div>
        <div class="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          ${(!opsi.flat || multiDay) ? `<span class="inline-flex items-center gap-1"><i class="ph ph-calendar-blank"></i>${esc(agRentang(a))}</span>` : ''}
          ${jam ? `<span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(jam)}</span>` : ''}
          ${a.tempat ? `<span class="inline-flex items-center gap-1"><i class="ph ph-map-pin"></i>${esc(a.tempat)}</span>` : ''}
          ${opsi.flat ? `<span class="font-semibold text-slate-600">${esc(a.kategori)}</span>` : ''}
          ${a.target_kelas && !['SEMUA','ALL'].includes(String(a.target_kelas).toUpperCase()) ? `<span class="font-semibold text-slate-500">· Kls ${esc(agKelas(a))}</span>` : ''}
          ${a.tampil ? '' : '<span class="font-bold text-slate-500">· Disembunyikan</span>'}
        </div>
        ${opsi.flat ? '' : `<div class="mt-1.5 flex flex-wrap items-center gap-1.5"><span class="text-[11px] font-bold px-2 py-0.5 rounded-full border ${m.cls}">${esc(a.kategori)}</span></div>`}
      </div>
    </button>`;
}

/** Kartu "Agenda Berikutnya" di beranda (deduplikasi judul berurutan; agenda libur tetap tampil 1 kartu). */
function renderAgendaTerdekat() {
  const raw = (AppState.beranda && AppState.beranda.agenda_terdekat) || [];
  const today = hariIniServer();

  // Gabungkan entri dengan judul & kategori sama (mis. Libur 21, 22, 23 Des)
  const seen = new Map();
  const uniq = [];
  for (const a of raw) {
    const j = String(a.judul || '').trim();
    if (!j) continue;
    const key = j.toLowerCase() + '|' + String(a.kategori || '');
    if (seen.has(key)) {
      const prev = seen.get(key);
      if (a.tanggal_mulai && a.tanggal_mulai < prev.tanggal_mulai) prev.tanggal_mulai = a.tanggal_mulai;
      if (a.tanggal_selesai && a.tanggal_selesai > prev.tanggal_selesai) prev.tanggal_selesai = a.tanggal_selesai;
    } else {
      const copy = Object.assign({}, a);
      seen.set(key, copy);
      uniq.push(copy);
    }
  }
  const tampil = uniq.slice(0, 2);
  const pesanKosong = 'Belum ada agenda terdekat.';
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-1">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-cal', 18)}</span><span>Agenda Berikutnya</span></h3>
        <button type="button" onclick="switchTab('agenda')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Lihat Semua →</button>
      </div>
      ${tampil.length
        ? `<div class="sis-list-card">${tampil.map(a => agendaKartu(a, today, { flat: true })).join('')}</div>`
        : `<div class="sis-list-card flex items-center gap-2.5 px-4 py-3 text-xs text-slate-500">
            <i class="ph ph-calendar-blank text-slate-400 text-base shrink-0"></i>
            <span class="truncate">${pesanKosong}</span>
          </div>`}
    </section>`;
}

function renderLiburBanner() {
  const l = AppState.beranda && AppState.beranda.libur_hari_ini;
  if (!l) return '';
  return `
    <div class="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0"><i class="ph-fill ph-sun-horizon text-xl"></i></div>
      <div class="min-w-0"><div class="text-sm font-bold text-rose-900">Hari ini libur</div><div class="text-xs text-rose-800 line-clamp-2">${esc(l)}</div></div>
    </div>`;
}

function renderAgendaBodyHtml() {
  const bulan = AppState.agendaBulan;
  const [y, m] = bulan.split('-').map(Number);
  const d = agPakai(bulan);
  const today = hariIniServer();
  const adm = isAgendaPengelola();
  const kat = AppState.agendaKategori;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const awalBln = `${bulan}-01`, akhirBln = `${bulan}-${String(dim).padStart(2, '0')}`;
  const allSheetMonth = d ? d.items.filter(a => a.tanggal_mulai <= akhirBln && a.tanggal_selesai >= awalBln) : [];
  const autoPasaran = [];
  for (let day = 1; day <= dim; day++) {
    const iso = `${bulan}-${String(day).padStart(2, '0')}`;
    const evAuto = typeof getAgendaPasaran === 'function' ? getAgendaPasaran(iso) : null;
    if (evAuto && (!kat || evAuto.kategori === kat)) autoPasaran.push(evAuto);
    const isLiburTgl = allSheetMonth.some(s => s.kategori === 'Libur' && s.tanggal_mulai <= iso && s.tanggal_selesai >= iso);
    if (!isLiburTgl && typeof getAgendaSeragamTanggal === 'function') {
      const evSer = getAgendaSeragamTanggal(iso);
      if (evSer && (!kat || evSer.kategori === kat)) autoPasaran.push(evSer);
    }
  }
  const sheetItems = allSheetMonth.filter(a => !kat || a.kategori === kat);
  const items = sheetItems.concat(autoPasaran.filter(a => !sheetItems.some(s => {
    if (!(s.tanggal_mulai <= a.tanggal_mulai && s.tanggal_selesai >= a.tanggal_mulai)) return false;
    if (a.id_agenda.startsWith('auto-kamis-pon-')) return /pakaian adat|kebaya|kamis pon/i.test(s.judul || '');
    if (a.id_agenda.startsWith('auto-korpri-')) return /korpri/i.test(s.judul || '');
    if (a.id_agenda.startsWith('auto-pgri-')) return /pgri/i.test(s.judul || '');
    return /pengajian|ahad pahing/i.test(s.judul || '');
  })));
  const startDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const sel = AppState.agendaSel && AppState.agendaSel.startsWith(bulan) ? AppState.agendaSel : (today.startsWith(bulan) ? today : `${bulan}-01`);
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div></div>');
  for (let day = 1; day <= dim; day++) {
    const iso = `${bulan}-${String(day).padStart(2, '0')}`;
    const ev = items.filter(a => a.tanggal_mulai <= iso && a.tanggal_selesai >= iso);
    const libur = ev.some(a => a.kategori === 'Libur');
    const dow = (startDow + day - 1) % 7;
    const isSel = iso === sel, isToday = iso === today;
    const dots = Array.from(new Set(ev.map(a => a.kategori))).slice(0, 3).map(k => `<i class="w-2 h-2 rounded-full ${isSel ? 'bg-white' : agMeta(k).dot}"></i>`).join('');
    cells.push(`
      <button type="button" onclick="agendaPilih('${iso}')" data-nobusy aria-label="${esc(formatTanggalId(iso))}${ev.length ? ', ' + ev.length + ' agenda' : ''}"
        class="h-11 sm:h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 text-sm font-bold transition ${isSel ? 'bg-brand-700 text-white' : libur ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' : dow === 6 ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-800 hover:bg-slate-100'} ${isToday && !isSel ? 'ring-2 ring-brand-600' : ''}">
        <span>${day}</span><span class="flex gap-0.5 h-2">${dots}</span>
      </button>`);
  }
  const hariTerpilih = items.filter(a => a.tanggal_mulai <= sel && a.tanggal_selesai >= sel);

  return `
    <div class="sis-ag-split">
      <div class="bg-white rounded-3xl border border-slate-200 p-3 sm:p-4 shadow-sm">
        <div class="flex items-center justify-between mb-2.5">
          <button type="button" onclick="agendaGeser(-1)" data-nobusy aria-label="Bulan sebelumnya" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
          <button type="button" onclick="agendaGeser(0)" data-nobusy class="text-sm font-extrabold text-slate-900 px-3 py-1.5 rounded-xl hover:bg-slate-100">${esc(BULAN_PANJANG[m - 1])} ${y}</button>
          <button type="button" onclick="agendaGeser(1)" data-nobusy aria-label="Bulan berikutnya" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center text-[11px] sm:text-[11px] font-bold text-slate-400 mb-1">
          ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(h => `<div>${h}</div>`).join('')}
        </div>
        ${!d && AppState.loadErr.agenda
          ? Skel.fail('agendaGeser(0)', 'Agenda belum dapat dimuat.')
          : `<div class="grid grid-cols-7 gap-1"${d ? '' : ' aria-busy="true"'}>${cells.join('')}</div>`}
      </div>

      <section class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <h3 class="text-sm font-bold text-slate-900 mb-2.5">${esc(namaHariIni(sel))}, ${esc(formatTanggalId(sel))}</h3>
        ${!d ? (AppState.loadErr.agenda ? '' : `<div class="space-y-2" role="status" aria-label="Memuat agenda"><div class="skel h-16 rounded-2xl"></div></div>`)
          : (hariTerpilih.length ? `<div class="space-y-2">${hariTerpilih.map(a => agendaKartu(a, today, { tanpaLabel: true })).join('')}</div>` : '<div class="text-xs text-slate-500 py-6 text-center">Tidak ada agenda pada tanggal ini.</div>')}
      </section>
    </div>

    <div class="flex items-center">
      <label class="sis-filter-wrap">
        <span class="w-2 h-2 rounded-full ${kat ? agMeta(kat).dot : 'bg-slate-400'} mr-2 shrink-0"></span>
        <span class="sis-filter-label">Kategori:</span>
        <select aria-label="Filter kategori agenda" class="sis-filter-select"
          onchange="agendaKategoriSet(this.value)">
          <option value="" ${!kat ? 'selected' : ''}>Semua</option>
          ${AGENDA_KATEGORI.map(k => `<option value="${esc(k)}" ${kat === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
        </select>
        <i class="ph-bold ph-caret-down sis-filter-caret"></i>
      </label>
    </div>

    ${d ? `
    <section class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
      <div class="flex flex-wrap items-center justify-between mb-2.5 gap-2">
        <h3 class="text-sm font-bold text-slate-900">Semua agenda ${esc(BULAN_PANJANG[m - 1])} <span class="text-slate-400 font-semibold">(${agendaGroupBerurutan(items).length})</span></h3>
        ${adm ? `<button type="button" onclick="agendaToggleKelola()" data-nobusy class="text-[11px] font-bold ${AppState.agendaKelola ? 'text-brand-700' : 'text-slate-500'} no-underline hover:opacity-80 transition-opacity">${AppState.agendaKelola ? '✓ ' : ''}Tampilkan yang disembunyikan</button>` : ''}
      </div>
      ${items.length ? `<div class="divide-y divide-slate-100 -mx-4">${agendaGroupBerurutan(items).map(a => agendaKartu(a, today, { flat: true })).join('')}</div>` : '<div class="text-xs text-slate-500 py-3 text-center">Belum ada agenda bulan ini.</div>'}
      ${d.total > d.items.length ? `<div class="text-[11px] text-slate-500 mt-2 text-center">Tidak semua agenda tahun ajaran termuat (${d.items.length} dari ${d.total}).</div>` : ''}
    </section>` : ''}`;
}

function renderAgendaView() {
  const adm = isAgendaPengelola();
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('agenda')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Agenda Sekolah</h2>
            <p class="text-xs text-slate-500">${adm && !isAdminUser() ? 'Kegiatan, ulangan harian, dan jadwal penting untuk kelas Anda.' : 'Kegiatan, ujian, rapat, lomba, dan hari libur sekolah.'}</p>
          </div>
        </div>
        ${adm ? `<button type="button" onclick="openAgendaForm()" class="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-plus"></i><span>Tambah</span></button>` : ''}
      </div>
      <div id="sis-agenda-body" class="space-y-4">
        ${renderAgendaBodyHtml()}
      </div>
    </div>`;
}

function openAgendaDetail(id) {
  const a = findAgenda(id);
  if (!a) return;
  const m = agMeta(a.kategori), jam = agJam(a), adm = isAgendaPengelola() && !!a.milik_saya;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${m.cls}"><i class="ph-fill ${m.icon}"></i>${esc(a.kategori)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-2 break-words">${esc(a.judul)}</h3>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 space-y-2.5 text-sm text-slate-700">
        <div class="flex items-start gap-2.5"><i class="ph-fill ph-calendar-blank text-brand-700 mt-0.5"></i><span>${esc(agRentang(a))}</span></div>
        ${jam ? `<div class="flex items-start gap-2.5"><i class="ph-fill ph-clock text-brand-700 mt-0.5"></i><span>${esc(jam)}</span></div>` : ''}
        ${a.tempat ? `<div class="flex items-start gap-2.5"><i class="ph-fill ph-map-pin text-brand-700 mt-0.5"></i><span>${esc(a.tempat)}</span></div>` : ''}
        <div class="flex items-start gap-2.5"><i class="ph-fill ph-users-three text-brand-700 mt-0.5"></i><span>${a.target_kelas && !['SEMUA','ALL'].includes(String(a.target_kelas).toUpperCase()) ? 'Kelas ' + esc(agKelas(a)) : 'Seluruh sekolah'}</span></div>
      </div>
      ${a.keterangan ? `<p class="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">${esc(a.keterangan)}</p>` : ''}
      <div class="flex justify-end gap-2 pt-5">
        ${adm ? `<button type="button" onclick="agendaHapus(${ja(a.id_agenda)})" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-50 text-rose-700 border border-rose-200">Hapus</button>
        <button type="button" onclick="closeModal(); openAgendaForm(${ja(a.id_agenda)})" class="px-4 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Ubah</button>`
        : `<button type="button" onclick="closeModal()" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Tutup</button>`}
      </div>
    </div>`, 'max-w-md');
}

function agendaHapus(id) {
  closeModal();
  openConfirmModal({
    title: 'Hapus agenda?', message: 'Agenda akan dihapus permanen dari kalender sekolah.', confirmLabel: 'Ya, Hapus', danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_agenda', { id_agenda: id });
      if (res && res.ok) { showToast('Agenda dihapus.', 'success'); loadAgenda(false); refreshBeranda(true); }
      else { showToast((res && res.message) || 'Gagal menghapus agenda.', 'error'); throw new Error('gagal'); }
    }
  });
}

function jamSelect(name, val) {
  const [h, mi] = /^\d{2}:\d{2}$/.test(val || '') ? val.split(':') : ['', ''];
  const hs = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const ms = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  if (mi && !ms.includes(mi)) { ms.push(mi); ms.sort(); }
  const opt = (arr, cur) => `<option value="">--</option>` + arr.map(x => `<option value="${x}" ${x === cur ? 'selected' : ''}>${x}</option>`).join('');
  return `<div class="flex items-center gap-1.5">
    <select name="${name}_h" aria-label="Jam" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${opt(hs, h)}</select>
    <span class="font-bold text-slate-400">:</span>
    <select name="${name}_m" aria-label="Menit" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${opt(ms, mi)}</select>
  </div>`;
}

/* Chip kelas (centang banyak). Admin punya chip "Seluruh sekolah" yang saling meniadakan dengan chip kelas. */
function agendaKelasChips(classes, cur) {
  const target = cur ? String(cur.target_kelas || 'SEMUA').toUpperCase() : '';
  const dipilih = target ? target.split(',').map(x => x.trim()).filter(Boolean) : [];
  const semua = dipilih.includes('SEMUA') || dipilih.includes('ALL') || (!cur && isAdminUser());
  const kls = classes.filter(k => k !== 'SEMUA');
  const awal = !cur && !isAdminUser() && kls.length === 1 ? [kls[0]] : dipilih;
  const daftar = kls.slice(); awal.forEach(k => { if (k !== 'SEMUA' && k !== 'ALL' && !daftar.includes(k)) daftar.push(k); });
  const chip = (val, label, on, grup) => `<label class="cursor-pointer select-none"><input type="checkbox" name="${grup}" value="${esc(val)}" ${on ? 'checked' : ''} onchange="agendaKelasToggle(this)" class="sr-only peer" />
    <span class="inline-flex items-center justify-center min-h-[36px] min-w-[44px] px-3 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-600 transition peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500">${esc(label)}</span></label>`;
  return (isAdminUser() ? chip('SEMUA', 'Seluruh sekolah', semua, 'kelas_semua') : '') +
    daftar.map(k => chip(k, k, !semua && awal.includes(k), 'kelas_pilih')).join('');
}
function agendaKelasToggle(el) {
  const box = document.getElementById('ag-kelas'); if (!box) return;
  if (el.name === 'kelas_semua' && el.checked) box.querySelectorAll('input[name=kelas_pilih]').forEach(i => { i.checked = false; });
  if (el.name === 'kelas_pilih' && el.checked) box.querySelectorAll('input[name=kelas_semua]').forEach(i => { i.checked = false; });
}
function agendaKelasNilai() {
  const box = document.getElementById('ag-kelas'); if (!box) return '';
  if (box.querySelector('input[name=kelas_semua]:checked')) return 'SEMUA';
  return [...box.querySelectorAll('input[name=kelas_pilih]:checked')].map(i => i.value).join(',');
}

function openAgendaForm(id) {
  const cur = id ? findAgenda(id) : null;
  if (id && !cur) return;
  const classes = isAdminUser() ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  const v = (k) => esc(cur ? cur[k] || '' : '');
  const mulai = cur ? cur.tanggal_mulai : (AppState.agendaSel || hariIniServer());
  const selesai = cur && cur.tanggal_selesai !== cur.tanggal_mulai ? cur.tanggal_selesai : '';
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      ${modalHeader(`${cur ? 'Ubah Agenda' : 'Tambah Agenda'}`)}
      <form id="form-agenda" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul</label>
          <input type="text" name="judul" required minlength="3" maxlength="150" value="${v('judul')}" placeholder="Contoh: Penilaian Akhir Semester" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
          <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${AGENDA_KATEGORI.map(k => `<option value="${k}" ${(cur ? cur.kategori : 'Kegiatan') === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk kelas <span class="font-normal text-slate-400">(boleh lebih dari satu)</span></label>
          <div id="ag-kelas" class="flex flex-wrap gap-1.5">${agendaKelasChips(classes, cur)}</div>
          ${isAdminUser() ? '' : '<p class="text-[11px] text-slate-500 mt-1.5">Agenda hanya tampil bagi orang tua dan siswa kelas yang dipilih.</p>'}
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Mulai</label>
            <input type="date" name="tanggal_mulai" required value="${esc(mulai)}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Selesai <span class="font-normal text-slate-400">(opsional)</span></label>
            <input type="date" name="tanggal_selesai" value="${esc(selesai)}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold text-slate-700 mb-1">Jam Mulai</label>${jamSelect('jam_mulai', cur ? cur.jam_mulai : '')}</div>
          <div><label class="block text-xs font-semibold text-slate-700 mb-1">Jam Selesai</label>${jamSelect('jam_selesai', cur ? cur.jam_selesai : '')}</div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tempat <span class="font-normal text-slate-400">(opsional)</span></label>
          <input type="text" name="tempat" maxlength="100" value="${v('tempat')}" placeholder="Contoh: Aula sekolah" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan <span class="font-normal text-slate-400">(opsional)</span></label>
          <textarea name="keterangan" rows="3" maxlength="1000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${v('keterangan')}</textarea>
        </div>
        ${cur
          ? `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="tampil" ${cur.tampil ? 'checked' : ''} class="rounded text-brand-700" /><span>Tampilkan ke orang tua & guru</span></label>`
          : `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="kirim_notif" class="rounded text-brand-700" /><span>Kirim notifikasi ke orang tua</span></label>`}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-agenda" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${cur ? 'Simpan Perubahan' : 'Simpan Agenda'}</button>
        </div>
      </form>
    </div>`, 'max-w-lg');

  document.getElementById('form-agenda').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const jam = (n) => { const h = fd.get(n + '_h'), mi = fd.get(n + '_m'); return h ? `${h}:${mi || '00'}` : ''; };
    const body = {
      judul: fd.get('judul'), kategori: fd.get('kategori'), target_kelas: agendaKelasNilai(),
      tanggal_mulai: fd.get('tanggal_mulai'), tanggal_selesai: fd.get('tanggal_selesai') || '',
      jam_mulai: jam('jam_mulai'), jam_selesai: jam('jam_selesai'),
      tempat: fd.get('tempat'), keterangan: fd.get('keterangan')
    };
    if (!body.target_kelas) { showToast('Pilih minimal satu kelas.', 'warning'); return; }
    if (body.tanggal_selesai && body.tanggal_selesai < body.tanggal_mulai) { showToast('Tanggal selesai tidak boleh sebelum tanggal mulai.', 'warning'); return; }
    if (body.jam_selesai && !body.jam_mulai) { showToast('Isi jam mulai bila jam selesai diisi.', 'warning'); return; }
    const btn = document.getElementById('btn-save-agenda');
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    const res = cur
      ? await ApiClient.post('edit_agenda', Object.assign({ id_agenda: cur.id_agenda, tampil: Boolean(fd.get('tampil')) }, body))
      : await ApiClient.post('tambah_agenda', Object.assign(body, { kirim_notif: Boolean(fd.get('kirim_notif')) }));
    if (res && res.ok) {
      closeModal(); showToast(cur ? 'Agenda diperbarui.' : 'Agenda disimpan.', 'success');
      AppState.agendaBulan = body.tanggal_mulai.slice(0, 7); AppState.agendaSel = body.tanggal_mulai;
      if (!agPakai(AppState.agendaBulan)) AppState.agendaData = null;
      if (AppState.activeTab === 'agenda') renderApp();
      await loadAgenda(false); refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan agenda.', 'error');
      btn.disabled = false; btn.textContent = cur ? 'Simpan Perubahan' : 'Simpan Agenda';
    }
  };
}

function agendaGroupBerurutan(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const nextDay = (ymd) => {
    const d = new Date(ymd + 'T12:00:00');
    if (isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  const out = [];
  for (const raw of list) {
    const a = { ...raw };
    const prev = out[out.length - 1];
    if (prev && prev.judul === a.judul && prev.kategori === a.kategori && prev.tampil === a.tampil && !a.jam_mulai && !prev.jam_mulai) {
      const prevEnd = prev.tanggal_selesai || prev.tanggal_mulai;
      if (a.tanggal_mulai === nextDay(prevEnd) || a.tanggal_mulai <= prevEnd) {
        const aEnd = a.tanggal_selesai || a.tanggal_mulai;
        if (aEnd > prevEnd) prev.tanggal_selesai = aEnd;
        continue;
      }
    }
    out.push(a);
  }
  return out;
}

'use strict';

/* ======================= BIODATA ANANDA (ORANG TUA) ======================= */
const BIO_LABEL = {
  nama_panggilan: 'Nama panggilan', nama_ayah: 'Nama ayah', nama_ibu: 'Nama ibu', nama_wali: 'Nama wali',
  no_hp_wali: 'No. HP / WhatsApp wali', no_hp_cadangan: 'No. HP cadangan', alamat: 'Alamat', dusun: 'Dusun / Padukuhan', rt_rw: 'RT/RW',
  golongan_darah: 'Golongan darah', alergi_penyakit: 'Alergi / riwayat penyakit', darurat_nama: 'Nama kontak darurat',
  darurat_hubungan: 'Hubungan', darurat_hp: 'No. HP kontak darurat', catatan_darurat: 'Catatan darurat'
};
const BIO_GRUP = [
  ['Ananda', 'ph-smiley', ['nama_panggilan']],
  ['Orang tua / wali', 'ph-users', ['nama_ayah', 'nama_ibu', 'nama_wali', 'no_hp_wali', 'no_hp_cadangan']],
  ['Alamat', 'ph-house-line', ['alamat', 'dusun', 'rt_rw']],
  ['Kesehatan', 'ph-heartbeat', ['golongan_darah', 'alergi_penyakit']],
  ['Kontak darurat', 'ph-phone-call', ['darurat_nama', 'darurat_hubungan', 'darurat_hp', 'catatan_darurat']]
];
const BIO_IDENT = [['nama_siswa', 'Nama lengkap'], ['nisn', 'NISN'], ['nis', 'NIS'], ['jenis_kelamin', 'Jenis kelamin'], ['tempat_lahir', 'Tempat lahir'], ['tanggal_lahir', 'Tanggal lahir'], ['agama', 'Agama']];
const BIO_MAX = { nama_panggilan: 40, dusun: 60, rt_rw: 20, darurat_hubungan: 40, alamat: 300, alergi_penyakit: 300, catatan_darurat: 300 };
const BIO_TEXTAREA = ['alamat', 'alergi_penyakit', 'catatan_darurat'];
const BIO_PHONE = ['no_hp_wali', 'no_hp_cadangan', 'darurat_hp'];
const GOL_DARAH = ['A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const KOREKSI_STATUS = {
  BARU: ['Menunggu', 'bg-amber-50 text-amber-700 border-amber-200'],
  DITERAPKAN: ['Diterapkan', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  SELESAI: ['Selesai', 'bg-sky-50 text-sky-700 border-sky-200'],
  DITOLAK: ['Ditolak', 'bg-rose-50 text-rose-700 border-rose-200']
};

function setAnakSub(id) {
  AppState.anakSubTab = id;
  if (id === 'presensi') {
    const _sid = AppState.selectedChildId || ((AppState.beranda && AppState.beranda.daftar_anak && AppState.beranda.daftar_anak[0] && AppState.beranda.daftar_anak[0].id_siswa) || '');
    const _bln = AppState.presensiAnakBulan || currentMonthIso();
    const _hasCur = AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === _sid && AppState.presensiAnakData.bulan === _bln;
    if (!_hasCur) AppState.presensiAnakLoading = true;
  }
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  if (id === 'presensi') loadRiwayatPresensiAnak(false);
  if (id === 'biodata') loadBiodata(false);
}

async function loadBiodata(silent = false) {
  if (!AppState.token || isStaff()) return null;
  const first = !AppState.biodataData;
  const res = await ApiClient.post('get_biodata_anak', { since: (AppState.biodataData && AppState.biodataData.v) || '' });
  const aktif = () => AppState.activeTab === 'anak' && AppState.anakSubTab === 'biodata';
  if (res && res.ok) {
    if (!res.notModified) { AppState.biodataData = res; CacheStore.set('biodata', res); }
    AppState.biodataErr = false;
    if ((!silent || first) && aktif()) renderApp();
  } else if (first) {
    AppState.biodataErr = true;
    if (aktif()) renderApp();
  }
  return res;
}

function bioNilai(k, v) {
  if (!v) return '<span class="text-slate-400">Belum diisi</span>';
  if (k === 'jenis_kelamin') return v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : esc(v);
  if (k === 'tanggal_lahir') return esc(formatTanggalId(v));
  return esc(v);
}

function bioField(a, k) {
  const val = a[k] || '';
  const base = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm';
  let input;
  if (k === 'golongan_darah') {
    input = `<select name="${k}" class="${base} bg-white"><option value="">Belum tahu</option>${GOL_DARAH.map(g => `<option value="${g}" ${g === val ? 'selected' : ''}>${g}</option>`).join('')}</select>`;
  } else if (BIO_TEXTAREA.includes(k)) {
    input = `<textarea name="${k}" rows="2" maxlength="${BIO_MAX[k] || 300}" class="${base}">${esc(val)}</textarea>`;
  } else {
    input = `<input type="${BIO_PHONE.includes(k) ? 'tel' : 'text'}" ${BIO_PHONE.includes(k) ? 'inputmode="tel" placeholder="08..."' : ''} name="${k}" maxlength="${BIO_MAX[k] || 120}" value="${esc(val)}" class="${base}" />`;
  }
  return `<div><label class="block text-xs font-semibold text-slate-700 mb-1">${esc(BIO_LABEL[k])}</label>${input}</div>`;
}

function renderBiodataPanel(activeAnak) {
  const bd = AppState.biodataData;
  if (!bd) return AppState.biodataErr ? Skel.fail("AppState.biodataErr=false; renderApp(); loadBiodata(false)", 'Biodata belum dapat dimuat.') : Skel.page(2, 'Memuat biodata');
  const a = (bd.anak || []).find(x => x.id_siswa === activeAnak.id_siswa);
  if (!a) return `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Biodata ananda belum tersedia. Hubungi operator sekolah.</div>`;
  const edit = a.bisa_ubah;
  const sid = a.id_siswa;
  const menunggu = new Set((a.koreksi || []).filter(k => k.status === 'BARU').map(k => k.kolom));
  const pct = Math.max(0, Math.min(100, Number(a.kelengkapan) || 0));
  const card = (judul, icon, inner) => `
    <section class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3"><i class="ph-fill ${icon} text-brand-700 text-lg"></i><span>${judul}</span></h3>${inner}
    </section>`;
  return `
    <div class="space-y-4 sis-safe-pb">
      <section class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm font-extrabold text-slate-900 truncate">${esc(a.nama_siswa)}</div>
            <div class="text-[11px] text-slate-500">Kelas ${esc(a.kelas)}${a.no_absen ? ' • Absen #' + esc(a.no_absen) : ''}</div>
          </div>
          <div class="text-right shrink-0"><div class="text-lg font-extrabold text-brand-700 leading-none">${pct}%</div><div class="text-[11px] text-slate-500">Kelengkapan</div></div>
        </div>
        <div class="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden"><div class="h-full rounded-full bg-brand-600" style="width:${pct}%"></div></div>
        ${a.diperbarui ? `<div class="text-[11px] text-slate-500 mt-2">Diperbarui ${esc(a.diperbarui)}${a.diperbarui_oleh ? ' • ' + esc(a.diperbarui_oleh) : ''}</div>` : ''}
        ${edit && pct < 100 ? '<div class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-3">Mohon lengkapi data di bawah agar sekolah mudah menghubungi Bapak/Ibu.</div>' : ''}
      </section>

      ${card('Identitas Resmi', 'ph-identification-card', `
        <div class="divide-y divide-slate-100">
          ${BIO_IDENT.map(([k, l]) => `
            <div class="py-2.5 flex items-center gap-3">
              <div class="min-w-0 flex-1"><div class="text-[11px] text-slate-500">${l}</div><div class="text-sm font-semibold text-slate-900 break-words">${bioNilai(k, a[k])}</div></div>
              ${edit ? (menunggu.has(k)
                ? '<span class="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">Menunggu</span>'
                : `<button type="button" onclick="openKoreksiModal(${ja(sid)}, '${k}')" data-nobusy class="sis-chip shrink-0 !h-8 !min-h-[32px] !px-2.5 !text-[11px] !text-brand-700 !border-brand-200 !bg-brand-50/60">Koreksi</button>`) : ''}
            </div>`).join('')}
        </div>
        ${edit ? '<p class="text-[11px] text-slate-500 mt-2">Identitas resmi tidak dapat diubah langsung. Ketuk <b>Koreksi</b> bila ada yang kurang tepat; pengajuan dikirim ke wali kelas.</p>' : ''}`)}

      ${(a.koreksi || []).length ? card('Pengajuan Koreksi', 'ph-pencil-simple-line', `
        <div class="space-y-2">
          ${a.koreksi.map(k => { const st = KOREKSI_STATUS[k.status] || KOREKSI_STATUS.BARU; return `
            <div class="p-3 rounded-2xl border border-slate-200">
              <div class="flex items-start justify-between gap-2">
                <div class="text-xs font-bold text-slate-900">${esc(k.label)}</div>
                <span class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
              </div>
              <div class="text-[11px] text-slate-600 mt-1 break-words">${esc(k.nilai_lama || '-')} → <b>${esc(k.nilai_usulan)}</b></div>
              ${k.catatan_staf ? `<div class="text-[11px] mt-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 text-slate-700 break-words">Catatan sekolah: ${esc(k.catatan_staf)}</div>` : ''}
              <div class="text-[11px] text-slate-400 mt-1">${esc(k.waktu)}</div>
            </div>`; }).join('')}
        </div>`) : ''}

      ${edit ? `
      <form id="form-biodata-${esc(sid)}" data-keep oninput="this.dataset.dirty='1'" onsubmit="simpanBiodata(event, ${ja(sid)})" class="space-y-4">
        ${BIO_GRUP.map(([judul, icon, ks]) => card(judul, icon, `<div class="space-y-3">${ks.map(k => bioField(a, k)).join('')}</div>`)).join('')}
        <button type="submit" class="w-full min-h-[46px] py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan Biodata</button>
      </form>`
      : BIO_GRUP.map(([judul, icon, ks]) => card(judul, icon, `
        <div class="divide-y divide-slate-100">${ks.map(k => `<div class="py-2.5"><div class="text-[11px] text-slate-500">${esc(BIO_LABEL[k])}</div><div class="text-sm font-semibold text-slate-900 break-words">${bioNilai(k, a[k])}</div></div>`).join('')}</div>`)).join('')}
    </div>`;
}

async function simpanBiodata(e, sid) {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector('button[type=submit]');
  const body = { id_siswa: sid };
  Object.keys(BIO_LABEL).forEach(k => { const el = f.elements[k]; if (el) body[k] = el.value; });
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  const res = await ApiClient.post('simpan_biodata_anak', body);
  if (res && res.ok) {
    f.dataset.dirty = '';
    showToast('Biodata ananda tersimpan.', 'success');
    await loadBiodata(false);
  } else {
    showToast((res && res.message) || 'Gagal menyimpan biodata.', 'error');
    btn.disabled = false; btn.textContent = 'Simpan Biodata';
  }
}

function openKoreksiModal(sid, kolom) {
  const bd = AppState.biodataData;
  const a = bd && (bd.anak || []).find(x => x.id_siswa === sid);
  if (!a) return;
  const label = (bd.kolom_koreksi && bd.kolom_koreksi[kolom]) || kolom;
  const lama = a[kolom] || '';
  const base = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm';
  let input;
  if (kolom === 'jenis_kelamin') input = `<select name="nilai_usulan" class="${base} bg-white"><option value="L" ${lama === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${lama === 'P' ? 'selected' : ''}>Perempuan</option></select>`;
  else if (kolom === 'agama') input = `<select name="nilai_usulan" class="${base} bg-white">${['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map(x => `<option value="${x}" ${x === lama ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  else if (kolom === 'tanggal_lahir') input = `<input type="date" name="nilai_usulan" required max="${esc(todayIso())}" value="${esc(lama)}" class="${base}" />`;
  else input = `<input type="text" name="nilai_usulan" required maxlength="${kolom === 'nisn' ? 10 : 120}" ${kolom === 'nisn' ? 'inputmode="numeric"' : ''} value="${esc(lama)}" class="${base}" />`;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      ${modalHeader(`Koreksi ${esc(label)}`)}
      <form id="form-koreksi" class="mt-4 space-y-3.5">
        <div class="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">Data saat ini: <b>${bioNilai(kolom, lama)}</b></div>
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Data yang benar</label>${input}</div>
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Catatan <span class="font-normal text-slate-400">(opsional)</span></label>
          <textarea name="catatan" rows="2" maxlength="300" placeholder="Contoh: sesuai akta kelahiran" class="${base}"></textarea></div>
        <p class="text-[11px] text-slate-500">Pengajuan akan diperiksa wali kelas dan admin. Anda mendapat pemberitahuan setelah diproses.</p>
        <div class="flex justify-end gap-2 pt-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-kirim-koreksi" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Kirim Pengajuan</button>
        </div>
      </form>
    </div>`, 'max-w-md');
  document.getElementById('form-koreksi').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const btn = document.getElementById('btn-kirim-koreksi');
    btn.disabled = true; btn.textContent = 'Mengirim...';
    const res = await ApiClient.post('ajukan_koreksi', { id_siswa: sid, kolom, nilai_usulan: fd.get('nilai_usulan'), catatan: fd.get('catatan') });
    if (res && res.ok) { closeModal(); showToast('Pengajuan koreksi terkirim ke sekolah.', 'success'); loadBiodata(false); }
    else { showToast((res && res.message) || 'Gagal mengirim pengajuan.', 'error'); btn.disabled = false; btn.textContent = 'Kirim Pengajuan'; }
  };
}

/* ======================= ANTREAN KOREKSI (GURU / ADMIN) ======================= */
async function loadKoreksi(silent = false) {
  if (!AppState.token || !isStaff()) return null;
  const filter = AppState.koreksiFilter;
  const first = !AppState.koreksiData;
  const res = await ApiClient.post('get_koreksi', { status: filter, since: (AppState.koreksiData && AppState.koreksiData.v) || '' });
  if (filter !== AppState.koreksiFilter) return res;
  const aktif = () => AppState.activeTab === 'operasional' && AppState.guruSubTab === 'koreksi';
  if (res && res.ok) {
    if (!res.notModified) AppState.koreksiData = res;
    const nPrev = AppState.koreksiMenunggu;
    AppState.koreksiMenunggu = res.menunggu != null ? res.menunggu : AppState.koreksiMenunggu;
    if ((!silent || first) && aktif()) renderApp();
    else if (nPrev !== AppState.koreksiMenunggu && ['beranda', 'operasional'].includes(AppState.activeTab)) renderApp();
  } else if (first && aktif()) { AppState.koreksiErr = true; renderApp(); }
  return res;
}

function koreksiFilterSet(f) { AppState.koreksiFilter = f; AppState.koreksiData = null; AppState.koreksiErr = false; renderApp(); loadKoreksi(false); }

function renderKoreksiPanel() {
  const d = AppState.koreksiData;
  const f = AppState.koreksiFilter;
  const segBtn = (val, label) => `<button type="button" onclick="koreksiFilterSet('${val}')" data-nobusy class="${f === val ? 'is-active' : ''}">${label}</button>`;
  let body;
  if (!d) body = AppState.koreksiErr ? Skel.fail('AppState.koreksiErr=false; renderApp(); loadKoreksi(false)', 'Antrean koreksi belum dapat dimuat.') : Skel.list(2);
  else if (!d.items.length) body = `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><i class="ph ph-check-circle text-4xl text-slate-300"></i><div class="text-sm font-bold text-slate-800 mt-2">${f ? 'Tidak ada pengajuan yang menunggu' : 'Belum ada pengajuan koreksi'}</div><p class="text-xs text-slate-500 mt-1">Pengajuan koreksi identitas dari orang tua akan muncul di sini.</p></div>`;
  else body = `<div class="sis-list-card">${d.items.map(k => {
    const st = KOREKSI_STATUS[k.status] || KOREKSI_STATUS.BARU;
    return `
      <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm font-bold text-slate-900 truncate">${esc(k.nama_siswa)}</div>
            <div class="text-[11px] text-slate-500">Kls ${esc(k.kelas)} • ${esc(k.nama_pengaju || 'orang tua')}</div>
          </div>
          <span class="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wide text-slate-500">${esc(k.label)}</div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="text-slate-500 line-through break-words">${esc(k.nilai_lama || '-')}</span>
            <i class="ph-bold ph-arrow-right text-slate-400 text-[11px]"></i>
            <span class="font-bold text-brand-800 break-words">${esc(k.nilai_usulan)}</span>
          </div>
        </div>
        ${k.catatan ? `<div class="text-[11px] text-slate-600 break-words">Catatan: ${esc(k.catatan)}</div>` : ''}
        ${k.status === 'BARU' ? `
          ${k.bisa_diterapkan ? '' : '<div class="text-[11px] text-amber-700">Nama lengkap bersumber dari Master_Siswa. Ubah di sana, lalu tekan “Tandai Selesai”.</div>'}
          <div class="grid ${k.bisa_diterapkan ? 'grid-cols-3' : 'grid-cols-2'} gap-2">
            ${k.bisa_diterapkan ? `<button type="button" onclick="koreksiTerapkan(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-brand-700 text-white text-xs font-bold">Terapkan</button>` : ''}
            <button type="button" onclick="koreksiSelesai(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Selesai</button>
            <button type="button" onclick="koreksiTolak(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">Tolak</button>
          </div>` : `<div class="text-[11px] text-slate-500">Diproses ${esc(k.ditangani_oleh || '-')} • ${esc(k.waktu_tangani || '')}${k.catatan_staf ? ' • ' + esc(k.catatan_staf) : ''}</div>`}
      </div>`; }).join('')}</div>`;
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="sis-seg w-full sm:w-auto">${segBtn('BARU', `Menunggu${AppState.koreksiMenunggu ? ' (' + AppState.koreksiMenunggu + ')' : ''}`)}${segBtn('', 'Semua')}</div>
      ${body}
    </div>`;
}

function koreksiCari(id) { return AppState.koreksiData && (AppState.koreksiData.items || []).find(x => x.id_koreksi === id); }
async function koreksiProses(id, aksi, catatan_staf) {
  const res = await ApiClient.post('proses_koreksi', { id_koreksi: id, aksi, catatan_staf: catatan_staf || '' });
  if (res && res.ok) {
    showToast(aksi === 'tolak' ? 'Pengajuan ditolak.' : aksi === 'terapkan' ? 'Koreksi diterapkan ke biodata.' : 'Pengajuan ditandai selesai.', 'success');
    AppState.koreksiData = null;
    await loadKoreksi(false);
    if (aksi === 'terapkan') { try { loadDaftarSiswa(true); } catch (_) {} }
    return true;
  }
  showToast((res && res.message) || 'Gagal memproses pengajuan.', 'error');
  if (res && res.error === 'conflict') { AppState.koreksiData = null; loadKoreksi(false); }
  return false;
}
function koreksiTerapkan(id) {
  const k = koreksiCari(id); if (!k) return;
  openConfirmModal({ title: 'Terapkan koreksi?', message: `${k.label} ${k.nama_siswa}: “${k.nilai_lama || '-'}” menjadi “${k.nilai_usulan}”. Biodata siswa akan diperbarui dan orang tua diberi tahu.`, confirmLabel: 'Ya, Terapkan',
    onConfirm: async () => { if (!(await koreksiProses(id, 'terapkan'))) throw new Error('gagal'); } });
}
function koreksiSelesai(id) {
  const k = koreksiCari(id); if (!k) return;
  openConfirmModal({ title: 'Tandai selesai?', message: `Pengajuan ${k.label} ${k.nama_siswa} ditandai sudah ditangani (tanpa mengubah biodata). Orang tua diberi tahu.`, confirmLabel: 'Ya, Selesai',
    onConfirm: async () => { if (!(await koreksiProses(id, 'selesai'))) throw new Error('gagal'); } });
}
function koreksiTolak(id) {
  const k = koreksiCari(id); if (!k) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <h3 class="text-base font-bold text-slate-900">Tolak pengajuan</h3>
      <p class="text-xs text-slate-500 mt-1">${esc(k.label)} • ${esc(k.nama_siswa)}</p>
      <form id="form-tolak" class="mt-4 space-y-3">
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Alasan penolakan</label>
          <textarea name="alasan" rows="3" required minlength="3" maxlength="300" placeholder="Contoh: data sudah sesuai dengan akta kelahiran" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea></div>
        <div class="flex justify-end gap-2 pt-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-tolak" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 text-white">Tolak</button>
        </div>
      </form>
    </div>`, 'max-w-md');
  document.getElementById('form-tolak').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-tolak'); btn.disabled = true;
    const ok = await koreksiProses(id, 'tolak', new FormData(e.target).get('alasan'));
    if (ok) closeModal(); else btn.disabled = false;
  };
}

/* ---- jaga isian formulir saat layar dirender ulang oleh sinkronisasi latar belakang ---- */
function snapForms() {
  const o = {};
  document.querySelectorAll('#app form[data-keep]').forEach(f => {
    if (!f.id || f.dataset.dirty !== '1') return;
    const v = {};
    Array.from(f.elements).forEach(el => { if (el.name && !['file', 'submit', 'button'].includes(el.type)) v[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
    const ae = document.activeElement;
    o[f.id] = { v, focus: ae && f.contains(ae) ? ae.name : '', pos: ae && ae.selectionStart != null ? ae.selectionStart : null };
  });
  return o;
}
function restoreForms(snap) {
  Object.keys(snap).forEach(id => {
    const f = document.getElementById(id); if (!f) return;
    Object.keys(snap[id].v).forEach(n => {
      const el = f.elements[n]; if (!el || el.length) return;
      if (el.type === 'checkbox') el.checked = snap[id].v[n]; else el.value = snap[id].v[n];
    });
    f.dataset.dirty = '1';
    const fe = snap[id].focus && f.elements[snap[id].focus];
    if (fe && fe.focus) { try { fe.focus({ preventScroll: true }); if (snap[id].pos != null && fe.setSelectionRange) fe.setSelectionRange(snap[id].pos, snap[id].pos); } catch (_) {} }
  });
}

'use strict';

/* ==========================================================================
 *  20. RENDERER UTAMA & INISIALISASI BOOTSTRAP (0ms INSTANT BOOT)
 * ======================================================================== */
/* ---- Fokus & kursor tahan render ulang ----
 * Kolom cari menulis ke state lalu memanggil renderApp(); tanpa ini DOM diganti, fokus hilang, keyboard HP menutup, dan huruf berikutnya terbuang. */
function fokusKunci(el) {
  return el.id ? '#' + el.id : (el.name ? 'n:' + el.name : el.type + '|' + (el.getAttribute('placeholder') || ''));
}
function fokusSnapshot() {
  try {
    const el = document.activeElement;
    if (!el || !/^(INPUT|TEXTAREA)$/.test(el.tagName) || !document.getElementById('app').contains(el) || el.closest('.modal, [role=dialog], #modal-root')) return null;
    let a = null, b = null; try { a = el.selectionStart; b = el.selectionEnd; } catch (_) {}
    return { k: fokusKunci(el), a, b };
  } catch (_) { return null; }
}
function fokusPulihkan(f) {
  try {
    if (!f) return;
    const el = Array.from(document.querySelectorAll('#app input, #app textarea')).find(e => fokusKunci(e) === f.k && !e.disabled);
    if (!el || document.activeElement === el) return;
    el.focus({ preventScroll: true });
    if (f.a != null && el.setSelectionRange) { try { el.setSelectionRange(f.a, f.b); } catch (_) {} }
  } catch (_) { /* kenyamanan saja */ }
}

function renderApp() {
  const root = document.getElementById('app');
  if (!root) return;

  Badge.sync();
  if (!AppState.token || !AppState.user) {
    root.innerHTML = renderLoginView();
    bindLoginEvents();
    refreshThemeUi();
    return;
  }

  if (AppState.wajibGantiPin) {
    // Formulir ganti PIN sudah tampil: jangan dibangun ulang (pemuatan latar belakang memanggil renderApp dan akan menghapus isian yang sedang diketik).
    if (document.getElementById('form-force-pin')) return;
    root.innerHTML = renderForcePinChangeView();
    bindForcePinEvents();
    return;
  }

  let content = '';
  switch (AppState.activeTab) {
    case 'beranda':
      content = renderBerandaView();
      break;
    case 'anak':
      content = renderAnakView();
      break;
    case 'jadwal':
      content = renderJadwalView();
      break;
    case 'info':
      content = renderInfoView();
      break;
    case 'dokumen':
      content = renderDokumenView();
      break;
    case 'galeri':
      content = renderGaleriView();
      break;
    case 'karya':
      content = renderKaryaView();
      break;
    case 'menu':
      content = renderSemuaMenuView();
      break;
    case 'berita':
      content = AppState.beritaOpen ? renderBeritaPage() : renderBeritaView();
      break;
    case 'laporan':
      content = renderLaporanView();
      break;
    case 'skm':
      content = renderSkmView();
      break;
    case 'operasional':
      content = isStaff() ? renderOperasionalView() : renderBerandaView();
      break;
    case 'agenda':
      content = renderAgendaView();
      break;
    case 'belajar':
      content = renderBelajarView();
      break;
    case 'ujian':
      content = renderUjianView();
      break;
    case 'akademik':
      content = renderAkademikView();
      break;
    case 'kartu_pelajar':
      content = renderKartuPelajarView();
      break;
    case 'persuratan':
      content = renderPersuratanView();
      break;
    case 'profil':
      content = renderProfilView();
      break;
    default:
      content = renderBerandaView();
  }

  const _snap = snapForms();
  const _fokus = fokusSnapshot();
  root.innerHTML = renderAppShell(content);
  restoreForms(_snap);
  fokusPulihkan(_fokus);
  updateSyncBadge();
  refreshThemeUi();
  if (AppState.activeTab === 'profil') bindProfilPage();

  if (AppState.activeTab === 'skm') {
    bindSkmFormEvents();
  }
  if (AppState.activeTab === 'galeri' && AppState.galeriAlbum) galBind();
}

/* Aplikasi dibuka kembali setelah lama di latar belakang: segarkan beranda sekali (murah: server menjawab `notModified` bila tak ada perubahan). */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') Perf.flush();
  if (document.visibilityState !== 'visible' || !AppState.token || AppState.wajibGantiPin) return;
  if (Date.now() - (AppState._lastBeranda || 0) < 3 * 60 * 1000) return;
  refreshBeranda(false);
});

/* Bootstrap Aplikasi saat Halaman Dimuat */
(async function boot() {
  Theme.init();
  Busy.init();
  Pwa.init();
  const hasSession = loadSession();
  if (hasSession) {
    // 1. Hydrate seluruh snapshot lokal seketika (0ms tanpa spinner)
    hydrateAllFromCache();
    renderApp();
    Splash.done();

    // 2. Revalidasi beranda di latar belakang & prefetch semua modul
    if (isStaff()) loadDasbor(true).catch(() => {});   // berjalan bersama get_beranda → digabung jadi satu permintaan
    await refreshBeranda(false);
    Notif.proses();
    scheduleBackgroundPrefetch();
    Push.configure().then(() => { renderApp(); return Push.resume(); }).catch(() => {});
  } else {
    renderApp();
    Splash.done();
  }
})();
  

'use strict';

/* ==========================================================================
 *  21. BELAJAR (materi Rumah MPI per kelas) & UJIAN (tempat sementara)
 *  - Materi dibaca langsung dari API publik Rumah MPI (tanpa login), difilter
 *    menurut kelas siswa / kelas anak. Cache per kelas + `version` MPI:
 *    bila tak ada perubahan MPI menjawab {unchanged:true} (hemat kuota).
 * ======================================================================== */
const MPI_API_URL = 'https://script.google.com/macros/s/AKfycbxQ7Ve-VLGJIYqJqxHJEfJnnpeq_rw3cGs-LlmRqD81md_GMtPx4H44r6QptEkfF2QGRg/exec';
const MPI_BASE_DEFAULT = 'https://sd1godegan.github.io/mpi/';
const BELAJAR_PER_HALAMAN = 24;
const BELAJAR_STALE_MS = 10 * 60 * 1000;

function isSiswa() {
  return !!(AppState.user && AppState.user.peran === 'siswa');
}

/** Alamat dasar situs Rumah MPI (selalu berakhiran "/"). */
function mpiBase() {
  let b = safeHref(AppState.links && AppState.links.mpi) || MPI_BASE_DEFAULT;
  b = b.split('#')[0].split('?')[0].replace(/index\.html$/i, '');
  return b.endsWith('/') ? b : b + '/';
}

function mpiAbs(p) {
  const s = String(p || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return safeHref(s);
  return mpiBase() + s.replace(/^\/+/, '');
}

/** Kelas (angka) yang relevan: kelas anak (ortu), kelas sendiri (siswa), atau semua kelas yang diampu guru/admin. */
function belajarKelasList() {
  const set = new Set();
  const add = (v) => {
    String(v || '').split(/[,;/]+/).forEach(part => {
      const m = part.trim().match(/^(\d+)/);
      if (m) set.add(m[1]);
    });
  };
  ((AppState.beranda && AppState.beranda.daftar_anak) || []).forEach(a => add(a.kelas));
  if (!set.size && AppState.user) {
    const raw = String(AppState.user.kelas || '').trim().toUpperCase();
    if (['ALL', 'SEMUA'].includes(raw) || (!raw && typeof isStaff === 'function' && isStaff())) {
      const kd = (AppState.beranda && AppState.beranda.kelas_daftar) || [];
      kd.forEach(add);
      if (!set.size) ['1', '2', '3', '4', '5', '6'].forEach(k => set.add(k));
    } else {
      add(raw);
    }
  }
  return [...set].sort((a, b) => Number(a) - Number(b));
}

function belajarKelasAktif() {
  const l = belajarKelasList();
  return l.includes(AppState.belajarKelas) ? AppState.belajarKelas : (l[0] || '');
}

function belajarAmbil(kelas) {
  if (!kelas) return null;
  let d = AppState.belajarData[kelas];
  if (!d) {
    const c = CacheStore.get('mpi_' + kelas);
    if (c && c.data && Array.isArray(c.data.items)) { d = c.data; d.ts = c.ts || 0; AppState.belajarData[kelas] = d; }
  }
  return d || null;
}

async function loadBelajar(silent = false, kelas) {
  kelas = kelas || belajarKelasAktif();
  if (!kelas || AppState._belajarBusy[kelas]) return;
  const cur = belajarAmbil(kelas);
  AppState._belajarBusy[kelas] = true;
  const to = new AbortController();
  const timer = setTimeout(() => { try { to.abort(); } catch (_) {} }, 20000);
  try {
    const qs = new URLSearchParams({ action: 'list', kelas, fields: 'm,j,g,l,d,t,ts', limit: '2000' });
    if (cur && cur.version) qs.set('version', String(cur.version));
    if (window.SIS_DEMO_MODE && window.SisDemoApi && typeof window.SisDemoApi.getBelajar === 'function') {
      return window.SisDemoApi.getBelajar(kelas);
    }
    const res = await fetch(`${MPI_API_URL}?${qs}`, { cache: 'no-store', signal: to.signal }).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    if (!res || res.error) throw new Error((res && res.error) || 'gagal');
    if (res.unchanged && cur) {
      cur.ts = Date.now();
      CacheStore.set('mpi_' + kelas, { version: cur.version, items: cur.items });
    } else if (Array.isArray(res.data)) {
      const items = res.data.map((r, i) => ({
        m: String(r.m || ''), j: String(r.j || ''), g: String(r.g || ''), l: String(r.l || ''),
        d: String(r.d || '').slice(0, 160), t: String(r.t || ''), ts: String(r.ts || ''), i
      })).filter(r => r.j && r.l)
        .sort((a, b) => (a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : b.i - a.i));
      const d = { version: res.version, items, ts: Date.now() };
      AppState.belajarData[kelas] = d;
      CacheStore.set('mpi_' + kelas, { version: d.version, items });
    }
    AppState.belajarErr[kelas] = false;
  } catch (_) {
    if (!cur) AppState.belajarErr[kelas] = true;
  } finally {
    clearTimeout(timer);
    AppState._belajarBusy[kelas] = false;
    const t = AppState.activeTab;
    if (t === 'belajar' || (t === 'beranda' && isSiswa())) renderApp();
  }
}

/** Muat materi di latar belakang bila belum ada / sudah lama (dipakai beranda siswa). */
function belajarHangatkan() {
  if (!AppState.token || !AppState.user) return;
  const k = belajarKelasAktif();
  if (!k) return;
  const d = belajarAmbil(k);
  if (!d || Date.now() - (d.ts || 0) > BELAJAR_STALE_MS) loadBelajar(true, k);
}

function retryBelajar() {
  const k = belajarKelasAktif();
  AppState.belajarErr[k] = false;
  renderApp();
  loadBelajar(false, k);
}

function belajarPilihKelas(k) { AppState.belajarKelas = k; AppState.belajarMapel = ''; AppState.belajarLimit = BELAJAR_PER_HALAMAN; renderApp(); loadBelajar(true, k); }
function belajarPilihMapel(m) { AppState.belajarMapel = m || ''; AppState.belajarLimit = BELAJAR_PER_HALAMAN; renderApp(); }
function belajarCari(v) { AppState.belajarQ = v; AppState.belajarLimit = BELAJAR_PER_HALAMAN; renderApp(); }
function belajarLagi() { AppState.belajarLimit += BELAJAR_PER_HALAMAN; renderApp(); }

/** Buka materi di penampil Rumah MPI; tombol kembali di penampil mengarah ke SIS. */
function belajarBuka(idx) {
  const it = AppState._belajarList && AppState._belajarList[idx];
  if (!it) return;
  const back = location.origin + location.pathname;
  const u = `${mpiBase()}viewer.html?file=${encodeURIComponent(it.l)}&title=${encodeURIComponent(it.j)}&guru=${encodeURIComponent(it.g)}&back=${encodeURIComponent(back)}`;
  location.href = u;
}

const MAPEL_WARNA = ['bg-sky-100 text-sky-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-800', 'bg-violet-100 text-violet-700', 'bg-rose-100 text-rose-700', 'bg-teal-100 text-teal-700'];
function mapelWarna(m) {
  let h = 0; for (const c of String(m)) h = (h * 31 + c.charCodeAt(0)) % 997;
  return MAPEL_WARNA[h % MAPEL_WARNA.length];
}

function belajarShortMapel(m) {
  const s = String(m || '').trim();
  const map = {
    'Pendidikan Agama dan Budi Pekerti': 'PAI & BP',
    'Ilmu Pengetahuan Alam dan Sosial': 'IPAS',
    'Bahasa Indonesia': 'B. Indonesia',
    'Bahasa Inggris': 'B. Inggris',
    'Bahasa Jawa': 'B. Jawa',
    'Pendidikan Pancasila': 'Pancasila',
    'Seni dan Budaya': 'Seni Budaya'
  };
  return map[s] || s;
}

function belajarMapelSvg(m) {
  const x = String(m || '').toLowerCase();
  if (x.includes('agama') || x.includes('pai')) return '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  if (x.includes('pancasila') || x.includes('ppkn')) return '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 18.35l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>';
  if (x.includes('inggris')) return '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>';
  if (x.includes('matematika') || x.includes('mtk')) return '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>';
  if (x.includes('seni')) return '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.8-.15 2.6-.4a2.5 2.5 0 0 0 .9-4.5 2.5 2.5 0 0 1 1.5-4.6h2c2.2 0 4-1.8 4-4 0-3.9-5.4-6.5-10-6.5z"/>';
  if (x.includes('pjok') || x.includes('jasmani')) return '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>';
  if (x.includes('ipas') || x.includes('alam')) return '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/>';
  if (x.includes('tik') || x.includes('informatika')) return '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>';
  if (x.includes('jawa')) return '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>';
  if (x.includes('batik')) return '<path d="m9.06 11.9 8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>';
  return '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>';
}

function belajarKartu(it, idx) {
  const img = mpiAbs(it.t);
  return `
    <button type="button" onclick="belajarBuka(${idx})" class="text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm active:scale-[.99] transition flex flex-col">
      <div class="relative bg-slate-50 border-b border-slate-100" style="aspect-ratio:16/10">
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-brand-700/75 bg-gradient-to-br from-emerald-50 via-teal-50/40 to-slate-50">
          <svg class="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${belajarMapelSvg(it.m)}</svg>
          <span class="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/85 text-brand-800 border border-brand-100">Interaktif</span>
        </div>
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-contain object-top bg-white" onerror="this.style.display='none'" />` : ''}
      </div>
      <div class="p-3 flex-1 flex flex-col gap-1.5 min-w-0">
        ${it.m ? `<span class="self-start max-w-full truncate text-[11px] font-bold px-2 py-0.5 rounded-full ${mapelWarna(it.m)}">${esc(belajarShortMapel(it.m))}</span>` : ''}
        <div class="text-[13px] font-bold text-slate-900 leading-snug line-clamp-2">${esc(it.j)}</div>
        ${it.g ? `<div class="text-[11px] text-slate-500 truncate mt-auto">${esc(it.g)}</div>` : ''}
      </div>
    </button>`;
}

function renderBelajarView() {
  const kls = belajarKelasList();
  if (!kls.length) {
    return `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-sm text-slate-500">Kelas belum diketahui, materi belum dapat ditampilkan.</div>`;
  }
  const kelas = belajarKelasAktif();
  const d = belajarAmbil(kelas);
  const head = `
    <div class="flex items-center gap-3 min-w-0">
      ${sisBackBtn('belajar')}
      <div class="min-w-0">
        <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-book', 20)}</span><span>Belajar</span></h2>
        <p class="text-xs text-slate-500 mt-0.5">Materi interaktif untuk kelas ${esc(kelas)}</p>
      </div>
    </div>
    ${kls.length > 1 ? `<div class="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">${kls.map(k => `
      <button type="button" onclick="belajarPilihKelas(${ja(k)})" class="w-full sm:w-auto px-2 sm:px-3 min-h-[38px] rounded-xl text-xs font-semibold border whitespace-nowrap text-center ${k === kelas ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-600 border-slate-200'}">Kelas ${esc(k)}</button>`).join('')}</div>` : ''}`;
  if (!d) {
    AppState._belajarList = [];
    return `<div class="space-y-4 view-enter">${head}${AppState.belajarErr[kelas]
      ? Skel.fail('retryBelajar()', 'Materi belum dapat dimuat.')
      : `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3" role="status" aria-label="Memuat materi">${Array.from({ length: 6 }, () => `<div class="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div class="skel w-full" style="aspect-ratio:16/10"></div><div class="p-3 space-y-2">${Skel.line('w-1/3', 'h-3')}${Skel.line()}${Skel.line('w-2/3')}</div></div>`).join('')}</div>`}</div>`;
  }
  const mapel = [...new Set(d.items.map(x => x.m).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'id'));
  const q = String(AppState.belajarQ || '').trim().toLowerCase();
  const list = d.items.filter(x => (!AppState.belajarMapel || x.m === AppState.belajarMapel) &&
    (!q || (x.j + ' ' + x.m + ' ' + x.g + ' ' + x.d).toLowerCase().includes(q)));
  AppState._belajarList = list;
  const tampil = list.slice(0, AppState.belajarLimit);
  return `
    <div class="space-y-4 view-enter">
      ${head}
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div class="relative">
          <i class="ph ph-magnifying-glass text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input type="search" value="${esc(AppState.belajarQ)}" oninput="sisDebounce('belajar', () => belajarCari(this.value), 200)" placeholder="Cari materi..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>
        ${mapel.length ? `<div class="relative">
          <select aria-label="Filter mata pelajaran" onchange="belajarPilihMapel(this.value)"
            class="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none">
            <option value="">Semua Mapel (${d.items.length})</option>
            ${mapel.map(m => `<option value="${esc(m)}"${AppState.belajarMapel === m ? ' selected' : ''}>${esc(m)}</option>`).join('')}
          </select>
          <i class="ph ph-caret-down text-slate-500 text-sm absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"></i>
        </div>` : ''}
      </div>
      ${tampil.length ? `
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${tampil.map((it, i) => belajarKartu(it, i)).join('')}</div>
        ${list.length > tampil.length ? `<button type="button" onclick="belajarLagi()" class="w-full py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold text-brand-700">Tampilkan lebih banyak (${list.length - tampil.length})</button>` : ''}`
      : `<div class="text-center py-10 px-4 bg-white rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">${d.items.length ? 'Tidak ada materi yang cocok.' : 'Belum ada materi untuk kelas ini.'}</div>`}
    </div>`;
}

/** Dua materi terbaru di beranda siswa (simetris 2 kolom di HP & desktop). */
function berandaMateri() {
  const kelas = belajarKelasAktif();
  const d = belajarAmbil(kelas);
  if (!d || !d.items.length) return '';
  AppState._belajarList = d.items;
  const top = d.items.slice(0, 2);
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-book', 20)}</span><span>Materi Terbaru untuk Kelasmu</span></h3>
        <button type="button" onclick="switchTab('belajar')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua →</button>
      </div>
      <div class="grid grid-cols-2 gap-3">${top.map((it, i) => belajarKartu(it, i)).join('')}</div>
    </section>`;
}

/* ==========================================================================
 *  UJIAN — SIS hanya pintu masuk. Ujian berjalan di ujian.html (siswa) dan
 *  guru.html (guru/admin): halaman penuh, satu origin, memakai sesi SIS yang
 *  sama (token tidak lewat URL). Daftar ujian dimuat malas langsung dari
 *  backend ujian untuk lencana dan ringkasan; bila gagal, tombol tetap jalan.
 * ======================================================================== */
const UJIAN_API_URL = 'https://script.google.com/macros/s/AKfycbyDXC-cE_QL67dY3JcFYjUYoEh9nRFdnY0Rv2PUccDStuFSbvo_AMXYJ4sDIZT8-ZoQOQ/exec';
const UJIAN_STALE_MS = 60 * 1000;
const UJIAN_LABEL = {
  belum: ['Belum dikerjakan', 'bg-slate-100 text-slate-600'],
  berjalan: ['Sedang dikerjakan', 'bg-amber-50 text-amber-700'],
  terkunci: ['Terkunci, hubungi guru', 'bg-rose-50 text-rose-700'],
  selesai: ['Terkirim', 'bg-emerald-50 text-emerald-700'],
  dinilai: ['Sudah dinilai', 'bg-emerald-50 text-emerald-700']
};

/** Buka halaman ujian (siswa) atau pengelola ujian (guru/admin). */
function ujianBuka() {
  location.href = isSiswa() ? (window.SIS_DEMO_MODE ? 'ujian-demo.html' : 'ujian.html') : (window.SIS_DEMO_MODE ? 'guru-demo.html' : 'guru.html');
}

/** Jumlah ujian yang perlu perhatian siswa: belum dikerjakan & sudah dibuka, atau sedang berjalan. */
function ujianAktifCount() {
  const d = AppState.ujianData;
  if (!isSiswa() || !d || !Array.isArray(d.list)) return 0;
  return d.list.filter(u => u.status_siswa === 'berjalan' || (u.status_siswa === 'belum' && u.boleh_mulai)).length;
}

/** Token ujian dari SIS (rahasia terpisah, 8 jam). Dibagi dengan ujian.html lewat localStorage (kunci ujian_tok) tab yang sama. */
async function ujianToken(force) {
  const uid = AppState.user && AppState.user.id_user;
  const segar = t => !!t && t.uid === uid && t.exp * 1000 > Date.now() + 600000;
  if (!force) {
    let c = AppState._ujianTok;
    if (!c) { try { c = JSON.parse(localStorage.getItem('ujian_tok') || 'null'); } catch (_) { c = null; } }
    if (segar(c)) { AppState._ujianTok = c; return c.token; }
  }
  const r = await ApiClient.post('get_token_ujian', {}, { quiet: true });
  if (!r || !r.ok || !r.token) return null;
  AppState._ujianTok = { token: r.token, exp: r.exp, uid };
  try { localStorage.setItem('ujian_tok', JSON.stringify(AppState._ujianTok)); } catch (_) { /* abaikan */ }
  return r.token;
}

/** Panggil backend ujian dengan token ujian; token kedaluwarsa/ditolak → minta baru sekali. */
async function ujianPanggil(action, ctl) {
  for (let i = 0; i < 2; i++) {
    const token = await ujianToken(i === 1);
    if (!token) return null;
    if (window.SIS_DEMO_MODE && window.SisDemoApi && typeof window.SisDemoApi.getUjian === 'function') {
      return window.SisDemoApi.getUjian(action, extra);
    }
    const r = await fetch(UJIAN_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow',
      body: JSON.stringify({ action, token }), signal: ctl ? ctl.signal : undefined
    });
    const j = await r.json();
    if (j && /^TOKEN_/.test(j.error || '') && i === 0) { AppState._ujianTok = null; try { localStorage.removeItem('ujian_tok'); } catch (_) {} continue; }
    return j;
  }
  return null;
}

/** Muat daftar ujian siswa (malas, di-cache 60 detik). Tidak pernah melempar galat. */
async function ujianMuat(force) {
  if (!isSiswa() || !AppState.token || AppState._ujianBusy) return;
  const d = AppState.ujianData;
  if (!force && d && Date.now() - d.ts < UJIAN_STALE_MS) return;
  AppState._ujianBusy = true;
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const t = ctl ? setTimeout(() => ctl.abort(), 20000) : 0;
  const sesi = AppState.token;
  try {
    const j = await ujianPanggil('ujian_daftar', ctl);
    if (AppState.token !== sesi) return;                        // sudah keluar / ganti akun
    AppState.ujianData = j && j.ok && Array.isArray(j.ujian) ? { ts: Date.now(), list: j.ujian, err: false } : { ts: Date.now(), list: (d && d.list) || null, err: true };
  } catch (_) {
    if (AppState.token === sesi) AppState.ujianData = { ts: Date.now(), list: (d && d.list) || null, err: true };
  } finally {
    clearTimeout(t); AppState._ujianBusy = false;
    if (AppState.token === sesi && (AppState.activeTab === 'ujian' || AppState.activeTab === 'beranda')) renderApp();
  }
}

function ujianKartu(u) {
  const st = u.status_siswa, lb = UJIAN_LABEL[st] || UJIAN_LABEL.belum;
  const tutup = u.selesai ? ' · ditutup ' + new Date(u.selesai).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  const belumBuka = st === 'belum' && !u.boleh_mulai;
  return `
    <button type="button" onclick="ujianBuka()" class="w-full text-left bg-white rounded-2xl border border-slate-200 p-3.5 active:scale-[.99] transition">
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <p class="text-sm font-extrabold text-slate-900 break-words">${esc(u.judul)}</p>
          <p class="text-xs text-slate-500 mt-0.5">${esc(u.mapel)} · ${esc(u.jumlah_soal)} soal · ${esc(u.durasi)} menit${esc(tutup)}</p>
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${belumBuka ? 'bg-slate-100 text-slate-500' : lb[1]}">${belumBuka ? 'Belum dibuka' : lb[0]}</span>
      </div>
    </button>`;
}

function renderUjianView() {
  if (!isSiswa()) {
    return `
      <div class="space-y-4 view-enter">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('ujian')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2"><i class="ph-fill ph-pencil-simple-line text-brand-700"></i><span>Ujian</span></h2>
            <p class="text-xs text-slate-500 mt-0.5">Buat soal, buka ujian, pantau, dan koreksi</p>
          </div>
        </div>
        <div class="bg-white rounded-3xl border border-slate-200 p-6 text-center">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center"><i class="ph-fill ph-pencil-simple-line text-3xl"></i></div>
          <p class="text-sm font-extrabold text-slate-900 mt-3">Kelola Ujian</p>
          <p class="text-xs text-slate-500 mt-1">Halaman pengelola ujian dibuka terpisah. Akun Anda tetap masuk otomatis.</p>
          <button type="button" onclick="ujianBuka()" class="mt-4 px-5 min-h-[44px] rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Buka Kelola Ujian</button>
        </div>
      </div>`;
  }
  const d = AppState.ujianData;
  const list = d && Array.isArray(d.list) ? d.list : null;
  let body;
  if (!d) {
    body = `<div class="space-y-3" role="status" aria-label="Memuat ujian">${Array.from({ length: 2 }, () => `<div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">${Skel.line('w-2/3')}${Skel.line('w-1/2', 'h-3')}</div>`).join('')}</div>`;
  } else if (!list) {
    body = `<div class="bg-white rounded-2xl border border-slate-200 p-5 text-center"><p class="text-sm text-slate-500">Daftar ujian belum dapat dimuat.</p>
      <button type="button" onclick="ujianMuat(true)" class="mt-3 px-4 min-h-[40px] rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Coba lagi</button></div>`;
  } else if (!list.length) {
    body = `<div class="text-center py-10 px-4 bg-white rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">Belum ada ujian untuk kelasmu. Ujian muncul di sini setelah guru membukanya.</div>`;
  } else {
    body = `<div class="space-y-3">${list.map(ujianKartu).join('')}</div>`;
  }
  return `
    <div class="space-y-4 view-enter">
      <div class="flex items-center gap-3 min-w-0">
        ${sisBackBtn('ujian')}
        <div class="min-w-0">
          <h2 class="text-lg font-extrabold text-slate-900 flex items-center gap-2"><i class="ph-fill ph-pencil-simple-line text-brand-700"></i><span>Ujian</span></h2>
          <p class="text-xs text-slate-500 mt-0.5">Ujian dan ulangan dari gurumu</p>
        </div>
      </div>
      ${body}
      <button type="button" onclick="ujianBuka()" class="w-full min-h-[48px] rounded-2xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold flex items-center justify-center gap-2"><i class="ph-fill ph-pencil-simple-line text-lg"></i><span>Buka Halaman Ujian</span></button>
      <p class="text-[11px] text-slate-400 text-center">Ujian berjalan dalam layar penuh. Siapkan perangkat dan koneksi yang stabil.</p>
    </div>`;
}

'use strict';

/* ==========================================================================
 *  18. HALAMAN KARYA SISWA (GET / TAMBAH / EDIT / HAPUS / MODERASI)
 * ======================================================================== */
const KARYA_JENIS_META = {
  GAMBAR:    { label: 'Gambar',    icon: 'ph-paint-brush-broad', cls: 'bg-pink-50 text-pink-700 border-pink-100' },
  TULISAN:   { label: 'Tulisan',   icon: 'ph-article',           cls: 'bg-sky-50 text-sky-700 border-sky-100' },
  KALIGRAFI: { label: 'Kaligrafi', icon: 'ph-pen-nib',           cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  POSTER:    { label: 'Poster',    icon: 'ph-image-square',      cls: 'bg-amber-50 text-amber-700 border-amber-100' },
  VIDEO:     { label: 'Video',     icon: 'ph-play-circle',       cls: 'bg-rose-50 text-rose-700 border-rose-100' },
  LAINNYA:   { label: 'Lainnya',   icon: 'ph-sparkle',           cls: 'bg-violet-50 text-violet-700 border-violet-100' }
};

function karyaJenisMeta(jenis) {
  const k = String(jenis || 'LAINNYA').toUpperCase();
  return KARYA_JENIS_META[k] || KARYA_JENIS_META.LAINNYA;
}

function karyaVideoHref(url) {
  const h = safeHref(url);
  if (!h || !h.startsWith('https://')) return '';
  try {
    const host = new URL(h).hostname.toLowerCase();
    const ok = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'drive.google.com', 'docs.google.com'];
    return ok.includes(host) ? h : '';
  } catch (_) {
    return '';
  }
}

function karyaById(id) {
  const list = (AppState.karyaData && AppState.karyaData.items) || [];
  let found = list.find(x => x.id_karya === id);
  if (!found && AppState.beranda && Array.isArray(AppState.beranda.karya_pilihan)) {
    found = AppState.beranda.karya_pilihan.find(x => x.id_karya === id);
  }
  return found || null;
}

function setKaryaFilter(patch) {
  Object.assign(AppState, patch || {});
  renderApp();
  loadKarya(false);
}

function renderKaryaView() {
  const data = AppState.karyaData;
  const staff = isStaff();
  const isOrtu = !staff && !isSiswa();
  const classes = getAvailableClasses();
  const hasAnak = !!(AppState.beranda && Array.isArray(AppState.beranda.daftar_anak) && AppState.beranda.daftar_anak.length);
  const selectedChild = hasAnak ? (AppState.beranda.daftar_anak.find(a => a.id_siswa === AppState.selectedChildId) || AppState.beranda.daftar_anak[0]) : null;

  const header = `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        ${sisBackBtn('karya')}
        <div class="min-w-0">
          <h2 class="text-lg font-extrabold text-slate-900">Karya Siswa</h2>
          <p class="text-xs sm:text-sm text-slate-500 mt-0.5">Galeri kreativitas, tulisan, kaligrafi, poster, dan video karya murid SD Negeri 1 Godegan.</p>
        </div>
      </div>
      ${staff ? `
        <div class="flex items-center gap-2 self-start sm:self-auto">
          <button type="button" onclick="setKaryaFilter({ karyaKelola: !AppState.karyaKelola })"
            class="px-3.5 py-2.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${AppState.karyaKelola ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
            <i class="ph-bold ph-sliders-horizontal"></i><span>${AppState.karyaKelola ? 'Mode Kelola' : 'Kelola'}</span>
          </button>
          <button type="button" onclick="openKaryaForm(null)"
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5">
            <i class="ph-bold ph-plus"></i><span>Unggah Karya</span>
          </button>
        </div>` : ''}
    </div>`;

  if (!data) {
    if (AppState.loadErr.karya) return `<div class="space-y-4 view-enter">${header}${Skel.fail("retryLoad('karya')", 'Karya siswa belum dapat dimuat.')}</div>`;
    return `
      <div class="space-y-4 view-enter">
        ${header}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Memuat karya">
          ${[1, 2, 3].map(() => `<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-44')}<div class="p-4 space-y-2">${Skel.line('w-2/3', 'h-4')}${Skel.line('w-1/2', 'h-3')}</div></div>`).join('')}
        </div>
      </div>`;
  }

  const items = data.items || [];
  const jenisDaftar = data.jenis_daftar || [];
  const totalAll = data.total != null ? data.total : items.length;

  const filterChips = `
    <div class="flex flex-wrap items-center gap-2">
      <label class="sis-filter-wrap">
        <span class="sis-filter-label">Kategori:</span>
        <select aria-label="Filter kategori karya" class="sis-filter-select"
          onchange="setKaryaFilter({ karyaJenis: this.value })">
          <option value="" ${!AppState.karyaJenis ? 'selected' : ''}>Semua (${totalAll})</option>
          ${jenisDaftar.map(j => {
            const meta = karyaJenisMeta(j.jenis);
            const on = String(AppState.karyaJenis).toUpperCase() === String(j.jenis).toUpperCase();
            return `<option value="${esc(j.jenis)}" ${on ? 'selected' : ''}>${esc(meta.label)} (${j.jumlah})</option>`;
          }).join('')}
        </select>
        <i class="ph-bold ph-caret-down sis-filter-caret"></i>
      </label>
    </div>`;

  const secondaryControls = `
    <div class="flex flex-wrap items-center gap-2 -mt-1">
      ${staff && classes.length ? `
        <select aria-label="Filter kelas" onchange="setKaryaFilter({ karyaKelas: this.value })"
          class="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
          <option value="">Semua Kelas</option>
          ${classes.map(k => `<option value="${esc(k)}" ${AppState.karyaKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
        </select>` : ''}
      ${isOrtu && selectedChild ? `
        <button type="button" onclick="setKaryaFilter({ karyaSiswa: AppState.karyaSiswa ? '' : ${ja(selectedChild.id_siswa)} })"
          class="sis-chip ${AppState.karyaSiswa ? 'is-active' : ''}">
          <i class="ph-bold ph-heart"></i><span>Karya Ananda</span>
        </button>` : ''}
      ${AppState.karyaKelola ? `<span class="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">Menampilkan karya tersembunyi & aktif</span>` : ''}
    </div>`;

  const grid = items.length ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      ${items.map(it => {
        const meta = karyaJenisMeta(it.jenis);
        const img = safeHref(it.foto_kecil || it.foto_url || it.foto_besar);
        const hidden = it.tampil === false;
        return `
          <button type="button" onclick="openKaryaDetail(${ja(it.id_karya)})"
            class="group text-left bg-white rounded-3xl border ${hidden ? 'border-dashed border-amber-300 opacity-85' : 'border-slate-200'} overflow-hidden shadow-sm hover:shadow-md active:scale-[.99] transition flex flex-col">
            <div class="relative w-full bg-slate-100 overflow-hidden" style="aspect-ratio:4/3">
              ${img
                ? `<img src="${esc(img)}" alt="${esc(it.judul)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300" onerror="this.style.display='none'" />`
                : `<div class="absolute inset-0 flex flex-col items-center justify-center p-4 text-center ${meta.cls.replace(/border-\S+/g, '')}">
                    <i class="ph-fill ${meta.icon} text-4xl opacity-80"></i>
                    ${it.isi_tulisan ? `<p class="text-[11px] mt-2 line-clamp-3 font-medium opacity-90">${esc(it.isi_tulisan)}</p>` : ''}
                  </div>`}
              <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/95 backdrop-blur text-slate-800 shadow-sm inline-flex items-center gap-1">
                  <i class="ph-bold ${meta.icon}"></i>${esc(meta.label)}
                </span>
                ${it.pilihan ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-amber-950 shadow-sm inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>` : ''}
                ${hidden ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800/90 text-white shadow-sm">Disembunyikan</span>` : ''}
              </div>
              ${it.milik_anak_saya ? `<span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-700 text-white shadow-sm">Karya Ananda</span>` : ''}
            </div>
            <div class="p-4 flex-1 flex flex-col">
              <h3 class="text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug">${esc(it.judul)}</h3>
              <div class="text-xs font-semibold text-slate-600 mt-1.5 flex items-center gap-1.5">
                <i class="ph-fill ph-student text-brand-700"></i>
                <span class="truncate">${esc(it.nama_panggilan || 'Siswa')}${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}</span>
              </div>
              <div class="mt-auto pt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                <span class="truncate">${esc(it.mapel || '')}</span>
                <span class="shrink-0">${esc(it.waktu ? formatTanggalId(String(it.waktu).slice(0, 10)) : '')}</span>
              </div>
            </div>
          </button>`;
      }).join('')}
    </div>` : `
    <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center">
      <i class="ph ph-palette text-4xl text-slate-300"></i>
      <div class="text-sm font-bold text-slate-800 mt-2">Belum ada karya siswa</div>
      <p class="text-xs text-slate-500 mt-1">${staff ? 'Tekan "Unggah Karya" untuk menampilkan karya terbaik siswa.' : 'Karya terbaik siswa akan tampil di sini.'}</p>
    </div>`;

  return `
    <div class="space-y-4 view-enter">
      ${header}
      <div class="space-y-2.5">
        ${filterChips}
        ${secondaryControls}
      </div>
      ${grid}
    </div>`;
}

function openKaryaDetail(id) {
  const it = karyaById(id);
  if (!it) { showToast('Karya tidak ditemukan.', 'error'); return; }
  const meta = karyaJenisMeta(it.jenis);
  const pics = [];
  const mainBig = safeHref(it.foto_besar || it.foto_url || it.foto_kecil);
  if (mainBig) pics.push(mainBig);
  (it.foto_lain || []).forEach(p => {
    const u = safeHref((p && (p.foto_besar || p.foto_kecil)) || '');
    if (u && !pics.includes(u)) pics.push(u);
  });
  const vidUrl = karyaVideoHref(it.tautan_video);

  openModal(`
    <div class="bg-white rounded-3xl w-full max-w-xl mx-auto shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
      <div class="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${meta.cls}">
            <i class="ph-bold ${meta.icon}"></i>${esc(meta.label)}
          </span>
          ${it.pilihan ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>` : ''}
          ${it.tampil === false ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">Disembunyikan</span>` : ''}
        </div>
        <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center shrink-0">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <div class="overflow-y-auto p-5 space-y-4">
        ${pics.length ? `
          <div class="space-y-2">
            <img src="${esc(pics[0])}" alt="${esc(it.judul)}" class="w-full rounded-2xl object-contain bg-slate-100 max-h-[52vh]" />
            ${pics.length > 1 ? `
              <div class="grid grid-cols-3 gap-2">
                ${pics.slice(1).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener" class="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50"><img src="${esc(u)}" alt="" loading="lazy" class="w-full h-24 object-cover" /></a>`).join('')}
              </div>` : ''}
          </div>` : ''}
        <div>
          <h3 class="text-lg font-extrabold text-slate-900 leading-snug break-words">${esc(it.judul)}</h3>
          <p class="text-xs font-semibold text-slate-600 mt-1">
            Karya <span class="text-slate-900">${esc(it.nama_panggilan || 'Siswa')}</span>${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}${it.mapel ? ` · ${esc(it.mapel)}` : ''}
          </p>
        </div>
        ${it.isi_tulisan ? `<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">${esc(it.isi_tulisan)}</div>` : ''}
        ${it.keterangan ? `<p class="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed">${esc(it.keterangan)}</p>` : ''}
        ${vidUrl ? `
          <a href="${esc(vidUrl)}" target="_blank" rel="noopener"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm">
            <i class="ph-fill ph-play-circle text-lg"></i><span>Tonton Video Karya</span>
          </a>` : ''}
        ${it.nama_penulis ? `<p class="text-[11px] text-slate-400">Diunggah oleh ${esc(it.nama_penulis)}${it.waktu ? ` · ${esc(formatTanggalId(String(it.waktu).slice(0, 10)))}` : ''}</p>` : ''}
        ${(it.dapat_moderasi || it.dapat_ubah) ? `
          <div class="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            ${it.dapat_moderasi ? `
              <button type="button" onclick="toggleKaryaPilihan(${ja(it.id_karya)}, ${!it.pilihan})"
                class="px-3 py-2 rounded-xl text-xs font-bold border ${it.pilihan ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}">
                <i class="ph-bold ph-star mr-1"></i>${it.pilihan ? 'Lepas Pilihan' : 'Tandai Pilihan'}
              </button>
              <button type="button" onclick="toggleKaryaTampil(${ja(it.id_karya)}, ${it.tampil === false})"
                class="px-3 py-2 rounded-xl text-xs font-bold border bg-slate-50 text-slate-700 border-slate-200">
                <i class="ph-bold ${it.tampil === false ? 'ph-eye' : 'ph-eye-slash'} mr-1"></i>${it.tampil === false ? 'Tampilkan' : 'Sembunyikan'}
              </button>` : ''}
            ${it.dapat_ubah ? `
              <button type="button" onclick="openKaryaForm(karyaById(${ja(it.id_karya)}))"
                class="px-3 py-2 rounded-xl text-xs font-bold bg-brand-50 text-brand-700 border border-brand-100">
                <i class="ph-bold ph-pencil-simple mr-1"></i>Edit
              </button>
              <button type="button" onclick="confirmHapusKarya(${ja(it.id_karya)})"
                class="px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                <i class="ph-bold ph-trash mr-1"></i>Hapus
              </button>` : ''}
          </div>` : ''}
      </div>
    </div>`);
}

async function toggleKaryaPilihan(id, val) {
  const res = await ApiClient.post('edit_karya', { id_karya: id, pilihan: val ? 'YA' : '' });
  if (res && res.ok) {
    closeModal();
    showToast(val ? 'Ditandai sebagai karya pilihan.' : 'Status pilihan dilepas.', 'success');
    await loadKarya(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memperbarui status pilihan.', 'error');
  }
}

async function toggleKaryaTampil(id, val) {
  const res = await ApiClient.post('edit_karya', { id_karya: id, tampil: val ? 'YA' : 'TIDAK' });
  if (res && res.ok) {
    closeModal();
    showToast(val ? 'Karya ditampilkan kembali.' : 'Karya disembunyikan.', 'success');
    await loadKarya(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memperbarui visibilitas karya.', 'error');
  }
}

function confirmHapusKarya(id) {
  openConfirmModal({
    title: 'Hapus Karya Siswa?',
    message: 'Karya siswa ini akan dihapus permanen beserta fotonya.',
    confirmLabel: 'Ya, Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_karya', { id_karya: id });
      if (res && res.ok) {
        closeModal();
        showToast('Karya berhasil dihapus.', 'success');
        await loadKarya(false);
        refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus karya.', 'error');
      }
    }
  });
}

const KaryaFormState = { fotos: [], uploading: 0, siswaByKelas: {} };

function karyaRenderFotoDraft() {
  const wrap = document.getElementById('karya-foto-draft');
  if (!wrap) return;
  wrap.innerHTML = KaryaFormState.fotos.map((u, idx) => `
    <div class="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-20">
      <img src="${esc(safeHref(u))}" alt="" class="w-full h-full object-cover" />
      ${idx === 0 ? `<span class="absolute bottom-1 left-1 text-[11px] font-bold bg-black/70 text-white px-1.5 py-0.5 rounded">Sampul</span>` : ''}
      <button type="button" onclick="KaryaFormState.fotos.splice(${idx},1);karyaRenderFotoDraft();" aria-label="Hapus foto"
        class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center">&times;</button>
    </div>`).join('');
}

async function karyaLoadSiswaOptions(kelas, selectedId) {
  const sel = document.getElementById('karya-id-siswa');
  if (!sel) return;
  if (!kelas) {
    sel.innerHTML = '<option value="">Pilih kelas terlebih dahulu…</option>';
    return;
  }
  if (!KaryaFormState.siswaByKelas[kelas]) {
    sel.innerHTML = '<option value="">Memuat daftar siswa…</option>';
    const res = await ApiClient.post('daftar_siswa', { kelas });
    KaryaFormState.siswaByKelas[kelas] = (res && res.ok && Array.isArray(res.siswa)) ? res.siswa : [];
  }
  const list = KaryaFormState.siswaByKelas[kelas] || [];
  sel.innerHTML = `<option value="">Pilih siswa…</option>` + list.map(s =>
    `<option value="${esc(s.id_siswa)}" ${String(s.id_siswa) === String(selectedId || '') ? 'selected' : ''}>${esc(s.nama_siswa || s.nama || s.id_siswa)}</option>`
  ).join('');
}

function openKaryaForm(existing) {
  if (!isStaff()) return;
  const cur = existing || null;
  const classes = getAvailableClasses();
  const defKelas = (cur && cur.kelas) || AppState.karyaKelas || classes[0] || '';
  KaryaFormState.fotos = [];
  if (cur && cur.foto_url) KaryaFormState.fotos.push(cur.foto_url);
  if (cur && Array.isArray(cur.foto_lain)) {
    cur.foto_lain.forEach(p => {
      const u = (p && (p.foto_besar || p.foto_kecil)) || '';
      if (u && !KaryaFormState.fotos.includes(u) && KaryaFormState.fotos.length < 4) KaryaFormState.fotos.push(u);
    });
  }
  KaryaFormState.uploading = 0;

  openModal(`
    <form id="form-karya" class="bg-white rounded-3xl w-full max-w-lg mx-auto shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
      <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
        <h3 class="text-base font-extrabold text-slate-900">${cur ? 'Edit Karya Siswa' : 'Unggah Karya Siswa'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div class="overflow-y-auto p-5 space-y-3.5 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="block">
            <span class="font-bold text-slate-700">Kelas</span>
            <select id="karya-kelas" onchange="karyaLoadSiswaOptions(this.value, '')"
              class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold" ${cur ? 'disabled' : ''}>
              ${classes.map(k => `<option value="${esc(k)}" ${k === defKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          </label>
          <label class="block">
            <span class="font-bold text-slate-700">Siswa</span>
            <select id="karya-id-siswa" required class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold" ${cur ? 'disabled' : ''}>
              <option value="${esc((cur && cur.id_siswa) || '')}">${cur ? esc(cur.nama_panggilan || 'Siswa') : 'Memuat…'}</option>
            </select>
          </label>
        </div>
        <label class="block">
          <span class="font-bold text-slate-700">Judul Karya</span>
          <input id="karya-judul" type="text" required maxlength="120" value="${esc((cur && cur.judul) || '')}"
            placeholder="Contoh: Poster Menjaga Kebersihan Sungai"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold" />
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="block">
            <span class="font-bold text-slate-700">Jenis Karya</span>
            <select id="karya-jenis" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold">
              ${Object.keys(KARYA_JENIS_META).map(k => `<option value="${k}" ${((cur && String(cur.jenis).toUpperCase()) || 'GAMBAR') === k ? 'selected' : ''}>${KARYA_JENIS_META[k].label}</option>`).join('')}
            </select>
          </label>
          <label class="block">
            <span class="font-bold text-slate-700">Mata Pelajaran (opsional)</span>
            <input id="karya-mapel" type="text" maxlength="60" value="${esc((cur && cur.mapel) || '')}"
              placeholder="SBdP, PAI, Bahasa Indonesia…"
              class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200" />
          </label>
        </div>
        <label class="block">
          <span class="font-bold text-slate-700">Foto Karya (maks. 4 foto)</span>
          <input id="karya-file" type="file" accept="image/*" multiple class="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-bold" />
          <div id="karya-upload-status" class="text-[11px] text-slate-500 mt-1"></div>
          <div id="karya-foto-draft" class="grid grid-cols-4 gap-2 mt-2"></div>
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Isi Tulisan / Puisi / Cerita (opsional, maks. 1500 karakter)</span>
          <textarea id="karya-tulisan" rows="3" maxlength="1500" placeholder="Tulis isi puisi, cerita pendek, atau refleksi siswa…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200">${esc((cur && cur.isi_tulisan) || '')}</textarea>
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Tautan Video (opsional, YouTube/Drive HTTPS)</span>
          <input id="karya-video" type="url" value="${esc((cur && cur.tautan_video) || '')}" placeholder="https://youtu.be/…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200" />
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Keterangan Tambahan (opsional)</span>
          <textarea id="karya-keterangan" rows="2" maxlength="500" placeholder="Catatan singkat atau konteks tugas…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200">${esc((cur && cur.keterangan) || '')}</textarea>
        </label>
        <div class="flex flex-wrap gap-4 pt-1">
          <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input id="karya-pilihan" type="checkbox" ${cur && cur.pilihan ? 'checked' : ''} class="rounded border-slate-300 text-amber-500" />
            <span>Tandai sebagai Karya Pilihan (tampil di Beranda)</span>
          </label>
          ${!cur ? `
            <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input id="karya-notif" type="checkbox" class="rounded border-slate-300 text-brand-700" />
              <span>Kirim notifikasi ke orang tua</span>
            </label>` : ''}
        </div>
      </div>
      <div class="px-5 py-3.5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold">Batal</button>
        <button type="submit" id="karya-submit" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">${cur ? 'Simpan Perubahan' : 'Terbitkan Karya'}</button>
      </div>
    </form>`);

  karyaRenderFotoDraft();
  if (!cur) karyaLoadSiswaOptions(defKelas, '');

  const fileEl = document.getElementById('karya-file');
  fileEl.onchange = async () => {
    const files = Array.from(fileEl.files || []);
    if (!files.length) return;
    const room = Math.max(0, 4 - KaryaFormState.fotos.length);
    const pick = files.slice(0, room);
    const st = document.getElementById('karya-upload-status');
    if (!pick.length) { st.textContent = 'Maksimal 4 foto per karya.'; return; }
    let okN = 0;
    for (const f of pick) {
      KaryaFormState.uploading++;
      st.textContent = `Mengunggah foto ${okN + 1} dari ${pick.length}…`;
      try {
        const b64 = await compressImageFile(f, 1280, 0.82);
        const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'karya' });
        if (up && up.ok && up.url) {
          KaryaFormState.fotos.push(up.url);
          okN++;
          karyaRenderFotoDraft();
        } else {
          st.textContent = (up && up.message) || 'Gagal mengunggah foto.';
        }
      } catch (err) {
        st.textContent = err.message || 'Gagal mengompres gambar.';
      }
      KaryaFormState.uploading--;
    }
    if (okN === pick.length) {
      st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${okN} foto siap diterbitkan.</span>${files.length > room ? ' Sebagian dilewati (maks. 4).' : ''}`;
    }
    fileEl.value = '';
  };

  document.getElementById('form-karya').onsubmit = async (e) => {
    e.preventDefault();
    if (KaryaFormState.uploading > 0) {
      showToast('Tunggu unggahan foto selesai terlebih dahulu.', 'warning');
      return;
    }
    const tautan = document.getElementById('karya-video').value.trim();
    if (tautan && !karyaVideoHref(tautan)) {
      showToast('Tautan video harus https:// dari YouTube atau Google Drive.', 'error');
      return;
    }
    const payload = {
      judul: document.getElementById('karya-judul').value.trim(),
      jenis: document.getElementById('karya-jenis').value,
      mapel: document.getElementById('karya-mapel').value.trim(),
      keterangan: document.getElementById('karya-keterangan').value.trim(),
      isi_tulisan: document.getElementById('karya-tulisan').value.trim(),
      tautan_video: tautan,
      fotos: KaryaFormState.fotos.slice(0, 4),
      pilihan: document.getElementById('karya-pilihan').checked ? 'YA' : ''
    };
    if (cur) {
      payload.id_karya = cur.id_karya;
    } else {
      payload.id_siswa = document.getElementById('karya-id-siswa').value;
      if (!payload.id_siswa) { showToast('Pilih siswa terlebih dahulu.', 'error'); return; }
      const notifEl = document.getElementById('karya-notif');
      if (notifEl && notifEl.checked) payload.kirim_notif = true;
    }
    const res = await ApiClient.post(cur ? 'edit_karya' : 'tambah_karya', payload);
    if (res && res.ok) {
      closeModal();
      showToast(cur ? 'Karya diperbarui.' : 'Karya siswa berhasil diterbitkan.', 'success');
      await loadKarya(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan karya.', 'error');
    }
  };
}

'use strict';

/* ==========================================================================
 *  19. HALAMAN SEMUA MENU (IKON SVG GARIS BERSIH + PENCARIAN LANGSUNG)
 * ======================================================================== */
function getMenuGroups() {
  const b = AppState.beranda || {};
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const laporanAktif = b.laporan_aktif || 0;
  const skmPerlu = b.skm && b.skm.perlu_diisi ? 1 : 0;
  const koreksi = AppState.koreksiMenunggu || 0;

  const go = (tab, opts) => opts ? `switchTab(${ja(tab)}, ${JSON.stringify(opts).replace(/"/g, '&quot;')})` : `switchTab(${ja(tab)})`;

  if (isStaff()) {
    return [
      {
        title: 'Kelas',
        items: [
          { label: 'Presensi',      icon: 'i-check',  tone: 't1', badge: 0, go: go('operasional', { guruSubTab: 'presensi' }) },
          { label: 'Rekap',         icon: 'i-chart',  tone: 't2', badge: 0, go: go('operasional', { guruSubTab: 'rekap' }) },
          { label: 'Izin Siswa',    icon: 'i-send',   tone: 't3', badge: pendingIzin, go: go('operasional', { guruSubTab: 'izin' }) },
          { label: 'Kabar Pulang',  icon: 'i-bell',   tone: 't4', badge: 0, go: go('operasional', { guruSubTab: 'pulang' }) },
          { label: 'Buku Saku',     icon: 'i-user',   tone: 't5', badge: 0, go: go('operasional', { guruSubTab: 'biodata' }) },
          { label: 'Kartu Pelajar', icon: 'i-doc',    tone: 't2', badge: 0, go: go('kartu_pelajar') },
          { label: 'Koreksi Data',  icon: 'i-edit',   tone: 't6', badge: koreksi, go: go('operasional', { guruSubTab: 'koreksi' }) },
          { label: 'Siswa Baru',    icon: 'i-kids',   tone: 't1', badge: 0, go: 'openModalSiswaBaru()' }
        ]
      },
      {
        title: 'Belajar & Pembiasaan',
        items: [
          { label: 'Ujian Digital', icon: 'i-edit',    tone: 't2', badge: 0, go: go('ujian') },
          { label: 'Materi MPI',    icon: 'i-book',    tone: 't1', badge: 0, go: go('belajar') },
          { label: 'Karya Siswa',   icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') },
          { label: 'Jurnal',        icon: 'i-doc',     tone: 't3', badge: 0, go: "location.href='catatan.html'" },
          { label: 'GEMBIRA',       icon: 'i-star',    tone: 't5', badge: 0, go: 'bukaGembira()' },
          { label: '7KAIH',         icon: 'i-check',   tone: 't2', badge: 0, go: 'buka7Kaih()' }
        ]
      },
      {
        title: 'Informasi Sekolah',
        items: [
          { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
          { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
          { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
          { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) },
          { label: 'Dokumen',    icon: 'i-doc',  tone: 't5', badge: 0, go: go('dokumen') },
          { label: 'Kegiatan',   icon: 'i-flag', tone: 't2', badge: 0, go: 'bukaKegiatan()' },
          ...(isAdminUser() ? [{ label: 'Kelola Web', icon: 'i-news', tone: 't1', badge: 0, go: "location.href='web.html'" }] : [])
        ]
      },
      {
        title: isAdminUser() ? 'Layanan & Sistem' : 'Layanan',
        items: [
          ...(isAdminUser() ? [{ label: 'Persuratan', icon: 'i-doc', tone: 't3', badge: 0, go: go('persuratan') }] : []),
          { label: 'Lapor BSAN', icon: 'i-shield', tone: 't5', badge: laporanAktif, go: go('laporan') },
          { label: 'Survei SKM', icon: 'i-chart',  tone: 't6', badge: skmPerlu, go: go('skm') },
          ...(isAdminUser() ? [
            { label: 'Akun Pengguna', icon: 'i-user',   tone: 't1', badge: 0, go: go('operasional', { guruSubTab: 'akun' }) },
            { label: 'Pemeliharaan',  icon: 'i-shield', tone: 't3', badge: 0, go: 'openModalAdminSyncCache()' }
          ] : [])
        ]
      }
    ];
  }

  if (isSiswa()) {
    return [
      {
        title: 'Belajar',
        items: [
          { label: 'Materi MPI',    icon: 'i-book',    tone: 't1', badge: 0, go: go('belajar') },
          { label: 'Akademik',      icon: 'i-chart',   tone: 't2', badge: 0, go: go('akademik') },
          { label: 'Ujian',         icon: 'i-edit',    tone: 't3', badge: typeof ujianAktifCount === 'function' ? ujianAktifCount() : 0, go: go('ujian') },
          { label: 'Karya Siswa',   icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') }
        ]
      },
      {
        title: 'Informasi Sekolah',
        items: [
          { label: 'Agenda',        icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
          { label: 'Berita',        icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
          { label: 'Galeri',        icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
          { label: 'Pengumuman',    icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) }
        ]
      },
      {
        title: 'Identitas',
        items: [
          { label: 'Kartu Pelajar', icon: 'i-doc',  tone: 't1', badge: 0, go: go('kartu_pelajar') }
        ]
      }
    ];
  }

  // Orang Tua / Wali
  return [
    {
      title: 'Ananda & Belajar',
      items: [
        { label: 'Presensi',      icon: 'i-check',   tone: 't1', badge: 0, go: go('anak', { anakSubTab: 'presensi' }) },
        { label: 'Ajukan Izin',   icon: 'i-send',    tone: 't3', badge: 0, go: go('anak', { anakSubTab: 'izin' }) },
        { label: 'Biodata',       icon: 'i-user',    tone: 't4', badge: 0, go: go('anak', { anakSubTab: 'biodata' }) },
        { label: 'Akademik',      icon: 'i-chart',   tone: 't2', badge: 0, go: go('akademik') },
        { label: 'Perilaku',      icon: 'i-star',    tone: 't5', badge: 0, go: go('anak', { anakSubTab: 'gembira' }) },
        { label: 'Kartu Pelajar', icon: 'i-doc',     tone: 't2', badge: 0, go: go('kartu_pelajar') },
        { label: 'Materi MPI',    icon: 'i-book',    tone: 't1', badge: 0, go: go('belajar') },
        { label: 'Karya Siswa',   icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') }
      ]
    },
    {
      title: 'Informasi Sekolah',
      items: [
        { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
        { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
        { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
        { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) }
      ]
    },
    {
      title: 'Layanan',
      items: [
        { label: 'Dokumen',          icon: 'i-doc',    tone: 't5', badge: 0, go: go('dokumen') },
        { label: 'Permohonan Surat', icon: 'i-doc',    tone: 't3', badge: 0, go: go('persuratan') },
        { label: 'Lapor BSAN',       icon: 'i-shield', tone: 't5', badge: laporanAktif, go: go('laporan') },
        ...(b.skm ? [{ label: 'Survei SKM', icon: 'i-chart', tone: 't6', badge: skmPerlu, go: go('skm') }] : [])
      ]
    }
  ];
}

function menuFilterInput(val) {
  AppState.menuSearch = String(val || '');
  const box = document.getElementById('sis-menu-groups-wrap');
  if (box) box.innerHTML = renderMenuGroupsHtml(AppState.menuSearch);
}

function renderMenuGroupsHtml(query) {
  const q = String(query || '').trim().toLowerCase();
  const groups = getMenuGroups().map(g => ({
    title: g.title,
    items: q ? g.items.filter(it => it.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)) : g.items
  })).filter(g => g.items.length > 0);

  if (!groups.length) {
    return `
      <div class="sis-card p-8 text-center mt-5">
        <div class="flex justify-center sis-mute">${sisIcon('i-search', 32)}</div>
        <div class="text-sm font-bold mt-2">Menu tidak ditemukan</div>
        <p class="text-xs sis-mute mt-1">Coba kata kunci lain seperti Jadwal, Karya, Berita, atau Izin.</p>
      </div>`;
  }

  return groups.map(g => `
    <section class="mt-5">
      <div class="sis-menu-group">${esc(g.title)}</div>
      <div class="sis-menu-grid">
        ${g.items.map(it => `
          <button type="button" onclick="${it.go}" class="sis-menu-tile">
            <span class="sis-menu-ic sis-tone-${it.tone}">${sisIcon(it.icon, 26)}${it.badge > 0 ? `<span class="sis-menu-dot">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
            <span class="sis-menu-lbl">${esc(it.label)}</span>
          </button>`).join('')}
      </div>
    </section>`).join('');
}

function renderSemuaMenuView() {
  const roleSub = isStaff()
    ? (isAdminUser() ? 'Menu untuk admin & guru' : 'Menu untuk guru')
    : isSiswa() ? 'Menu untuk siswa' : 'Menu untuk orang tua';
  const backTab = AppState._prevTab && AppState._prevTab !== 'menu' ? AppState._prevTab : 'beranda';

  return `
    <div class="max-w-4xl mx-auto pb-16 view-enter">
      <div class="flex items-center gap-2.5 pt-1">
        <button type="button" onclick="switchTab(${ja(backTab)})" aria-label="Kembali"
          class="sis-back-btn shrink-0">
          ${sisIcon('i-back', 20)}
        </button>
        <label class="sis-menu-search flex-1 min-w-0">
        <span class="sis-mute shrink-0">${sisIcon('i-search', 20)}</span>
        <input type="search" value="${esc(AppState.menuSearch || '')}" oninput="sisDebounce('menu', () => menuFilterInput(this.value), 160)"
          placeholder="Cari menu…" autocomplete="off"
          class="w-full bg-transparent outline-none text-sm font-medium" />
        </label>
      </div>
      <div class="text-[11px] font-medium sis-mute mt-2 px-1">${esc(roleSub)}</div>

      <div id="sis-menu-groups-wrap">
        ${renderMenuGroupsHtml(AppState.menuSearch || '')}
      </div>
    </div>`;
}


/* ==================== MODAL TAMBAH SISWA BARU (SPMB OFFLINE -> MASTER_SISWA 7KAIH) ==================== */
function openModalSiswaBaru() {
  const old = document.getElementById('modalSiswaBaruOv');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'modalSiswaBaruOv';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,.55);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px';
  ov.innerHTML = `
    <div role="dialog" aria-modal="true" style="width:100%;max-width:460px;max-height:90vh;overflow-y:auto;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(15,23,42,.28);border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:14px 16px;border-bottom:3px solid #eab308;display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div>
          <div style="font-size:15px;font-weight:800">Tambah Siswa Baru</div>
          <div style="font-size:11px;opacity:.88">Langsung masuk ke Master_Siswa 7KAIH</div>
        </div>
        <button type="button" id="sbCloseBtn" style="background:rgba(255,255,255,.18);border:none;color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;cursor:pointer">×</button>
      </div>
      <div style="padding:14px 16px;display:flex;flex-direction:column;gap:12px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f1f5f9;padding:4px;border-radius:11px">
          <button type="button" id="sbTab1" style="padding:8px;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:#fff;color:#14532d;box-shadow:0 1px 3px rgba(0,0,0,.08)">Tambah Satuan</button>
          <button type="button" id="sbTab2" style="padding:8px;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:transparent;color:#64748b">Tempel dari Excel</button>
        </div>
        <div id="sbPane1" style="display:flex;flex-direction:column;gap:9px">
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">NIS *</label><input id="sbNis" type="text" placeholder="Contoh: 2627001" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Nama Lengkap Siswa *</label><input id="sbNama" type="text" placeholder="Nama lengkap sesuai akta" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Kelas *</label><select id="sbKelas" style="width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;background:#fff;box-sizing:border-box">${['1','2','3','4','5','6'].map(k=>`<option value="${k}">Kelas ${k}</option>`).join('')}</select></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">No. Absen (opsional)</label><input id="sbAbsen" type="number" min="1" placeholder="Otomatis" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          </div>
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Nama Orang Tua / Wali</label><input id="sbOrtu" type="text" placeholder="Nama wali siswa" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
        </div>
        <div id="sbPane2" style="display:none;flex-direction:column;gap:8px">
          <div style="font-size:11px;color:#475569;line-height:1.45;background:#f0fdf4;border:1px solid #dcfce7;padding:8px 10px;border-radius:10px">Salin baris dari Excel/Spreadsheet dengan urutan kolom:<br><b>NIS &nbsp;⇥&nbsp; Nama_Siswa &nbsp;⇥&nbsp; Kelas &nbsp;⇥&nbsp; No_Absen &nbsp;⇥&nbsp; Nama_Ortu</b></div>
          <textarea id="sbBulk" placeholder="2627001\tBudi Santoso\t1\t1\tSiti Aminah" style="width:100%;min-height:130px;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;line-height:1.5;box-sizing:border-box;font-family:monospace"></textarea>
          <div id="sbBulkInfo" style="font-size:11px;color:#64748b;font-weight:600">0 baris siap disimpan</div>
        </div>
        <div id="sbMsg" style="display:none;font-size:12px;padding:8px 10px;border-radius:9px;font-weight:600"></div>
        <button type="button" id="sbSaveBtn" style="width:100%;padding:11px;border:none;border-radius:11px;background:#166534;color:#fff;font-size:13px;font-weight:800;cursor:pointer">Simpan ke Master_Siswa</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.querySelector('#sbCloseBtn').onclick = close;

  let mode = 1;
  const t1 = ov.querySelector('#sbTab1'), t2 = ov.querySelector('#sbTab2');
  const p1 = ov.querySelector('#sbPane1'), p2 = ov.querySelector('#sbPane2');
  const setMode = m => {
    mode = m;
    p1.style.display = m === 1 ? 'flex' : 'none';
    p2.style.display = m === 2 ? 'flex' : 'none';
    t1.style.background = m === 1 ? '#fff' : 'transparent'; t1.style.color = m === 1 ? '#14532d' : '#64748b';
    t2.style.background = m === 2 ? '#fff' : 'transparent'; t2.style.color = m === 2 ? '#14532d' : '#64748b';
  };
  t1.onclick = () => setMode(1);
  t2.onclick = () => setMode(2);

  const parseBulk = () => String(ov.querySelector('#sbBulk').value || '').split(/\r?\n/)
    .map(l => l.trim()).filter(Boolean)
    .map(l => {
      const c = l.split('\t').map(x => x.trim());
      if (c.length < 3 || /^nis$/i.test(c[0])) return null;
      return { nis: c[0], nama_siswa: c[1], kelas: c[2], no_absen: c[3] || '', nama_ortu: c[4] || '' };
    }).filter(Boolean);
  ov.querySelector('#sbBulk').oninput = () => {
    ov.querySelector('#sbBulkInfo').textContent = `${parseBulk().length} baris siap disimpan`;
  };

  const msgEl = ov.querySelector('#sbMsg');
  const showMsg = (txt, ok) => {
    msgEl.style.display = 'block';
    msgEl.textContent = txt;
    msgEl.style.background = ok ? '#dcfce7' : '#fee2e2';
    msgEl.style.color = ok ? '#166534' : '#991b1b';
  };

  ov.querySelector('#sbSaveBtn').onclick = async () => {
    const btn = ov.querySelector('#sbSaveBtn');
    const items = mode === 1
      ? [{
          nis: ov.querySelector('#sbNis').value.trim(),
          nama_siswa: ov.querySelector('#sbNama').value.trim(),
          kelas: ov.querySelector('#sbKelas').value,
          no_absen: ov.querySelector('#sbAbsen').value.trim(),
          nama_ortu: ov.querySelector('#sbOrtu').value.trim()
        }]
      : parseBulk();
    if (!items.length || !items[0].nis || !items[0].nama_siswa) {
      return showMsg('Lengkapi NIS, Nama Lengkap, dan Kelas terlebih dahulu.', false);
    }
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    try {
      const res = await ApiClient.post('tambah_siswa_baru', { items });
      if (!res || !res.ok) return showMsg((res && (res.error || res.message)) || 'Gagal menyimpan siswa.', false);
      const dupTxt = res.skipped_dup ? ` (${res.skipped_dup} NIS duplikat dilewati)` : '';
      showMsg(`Berhasil menambah ${res.added} siswa${dupTxt}.`, true);
      if (typeof showToast === 'function') showToast(`${res.added} siswa baru ditambahkan.`, 'success');
      if (mode === 1) {
        ov.querySelector('#sbNis').value = '';
        ov.querySelector('#sbNama').value = '';
        ov.querySelector('#sbAbsen').value = '';
        ov.querySelector('#sbOrtu').value = '';
      } else {
        ov.querySelector('#sbBulk').value = '';
        ov.querySelector('#sbBulkInfo').textContent = '0 baris siap disimpan';
      }
    } catch (err) {
      showMsg(err.message || 'Gagal menghubungi server.', false);
    } finally {
      btn.disabled = false; btn.textContent = 'Simpan ke Master_Siswa';
    }
  };
}


/* ==========================================================================
 *  MODAL SEGARKAN CACHE SERVER (ADMIN — SIS v6.47)
 * ======================================================================== */
function openModalAdminSyncCache() {
  if (!isAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Admin yang dapat mengakses Pemeliharaan Sistem.', 'error');
    return;
  }
  const existing = document.getElementById('modalAdminSyncCache');
  if (existing) existing.remove();

  const ov = document.createElement('div');
  ov.id = 'modalAdminSyncCache';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px)';
  ov.innerHTML = `
    <div style="background:#fff;border-radius:18px;width:100%;max-width:480px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.22);overflow:hidden;border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0">
        <div>
          <div style="font-size:15px;font-weight:800;letter-spacing:.2px">Pemeliharaan Sistem (Admin)</div>
          <div style="font-size:12px;opacity:.88;margin-top:2px">Sync cache, tarik akun, nonaktifkan lulus &amp; backup Drive</div>
        </div>
        <button type="button" id="scCloseBtn" aria-label="Tutup" style="background:rgba(255,255,255,.16);border:none;color:#fff;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;line-height:1">×</button>
      </div>
      <div style="padding:16px;overflow-y:auto;font-size:13px;color:#334155;line-height:1.5;display:flex;flex-direction:column;gap:10px">
        <div id="scStatusMsg" style="display:none;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:600;word-break:break-word"></div>

        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#0f172a">1. Segarkan Cache Server</div>
            <div style="font-size:12px;color:#64748b">Bersihkan cache SIS setelah naik kelas / edit sheet.</div>
          </div>
          <button type="button" id="scSyncBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#166534;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Sync</button>
        </div>

        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#0f172a">2. Sinkron Akun</div>
            <div style="font-size:12px;color:#64748b">Tarik guru dari GEMBIRA &amp; siswa/ortu dari 7KAIH.</div>
          </div>
          <button type="button" id="scAkunBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Tarik Akun</button>
        </div>

        <div style="border:1px solid #fecaca;background:#fef2f2;border-radius:12px;padding:12px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div>
              <div style="font-weight:800;color:#991b1b">3. Nonaktifkan Akun Lulus</div>
              <div style="font-size:12px;color:#7f1d1d">Akun siswa/ortu di luar Master_Siswa (riwayat aman).</div>
            </div>
            <button type="button" id="scLulusPreviewBtn" style="padding:8px 12px;border-radius:10px;border:1px solid #fca5a5;background:#fff;color:#991b1b;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Cek Daftar</button>
          </div>
          <div id="scLulusBox" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed #fca5a5;font-size:12px;color:#7f1d1d">
            <div id="scLulusList" style="margin-bottom:8px;white-space:pre-line"></div>
            <button type="button" id="scLulusConfirmBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#b91c1c;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px">Ya, Nonaktifkan Sekarang</button>
          </div>
        </div>

        <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#92400e">4. Backup Spreadsheet SIS</div>
            <div style="font-size:12px;color:#a16207">Buat salinan lengkap file SIS ke Google Drive.</div>
          </div>
          <button type="button" id="scBackupBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#b45309;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Backup</button>
        </div>
        ${window.SIS_DEMO_MODE ? '' : `
        <div style="border:1px solid #bbf7d0;background:#f0fdf4;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#14532d">5. Kartu Login Awal (Sosialisasi)</div>
            <div style="font-size:12px;color:#166534">Cetak/unduh PDF A4 berisi akun orang tua, murid &amp; QR Code.</div>
          </div>
          <button type="button" id="scKartuLoginBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#166534;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Buat Kartu</button>
        </div>`}
      </div>
    </div>
  `;
  document.body.appendChild(ov);

  const close = () => ov.remove();
  ov.querySelector('#scCloseBtn').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

  const msgEl = ov.querySelector('#scStatusMsg');
  const showMsg = (htmlText, okFlag) => {
    msgEl.style.display = 'block';
    msgEl.style.background = okFlag ? '#dcfce7' : '#fee2e2';
    msgEl.style.color = okFlag ? '#14532d' : '#991b1b';
    msgEl.style.border = okFlag ? '1px solid #86efac' : '1px solid #fca5a5';
    msgEl.innerHTML = htmlText;
  };
  const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  let busy = false;
  const run = async (btn, labelBusy, fn) => {
    if (busy) return;
    busy = true;
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = labelBusy;
    try { await fn(); }
    catch (err) { showMsg(esc((err && err.message) || 'Gagal menghubungi server.'), false); }
    finally { busy = false; btn.disabled = false; btn.textContent = orig; }
  };

  ov.querySelector('#scSyncBtn').onclick = (e) => run(e.currentTarget, 'Sync...', async () => {
    const res = await ApiClient.post('admin_sync_data', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal menyegarkan cache.'), false);
    try { if (typeof CacheStore !== 'undefined' && typeof CacheStore.clear === 'function') CacheStore.clear(); } catch (_) {}
    showMsg(esc(res.message || 'Cache SIS berhasil disegarkan. Memuat ulang...'), true);
    if (typeof showToast === 'function') showToast('Cache server SIS berhasil disegarkan.', 'success');
    setTimeout(() => window.location.reload(), 900);
  });

  ov.querySelector('#scAkunBtn').onclick = (e) => run(e.currentTarget, 'Menarik...', async () => {
    const res = await ApiClient.post('admin_sync_akun', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal sinkron akun.'), false);
    showMsg(esc(res.message || 'Sinkronisasi akun selesai.'), true);
    if (typeof showToast === 'function') showToast('Sinkronisasi akun selesai.', 'success');
  });

  const lulusBox = ov.querySelector('#scLulusBox');
  const lulusList = ov.querySelector('#scLulusList');
  ov.querySelector('#scLulusPreviewBtn').onclick = (e) => run(e.currentTarget, 'Mengecek...', async () => {
    const res = await ApiClient.post('admin_nonaktifkan_lulus', { preview: true });
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal mengecek akun lulus.'), false);
    if (!res.count) {
      lulusBox.style.display = 'none';
      return showMsg(esc(res.message || 'Tidak ada akun yatim.'), true);
    }
    const extra = res.count > (res.sample || []).length ? `\n...dan ${res.count - res.sample.length} akun lainnya.` : '';
    lulusList.textContent = `Ditemukan ${res.count} akun aktif di luar Master_Siswa:\n` + (res.sample || []).join('\n') + extra;
    lulusBox.style.display = 'block';
    showMsg(`Pratinjau selesai: ${res.count} akun siap dinonaktifkan.`, true);
  });

  ov.querySelector('#scLulusConfirmBtn').onclick = (e) => run(e.currentTarget, 'Memproses...', async () => {
    const res = await ApiClient.post('admin_nonaktifkan_lulus', { preview: false });
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal menonaktifkan akun.'), false);
    lulusBox.style.display = 'none';
    showMsg(esc(res.message || 'Akun berhasil dinonaktifkan.'), true);
    if (typeof showToast === 'function') showToast(`${res.count || 0} akun dinonaktifkan.`, 'success');
  });

  ov.querySelector('#scBackupBtn').onclick = (e) => run(e.currentTarget, 'Backup...', async () => {
    const res = await ApiClient.post('admin_backup', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal backup SIS.'), false);
    const link = res.url ? ` — <a href="${esc(res.url)}" target="_blank" rel="noopener" style="color:#14532d;text-decoration:underline">Buka di Drive</a>` : '';
    showMsg(esc(res.message || 'Backup berhasil dibuat.') + link, true);
    if (typeof showToast === 'function') showToast('Backup SIS berhasil dibuat di Drive.', 'success');
  });

  const klBtn = ov.querySelector('#scKartuLoginBtn');
  if (klBtn) {
    klBtn.onclick = () => {
      close();
      openModalKartuLoginAwal();
    };
  }
}

/* ==========================================================================
 *  CETAK KARTU LOGIN AWAL SOSIALISASI (ADMIN ONLY — SIS v8.47)
 *  Username orang tua & murid sama (id_siswa / NIS), PIN awal berbeda:
 *  Orang Tua: 123456 · Murid: 112233 · QR Code offline ke portal SIS
 * ======================================================================== */
const _SIS_LOGIN_PORTAL_URL = 'https://sd1godegan.github.io/sis/';
const _SIS_LOGIN_QR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" shape-rendering="crispEdges"><rect width="33" height="33" fill="#fff"/><path d="M2,2h7v1h-7zM10,2h2v1h-2zM15,2h3v1h-3zM20,2h1v1h-1zM24,2h7v1h-7zM2,3h1v1h-1zM8,3h1v1h-1zM10,3h1v1h-1zM12,3h1v1h-1zM14,3h4v1h-4zM20,3h3v1h-3zM24,3h1v1h-1zM30,3h1v1h-1zM2,4h1v1h-1zM4,4h3v1h-3zM8,4h1v1h-1zM10,4h1v1h-1zM14,4h3v1h-3zM20,4h3v1h-3zM24,4h1v1h-1zM26,4h3v1h-3zM30,4h1v1h-1zM2,5h1v1h-1zM4,5h3v1h-3zM8,5h1v1h-1zM13,5h2v1h-2zM16,5h2v1h-2zM19,5h1v1h-1zM24,5h1v1h-1zM26,5h3v1h-3zM30,5h1v1h-1zM2,6h1v1h-1zM4,6h3v1h-3zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h4v1h-4zM17,6h1v1h-1zM19,6h1v1h-1zM21,6h1v1h-1zM24,6h1v1h-1zM26,6h3v1h-3zM30,6h1v1h-1zM2,7h1v1h-1zM8,7h1v1h-1zM11,7h2v1h-2zM15,7h2v1h-2zM19,7h1v1h-1zM22,7h1v1h-1zM24,7h1v1h-1zM30,7h1v1h-1zM2,8h7v1h-7zM10,8h1v1h-1zM12,8h1v1h-1zM14,8h1v1h-1zM16,8h1v1h-1zM18,8h1v1h-1zM20,8h1v1h-1zM22,8h1v1h-1zM24,8h7v1h-7zM12,9h2v1h-2zM16,9h1v1h-1zM21,9h2v1h-2zM2,10h1v1h-1zM5,10h7v1h-7zM13,10h1v1h-1zM15,10h5v1h-5zM23,10h1v1h-1zM26,10h1v1h-1zM28,10h3v1h-3zM3,11h1v1h-1zM6,11h2v1h-2zM9,11h2v1h-2zM12,11h2v1h-2zM16,11h1v1h-1zM20,11h2v1h-2zM25,11h2v1h-2zM28,11h2v1h-2zM2,12h2v1h-2zM5,12h1v1h-1zM8,12h3v1h-3zM12,12h1v1h-1zM16,12h1v1h-1zM20,12h1v1h-1zM24,12h1v1h-1zM28,12h1v1h-1zM2,13h3v1h-3zM7,13h1v1h-1zM9,13h3v1h-3zM13,13h2v1h-2zM16,13h2v1h-2zM19,13h5v1h-5zM26,13h2v1h-2zM30,13h1v1h-1zM6,14h1v1h-1zM8,14h1v1h-1zM11,14h1v1h-1zM13,14h1v1h-1zM15,14h2v1h-2zM18,14h1v1h-1zM20,14h3v1h-3zM24,14h2v1h-2zM30,14h1v1h-1zM3,15h2v1h-2zM6,15h1v1h-1zM10,15h1v1h-1zM12,15h1v1h-1zM14,15h1v1h-1zM19,15h2v1h-2zM24,15h7v1h-7zM2,16h4v1h-4zM8,16h2v1h-2zM13,16h2v1h-2zM16,16h2v1h-2zM19,16h1v1h-1zM21,16h1v1h-1zM24,16h3v1h-3zM28,16h1v1h-1zM30,16h1v1h-1zM3,17h1v1h-1zM5,17h1v1h-1zM10,17h1v1h-1zM12,17h1v1h-1zM15,17h3v1h-3zM20,17h2v1h-2zM24,17h1v1h-1zM26,17h1v1h-1zM28,17h1v1h-1zM30,17h1v1h-1zM4,18h1v1h-1zM7,18h2v1h-2zM11,18h2v1h-2zM21,18h2v1h-2zM27,18h1v1h-1zM2,19h1v1h-1zM5,19h1v1h-1zM7,19h1v1h-1zM9,19h1v1h-1zM11,19h1v1h-1zM17,19h2v1h-2zM20,19h2v1h-2zM25,19h2v1h-2zM28,19h2v1h-2zM2,20h2v1h-2zM6,20h3v1h-3zM10,20h1v1h-1zM12,20h1v1h-1zM15,20h3v1h-3zM19,20h4v1h-4zM24,20h4v1h-4zM30,20h1v1h-1zM2,21h3v1h-3zM6,21h2v1h-2zM9,21h1v1h-1zM11,21h2v1h-2zM15,21h1v1h-1zM17,21h1v1h-1zM23,21h1v1h-1zM25,21h4v1h-4zM2,22h4v1h-4zM7,22h3v1h-3zM11,22h1v1h-1zM13,22h3v1h-3zM17,22h1v1h-1zM19,22h1v1h-1zM22,22h8v1h-8zM10,23h1v1h-1zM12,23h1v1h-1zM15,23h1v1h-1zM17,23h1v1h-1zM19,23h2v1h-2zM22,23h1v1h-1zM26,23h2v1h-2zM2,24h7v1h-7zM10,24h1v1h-1zM12,24h2v1h-2zM15,24h1v1h-1zM17,24h2v1h-2zM21,24h2v1h-2zM24,24h1v1h-1zM26,24h2v1h-2zM2,25h1v1h-1zM8,25h1v1h-1zM10,25h1v1h-1zM12,25h1v1h-1zM15,25h1v1h-1zM18,25h2v1h-2zM21,25h2v1h-2zM26,25h1v1h-1zM29,25h2v1h-2zM2,26h1v1h-1zM4,26h3v1h-3zM8,26h1v1h-1zM10,26h4v1h-4zM15,26h1v1h-1zM18,26h1v1h-1zM20,26h8v1h-8zM29,26h2v1h-2zM2,27h1v1h-1zM4,27h3v1h-3zM8,27h1v1h-1zM10,27h1v1h-1zM13,27h8v1h-8zM22,27h2v1h-2zM30,27h1v1h-1zM2,28h1v1h-1zM4,28h3v1h-3zM8,28h1v1h-1zM11,28h1v1h-1zM14,28h2v1h-2zM17,28h1v1h-1zM19,28h1v1h-1zM21,28h1v1h-1zM23,28h1v1h-1zM25,28h2v1h-2zM28,28h3v1h-3zM2,29h1v1h-1zM8,29h1v1h-1zM11,29h1v1h-1zM16,29h3v1h-3zM23,29h3v1h-3zM27,29h2v1h-2zM30,29h1v1h-1zM2,30h7v1h-7zM10,30h1v1h-1zM17,30h2v1h-2zM21,30h2v1h-2zM24,30h4v1h-4z" fill="#0f172a"/></svg>';

function openModalKartuLoginAwal() {
  if (window.SIS_DEMO_MODE) {
    if (typeof showToast === 'function') showToast('Fitur Kartu Login Awal tidak tersedia di mode demo.', 'error');
    return;
  }
  if (!isAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Admin yang dapat membuat Kartu Login Awal.', 'error');
    return;
  }
  const existing = document.getElementById('modalKartuLoginAwal');
  if (existing) existing.remove();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const baseHref = (() => {
    try { return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); }
    catch (_) { return _SIS_LOGIN_PORTAL_URL; }
  })();
  const logoUrl = baseHref + 'logo-sekolah.png?v=8.47';

  const ov = document.createElement('div');
  ov.id = 'modalKartuLoginAwal';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(3px)';
  ov.innerHTML = `
    <div style="background:#fff;border-radius:18px;width:100%;max-width:760px;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.24);overflow:hidden;border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:15px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0">
        <div>
          <div style="font-size:15px;font-weight:800;letter-spacing:.2px">Kartu Login Awal (Sosialisasi)</div>
          <div style="font-size:12px;opacity:.9;margin-top:2px">Orang Tua PIN awal <b>123456</b> · Murid PIN awal <b>112233</b> · QR Code portal</div>
        </div>
        <button type="button" id="klCloseBtn" aria-label="Tutup" style="background:rgba(255,255,255,.16);border:none;color:#fff;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;line-height:1">×</button>
      </div>

      <div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f8fafc;flex-shrink:0">
        <select id="klKelasSel" style="height:38px;padding:0 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;background:#fff;min-width:150px">
          <option value="1">Kelas 1</option>
          <option value="2">Kelas 2</option>
          <option value="3">Kelas 3</option>
          <option value="4">Kelas 4</option>
          <option value="5">Kelas 5</option>
          <option value="6">Kelas 6</option>
          <option value="ALL">Semua Kelas (1–6)</option>
        </select>
        <input id="klSearchInp" type="search" placeholder="Cari nama atau NIS/ID..." style="flex:1;min-width:170px;height:38px;padding:0 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;color:#0f172a;background:#fff;outline:none" />
        <button type="button" id="klPrintBtn" disabled style="height:38px;padding:0 15px;border:none;border-radius:10px;background:#166534;color:#fff;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;opacity:.6">Cetak / PDF (A4)</button>
      </div>

      <div id="klMeta" style="padding:8px 16px;font-size:12px;color:#475569;background:#f0fdf4;border-bottom:1px solid #dcfce7;flex-shrink:0">
        Memuat data murid...
      </div>

      <div id="klPreview" style="padding:14px 16px;overflow-y:auto;flex:1;background:#f1f5f9"></div>
    </div>
  `;
  document.body.appendChild(ov);

  const close = () => ov.remove();
  ov.querySelector('#klCloseBtn').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

  const kelasSel = ov.querySelector('#klKelasSel');
  const searchInp = ov.querySelector('#klSearchInp');
  const printBtn = ov.querySelector('#klPrintBtn');
  const metaEl = ov.querySelector('#klMeta');
  const previewEl = ov.querySelector('#klPreview');

  const cache = {};
  let currentRows = [];

  function cardHtml(s) {
    const nama = String(s.nama_siswa || s.nama || '-').trim();
    const sid = String(s.id_siswa || s.nis || '-').trim();
    const kls = String(s.kelas || '').trim();
    return `
      <div class="kl-card">
        <div class="kl-hd">
          <img src="${esc(logoUrl)}" alt="" class="kl-logo" />
          <div class="kl-hd-txt">
            <div class="kl-sch">SD Negeri 1 Godegan</div>
            <div class="kl-sub">Kartu Login Awal Portal SIS</div>
          </div>
          <div class="kl-kls">Kls ${esc(kls)}</div>
        </div>
        <div class="kl-body">
          <div class="kl-info">
            <div class="kl-nama">${esc(nama)}</div>
            <div class="kl-acc">
              <div class="kl-role kl-ortu">ORANG TUA</div>
              <div class="kl-cred"><span>User</span><b>${esc(sid)}</b></div>
              <div class="kl-cred"><span>PIN awal</span><b>123456</b></div>
              <div class="kl-pin-new"><span>PIN baru</span><span class="kl-pin-box"></span></div>
            </div>
            <div class="kl-acc">
              <div class="kl-role kl-murid">MURID</div>
              <div class="kl-cred"><span>User</span><b>${esc(sid)}</b></div>
              <div class="kl-cred"><span>PIN awal</span><b>112233</b></div>
              <div class="kl-pin-new"><span>PIN baru</span><span class="kl-pin-box"></span></div>
            </div>
          </div>
          <div class="kl-qr-wrap">
            <div class="kl-qr">${_SIS_LOGIN_QR_SVG}</div>
            <div class="kl-qr-cap">Scan untuk masuk</div>
          </div>
        </div>
        <div class="kl-ft">
          <span>sd1godegan.github.io/sis</span>
          <b>Wajib ganti PIN &amp; catat di kotak</b>
        </div>
      </div>
    `;
  }

  function renderPreview() {
    const q = String(searchInp.value || '').trim().toLowerCase();
    const sel = kelasSel.value;
    let pool = [];
    if (sel === 'ALL') {
      ['1','2','3','4','5','6'].forEach(k => {
        (cache[k] || []).forEach(x => pool.push(x));
      });
    } else {
      pool = (cache[sel] || []).slice();
    }
    if (q) {
      pool = pool.filter(x => {
        const hay = `${x.nama_siswa || x.nama || ''} ${x.id_siswa || ''} ${x.nis || ''} ${x.nisn || ''}`.toLowerCase();
        return hay.includes(q);
      });
    }
    currentRows = pool;
    const pages = Math.max(1, Math.ceil(pool.length / 8));
    if (!pool.length) {
      metaEl.textContent = 'Tidak ada data murid yang sesuai filter.';
      printBtn.disabled = true;
      printBtn.style.opacity = '.55';
      previewEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:36px 12px;font-size:13px">Tidak ada kartu untuk ditampilkan.</div>';
      return;
    }
    metaEl.innerHTML = `Menampilkan <b>${pool.length}</b> kartu murid · Estimasi <b>${pages}</b> halaman A4 (8 kartu/halaman) · Semua kartu dilengkapi QR Code.`;
    printBtn.disabled = false;
    printBtn.style.opacity = '1';

    const style = `<style>
      .kl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}
      .kl-card{background:#fff;border:1.5px dashed #94a3b8;border-radius:10px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;color:#0f172a;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
      .kl-hd{display:flex;align-items:center;gap:7px;padding-bottom:5px;border-bottom:1.5px solid #166534}
      .kl-logo{width:24px;height:24px;object-fit:contain;flex:0 0 auto}
      .kl-hd-txt{flex:1;min-width:0}
      .kl-sch{font-size:10.5px;font-weight:800;color:#14532d;line-height:1.15}
      .kl-sub{font-size:8.5px;color:#475569;font-weight:600}
      .kl-kls{background:#166534;color:#fff;font-size:9px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap}
      .kl-body{display:flex;gap:8px;align-items:center}
      .kl-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
      .kl-nama{font-size:11.5px;font-weight:800;color:#0f172a;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .kl-acc{background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:3.5px 6px}
      .kl-role{font-size:7.5px;font-weight:800;letter-spacing:.4px;margin-bottom:1px}
      .kl-ortu{color:#166534}
      .kl-murid{color:#0f766e}
      .kl-cred{display:flex;justify-content:space-between;gap:6px;font-size:9.5px;line-height:1.25}
      .kl-cred span{color:#64748b;font-weight:600}
      .kl-cred b{font-family:ui-monospace,Consolas,monospace;font-size:10px;color:#0f172a;letter-spacing:.2px}
      .kl-pin-new{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:3px;font-size:8.5px;color:#475569;font-weight:700}
      .kl-pin-box{flex:1;max-width:96px;height:18px;border:1px solid #94a3b8;border-radius:4px;background:#fff}
      .kl-qr-wrap{flex:0 0 74px;display:flex;flex-direction:column;align-items:center;gap:2px}
      .kl-qr{width:70px;height:70px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;background:#fff;padding:2px}
      .kl-qr svg{width:100%;height:100%;display:block}
      .kl-qr-cap{font-size:7.2px;font-weight:700;color:#475569;text-align:center}
      .kl-ft{display:flex;justify-content:space-between;gap:6px;align-items:center;padding-top:4px;border-top:1px solid #e2e8f0;font-size:7.6px;color:#475569}
      .kl-ft b{color:#b45309;font-weight:700;text-align:right}
    </style>`;
    previewEl.innerHTML = style + `<div class="kl-grid">${pool.map(cardHtml).join('')}</div>`;
  }

  async function loadKelas(sel) {
    metaEl.textContent = sel === 'ALL' ? 'Memuat data murid Kelas 1–6...' : `Memuat data murid Kelas ${sel}...`;
    printBtn.disabled = true;
    printBtn.style.opacity = '.55';
    previewEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:32px;font-size:13px">Mengambil daftar murid dari server...</div>';
    try {
      const targets = sel === 'ALL' ? ['1','2','3','4','5','6'] : [sel];
      const need = targets.filter(k => !Array.isArray(cache[k]));
      if (need.length) {
        const results = await Promise.all(need.map(k => ApiClient.post('daftar_siswa', { kelas: k, since: '' }, { quiet: true })));
        need.forEach((k, idx) => {
          const r = results[idx];
          cache[k] = (r && r.ok && Array.isArray(r.siswa)) ? r.siswa : [];
        });
      }
      renderPreview();
    } catch (err) {
      metaEl.textContent = 'Gagal memuat data murid.';
      previewEl.innerHTML = `<div style="text-align:center;color:#b91c1c;padding:28px;font-size:13px">${esc((err && err.message) || 'Tidak dapat terhubung ke server.')}</div>`;
    }
  }

  function printA4() {
    if (!currentRows.length) return;
    const chunks = [];
    for (let i = 0; i < currentRows.length; i += 8) {
      chunks.push(currentRows.slice(i, i + 8));
    }
    const pagesHtml = chunks.map((grp) => `
      <section class="sheet">
        ${grp.map(cardHtml).join('')}
      </section>
    `).join('');
    const title = kelasSel.value === 'ALL' ? 'Kartu Login Awal SIS — Semua Kelas' : `Kartu Login Awal SIS — Kelas ${kelasSel.value}`;
    const docHtml = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8" /><title>${esc(title)}</title>
      <style>
        @page { size: A4 portrait; margin: 7mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        html, body { margin: 0; padding: 0; background: #fff; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #0f172a; }
        .no-print { padding: 10px 16px; background: #14532d; color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; }
        .no-print button { background: #fff; color: #14532d; border: none; border-radius: 8px; padding: 7px 14px; font-weight: 800; cursor: pointer; font-size: 13px; }
        .sheet { width: 196mm; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, 67mm); gap: 3.5mm; page-break-after: always; break-after: page; padding: 2mm 0; }
        .sheet:last-child { page-break-after: auto; break-after: auto; }
        .kl-card { background: #fff; border: 0.4mm dashed #64748b; border-radius: 3mm; padding: 3mm 3.4mm; display: flex; flex-direction: column; justify-content: space-between; gap: 1.8mm; overflow: hidden; }
        .kl-hd { display: flex; align-items: center; gap: 2mm; padding-bottom: 1.6mm; border-bottom: 0.5mm solid #166534; }
        .kl-logo { width: 7.5mm; height: 7.5mm; object-fit: contain; flex: 0 0 auto; }
        .kl-hd-txt { flex: 1; min-width: 0; }
        .kl-sch { font-size: 9.5pt; font-weight: 800; color: #14532d; line-height: 1.1; }
        .kl-sub { font-size: 7pt; color: #475569; font-weight: 600; }
        .kl-kls { background: #166534; color: #fff; font-size: 7.5pt; font-weight: 800; padding: 0.8mm 2.4mm; border-radius: 99px; white-space: nowrap; }
        .kl-body { display: flex; gap: 2.5mm; align-items: center; flex: 1; }
        .kl-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1.6mm; }
        .kl-nama { font-size: 10pt; font-weight: 800; color: #0f172a; line-height: 1.18; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .kl-acc { background: #f8fafc; border: 0.25mm solid #cbd5e1; border-radius: 2mm; padding: 1.4mm 2.2mm; }
        .kl-role { font-size: 6.4pt; font-weight: 800; letter-spacing: .3px; margin-bottom: 0.5mm; }
        .kl-ortu { color: #166534; }
        .kl-murid { color: #0f766e; }
        .kl-cred { display: flex; justify-content: space-between; gap: 2mm; font-size: 8pt; line-height: 1.25; }
        .kl-cred span { color: #64748b; font-weight: 600; }
        .kl-cred b { font-family: ui-monospace, Consolas, monospace; font-size: 8.5pt; color: #0f172a; }
        .kl-pin-new { display: flex; align-items: center; justify-content: space-between; gap: 2mm; margin-top: 0.9mm; font-size: 6.6pt; color: #475569; font-weight: 700; }
        .kl-pin-box { flex: 1; max-width: 28mm; height: 5.4mm; border: 0.3mm solid #64748b; border-radius: 1mm; background: #fff; }
        .kl-qr-wrap { flex: 0 0 24mm; display: flex; flex-direction: column; align-items: center; gap: 0.8mm; }
        .kl-qr { width: 22.5mm; height: 22.5mm; border: 0.25mm solid #cbd5e1; border-radius: 1.8mm; padding: 0.8mm; background: #fff; }
        .kl-qr svg { width: 100%; height: 100%; display: block; }
        .kl-qr-cap { font-size: 6.2pt; font-weight: 700; color: #475569; text-align: center; }
        .kl-ft { display: flex; justify-content: space-between; gap: 2mm; align-items: center; padding-top: 1.2mm; border-top: 0.25mm solid #cbd5e1; font-size: 6.5pt; color: #475569; }
        .kl-ft b { color: #b45309; font-weight: 700; text-align: right; }
        @media print { .no-print { display: none !important; } .sheet { padding: 0; } }
      </style></head><body>
      <div class="no-print"><span><b>${esc(title)}</b> · ${currentRows.length} kartu · ${chunks.length} halaman A4</span><button onclick="window.print()">Cetak / Simpan PDF</button></div>
      ${pagesHtml}
      <script>window.addEventListener('load',function(){setTimeout(function(){try{window.print();}catch(_){}},250);});<\/script>
    </body></html>`;
    const win = window.open('', '_blank');
    if (!win) {
      if (typeof showToast === 'function') showToast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak PDF.', 'error');
      return;
    }
    win.document.open();
    win.document.write(docHtml);
    win.document.close();
  }

  kelasSel.addEventListener('change', () => loadKelas(kelasSel.value));
  searchInp.addEventListener('input', renderPreview);
  printBtn.addEventListener('click', printA4);

  loadKelas('1');
}


/* ==================== AUTO-SSO GEMBIRA & 7KAIH (v6.97 — navigasi instan pola web.html/guru.html) ==================== */
function bukaGembira() { location.href = 'gembira.html'; }
function bukaKegiatan() { location.href = 'kegiatan.html'; }
function buka7Kaih() { location.href = '7kaih.html'; }

'use strict';

/* ==========================================================================
 *  20. KARTU PELAJAR DIGITAL & CETAK A4 (CR80: 85,6 × 54 mm)
 *  Tersedia untuk semua peran: Siswa, Orang Tua, Guru, dan Admin.
 *  Menggunakan endpoint yang sudah ada (get_biodata_anak / daftar_siswa).
 * ======================================================================== */

function kpFmtTgl(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const idx = parseInt(m[2], 10) - 1;
  return `${parseInt(m[3], 10)} ${bulan[idx] || m[2]} ${m[1]}`;
}

function kpInisial(nama) {
  const parts = String(nama || 'S').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'S';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function kpAlamatSingkat(x) {
  const parts = [];
  if (x.alamat) parts.push(String(x.alamat).trim());
  if (x.dusun && (!x.alamat || !String(x.alamat).toLowerCase().includes(String(x.dusun).toLowerCase()))) {
    parts.push(String(x.dusun).trim());
  }
  if (x.rt_rw) parts.push(`RT/RW ${String(x.rt_rw).trim()}`);
  return parts.join(', ') || '-';
}

function kpTtl(x) {
  const tp = String(x.tempat_lahir || '').trim();
  const tg = kpFmtTgl(x.tanggal_lahir);
  if (tp && tg) return `${tp}, ${tg}`;
  return tp || tg || '-';
}

function kpNisNisn(x) {
  const nis = String(x.nis || '').trim();
  const nisn = String(x.nisn || '').trim();
  if (nis && nisn) return `${nis} / ${nisn}`;
  return nis || nisn || '-';
}

function kpKelasList() {
  if (isAdminUser()) {
    const d = (AppState.beranda && AppState.beranda.kelas_daftar) || [];
    if (d.length) return d;
  }
  const raw = String((AppState.user && AppState.user.kelas) || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL' || raw.toUpperCase() === 'SEMUA') {
    return (AppState.beranda && AppState.beranda.kelas_daftar) || [];
  }
  return raw.split(',').map(k => k.trim()).filter(Boolean);
}

function kpEnsureState() {
  if (!AppState.kpData) AppState.kpData = {};
  if (AppState.kpKelas == null) {
    const list = kpKelasList();
    AppState.kpKelas = list.length ? list[0] : '';
  }
  if (AppState.kpQ == null) AppState.kpQ = '';
}

async function kpLoad(force = false) {
  kpEnsureState();
  if (!isStaff()) {
    if (!force && AppState.biodataData && Array.isArray(AppState.biodataData.anak)) {
      if (AppState.activeTab === 'kartu_pelajar') renderApp();
      return;
    }
    AppState.kpLoading = true;
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
    try {
      await loadBiodata(true);
    } finally {
      AppState.kpLoading = false;
      if (AppState.activeTab === 'kartu_pelajar') renderApp();
    }
    return;
  }

  const kls = AppState.kpKelas;
  if (!kls) return;
  const cached = AppState.kpData[kls];
  if (!force && cached && Array.isArray(cached.siswa)) {
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
    return;
  }
  AppState.kpLoading = true;
  if (AppState.activeTab === 'kartu_pelajar') renderApp();
  try {
    const res = await ApiClient.post('daftar_siswa', { kelas: kls, since: (cached && cached.v) || '' }, { quiet: true });
    if (res && res.ok) {
      if (!res.notModified) AppState.kpData[kls] = res;
    } else if (!cached) {
      showToast((res && res.message) || 'Gagal memuat data siswa.', 'error');
    }
  } catch (_) {
    if (!cached) showToast('Tidak dapat terhubung ke server.', 'error');
  } finally {
    AppState.kpLoading = false;
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
  }
}

function kpPilihKelas(kls) {
  kpEnsureState();
  AppState.kpKelas = String(kls || '');
  AppState.kpQ = '';
  kpLoad(false);
}

function kpCariInput(val) {
  AppState.kpQ = String(val || '');
  const wrap = document.getElementById('kp-list-wrap');
  if (!wrap) return;
  wrap.innerHTML = kpRenderStaffCards();
}

function kpPilihAnak(sid) {
  AppState.kpAnakId = String(sid || '');
  renderApp();
}


/* Generator Barcode Code 128B (SVG murni offline, ISO/IEC 15417) */
const _C128_PAT = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112"
];

function kpBarcodeSvg(rawVal) {
  const txt = String(rawVal || '').trim().replace(/[^\x20-\x7E]/g, '');
  if (!txt) return `<span class="kp-bc-empty">NIS belum diisi</span>`;
  const codes = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < txt.length; i++) {
    const v = txt.charCodeAt(i) - 32;
    codes.push(v);
    checksum += v * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop
  const quiet = 6;
  let x = quiet;
  let bars = '';
  for (let c = 0; c < codes.length; c++) {
    const pat = _C128_PAT[codes[c]];
    for (let j = 0; j < pat.length; j++) {
      const w = parseInt(pat[j], 10);
      if (j % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="30"/>`;
      x += w;
    }
  }
  const totalW = x + quiet;
  return `<div class="kp-bc-wrap"><svg class="kp-bc-svg" viewBox="0 0 ${totalW} 30" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Barcode NIS ${esc(txt)}">${bars}</svg><span class="kp-bc-txt">${esc(txt)}</span></div>`;
}

function kpPengesahan() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    nama: String(p.ks_nama || '').trim(),
    nip: String(p.ks_nip || '').trim(),
    ttd: safeHref(p.ks_ttd_url || ''),
    cap: safeHref(p.cap_url || ''),
    logoKiri: safeHref(p.logo_kiri_url || ''),
    logoKanan: safeHref(p.logo_kanan_url || ''),
    sekolahNama: String(p.sekolah_nama || 'SD NEGERI 1 GODEGAN').trim(),
    sekolahAlamat: String(p.sekolah_alamat || 'Godegan, Trimurti, Srandakan, Bantul').trim(),
    tgl: String(p.tgl_terbit || '').trim()
  };
}

function kpSignHtml() {
  const s = kpPengesahan();
  if (!s.nama && !s.nip && !s.ttd && !s.cap) return '';
  const imgs = (s.ttd ? `<img src="${esc(s.ttd)}" alt="TTD KS" class="kp-sign-ttd" />` : '') +
               (s.cap ? `<img src="${esc(s.cap)}" alt="Cap" class="kp-sign-cap" />` : '');
  return `<div class="kp-sign">
    ${s.tgl ? `<div class="kp-sign-tgl">${esc(s.tgl)}</div>` : ''}
    <div class="kp-sign-role">Kepala Sekolah</div>
    <div class="kp-sign-area">${imgs}</div>
    ${s.nama ? `<div class="kp-sign-nama">${esc(s.nama)}</div>` : ''}
    ${s.nip ? `<div class="kp-sign-nip">NIP. ${esc(s.nip)}</div>` : ''}
  </div>`;
}

function kpNamaCls(nama) {
  const n = String(nama || '').trim().length;
  if (n > 33) return ' kp-id-nama-sm';
  if (n > 27) return ' kp-id-nama-md';
  return '';
}

function kpCardHtml(x, showPrintBtn = false) {
  const escH = esc;
  const s = kpPengesahan();
  const foto = x.foto_url ? `<img src="${escH(safeHref(x.foto_url))}" alt="Foto ${escH(x.nama_siswa)}" class="kp-id-foto-img" />` : `<div class="kp-id-foto-ph">${escH(kpInisial(x.nama_siswa))}</div>`;
  const btn = showPrintBtn
    ? `<div class="kp-card-acts">
        <button type="button" onclick="kpCetakSatu(${ja(x.id_siswa)})" class="kp-card-act"><i class="ph-bold ph-printer"></i> Cetak Kartu</button>
        <button type="button" onclick="kpUnduhSatu(${ja(x.id_siswa)}, this)" class="kp-card-act kp-card-act-dl"><i class="ph-bold ph-download-simple"></i> Unduh PNG</button>
      </div>`
    : '';
  return `
    <div class="kp-id-wrap">
      <div class="kp-id-card">
        <div class="kp-id-kop">
          <img src="${escH(s.logoKiri || 'logo-sekolah.png')}" alt="Logo Kiri" class="kp-id-logo" />
          <div class="kp-id-kop-txt">
            <div class="kp-id-title">KARTU PELAJAR</div>
            <div class="kp-id-sch">${escH(s.sekolahNama)}</div>
            <div class="kp-id-sub">${escH(s.sekolahAlamat)}</div>
          </div>
          ${s.logoKanan ? `<img src="${escH(s.logoKanan)}" alt="Logo Kanan" class="kp-id-logo" />` : '<span class="kp-id-logo-sp" aria-hidden="true"></span>'}
        </div>
        <div class="kp-id-stripe"></div>
        <div class="kp-id-body">
          <div class="kp-id-foto">${foto}</div>
          <div class="kp-id-info">
            <div class="kp-id-nama${kpNamaCls(x.nama_siswa)}">${escH(x.nama_siswa || '-')}</div>
            <div class="kp-id-rows">
              <div><span>NIS / NISN</span><b>${escH(kpNisNisn(x))}</b></div>
              <div><span>Kelas</span><b>${escH(x.kelas || '-')}</b></div>
              <div><span>TTL</span><b>${escH(kpTtl(x))}</b></div>
              <div><span>Alamat</span><b class="kp-id-addr">${escH(kpAlamatSingkat(x))}</b></div>
            </div>
          </div>
        </div>
        <div class="kp-id-foot">
          <div class="kp-id-foot-left">
            ${kpBarcodeSvg(x.nis)}
          </div>
          ${kpSignHtml()}
        </div>
      </div>
      ${btn}
    </div>
  `;
}

function kpGetFilteredStaffList() {
  const kls = AppState.kpKelas;
  const cached = AppState.kpData && AppState.kpData[kls];
  const list = (cached && Array.isArray(cached.siswa)) ? cached.siswa : [];
  const q = String(AppState.kpQ || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(x =>
    String(x.nama_siswa || '').toLowerCase().includes(q) ||
    String(x.nisn || '').toLowerCase().includes(q) ||
    String(x.nis || '').toLowerCase().includes(q) ||
    String(x.id_siswa || '').toLowerCase().includes(q)
  );
}

function kpRenderStaffCards() {
  if (AppState.kpLoading) {
    return `<div class="p-8 text-center text-sm text-slate-500"><i class="ph ph-spinner animate-spin text-2xl mb-2 inline-block"></i><div>Memuat data siswa...</div></div>`;
  }
  const list = kpGetFilteredStaffList();
  if (!list.length) {
    return `<div class="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">Tidak ada data siswa yang cocok.</div>`;
  }
  return `<div class="kp-preview-grid">${list.map(x => kpCardHtml(x, true)).join('')}</div>`;
}

function kpCetakDaftar(list, judul) {
  if (!list || !list.length) {
    showToast('Tidak ada kartu untuk dicetak.', 'warning');
    return;
  }
  const w = window.open('', '_blank');
  if (!w) {
    showToast('Izinkan pop-up browser untuk mencetak Kartu Pelajar.', 'warning');
    return;
  }
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const cards = list.map(x => kpCardHtml(x, false)).join('');
  w.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<base href="${esc(baseHref)}" />
<title>${esc(judul)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif; background: #fff; color: #0f172a; }
  .p-head { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 5px; margin-bottom: 8mm; border-bottom: 1px solid #cbd5e1; }
  .p-head h1 { font-size: 13px; margin: 0; }
  .p-head span { font-size:11px; color: #475569; }
  .p-grid { display: grid; grid-template-columns: repeat(2, 85.6mm); gap: 8mm 10mm; justify-content: center; }
  .kp-id-wrap { break-inside: avoid; page-break-inside: avoid; }
  .kp-id-card {
    width: 85.6mm; height: 54mm; border: 0.4mm solid #14532d; border-radius: 3mm;
    overflow: hidden; background: #fff; display: flex; flex-direction: column;
    outline: 0.3mm dashed #94a3b8; outline-offset: 2mm;
  }
  .kp-id-kop { display: grid; grid-template-columns: 8.5mm minmax(0, 1fr) 8.5mm; align-items: center; gap: 2mm; padding: 1.9mm 3mm; background: linear-gradient(135deg, #14532d 0%, #166534 100%); color: #fff; }
  .kp-id-logo { width: 8.5mm; height: 8.5mm; object-fit: contain; background: #fff; border-radius: 1.5mm; padding: 0.5mm; flex: 0 0 auto; }
  .kp-id-logo-sp { width: 8.5mm; height: 8.5mm; }
  .kp-id-kop-txt { line-height: 1.15; min-width: 0; text-align: center; }
  .kp-id-title { font-size: 9pt; font-weight: 800; letter-spacing: .08em; }
  .kp-id-sch { font-size: 8.2pt; font-weight: 700; }
  .kp-id-sub { font-size: 6pt; opacity: .9; }
  .kp-id-stripe { height: 1.1mm; background: #eab308; }
  .kp-id-body { flex: 1; display: flex; gap: 2.8mm; padding: 2.4mm 3.2mm 1.8mm; align-items: flex-start; min-height: 0; overflow: hidden; }
  .kp-id-foto { width: 15.8mm; height: 20.0mm; border: 0.3mm solid #cbd5e1; border-radius: 1.8mm; overflow: hidden; background: #f1f5f9; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; align-self: flex-start; }
  .kp-id-foto-img { width: 100%; height: 100%; object-fit: cover; }
  .kp-id-foto-ph { font-size: 13pt; font-weight: 800; color: #166534; }
  .kp-id-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  .kp-id-nama { font-size: 8.2pt; font-weight: 800; color: #0f172a; line-height: 1.14; margin-bottom: 1.3mm; text-transform: uppercase; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .kp-id-nama-md { font-size: 7.5pt; line-height: 1.12; margin-bottom: 1.0mm; }
  .kp-id-nama-sm { font-size: 6.8pt; line-height: 1.1; margin-bottom: 0.8mm; }
  .kp-id-rows { display: flex; flex-direction: column; gap: 0.65mm; font-size: 6.1pt; line-height: 1.18; }
  .kp-id-rows > div { display: grid; grid-template-columns: 15mm 1fr; gap: 1mm; }
  .kp-id-rows span { color: #475569; font-weight: 600; }
  .kp-id-rows b { color: #0f172a; font-weight: 700; min-width: 0; }
  .kp-id-addr { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .kp-id-foot { flex: 0 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 2mm; padding: 1.8mm 3mm 1.2mm; height: 15.2mm; box-sizing: border-box; background: #fff; border-top: 0.25mm solid #cbd5e1; font-size: 5.6pt; color: #14532d; font-weight: 700; } .kp-id-foot-meta { display: flex; flex-direction: column; gap: 0.4mm; line-height: 1.15; } .kp-id-foot-sub { font-size: 5pt; color: #64748b; font-weight: 600; } .kp-bc-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; padding: 0.4mm 0.8mm; } .kp-bc-svg { height: 7.4mm; width: 41mm; display: block; fill: #000; } .kp-bc-txt { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 5.8pt; font-weight: 700; letter-spacing: .18em; color: #0f172a; line-height: 1.1; margin-top: 0.4mm; } .kp-bc-empty { font-size: 5.2pt; color: #94a3b8; font-style: italic; } .kp-id-foot-left { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; min-width: 0; } .kp-sign { position: relative; text-align: center; line-height: 1.08; min-width: 28mm; max-width: 34mm; flex: 0 0 auto; } .kp-sign-tgl { font-size: 4.5pt; color: #334155; font-weight: 500; } .kp-sign-role { font-size: 4.7pt; color: #0f172a; font-weight: 700; } .kp-sign-area { position: relative; z-index: 10; height: 5.2mm; display: flex; align-items: center; justify-content: center; margin: 0.15mm 0; } .kp-sign-cap { position: absolute; left: 0.2mm; top: auto; height: 10.8mm; width: auto; opacity: .88; pointer-events: none; z-index: 10; } .kp-sign-ttd { position: relative; z-index: 1; height: 8.8mm; width: auto; max-width: 22mm; object-fit: contain; } .kp-sign-nama { font-size: 4.7pt; font-weight: 800; color: #0f172a; text-decoration: underline; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .kp-sign-nip { font-size: 4.2pt; color: #475569; font-weight: 600; }
  @media screen { body { padding: 16px; background: #f1f5f9; } }
</style>
</head>
<body>
  <div class="p-head">
    <h1>${esc(judul)}</h1>
    <span>Ukuran CR80 (85,6 × 54 mm) · ${list.length} kartu · Gunting mengikuti garis putus-putus</span>
  </div>
  <div class="p-grid">${cards}</div>
  <script>
    window.addEventListener('load', () => { setTimeout(() => window.print(), 220); });
  <\/script>
</body>
</html>`);
  w.document.close();
}


/* ---------- UNDUH PNG 600 DPI (CR80: 85.6 × 54 mm) ---------- */
function kpFindItemById(sid) {
  if (isStaff()) {
    const list = kpGetFilteredStaffList();
    return list.find(x => String(x.id_siswa) === String(sid)) || null;
  }
  const anak = (AppState.biodataData && AppState.biodataData.anak) || [];
  return anak.find(x => String(x.id_siswa) === String(sid)) || anak[0] || null;
}

function kpLoadImg(url, useCors = true) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 9000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

function kpRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function kpWrapLines(ctx, text, maxW, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = cur + ' ' + words[i];
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let tail = rest;
        while (ctx.measureText(tail).width > maxW && tail.length > 3) {
          tail = tail.slice(0, -1);
        }
        if (tail !== rest && tail.length > 1) tail = tail.slice(0, -1) + '…';
        lines.push(tail);
        return lines;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function kpDrawImageCover(ctx, img, x, y, w, h) {
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > br) {
    sw = img.naturalHeight * br;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / br;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const _kpDataUrlCache = {};
async function kpFetchDataUrls(urls) {
  const uniq = Array.from(new Set(urls.filter(u => u && /^https:\/\//i.test(u))));
  const need = uniq.filter(u => !(u in _kpDataUrlCache));
  if (need.length) {
    try {
      const r = await ApiClient.post('get_aset_base64', { urls: need }, { quiet: true });
      if (r && r.ok && r.items) {
        need.forEach(u => { if (r.items[u]) _kpDataUrlCache[u] = r.items[u]; });
      }
    } catch (_) {}
  }
  const out = {};
  uniq.forEach(u => { out[u] = _kpDataUrlCache[u] || u; });
  return out;
}

async function kpRenderCardCanvas(item) {
  const DPI = 600;
  const mm = v => v * DPI / 25.4;
  const pt = v => v * DPI / 72;
  const W = Math.round(mm(85.6));
  const H = Math.round(mm(54));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const s = kpPengesahan();

  const fotoUrl = safeHref(item.foto_url || '');
  const kiriUrl = s.logoKiri || 'logo-sekolah.png';
  const proxyMap = await kpFetchDataUrls([kiriUrl, s.logoKanan, fotoUrl, s.cap, s.ttd]);
  const srcFor = (u) => {
    if (!u) return '';
    const mapped = proxyMap[u] || u;
    return mapped;
  };
  const loadSafe = (u, isLocal) => {
    if (!u) return Promise.resolve(null);
    const src = srcFor(u);
    const useCors = !isLocal && !src.startsWith('data:');
    return kpLoadImg(src, useCors);
  };
  const [logoImg, logoKananImg, fotoImg, capImg, ttdImg] = await Promise.all([
    loadSafe(kiriUrl, kiriUrl === 'logo-sekolah.png'),
    s.logoKanan ? loadSafe(s.logoKanan, false) : Promise.resolve(null),
    fotoUrl ? loadSafe(fotoUrl, false) : Promise.resolve(null),
    s.cap ? loadSafe(s.cap, false) : Promise.resolve(null),
    s.ttd ? loadSafe(s.ttd, false) : Promise.resolve(null)
  ]);
  const missingAssets = [];
  if (s.cap && !capImg) missingAssets.push('cap');
  if (s.ttd && !ttdImg) missingAssets.push('TTD');
  if (fotoUrl && !fotoImg) missingAssets.push('foto');

  const cardR = mm(3);
  ctx.save();
  kpRoundRect(ctx, 0, 0, W, H, cardR);
  ctx.clip();

  // Background putih
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Header gradient (kop)
  const kopH = mm(12.4);
  const grad = ctx.createLinearGradient(0, 0, W, kopH);
  grad.addColorStop(0, '#14532d');
  grad.addColorStop(1, '#166534');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, kopH);

  // Logo kotak putih
  const logoSz = mm(8.5);
  const logoX = mm(3), logoY = (kopH - logoSz) / 2;
  ctx.fillStyle = '#ffffff';
  kpRoundRect(ctx, logoX, logoY, logoSz, logoSz, mm(1.5));
  ctx.fill();
  if (logoImg) {
    const pad = mm(0.5);
    const ratio = Math.min((logoSz - pad * 2) / logoImg.naturalWidth, (logoSz - pad * 2) / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * ratio, dh = logoImg.naturalHeight * ratio;
    ctx.drawImage(logoImg, logoX + (logoSz - dw) / 2, logoY + (logoSz - dh) / 2, dw, dh);
  }

  // Logo kanan (opsional)
  if (logoKananImg) {
    const rLogoX = W - mm(3) - logoSz;
    ctx.fillStyle = '#ffffff';
    kpRoundRect(ctx, rLogoX, logoY, logoSz, logoSz, mm(1.5));
    ctx.fill();
    const pad = mm(0.5);
    const ratio = Math.min((logoSz - pad * 2) / logoKananImg.naturalWidth, (logoSz - pad * 2) / logoKananImg.naturalHeight);
    const dw = logoKananImg.naturalWidth * ratio, dh = logoKananImg.naturalHeight * ratio;
    ctx.drawImage(logoKananImg, rLogoX + (logoSz - dw) / 2, logoY + (logoSz - dh) / 2, dw, dh);
  }

  // Teks kop rata tengah
  const cx = W / 2;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `800 ${pt(9)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText('KARTU PELAJAR', cx, mm(2.1));
  ctx.font = `700 ${pt(8.2)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(s.sekolahNama, cx, mm(5.6));
  ctx.globalAlpha = 0.9;
  ctx.font = `500 ${pt(5.8)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(s.sekolahAlamat, cx, mm(8.9));
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  // Strip kuning emas
  const stripeY = kopH;
  const stripeH = mm(1.1);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, stripeY, W, stripeH);

  // Body & footer boundary
  const bodyTop = stripeY + stripeH;
  const footH = mm(14.4);
  const footY = H - footH;

  // Foto siswa
  const fx = mm(3.2), fw = mm(16.5), fh = mm(21);
  const fy = bodyTop + (footY - bodyTop - fh) / 2;
  ctx.save();
  kpRoundRect(ctx, fx, fy, fw, fh, mm(1.8));
  ctx.fillStyle = '#f1f5f9';
  ctx.fill();
  ctx.clip();
  if (fotoImg) {
    kpDrawImageCover(ctx, fotoImg, fx, fy, fw, fh);
  } else {
    ctx.fillStyle = '#166534';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${pt(13)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(kpInisial(item.nama_siswa), fx + fw / 2, fy + fh / 2);
  }
  ctx.restore();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = mm(0.3);
  kpRoundRect(ctx, fx, fy, fw, fh, mm(1.8));
  ctx.stroke();

  // Biodata siswa
  const ix = fx + fw + mm(3);
  const iw = W - ix - mm(3.2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0f172a';
  const namaStr = String(item.nama_siswa || '-').trim().toUpperCase();
  const namaPt = namaStr.length > 33 ? 6.8 : (namaStr.length > 27 ? 7.5 : 8.2);
  ctx.font = `800 ${pt(namaPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  const namaLines = kpWrapLines(ctx, namaStr, iw, 2);
  let cy = fy;
  const namaLH = pt(namaPt * 1.15);
  namaLines.forEach((ln) => {
    ctx.fillText(ln, ix, cy);
    cy += namaLH;
  });
  cy += mm(namaLines.length > 1 ? 0.7 : 1.2);

  const labelW = mm(15.2);
  const valW = iw - labelW - mm(1);
  const rows = [
    ['NIS / NISN', kpNisNisn(item), 1],
    ['Kelas', String(item.kelas || '-'), 1],
    ['TTL', kpTtl(item), 1],
    ['Alamat', kpAlamatSingkat(item), 2]
  ];
  const rowPt = namaLines.length > 1 ? 6.0 : 6.3;
  const rowLH = pt(rowPt * 1.2);
  rows.forEach(([lbl, val, maxL]) => {
    ctx.fillStyle = '#475569';
    ctx.font = `600 ${pt(rowPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(lbl, ix, cy);
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${pt(rowPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    const vLines = kpWrapLines(ctx, val, valW, maxL);
    vLines.forEach((vl, idx) => {
      ctx.fillText(vl, ix + labelW + mm(1), cy + idx * rowLH);
    });
    cy += Math.max(1, vLines.length) * rowLH + mm(namaLines.length > 1 ? 0.55 : 0.75);
  });

  // Garis atas footer
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, footY, W, Math.max(1, Math.round(mm(0.25))));

  // Area tanda tangan (kanan) & barcode (kiri)
  const signW = mm(32);
  const signX = W - mm(3) - signW;
  const signCenterX = signX + signW / 2;

  // Barcode Code 128B (kiri)
  const bcAreaX = mm(3);
  const bcAreaW = signX - bcAreaX - mm(2);
  const bcRaw = String(item.nis || '').trim().replace(/[^\x20-\x7E]/g, '');
  if (bcRaw) {
    const codes = [104];
    let checksum = 104;
    for (let i = 0; i < bcRaw.length; i++) {
      const v = bcRaw.charCodeAt(i) - 32;
      codes.push(v);
      checksum += v * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106);
    const quiet = 6;
    let totalModules = quiet * 2;
    for (let cIdx = 0; cIdx < codes.length; cIdx++) {
      const pat = _C128_PAT[codes[cIdx]];
      for (let j = 0; j < pat.length; j++) totalModules += parseInt(pat[j], 10);
    }
    const bcDrawW = Math.min(mm(41), bcAreaW);
    const bcDrawH = mm(7.4);
    const bcX = bcAreaX + (bcAreaW - bcDrawW) / 2;
    const bcY = footY + mm(1.6);
    const modW = bcDrawW / totalModules;
    let cursor = bcX + quiet * modW;
    ctx.fillStyle = '#000000';
    for (let cIdx = 0; cIdx < codes.length; cIdx++) {
      const pat = _C128_PAT[codes[cIdx]];
      for (let j = 0; j < pat.length; j++) {
        const w = parseInt(pat[j], 10) * modW;
        if (j % 2 === 0) ctx.fillRect(cursor, bcY, w, bcDrawH);
        cursor += w;
      }
    }
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${pt(5.8)}px ui-monospace, SFMono-Regular, Consolas, monospace`;
    ctx.fillText(bcRaw, bcAreaX + bcAreaW / 2, bcY + bcDrawH + mm(0.6));
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 500 ${pt(5.2)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText('NIS belum diisi', bcAreaX + bcAreaW / 2, footY + footH / 2);
  }

  // Pengesahan KS (kanan) — proporsional dengan CR80 cetak v5.96
  if (s.nama || s.nip || s.ttd || s.cap) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let sy = footY + mm(0.8);
    if (s.tgl) {
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${pt(4.4)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      ctx.fillText(s.tgl, signCenterX, sy);
      sy += pt(4.9);
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${pt(4.6)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText('Kepala Sekolah', signCenterX, sy);
    sy += pt(4.8);

    const areaH = mm(6.0);
    const areaMidY = sy + areaH / 2;

    if (ttdImg) {
      let th = mm(8.8);
      let tw = th * (ttdImg.naturalWidth / ttdImg.naturalHeight);
      const maxTw = mm(22);
      if (tw > maxTw) {
        tw = maxTw;
        th = tw * (ttdImg.naturalHeight / ttdImg.naturalWidth);
      }
      ctx.drawImage(ttdImg, signCenterX - tw / 2, areaMidY - th / 2, tw, th);
    }

    const nameY = footY + footH - mm(4.5);
    if (s.nama) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 ${pt(4.6)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      const nLine = kpWrapLines(ctx, s.nama, signW, 1)[0] || s.nama;
      ctx.fillText(nLine, signCenterX, nameY);
      const nw = Math.min(signW, ctx.measureText(nLine).width);
      ctx.fillRect(signCenterX - nw / 2, nameY + pt(4.9), nw, Math.max(1, mm(0.14)));
    }
    if (s.nip) {
      ctx.fillStyle = '#475569';
      ctx.font = `600 ${pt(4.1)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      ctx.fillText(`NIP. ${s.nip}`, signCenterX, nameY + pt(5.4));
    }
    if (capImg) {
      const ch = mm(10.8);
      const cw = ch * (capImg.naturalWidth / capImg.naturalHeight);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.88;
      ctx.drawImage(capImg, signX + mm(3), areaMidY - ch / 2, cw, ch);
      ctx.restore();
    }
  }

  ctx.restore();

  // Border luar kartu
  const bw = mm(0.4);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = bw;
  kpRoundRect(ctx, bw / 2, bw / 2, W - bw, H - bw, cardR);
  ctx.stroke();

  c._missingAssets = missingAssets;
  return c;
}

async function kpUnduhSatu(sid, btn = null) {
  const item = kpFindItemById(sid);
  if (!item) return;
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Menyiapkan...';
  }
  try {
    const canvas = await kpRenderCardCanvas(item);
    const blob = await new Promise((resolve, reject) => {
      try {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error('empty_blob')), 'image/png');
      } catch (err) {
        reject(err);
      }
    });
    const safeName = String(item.nama_siswa || 'siswa').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'siswa';
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `Kartu_Pelajar_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const miss = (canvas && canvas._missingAssets) || [];
    if (miss.length) {
      showToast(`PNG terunduh, tetapi ${miss.join('/')} gagal dimuat (pastikan backend v4.22.17 sudah di-deploy).`, 'warning');
    } else {
      showToast('Kartu Pelajar (PNG 600 DPI) berhasil diunduh.', 'success');
    }
  } catch (err) {
    const isCors = err && (err.name === 'SecurityError' || /tainted|cross-origin/i.test(String(err.message || '')));
    const isFileProto = location.protocol === 'file:';
    showToast(
      isFileProto
        ? 'Unduh PNG diblokir browser saat dibuka dari file lokal (file://). Buka lewat GitHub Pages atau gunakan Cetak Kartu → Simpan sebagai PDF.'
        : (isCors
            ? 'Gambar eksternal (foto/cap/TTD) membatasi ekspor PNG langsung. Gunakan Cetak Kartu → Simpan sebagai PDF.'
            : 'Gagal membuat gambar Kartu Pelajar. Coba lagi atau gunakan Cetak Kartu.'),
      'warning',
      6000
    );
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }
}

function kpCetakSatu(sid) {
  let item = null;
  if (isStaff()) {
    const list = kpGetFilteredStaffList();
    item = list.find(x => String(x.id_siswa) === String(sid));
  } else {
    const anak = (AppState.biodataData && AppState.biodataData.anak) || [];
    item = anak.find(x => String(x.id_siswa) === String(sid)) || anak[0];
  }
  if (!item) return;
  kpCetakDaftar([item], `Kartu Pelajar — ${item.nama_siswa || ''}`);
}

function kpCetakSemua() {
  const list = kpGetFilteredStaffList();
  kpCetakDaftar(list, `Kartu Pelajar — Kelas ${AppState.kpKelas || 'Semua'}`);
}

function renderKartuPelajarView() {
  kpEnsureState();
  const isAdm = isAdminUser();

  if (isStaff()) {
    const klsList = kpKelasList();
    const selHtml = klsList.length
      ? `<select onchange="kpPilihKelas(this.value)" class="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none">
          ${klsList.map(k => `<option value="${esc(k)}" ${k === AppState.kpKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
        </select>`
      : `<span class="text-xs text-slate-500">Belum ada kelas</span>`;

    return `
      <div class="view-enter space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            ${sisBackBtn('kartu_pelajar')}
            <div class="min-w-0">
              <div class="flex items-center gap-3">${sisBackBtn('kartu_pelajar')}<h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1></div>
              <p class="text-xs text-slate-500 mt-0.5">${isAdm ? 'Cetak kartu pelajar resmi (CR80) untuk semua kelas.' : 'Cetak kartu pelajar resmi (CR80) untuk siswa kelas Anda.'}</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${selHtml}
            <button type="button" onclick="kpLoad(true)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
              <i class="ph-bold ph-arrows-clockwise"></i> Segarkan
            </button>
            <button type="button" onclick="kpCetakSemua()" class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <i class="ph-bold ph-printer"></i> Cetak Kelas (A4)
            </button>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-3">
          <input type="search" value="${esc(AppState.kpQ || '')}" oninput="sisDebounce('kp', () => kpCariInput(this.value), 200)"
            placeholder="Cari nama siswa, NIS, atau NISN..."
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>

        ${isAdm ? `<div class="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed">Pengesahan kartu (nama KS, NIP, TTD, cap, dan tanggal terbit) diatur di tab <b>Konfigurasi</b> spreadsheet SIS: <code>KS_NAMA</code>, <code>KS_NIP</code>, <code>KS_TTD_URL</code>, <code>CAP_SEKOLAH_URL</code>, dan <code>KARTU_TGL_TERBIT</code>.</div>` : ""}
        <div id="kp-list-wrap">${kpRenderStaffCards()}</div>
      </div>
    `;
  }

  // Siswa & Orang Tua
  const anak = (AppState.biodataData && Array.isArray(AppState.biodataData.anak)) ? AppState.biodataData.anak : [];
  if (AppState.kpLoading && !anak.length) {
    return `<div class="view-enter p-10 text-center text-sm text-slate-500"><i class="ph ph-spinner animate-spin text-2xl mb-2 inline-block"></i><div>Memuat Kartu Pelajar...</div></div>`;
  }
  if (!anak.length) {
    return `
      <div class="view-enter space-y-4">
        <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
        <div class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          Data siswa belum tersedia. Coba tekan tombol segarkan di bawah.
          <div class="mt-3">
            <button type="button" onclick="kpLoad(true)" class="px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">Muat Ulang</button>
          </div>
        </div>
      </div>
    `;
  }

  const activeId = AppState.kpAnakId || (AppState.selectedChildId || anak[0].id_siswa);
  const current = anak.find(x => String(x.id_siswa) === String(activeId)) || anak[0];

  const switcher = anak.length > 1
    ? `<div class="flex flex-wrap gap-2">${anak.map(a => `<button type="button" onclick="kpPilihAnak(${ja(a.id_siswa)})" class="px-3 py-1.5 rounded-full text-xs font-semibold border ${String(a.id_siswa) === String(current.id_siswa) ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200'}">${esc(a.nama_siswa)}</button>`).join('')}</div>`
    : '';

  return `
    <div class="view-enter space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('kartu_pelajar')}
          <div class="min-w-0">
            <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
            <p class="text-xs text-slate-500 mt-0.5">Kartu identitas resmi peserta didik SD Negeri 1 Godegan.</p>
          </div>
        </div>
        <button type="button" onclick="kpLoad(true)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
          <i class="ph-bold ph-arrows-clockwise"></i> Segarkan
        </button>
      </div>
      ${switcher}
      <div class="max-w-md mx-auto">${kpCardHtml(current, true)}</div>
      <p class="text-center text-xs text-slate-500">Data diambil dari Biodata Siswa. Jika ada perubahan, silakan perbarui atau ajukan koreksi di menu <b>Biodata</b>.</p>
    </div>
  `;
}

'use strict';

/* ==========================================================================
 *  21. RUANG PERSURATAN (BUKU AGENDA, TEMPLATE SURAT & PENGATURAN KOP/KS)
 *  - Admin/Guru: Tab Permohonan (proses + nomor otomatis 422/...)
 *                Tab Buku Agenda (Keluar 422, Undangan 005, Masuk)
 *                4 template surat permohonan + template cetak Undangan (005)
 *                Pengaturan Kop/TTD/Cap/KS & upload gambar langsung (Admin)
 *                Export CSV
 *  - Orang Tua:  Ajukan permohonan surat + pantau status + cetak bila SIAP/SELESAI
 * ======================================================================== */

const SURAT_JENIS_LABEL = {
  AKTIF_SEKOLAH: 'Surat Keterangan Aktif Sekolah',
  KELAKUAN_BAIK: 'Surat Keterangan Berkelakuan Baik',
  PINDAH_MUTASI: 'Surat Keterangan Pindah / Mutasi',
  LEGALISIR: 'Surat Pengantar Legalisir / Salinan Dokumen'
};

const SURAT_STATUS_STYLE = {
  MENUNGGU: { cls: 'bg-amber-50 text-amber-800 border-amber-200', lbl: 'Menunggu' },
  DIPROSES: { cls: 'bg-sky-50 text-sky-800 border-sky-200', lbl: 'Diproses' },
  SIAP:     { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', lbl: 'Siap Diambil' },
  SELESAI:  { cls: 'bg-emerald-100 text-emerald-900 border-emerald-300', lbl: 'Selesai' },
  DITOLAK:  { cls: 'bg-rose-50 text-rose-800 border-rose-200', lbl: 'Ditolak' }
};

function srtEnsureState() {
  if (!AppState.srtTab) AppState.srtTab = isAdminUser() ? 'permohonan' : 'ortu';
  if (!AppState.srtArah) AppState.srtArah = 'ALL';
  if (!AppState.srtTahun) AppState.srtTahun = String(new Date().getFullYear());
  if (!AppState.srtStatus) AppState.srtStatus = 'ALL';
  if (AppState.srtQ == null) AppState.srtQ = '';
}

function srtSetBtnBusy(btn, busy, labelBusy) {
  if (!btn) return;
  if (busy) {
    if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
    btn.setAttribute('data-nobusy', '1');
    btn.classList.remove('is-busy');
    btn.disabled = true;
    btn.classList.add('opacity-75', 'cursor-wait', 'inline-flex', 'items-center', 'justify-center', 'gap-1.5');
    btn.innerHTML = `<i class="ph-bold ph-spinner animate-spin"></i><span>${esc(labelBusy || 'Memproses...')}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove('opacity-75', 'cursor-wait');
    if (btn.dataset.origHtml) { btn.innerHTML = btn.dataset.origHtml; delete btn.dataset.origHtml; }
  }
}

function srtFmtTglIndo(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s || '-';
  const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${parseInt(m[3], 10)} ${bln[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
}

function srtCfg() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    ks_nama: String(p.ks_nama || '').trim(),
    ks_nip: String(p.ks_nip || '').trim(),
    ks_ttd_url: safeHref(p.ks_ttd_url || ''),
    cap_url: safeHref(p.cap_url || ''),
    kop_url: safeHref(p.kop_url || ''),
    tgl_terbit: String(p.tgl_terbit || '').trim(),
    kode_unit: String(p.kode_unit || 'SRA.D.01').trim(),
    kode_keluar: String(p.kode_keluar || '422').trim(),
    kode_undangan: String(p.kode_undangan || '005').trim()
  };
}

function srtKopHtml(cfg) {
  if (cfg.kop_url) return `<img src="${esc(cfg.kop_url)}" alt="Kop Surat" class="kop-img" />`;
  return `<div class="kop-fallback">
    <img src="logo-sekolah.png" alt="Logo" class="kop-logo" />
    <div class="kop-txt">
      <div class="kop-dinas">PEMERINTAH KABUPATEN BANTUL<br/>DINAS PENDIDIKAN, KEPEMUDAAN, DAN OLAHRAGA</div>
      <div class="kop-sch">SD NEGERI 1 GODEGAN</div>
      <div class="kop-addr">Bantul, Daerah Istimewa Yogyakarta</div>
    </div>
  </div>`;
}

function srtSignHtml(cfg, tglSurat) {
  const ttdImgs = (cfg.ks_ttd_url ? `<img src="${esc(cfg.ks_ttd_url)}" alt="TTD" class="sign-ttd" />` : '') +
                  (cfg.cap_url ? `<img src="${esc(cfg.cap_url)}" alt="Cap" class="sign-cap" />` : '');
  return `<div class="sign-wrap">
    <div>${esc(tglSurat)}</div>
    <div>Kepala Sekolah,</div>
    <div class="sign-area">${ttdImgs}</div>
    <div class="sign-nama">${esc(cfg.ks_nama || '(................................)')}</div>
    ${cfg.ks_nip ? `<div class="sign-nip">NIP. ${esc(cfg.ks_nip)}</div>` : ''}
  </div>`;
}

const SRT_PRINT_CSS = `
  @page { size: A4 portrait; margin: 15mm 20mm 20mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.5; color: #000; background: #fff; }
  .kop-img { width: 100%; height: auto; display: block; margin-bottom: 12px; }
  .kop-fallback { display: flex; align-items: center; gap: 14px; border-bottom: 3.5px double #000; padding-bottom: 10px; margin-bottom: 18px; }
  .kop-logo { width: 72px; height: 72px; object-fit: contain; }
  .kop-txt { flex: 1; text-align: center; line-height: 1.25; }
  .kop-dinas { font-size: 11.5pt; font-weight: 700; }
  .kop-sch { font-size: 16pt; font-weight: 800; letter-spacing: .04em; margin: 2px 0; }
  .kop-addr { font-size: 10pt; font-style: italic; }
  .title-wrap { text-align: center; margin: 14px 0 18px; }
  .title { font-size: 13pt; font-weight: 700; text-decoration: underline; text-transform: uppercase; letter-spacing: .03em; }
  .nomor { font-size: 11.5pt; margin-top: 2px; }
  p { margin: 0 0 12px; text-align: justify; }
  table.bio { border-collapse: collapse; margin: 8px 0 14px 28px; width: calc(100% - 28px); }
  table.bio td { padding: 3px 0; vertical-align: top; }
  table.bio td.lbl { width: 170px; }
  table.bio td.sep { width: 14px; }
  table.bio td.val { font-weight: 700; }
  table.meta { border-collapse: collapse; margin: 0 0 16px; width: 100%; }
  table.meta td { padding: 2px 0; vertical-align: top; }
  table.meta td.lbl { width: 92px; }
  table.meta td.sep { width: 12px; }
  .sign-wrap { width: 76mm; margin: 10mm 0 0 auto; text-align: center; line-height: 1.35; }
  .sign-area { position: relative; height: 20mm; display: flex; align-items: center; justify-content: center; margin: 0.5mm 0; }
  .sign-cap { position: absolute; left: -5px; top: auto; height: 145px; width: auto; opacity: .82; mix-blend-mode: multiply; z-index: 10; pointer-events: none; }
  .sign-ttd { position: relative; z-index: 1; height: 120px; width: auto; max-width: 190px; object-fit: contain; }
  .sign-nama { font-weight: 700; text-decoration: underline; }
  .sign-nip { font-size: 10pt; }
`;

async function srtLoad(force = false, btn = null) {
  srtEnsureState();
  if (AppState.srtLoading) return;
  const _role = AppState.user ? AppState.user.peran : '';
  const _uid = String((AppState.user && AppState.user.id_user) || '');
  if (_role !== 'admin' && _role !== 'ortu') return;
  if (AppState.srtOwnerId !== _uid) {
    AppState.srtPermohonan = null;
    AppState.srtAgenda = null;
    AppState.srtPermohonanErr = '';
    AppState.srtAgendaErr = '';
    AppState.srtOwnerId = _uid;
    force = true;
  }
  if (!force && !isAdminUser() && AppState.srtPermohonan) {
    if (AppState.activeTab === 'persuratan') renderApp();
    return;
  }
  if (!force && isAdminUser() && AppState.srtPermohonan && AppState.srtAgenda) {
    if (AppState.activeTab === 'persuratan') renderApp();
    return;
  }

  srtSetBtnBusy(btn, true, 'Memuat...');
  AppState.srtLoading = true;
  AppState.srtPermohonanErr = '';
  AppState.srtAgendaErr = '';
  if (AppState.activeTab === 'persuratan') renderApp();

  try {
    if (!isAdminUser()) {
      const r = await ApiClient.post('get_surat_permohonan', { status: 'ALL' }, { quiet: true });
      if (r && r.ok) {
        AppState.srtPermohonan = { ok: true, items: Array.isArray(r.items) ? r.items : [] };
      } else {
        AppState.srtPermohonanErr = (r && r.message) || 'Gagal memuat riwayat permohonan surat.';
        showToast(AppState.srtPermohonanErr, 'error');
      }
      return;
    }

    let rP = null, rA = null;
    try {
      const mRes = await ApiClient.post('multi', {
        items: [
          { action: 'get_surat_permohonan', status: 'ALL' },
          { action: 'get_surat_agenda', tahun: AppState.srtTahun, arah: 'ALL' }
        ]
      }, { nobatch: true, quiet: true });
      if (mRes && mRes.ok && Array.isArray(mRes.results) && mRes.results.length === 2) {
        rP = mRes.results[0];
        rA = mRes.results[1];
      }
    } catch (_) {}
    if (!rP || !rA || rP.error === 'busy' || rP.error === 'server_busy' || rA.error === 'busy' || rA.error === 'server_busy') {
      [rP, rA] = await Promise.all([
        (!rP || rP.error === 'busy' || rP.error === 'server_busy')
          ? ApiClient.post('get_surat_permohonan', { status: 'ALL' }, { nobatch: true, quiet: true }).catch(e => ({ ok: false, message: e && e.message }))
          : rP,
        (!rA || rA.error === 'busy' || rA.error === 'server_busy')
          ? ApiClient.post('get_surat_agenda', { tahun: AppState.srtTahun, arah: 'ALL' }, { nobatch: true, quiet: true }).catch(e => ({ ok: false, message: e && e.message }))
          : rA
      ]);
    }
    if (rP && rP.ok) {
      AppState.srtPermohonan = Object.assign({}, rP, { items: Array.isArray(rP.items) ? rP.items : [] });
    } else {
      AppState.srtPermohonanErr = (rP && rP.message) || 'Gagal memuat permohonan ortu.';
      showToast(AppState.srtPermohonanErr, 'error');
    }
    if (rA && rA.ok) {
      AppState.srtAgenda = Object.assign({}, rA, { items: Array.isArray(rA.items) ? rA.items : [] });
    } else {
      AppState.srtAgendaErr = (rA && rA.message) || 'Gagal memuat buku agenda.';
      showToast(AppState.srtAgendaErr, 'error');
    }
  } catch (_) {
    const msg = 'Tidak dapat terhubung ke server persuratan.';
    AppState.srtPermohonanErr = msg;
    AppState.srtAgendaErr = msg;
    showToast(msg, 'error');
  } finally {
    AppState.srtLoading = false;
    srtSetBtnBusy(btn, false);
    if (AppState.activeTab === 'persuratan') renderApp();
  }
}

function srtSwitchTab(t) { AppState.srtTab = t; renderApp(); }
function srtSetTahun(y) { AppState.srtTahun = y; srtLoad(true); }
function srtSetArah(a) { AppState.srtArah = a; renderApp(); }
function srtSetStatus(st) { AppState.srtStatus = st; renderApp(); }
function srtCari(val) {
  AppState.srtQ = String(val || '');
  const el = document.getElementById('srt-body-wrap');
  if (el) el.innerHTML = AppState.srtTab === 'agenda' ? srtRenderAgendaList() : srtRenderPermohonanList();
}

/* ---------- ORANG TUA: AJUKAN PERMOHONAN ---------- */
async function srtOrtuSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_siswa: String(fd.get('id_siswa') || '').trim(),
    jenis_surat: String(fd.get('jenis_surat') || 'AKTIF_SEKOLAH').trim(),
    keperluan: String(fd.get('keperluan') || '').trim(),
    catatan: String(fd.get('catatan') || '').trim()
  };
  if (payload.keperluan.length < 3) return showToast('Isi keperluan surat minimal 3 karakter.', 'warning');
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Mengirim...');
  try {
    const r = await ApiClient.post('ajukan_surat_permohonan', payload, { quiet: true });
    if (r && r.ok) {
      showToast('Permohonan surat berhasil dikirim.', 'success');
      e.target.reset();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal mengirim permohonan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- STAF: MODAL PROSES PERMOHONAN ---------- */
function srtOpenProses(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const saran = (AppState.srtPermohonan && AppState.srtPermohonan.saran_nomor) || '';
  const noVal = item.nomor_surat || saran;
  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90dvh] overflow-y-auto my-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Proses Permohonan Surat</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.nama_siswa)} · Kelas ${esc(item.kelas)}</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <div class="bg-slate-50 rounded-xl p-3 text-xs space-y-1 text-slate-700">
        <div><b>Jenis:</b> ${esc(SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat)}</div>
        <div><b>Keperluan:</b> ${esc(item.keperluan)}</div>
        ${item.catatan ? `<div><b>Catatan ortu:</b> ${esc(item.catatan)}</div>` : ''}
      </div>
      <form onsubmit="srtSubmitProses(event, ${ja(item.id_surat)})" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
            ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${item.status === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat (otomatis masuk Buku Agenda Keluar saat Siap/Selesai)</label>
          <input type="text" name="nomor_surat" value="${esc(noVal)}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Admin (opsional)</label>
          <textarea name="catatan_admin" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="Contoh: Bisa diambil di ruang TU jam 08.00–13.00">${esc(item.catatan_admin || '')}</textarea>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan &amp; Proses</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

async function srtSubmitProses(e, idSurat) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_surat: idSurat,
    status: String(fd.get('status') || 'DIPROSES'),
    nomor_surat: String(fd.get('nomor_surat') || '').trim(),
    catatan_admin: String(fd.get('catatan_admin') || '').trim(),
    terbitkan_nomor: true
  };
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Memproses...');
  try {
    const r = await ApiClient.post('proses_surat_permohonan', payload, { quiet: true });
    if (r && r.ok) {
      showToast(`Permohonan diperbarui (${r.nomor_surat || r.status}).`, 'success');
      document.getElementById('srt-modal')?.remove();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal memproses permohonan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- STAF: MODAL TAMBAH / EDIT BUKU AGENDA ---------- */
function srtOpenAgendaModal(idAgenda = '') {
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const item = idAgenda ? list.find(x => String(x.id_agenda) === String(idAgenda)) : null;
  const arahInit = item ? item.arah : 'KELUAR';
  const today = new Date().toISOString().slice(0, 10);

  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90dvh] overflow-y-auto my-auto">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">${item ? 'Edit Agenda Surat' : 'Catat Surat Baru'}</h3>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtSubmitAgenda(event, ${ja(idAgenda)})" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Agenda</label>
            <select name="arah" id="srt-ag-arah" onchange="srtAgendaArahChange(this.value)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="KELUAR" ${arahInit === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${arahInit === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="SK" ${arahInit === 'SK' ? 'selected' : ''}>Surat Keputusan (KPTS)</option>
              <option value="MASUK" ${arahInit === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Surat</label>
            <input type="date" name="tanggal_surat" value="${esc((item && item.tanggal_surat) || today)}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat <span class="text-slate-400 font-normal">(kosongkan = otomatis)</span></label>
          <input type="text" name="nomor_surat" id="srt-ag-no" value="${esc(item ? item.nomor_surat : (arahInit === 'UNDANGAN' ? saran.undangan_nomor : (arahInit === 'SK' ? saran.sk_nomor : (arahInit === 'MASUK' ? '' : saran.keluar_nomor))) || '')}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Asal / Tujuan</label>
          <input type="text" name="pihak" value="${esc((item && item.pihak) || '')}" placeholder="Contoh: Dinas Pendidikan Bantul / Wali Murid" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Perihal</label>
          <input type="text" name="perihal" value="${esc((item && item.perihal) || '')}" required placeholder="Contoh: Undangan Rapat Komite Sekolah" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan (opsional)</label>
          <input type="text" name="keterangan" value="${esc((item && item.keterangan) || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="space-y-2">
          <label class="block text-xs font-semibold text-slate-700">Arsip Surat — Foto / PDF (opsional)</label>
          <div class="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3 space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <label class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer hover:bg-emerald-50">
                <i class="ph-bold ph-camera"></i><span>Foto Surat</span>
                <input type="file" data-ui="raw" accept="image/*" capture="environment" class="sr-only" onchange="srtUploadArsip(this, 'foto')" />
              </label>
              <label class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer hover:bg-emerald-50">
                <i class="ph-bold ph-file-pdf"></i><span>Pilih PDF</span>
                <input type="file" data-ui="raw" accept=".pdf,application/pdf" class="sr-only" onchange="srtUploadArsip(this, 'pdf')" />
              </label>
            </div>
            <div id="srt-arsip-st" class="text-[11px] text-slate-500">Ambil foto langsung atau unggah PDF (maks. 5 MB), tautan Drive terisi otomatis.</div>
          </div>
          <input type="url" name="arsip_url" id="srt-arsip-url" value="${esc((item && item.arsip_url) || '')}" placeholder="Atau tempel tautan https://drive.google.com/..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

let _srtUploadBusy = false;
async function srtUploadArsip(input, mode) {
  if (_srtUploadBusy) return;
  const f = input && input.files && input.files[0];
  if (!f) return;
  _srtUploadBusy = true;
  const st = document.getElementById('srt-arsip-st');
  const urlInp = document.getElementById('srt-arsip-url');
  if (st) st.textContent = mode === 'pdf' ? 'Mengunggah PDF ke Drive...' : 'Mengompres & mengunggah foto...';
  try {
    let up;
    if (mode === 'pdf') {
      if (f.size > 5 * 1024 * 1024) throw new Error('Ukuran PDF maksimal 5 MB.');
      const b64 = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.onerror = () => reject(new Error('Gagal membaca berkas PDF.'));
        rd.readAsDataURL(f);
      });
      up = await ApiClient.post('upload_dokumen', { nama_file: f.name.endsWith('.pdf') ? f.name : (f.name + '.pdf'), base64: b64 });
    } else {
      const b64 = await compressImageFile(f);
      up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'surat' });
    }
    if (up && up.ok && (up.view_url || up.url)) {
      if (urlInp) urlInp.value = up.view_url || up.url;
      if (st) st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${mode === 'pdf' ? 'PDF' : 'Foto'} arsip terunggah &amp; tautan terisi otomatis.</span>`;
    } else {
      if (st) st.textContent = (up && up.message) || 'Gagal mengunggah arsip.';
    }
  } catch (err) {
    if (st) st.textContent = (err && err.message) || 'Gagal mengunggah arsip.';
  } finally {
    _srtUploadBusy = false;
    if (input) input.value = '';
  }
}

function srtAgendaArahChange(arah) {
  const inp = document.getElementById('srt-ag-no');
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  if (!inp) return;
  if (arah === 'UNDANGAN') inp.value = saran.undangan_nomor || '';
  else if (arah === 'SK') inp.value = saran.sk_nomor || '';
  else if (arah === 'KELUAR') inp.value = saran.keluar_nomor || '';
  else inp.value = '';
}

async function srtSubmitAgenda(e, idAgenda) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  if (idAgenda) payload.id_agenda = idAgenda;
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Menyimpan...');
  try {
    const r = await ApiClient.post('simpan_surat_agenda', payload, { quiet: true });
    if (r && r.ok) {
      showToast(`Tersimpan: ${r.nomor_surat}`, 'success');
      document.getElementById('srt-modal')?.remove();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal menyimpan agenda surat.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

function srtHapusAgenda(idAgenda, btn = null) {
  openConfirmModal({
    title: 'Hapus Agenda Surat?',
    message: 'Catatan agenda surat ini akan dihapus permanen.',
    confirmLabel: 'Ya, Hapus',
    danger: true,
    onConfirm: async () => {
      srtSetBtnBusy(btn, true, '...');
      try {
        const r = await ApiClient.post('hapus_surat_agenda', { id_agenda: idAgenda }, { quiet: true });
        if (r && r.ok) {
          showToast('Agenda dihapus.', 'success');
          await srtLoad(true);
        } else {
          showToast((r && r.message) || 'Gagal menghapus.', 'error');
        }
      } catch (_) {
        showToast('Koneksi terganggu. Coba lagi.', 'error');
      } finally {
        srtSetBtnBusy(btn, false);
      }
    }
  });
}

/* ---------- TEMPLATE CETAK UNDANGAN (005) ---------- */
function srtOpenUndangan(idAgenda) {
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const item = list.find(x => String(x.id_agenda) === String(idAgenda));
  if (!item) return;
  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Cetak Surat Undangan</h3>
          <p class="text-xs font-mono text-slate-500 mt-0.5">${esc(item.nomor_surat)}</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtCetakUndangan(event, ${ja(item.id_agenda)})" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kepada Yth.</label>
          <input type="text" name="kepada" required value="${esc(item.pihak || 'Bapak/Ibu Wali Murid')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lampiran</label>
          <input type="text" name="lampiran" value="-" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Hari / Tanggal Acara</label>
            <input type="text" name="hari_tgl" required placeholder="Contoh: Selasa, 22 Des 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Waktu</label>
            <input type="text" name="waktu_acara" required placeholder="08.00 WIB – selesai" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tempat</label>
          <input type="text" name="tempat" required value="Aula SD Negeri 1 Godegan" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Acara</label>
          <input type="text" name="acara" required value="${esc(item.perihal || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Cetak A4</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

function srtCetakUndangan(e, idAgenda) {
  e.preventDefault();
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const item = list.find(x => String(x.id_agenda) === String(idAgenda));
  if (!item) return;
  const fd = new FormData(e.target);
  const kepada = String(fd.get('kepada') || '').trim();
  const lampiran = String(fd.get('lampiran') || '-').trim();
  const hariTgl = String(fd.get('hari_tgl') || '').trim();
  const waktuAcara = String(fd.get('waktu_acara') || '').trim();
  const tempat = String(fd.get('tempat') || '').trim();
  const acara = String(fd.get('acara') || '').trim();
  const cfg = srtCfg();
  const tglSurat = `Bantul, ${srtFmtTglIndo(item.tanggal_surat)}`;
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  document.getElementById('srt-modal')?.remove();

  const w = window.open('', '_blank');
  if (!w) return showToast('Izinkan pop-up browser untuk mencetak undangan.', 'warning');
  w.document.write(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><base href="${esc(baseHref)}" />
<title>Undangan — ${esc(item.nomor_surat)}</title>
<style>${SRT_PRINT_CSS}</style></head><body>
  ${srtKopHtml(cfg)}
  <table class="meta">
    <tr><td class="lbl">Nomor</td><td class="sep">:</td><td>${esc(item.nomor_surat)}</td><td style="text-align:right">${esc(tglSurat)}</td></tr>
    <tr><td class="lbl">Lampiran</td><td class="sep">:</td><td colspan="2">${esc(lampiran)}</td></tr>
    <tr><td class="lbl">Perihal</td><td class="sep">:</td><td colspan="2"><b>Undangan</b></td></tr>
  </table>
  <p style="margin-top:16px">Kepada Yth.<br/><b>${esc(kepada)}</b><br/>di Tempat</p>
  <p style="margin-top:12px">Dengan hormat,</p>
  <p>Mengharap dengan hormat kehadiran Bapak/Ibu/Saudara dalam kegiatan yang akan diselenggarakan pada:</p>
  <table class="bio">
    <tr><td class="lbl">Hari, Tanggal</td><td class="sep">:</td><td class="val">${esc(hariTgl)}</td></tr>
    <tr><td class="lbl">Waktu</td><td class="sep">:</td><td>${esc(waktuAcara)}</td></tr>
    <tr><td class="lbl">Tempat</td><td class="sep">:</td><td>${esc(tempat)}</td></tr>
    <tr><td class="lbl">Acara</td><td class="sep">:</td><td><b>${esc(acara)}</b></td></tr>
  </table>
  <p>Demikian undangan ini kami sampaikan. Atas perhatian dan kehadiran Bapak/Ibu/Saudara, kami mengucapkan terima kasih.</p>
  ${srtSignHtml(cfg, tglSurat)}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));<\/script>
</body></html>`);
  w.document.close();
}

/* ---------- ADMIN: PENGATURAN KOP, TTD, CAP, KS & KODE SURAT ---------- */
async function srtOpenPengaturan(btn = null) {
  if (!isAdminUser()) return;
  let cur = {};
  srtSetBtnBusy(btn, true, 'Memuat...');
  try {
    const r = await ApiClient.post('get_pengaturan_sekolah', {}, { quiet: true });
    if (r && r.ok && r.pengaturan) cur = r.pengaturan;
    else return showToast((r && r.message) || 'Gagal memuat pengaturan.', 'error');
  } catch (_) {
    return showToast('Tidak dapat terhubung ke server.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }

  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  const imgRow = (name, label, hint, val) => `
    <div class="space-y-1">
      <label class="block text-xs font-semibold text-slate-700">${label}</label>
      <div class="flex gap-2 items-center">
        <input type="text" name="${name}" id="cfg-${name}" value="${esc(val || '')}" placeholder="https://... atau unggah" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
        <label class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5">
          <span class="srt-up-txt">Unggah</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="srtUploadAset(this, 'cfg-${name}')" />
        </label>
      </div>
      <p class="text-[11px] text-slate-500">${hint}</p>
    </div>`;

  div.innerHTML = `
    <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[92vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Pengaturan Kop &amp; Kepala Sekolah</h3>
          <p class="text-xs text-slate-500 mt-0.5">Dipakai otomatis pada Kartu Pelajar dan semua cetak surat.</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtSubmitPengaturan(event)" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Kepala Sekolah</label>
            <input type="text" name="KS_NAMA" value="${esc(cur.KS_NAMA || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">NIP Kepala Sekolah</label>
            <input type="text" name="KS_NIP" value="${esc(cur.KS_NIP || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Terbit Kartu Pelajar</label>
          <input type="text" name="KARTU_TGL_TERBIT" value="${esc(cur.KARTU_TGL_TERBIT || '')}" placeholder="Contoh: Bantul, 15 Juli 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Keluar</label>
            <input type="text" name="SURAT_KODE_KELUAR" value="${esc(cur.SURAT_KODE_KELUAR || '422')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Undangan</label>
            <input type="text" name="SURAT_KODE_UNDANGAN" value="${esc(cur.SURAT_KODE_UNDANGAN || '005')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode SK</label>
            <input type="text" name="SURAT_KODE_SK" value="${esc(cur.SURAT_KODE_SK || 'KPTS')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Unit</label>
            <input type="text" name="SURAT_KODE_UNIT" value="${esc(cur.SURAT_KODE_UNIT || 'SRA.D.01')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah (Kop Kartu)</label>
            <input type="text" name="SEKOLAH_NAMA" value="${esc(cur.SEKOLAH_NAMA || 'SD NEGERI 1 GODEGAN')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Alamat Sekolah (Kop Kartu)</label>
            <input type="text" name="SEKOLAH_ALAMAT" value="${esc(cur.SEKOLAH_ALAMAT || 'Godegan, Trimurti, Srandakan, Bantul')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        ${imgRow('KOP_SURAT_URL', 'Gambar Kop Surat Resmi', 'PNG/JPG lebar penuh (maks. 1,5 MB). Kosong = kop teks otomatis.', cur.KOP_SURAT_URL)}
        ${imgRow('LOGO_KIRI_URL', 'Logo Kiri Kartu Pelajar', 'PNG/JPG persegi. Kosong = logo-sekolah.png bawaan.', cur.LOGO_KIRI_URL)}
        ${imgRow('LOGO_KANAN_URL', 'Logo Kanan Kartu Pelajar', 'Opsional (mis. logo Tut Wuri Handayani / Kemendikdasmen).', cur.LOGO_KANAN_URL)}
        ${imgRow('KS_TTD_URL', 'Tanda Tangan Kepala Sekolah', 'Disarankan PNG transparan.', cur.KS_TTD_URL)}
        ${imgRow('CAP_SEKOLAH_URL', 'Cap / Stempel Sekolah', 'Disarankan PNG transparan.', cur.CAP_SEKOLAH_URL)}
        <div class="flex gap-2 pt-2">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" data-nobusy class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan Pengaturan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

async function srtUploadAset(input, targetId) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 1.5 * 1024 * 1024) {
    showToast('Ukuran gambar maksimal 1,5 MB.', 'warning');
    input.value = '';
    return;
  }
  const lbl = input.parentElement;
  const txtEl = lbl && lbl.querySelector('.srt-up-txt');
  if (txtEl) txtEl.innerHTML = '<i class="ph-bold ph-spinner animate-spin"></i> Mengunggah...';
  if (lbl) lbl.classList.add('opacity-70', 'pointer-events-none');
  input.disabled = true;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const r = await ApiClient.post('upload_gambar', { kategori_upload: 'dok', base64: reader.result, filename: file.name }, { quiet: true });
      if (r && r.ok && r.url) {
        const el = document.getElementById(targetId);
        if (el) el.value = r.url;
        showToast('Gambar berhasil diunggah.', 'success');
      } else {
        showToast((r && r.message) || 'Gagal mengunggah gambar.', 'error');
      }
    } catch (_) {
      showToast('Gagal mengunggah gambar.', 'error');
    } finally {
      input.value = '';
      input.disabled = false;
      if (lbl) lbl.classList.remove('opacity-70', 'pointer-events-none');
      if (txtEl) txtEl.textContent = 'Unggah';
    }
  };
  reader.readAsDataURL(file);
}

async function srtSubmitPengaturan(e) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Menyimpan...');
  try {
    const r = await ApiClient.post('simpan_pengaturan_sekolah', payload, { quiet: true });
    if (r && r.ok) {
      if (!AppState.beranda) AppState.beranda = {};
      if (r.pengesahan) AppState.beranda.pengesahan = r.pengesahan;
      showToast('Pengaturan kop & kepala sekolah disimpan.', 'success');
      document.getElementById('srt-modal')?.remove();
      renderApp();
    } else {
      showToast((r && r.message) || 'Gagal menyimpan pengaturan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- CETAK 4 TEMPLATE SURAT PERMOHONAN A4 ---------- */
function srtCetakSurat(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const bio = item.siswa_bio || {};
  const cfg = srtCfg();
  const judul = SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat;
  const tglSurat = item.tgl_proses ? `Bantul, ${srtFmtTglIndo(item.tgl_proses)}` : (cfg.tgl_terbit || `Bantul, ${srtFmtTglIndo(new Date().toISOString().slice(0, 10))}`);
  const alamat = [bio.alamat, bio.dusun, bio.rt_rw ? `RT/RW ${bio.rt_rw}` : ''].filter(Boolean).join(', ') || '-';
  const ttl = [bio.tempat_lahir, bio.tanggal_lahir ? srtFmtTglIndo(bio.tanggal_lahir) : ''].filter(Boolean).join(', ') || '-';
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const kep = esc(item.keperluan || '-');

  let isiParagraf = '';
  if (item.jenis_surat === 'KELAKUAN_BAIK') {
    isiParagraf = `<p>Berdasarkan pengamatan dan catatan sekolah selama mengikuti pendidikan di SD Negeri 1 Godegan, peserta didik tersebut di atas berkelakuan <b>BAIK</b>, disiplin, serta tidak pernah melakukan pelanggaran tata tertib sekolah.</p>
      <p>Surat keterangan ini dibuat untuk keperluan: <b>${kep}</b>.</p>`;
  } else if (item.jenis_surat === 'PINDAH_MUTASI') {
    isiParagraf = `<p>Adalah benar-benar peserta didik SD Negeri 1 Godegan yang telah mengajukan permohonan pindah/mutasi sekolah atas permintaan orang tua/wali dengan keperluan/alasan: <b>${kep}</b>.</p>
      <p>Selama menjadi peserta didik di sekolah kami, yang bersangkutan tercatat aktif dan berkelakuan baik. Surat keterangan ini diterbitkan sebagai pengantar administrasi mutasi siswa.</p>`;
  } else if (item.jenis_surat === 'LEGALISIR') {
    isiParagraf = `<p>Adalah benar-benar peserta didik / alumni SD Negeri 1 Godegan. Surat ini menerangkan permohonan legalisir/salinan dokumen pendidikan untuk keperluan: <b>${kep}</b>.</p>
      <p>Dokumen asli atau arsip salinan dapat dicocokkan melalui Tata Usaha SD Negeri 1 Godegan pada jam kerja.</p>`;
  } else {
    isiParagraf = `<p>Adalah benar-benar peserta didik SD Negeri 1 Godegan yang tercatat aktif pada tahun ajaran berjalan. Surat keterangan ini dibuat untuk keperluan: <b>${kep}</b>.</p>`;
  }

  const w = window.open('', '_blank');
  if (!w) return showToast('Izinkan pop-up browser untuk mencetak surat.', 'warning');
  w.document.write(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><base href="${esc(baseHref)}" />
<title>${esc(judul)} — ${esc(bio.nama_siswa || item.nama_siswa)}</title>
<style>${SRT_PRINT_CSS}</style></head><body>
  ${srtKopHtml(cfg)}
  <div class="title-wrap">
    <div class="title">${esc(judul)}</div>
    <div class="nomor">Nomor: ${esc(item.nomor_surat || '............................')}</div>
  </div>
  <p>Yang bertanda tangan di bawah ini, Kepala SD Negeri 1 Godegan, Kabupaten Bantul, Daerah Istimewa Yogyakarta, menerangkan dengan sebenarnya bahwa:</p>
  <table class="bio">
    <tr><td class="lbl">Nama Lengkap</td><td class="sep">:</td><td class="val">${esc(bio.nama_siswa || item.nama_siswa)}</td></tr>
    <tr><td class="lbl">NIS / NISN</td><td class="sep">:</td><td>${esc([bio.nis, bio.nisn].filter(Boolean).join(' / ') || '-')}</td></tr>
    <tr><td class="lbl">Tempat, Tanggal Lahir</td><td class="sep">:</td><td>${esc(ttl)}</td></tr>
    <tr><td class="lbl">Kelas</td><td class="sep">:</td><td>${esc(bio.kelas || item.kelas || '-')}</td></tr>
    <tr><td class="lbl">Nama Orang Tua / Wali</td><td class="sep">:</td><td>${esc(bio.nama_ortu || item.nama_pengaju || '-')}</td></tr>
    <tr><td class="lbl">Alamat</td><td class="sep">:</td><td>${esc(alamat)}</td></tr>
  </table>
  ${isiParagraf}
  <p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
  ${srtSignHtml(cfg, tglSurat)}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));<\/script>
</body></html>`);
  w.document.close();
}

/* ---------- EXPORT CSV & LIST RENDER ---------- */
function srtGetFilteredAgenda() {
  const all = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  return all.filter(x => {
    if (AppState.srtArah !== 'ALL' && x.arah !== AppState.srtArah) return false;
    if (q && !`${x.nomor_surat} ${x.pihak} ${x.perihal} ${x.keterangan}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function srtExportCsv() {
  const list = srtGetFilteredAgenda();
  if (!list.length) return showToast('Tidak ada data agenda untuk diekspor.', 'warning');
  const header = ['No', 'Jenis', 'Tanggal', 'Nomor Surat', 'Asal/Tujuan', 'Perihal', 'Keterangan', 'Pencatat'].map(v => ({ v, b: true }));
  const rows = [header];
  list.forEach((x, i) => rows.push([i + 1, x.arah || '', x.tanggal_surat || '', x.nomor_surat || '', x.pihak || '', x.perihal || '', x.keterangan || '', x.nama_pencatat || '']));
  const fname = `buku-agenda-surat-${AppState.srtTahun || 'semua'}.xlsx`;
  Xlsx.save(Xlsx.build(rows, [6, 16, 13, 24, 28, 36, 24, 20], 'Agenda Surat'), fname);
  showToast('Buku agenda Excel berhasil diunduh.', 'success');
}

function srtRenderPermohonanList() {
  if (AppState.srtPermohonanErr) {
    return `<div class="bg-rose-50 rounded-2xl border border-rose-200 p-6 text-center space-y-2">
      <div class="text-sm font-bold text-rose-800">Gagal memuat permohonan surat</div>
      <div class="text-xs text-rose-700">${esc(AppState.srtPermohonanErr)}</div>
      <button type="button" onclick="srtLoad(true, this)" class="mt-1 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  }
  const all = (AppState.srtPermohonan && Array.isArray(AppState.srtPermohonan.items)) ? AppState.srtPermohonan.items : [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  const list = all.filter(x => {
    const stUp = String(x.status || 'MENUNGGU').toUpperCase().trim();
    if (AppState.srtStatus !== 'ALL' && stUp !== AppState.srtStatus) return false;
    if (q && !`${x.nama_siswa || ''} ${x.kelas || ''} ${x.keperluan || ''} ${x.nomor_surat || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada permohonan surat.</div>`;

  return `<div class="space-y-3">${list.map(x => {
    const st = SURAT_STATUS_STYLE[x.status] || SURAT_STATUS_STYLE.MENUNGGU;
    const canPrint = x.nomor_surat && (x.status === 'SIAP' || x.status === 'SELESAI');
    return `<div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.cls}">${esc(st.lbl)}</span>
          <span class="text-xs text-slate-500">${esc(srtFmtTglIndo(x.waktu))}</span>
          ${x.nomor_surat ? `<span class="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">${esc(x.nomor_surat)}</span>` : ''}
        </div>
        <div class="text-sm font-bold text-slate-900">${esc(SURAT_JENIS_LABEL[x.jenis_surat] || x.jenis_surat)}</div>
        <div class="text-xs text-slate-600">${esc(x.nama_siswa)} · Kelas ${esc(x.kelas)} · Wali: ${esc(String(x.nama_pengaju || '').replace(/\s*\(Wali[^)]*\)\s*$/i, '').trim())}</div>
        <div class="text-xs text-slate-700">Keperluan: <b>${esc(x.keperluan)}</b></div>
        ${x.catatan_admin ? `<div class="text-xs text-emerald-800 bg-emerald-50 rounded-lg px-2.5 py-1.5 mt-1">Catatan admin: ${esc(x.catatan_admin)}</div>` : ''}
      </div>
      <div class="flex flex-wrap gap-2 flex-shrink-0">
        ${canPrint ? `<button type="button" onclick="srtCetakSurat(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5"><i class="ph-bold ph-printer"></i> Cetak Surat</button>` : ''}
        ${isAdminUser() ? `<button type="button" onclick="srtOpenProses(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Proses</button>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

function srtRenderAgendaList() {
  if (AppState.srtAgendaErr) {
    return `<div class="bg-rose-50 rounded-2xl border border-rose-200 p-6 text-center space-y-2">
      <div class="text-sm font-bold text-rose-800">Gagal memuat buku agenda</div>
      <div class="text-xs text-rose-700">${esc(AppState.srtAgendaErr)}</div>
      <button type="button" onclick="srtLoad(true, this)" class="mt-1 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  }
  const list = srtGetFilteredAgenda();
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada catatan pada buku agenda surat.</div>`;
  const tag = {
    KELUAR: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    UNDANGAN: 'bg-sky-50 text-sky-800 border-sky-200',
    SK: 'bg-violet-50 text-violet-800 border-violet-200',
    MASUK: 'bg-amber-50 text-amber-800 border-amber-200'
  };
  return `<div class="space-y-2.5 md:hidden">
    ${list.map(x => `<div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2 shadow-sm">
      <div class="flex items-center justify-between gap-2">
        <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${tag[x.arah] || ''}">${esc(x.arah)}</span>
        <span class="text-[11px] text-slate-500 whitespace-nowrap">${esc(srtFmtTglIndo(x.tanggal_surat))}</span>
      </div>
      <div class="font-mono text-xs font-bold text-slate-900 break-all">${esc(x.nomor_surat)}</div>
      <div class="text-xs text-slate-700 space-y-1">
        <div><span class="text-slate-400 font-semibold">Asal / Tujuan:</span> ${esc(x.pihak || '-')}</div>
        <div><span class="text-slate-400 font-semibold">Perihal:</span> ${esc(x.perihal)}${x.arsip_url ? ` <a href="${esc(safeHref(x.arsip_url))}" target="_blank" rel="noopener" class="inline-flex items-center text-brand-700 font-bold no-underline hover:opacity-80 ml-1">Arsip &rarr;</a>` : ''}</div>
      </div>
      <div class="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
        ${x.arah === 'UNDANGAN' ? `<button type="button" onclick="srtOpenUndangan(${ja(x.id_agenda)})" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold">Cetak</button>` : ''}
        <button type="button" onclick="srtOpenAgendaModal(${ja(x.id_agenda)})" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Edit</button>
        ${isAdminUser() ? `<button type="button" onclick="srtHapusAgenda(${ja(x.id_agenda)}, this)" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold">Hapus</button>` : ''}
      </div>
    </div>`).join('')}
  </div>
  <div class="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto">
    <table class="w-full min-w-[760px] text-xs text-left">
      <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
        <tr>
          <th class="px-3 py-2.5">Jenis</th>
          <th class="px-3 py-2.5">Tanggal</th>
          <th class="px-3 py-2.5">Nomor Surat</th>
          <th class="px-3 py-2.5">Asal / Tujuan</th>
          <th class="px-3 py-2.5">Perihal</th>
          <th class="px-3 py-2.5 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${list.map(x => `<tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border font-bold ${tag[x.arah] || ''}">${esc(x.arah)}</span></td>
          <td class="px-3 py-2.5 whitespace-nowrap">${esc(srtFmtTglIndo(x.tanggal_surat))}</td>
          <td class="px-3 py-2.5 font-mono font-bold whitespace-nowrap text-slate-900">${esc(x.nomor_surat)}</td>
          <td class="px-3 py-2.5">${esc(x.pihak || '-')}</td>
          <td class="px-3 py-2.5">${esc(x.perihal)}${x.arsip_url ? ` <a href="${esc(safeHref(x.arsip_url))}" target="_blank" rel="noopener" class="text-brand-700 font-bold no-underline hover:opacity-80 ml-1">Arsip</a>` : ''}</td>
          <td class="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
            ${x.arah === 'UNDANGAN' ? `<button type="button" onclick="srtOpenUndangan(${ja(x.id_agenda)})" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold">Cetak</button>` : ''}
            <button type="button" onclick="srtOpenAgendaModal(${ja(x.id_agenda)})" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Edit</button>
            ${isAdminUser() ? `<button type="button" onclick="srtHapusAgenda(${ja(x.id_agenda)}, this)" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold">Hapus</button>` : ''}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderPersuratanView() {
  srtEnsureState();
  const _role = AppState.user ? AppState.user.peran : '';
  if (_role !== 'admin' && _role !== 'ortu') {
    return `
      <div class="view-enter">
        <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <h1 class="text-lg font-bold text-slate-900">Akses Khusus Admin</h1>
          <p class="text-xs text-slate-500 max-w-md mx-auto">Pengelolaan buku agenda dan permohonan surat siswa hanya dapat diakses oleh Admin sekolah.</p>
          <div class="pt-2">
            <button type="button" onclick="switchTab('beranda')" class="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Kembali ke Beranda</button>
          </div>
        </div>
      </div>
    `;
  }
  if (!isAdminUser()) {
    const anak = (AppState.beranda && AppState.beranda.daftar_anak) || [];
    const listHtml = AppState.srtLoading && !AppState.srtPermohonan
      ? `<div class="p-8 text-center text-sm text-slate-500">Memuat riwayat permohonan...</div>`
      : srtRenderPermohonanList();

    return `
      <div class="view-enter space-y-4 pb-28 sm:pb-8">
        <div class="flex items-center gap-3 pt-1">
          <button type="button" onclick="switchTab(AppState._prevTab && AppState._prevTab !== 'persuratan' ? AppState._prevTab : 'menu')" aria-label="Kembali" class="sis-back-btn shrink-0">
            ${sisIcon('i-back', 20)}
          </button>
          <div class="min-w-0">
            <h1 class="text-xl font-extrabold text-slate-900 leading-tight">Permohonan Surat</h1>
            <p class="text-xs text-slate-500 mt-0.5">Ajukan surat keterangan sekolah dan cetak setelah disetujui.</p>
          </div>
        </div>
        <form onsubmit="srtOrtuSubmit(event)" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${anak.length > 1 ? `<div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk Ananda</label>
              <select name="id_siswa" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${anak.map(a => `<option value="${esc(a.id_siswa)}">${esc(a.nama_siswa)} (${esc(a.kelas)})</option>`).join('')}
              </select>
            </div>` : `<input type="hidden" name="id_siswa" value="${esc((anak[0] && anak[0].id_siswa) || '')}" />`}
            <div class="${anak.length > 1 ? '' : 'sm:col-span-2'}">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Surat</label>
              <select name="jenis_surat" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${Object.entries(SURAT_JENIS_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Keperluan</label>
            <input type="text" name="keperluan" required placeholder="Contoh: PIP / BPJS / Lomba" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan (opsional)</label>
            <input type="text" name="catatan" placeholder="Keterangan lain bila perlu" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <button type="submit" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Ajukan Permohonan</button>
        </form>
        <div class="space-y-2">
          <h2 class="text-sm font-bold text-slate-800">Riwayat Permohonan</h2>
          ${listHtml}
        </div>
      </div>
    `;
  }

  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const isAg = AppState.srtTab === 'agenda';
  const curYr = new Date().getFullYear();
  const years = [String(curYr), String(curYr - 1), String(curYr - 2), 'ALL'];

  return `
    <div class="view-enter space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Ruang Persuratan</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelola permohonan orang tua, 4 template surat + undangan (<b>005</b>), SK (<b>KPTS</b>), dan buku agenda.</p>
        </div>
        <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          ${isAdminUser() ? `<button type="button" onclick="srtOpenPengaturan(this)" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold text-center">Kop &amp; KS</button>` : ''}
          <button type="button" onclick="srtLoad(true, this)" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center">Segarkan</button>
          ${isAg ? `<button type="button" onclick="srtExportCsv()" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center">Export Excel</button>
          <button type="button" onclick="srtOpenAgendaModal('')" class="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold text-center">+ Catat Surat</button>` : ''}
        </div>
      </div>

      ${saran.keluar_nomor ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-emerald-900">Nomor keluar berikutnya: <b class="font-mono">${esc(saran.keluar_nomor)}</b></div>
        <div class="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-sky-900">Nomor undangan berikutnya: <b class="font-mono">${esc(saran.undangan_nomor)}</b></div>
        <div class="bg-violet-50 border border-violet-200 rounded-xl px-3.5 py-2 text-violet-900">Nomor SK berikutnya: <b class="font-mono">${esc(saran.sk_nomor || '')}</b></div>
      </div>` : ''}

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 pb-3">
        <div class="grid grid-cols-2 sm:flex gap-1.5 w-full sm:w-auto">
          <button type="button" onclick="srtSwitchTab('permohonan')" class="px-3.5 py-2 rounded-xl text-xs font-bold text-center ${!isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Permohonan Ortu</button>
          <button type="button" onclick="srtSwitchTab('agenda')" class="px-3.5 py-2 rounded-xl text-xs font-bold text-center ${isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Buku Agenda Surat</button>
        </div>
        <div class="grid ${isAg ? 'grid-cols-2' : 'grid-cols-1'} sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          ${isAg ? `
            <select onchange="srtSetTahun(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              ${years.map(y => `<option value="${y}" ${AppState.srtTahun === y ? 'selected' : ''}>${y === 'ALL' ? 'Semua Tahun' : y}</option>`).join('')}
            </select>
            <select onchange="srtSetArah(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtArah === 'ALL' ? 'selected' : ''}>Semua Jenis</option>
              <option value="KELUAR" ${AppState.srtArah === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${AppState.srtArah === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="SK" ${AppState.srtArah === 'SK' ? 'selected' : ''}>Surat Keputusan (KPTS)</option>
              <option value="MASUK" ${AppState.srtArah === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>`
          : `<select onchange="srtSetStatus(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtStatus === 'ALL' ? 'selected' : ''}>Semua Status</option>
              ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${AppState.srtStatus === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
            </select>`}
        </div>
      </div>

      <input type="search" value="${esc(AppState.srtQ || '')}" oninput="sisDebounce('srt', () => srtCari(this.value), 200)" placeholder="${isAg ? 'Cari nomor surat, asal/tujuan, perihal...' : 'Cari nama siswa, kelas, keperluan, nomor surat...'}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />

      <div id="srt-body-wrap">${AppState.srtLoading && !(isAg ? AppState.srtAgenda : AppState.srtPermohonan) ? '<div class="p-8 text-center text-sm text-slate-500">Memuat data persuratan...</div>' : (isAg ? srtRenderAgendaList() : srtRenderPermohonanList())}</div>
    </div>
  `;
}

/* ============================================================================
 *  22-akademik.js — Menu Akademik (Siswa & Orang Tua / Wali) [v8.47]
 *  Mendukung:
 *  - Gabungan Ujian Digital (rilis) & Nilai Manual (TERBIT)
 *  - Pengelompokan Paket multi-mapel (TKA, Try Out, PTS, SAS, USBD)
 *  - Rata-rata kontekstual (muncul saat filter mapel spesifik / dalam paket)
 *  - Progres & Perbandingan Paket (grafik SVG ringan + delta naik/turun)
 *  - Pencarian judul/paket, filter ringkas, & Load More (10 entri/halaman)
 * ========================================================================== */
const AK_STATE = {
  loading: false,
  error: '',
  anakId: '',
  mapel: '',
  jenis: '',
  status: '',
  q: '',
  limit: 10,
  expanded: {}, // paketKey -> true
  progMetric: '__AVG__',
  lastSid: '',
  data: {} // id_siswa -> { item: [], ts, serverSid }
};

function akResetState() {
  AK_STATE.loading = false;
  AK_STATE.error = '';
  AK_STATE.anakId = '';
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  AK_STATE.expanded = {};
  AK_STATE.progMetric = '__AVG__';
  AK_STATE.lastSid = '';
  AK_STATE.data = {};
}

function akDaftarAnak() {
  if (isSiswa()) {
    const u = AppState.user || {};
    return [{ id_siswa: u.id_user || '', nama_siswa: u.nama_tampilan || '', kelas: u.kelas || '' }];
  }
  const b = AppState.beranda || {};
  return Array.isArray(b.daftar_anak) ? b.daftar_anak : [];
}

function akActiveId() {
  const list = akDaftarAnak();
  if (!list.length) return '';
  if (AK_STATE.anakId && list.some(a => a.id_siswa === AK_STATE.anakId)) return AK_STATE.anakId;
  AK_STATE.anakId = list[0].id_siswa;
  return AK_STATE.anakId;
}

function akFormatJam(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  } catch (_) {
    return '';
  }
}

function akPaketKey(nama) {
  return String(nama || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function akShortMapel(m) {
  const s = String(m || '').trim();
  const map = {
    'Matematika': 'MTK',
    'Bahasa Indonesia': 'B. Indo',
    'Bahasa Inggris': 'B. Ing',
    'Bahasa Jawa': 'B. Jawa',
    'Pendidikan Agama Islam dan Budi Pekerti': 'PAI',
    'PAI & BP': 'PAI',
    'Pendidikan Pancasila': 'PPKn',
    'Pancasila': 'PPKn',
    'IPAS': 'IPAS',
    'IPA': 'IPA',
    'IPS': 'IPS',
    'PJOK': 'PJOK',
    'Seni Budaya': 'Seni',
    'Seni Rupa': 'Seni'
  };
  return map[s] || (s.length > 10 ? s.slice(0, 9) + '…' : s);
}

function akRound1(v) {
  return Math.round(v * 10) / 10;
}

async function akPanggil(action, extra) {
  if (window.SIS_DEMO_MODE && window.SisDemoApi && typeof window.SisDemoApi.handleAkademik === 'function') {
    return window.SisDemoApi.handleAkademik(action, extra || {});
  }
  for (let i = 0; i < 2; i++) {
    const token = await ujianToken(i === 1);
    if (!token) return { ok: false, message: 'Gagal mendapatkan token nilai. Coba keluar lalu masuk kembali.' };
    const payload = Object.assign({ action, token }, extra || {});
    const r = await fetch(UJIAN_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify(payload)
    });
    const j = await r.json();
    if (j && /^TOKEN_/.test(j.error || '') && i === 0) {
      AppState._ujianTok = null;
      try { localStorage.removeItem('ujian_tok'); } catch (_) {}
      continue;
    }
    return j;
  }
  return { ok: false, message: 'Sesi nilai berakhir. Coba muat ulang.' };
}

async function akademikLoad(force) {
  const sid = akActiveId();
  if (!sid) {
    AK_STATE.error = 'Belum ada data siswa yang terhubung.';
    if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'warning');
    if (AppState.activeTab === 'akademik') renderApp();
    return;
  }
  if (AK_STATE.loading) return;
  const cached = AK_STATE.data[sid];
  if (!force && cached && (Date.now() - cached.ts) < 2 * 60 * 1000) {
    if (AppState.activeTab === 'akademik') renderApp();
    return;
  }
  AK_STATE.loading = true;
  AK_STATE.error = '';
  if (AppState.activeTab === 'akademik') renderApp();
  try {
    const res = await akPanggil('akademik_nilai', { id_siswa: sid });
    if (res && res.ok) {
      const rawList = Array.isArray(res.item) ? res.item : (Array.isArray(res.items) ? res.items : []);
      const list = rawList.map(x => ({
        id: String(x.id || x.id_nilai || x.id_penilaian || ''),
        sumber: x.sumber === 'digital' ? 'digital' : 'manual',
        judul: String(x.judul || ''),
        mapel: String(x.mapel || ''),
        jenis: String(x.jenis || (x.sumber === 'digital' ? 'Digital' : 'UH')),
        tanggal: String(x.tanggal || ''),
        kkm: Number(x.kkm || x.kktp || 75),
        paket: String(x.paket || '').trim(),
        nilai: Number(x.nilai),
        catatan: String(x.catatan || '')
      }));
      const serverSid = res.id_siswa ? String(res.id_siswa) : String(sid);
      AK_STATE.data[sid] = {
        item: list,
        ts: Date.now(),
        serverSid
      };
      AK_STATE.lastSid = serverSid;
      AK_STATE.error = '';
      if (force && typeof showToast === 'function') {
        showToast(
          list.length
            ? `Nilai akademik diperbarui (${list.length} penilaian).`
            : 'Data nilai dimuat ulang (belum ada nilai diterbitkan).',
          list.length ? 'success' : 'info'
        );
      }
    } else {
      AK_STATE.error = (res && res.message) || 'Belum dapat memuat nilai akademik.';
      if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'error');
    }
  } catch (e) {
    AK_STATE.error = 'Koneksi ke server nilai bermasalah. Coba muat ulang.';
    if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'error');
  } finally {
    AK_STATE.loading = false;
    if (AppState.activeTab === 'akademik') renderApp();
  }
}

function akPilihAnak(sid) {
  AK_STATE.anakId = sid;
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  AK_STATE.expanded = {};
  AK_STATE.progMetric = '__AVG__';
  akademikLoad(false);
}

function akPilihMapel(m) {
  AK_STATE.mapel = m || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihJenis(j) {
  AK_STATE.jenis = j || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihStatus(s) {
  AK_STATE.status = s || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akCari(v) {
  AK_STATE.q = String(v || '');
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akResetFilter() {
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akLoadMore() {
  AK_STATE.limit += 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akTogglePaket(key) {
  AK_STATE.expanded[key] = !AK_STATE.expanded[key];
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihProgMetric(m) {
  AK_STATE.progMetric = m || '__AVG__';
  if (AppState.activeTab === 'akademik') renderApp();
}

function akBuildGroups(items) {
  const groups = [];
  const paketMap = {};
  items.forEach(it => {
    const pk = akPaketKey(it.paket);
    if (!pk) {
      groups.push({ type: 'single', tanggal: it.tanggal || '', item: it });
      return;
    }
    if (!paketMap[pk]) {
      paketMap[pk] = {
        type: 'paket',
        key: pk,
        nama: String(it.paket).trim(),
        tanggal: it.tanggal || '',
        items: []
      };
      groups.push(paketMap[pk]);
    }
    paketMap[pk].items.push(it);
    if (String(it.tanggal || '') > String(paketMap[pk].tanggal || '')) {
      paketMap[pk].tanggal = it.tanggal;
    }
  });
  groups.forEach(g => {
    if (g.type !== 'paket') return;
    g.items.sort((a, b) => String(a.mapel || '').localeCompare(String(b.mapel || '')));
    g.total = akRound1(g.items.reduce((s, x) => s + (Number(x.nilai) || 0), 0));
    g.avg = g.items.length ? akRound1(g.total / g.items.length) : 0;
    g.tuntas = g.items.filter(x => Number(x.nilai) >= Number(x.kkm || 75)).length;
  });
  groups.sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
  return groups;
}

function akRenderProgressPanel(rawItems) {
  // Kelompokkan semua item yang punya paket
  const pktMap = {};
  rawItems.forEach(it => {
    const pk = akPaketKey(it.paket);
    if (!pk) return;
    if (!pktMap[pk]) pktMap[pk] = { key: pk, nama: String(it.paket).trim(), tanggal: it.tanggal || '', items: [] };
    pktMap[pk].items.push(it);
    if (String(it.tanggal || '') > String(pktMap[pk].tanggal || '')) pktMap[pk].tanggal = it.tanggal;
  });
  const pakets = Object.values(pktMap).filter(p => p.items.length > 0);
  if (pakets.length < 2) return '';

  // Cari mapel yang muncul di >= 2 paket (perbandingan yang adil)
  const mapelCount = {};
  pakets.forEach(p => {
    const seen = new Set();
    p.items.forEach(it => {
      const m = String(it.mapel || '').trim();
      if (m && !seen.has(m)) {
        seen.add(m);
        mapelCount[m] = (mapelCount[m] || 0) + 1;
      }
    });
  });
  const sharedMapels = Object.keys(mapelCount).filter(m => mapelCount[m] >= 2).sort();
  if (!sharedMapels.length) return '';

  // Pilih seri paket berdasarkan urutan tanggal naik (kiri = lama, kanan = terbaru)
  pakets.sort((a, b) => {
    const cmp = String(a.tanggal || '').localeCompare(String(b.tanggal || ''));
    return cmp !== 0 ? cmp : String(a.nama).localeCompare(String(b.nama));
  });

  // Apakah metrik aktif valid?
  let metric = AK_STATE.progMetric;
  if (metric !== '__AVG__' && sharedMapels.indexOf(metric) < 0) metric = '__AVG__';

  let points = [];
  if (metric === '__AVG__') {
    // Gunakan hanya paket yang memiliki >= 2 mapel bersama atau seluruh paket dengan label jelas
    const refMapel = pakets.map(p => p.items.map(x => String(x.mapel || '').trim()).sort().join('|'));
    const sameComp = refMapel.every(x => x === refMapel[0]);
    const pool = sameComp ? pakets : pakets.filter(p => p.items.some(x => sharedMapels.indexOf(String(x.mapel || '').trim()) >= 0));
    points = pool.map(p => {
      const vals = sameComp ? p.items : p.items.filter(x => sharedMapels.indexOf(String(x.mapel || '').trim()) >= 0);
      const avg = vals.length ? akRound1(vals.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / vals.length) : 0;
      return { label: p.nama, tanggal: p.tanggal, value: avg };
    });
  } else {
    points = pakets
      .map(p => {
        const hit = p.items.filter(x => String(x.mapel || '').trim() === metric);
        if (!hit.length) return null;
        const avg = akRound1(hit.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / hit.length);
        return { label: p.nama, tanggal: p.tanggal, value: avg };
      })
      .filter(Boolean);
  }
  if (points.length < 2) return '';

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const delta = akRound1(last.value - prev.value);
  const deltaCls = delta > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : (delta < 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-600 border-slate-200');
  const deltaTxt = delta > 0 ? `+${delta}` : (delta < 0 ? `${delta}` : 'Tetap');

  // Render grafik SVG sederhana & responsif
  const W = 320, H = 112, PADL = 28, PADR = 16, PADT = 18, PADB = 26;
  const vals = points.map(p => p.value);
  const minV = Math.max(0, Math.floor((Math.min.apply(null, vals) - 8) / 5) * 5);
  const maxV = Math.min(100, Math.ceil((Math.max.apply(null, vals) + 6) / 5) * 5);
  const spanV = Math.max(10, maxV - minV);
  const stepX = points.length > 1 ? (W - PADL - PADR) / (points.length - 1) : 0;
  const xy = points.map((p, i) => ({
    x: Math.round((PADL + i * stepX) * 10) / 10,
    y: Math.round((PADT + ((maxV - p.value) / spanV) * (H - PADT - PADB)) * 10) / 10,
    label: p.label,
    value: p.value
  }));
  const poly = xy.map(p => `${p.x},${p.y}`).join(' ');
  const midV = Math.round((minV + maxV) / 2);

  const pills = [{ key: '__AVG__', label: 'Rata-rata Paket' }]
    .concat(sharedMapels.map(m => ({ key: m, label: akShortMapel(m) })))
    .map(opt => {
      const act = opt.key === metric;
      return `<button type="button" onclick="akPilihProgMetric(${ja(opt.key)})"
        class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition ${act ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'}">${esc(opt.label)}</button>`;
    }).join('');

  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Progres &amp; Perbandingan Paket</h3>
          <p class="text-[11px] text-slate-500 mt-0.5">${esc(prev.label)} (${esc(prev.value)}) → ${esc(last.label)} (${esc(last.value)})</p>
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold border tabular-nums ${deltaCls}">${esc(deltaTxt)}</span>
      </div>
      <div class="flex gap-1.5 overflow-x-auto pb-0.5">${pills}</div>
      <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Grafik progres paket nilai">
        <line x1="${PADL}" y1="${PADT}" x2="${W - PADR}" y2="${PADT}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
        <line x1="${PADL}" y1="${Math.round((PADT + H - PADB) / 2)}" x2="${W - PADR}" y2="${Math.round((PADT + H - PADB) / 2)}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
        <line x1="${PADL}" y1="${H - PADB}" x2="${W - PADR}" y2="${H - PADB}" stroke="#cbd5e1"/>
        <text x="${PADL - 5}" y="${PADT + 4}" text-anchor="end" font-size="9" fill="#64748b">${maxV}</text>
        <text x="${PADL - 5}" y="${Math.round((PADT + H - PADB) / 2) + 3}" text-anchor="end" font-size="9" fill="#64748b">${midV}</text>
        <text x="${PADL - 5}" y="${H - PADB + 3}" text-anchor="end" font-size="9" fill="#64748b">${minV}</text>
        <polyline fill="none" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
        ${xy.map(p => {
          const shortLbl = p.label.length > 12 ? p.label.replace(/^Try Out\s+/i, '').slice(0, 12) : p.label;
          return `
            <circle cx="${p.x}" cy="${p.y}" r="4" fill="#ffffff" stroke="#15803d" stroke-width="2.5"/>
            <text x="${p.x}" y="${Math.max(10, p.y - 8)}" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">${p.value}</text>
            <text x="${p.x}" y="${H - 8}" text-anchor="middle" font-size="9" fill="#475569">${esc(shortLbl)}</text>
          `;
        }).join('')}
      </svg>
    </div>`;
}

function akRenderSingleCard(it) {
  const nilai = Number(it.nilai);
  const kkm = Number(it.kkm || 75);
  const ok = nilai >= kkm;
  const isDig = it.sumber === 'digital';
  return `<div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex items-start gap-3">
    <div class="w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}">
      <span class="text-lg font-extrabold leading-none tabular-nums">${esc(it.nilai)}</span>
      <span class="text-[11px] font-bold uppercase mt-1 opacity-75">KKM ${esc(kkm)}</span>
    </div>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-1.5 mb-1">
        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${isDig ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${esc(isDig ? 'Ujian Digital' : it.jenis)}</span>
        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${ok ? 'Tuntas' : 'Perlu Bimbingan'}</span>
      </div>
      <div class="text-sm font-bold text-slate-900 leading-snug">${esc(it.judul)}</div>
      <div class="text-[11px] text-slate-500 mt-0.5">${esc(it.mapel)}${it.tanggal ? ` · ${esc(formatTanggalId ? formatTanggalId(it.tanggal) : it.tanggal)}` : ''}</div>
      ${it.catatan ? `<div class="mt-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700"><b>Catatan guru:</b> ${esc(it.catatan)}</div>` : ''}
    </div>
  </div>`;
}

function akRenderPaketCard(g) {
  const isOpen = !!AK_STATE.expanded[g.key];
  const allOk = g.tuntas === g.items.length;
  const chips = g.items.map(it => {
    const ok = Number(it.nilai) >= Number(it.kkm || 75);
    return `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-bold border ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}">
      <span>${esc(akShortMapel(it.mapel))}:</span>
      <span class="tabular-nums">${esc(it.nilai)}</span>
    </span>`;
  }).join('');

  return `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <button type="button" onclick="akTogglePaket(${ja(g.key)})" class="w-full text-left p-3.5 hover:bg-slate-50/70 transition">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">Paket · ${g.items.length} mapel</span>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${allOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}">Tuntas ${g.tuntas}/${g.items.length}</span>
          </div>
          <div class="text-sm font-extrabold text-slate-900 leading-snug">${esc(g.nama)}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">${g.tanggal ? esc(formatTanggalId ? formatTanggalId(g.tanggal) : g.tanggal) : 'Paket penilaian'} · Jumlah <b>${esc(g.total)}</b> · Rata-rata <b>${esc(g.avg)}</b></div>
        </div>
        <span class="shrink-0 w-7 h-7 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">${isOpen ? '−' : '+'}</span>
      </div>
      <div class="flex flex-wrap gap-1.5 mt-2.5">${chips}</div>
    </button>
    ${isOpen ? `<div class="px-3.5 pb-3.5 pt-2 border-t border-slate-100 bg-slate-50/60 space-y-2">
      ${g.items.map(it => akRenderSingleCard(it)).join('')}
    </div>` : ''}
  </div>`;
}

function renderAkademikView() {
  const listAnak = akDaftarAnak();
  const sid = akActiveId();
  const rec = sid ? AK_STATE.data[sid] : null;
  const rawItems = rec ? rec.item : [];
  const mapelSet = Array.from(new Set(rawItems.map(x => String(x.mapel || '').trim()).filter(Boolean))).sort();
  const jenisSet = Array.from(new Set(rawItems.map(x => String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim()).filter(Boolean))).sort();
  const qNorm = String(AK_STATE.q || '').trim().toLowerCase();

  const items = rawItems.filter(x => {
    const mapel = String(x.mapel || '').trim();
    const jenis = String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim();
    const nilai = Number(x.nilai);
    const kkm = Number(x.kkm || 75);
    const status = nilai >= kkm ? 'tuntas' : 'belum';
    const hay = `${x.judul || ''} ${x.mapel || ''} ${x.paket || ''} ${x.jenis || ''}`.toLowerCase();
    return (!AK_STATE.mapel || mapel === AK_STATE.mapel)
      && (!AK_STATE.jenis || jenis === AK_STATE.jenis)
      && (!AK_STATE.status || status === AK_STATE.status)
      && (!qNorm || hay.indexOf(qNorm) >= 0);
  });
  const filterAktif = !!(AK_STATE.mapel || AK_STATE.jenis || AK_STATE.status || qNorm);
  const displaySid = (rec && rec.serverSid) || sid || '';
  const jamSync = rec && rec.ts ? akFormatJam(rec.ts) : '';

  const showAvg = !!AK_STATE.mapel && items.length > 0;
  const avg = showAvg
    ? akRound1(items.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / items.length)
    : null;
  const tuntas = items.filter(x => Number(x.nilai) >= Number(x.kkm || 75)).length;
  const belumTuntas = items.length - tuntas;

  const groups = akBuildGroups(items);
  const visibleGroups = groups.slice(0, AK_STATE.limit);
  const sisaGroups = Math.max(0, groups.length - visibleGroups.length);

  const progressHtml = (!filterAktif && rawItems.length >= 2) ? akRenderProgressPanel(rawItems) : '';

  const childPills = listAnak.length > 1 ? `
    <div class="flex gap-2 overflow-x-auto pb-1">
      ${listAnak.map(a => {
        const active = a.id_siswa === sid;
        return `<button type="button" onclick="akPilihAnak(${ja(a.id_siswa)})"
          class="px-3.5 py-2 rounded-2xl text-xs font-bold shrink-0 border transition ${active ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'}">
          ${esc(a.nama_siswa)}${a.kelas ? ` <span class="opacity-80">· ${esc(a.kelas)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>` : '';

  const inlineErrorBanner = (AK_STATE.error && rec) ? `
    <div class="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-800">
      <span class="min-w-0">${esc(AK_STATE.error)}</span>
      <button type="button" onclick="akademikLoad(true)" class="shrink-0 font-bold no-underline hover:opacity-80">Coba Lagi</button>
    </div>` : '';

  let bodyHtml = '';
  if (AK_STATE.loading && !rec) {
    bodyHtml = `<div class="space-y-3"><div class="skel h-20 rounded-2xl"></div><div class="skel h-24 rounded-2xl"></div><div class="skel h-24 rounded-2xl"></div></div>`;
  } else if (AK_STATE.error && !rec) {
    bodyHtml = `<div class="bg-white rounded-3xl border border-slate-200 p-6 text-center">
      <div class="text-sm font-bold text-slate-800">Belum bisa memuat nilai</div>
      <div class="text-xs text-slate-500 mt-1">${esc(AK_STATE.error)}</div>
      <button type="button" onclick="akademikLoad(true)" class="mt-3 px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  } else if (!items.length) {
    bodyHtml = `<div class="bg-white rounded-3xl border border-slate-200 p-6 text-center ${AK_STATE.loading ? 'opacity-70 transition-opacity' : ''}">
      <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-2.5">${sisIcon('i-chart', 22)}</div>
      <div class="text-sm font-bold text-slate-800">${filterAktif ? 'Tidak ada nilai yang sesuai filter' : 'Belum ada nilai yang diterbitkan'}</div>
      <div class="text-xs text-slate-500 mt-1">${filterAktif ? 'Coba ubah kata kunci atau pilihan filter penilaian.' : 'Nilai ujian digital yang sudah dirilis atau catatan nilai dari guru akan muncul di sini.'}</div>
      ${(!filterAktif && displaySid) ? `<div class="text-[11px] text-slate-400 mt-2">ID siswa: ${esc(displaySid)}</div>` : ''}
      ${filterAktif ? `<button type="button" onclick="akResetFilter()" class="mt-3 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">Hapus filter</button>` : ''}
    </div>`;
  } else {
    bodyHtml = `<div class="space-y-2.5 ${AK_STATE.loading ? 'opacity-70 transition-opacity' : ''}">
      ${visibleGroups.map(g => g.type === 'paket' ? akRenderPaketCard(g) : akRenderSingleCard(g.item)).join('')}
      ${sisaGroups > 0 ? `<button type="button" onclick="akLoadMore()" class="w-full py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-brand-700 hover:bg-brand-50 transition">
        Tampilkan ${Math.min(10, sisaGroups)} berikutnya (sisa ${sisaGroups})
      </button>` : ''}
    </div>`;
  }

  return `
    <div class="space-y-3.5">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-3 min-w-0">
            ${sisBackBtn('akademik')}
            <div class="min-w-0">
              <h2 class="text-base font-extrabold text-slate-900">Akademik</h2>
              <p class="text-xs text-slate-500 mt-0.5">Nilai ujian digital &amp; penilaian yang diterbitkan guru${jamSync ? ` · Disinkron ${esc(jamSync)}` : ''}</p>
            </div>
          </div>
          <button type="button" onclick="akademikLoad(true)" ${AK_STATE.loading ? 'disabled aria-busy="true"' : ''}
            class="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition disabled:opacity-60 disabled:cursor-wait">
            ${AK_STATE.loading ? '<span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-brand-700 border-t-transparent animate-spin" aria-hidden="true"></span><span>Memuat…</span>' : '<span>Muat ulang</span>'}
          </button>
        </div>
        ${childPills ? `<div class="mt-3">${childPills}</div>` : ''}
        ${rawItems.length ? `
        <div class="grid grid-cols-3 gap-2 mt-3">
          <div class="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Penilaian</div>
            <div class="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">${items.length}</div>
          </div>
          ${showAvg ? `
          <div class="rounded-2xl bg-emerald-50 border border-emerald-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-emerald-700 uppercase truncate">Rata-rata</div>
            <div class="text-base font-extrabold text-emerald-900 mt-0.5 tabular-nums">${avg}</div>
          </div>` : `
          <div class="rounded-2xl ${belumTuntas ? 'bg-amber-50 border-amber-100' : 'bg-emerald-50 border-emerald-100'} border p-2.5 text-center">
            <div class="text-[11px] font-bold ${belumTuntas ? 'text-amber-700' : 'text-emerald-700'} uppercase">Bimbingan</div>
            <div class="text-base font-extrabold ${belumTuntas ? 'text-amber-900' : 'text-emerald-900'} mt-0.5 tabular-nums">${belumTuntas}</div>
          </div>`}
          <div class="rounded-2xl bg-sky-50 border border-sky-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-sky-700 uppercase">Tuntas</div>
            <div class="text-base font-extrabold text-sky-900 mt-0.5 tabular-nums">${tuntas}/${items.length}</div>
          </div>
        </div>` : ''}
        ${rawItems.length > 1 ? `
        <div class="mt-3 space-y-2">
          <input type="search" value="${esc(AK_STATE.q)}" oninput="akCari(this.value)" placeholder="Cari judul, mapel, atau nama paket…"
            aria-label="Cari penilaian" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white placeholder:text-slate-400">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            ${mapelSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Mapel</span>
              <select aria-label="Filter mata pelajaran" onchange="akPilihMapel(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                ${mapelSet.map(m => `<option value="${esc(m)}" ${AK_STATE.mapel === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </label>` : ''}
            ${jenisSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Jenis</span>
              <select aria-label="Filter jenis penilaian" onchange="akPilihJenis(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                ${jenisSet.map(j => `<option value="${esc(j)}" ${AK_STATE.jenis === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}
              </select>
            </label>` : ''}
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Status</span>
              <select aria-label="Filter status ketuntasan" onchange="akPilihStatus(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                <option value="tuntas" ${AK_STATE.status === 'tuntas' ? 'selected' : ''}>Tuntas</option>
                <option value="belum" ${AK_STATE.status === 'belum' ? 'selected' : ''}>Belum Tuntas</option>
              </select>
            </label>
          </div>
          ${filterAktif ? `
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Menampilkan ${items.length} dari ${rawItems.length} penilaian</span>
            <button type="button" onclick="akResetFilter()" class="text-[11px] font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Hapus filter</button>
          </div>` : ''}
        </div>` : ''}
      </div>
      ${inlineErrorBanner}
      ${progressHtml}
      ${bodyHtml}
    </div>`;
}

'use strict';
/* ==========================================================================
 *  SIS Custom Dropdown Enhancer (v8.47)
 *  Mengganti tampilan <select> bawaan browser menjadi dropdown modern
 *  yang selaras dengan tema Emerald & Gold SD Negeri 1 Godegan.
 *  Bekerja otomatis di index.html, guru.html, dan web.html tanpa
 *  mengubah event change/FormData/validasi HTML bawaan.
 *  Gunakan atribut data-native-select pada <select> bila ingin lewati.
 * ======================================================================== */
(function () {
  if (window.__SisSelectLoaded) return;
  window.__SisSelectLoaded = true;

  var STYLE_ID = 'sis-select-css';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '.sis-cs-wrap{position:relative;display:block;width:100%;min-width:0;}',
      '.sis-cs-wrap.sis-cs-inline{display:inline-flex;align-items:center;width:auto;max-width:100%;}',
      '@media(max-width:640px){.sis-cs-wrap.sis-cs-inline:not(.sis-cs-emerald){display:block;width:100%;max-width:100%;}}',
      '.sis-cs-wrap.sis-cs-emerald{display:inline-flex;align-items:center;width:auto;flex-shrink:0;}',
      '.sis-cs-wrap.sis-cs-emerald .sis-cs-btn{background:#e4f1e7;border-color:#b7d7c2;color:#166534;font-weight:700;min-height:44px;height:44px;border-radius:15px;padding:0 14px;width:auto;white-space:nowrap;}',
      'html.dark .sis-cs-wrap.sis-cs-emerald .sis-cs-btn{background:rgba(22,101,52,.28);border-color:rgba(134,239,172,.35);color:#bbf7d0;}',
      '.sis-cs-native{display:none!important;visibility:hidden!important;position:absolute!important;width:0!important;height:0!important;opacity:0!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;}',
      '.sis-cs-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:40px;padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:12px;background:#ffffff;color:#0f172a;font-family:inherit;font-size:13.5px;font-weight:600;line-height:1.35;text-align:left;cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s;box-sizing:border-box;}',
      '.sis-cs-btn:hover:not(:disabled){border-color:#166534;background:#f8fafc;}',
      '.sis-cs-btn:focus-visible,.sis-cs-btn.is-open{outline:none;border-color:#166534;box-shadow:0 0 0 3px rgba(22,101,52,.14);}',
      '.sis-cs-btn:disabled{opacity:.55;cursor:not-allowed;background:#f1f5f9;}',
      '.sis-cs-lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.sis-cs-lbl.is-placeholder{color:#64748b;font-weight:500;}',
      '.sis-cs-chev{flex-shrink:0;width:18px;height:18px;color:#475569;transition:transform .18s ease;}',
      '.sis-cs-btn.is-open .sis-cs-chev{transform:rotate(180deg);color:#166534;}',
      '.sis-cs-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.38);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);z-index:99989;opacity:0;pointer-events:none;transition:opacity .16s ease;}',
      '.sis-cs-backdrop.is-open{opacity:1;pointer-events:auto;}',
      '.sis-cs-menu{position:fixed;z-index:99990;background:#ffffff;border:1px solid #d1fae5;border-radius:16px;box-shadow:0 18px 40px -12px rgba(15,23,42,.24),0 4px 12px -4px rgba(22,101,52,.12);display:flex;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(4px) scale(.99);transition:opacity .14s ease,transform .14s ease;font-family:inherit;box-sizing:border-box;}',
      '.sis-cs-menu.is-open{opacity:1;transform:translateY(0) scale(1);}',
      '.sis-cs-menu.is-sheet{left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100%!important;max-width:100%!important;max-height:72vh!important;max-height:72dvh!important;border-radius:20px 20px 0 0;border-bottom:0;padding-bottom:env(safe-area-inset-bottom,0px);transform:translateY(16px);}',
      '.sis-cs-menu.is-sheet.is-open{transform:translateY(0);}',
      '.sis-cs-sheet-head{display:none;align-items:center;justify-content:space-between;padding:12px 16px 8px;border-bottom:1px solid #f1f5f9;}',
      '.sis-cs-menu.is-sheet .sis-cs-sheet-head{display:flex;}',
      '.sis-cs-sheet-title{font-size:13.5px;font-weight:800;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.sis-cs-sheet-close{border:0;background:#f1f5f9;color:#475569;width:30px;height:30px;border-radius:999px;font-size:18px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.sis-cs-search-wrap{padding:8px 10px;border-bottom:1px solid #f1f5f9;background:#f8fafc;}',
      '.sis-cs-search{width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:7px 11px;font-size:13.5px;font-family:inherit;background:#fff;color:#0f172a;outline:none;}',
      '.sis-cs-search:focus{border-color:#166534;box-shadow:0 0 0 3px rgba(22,101,52,.12);}',
      '.sis-cs-list{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px;max-height:280px;}',
      '.sis-cs-menu.is-sheet .sis-cs-list{max-height:54vh;max-height:54dvh;padding:8px 10px 14px;}',
      '.sis-cs-grp{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748b;padding:8px 10px 4px;}',
      '.sis-cs-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:9px 11px;border:0;border-radius:10px;background:transparent;color:#1e293b;font-family:inherit;font-size:13.5px;font-weight:500;text-align:left;cursor:pointer;line-height:1.35;transition:background .12s,color .12s;box-sizing:border-box;}',
      '.sis-cs-opt:hover:not(:disabled),.sis-cs-opt.is-hi{background:#f0fdf4;color:#14532d;}',
      '.sis-cs-opt.is-sel{background:#dcfce7;color:#14532d;font-weight:700;}',
      '.sis-cs-opt:disabled{opacity:.42;cursor:not-allowed;}',
      '.sis-cs-opt-txt{flex:1;min-width:0;word-break:break-word;}',
      '.sis-cs-check{flex-shrink:0;width:16px;height:16px;color:#166534;}',
      '.sis-cs-empty{padding:18px 12px;text-align:center;font-size:12.5px;color:#64748b;}',
      /* Dark mode */
      'html.dark .sis-cs-btn,body.dark .sis-cs-btn,[data-theme="dark"] .sis-cs-btn{background:#1e293b;border-color:#334155;color:#f1f5f9;}',
      'html.dark .sis-cs-btn:hover:not(:disabled),body.dark .sis-cs-btn:hover:not(:disabled),[data-theme="dark"] .sis-cs-btn:hover:not(:disabled){background:#273449;border-color:#22c55e;}',
      'html.dark .sis-cs-lbl.is-placeholder,body.dark .sis-cs-lbl.is-placeholder,[data-theme="dark"] .sis-cs-lbl.is-placeholder{color:#94a3b8;}',
      'html.dark .sis-cs-chev,body.dark .sis-cs-chev,[data-theme="dark"] .sis-cs-chev{color:#94a3b8;}',
      'html.dark .sis-cs-menu,body.dark .sis-cs-menu,[data-theme="dark"] .sis-cs-menu{background:#1e293b;border-color:#334155;box-shadow:0 20px 44px -10px rgba(0,0,0,.55);}',
      'html.dark .sis-cs-search-wrap,body.dark .sis-cs-search-wrap,[data-theme="dark"] .sis-cs-search-wrap{background:#0f172a;border-color:#334155;}',
      'html.dark .sis-cs-search,body.dark .sis-cs-search,[data-theme="dark"] .sis-cs-search{background:#1e293b;border-color:#475569;color:#f8fafc;}',
      'html.dark .sis-cs-sheet-head,body.dark .sis-cs-sheet-head,[data-theme="dark"] .sis-cs-sheet-head{border-color:#334155;}',
      'html.dark .sis-cs-sheet-title,body.dark .sis-cs-sheet-title,[data-theme="dark"] .sis-cs-sheet-title{color:#f8fafc;}',
      'html.dark .sis-cs-sheet-close,body.dark .sis-cs-sheet-close,[data-theme="dark"] .sis-cs-sheet-close{background:#334155;color:#e2e8f0;}',
      'html.dark .sis-cs-opt,body.dark .sis-cs-opt,[data-theme="dark"] .sis-cs-opt{color:#e2e8f0;}',
      'html.dark .sis-cs-opt:hover:not(:disabled),html.dark .sis-cs-opt.is-hi,body.dark .sis-cs-opt:hover:not(:disabled),body.dark .sis-cs-opt.is-hi,[data-theme="dark"] .sis-cs-opt:hover:not(:disabled),[data-theme="dark"] .sis-cs-opt.is-hi{background:#14532d;color:#dcfce7;}',
      'html.dark .sis-cs-opt.is-sel,body.dark .sis-cs-opt.is-sel,[data-theme="dark"] .sis-cs-opt.is-sel{background:#166534;color:#ffffff;}',
      'html.dark .sis-cs-check,body.dark .sis-cs-check,[data-theme="dark"] .sis-cs-check{color:#fde047;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  var CHEV_SVG = '<svg class="sis-cs-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 8 4 4 4-4"/></svg>';
  var CHECK_SVG = '<svg class="sis-cs-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';

  var active = null; // { sel, btn, menu, backdrop, hiIdx }

  function closeActive(restoreFocus) {
    if (!active) return;
    var cur = active;
    active = null;
    cur.btn.classList.remove('is-open');
    cur.btn.setAttribute('aria-expanded', 'false');
    cur.menu.classList.remove('is-open');
    if (cur.backdrop) cur.backdrop.classList.remove('is-open');
    setTimeout(function () {
      if (cur.menu.parentNode) cur.menu.parentNode.removeChild(cur.menu);
      if (cur.backdrop && cur.backdrop.parentNode) cur.backdrop.parentNode.removeChild(cur.backdrop);
    }, 150);
    if (restoreFocus && cur.btn && cur.btn.isConnected) cur.btn.focus();
  }

  function getSelectedOption(sel) {
    if (sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) return sel.options[sel.selectedIndex];
    return sel.options[0] || null;
  }

  function syncTrigger(sel, btn) {
    if (!btn) return;
    var opt = getSelectedOption(sel);
    var lbl = btn.querySelector('.sis-cs-lbl');
    var txt = opt ? (opt.textContent || opt.label || '') : '—';
    if (lbl) {
      lbl.textContent = txt.trim() || '—';
      lbl.classList.toggle('is-placeholder', !opt || opt.value === '');
    }
    btn.disabled = !!sel.disabled;
  }

  function guessTitle(sel) {
    if (sel.getAttribute('aria-label')) return sel.getAttribute('aria-label');
    if (sel.id) {
      var l = document.querySelector('label[for="' + CSS.escape(sel.id) + '"]');
      if (l && l.textContent.trim()) return l.textContent.trim().replace(/\s*\*\s*$/, '');
    }
    var prev = sel.closest('.sis-cs-wrap');
    if (prev && prev.parentElement) {
      var l2 = prev.parentElement.querySelector('label');
      if (l2 && l2.textContent.trim()) return l2.textContent.trim().replace(/\s*\*\s*$/, '');
    }
    return 'Pilih opsi';
  }

  function positionMenu(btn, menu, isSheet) {
    if (isSheet) return;
    var rect = btn.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var minW = Math.max(rect.width, 168);
    var maxW = Math.min(vw - 16, Math.max(minW, 340));
    menu.style.width = Math.min(maxW, Math.max(rect.width, 200)) + 'px';
    var menuW = Math.min(maxW, Math.max(rect.width, 200));
    var left = rect.left;
    if (left + menuW > vw - 8) left = vw - menuW - 8;
    if (left < 8) left = 8;
    menu.style.left = left + 'px';

    var list = menu.querySelector('.sis-cs-list');
    var spaceBelow = vh - rect.bottom - 12;
    var spaceAbove = rect.top - 12;
    var estH = Math.min(280, menu.scrollHeight || 240);
    if (spaceBelow < 180 && spaceAbove > spaceBelow) {
      var mh = Math.max(120, Math.min(320, spaceAbove - 56));
      if (list) list.style.maxHeight = mh + 'px';
      menu.style.top = 'auto';
      menu.style.bottom = (vh - rect.top + 6) + 'px';
    } else {
      var mh2 = Math.max(120, Math.min(320, spaceBelow - 56));
      if (list) list.style.maxHeight = mh2 + 'px';
      menu.style.bottom = 'auto';
      menu.style.top = (rect.bottom + 6) + 'px';
    }
    void estH;
  }

  function openMenu(sel, btn) {
    if (sel.disabled) return;
    if (active && active.sel === sel) { closeActive(true); return; }
    closeActive(false);

    syncTrigger(sel, btn);
    var totalOpts = sel.options.length;
    var isMobile = window.innerWidth <= 640;
    var isSheet = false; // Selalu dropdown inline di bawah tombol, tanpa pop-up/backdrop
    var showSearch = totalOpts >= 8;

    var backdrop = null;
    if (isSheet) {
      backdrop = document.createElement('div');
      backdrop.className = 'sis-cs-backdrop';
      backdrop.addEventListener('click', function () { closeActive(true); });
      document.body.appendChild(backdrop);
    }

    var menu = document.createElement('div');
    menu.className = 'sis-cs-menu' + (isSheet ? ' is-sheet' : '');
    menu.setAttribute('role', 'listbox');

    var head = document.createElement('div');
    head.className = 'sis-cs-sheet-head';
    head.innerHTML = '<div class="sis-cs-sheet-title"></div><button type="button" class="sis-cs-sheet-close" aria-label="Tutup">&times;</button>';
    head.querySelector('.sis-cs-sheet-title').textContent = guessTitle(sel);
    head.querySelector('.sis-cs-sheet-close').addEventListener('click', function () { closeActive(true); });
    menu.appendChild(head);

    var searchInp = null;
    if (showSearch) {
      var sw = document.createElement('div');
      sw.className = 'sis-cs-search-wrap';
      searchInp = document.createElement('input');
      searchInp.type = 'search';
      searchInp.className = 'sis-cs-search';
      searchInp.placeholder = 'Cari pilihan...';
      searchInp.setAttribute('autocomplete', 'off');
      sw.appendChild(searchInp);
      menu.appendChild(sw);
    }

    var list = document.createElement('div');
    list.className = 'sis-cs-list';
    menu.appendChild(list);

    function buildList(query) {
      var q = (query || '').trim().toLowerCase();
      list.innerHTML = '';
      var count = 0;

      function addOpt(opt) {
        var label = (opt.textContent || opt.label || '').trim();
        if (q && label.toLowerCase().indexOf(q) === -1) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sis-cs-opt' + (opt.selected ? ' is-sel' : '');
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
        b.disabled = !!opt.disabled;
        b.dataset.optIndex = String(opt.index);
        b.innerHTML = '<span class="sis-cs-opt-txt"></span>' + (opt.selected ? CHECK_SVG : '');
        b.querySelector('.sis-cs-opt-txt').textContent = label || '—';
        b.addEventListener('click', function () {
          if (opt.disabled) return;
          var changed = sel.selectedIndex !== opt.index;
          sel.selectedIndex = opt.index;
          syncTrigger(sel, btn);
          closeActive(true);
          if (changed) {
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        list.appendChild(b);
        count++;
      }

      Array.prototype.forEach.call(sel.children, function (child) {
        if (child.tagName === 'OPTGROUP') {
          var gOpts = Array.prototype.filter.call(child.children, function (o) {
            if (o.tagName !== 'OPTION') return false;
            var t = (o.textContent || o.label || '').trim().toLowerCase();
            return !q || t.indexOf(q) !== -1;
          });
          if (gOpts.length) {
            var gh = document.createElement('div');
            gh.className = 'sis-cs-grp';
            gh.textContent = child.label || '';
            list.appendChild(gh);
            gOpts.forEach(addOpt);
          }
        } else if (child.tagName === 'OPTION') {
          addOpt(child);
        }
      });

      if (!count) {
        var em = document.createElement('div');
        em.className = 'sis-cs-empty';
        em.textContent = 'Tidak ada pilihan yang cocok.';
        list.appendChild(em);
      }
    }

    buildList('');
    document.body.appendChild(menu);
    positionMenu(btn, menu, isSheet);

    btn.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    active = { sel: sel, btn: btn, menu: menu, backdrop: backdrop, hiIdx: -1 };

    requestAnimationFrame(function () {
      if (backdrop) backdrop.classList.add('is-open');
      menu.classList.add('is-open');
      var selEl = list.querySelector('.is-sel');
      if (selEl && selEl.scrollIntoView) selEl.scrollIntoView({ block: 'nearest' });
      if (searchInp && !isMobile) searchInp.focus();
    });

    if (searchInp) {
      searchInp.addEventListener('input', function () {
        buildList(searchInp.value);
        if (active) active.hiIdx = -1;
      });
    }
  }

  function enhanceSelect(sel) {
    if (!sel || sel.tagName !== 'SELECT') return;
    if (sel.dataset.sisSelectReady === '1') return;
    if (sel.hasAttribute('data-native-select') || sel.multiple || (sel.size && sel.size > 1)) return;
    if (sel.closest('.custom-select') || sel.classList.contains('cs-native')) return;

    injectStyle();
    sel.dataset.sisSelectReady = '1';

    var wrap = document.createElement('div');
    wrap.className = 'sis-cs-wrap' + (sel.getAttribute('data-tone') === 'emerald' ? ' sis-cs-emerald' : '');
    var cs = window.getComputedStyle(sel);
    var isFixedCompact = !!(sel.style && sel.style.maxWidth) || sel.classList.contains('inp-sel') || sel.classList.contains('inp-month');
    var isFormFull = !!(sel.closest('.form-grid, .modal, form') && !isFixedCompact) || sel.classList.contains('w-full') || sel.classList.contains('form-select');
    if (!isFormFull && (cs.display === 'inline-block' || cs.display === 'inline')) {
      wrap.classList.add('sis-cs-inline');
    }

    // Salin margin luar tertentu bila ada class utility pada select
    var parent = sel.parentNode;
    if (!parent) return;
    parent.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('sis-cs-native');
    sel.setAttribute('tabindex', '-1');
    sel.setAttribute('aria-hidden', 'true');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sis-cs-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    if (sel.id) btn.setAttribute('data-for-select', sel.id);
    btn.innerHTML = '<span class="sis-cs-lbl"></span>' + CHEV_SVG;
    wrap.appendChild(btn);

    syncTrigger(sel, btn);

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openMenu(sel, btn);
    });

    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        if (!active || active.sel !== sel) {
          e.preventDefault();
          openMenu(sel, btn);
        }
      }
    });

    sel.addEventListener('change', function () { syncTrigger(sel, btn); });

    // Pantau perubahan option/disabled secara dinamis
    var mo = new MutationObserver(function () {
      syncTrigger(sel, btn);
    });
    mo.observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
  }

  function scanAll(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll('select');
    for (var i = 0; i < nodes.length; i++) enhanceSelect(nodes[i]);
  }

  document.addEventListener('click', function (e) {
    if (!active) return;
    if (active.menu.contains(e.target) || active.btn.contains(e.target)) return;
    closeActive(false);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); closeActive(true); return; }
    var opts = active.menu.querySelectorAll('.sis-cs-opt:not(:disabled)');
    if (!opts.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active.hiIdx = (active.hiIdx + 1) % opts.length;
      opts.forEach(function (o, i) { o.classList.toggle('is-hi', i === active.hiIdx); });
      if (opts[active.hiIdx].scrollIntoView) opts[active.hiIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active.hiIdx = active.hiIdx <= 0 ? opts.length - 1 : active.hiIdx - 1;
      opts.forEach(function (o, i) { o.classList.toggle('is-hi', i === active.hiIdx); });
      if (opts[active.hiIdx].scrollIntoView) opts[active.hiIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && active.hiIdx >= 0 && opts[active.hiIdx]) {
      e.preventDefault();
      opts[active.hiIdx].click();
    }
  });

  window.addEventListener('resize', function () {
    if (active && !active.menu.classList.contains('is-sheet')) {
      positionMenu(active.btn, active.menu, false);
    }
  });

  window.addEventListener('scroll', function (e) {
    if (!active) return;
    if (active.menu.contains(e.target)) return;
    if (!active.menu.classList.contains('is-sheet')) {
      positionMenu(active.btn, active.menu, false);
    }
  }, true);

  window.SisSelect = { enhance: enhanceSelect, scan: scanAll, close: closeActive };

  function boot() {
    injectStyle();
    scanAll(document);
    var docObs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n && n.nodeType === 1) {
            if (n.tagName === 'SELECT') enhanceSelect(n);
            else if (n.querySelectorAll) scanAll(n);
          }
        }
      }
    });
    docObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
