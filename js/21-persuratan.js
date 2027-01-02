'use strict';

/* ==========================================================================
 *  21. RUANG PERSURATAN (BUKU AGENDA, TEMPLATE SURAT & PENGATURAN KOP/KS)
 *  - Admin/Guru: Tab Permohonan (proses + nomor otomatis 422/...)
 *                Tab Buku Agenda (Keluar 422, Undangan 005, Masuk)
 *                4 template surat permohonan + template cetak Undangan (005)
 *                Pengaturan Kop/TTD/Cap/KS & upload gambar langsung (Admin)
 *                Export CSV
 *  - Orang Tua:  Ajukan permohonan surat + pantau status + cetak bila SIAP/SELESAI
 * ======================================================================== */

const SURAT_JENIS_LABEL = {
  AKTIF_SEKOLAH: 'Surat Keterangan Aktif Sekolah',
  KELAKUAN_BAIK: 'Surat Keterangan Berkelakuan Baik',
  PINDAH_MUTASI: 'Surat Keterangan Pindah / Mutasi',
  LEGALISIR: 'Surat Pengantar Legalisir / Salinan Dokumen'
};

const SURAT_STATUS_STYLE = {
  MENUNGGU: { cls: 'bg-amber-50 text-amber-800 border-amber-200', lbl: 'Menunggu' },
  DIPROSES: { cls: 'bg-sky-50 text-sky-800 border-sky-200', lbl: 'Diproses' },
  SIAP:     { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', lbl: 'Siap Diambil' },
  SELESAI:  { cls: 'bg-emerald-100 text-emerald-900 border-emerald-300', lbl: 'Selesai' },
  DITOLAK:  { cls: 'bg-rose-50 text-rose-800 border-rose-200', lbl: 'Ditolak' }
};

function srtEnsureState() {
  if (!AppState.srtTab) AppState.srtTab = isAdminUser() ? 'permohonan' : 'ortu';
  if (!AppState.srtArah) AppState.srtArah = 'ALL';
  if (!AppState.srtTahun) AppState.srtTahun = String(new Date().getFullYear());
  if (!AppState.srtStatus) AppState.srtStatus = 'ALL';
  if (AppState.srtQ == null) AppState.srtQ = '';
}

function srtSetBtnBusy(btn, busy, labelBusy) {
  if (!btn) return;
  if (busy) {
    if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
    btn.setAttribute('data-nobusy', '1');
    btn.classList.remove('is-busy');
    btn.disabled = true;
    btn.classList.add('opacity-75', 'cursor-wait', 'inline-flex', 'items-center', 'justify-center', 'gap-1.5');
    btn.innerHTML = `<i class="ph-bold ph-spinner animate-spin"></i><span>${esc(labelBusy || 'Memproses...')}</span>`;
  } else {
    btn.disabled = false;
    btn.classList.remove('opacity-75', 'cursor-wait');
    if (btn.dataset.origHtml) { btn.innerHTML = btn.dataset.origHtml; delete btn.dataset.origHtml; }
  }
}

function srtFmtTglIndo(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s || '-';
  const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${parseInt(m[3], 10)} ${bln[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
}

function srtCfg() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    ks_nama: String(p.ks_nama || '').trim(),
    ks_nip: String(p.ks_nip || '').trim(),
    ks_ttd_url: safeHref(p.ks_ttd_url || ''),
    cap_url: safeHref(p.cap_url || ''),
    kop_url: safeHref(p.kop_url || ''),
    tgl_terbit: String(p.tgl_terbit || '').trim(),
    kode_unit: String(p.kode_unit || 'SRA.D.01').trim(),
    kode_keluar: String(p.kode_keluar || '422').trim(),
    kode_undangan: String(p.kode_undangan || '005').trim()
  };
}

function srtKopHtml(cfg) {
  if (cfg.kop_url) return `<img src="${esc(cfg.kop_url)}" alt="Kop Surat" class="kop-img" />`;
  return `<div class="kop-fallback">
    <img src="logo-sekolah.png" alt="Logo" class="kop-logo" />
    <div class="kop-txt">
      <div class="kop-dinas">PEMERINTAH KABUPATEN BANTUL<br/>DINAS PENDIDIKAN, KEPEMUDAAN, DAN OLAHRAGA</div>
      <div class="kop-sch">SD NEGERI 1 GODEGAN</div>
      <div class="kop-addr">Bantul, Daerah Istimewa Yogyakarta</div>
    </div>
  </div>`;
}

function srtSignHtml(cfg, tglSurat) {
  const ttdImgs = (cfg.ks_ttd_url ? `<img src="${esc(cfg.ks_ttd_url)}" alt="TTD" class="sign-ttd" />` : '') +
                  (cfg.cap_url ? `<img src="${esc(cfg.cap_url)}" alt="Cap" class="sign-cap" />` : '');
  return `<div class="sign-wrap">
    <div>${esc(tglSurat)}</div>
    <div>Kepala Sekolah,</div>
    <div class="sign-area">${ttdImgs}</div>
    <div class="sign-nama">${esc(cfg.ks_nama || '(................................)')}</div>
    ${cfg.ks_nip ? `<div class="sign-nip">NIP. ${esc(cfg.ks_nip)}</div>` : ''}
  </div>`;
}

const SRT_PRINT_CSS = `
  @page { size: A4 portrait; margin: 15mm 20mm 20mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 11pt; line-height: 1.5; color: #000; background: #fff; }
  .kop-img { width: 100%; height: auto; display: block; margin-bottom: 12px; }
  .kop-fallback { display: flex; align-items: center; gap: 14px; border-bottom: 3.5px double #000; padding-bottom: 10px; margin-bottom: 18px; }
  .kop-logo { width: 72px; height: 72px; object-fit: contain; }
  .kop-txt { flex: 1; text-align: center; line-height: 1.25; }
  .kop-dinas { font-size: 11.5pt; font-weight: 700; }
  .kop-sch { font-size: 16pt; font-weight: 800; letter-spacing: .04em; margin: 2px 0; }
  .kop-addr { font-size: 10pt; font-style: italic; }
  .title-wrap { text-align: center; margin: 14px 0 18px; }
  .title { font-size: 13pt; font-weight: 700; text-decoration: underline; text-transform: uppercase; letter-spacing: .03em; }
  .nomor { font-size: 11.5pt; margin-top: 2px; }
  p { margin: 0 0 12px; text-align: justify; }
  table.bio { border-collapse: collapse; margin: 8px 0 14px 28px; width: calc(100% - 28px); }
  table.bio td { padding: 3px 0; vertical-align: top; }
  table.bio td.lbl { width: 170px; }
  table.bio td.sep { width: 14px; }
  table.bio td.val { font-weight: 700; }
  table.meta { border-collapse: collapse; margin: 0 0 16px; width: 100%; }
  table.meta td { padding: 2px 0; vertical-align: top; }
  table.meta td.lbl { width: 92px; }
  table.meta td.sep { width: 12px; }
  .sign-wrap { width: 76mm; margin: 10mm 0 0 auto; text-align: center; line-height: 1.35; }
  .sign-area { position: relative; height: 20mm; display: flex; align-items: center; justify-content: center; margin: 0.5mm 0; }
  .sign-cap { position: absolute; left: -5px; top: auto; height: 145px; width: auto; opacity: .82; mix-blend-mode: multiply; z-index: 10; pointer-events: none; }
  .sign-ttd { position: relative; z-index: 1; height: 120px; width: auto; max-width: 190px; object-fit: contain; }
  .sign-nama { font-weight: 700; text-decoration: underline; }
  .sign-nip { font-size: 10pt; }
`;

async function srtLoad(force = false, btn = null) {
  srtEnsureState();
  if (AppState.srtLoading) return;
  const _role = AppState.user ? AppState.user.peran : '';
  const _uid = String((AppState.user && AppState.user.id_user) || '');
  if (_role !== 'admin' && _role !== 'ortu') return;
  if (AppState.srtOwnerId !== _uid) {
    AppState.srtPermohonan = null;
    AppState.srtAgenda = null;
    AppState.srtPermohonanErr = '';
    AppState.srtAgendaErr = '';
    AppState.srtOwnerId = _uid;
    force = true;
  }
  if (!force && !isAdminUser() && AppState.srtPermohonan) {
    if (AppState.activeTab === 'persuratan') renderApp();
    return;
  }
  if (!force && isAdminUser() && AppState.srtPermohonan && AppState.srtAgenda) {
    if (AppState.activeTab === 'persuratan') renderApp();
    return;
  }

  srtSetBtnBusy(btn, true, 'Memuat...');
  AppState.srtLoading = true;
  AppState.srtPermohonanErr = '';
  AppState.srtAgendaErr = '';
  if (AppState.activeTab === 'persuratan') renderApp();

  try {
    if (!isAdminUser()) {
      const r = await ApiClient.post('get_surat_permohonan', { status: 'ALL' }, { quiet: true });
      if (r && r.ok) {
        AppState.srtPermohonan = { ok: true, items: Array.isArray(r.items) ? r.items : [] };
      } else {
        AppState.srtPermohonanErr = (r && r.message) || 'Gagal memuat riwayat permohonan surat.';
        showToast(AppState.srtPermohonanErr, 'error');
      }
      return;
    }

    let rP = null, rA = null;
    try {
      const mRes = await ApiClient.post('multi', {
        items: [
          { action: 'get_surat_permohonan', status: 'ALL' },
          { action: 'get_surat_agenda', tahun: AppState.srtTahun, arah: 'ALL' }
        ]
      }, { nobatch: true, quiet: true });
      if (mRes && mRes.ok && Array.isArray(mRes.results) && mRes.results.length === 2) {
        rP = mRes.results[0];
        rA = mRes.results[1];
      }
    } catch (_) {}
    if (!rP || !rA || rP.error === 'busy' || rP.error === 'server_busy' || rA.error === 'busy' || rA.error === 'server_busy') {
      [rP, rA] = await Promise.all([
        (!rP || rP.error === 'busy' || rP.error === 'server_busy')
          ? ApiClient.post('get_surat_permohonan', { status: 'ALL' }, { nobatch: true, quiet: true }).catch(e => ({ ok: false, message: e && e.message }))
          : rP,
        (!rA || rA.error === 'busy' || rA.error === 'server_busy')
          ? ApiClient.post('get_surat_agenda', { tahun: AppState.srtTahun, arah: 'ALL' }, { nobatch: true, quiet: true }).catch(e => ({ ok: false, message: e && e.message }))
          : rA
      ]);
    }
    if (rP && rP.ok) {
      AppState.srtPermohonan = Object.assign({}, rP, { items: Array.isArray(rP.items) ? rP.items : [] });
    } else {
      AppState.srtPermohonanErr = (rP && rP.message) || 'Gagal memuat permohonan ortu.';
      showToast(AppState.srtPermohonanErr, 'error');
    }
    if (rA && rA.ok) {
      AppState.srtAgenda = Object.assign({}, rA, { items: Array.isArray(rA.items) ? rA.items : [] });
    } else {
      AppState.srtAgendaErr = (rA && rA.message) || 'Gagal memuat buku agenda.';
      showToast(AppState.srtAgendaErr, 'error');
    }
  } catch (_) {
    const msg = 'Tidak dapat terhubung ke server persuratan.';
    AppState.srtPermohonanErr = msg;
    AppState.srtAgendaErr = msg;
    showToast(msg, 'error');
  } finally {
    AppState.srtLoading = false;
    srtSetBtnBusy(btn, false);
    if (AppState.activeTab === 'persuratan') renderApp();
  }
}

function srtSwitchTab(t) { AppState.srtTab = t; renderApp(); }
function srtSetTahun(y) { AppState.srtTahun = y; srtLoad(true); }
function srtSetArah(a) { AppState.srtArah = a; renderApp(); }
function srtSetStatus(st) { AppState.srtStatus = st; renderApp(); }
function srtCari(val) {
  AppState.srtQ = String(val || '');
  const el = document.getElementById('srt-body-wrap');
  if (el) el.innerHTML = AppState.srtTab === 'agenda' ? srtRenderAgendaList() : srtRenderPermohonanList();
}

/* ---------- ORANG TUA: AJUKAN PERMOHONAN ---------- */
async function srtOrtuSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_siswa: String(fd.get('id_siswa') || '').trim(),
    jenis_surat: String(fd.get('jenis_surat') || 'AKTIF_SEKOLAH').trim(),
    keperluan: String(fd.get('keperluan') || '').trim(),
    catatan: String(fd.get('catatan') || '').trim()
  };
  if (payload.keperluan.length < 3) return showToast('Isi keperluan surat minimal 3 karakter.', 'warning');
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Mengirim...');
  try {
    const r = await ApiClient.post('ajukan_surat_permohonan', payload, { quiet: true });
    if (r && r.ok) {
      showToast('Permohonan surat berhasil dikirim.', 'success');
      e.target.reset();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal mengirim permohonan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- STAF: MODAL PROSES PERMOHONAN ---------- */
function srtOpenProses(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const saran = (AppState.srtPermohonan && AppState.srtPermohonan.saran_nomor) || '';
  const noVal = item.nomor_surat || saran;
  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90dvh] overflow-y-auto my-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Proses Permohonan Surat</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.nama_siswa)} · Kelas ${esc(item.kelas)}</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <div class="bg-slate-50 rounded-xl p-3 text-xs space-y-1 text-slate-700">
        <div><b>Jenis:</b> ${esc(SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat)}</div>
        <div><b>Keperluan:</b> ${esc(item.keperluan)}</div>
        ${item.catatan ? `<div><b>Catatan ortu:</b> ${esc(item.catatan)}</div>` : ''}
      </div>
      <form onsubmit="srtSubmitProses(event, ${ja(item.id_surat)})" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
            ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${item.status === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat (otomatis masuk Buku Agenda Keluar saat Siap/Selesai)</label>
          <input type="text" name="nomor_surat" value="${esc(noVal)}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Admin (opsional)</label>
          <textarea name="catatan_admin" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="Contoh: Bisa diambil di ruang TU jam 08.00–13.00">${esc(item.catatan_admin || '')}</textarea>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan &amp; Proses</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

async function srtSubmitProses(e, idSurat) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_surat: idSurat,
    status: String(fd.get('status') || 'DIPROSES'),
    nomor_surat: String(fd.get('nomor_surat') || '').trim(),
    catatan_admin: String(fd.get('catatan_admin') || '').trim(),
    terbitkan_nomor: true
  };
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Memproses...');
  try {
    const r = await ApiClient.post('proses_surat_permohonan', payload, { quiet: true });
    if (r && r.ok) {
      showToast(`Permohonan diperbarui (${r.nomor_surat || r.status}).`, 'success');
      document.getElementById('srt-modal')?.remove();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal memproses permohonan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- STAF: MODAL TAMBAH / EDIT BUKU AGENDA ---------- */
function srtOpenAgendaModal(idAgenda = '') {
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const item = idAgenda ? list.find(x => String(x.id_agenda) === String(idAgenda)) : null;
  const arahInit = item ? item.arah : 'KELUAR';
  const today = new Date().toISOString().slice(0, 10);

  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90dvh] overflow-y-auto my-auto">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">${item ? 'Edit Agenda Surat' : 'Catat Surat Baru'}</h3>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtSubmitAgenda(event, ${ja(idAgenda)})" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Agenda</label>
            <select name="arah" id="srt-ag-arah" onchange="srtAgendaArahChange(this.value)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="KELUAR" ${arahInit === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${arahInit === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="SK" ${arahInit === 'SK' ? 'selected' : ''}>Surat Keputusan (KPTS)</option>
              <option value="MASUK" ${arahInit === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Surat</label>
            <input type="date" name="tanggal_surat" value="${esc((item && item.tanggal_surat) || today)}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat <span class="text-slate-400 font-normal">(kosongkan = otomatis)</span></label>
          <input type="text" name="nomor_surat" id="srt-ag-no" value="${esc(item ? item.nomor_surat : (arahInit === 'UNDANGAN' ? saran.undangan_nomor : (arahInit === 'SK' ? saran.sk_nomor : (arahInit === 'MASUK' ? '' : saran.keluar_nomor))) || '')}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Asal / Tujuan</label>
          <input type="text" name="pihak" value="${esc((item && item.pihak) || '')}" placeholder="Contoh: Dinas Pendidikan Bantul / Wali Murid" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Perihal</label>
          <input type="text" name="perihal" value="${esc((item && item.perihal) || '')}" required placeholder="Contoh: Undangan Rapat Komite Sekolah" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan (opsional)</label>
          <input type="text" name="keterangan" value="${esc((item && item.keterangan) || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="space-y-2">
          <label class="block text-xs font-semibold text-slate-700">Arsip Surat — Foto / PDF (opsional)</label>
          <div class="rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3 space-y-2">
            <div class="grid grid-cols-2 gap-2">
              <label class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer hover:bg-emerald-50">
                <i class="ph-bold ph-camera"></i><span>Foto Surat</span>
                <input type="file" data-ui="raw" accept="image/*" capture="environment" class="sr-only" onchange="srtUploadArsip(this, 'foto')" />
              </label>
              <label class="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 cursor-pointer hover:bg-emerald-50">
                <i class="ph-bold ph-file-pdf"></i><span>Pilih PDF</span>
                <input type="file" data-ui="raw" accept=".pdf,application/pdf" class="sr-only" onchange="srtUploadArsip(this, 'pdf')" />
              </label>
            </div>
            <div id="srt-arsip-st" class="text-[11px] text-slate-500">Ambil foto langsung atau unggah PDF (maks. 5 MB), tautan Drive terisi otomatis.</div>
          </div>
          <input type="url" name="arsip_url" id="srt-arsip-url" value="${esc((item && item.arsip_url) || '')}" placeholder="Atau tempel tautan https://drive.google.com/..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

let _srtUploadBusy = false;
async function srtUploadArsip(input, mode) {
  if (_srtUploadBusy) return;
  const f = input && input.files && input.files[0];
  if (!f) return;
  _srtUploadBusy = true;
  const st = document.getElementById('srt-arsip-st');
  const urlInp = document.getElementById('srt-arsip-url');
  if (st) st.textContent = mode === 'pdf' ? 'Mengunggah PDF ke Drive...' : 'Mengompres & mengunggah foto...';
  try {
    let up;
    if (mode === 'pdf') {
      if (f.size > 5 * 1024 * 1024) throw new Error('Ukuran PDF maksimal 5 MB.');
      const b64 = await new Promise((resolve, reject) => {
        const rd = new FileReader();
        rd.onload = () => resolve(String(rd.result || ''));
        rd.onerror = () => reject(new Error('Gagal membaca berkas PDF.'));
        rd.readAsDataURL(f);
      });
      up = await ApiClient.post('upload_dokumen', { nama_file: f.name.endsWith('.pdf') ? f.name : (f.name + '.pdf'), base64: b64 });
    } else {
      const b64 = await compressImageFile(f);
      up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'surat' });
    }
    if (up && up.ok && (up.view_url || up.url)) {
      if (urlInp) urlInp.value = up.view_url || up.url;
      if (st) st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${mode === 'pdf' ? 'PDF' : 'Foto'} arsip terunggah &amp; tautan terisi otomatis.</span>`;
    } else {
      if (st) st.textContent = (up && up.message) || 'Gagal mengunggah arsip.';
    }
  } catch (err) {
    if (st) st.textContent = (err && err.message) || 'Gagal mengunggah arsip.';
  } finally {
    _srtUploadBusy = false;
    if (input) input.value = '';
  }
}

function srtAgendaArahChange(arah) {
  const inp = document.getElementById('srt-ag-no');
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  if (!inp) return;
  if (arah === 'UNDANGAN') inp.value = saran.undangan_nomor || '';
  else if (arah === 'SK') inp.value = saran.sk_nomor || '';
  else if (arah === 'KELUAR') inp.value = saran.keluar_nomor || '';
  else inp.value = '';
}

async function srtSubmitAgenda(e, idAgenda) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  if (idAgenda) payload.id_agenda = idAgenda;
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Menyimpan...');
  try {
    const r = await ApiClient.post('simpan_surat_agenda', payload, { quiet: true });
    if (r && r.ok) {
      showToast(`Tersimpan: ${r.nomor_surat}`, 'success');
      document.getElementById('srt-modal')?.remove();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal menyimpan agenda surat.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

function srtHapusAgenda(idAgenda, btn = null) {
  openConfirmModal({
    title: 'Hapus Agenda Surat?',
    message: 'Catatan agenda surat ini akan dihapus permanen.',
    confirmLabel: 'Ya, Hapus',
    danger: true,
    onConfirm: async () => {
      srtSetBtnBusy(btn, true, '...');
      try {
        const r = await ApiClient.post('hapus_surat_agenda', { id_agenda: idAgenda }, { quiet: true });
        if (r && r.ok) {
          showToast('Agenda dihapus.', 'success');
          await srtLoad(true);
        } else {
          showToast((r && r.message) || 'Gagal menghapus.', 'error');
        }
      } catch (_) {
        showToast('Koneksi terganggu. Coba lagi.', 'error');
      } finally {
        srtSetBtnBusy(btn, false);
      }
    }
  });
}

/* ---------- TEMPLATE CETAK UNDANGAN (005) ---------- */
function srtOpenUndangan(idAgenda) {
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const item = list.find(x => String(x.id_agenda) === String(idAgenda));
  if (!item) return;
  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Cetak Surat Undangan</h3>
          <p class="text-xs font-mono text-slate-500 mt-0.5">${esc(item.nomor_surat)}</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtCetakUndangan(event, ${ja(item.id_agenda)})" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kepada Yth.</label>
          <input type="text" name="kepada" required value="${esc(item.pihak || 'Bapak/Ibu Wali Murid')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lampiran</label>
          <input type="text" name="lampiran" value="-" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Hari / Tanggal Acara</label>
            <input type="text" name="hari_tgl" required placeholder="Contoh: Selasa, 22 Des 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Waktu</label>
            <input type="text" name="waktu_acara" required placeholder="08.00 WIB – selesai" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tempat</label>
          <input type="text" name="tempat" required value="Aula SD Negeri 1 Godegan" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Acara</label>
          <input type="text" name="acara" required value="${esc(item.perihal || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Cetak A4</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

function srtCetakUndangan(e, idAgenda) {
  e.preventDefault();
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const item = list.find(x => String(x.id_agenda) === String(idAgenda));
  if (!item) return;
  const fd = new FormData(e.target);
  const kepada = String(fd.get('kepada') || '').trim();
  const lampiran = String(fd.get('lampiran') || '-').trim();
  const hariTgl = String(fd.get('hari_tgl') || '').trim();
  const waktuAcara = String(fd.get('waktu_acara') || '').trim();
  const tempat = String(fd.get('tempat') || '').trim();
  const acara = String(fd.get('acara') || '').trim();
  const cfg = srtCfg();
  const tglSurat = `Bantul, ${srtFmtTglIndo(item.tanggal_surat)}`;
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  document.getElementById('srt-modal')?.remove();

  const w = window.open('', '_blank');
  if (!w) return showToast('Izinkan pop-up browser untuk mencetak undangan.', 'warning');
  w.document.write(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><base href="${esc(baseHref)}" />
<title>Undangan — ${esc(item.nomor_surat)}</title>
<style>${SRT_PRINT_CSS}</style></head><body>
  ${srtKopHtml(cfg)}
  <table class="meta">
    <tr><td class="lbl">Nomor</td><td class="sep">:</td><td>${esc(item.nomor_surat)}</td><td style="text-align:right">${esc(tglSurat)}</td></tr>
    <tr><td class="lbl">Lampiran</td><td class="sep">:</td><td colspan="2">${esc(lampiran)}</td></tr>
    <tr><td class="lbl">Perihal</td><td class="sep">:</td><td colspan="2"><b>Undangan</b></td></tr>
  </table>
  <p style="margin-top:16px">Kepada Yth.<br/><b>${esc(kepada)}</b><br/>di Tempat</p>
  <p style="margin-top:12px">Dengan hormat,</p>
  <p>Mengharap dengan hormat kehadiran Bapak/Ibu/Saudara dalam kegiatan yang akan diselenggarakan pada:</p>
  <table class="bio">
    <tr><td class="lbl">Hari, Tanggal</td><td class="sep">:</td><td class="val">${esc(hariTgl)}</td></tr>
    <tr><td class="lbl">Waktu</td><td class="sep">:</td><td>${esc(waktuAcara)}</td></tr>
    <tr><td class="lbl">Tempat</td><td class="sep">:</td><td>${esc(tempat)}</td></tr>
    <tr><td class="lbl">Acara</td><td class="sep">:</td><td><b>${esc(acara)}</b></td></tr>
  </table>
  <p>Demikian undangan ini kami sampaikan. Atas perhatian dan kehadiran Bapak/Ibu/Saudara, kami mengucapkan terima kasih.</p>
  ${srtSignHtml(cfg, tglSurat)}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));<\/script>
</body></html>`);
  w.document.close();
}

/* ---------- ADMIN: PENGATURAN KOP, TTD, CAP, KS & KODE SURAT ---------- */
async function srtOpenPengaturan(btn = null) {
  if (!isAdminUser()) return;
  let cur = {};
  srtSetBtnBusy(btn, true, 'Memuat...');
  try {
    const r = await ApiClient.post('get_pengaturan_sekolah', {}, { quiet: true });
    if (r && r.ok && r.pengaturan) cur = r.pengaturan;
    else return showToast((r && r.message) || 'Gagal memuat pengaturan.', 'error');
  } catch (_) {
    return showToast('Tidak dapat terhubung ke server.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }

  document.getElementById('srt-modal')?.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto';
  const imgRow = (name, label, hint, val) => `
    <div class="space-y-1">
      <label class="block text-xs font-semibold text-slate-700">${label}</label>
      <div class="flex gap-2 items-center">
        <input type="text" name="${name}" id="cfg-${name}" value="${esc(val || '')}" placeholder="https://... atau unggah" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs" />
        <label class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5">
          <span class="srt-up-txt">Unggah</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" class="hidden" onchange="srtUploadAset(this, 'cfg-${name}')" />
        </label>
      </div>
      <p class="text-[11px] text-slate-500">${hint}</p>
    </div>`;

  div.innerHTML = `
    <div class="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[92vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Pengaturan Kop &amp; Kepala Sekolah</h3>
          <p class="text-xs text-slate-500 mt-0.5">Dipakai otomatis pada Kartu Pelajar dan semua cetak surat.</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtSubmitPengaturan(event)" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Kepala Sekolah</label>
            <input type="text" name="KS_NAMA" value="${esc(cur.KS_NAMA || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">NIP Kepala Sekolah</label>
            <input type="text" name="KS_NIP" value="${esc(cur.KS_NIP || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Terbit Kartu Pelajar</label>
          <input type="text" name="KARTU_TGL_TERBIT" value="${esc(cur.KARTU_TGL_TERBIT || '')}" placeholder="Contoh: Bantul, 15 Juli 2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Keluar</label>
            <input type="text" name="SURAT_KODE_KELUAR" value="${esc(cur.SURAT_KODE_KELUAR || '422')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Undangan</label>
            <input type="text" name="SURAT_KODE_UNDANGAN" value="${esc(cur.SURAT_KODE_UNDANGAN || '005')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode SK</label>
            <input type="text" name="SURAT_KODE_SK" value="${esc(cur.SURAT_KODE_SK || 'KPTS')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kode Unit</label>
            <input type="text" name="SURAT_KODE_UNIT" value="${esc(cur.SURAT_KODE_UNIT || 'SRA.D.01')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Sekolah (Kop Kartu)</label>
            <input type="text" name="SEKOLAH_NAMA" value="${esc(cur.SEKOLAH_NAMA || 'SD NEGERI 1 GODEGAN')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Alamat Sekolah (Kop Kartu)</label>
            <input type="text" name="SEKOLAH_ALAMAT" value="${esc(cur.SEKOLAH_ALAMAT || 'Godegan, Trimurti, Srandakan, Bantul')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        ${imgRow('KOP_SURAT_URL', 'Gambar Kop Surat Resmi', 'PNG/JPG lebar penuh (maks. 1,5 MB). Kosong = kop teks otomatis.', cur.KOP_SURAT_URL)}
        ${imgRow('LOGO_KIRI_URL', 'Logo Kiri Kartu Pelajar', 'PNG/JPG persegi. Kosong = logo-sekolah.png bawaan.', cur.LOGO_KIRI_URL)}
        ${imgRow('LOGO_KANAN_URL', 'Logo Kanan Kartu Pelajar', 'Opsional (mis. logo Tut Wuri Handayani / Kemendikdasmen).', cur.LOGO_KANAN_URL)}
        ${imgRow('KS_TTD_URL', 'Tanda Tangan Kepala Sekolah', 'Disarankan PNG transparan.', cur.KS_TTD_URL)}
        ${imgRow('CAP_SEKOLAH_URL', 'Cap / Stempel Sekolah', 'Disarankan PNG transparan.', cur.CAP_SEKOLAH_URL)}
        <div class="flex gap-2 pt-2">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" data-nobusy class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan Pengaturan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

async function srtUploadAset(input, targetId) {
  const file = input.files && input.files[0];
  if (!file) return;
  if (file.size > 1.5 * 1024 * 1024) {
    showToast('Ukuran gambar maksimal 1,5 MB.', 'warning');
    input.value = '';
    return;
  }
  const lbl = input.parentElement;
  const txtEl = lbl && lbl.querySelector('.srt-up-txt');
  if (txtEl) txtEl.innerHTML = '<i class="ph-bold ph-spinner animate-spin"></i> Mengunggah...';
  if (lbl) lbl.classList.add('opacity-70', 'pointer-events-none');
  input.disabled = true;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const r = await ApiClient.post('upload_gambar', { kategori_upload: 'dok', base64: reader.result, filename: file.name }, { quiet: true });
      if (r && r.ok && r.url) {
        const el = document.getElementById(targetId);
        if (el) el.value = r.url;
        showToast('Gambar berhasil diunggah.', 'success');
      } else {
        showToast((r && r.message) || 'Gagal mengunggah gambar.', 'error');
      }
    } catch (_) {
      showToast('Gagal mengunggah gambar.', 'error');
    } finally {
      input.value = '';
      input.disabled = false;
      if (lbl) lbl.classList.remove('opacity-70', 'pointer-events-none');
      if (txtEl) txtEl.textContent = 'Unggah';
    }
  };
  reader.readAsDataURL(file);
}

async function srtSubmitPengaturan(e) {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  const btn = e.target.querySelector('button[type="submit"]');
  srtSetBtnBusy(btn, true, 'Menyimpan...');
  try {
    const r = await ApiClient.post('simpan_pengaturan_sekolah', payload, { quiet: true });
    if (r && r.ok) {
      if (!AppState.beranda) AppState.beranda = {};
      if (r.pengesahan) AppState.beranda.pengesahan = r.pengesahan;
      showToast('Pengaturan kop & kepala sekolah disimpan.', 'success');
      document.getElementById('srt-modal')?.remove();
      renderApp();
    } else {
      showToast((r && r.message) || 'Gagal menyimpan pengaturan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    srtSetBtnBusy(btn, false);
  }
}

/* ---------- CETAK 4 TEMPLATE SURAT PERMOHONAN A4 ---------- */
function srtCetakSurat(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const bio = item.siswa_bio || {};
  const cfg = srtCfg();
  const judul = SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat;
  const tglSurat = item.tgl_proses ? `Bantul, ${srtFmtTglIndo(item.tgl_proses)}` : (cfg.tgl_terbit || `Bantul, ${srtFmtTglIndo(new Date().toISOString().slice(0, 10))}`);
  const alamat = [bio.alamat, bio.dusun, bio.rt_rw ? `RT/RW ${bio.rt_rw}` : ''].filter(Boolean).join(', ') || '-';
  const ttl = [bio.tempat_lahir, bio.tanggal_lahir ? srtFmtTglIndo(bio.tanggal_lahir) : ''].filter(Boolean).join(', ') || '-';
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const kep = esc(item.keperluan || '-');

  let isiParagraf = '';
  if (item.jenis_surat === 'KELAKUAN_BAIK') {
    isiParagraf = `<p>Berdasarkan pengamatan dan catatan sekolah selama mengikuti pendidikan di SD Negeri 1 Godegan, peserta didik tersebut di atas berkelakuan <b>BAIK</b>, disiplin, serta tidak pernah melakukan pelanggaran tata tertib sekolah.</p>
      <p>Surat keterangan ini dibuat untuk keperluan: <b>${kep}</b>.</p>`;
  } else if (item.jenis_surat === 'PINDAH_MUTASI') {
    isiParagraf = `<p>Adalah benar-benar peserta didik SD Negeri 1 Godegan yang telah mengajukan permohonan pindah/mutasi sekolah atas permintaan orang tua/wali dengan keperluan/alasan: <b>${kep}</b>.</p>
      <p>Selama menjadi peserta didik di sekolah kami, yang bersangkutan tercatat aktif dan berkelakuan baik. Surat keterangan ini diterbitkan sebagai pengantar administrasi mutasi siswa.</p>`;
  } else if (item.jenis_surat === 'LEGALISIR') {
    isiParagraf = `<p>Adalah benar-benar peserta didik / alumni SD Negeri 1 Godegan. Surat ini menerangkan permohonan legalisir/salinan dokumen pendidikan untuk keperluan: <b>${kep}</b>.</p>
      <p>Dokumen asli atau arsip salinan dapat dicocokkan melalui Tata Usaha SD Negeri 1 Godegan pada jam kerja.</p>`;
  } else {
    isiParagraf = `<p>Adalah benar-benar peserta didik SD Negeri 1 Godegan yang tercatat aktif pada tahun ajaran berjalan. Surat keterangan ini dibuat untuk keperluan: <b>${kep}</b>.</p>`;
  }

  const w = window.open('', '_blank');
  if (!w) return showToast('Izinkan pop-up browser untuk mencetak surat.', 'warning');
  w.document.write(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><base href="${esc(baseHref)}" />
<title>${esc(judul)} — ${esc(bio.nama_siswa || item.nama_siswa)}</title>
<style>${SRT_PRINT_CSS}</style></head><body>
  ${srtKopHtml(cfg)}
  <div class="title-wrap">
    <div class="title">${esc(judul)}</div>
    <div class="nomor">Nomor: ${esc(item.nomor_surat || '............................')}</div>
  </div>
  <p>Yang bertanda tangan di bawah ini, Kepala SD Negeri 1 Godegan, Kabupaten Bantul, Daerah Istimewa Yogyakarta, menerangkan dengan sebenarnya bahwa:</p>
  <table class="bio">
    <tr><td class="lbl">Nama Lengkap</td><td class="sep">:</td><td class="val">${esc(bio.nama_siswa || item.nama_siswa)}</td></tr>
    <tr><td class="lbl">NIS / NISN</td><td class="sep">:</td><td>${esc([bio.nis, bio.nisn].filter(Boolean).join(' / ') || '-')}</td></tr>
    <tr><td class="lbl">Tempat, Tanggal Lahir</td><td class="sep">:</td><td>${esc(ttl)}</td></tr>
    <tr><td class="lbl">Kelas</td><td class="sep">:</td><td>${esc(bio.kelas || item.kelas || '-')}</td></tr>
    <tr><td class="lbl">Nama Orang Tua / Wali</td><td class="sep">:</td><td>${esc(bio.nama_ortu || item.nama_pengaju || '-')}</td></tr>
    <tr><td class="lbl">Alamat</td><td class="sep">:</td><td>${esc(alamat)}</td></tr>
  </table>
  ${isiParagraf}
  <p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
  ${srtSignHtml(cfg, tglSurat)}
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));<\/script>
</body></html>`);
  w.document.close();
}

/* ---------- EXPORT CSV & LIST RENDER ---------- */
function srtGetFilteredAgenda() {
  const all = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  return all.filter(x => {
    if (AppState.srtArah !== 'ALL' && x.arah !== AppState.srtArah) return false;
    if (q && !`${x.nomor_surat} ${x.pihak} ${x.perihal} ${x.keterangan}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function srtExportCsv() {
  const list = srtGetFilteredAgenda();
  if (!list.length) return showToast('Tidak ada data agenda untuk diekspor.', 'warning');
  const header = ['No', 'Jenis', 'Tanggal', 'Nomor Surat', 'Asal/Tujuan', 'Perihal', 'Keterangan', 'Pencatat'].map(v => ({ v, b: true }));
  const rows = [header];
  list.forEach((x, i) => rows.push([i + 1, x.arah || '', x.tanggal_surat || '', x.nomor_surat || '', x.pihak || '', x.perihal || '', x.keterangan || '', x.nama_pencatat || '']));
  const fname = `buku-agenda-surat-${AppState.srtTahun || 'semua'}.xlsx`;
  Xlsx.save(Xlsx.build(rows, [6, 16, 13, 24, 28, 36, 24, 20], 'Agenda Surat'), fname);
  showToast('Buku agenda Excel berhasil diunduh.', 'success');
}

function srtRenderPermohonanList() {
  if (AppState.srtPermohonanErr) {
    return `<div class="bg-rose-50 rounded-2xl border border-rose-200 p-6 text-center space-y-2">
      <div class="text-sm font-bold text-rose-800">Gagal memuat permohonan surat</div>
      <div class="text-xs text-rose-700">${esc(AppState.srtPermohonanErr)}</div>
      <button type="button" onclick="srtLoad(true, this)" class="mt-1 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  }
  const all = (AppState.srtPermohonan && Array.isArray(AppState.srtPermohonan.items)) ? AppState.srtPermohonan.items : [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  const list = all.filter(x => {
    const stUp = String(x.status || 'MENUNGGU').toUpperCase().trim();
    if (AppState.srtStatus !== 'ALL' && stUp !== AppState.srtStatus) return false;
    if (q && !`${x.nama_siswa || ''} ${x.kelas || ''} ${x.keperluan || ''} ${x.nomor_surat || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada permohonan surat.</div>`;

  return `<div class="space-y-3">${list.map(x => {
    const st = SURAT_STATUS_STYLE[x.status] || SURAT_STATUS_STYLE.MENUNGGU;
    const canPrint = x.nomor_surat && (x.status === 'SIAP' || x.status === 'SELESAI');
    return `<div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.cls}">${esc(st.lbl)}</span>
          <span class="text-xs text-slate-500">${esc(srtFmtTglIndo(x.waktu))}</span>
          ${x.nomor_surat ? `<span class="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">${esc(x.nomor_surat)}</span>` : ''}
        </div>
        <div class="text-sm font-bold text-slate-900">${esc(SURAT_JENIS_LABEL[x.jenis_surat] || x.jenis_surat)}</div>
        <div class="text-xs text-slate-600">${esc(x.nama_siswa)} · Kelas ${esc(x.kelas)} · Wali: ${esc(String(x.nama_pengaju || '').replace(/\s*\(Wali[^)]*\)\s*$/i, '').trim())}</div>
        <div class="text-xs text-slate-700">Keperluan: <b>${esc(x.keperluan)}</b></div>
        ${x.catatan_admin ? `<div class="text-xs text-emerald-800 bg-emerald-50 rounded-lg px-2.5 py-1.5 mt-1">Catatan admin: ${esc(x.catatan_admin)}</div>` : ''}
      </div>
      <div class="flex flex-wrap gap-2 flex-shrink-0">
        ${canPrint ? `<button type="button" onclick="srtCetakSurat(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5"><i class="ph-bold ph-printer"></i> Cetak Surat</button>` : ''}
        ${isAdminUser() ? `<button type="button" onclick="srtOpenProses(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Proses</button>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

function srtRenderAgendaList() {
  if (AppState.srtAgendaErr) {
    return `<div class="bg-rose-50 rounded-2xl border border-rose-200 p-6 text-center space-y-2">
      <div class="text-sm font-bold text-rose-800">Gagal memuat buku agenda</div>
      <div class="text-xs text-rose-700">${esc(AppState.srtAgendaErr)}</div>
      <button type="button" onclick="srtLoad(true, this)" class="mt-1 px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  }
  const list = srtGetFilteredAgenda();
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada catatan pada buku agenda surat.</div>`;
  const tag = {
    KELUAR: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    UNDANGAN: 'bg-sky-50 text-sky-800 border-sky-200',
    SK: 'bg-violet-50 text-violet-800 border-violet-200',
    MASUK: 'bg-amber-50 text-amber-800 border-amber-200'
  };
  return `<div class="space-y-2.5 md:hidden">
    ${list.map(x => `<div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2 shadow-sm">
      <div class="flex items-center justify-between gap-2">
        <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${tag[x.arah] || ''}">${esc(x.arah)}</span>
        <span class="text-[11px] text-slate-500 whitespace-nowrap">${esc(srtFmtTglIndo(x.tanggal_surat))}</span>
      </div>
      <div class="font-mono text-xs font-bold text-slate-900 break-all">${esc(x.nomor_surat)}</div>
      <div class="text-xs text-slate-700 space-y-1">
        <div><span class="text-slate-400 font-semibold">Asal / Tujuan:</span> ${esc(x.pihak || '-')}</div>
        <div><span class="text-slate-400 font-semibold">Perihal:</span> ${esc(x.perihal)}${x.arsip_url ? ` <a href="${esc(safeHref(x.arsip_url))}" target="_blank" rel="noopener" class="inline-flex items-center text-brand-700 font-bold no-underline hover:opacity-80 ml-1">Arsip &rarr;</a>` : ''}</div>
      </div>
      <div class="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
        ${x.arah === 'UNDANGAN' ? `<button type="button" onclick="srtOpenUndangan(${ja(x.id_agenda)})" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold">Cetak</button>` : ''}
        <button type="button" onclick="srtOpenAgendaModal(${ja(x.id_agenda)})" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Edit</button>
        ${isAdminUser() ? `<button type="button" onclick="srtHapusAgenda(${ja(x.id_agenda)}, this)" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold">Hapus</button>` : ''}
      </div>
    </div>`).join('')}
  </div>
  <div class="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto">
    <table class="w-full min-w-[760px] text-xs text-left">
      <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
        <tr>
          <th class="px-3 py-2.5">Jenis</th>
          <th class="px-3 py-2.5">Tanggal</th>
          <th class="px-3 py-2.5">Nomor Surat</th>
          <th class="px-3 py-2.5">Asal / Tujuan</th>
          <th class="px-3 py-2.5">Perihal</th>
          <th class="px-3 py-2.5 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${list.map(x => `<tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded-full border font-bold ${tag[x.arah] || ''}">${esc(x.arah)}</span></td>
          <td class="px-3 py-2.5 whitespace-nowrap">${esc(srtFmtTglIndo(x.tanggal_surat))}</td>
          <td class="px-3 py-2.5 font-mono font-bold whitespace-nowrap text-slate-900">${esc(x.nomor_surat)}</td>
          <td class="px-3 py-2.5">${esc(x.pihak || '-')}</td>
          <td class="px-3 py-2.5">${esc(x.perihal)}${x.arsip_url ? ` <a href="${esc(safeHref(x.arsip_url))}" target="_blank" rel="noopener" class="text-brand-700 font-bold no-underline hover:opacity-80 ml-1">Arsip</a>` : ''}</td>
          <td class="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
            ${x.arah === 'UNDANGAN' ? `<button type="button" onclick="srtOpenUndangan(${ja(x.id_agenda)})" class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold">Cetak</button>` : ''}
            <button type="button" onclick="srtOpenAgendaModal(${ja(x.id_agenda)})" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Edit</button>
            ${isAdminUser() ? `<button type="button" onclick="srtHapusAgenda(${ja(x.id_agenda)}, this)" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold">Hapus</button>` : ''}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderPersuratanView() {
  srtEnsureState();
  const _role = AppState.user ? AppState.user.peran : '';
  if (_role !== 'admin' && _role !== 'ortu') {
    return `
      <div class="view-enter">
        <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <h1 class="text-lg font-bold text-slate-900">Akses Khusus Admin</h1>
          <p class="text-xs text-slate-500 max-w-md mx-auto">Pengelolaan buku agenda dan permohonan surat siswa hanya dapat diakses oleh Admin sekolah.</p>
          <div class="pt-2">
            <button type="button" onclick="switchTab('beranda')" class="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Kembali ke Beranda</button>
          </div>
        </div>
      </div>
    `;
  }
  if (!isAdminUser()) {
    const anak = (AppState.beranda && AppState.beranda.daftar_anak) || [];
    const listHtml = AppState.srtLoading && !AppState.srtPermohonan
      ? `<div class="p-8 text-center text-sm text-slate-500">Memuat riwayat permohonan...</div>`
      : srtRenderPermohonanList();

    return `
      <div class="view-enter space-y-4 pb-28 sm:pb-8">
        <div class="flex items-center gap-3 pt-1">
          <button type="button" onclick="switchTab(AppState._prevTab && AppState._prevTab !== 'persuratan' ? AppState._prevTab : 'menu')" aria-label="Kembali" class="sis-back-btn shrink-0">
            ${sisIcon('i-back', 20)}
          </button>
          <div class="min-w-0">
            <h1 class="text-xl font-extrabold text-slate-900 leading-tight">Permohonan Surat</h1>
            <p class="text-xs text-slate-500 mt-0.5">Ajukan surat keterangan sekolah dan cetak setelah disetujui.</p>
          </div>
        </div>
        <form onsubmit="srtOrtuSubmit(event)" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${anak.length > 1 ? `<div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk Ananda</label>
              <select name="id_siswa" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${anak.map(a => `<option value="${esc(a.id_siswa)}">${esc(a.nama_siswa)} (${esc(a.kelas)})</option>`).join('')}
              </select>
            </div>` : `<input type="hidden" name="id_siswa" value="${esc((anak[0] && anak[0].id_siswa) || '')}" />`}
            <div class="${anak.length > 1 ? '' : 'sm:col-span-2'}">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Surat</label>
              <select name="jenis_surat" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${Object.entries(SURAT_JENIS_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Keperluan</label>
            <input type="text" name="keperluan" required placeholder="Contoh: PIP / BPJS / Lomba" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan (opsional)</label>
            <input type="text" name="catatan" placeholder="Keterangan lain bila perlu" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <button type="submit" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Ajukan Permohonan</button>
        </form>
        <div class="space-y-2">
          <h2 class="text-sm font-bold text-slate-800">Riwayat Permohonan</h2>
          ${listHtml}
        </div>
      </div>
    `;
  }

  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const isAg = AppState.srtTab === 'agenda';
  const curYr = new Date().getFullYear();
  const years = [String(curYr), String(curYr - 1), String(curYr - 2), 'ALL'];

  return `
    <div class="view-enter space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Ruang Persuratan</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelola permohonan orang tua, 4 template surat + undangan (<b>005</b>), SK (<b>KPTS</b>), dan buku agenda.</p>
        </div>
        <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          ${isAdminUser() ? `<button type="button" onclick="srtOpenPengaturan(this)" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold text-center">Kop &amp; KS</button>` : ''}
          <button type="button" onclick="srtLoad(true, this)" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center">Segarkan</button>
          ${isAg ? `<button type="button" onclick="srtExportCsv()" class="w-full sm:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold text-center">Export Excel</button>
          <button type="button" onclick="srtOpenAgendaModal('')" class="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold text-center">+ Catat Surat</button>` : ''}
        </div>
      </div>

      ${saran.keluar_nomor ? `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-emerald-900">Nomor keluar berikutnya: <b class="font-mono">${esc(saran.keluar_nomor)}</b></div>
        <div class="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-sky-900">Nomor undangan berikutnya: <b class="font-mono">${esc(saran.undangan_nomor)}</b></div>
        <div class="bg-violet-50 border border-violet-200 rounded-xl px-3.5 py-2 text-violet-900">Nomor SK berikutnya: <b class="font-mono">${esc(saran.sk_nomor || '')}</b></div>
      </div>` : ''}

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-slate-200 pb-3">
        <div class="grid grid-cols-2 sm:flex gap-1.5 w-full sm:w-auto">
          <button type="button" onclick="srtSwitchTab('permohonan')" class="px-3.5 py-2 rounded-xl text-xs font-bold text-center ${!isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Permohonan Ortu</button>
          <button type="button" onclick="srtSwitchTab('agenda')" class="px-3.5 py-2 rounded-xl text-xs font-bold text-center ${isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Buku Agenda Surat</button>
        </div>
        <div class="grid ${isAg ? 'grid-cols-2' : 'grid-cols-1'} sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          ${isAg ? `
            <select onchange="srtSetTahun(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              ${years.map(y => `<option value="${y}" ${AppState.srtTahun === y ? 'selected' : ''}>${y === 'ALL' ? 'Semua Tahun' : y}</option>`).join('')}
            </select>
            <select onchange="srtSetArah(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtArah === 'ALL' ? 'selected' : ''}>Semua Jenis</option>
              <option value="KELUAR" ${AppState.srtArah === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${AppState.srtArah === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="SK" ${AppState.srtArah === 'SK' ? 'selected' : ''}>Surat Keputusan (KPTS)</option>
              <option value="MASUK" ${AppState.srtArah === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>`
          : `<select onchange="srtSetStatus(this.value)" class="w-full sm:w-auto px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtStatus === 'ALL' ? 'selected' : ''}>Semua Status</option>
              ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${AppState.srtStatus === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
            </select>`}
        </div>
      </div>

      <input type="search" value="${esc(AppState.srtQ || '')}" oninput="sisDebounce('srt', () => srtCari(this.value), 200)" placeholder="${isAg ? 'Cari nomor surat, asal/tujuan, perihal...' : 'Cari nama siswa, kelas, keperluan, nomor surat...'}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />

      <div id="srt-body-wrap">${AppState.srtLoading && !(isAg ? AppState.srtAgenda : AppState.srtPermohonan) ? '<div class="p-8 text-center text-sm text-slate-500">Memuat data persuratan...</div>' : (isAg ? srtRenderAgendaList() : srtRenderPermohonanList())}</div>
    </div>
  `;
}
