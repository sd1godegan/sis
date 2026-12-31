'use strict';
/* ==========================================================================
 *  SIS Custom Dropdown Enhancer (v7.117)
 *  Mengganti tampilan <select> bawaan browser menjadi dropdown modern
 *  yang selaras dengan tema Emerald & Gold SD Negeri 1 Godegan.
 *  Bekerja otomatis di index.html, guru.html, dan web.html tanpa
 *  mengubah event change/FormData/validasi HTML bawaan.
 *  Gunakan atribut data-native-select pada <select> bila ingin lewati.
 * ======================================================================== */
(function () {
  if (window.__SisSelectLoaded) return;
  window.__SisSelectLoaded = true;

  var STYLE_ID = 'sis-select-css';
  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '.sis-cs-wrap{position:relative;display:block;width:100%;min-width:0;}',
      '.sis-cs-wrap.sis-cs-inline{display:inline-flex;align-items:center;width:auto;max-width:100%;}',
      '@media(max-width:640px){.sis-cs-wrap.sis-cs-inline:not(.sis-cs-emerald){display:block;width:100%;max-width:100%;}}',
      '.sis-cs-wrap.sis-cs-emerald{display:inline-flex;align-items:center;width:auto;flex-shrink:0;}',
      '.sis-cs-wrap.sis-cs-emerald .sis-cs-btn{background:#e4f1e7;border-color:#b7d7c2;color:#166534;font-weight:700;min-height:44px;height:44px;border-radius:15px;padding:0 14px;width:auto;white-space:nowrap;}',
      'html.dark .sis-cs-wrap.sis-cs-emerald .sis-cs-btn{background:rgba(22,101,52,.28);border-color:rgba(134,239,172,.35);color:#bbf7d0;}',
      '.sis-cs-native{display:none!important;visibility:hidden!important;position:absolute!important;width:0!important;height:0!important;opacity:0!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;}',
      '.sis-cs-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:40px;padding:8px 12px;border:1.5px solid #cbd5e1;border-radius:12px;background:#ffffff;color:#0f172a;font-family:inherit;font-size:13.5px;font-weight:600;line-height:1.35;text-align:left;cursor:pointer;transition:border-color .15s,box-shadow .15s,background .15s;box-sizing:border-box;}',
      '.sis-cs-btn:hover:not(:disabled){border-color:#166534;background:#f8fafc;}',
      '.sis-cs-btn:focus-visible,.sis-cs-btn.is-open{outline:none;border-color:#166534;box-shadow:0 0 0 3px rgba(22,101,52,.14);}',
      '.sis-cs-btn:disabled{opacity:.55;cursor:not-allowed;background:#f1f5f9;}',
      '.sis-cs-lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.sis-cs-lbl.is-placeholder{color:#64748b;font-weight:500;}',
      '.sis-cs-chev{flex-shrink:0;width:18px;height:18px;color:#475569;transition:transform .18s ease;}',
      '.sis-cs-btn.is-open .sis-cs-chev{transform:rotate(180deg);color:#166534;}',
      '.sis-cs-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.38);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);z-index:99989;opacity:0;pointer-events:none;transition:opacity .16s ease;}',
      '.sis-cs-backdrop.is-open{opacity:1;pointer-events:auto;}',
      '.sis-cs-menu{position:fixed;z-index:99990;background:#ffffff;border:1px solid #d1fae5;border-radius:16px;box-shadow:0 18px 40px -12px rgba(15,23,42,.24),0 4px 12px -4px rgba(22,101,52,.12);display:flex;flex-direction:column;overflow:hidden;opacity:0;transform:translateY(4px) scale(.99);transition:opacity .14s ease,transform .14s ease;font-family:inherit;box-sizing:border-box;}',
      '.sis-cs-menu.is-open{opacity:1;transform:translateY(0) scale(1);}',
      '.sis-cs-menu.is-sheet{left:0!important;right:0!important;bottom:0!important;top:auto!important;width:100%!important;max-width:100%!important;max-height:72vh!important;max-height:72dvh!important;border-radius:20px 20px 0 0;border-bottom:0;padding-bottom:env(safe-area-inset-bottom,0px);transform:translateY(16px);}',
      '.sis-cs-menu.is-sheet.is-open{transform:translateY(0);}',
      '.sis-cs-sheet-head{display:none;align-items:center;justify-content:space-between;padding:12px 16px 8px;border-bottom:1px solid #f1f5f9;}',
      '.sis-cs-menu.is-sheet .sis-cs-sheet-head{display:flex;}',
      '.sis-cs-sheet-title{font-size:13.5px;font-weight:800;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.sis-cs-sheet-close{border:0;background:#f1f5f9;color:#475569;width:30px;height:30px;border-radius:999px;font-size:18px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}',
      '.sis-cs-search-wrap{padding:8px 10px;border-bottom:1px solid #f1f5f9;background:#f8fafc;}',
      '.sis-cs-search{width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:7px 11px;font-size:13.5px;font-family:inherit;background:#fff;color:#0f172a;outline:none;}',
      '.sis-cs-search:focus{border-color:#166534;box-shadow:0 0 0 3px rgba(22,101,52,.12);}',
      '.sis-cs-list{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px;max-height:280px;}',
      '.sis-cs-menu.is-sheet .sis-cs-list{max-height:54vh;max-height:54dvh;padding:8px 10px 14px;}',
      '.sis-cs-grp{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748b;padding:8px 10px 4px;}',
      '.sis-cs-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:9px 11px;border:0;border-radius:10px;background:transparent;color:#1e293b;font-family:inherit;font-size:13.5px;font-weight:500;text-align:left;cursor:pointer;line-height:1.35;transition:background .12s,color .12s;box-sizing:border-box;}',
      '.sis-cs-opt:hover:not(:disabled),.sis-cs-opt.is-hi{background:#f0fdf4;color:#14532d;}',
      '.sis-cs-opt.is-sel{background:#dcfce7;color:#14532d;font-weight:700;}',
      '.sis-cs-opt:disabled{opacity:.42;cursor:not-allowed;}',
      '.sis-cs-opt-txt{flex:1;min-width:0;word-break:break-word;}',
      '.sis-cs-check{flex-shrink:0;width:16px;height:16px;color:#166534;}',
      '.sis-cs-empty{padding:18px 12px;text-align:center;font-size:12.5px;color:#64748b;}',
      /* Dark mode */
      'html.dark .sis-cs-btn,body.dark .sis-cs-btn,[data-theme="dark"] .sis-cs-btn{background:#1e293b;border-color:#334155;color:#f1f5f9;}',
      'html.dark .sis-cs-btn:hover:not(:disabled),body.dark .sis-cs-btn:hover:not(:disabled),[data-theme="dark"] .sis-cs-btn:hover:not(:disabled){background:#273449;border-color:#22c55e;}',
      'html.dark .sis-cs-lbl.is-placeholder,body.dark .sis-cs-lbl.is-placeholder,[data-theme="dark"] .sis-cs-lbl.is-placeholder{color:#94a3b8;}',
      'html.dark .sis-cs-chev,body.dark .sis-cs-chev,[data-theme="dark"] .sis-cs-chev{color:#94a3b8;}',
      'html.dark .sis-cs-menu,body.dark .sis-cs-menu,[data-theme="dark"] .sis-cs-menu{background:#1e293b;border-color:#334155;box-shadow:0 20px 44px -10px rgba(0,0,0,.55);}',
      'html.dark .sis-cs-search-wrap,body.dark .sis-cs-search-wrap,[data-theme="dark"] .sis-cs-search-wrap{background:#0f172a;border-color:#334155;}',
      'html.dark .sis-cs-search,body.dark .sis-cs-search,[data-theme="dark"] .sis-cs-search{background:#1e293b;border-color:#475569;color:#f8fafc;}',
      'html.dark .sis-cs-sheet-head,body.dark .sis-cs-sheet-head,[data-theme="dark"] .sis-cs-sheet-head{border-color:#334155;}',
      'html.dark .sis-cs-sheet-title,body.dark .sis-cs-sheet-title,[data-theme="dark"] .sis-cs-sheet-title{color:#f8fafc;}',
      'html.dark .sis-cs-sheet-close,body.dark .sis-cs-sheet-close,[data-theme="dark"] .sis-cs-sheet-close{background:#334155;color:#e2e8f0;}',
      'html.dark .sis-cs-opt,body.dark .sis-cs-opt,[data-theme="dark"] .sis-cs-opt{color:#e2e8f0;}',
      'html.dark .sis-cs-opt:hover:not(:disabled),html.dark .sis-cs-opt.is-hi,body.dark .sis-cs-opt:hover:not(:disabled),body.dark .sis-cs-opt.is-hi,[data-theme="dark"] .sis-cs-opt:hover:not(:disabled),[data-theme="dark"] .sis-cs-opt.is-hi{background:#14532d;color:#dcfce7;}',
      'html.dark .sis-cs-opt.is-sel,body.dark .sis-cs-opt.is-sel,[data-theme="dark"] .sis-cs-opt.is-sel{background:#166534;color:#ffffff;}',
      'html.dark .sis-cs-check,body.dark .sis-cs-check,[data-theme="dark"] .sis-cs-check{color:#fde047;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  var CHEV_SVG = '<svg class="sis-cs-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 8 4 4 4-4"/></svg>';
  var CHECK_SVG = '<svg class="sis-cs-check" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 10.5 3.5 3.5 7.5-8"/></svg>';

  var active = null; // { sel, btn, menu, backdrop, hiIdx }

  function closeActive(restoreFocus) {
    if (!active) return;
    var cur = active;
    active = null;
    cur.btn.classList.remove('is-open');
    cur.btn.setAttribute('aria-expanded', 'false');
    cur.menu.classList.remove('is-open');
    if (cur.backdrop) cur.backdrop.classList.remove('is-open');
    setTimeout(function () {
      if (cur.menu.parentNode) cur.menu.parentNode.removeChild(cur.menu);
      if (cur.backdrop && cur.backdrop.parentNode) cur.backdrop.parentNode.removeChild(cur.backdrop);
    }, 150);
    if (restoreFocus && cur.btn && cur.btn.isConnected) cur.btn.focus();
  }

  function getSelectedOption(sel) {
    if (sel.selectedIndex >= 0 && sel.options[sel.selectedIndex]) return sel.options[sel.selectedIndex];
    return sel.options[0] || null;
  }

  function syncTrigger(sel, btn) {
    if (!btn) return;
    var opt = getSelectedOption(sel);
    var lbl = btn.querySelector('.sis-cs-lbl');
    var txt = opt ? (opt.textContent || opt.label || '') : '—';
    if (lbl) {
      lbl.textContent = txt.trim() || '—';
      lbl.classList.toggle('is-placeholder', !opt || opt.value === '');
    }
    btn.disabled = !!sel.disabled;
  }

  function guessTitle(sel) {
    if (sel.getAttribute('aria-label')) return sel.getAttribute('aria-label');
    if (sel.id) {
      var l = document.querySelector('label[for="' + CSS.escape(sel.id) + '"]');
      if (l && l.textContent.trim()) return l.textContent.trim().replace(/\s*\*\s*$/, '');
    }
    var prev = sel.closest('.sis-cs-wrap');
    if (prev && prev.parentElement) {
      var l2 = prev.parentElement.querySelector('label');
      if (l2 && l2.textContent.trim()) return l2.textContent.trim().replace(/\s*\*\s*$/, '');
    }
    return 'Pilih opsi';
  }

  function positionMenu(btn, menu, isSheet) {
    if (isSheet) return;
    var rect = btn.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var minW = Math.max(rect.width, 168);
    var maxW = Math.min(vw - 16, Math.max(minW, 340));
    menu.style.width = Math.min(maxW, Math.max(rect.width, 200)) + 'px';
    var menuW = Math.min(maxW, Math.max(rect.width, 200));
    var left = rect.left;
    if (left + menuW > vw - 8) left = vw - menuW - 8;
    if (left < 8) left = 8;
    menu.style.left = left + 'px';

    var list = menu.querySelector('.sis-cs-list');
    var spaceBelow = vh - rect.bottom - 12;
    var spaceAbove = rect.top - 12;
    var estH = Math.min(280, menu.scrollHeight || 240);
    if (spaceBelow < 180 && spaceAbove > spaceBelow) {
      var mh = Math.max(120, Math.min(320, spaceAbove - 56));
      if (list) list.style.maxHeight = mh + 'px';
      menu.style.top = 'auto';
      menu.style.bottom = (vh - rect.top + 6) + 'px';
    } else {
      var mh2 = Math.max(120, Math.min(320, spaceBelow - 56));
      if (list) list.style.maxHeight = mh2 + 'px';
      menu.style.bottom = 'auto';
      menu.style.top = (rect.bottom + 6) + 'px';
    }
    void estH;
  }

  function openMenu(sel, btn) {
    if (sel.disabled) return;
    if (active && active.sel === sel) { closeActive(true); return; }
    closeActive(false);

    syncTrigger(sel, btn);
    var totalOpts = sel.options.length;
    var isMobile = window.innerWidth <= 640;
    var isSheet = false; // Selalu dropdown inline di bawah tombol, tanpa pop-up/backdrop
    var showSearch = totalOpts >= 8;

    var backdrop = null;
    if (isSheet) {
      backdrop = document.createElement('div');
      backdrop.className = 'sis-cs-backdrop';
      backdrop.addEventListener('click', function () { closeActive(true); });
      document.body.appendChild(backdrop);
    }

    var menu = document.createElement('div');
    menu.className = 'sis-cs-menu' + (isSheet ? ' is-sheet' : '');
    menu.setAttribute('role', 'listbox');

    var head = document.createElement('div');
    head.className = 'sis-cs-sheet-head';
    head.innerHTML = '<div class="sis-cs-sheet-title"></div><button type="button" class="sis-cs-sheet-close" aria-label="Tutup">&times;</button>';
    head.querySelector('.sis-cs-sheet-title').textContent = guessTitle(sel);
    head.querySelector('.sis-cs-sheet-close').addEventListener('click', function () { closeActive(true); });
    menu.appendChild(head);

    var searchInp = null;
    if (showSearch) {
      var sw = document.createElement('div');
      sw.className = 'sis-cs-search-wrap';
      searchInp = document.createElement('input');
      searchInp.type = 'search';
      searchInp.className = 'sis-cs-search';
      searchInp.placeholder = 'Cari pilihan...';
      searchInp.setAttribute('autocomplete', 'off');
      sw.appendChild(searchInp);
      menu.appendChild(sw);
    }

    var list = document.createElement('div');
    list.className = 'sis-cs-list';
    menu.appendChild(list);

    function buildList(query) {
      var q = (query || '').trim().toLowerCase();
      list.innerHTML = '';
      var count = 0;

      function addOpt(opt) {
        var label = (opt.textContent || opt.label || '').trim();
        if (q && label.toLowerCase().indexOf(q) === -1) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sis-cs-opt' + (opt.selected ? ' is-sel' : '');
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
        b.disabled = !!opt.disabled;
        b.dataset.optIndex = String(opt.index);
        b.innerHTML = '<span class="sis-cs-opt-txt"></span>' + (opt.selected ? CHECK_SVG : '');
        b.querySelector('.sis-cs-opt-txt').textContent = label || '—';
        b.addEventListener('click', function () {
          if (opt.disabled) return;
          var changed = sel.selectedIndex !== opt.index;
          sel.selectedIndex = opt.index;
          syncTrigger(sel, btn);
          closeActive(true);
          if (changed) {
            sel.dispatchEvent(new Event('input', { bubbles: true }));
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
        list.appendChild(b);
        count++;
      }

      Array.prototype.forEach.call(sel.children, function (child) {
        if (child.tagName === 'OPTGROUP') {
          var gOpts = Array.prototype.filter.call(child.children, function (o) {
            if (o.tagName !== 'OPTION') return false;
            var t = (o.textContent || o.label || '').trim().toLowerCase();
            return !q || t.indexOf(q) !== -1;
          });
          if (gOpts.length) {
            var gh = document.createElement('div');
            gh.className = 'sis-cs-grp';
            gh.textContent = child.label || '';
            list.appendChild(gh);
            gOpts.forEach(addOpt);
          }
        } else if (child.tagName === 'OPTION') {
          addOpt(child);
        }
      });

      if (!count) {
        var em = document.createElement('div');
        em.className = 'sis-cs-empty';
        em.textContent = 'Tidak ada pilihan yang cocok.';
        list.appendChild(em);
      }
    }

    buildList('');
    document.body.appendChild(menu);
    positionMenu(btn, menu, isSheet);

    btn.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    active = { sel: sel, btn: btn, menu: menu, backdrop: backdrop, hiIdx: -1 };

    requestAnimationFrame(function () {
      if (backdrop) backdrop.classList.add('is-open');
      menu.classList.add('is-open');
      var selEl = list.querySelector('.is-sel');
      if (selEl && selEl.scrollIntoView) selEl.scrollIntoView({ block: 'nearest' });
      if (searchInp && !isMobile) searchInp.focus();
    });

    if (searchInp) {
      searchInp.addEventListener('input', function () {
        buildList(searchInp.value);
        if (active) active.hiIdx = -1;
      });
    }
  }

  function enhanceSelect(sel) {
    if (!sel || sel.tagName !== 'SELECT') return;
    if (sel.dataset.sisSelectReady === '1') return;
    if (sel.hasAttribute('data-native-select') || sel.multiple || (sel.size && sel.size > 1)) return;
    if (sel.closest('.custom-select') || sel.classList.contains('cs-native')) return;

    injectStyle();
    sel.dataset.sisSelectReady = '1';

    var wrap = document.createElement('div');
    wrap.className = 'sis-cs-wrap' + (sel.getAttribute('data-tone') === 'emerald' ? ' sis-cs-emerald' : '');
    var cs = window.getComputedStyle(sel);
    var isFixedCompact = !!(sel.style && sel.style.maxWidth) || sel.classList.contains('inp-sel') || sel.classList.contains('inp-month');
    var isFormFull = !!(sel.closest('.form-grid, .modal, form') && !isFixedCompact) || sel.classList.contains('w-full') || sel.classList.contains('form-select');
    if (!isFormFull && (cs.display === 'inline-block' || cs.display === 'inline')) {
      wrap.classList.add('sis-cs-inline');
    }

    // Salin margin luar tertentu bila ada class utility pada select
    var parent = sel.parentNode;
    if (!parent) return;
    parent.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('sis-cs-native');
    sel.setAttribute('tabindex', '-1');
    sel.setAttribute('aria-hidden', 'true');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sis-cs-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    if (sel.id) btn.setAttribute('data-for-select', sel.id);
    btn.innerHTML = '<span class="sis-cs-lbl"></span>' + CHEV_SVG;
    wrap.appendChild(btn);

    syncTrigger(sel, btn);

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openMenu(sel, btn);
    });

    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        if (!active || active.sel !== sel) {
          e.preventDefault();
          openMenu(sel, btn);
        }
      }
    });

    sel.addEventListener('change', function () { syncTrigger(sel, btn); });

    // Pantau perubahan option/disabled secara dinamis
    var mo = new MutationObserver(function () {
      syncTrigger(sel, btn);
    });
    mo.observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
  }

  function scanAll(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var nodes = scope.querySelectorAll('select');
    for (var i = 0; i < nodes.length; i++) enhanceSelect(nodes[i]);
  }

  document.addEventListener('click', function (e) {
    if (!active) return;
    if (active.menu.contains(e.target) || active.btn.contains(e.target)) return;
    closeActive(false);
  }, true);

  document.addEventListener('keydown', function (e) {
    if (!active) return;
    if (e.key === 'Escape') { e.preventDefault(); closeActive(true); return; }
    var opts = active.menu.querySelectorAll('.sis-cs-opt:not(:disabled)');
    if (!opts.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active.hiIdx = (active.hiIdx + 1) % opts.length;
      opts.forEach(function (o, i) { o.classList.toggle('is-hi', i === active.hiIdx); });
      if (opts[active.hiIdx].scrollIntoView) opts[active.hiIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active.hiIdx = active.hiIdx <= 0 ? opts.length - 1 : active.hiIdx - 1;
      opts.forEach(function (o, i) { o.classList.toggle('is-hi', i === active.hiIdx); });
      if (opts[active.hiIdx].scrollIntoView) opts[active.hiIdx].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && active.hiIdx >= 0 && opts[active.hiIdx]) {
      e.preventDefault();
      opts[active.hiIdx].click();
    }
  });

  window.addEventListener('resize', function () {
    if (active && !active.menu.classList.contains('is-sheet')) {
      positionMenu(active.btn, active.menu, false);
    }
  });

  window.addEventListener('scroll', function (e) {
    if (!active) return;
    if (active.menu.contains(e.target)) return;
    if (!active.menu.classList.contains('is-sheet')) {
      positionMenu(active.btn, active.menu, false);
    }
  }, true);

  window.SisSelect = { enhance: enhanceSelect, scan: scanAll, close: closeActive };

  function boot() {
    injectStyle();
    scanAll(document);
    var docObs = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n && n.nodeType === 1) {
            if (n.tagName === 'SELECT') enhanceSelect(n);
            else if (n.querySelectorAll) scanAll(n);
          }
        }
      }
    });
    docObs.observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
