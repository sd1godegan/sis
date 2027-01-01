/* Service worker — Satu Pintu Digital Sekolah (SDN 1 Godegan) — v8.31 (Updated: 2026-12-31)
 * - Satu worker untuk dua tugas: cache cangkang aplikasi (offline) + notifikasi push OneSignal.
 * - API Apps Script, OneSignal, dan Firebase RTDB (/signals, /public) TIDAK pernah di-cache oleh SW (Network-Only).
 * - Aset berversi (?v=8.31) & ikon lokal memakai Cache-First agar hemat bandwidth & cepat.
 * - Aset CDN dipisah ke cache tersendiri (sis-cdn-v1) agar tidak terhapus saat naik versi SIS.
 * - Navigasi halaman memakai Network-First dengan cadangan offline per halaman. */
const SHELL_VERSION = 'v8.31';
const CACHE = 'sis-shell-' + SHELL_VERSION;
const CDN_CACHE = 'sis-cdn-v1';
const SHELL = [
  './',
  './index.html',
  './web.html',
  './catatan.html',
  './kegiatan.html',
  './manifest.json?v=8.31',
  './icon-192.png?v=8.31',
  './icon-512.png?v=8.31',
  './logo-sekolah.png?v=8.31',
  './css/app.css?v=8.31',
  './css/tw.css?v=8.31',
  './js/app.bundle.js?v=8.31'
];
const CDN_HOSTS = ['unpkg.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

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

  // Guard eksplisit Network-Only: Apps Script, OneSignal, Firebase RTDB / signals.
  const host = url.hostname.toLowerCase();
  if (
    host.includes('script.google.com') ||
    host.includes('script.googleusercontent.com') ||
    host.includes('onesignal.com') ||
    host.includes('firebasedatabase.app') ||
    url.pathname.includes('/signals')
  ) {
    return;
  }

  // Halaman: network-first (selalu versi terbaru), cadangan offline per halaman.
  if (req.mode === 'navigate') {
    const own = /\/(ujian|guru|web|gembira|7kaih|catatan|kegiatan)\.html$/.exec(url.pathname);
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
  const isCdn = CDN_HOSTS.includes(host);
  if (!sameOrigin && !isCdn) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/OneSignalSDKWorker.js')) return;

  // Aset CDN (font, ikon): Cache-First di cache terpisah (sis-cdn-v1).
  if (isCdn) {
    event.respondWith(
      caches.open(CDN_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // Aset lokal berversi (?v=...) & gambar/ikon statis: Cache-First.
  const isVersioned = url.searchParams.has('v');
  const isMedia = /\.(png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(url.pathname);
  if (isVersioned || isMedia) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // Aset lokal lain tanpa versi: Stale-While-Revalidate.
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    )
  );
});
