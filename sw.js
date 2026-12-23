/* Service worker — Satu Pintu Digital Sekolah (SDN 1 Godegan)
 * - Satu worker untuk dua tugas: cache cangkang aplikasi (offline) + notifikasi push OneSignal.
 * - Permintaan ke Apps Script (script.google.com) TIDAK pernah disentuh agar data selalu segar.
 * - Naikkan SHELL_VERSION setiap kali index.html diganti (opsional: halaman diambil network-first). */
const SHELL_VERSION = 'v7.33';
const CACHE = 'sis-shell-' + SHELL_VERSION;
const SHELL = ['./', './index.html', './web.html', './catatan.html', './manifest.json?v=7.33', './icon-192.png?v=7.33', './icon-512.png?v=7.33', './logo-sekolah.png?v=7.33', './css/app.css?v=7.33', './css/tw.css?v=7.33', './js/01-core.js?v=7.33', './js/02-api-state.js?v=7.33', './js/03-ui.js?v=7.33', './js/04-sync.js?v=7.33', './js/05-auth-shell.js?v=7.33', './js/06-beranda.js?v=7.33', './js/07-ananda.js?v=7.33', './js/08-jadwal-info.js?v=7.33', './js/09-dokumen.js?v=7.33', './js/10-galeri.js?v=7.33', './js/11-laporan-skm.js?v=7.33', './js/12-operasional.js?v=7.33', './js/13-profil.js?v=7.33', './js/14-agenda.js?v=7.33', './js/15-biodata-koreksi.js?v=7.33', './js/16-boot.js?v=7.33', './js/17-belajar.js?v=7.33', './js/18-karya.js?v=7.33', './js/19-menu.js?v=7.33', './js/20-kartu-pelajar.js?v=7.33', './js/21-persuratan.js?v=7.33', './js/22-akademik.js?v=7.33', './js/23-select.js?v=7.33'];
const CDN_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

// Push OneSignal (harus sinkron di level atas). Gagal offline = diabaikan.
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) { /* offline saat install */ }

// Lencana ikon: tambah 1 setiap push masuk (aplikasi menyetel ulang angka sebenarnya saat dibuka).
self.addEventListener('push', (event) => {
  if (!(self.navigator && self.navigator.setAppBadge)) return;
  event.waitUntil((async () => {
    try {
      const c = await caches.open('sis-badge');
      const r = await c.match('n');
      const n = (r ? parseInt(await r.text(), 10) || 0 : 0) + 1;
      await c.put('n', new Response(String(n)));
      await self.navigator.setAppBadge(n);
    } catch (e) { /* tidak didukung: abaikan */ }
  })());
});

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sis-shell-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Halaman: network-first (selalu versi terbaru), cadangan dari cache saat offline.
  if (req.mode === 'navigate') {
    // Tiap halaman punya cadangan sendiri: SIS (index.html), ujian.html, dan guru.html. Saat offline halaman ujian tetap
    // yang muncul (bukan SIS), sehingga jawaban tertunda di perangkat bisa dikirim begitu jaringan kembali.
    const own = /\/(ujian|guru|web|gembira|7kaih)\.html$/.exec(url.pathname);
    const key = own ? './' + own[1] + '.html' : './index.html';
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && (own || /\/(index\.html)?$/.test(url.pathname))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(key).then((r) => r || caches.match('./index.html')).then((r) => r || caches.match('./')))
    );
    return;
  }

  const sameOrigin = url.origin === self.location.origin;
  const cdn = CDN_HOSTS.includes(url.hostname);
  if (!sameOrigin && !cdn) return;                       // Apps Script, OneSignal, dll: biarkan langsung
  if (url.pathname.endsWith('/sw.js')) return;

  // Aset statis: stale-while-revalidate.
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
