/* SD Negeri 1 Godegan — Silent Website Preloader · v139 */
(function () {
  'use strict';
  if (!document.documentElement.classList.contains('gd-welcome-active')) return;
  if (window.__gdPreloadStarted) return;
  window.__gdPreloadStarted = true;

  var API = 'https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
  var SNAPSHOT = 'https://sd1godegan.github.io/web/home.json';
  var HOME_KEY = 'gd_home_v1';
  var HOME_TTL = 300000;      // 5 menit (selaras app.js)
  var BANNER_KEY = 'gd_banners_v1';
  var BANNER_TTL = 600000;    // 10 menit (selaras app.js)
  var preloadedSlide = '';

  function preloadSlide(d) {
    try {
      var s = d && d.slider && d.slider[0];
      var u = s && (s.gambar_url || s.thumbnail_url || s.url || '');
      if (!u || u === preloadedSlide) return;
      preloadedSlide = u;
      var img = new Image();
      try { img.fetchPriority = 'high'; } catch (e) {}
      img.src = u;
    } catch (e) {}
  }

  function readCache(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveCache(key, data) {
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
  }

  function runImmediatePreload() {
    if (!window.fetch) return;
    var cachedHome = readCache(HOME_KEY);
    var homeFresh = !!(cachedHome && cachedHome.t && cachedHome.d && cachedHome.d.ok && (Date.now() - cachedHome.t) < HOME_TTL);
    if (cachedHome && cachedHome.d && cachedHome.d.slider) preloadSlide(cachedHome.d);

    if (!homeFresh && !window.__gdHomeEarlyFetch) {
      if (!cachedHome || !cachedHome.d || !cachedHome.d.ok) {
        try {
          fetch(SNAPSHOT, { method: 'GET', mode: 'cors', credentials: 'omit', cache: 'default' })
            .then(function (r) { if (!r.ok) throw 0; return r.json(); })
            .then(function (d) { if (d && d.ok && d.stats) preloadSlide(d); })
            .catch(function () {});
        } catch (e) {}
      }
      try {
        var homePromise = fetch(API + '?action=publicHome', {
          method: 'GET', mode: 'cors', credentials: 'omit', cache: 'default'
        });
        window.__gdHomeEarlyFetch = homePromise;
        homePromise.then(function (r) { return r.clone().json(); }).then(function (d) {
          if (d && d.ok && d.stats) {
            saveCache(HOME_KEY, d);
            preloadSlide(d);
          }
        }).catch(function () {});
      } catch (e) {}
    }

    var cachedBanner = readCache(BANNER_KEY);
    var bannerFresh = !!(cachedBanner && cachedBanner.t && cachedBanner.d && (Date.now() - cachedBanner.t) < BANNER_TTL);
    if (!bannerFresh) {
      try {
        fetch(API + '?action=publicBanners', {
          method: 'GET', mode: 'cors', credentials: 'omit', cache: 'default'
        }).then(function (r) { return r.json(); }).then(function (d) {
          if (d && d.ok) saveCache(BANNER_KEY, d);
        }).catch(function () {});
      } catch (e) {}
    }
  }

  // Mulai seketika tanpa menunggu requestIdleCallback agar foto slide & data siap saat layar hijau ditutup
  runImmediatePreload();
})();
