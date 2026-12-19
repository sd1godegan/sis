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
  AppState._ujianTok = null; try { localStorage.removeItem('ujian_tok'); } catch (_) {}
  try { localStorage.removeItem(`${STORAGE_PREFIX}session`); } catch (_) {}
  renderApp();
  showToast('Sesi login telah berakhir. Silakan masuk kembali.', 'warning');
}

function renderLoginView() {
  return `
    <div class="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden" style="background:var(--bg)">
      <div class="absolute inset-x-0 top-0 h-56 sm:h-64 pointer-events-none" style="background:#166534;border-radius:0 0 36px 36px">
        <div class="absolute -right-12 -top-14 w-48 h-48 rounded-full bg-white/10"></div>
        <div class="absolute left-8 top-24 w-24 h-24 rounded-full bg-white/5"></div>
      </div>
      <div class="absolute top-4 right-4 z-20">${themeButtonHtml()}</div>

      <div class="w-full max-w-md sis-card shadow-xl overflow-hidden view-enter relative z-10">
        <!-- Header Identitas Sekolah -->
        <div class="px-6 pt-7 pb-5 text-center border-b" style="border-color:var(--line)">
          <div class="w-20 h-20 mx-auto rounded-2xl bg-white p-1.5 shadow-md border flex items-center justify-center" style="border-color:var(--line)">
            <img src="logo-sekolah.png?v=5.68" alt="Logo SD Negeri 1 Godegan" class="w-full h-full object-contain" />
          </div>
          <span class="inline-block mt-3 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full" style="background:var(--accsoft);color:#8a5a0a">Portal Keluarga & Sekolah</span>
          <h1 class="text-xl sm:text-2xl font-extrabold tracking-tight mt-2">SD Negeri 1 Godegan</h1>
          <p class="text-xs sis-mute mt-1 leading-relaxed">
            Srandakan, Bantul · Satu Pintu Digital Sekolah
          </p>
        </div>

        <!-- Form Login -->
        <form id="form-login" class="p-6 space-y-4">
          <div>
            <label class="block text-xs font-bold mb-2">Masuk Sebagai</label>
            <div class="grid grid-cols-2 gap-2" id="role-selector">
              ${[
                { id: 'ortu', label: 'Orang Tua / Wali', icon: 'ph-users-three' },
                { id: 'siswa', label: 'Siswa', icon: 'ph-student' },
                { id: 'guru', label: 'Guru / Wali Kelas', icon: 'ph-chalkboard-teacher' },
                { id: 'admin', label: 'Admin Sekolah', icon: 'ph-shield-check' }
              ].map((r, idx) => `
                <label class="cursor-pointer">
                  <input type="radio" name="peran" value="${r.id}" class="peer sr-only" ${idx === 0 ? 'checked' : ''} />
                  <div class="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-slate-200 text-xs font-semibold text-slate-600 peer-checked:bg-brand-50 peer-checked:border-brand-300 peer-checked:text-brand-800 transition">
                    <i class="ph-fill ${r.icon} text-base"></i>
                    <span class="truncate">${r.label}</span>
                  </div>
                </label>
              `).join('')}
            </div>
          </div>

          <div>
            <label for="login-username" class="block text-xs font-bold mb-1.5">ID Pengguna / Username</label>
            <div class="relative">
              <i class="ph ph-user text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input id="login-username" name="username" type="text" required autocomplete="username"
                placeholder="Contoh: ortu_budi atau NISN"
                class="w-full pl-10 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300 transition" />
            </div>
          </div>

          <div>
            <label for="login-pin" class="block text-xs font-bold mb-1.5">PIN Keamanan (4–8 Digit)</label>
            <div class="relative">
              <i class="ph ph-lock-key text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2"></i>
              <input id="login-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" required autocomplete="current-password"
                placeholder="Masukkan PIN Anda"
                class="w-full pl-10 pr-11 py-3 rounded-2xl border border-slate-200 bg-slate-50/60 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-300 transition" />
              <button type="button" id="toggle-pin-vis" aria-label="Tampilkan PIN"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1">
                <i class="ph ph-eye text-lg"></i>
              </button>
            </div>
          </div>

          <button type="submit" id="btn-login-submit" data-nobusy
            class="w-full py-3.5 px-4 rounded-2xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition">
            <i class="ph-bold ph-sign-in text-lg"></i>
            <span>Masuk ke Portal SIS</span>
          </button>

          <p class="text-[11px] text-center sis-mute pt-1">
            Lupa PIN? Hubungi Wali Kelas atau Operator Sekolah untuk pengaturan ulang PIN.
          </p>
        </form>
      </div>
    </div>
  `;
}

function bindLoginEvents() {
  const form = document.getElementById('form-login');
  const toggleBtn = document.getElementById('toggle-pin-vis');
  const pinInput = document.getElementById('login-pin');
  if (toggleBtn && pinInput) {
    toggleBtn.onclick = () => {
      const isPass = pinInput.type === 'password';
      pinInput.type = isPass ? 'text' : 'password';
      toggleBtn.innerHTML = `<i class="ph ${isPass ? 'ph-eye-slash' : 'ph-eye'} text-lg"></i>`;
    };
  }
  if (!form) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    const fd = new FormData(form);
    const username = String(fd.get('username') || '').trim();
    const pin = String(fd.get('pin') || '').trim();
    const peran = String(fd.get('peran') || '').trim();

    if (!username || !pin) {
      showToast('ID pengguna dan PIN wajib diisi.', 'warning');
      return;
    }
    btn.disabled = true;
    btn.innerHTML = `<i class="ph ph-spinner animate-spin text-lg"></i><span>Memverifikasi Akun...</span>`;

    try {
      const res = await ApiClient.post('login', { username, pin, peran }, { quiet: true });
      if (!res || !res.ok) {
        showToast((res && res.message) || 'Gagal masuk. Periksa kembali ID dan PIN Anda.', 'error');
        btn.disabled = false;
        btn.innerHTML = `<i class="ph-bold ph-sign-in text-lg"></i><span>Masuk ke Portal SIS</span>`;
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
      showToast('Koneksi ke server terganggu. Periksa jaringan internet Anda.', 'error');
      btn.disabled = false;
      btn.innerHTML = `<i class="ph-bold ph-sign-in text-lg"></i><span>Masuk ke Portal SIS</span>`;
    }
  };
}

function renderForcePinChangeView() {
  return `
    <div class="min-h-screen flex items-center justify-center p-4 bg-slate-900/95">
      <div class="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-7 view-enter">
        <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
          <i class="ph-fill ph-shield-warning text-2xl"></i>
        </div>
        <h2 class="text-lg font-bold text-slate-900">Perbarui PIN Keamanan Anda</h2>
        <p class="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Demi keamanan data keluarga dan sekolah, Anda wajib mengganti PIN bawaan sebelum menggunakan layanan portal.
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
            <button type="button" onclick="doLogout()" class="px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200">
              Keluar
            </button>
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
  AppState.ujianData = null; AppState._ujianBusy = false; AppState._ujianTok = null; try { localStorage.removeItem('ujian_tok'); } catch (_) {} AppState.belajarData = {}; AppState.belajarErr = {}; AppState.belajarKelas = ''; AppState.belajarMapel = ''; AppState.belajarQ = ''; AppState._belajarList = [];
  AppState.loadErr = {}; AppState.biodataErr = false; AppState.koreksiErr = false;
  AppState.agendaData = null; AppState.biodataData = null; AppState.koreksiData = null; AppState.koreksiMenunggu = 0; AppState.agendaBulan = currentMonthIso(); AppState.agendaSel = '';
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
            <img src="logo-sekolah.png?v=5.68" alt="Logo SDN 1 Godegan" class="w-full h-full object-contain" />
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
          ${navItems.map(it => {
            const active = AppState.activeTab === it.id;
            const sideSvg = { beranda:'i-home', operasional:'i-check', info:'i-mega', dokumen:'i-doc', jadwal:'i-clock', agenda:'i-cal', berita:'i-news', galeri:'i-img', karya:'i-palette', ujian:'i-edit', belajar:'i-book', laporan:'i-shield', skm:'i-chart', anak:'i-kids' }[it.id] || 'i-grid';
            return `
              <button type="button" onclick="switchTab('${it.id}')"
                class="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${active ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}">
                <span class="flex items-center gap-3 min-w-0">
                  ${sisIcon(sideSvg, 20)}
                  <span class="truncate">${esc(it.label)}</span>
                </span>
                ${it.badge > 0 ? `<span class="px-2 py-0.5 text-[11px] font-bold rounded-full ${active ? 'bg-white text-brand-800' : 'bg-amber-400 text-amber-950'}">${it.badge}</span>` : ''}
              </button>
            `;
          }).join('')}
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
        <header class="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 h-16 ${AppState.activeTab === 'beranda' ? 'hidden lg:flex' : 'flex'} items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="lg:hidden w-9 h-9 rounded-xl bg-white border border-slate-200 p-0.5 flex items-center justify-center shrink-0">
              <img src="logo-sekolah.png?v=5.68" alt="Logo SDN 1 Godegan" class="w-full h-full object-contain" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h1 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${esc(AppState.activeTab === 'info' && AppState.infoSubTab === 'notifikasi' ? 'Notifikasi' : (navItems.find(n => n.id === AppState.activeTab) || {}).label || (AppState.activeTab === 'menu' ? 'Semua Menu' : AppState.activeTab === 'profil' ? 'Profil' : 'SDN 1 Godegan'))}</h1>
                <span class="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${roleInfo.badge}">
                  <i class="ph-fill ${roleInfo.icon}"></i>
                  ${esc(roleInfo.label)}
                </span>
              </div>
              <p class="text-[11px] text-slate-500 truncate">
                ${AppState.activeTab === 'beranda' ? 'Portal Informasi Keluarga & Sekolah' : (b.hari_ini ? formatTanggalId(b.hari_ini) : 'SDN 1 Godegan')}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <div id="sync-indicator" class="hidden sm:block"></div>
            <span class="hidden sm:block">${themeButtonHtml()}</span>

            <button type="button" onclick="switchTab('info', { infoSubTab: 'notifikasi' })" aria-label="Notifikasi"
              class="relative w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 transition">
              ${sisIcon('i-bell', 20)}
              ${totalNotifUnread > 0 ? `<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">${totalNotifUnread > 99 ? '99+' : totalNotifUnread}</span>` : ''}
            </button>

            <button type="button" onclick="switchTab('profil')" aria-label="Profil Pengguna"
              class="lg:hidden flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 transition">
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
              ${it.badge > 0 ? `<span class="absolute -top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-400 text-amber-950 text-[10px] font-extrabold flex items-center justify-center">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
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
