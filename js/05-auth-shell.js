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
