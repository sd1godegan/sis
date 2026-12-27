'use strict';

/* ---- potongan HTML modal yang dipakai berulang ---- */
const BTN_BATAL = '<button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700">Batal</button>';
/** Judul modal + tombol tutup (judul berupa HTML yang sudah aman). */
function modalHeader(judulHtml) {
  return `<div class="flex items-center justify-between pb-3 border-b border-slate-100">
    <h3 class="text-base font-bold text-slate-900">${judulHtml}</h3>
    <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
  </div>`;
}

/* ==========================================================================
 *  5. TOAST & MODAL ENGINE (TANPA alert() / confirm())
 * ======================================================================== */
function showToast(message, type = 'info', duration = 3500) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const styles = {
    success: 'bg-emerald-900 text-white border-emerald-700',
    error:   'bg-rose-900 text-white border-rose-700',
    warning: 'bg-amber-900 text-white border-amber-700',
    info:    'bg-slate-900 text-white border-slate-700'
  };
  const icons = {
    success: 'ph-check-circle text-emerald-300',
    error:   'ph-warning-circle text-rose-300',
    warning: 'ph-warning text-amber-300',
    info:    'ph-info text-sky-300'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium view-enter ${styles[type] || styles.info}`;
  el.innerHTML = `
    <i class="ph-fill ${icons[type] || icons.info} text-lg shrink-0 mt-0.5"></i>
    <div class="flex-1 leading-snug">${esc(message)}</div>
    <button type="button" class="text-white/70 hover:text-white p-0.5" aria-label="Tutup">
      <i class="ph ph-x text-base"></i>
    </button>
  `;
  el.querySelector('button').onclick = () => el.remove();
  root.appendChild(el);
  if (duration > 0) {
    setTimeout(() => { if (el.parentNode) el.remove(); }, duration);
  }
}

function openModal(html, maxWidthClass = 'max-w-lg') {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]';
  root.innerHTML = `
    <div class="w-full ${maxWidthClass} bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-y-auto overscroll-contain view-enter" style="max-height:calc(100dvh - 2rem);max-height:min(88vh,calc(100dvh - 2rem));padding-bottom:env(safe-area-inset-bottom,0px)" role="dialog" aria-modal="true">
      ${html}
    </div>
  `;
  root.onclick = (e) => {
    if (e.target === root) closeModal();
  };
}

function closeModal() {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.className = 'fixed inset-0 z-50 hidden';
  root.innerHTML = '';
}


/* ==========================================================================
 *  KOMPONEN TEMA: dropdown, pemilih tanggal/bulan, pemilih berkas
 *  Mengganti tampilan bawaan peramban. Elemen asli tetap ada (tersembunyi)
 *  sehingga nilai, validasi form, dan event `change` tetap bekerja.
 * ======================================================================== */
const UI = {
  _anchor: null, _raf: 0,
  init() {
    const run = () => {
      if (this._raf) return;
      this._raf = requestAnimationFrame(() => { this._raf = 0; this.scan(); });
    };
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this._anchor) this.close(); });
    window.addEventListener('resize', () => this.close());
    this.scan();
  },
  scan() {
    if (this._anchor && !document.contains(this._anchor)) this.close();
    document.querySelectorAll('select:not([data-ui])').forEach(el => this.wrapSelect(el));
    document.querySelectorAll('input[type="date"]:not([data-ui]),input[type="month"]:not([data-ui])').forEach(el => this.wrapDate(el));
    document.querySelectorAll('input[type="file"]:not([data-ui]):not(.hidden):not(.sr-only)').forEach(el => this.wrapFile(el));
  },
  _wrap(el) {
    const full = /\bw-full\b/.test(el.className);
    const w = document.createElement('div');
    w.className = 'relative ' + (full ? 'w-full' : 'inline-block');
    el.parentNode.insertBefore(w, el);
    w.appendChild(el);
    return w;
  },
  _btn(el, iconCls) {
    const b = document.createElement('button');
    b.type = 'button';
    const base = el.className.replace(/\bui-hide\b/g, '').replace(/\bbg-white\b/g, '').replace(/\bw-full\b/g, '');
    b.className = base + ' bg-white w-full flex items-center justify-between gap-2 text-left transition hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:opacity-60 disabled:cursor-not-allowed';
    b.innerHTML = `<span class="ui-label truncate min-w-0"></span><i class="ph ${iconCls} text-slate-400 shrink-0"></i>`;
    if (el.getAttribute('aria-label')) b.setAttribute('aria-label', el.getAttribute('aria-label'));
    b.disabled = el.disabled;
    return b;
  },
  /* ---- dropdown ---- */
  wrapSelect(sel) {
    sel.dataset.ui = '1';
    const w = this._wrap(sel);
    sel.classList.add('ui-hide'); sel.tabIndex = -1;
    const b = this._btn(sel, 'ph-caret-down');
    w.appendChild(b);
    const sync = () => {
      const o = sel.options[sel.selectedIndex];
      const lbl = b.querySelector('.ui-label');
      lbl.textContent = o ? o.textContent.trim() : '';
      lbl.classList.toggle('text-slate-400', !o || !o.value);
    };
    sync();
    sel.addEventListener('change', sync);
    b.addEventListener('click', () => { if (this._anchor === b) { this.close(); return; } this.openList(b, sel, sync); });
  },
  openList(b, sel, sync) {
    const title = sel.getAttribute('aria-label') || (sel.closest('div') && sel.closest('div').querySelector('label') ? sel.closest('div').querySelector('label').textContent.trim() : 'Pilih');
    const items = Array.from(sel.options).map((o, i) => `
      <button type="button" role="option" data-i="${i}" aria-selected="${i === sel.selectedIndex}" ${o.disabled ? 'disabled' : ''}
        class="ui-pop-item w-full flex items-center justify-between gap-3 text-left px-3.5 py-3 sm:py-2.5 rounded-xl text-sm ${i === sel.selectedIndex ? 'bg-brand-50 text-brand-800' : 'text-slate-700 hover:bg-slate-100'} disabled:opacity-40">
        <span class="min-w-0 break-words">${esc(o.textContent.trim() || '—')}</span>
        ${i === sel.selectedIndex ? '<i class="ph-bold ph-check text-brand-700 shrink-0"></i>' : ''}
      </button>`).join('');
    const panel = this.open(b, `<div role="listbox" class="space-y-0.5">${items}</div>`, title);
    panel.addEventListener('click', (e) => {
      const it = e.target.closest('.ui-pop-item'); if (!it || it.disabled) return;
      sel.selectedIndex = Number(it.dataset.i);
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sync(); this.close(); b.focus();
    });
    panel.addEventListener('keydown', (e) => {
      const list = Array.from(panel.querySelectorAll('.ui-pop-item:not([disabled])'));
      const i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (list[i + 1] || list[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (list[i - 1] || list[list.length - 1]).focus(); }
    });
    const cur = panel.querySelector('[aria-selected="true"]'); if (cur) { cur.focus({ preventScroll: true }); cur.scrollIntoView({ block: 'nearest' }); }
  },
  /* ---- pop-up umum: kartu di tengah layar di HP, panel melayang di layar lebar ---- */
  open(anchor, html, title) {
    this.close();
    this._anchor = anchor;
    const layer = document.createElement('div');
    layer.id = 'ui-layer';
    layer.className = 'fixed inset-0 z-[80]' + (window.innerWidth < 640 ? ' flex items-center justify-center p-4' : '');
    const mobile = window.innerWidth < 640;
    layer.innerHTML = `<div class="absolute inset-0 ${mobile ? 'bg-slate-950/50' : ''}" data-close="1"></div>
      <div id="ui-panel" class="${mobile ? 'ui-popcenter relative w-full max-w-sm rounded-2xl' : 'absolute rounded-2xl'} bg-white border border-slate-200 shadow-2xl overflow-y-auto" ${mobile ? 'style="max-height:min(78vh,calc(100dvh - 2rem))"' : ''}>
        ${mobile ? `<div class="sticky top-0 bg-white pt-3 pb-2 px-4 border-b border-slate-100 z-10"><div class="text-sm font-bold text-slate-900 truncate">${esc(title || '')}</div></div>` : ''}
        <div class="${mobile ? 'p-2.5' : 'p-1.5'}" id="ui-body">${html}</div>
      </div>`;
    layer.addEventListener('click', (e) => { if (e.target.dataset && e.target.dataset.close) this.close(); });
    document.body.appendChild(layer);
    const panel = layer.querySelector('#ui-panel');
    if (!mobile) {
      const r = anchor.getBoundingClientRect();
      const w = Math.max(r.width, 224);
      panel.style.width = Math.min(w, window.innerWidth - 16) + 'px';
      panel.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
      const below = window.innerHeight - r.bottom - 12, above = r.top - 12;
      const h = Math.min(panel.scrollHeight, 360);
      if (below >= h || below >= above) { panel.style.top = (r.bottom + 6) + 'px'; panel.style.maxHeight = Math.max(160, Math.min(360, below)) + 'px'; }
      else { panel.style.bottom = (window.innerHeight - r.top + 6) + 'px'; panel.style.maxHeight = Math.max(160, Math.min(360, above)) + 'px'; }
    }
    return layer.querySelector('#ui-body').parentElement.querySelector('#ui-body');
  },
  close() {
    const l = document.getElementById('ui-layer'); if (l) l.remove();
    this._anchor = null;
  },
  /* ---- tanggal & bulan ---- */
  wrapDate(inp) {
    inp.dataset.ui = '1';
    const isMonth = inp.type === 'month';
    const w = this._wrap(inp);
    inp.classList.add('ui-hide'); inp.tabIndex = -1;
    const b = this._btn(inp, isMonth ? 'ph-calendar-blank' : 'ph-calendar-blank');
    w.appendChild(b);
    const MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const fmt = () => {
      const v = inp.value; const lbl = b.querySelector('.ui-label');
      if (!v) { lbl.textContent = isMonth ? 'Pilih bulan' : 'Pilih tanggal'; lbl.classList.add('text-slate-400'); return; }
      lbl.classList.remove('text-slate-400');
      const [y, m, d] = v.split('-').map(Number);
      lbl.textContent = isMonth ? `${MON[m - 1]} ${y}` : `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${MON[m - 1].slice(0, 3)} ${y}`;
    };
    fmt();
    inp.addEventListener('change', fmt);
    const pad = (n) => String(n).padStart(2, '0');
    b.addEventListener('click', () => {
      if (this._anchor === b) { this.close(); return; }
      const today = new Date(); const base = inp.value ? inp.value.split('-').map(Number) : [today.getFullYear(), today.getMonth() + 1, today.getDate()];
      let vy = base[0], vm = base[1];
      const min = inp.min || '', max = inp.max || '';
      const body = this.open(b, '<div id="ui-cal"></div>', isMonth ? 'Pilih bulan' : 'Pilih tanggal');
      const pick = (val) => {
        inp.value = val;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        this.close(); b.focus();
      };
      const draw = () => {
        const cal = body.querySelector('#ui-cal'); if (!cal) return;
        const nav = (label, prevJs, nextJs) => `<div class="flex items-center justify-between px-1 pb-2">
          <button type="button" data-nav="-1" class="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
          <div class="text-sm font-extrabold text-slate-900">${label}</div>
          <button type="button" data-nav="1" class="w-9 h-9 rounded-xl hover:bg-slate-100 flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button></div>`;
        if (isMonth) {
          const sel = inp.value ? inp.value.split('-').map(Number) : [0, 0];
          cal.innerHTML = nav(String(vy)) + `<div class="grid grid-cols-3 gap-1.5">${MON.map((n, i) => {
            const v = `${vy}-${pad(i + 1)}`; const off = (min && v < min.slice(0, 7)) || (max && v > max.slice(0, 7));
            const on = sel[0] === vy && sel[1] === i + 1;
            return `<button type="button" data-v="${v}" ${off ? 'disabled' : ''} class="py-2.5 rounded-xl text-sm font-semibold ${on ? 'bg-brand-700 text-white' : 'text-slate-700 hover:bg-slate-100'} disabled:opacity-30">${n.slice(0, 3)}</button>`;
          }).join('')}</div>`;
        } else {
          const first = new Date(vy, vm - 1, 1).getDay(); const days = new Date(vy, vm, 0).getDate();
          const sel = inp.value || ''; const tdy = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
          let cells = ''; for (let i = 0; i < first; i++) cells += '<span></span>';
          for (let d = 1; d <= days; d++) {
            const v = `${vy}-${pad(vm)}-${pad(d)}`; const off = (min && v < min) || (max && v > max);
            const cls = v === sel ? 'bg-brand-700 text-white' : (v === tdy ? 'border border-brand-300 text-brand-800 hover:bg-brand-50' : 'text-slate-700 hover:bg-slate-100');
            cells += `<button type="button" data-v="${v}" ${off ? 'disabled' : ''} class="h-10 rounded-xl text-sm font-semibold ${cls} disabled:opacity-30 disabled:hover:bg-transparent">${d}</button>`;
          }
          cal.innerHTML = nav(`${MON[vm - 1]} ${vy}`) + `<div class="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 pb-1">${HARI.map(h => `<span>${h}</span>`).join('')}</div><div class="grid grid-cols-7 gap-1 text-center">${cells}</div>
            <div class="flex justify-between pt-2 px-1"><button type="button" data-today="1" class="text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Hari ini</button><button type="button" data-close="1" class="text-xs font-semibold text-slate-500 no-underline hover:opacity-80 transition-opacity">Tutup</button></div>`;
        }
      };
      body.addEventListener('click', (e) => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.nav) {
          const d = Number(t.dataset.nav);
          if (isMonth) vy += d; else { vm += d; if (vm < 1) { vm = 12; vy--; } if (vm > 12) { vm = 1; vy++; } }
          draw();
        } else if (t.dataset.v) pick(t.dataset.v);
        else if (t.dataset.today) { const v = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`; if (!(max && v > max) && !(min && v < min)) pick(v); }
        else if (t.dataset.close) this.close();
      });
      draw();
    });
  },
  /* ---- pemilih berkas ---- */
  wrapFile(inp) {
    inp.dataset.ui = '1';
    const w = this._wrap(inp);
    inp.classList.add('ui-hide'); inp.tabIndex = -1;
    const multi = inp.multiple;
    const isImg = /image/.test(inp.accept || '');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-dashed border-brand-300 bg-brand-50/60 hover:bg-brand-50 text-left transition';
    b.innerHTML = `<span class="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0"><i class="ph-bold ${isImg ? 'ph-camera' : 'ph-paperclip'} text-lg"></i></span>
      <span class="min-w-0"><span class="block text-xs font-bold text-brand-800">${isImg ? (multi ? 'Pilih foto' : 'Pilih foto') : 'Pilih berkas'}</span><span class="ui-fname block text-[11px] text-slate-500 truncate">Belum ada yang dipilih</span></span>`;
    w.appendChild(b);
    b.addEventListener('click', () => inp.click());
    inp.addEventListener('change', () => {
      const f = inp.files; const el = b.querySelector('.ui-fname');
      if (f && f.length) el.textContent = f.length === 1 ? f[0].name : f.length + ' berkas dipilih';
    }, true);
  }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => UI.init()); else UI.init();

function openConfirmModal({ title, message, confirmLabel = 'Ya, Lanjutkan', danger = false, onConfirm }) {
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-start gap-3.5">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-rose-100 text-rose-600' : 'bg-brand-100 text-brand-700'}">
          <i class="ph-fill ${danger ? 'ph-warning' : 'ph-question'} text-xl"></i>
        </div>
        <div class="flex-1">
          <h3 class="text-base font-bold text-slate-900">${esc(title)}</h3>
          <p class="text-sm text-slate-600 mt-1 leading-relaxed">${esc(message)}</p>
        </div>
      </div>
      <div class="flex items-center justify-end gap-2.5 mt-6">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition">
          Batal
        </button>
        <button type="button" id="btn-confirm-ok" class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-700 hover:bg-brand-800'}">
          ${esc(confirmLabel)}
        </button>
      </div>
    </div>
  `, 'max-w-md');
  document.getElementById('btn-confirm-ok').onclick = async () => {
    const btn = document.getElementById('btn-confirm-ok');
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    try {
      await onConfirm();
      closeModal();
    } catch (err) {
      btn.disabled = false;
      btn.textContent = confirmLabel;
    }
  };
}
