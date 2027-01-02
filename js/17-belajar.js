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
