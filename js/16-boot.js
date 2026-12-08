'use strict';

/* ==========================================================================
 *  20. RENDERER UTAMA & INISIALISASI BOOTSTRAP (0ms INSTANT BOOT)
 * ======================================================================== */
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
    case 'profil':
      content = renderProfilView();
      break;
    default:
      content = renderBerandaView();
  }

  const _snap = snapForms();
  root.innerHTML = renderAppShell(content);
  restoreForms(_snap);
  updateSyncBadge();
  refreshThemeUi();
  if (AppState.activeTab === 'profil') bindProfilPage();

  if (AppState.activeTab === 'skm') {
    bindSkmFormEvents();
  }
  if (AppState.activeTab === 'galeri' && AppState.galeriAlbum) galBind();
}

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
    await refreshBeranda(false);
    Notif.proses();
    scheduleBackgroundPrefetch();
    Push.configure().then(() => { renderApp(); return Push.resume(); }).catch(() => {});
  } else {
    renderApp();
    Splash.done();
  }
})();
  
