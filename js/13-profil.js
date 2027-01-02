'use strict';

/* ==========================================================================
 *  19b. PROFIL (HALAMAN PENUH), AGENDA SEKOLAH, BIODATA ANANDA & KOREKSI DATA
 * ======================================================================== */
const APP_VERSION = '8.43';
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
              class="sis-avatar-cam absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white text-brand-700 border-2 border-brand-700 flex items-center justify-center shadow">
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
            <img src="logo-sekolah.png?v=8.43" alt="Logo SD Negeri 1 Godegan" class="w-10 h-10 rounded-xl shrink-0 object-contain bg-white p-0.5" onerror="this.style.display='none'" />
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
