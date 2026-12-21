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
  
