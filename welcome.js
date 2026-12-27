/* SD Negeri 1 Godegan — Welcome Page (Digital School Gateway) · v139 */
(function () {
  'use strict';
  var SEEN_KEY = 'gd_welcome_seen_v1';
  var LOGO_URL = 'https://sd1godegan.github.io/web/logo-sd1godegan.webp';
  var SERVICES = [
    {
      name: '7KAIH',
      sub: '7 Kebiasaan Anak Indonesia Hebat',
      url: 'https://sd1godegan.github.io/7kaih',
      external: true,
      ico: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'
    },
    {
      name: 'Gembira',
      sub: 'Catatan Karakter & Apresiasi',
      url: 'https://sd1godegan.github.io/gembira',
      external: true,
      ico: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'
    },
    {
      name: 'Rumah MPI',
      sub: 'Media Pembelajaran Interaktif',
      url: 'https://sd1godegan.github.io/mpi',
      external: true,
      ico: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'
    },
    {
      name: 'SIS Godegan',
      sub: 'Sistem Informasi Sekolah',
      url: 'https://sd1godegan.github.io/sis',
      external: true,
      ico: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>'
    },
    {
      name: 'SPMB',
      sub: 'Info & Pengumuman Murid Baru',
      url: 'https://sd1godegan.sch.id/p/spmb.html',
      ico: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>'
    },
    {
      name: 'SKM',
      sub: 'Survei Kepuasan Masyarakat',
      url: 'https://sd1godegan.sch.id/p/skm.html',
      ico: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>'
    }
  ];
  var QUOTES = [
    'Belajar hari ini dengan tekun adalah langkah terbaik menuju masa depan yang cerah.',
    'Karakter yang baik selalu lebih berharga daripada sekadar nilai yang tinggi.',
    'Setiap anak memiliki potensi hebat yang tumbuh melalui semangat dan kebiasaan baik.',
    'Kreativitas lahir dari keberanian mencoba, bertanya, dan terus berkarya.',
    'Prestasi besar dimulai dari langkah kecil yang dilakukan dengan konsisten setiap hari.',
    'Disiplin, jujur, dan peduli adalah cahaya utama generasi GODEGAN BERSINAR.'
  ];

  var clockTimer = null;
  var quoteTimer = null;
  var quoteIdx = 0;

  function markSeen() {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
  }

  function getWibNow() {
    var now = new Date();
    var utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    return new Date(utc + (7 * 3600000));
  }

  function getGreeting(hour) {
    if (hour >= 4 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }

  function updateClock() {
    var wib = getWibNow();
    var hh = String(wib.getHours()).padStart(2, '0');
    var mm = String(wib.getMinutes()).padStart(2, '0');
    var ss = String(wib.getSeconds()).padStart(2, '0');
    var gEl = document.getElementById('gdwGreet');
    var cEl = document.getElementById('gdwClock');
    var dEl = document.getElementById('gdwDate');
    if (gEl) gEl.textContent = getGreeting(wib.getHours()) + '.';
    if (cEl) cEl.textContent = hh + ':' + mm + ':' + ss + ' WIB';
    if (dEl) {
      try {
        dEl.textContent = wib.toLocaleDateString('id-ID', {
          weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
        });
      } catch (e) {
        dEl.textContent = wib.getDate() + '/' + (wib.getMonth() + 1) + '/' + wib.getFullYear();
      }
    }
  }

  function rotateQuote() {
    var qEl = document.getElementById('gdwQuote');
    if (!qEl) return;
    qEl.classList.add('is-fading');
    setTimeout(function () {
      quoteIdx = (quoteIdx + 1) % QUOTES.length;
      qEl.textContent = '"' + QUOTES[quoteIdx] + '"';
      qEl.classList.remove('is-fading');
    }, 320);
  }

  function stopTimers() {
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (quoteTimer) { clearInterval(quoteTimer); quoteTimer = null; }
  }

  function startTimers() {
    stopTimers();
    updateClock();
    clockTimer = setInterval(updateClock, 1000);
    quoteTimer = setInterval(rotateQuote, 7000);
  }

  function buildMarkup(root) {
    if (!root || root.getAttribute('data-gdw-ready') === '1') return;
    root.setAttribute('data-gdw-ready', '1');
    var cardsHtml = SERVICES.map(function (s) {
      var extAttr = s.external ? ' target="_blank" rel="noopener noreferrer"' : '';
      var arr = s.external ? '&#8599;' : '&rarr;';
      var arrTitle = s.external ? ' title="Buka di tab baru"' : '';
      return '<a class="gdw-svc" href="' + s.url + '" data-gdw-nav="1"' + extAttr + arrTitle + '>' +
        '<span class="gdw-svc-ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + s.ico + '</svg></span>' +
        '<span class="gdw-svc-txt">' +
          '<span class="gdw-svc-name">' + s.name + '</span>' +
          '<span class="gdw-svc-sub">' + s.sub + '</span>' +
        '</span>' +
        '<span class="gdw-svc-arr" aria-hidden="true">' + arr + '</span>' +
      '</a>';
    }).join('');

    root.innerHTML =
      '<div class="gdw-shell">' +
        '<header class="gdw-topbar">' +
          '<div class="gdw-brand">' +
            '<div class="gdw-logo-wrap"><img class="gdw-logo" src="' + LOGO_URL + '" alt="Logo SD Negeri 1 Godegan" width="44" height="44" decoding="async" /></div>' +
            '<div class="gdw-brand-txt">' +
              '<div class="gdw-title">SD NEGERI 1 GODEGAN</div>' +
              '<div class="gdw-slogan">GODEGAN BERSINAR</div>' +
            '</div>' +
          '</div>' +
          '<div class="gdw-clock-pill"><span class="gdw-clock-dot" aria-hidden="true"></span><span id="gdwClock">--:--:-- WIB</span><span>&middot;</span><span id="gdwDate"></span></div>' +
        '</header>' +
        '<main class="gdw-split">' +
          '<section class="gdw-left">' +
            '<span class="gdw-kicker">Digital School Gateway</span>' +
            '<h1 class="gdw-greet" id="gdwGreet">Selamat Datang.</h1>' +
            '<p class="gdw-sub-intro">Satu pintu masuk menuju informasi resmi sekolah dan layanan ekosistem digital SD Negeri 1 Godegan.</p>' +
            '<div class="gdw-quote-box"><p class="gdw-quote" id="gdwQuote">"' + QUOTES[0] + '"</p></div>' +
            '<button type="button" class="gdw-main-card" id="gdwEnterSite">' +
              '<div class="gdw-main-left">' +
                '<span class="gdw-main-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg></span>' +
                '<div>' +
                  '<span class="gdw-main-badge">Akses Utama</span>' +
                  '<div class="gdw-main-title">WEBSITE SEKOLAH</div>' +
                  '<p class="gdw-main-desc">Pusat informasi dan pelayanan publik sekolah.</p>' +
                '</div>' +
              '</div>' +
              '<span class="gdw-main-cta">Masuk Beranda <svg viewBox="0 0 24 24" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span>' +
            '</button>' +
          '</section>' +
          '<aside class="gdw-right" aria-label="Layanan Pendukung">' +
            '<div class="gdw-sec-lbl">Layanan Pendukung</div>' +
            '<nav class="gdw-grid" aria-label="Layanan Digital SD Negeri 1 Godegan">' + cardsHtml + '</nav>' +
          '</aside>' +
        '</main>' +
        '<footer class="gdw-foot">Satu pintu masuk, banyak layanan digital, satu identitas sekolah: GODEGAN BERSINAR.</footer>' +
      '</div>';

    var enterBtn = document.getElementById('gdwEnterSite');
    if (enterBtn) enterBtn.addEventListener('click', closeWelcome);

    var navLinks = root.querySelectorAll('a[data-gdw-nav="1"]');
    for (var i = 0; i < navLinks.length; i++) {
      navLinks[i].addEventListener('click', markSeen);
    }
  }

  function closeWelcome() {
    var root = document.getElementById('gd-welcome');
    markSeen();
    stopTimers();
    if (!root) {
      document.documentElement.classList.remove('gd-welcome-active');
      return;
    }
    root.classList.add('gd-welcome-closing');
    setTimeout(function () {
      document.documentElement.classList.remove('gd-welcome-active');
      root.classList.remove('gd-welcome-closing');
    }, 360);
    if (window.location.hash === '#welcome' && window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search.replace(/([?&])welcome=1(&?)/, function (_, p1, p2) { return p2 ? p1 : ''; })); } catch (e) {}
    }
  }

  function openWelcome() {
    var root = document.getElementById('gd-welcome');
    if (!root) return;
    buildMarkup(root);
    document.documentElement.classList.add('gd-welcome-active');
    startTimers();
  }

  window.gdOpenWelcome = openWelcome;
  window.gdCloseWelcome = closeWelcome;

  function boot() {
    var root = document.getElementById('gd-welcome');
    if (!root) return;
    if (document.documentElement.classList.contains('gd-welcome-active')) {
      buildMarkup(root);
      startTimers();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
