'use strict';

/* ==========================================================================
 *  20. KARTU PELAJAR DIGITAL & CETAK A4 (CR80: 85,6 × 54 mm)
 *  Tersedia untuk semua peran: Siswa, Orang Tua, Guru, dan Admin.
 *  Menggunakan endpoint yang sudah ada (get_biodata_anak / daftar_siswa).
 * ======================================================================== */

function kpFmtTgl(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s;
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const idx = parseInt(m[2], 10) - 1;
  return `${parseInt(m[3], 10)} ${bulan[idx] || m[2]} ${m[1]}`;
}

function kpInisial(nama) {
  const parts = String(nama || 'S').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'S';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function kpAlamatSingkat(x) {
  const parts = [];
  if (x.alamat) parts.push(String(x.alamat).trim());
  if (x.dusun && (!x.alamat || !String(x.alamat).toLowerCase().includes(String(x.dusun).toLowerCase()))) {
    parts.push(String(x.dusun).trim());
  }
  if (x.rt_rw) parts.push(`RT/RW ${String(x.rt_rw).trim()}`);
  return parts.join(', ') || '-';
}

function kpTtl(x) {
  const tp = String(x.tempat_lahir || '').trim();
  const tg = kpFmtTgl(x.tanggal_lahir);
  if (tp && tg) return `${tp}, ${tg}`;
  return tp || tg || '-';
}

function kpNisNisn(x) {
  const nis = String(x.nis || '').trim();
  const nisn = String(x.nisn || '').trim();
  if (nis && nisn) return `${nis} / ${nisn}`;
  return nis || nisn || '-';
}

function kpKelasList() {
  if (isAdminUser()) {
    const d = (AppState.beranda && AppState.beranda.kelas_daftar) || [];
    if (d.length) return d;
  }
  const raw = String((AppState.user && AppState.user.kelas) || '').trim();
  if (!raw || raw.toUpperCase() === 'ALL' || raw.toUpperCase() === 'SEMUA') {
    return (AppState.beranda && AppState.beranda.kelas_daftar) || [];
  }
  return raw.split(',').map(k => k.trim()).filter(Boolean);
}

function kpEnsureState() {
  if (!AppState.kpData) AppState.kpData = {};
  if (AppState.kpKelas == null) {
    const list = kpKelasList();
    AppState.kpKelas = list.length ? list[0] : '';
  }
  if (AppState.kpQ == null) AppState.kpQ = '';
}

async function kpLoad(force = false) {
  kpEnsureState();
  if (!isStaff()) {
    if (!force && AppState.biodataData && Array.isArray(AppState.biodataData.anak)) {
      if (AppState.activeTab === 'kartu_pelajar') renderApp();
      return;
    }
    AppState.kpLoading = true;
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
    try {
      await loadBiodata(true);
    } finally {
      AppState.kpLoading = false;
      if (AppState.activeTab === 'kartu_pelajar') renderApp();
    }
    return;
  }

  const kls = AppState.kpKelas;
  if (!kls) return;
  const cached = AppState.kpData[kls];
  if (!force && cached && Array.isArray(cached.siswa)) {
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
    return;
  }
  AppState.kpLoading = true;
  if (AppState.activeTab === 'kartu_pelajar') renderApp();
  try {
    const res = await ApiClient.post('daftar_siswa', { kelas: kls, since: (cached && cached.v) || '' }, { quiet: true });
    if (res && res.ok) {
      if (!res.notModified) AppState.kpData[kls] = res;
    } else if (!cached) {
      showToast((res && res.message) || 'Gagal memuat data siswa.', 'error');
    }
  } catch (_) {
    if (!cached) showToast('Tidak dapat terhubung ke server.', 'error');
  } finally {
    AppState.kpLoading = false;
    if (AppState.activeTab === 'kartu_pelajar') renderApp();
  }
}

function kpPilihKelas(kls) {
  kpEnsureState();
  AppState.kpKelas = String(kls || '');
  AppState.kpQ = '';
  kpLoad(false);
}

function kpCariInput(val) {
  AppState.kpQ = String(val || '');
  const wrap = document.getElementById('kp-list-wrap');
  if (!wrap) return;
  wrap.innerHTML = kpRenderStaffCards();
}

function kpPilihAnak(sid) {
  AppState.kpAnakId = String(sid || '');
  renderApp();
}


/* Generator Barcode Code 128B (SVG murni offline, ISO/IEC 15417) */
const _C128_PAT = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112"
];

function kpBarcodeSvg(rawVal) {
  const txt = String(rawVal || '').trim().replace(/[^\x20-\x7E]/g, '');
  if (!txt) return `<span class="kp-bc-empty">NIS belum diisi</span>`;
  const codes = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < txt.length; i++) {
    const v = txt.charCodeAt(i) - 32;
    codes.push(v);
    checksum += v * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop
  const quiet = 6;
  let x = quiet;
  let bars = '';
  for (let c = 0; c < codes.length; c++) {
    const pat = _C128_PAT[codes[c]];
    for (let j = 0; j < pat.length; j++) {
      const w = parseInt(pat[j], 10);
      if (j % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="24"/>`;
      x += w;
    }
  }
  const totalW = x + quiet;
  return `<div class="kp-bc-wrap"><svg class="kp-bc-svg" viewBox="0 0 ${totalW} 24" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Barcode NIS ${esc(txt)}">${bars}</svg><span class="kp-bc-txt">${esc(txt)}</span></div>`;
}

function kpPengesahan() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    nama: String(p.ks_nama || '').trim(),
    nip: String(p.ks_nip || '').trim(),
    ttd: safeHref(p.ks_ttd_url || ''),
    cap: safeHref(p.cap_url || ''),
    tgl: String(p.tgl_terbit || '').trim()
  };
}

function kpSignHtml() {
  const s = kpPengesahan();
  if (!s.nama && !s.nip && !s.ttd && !s.cap) return '';
  const imgs = (s.cap ? `<img src="${esc(s.cap)}" alt="Cap" class="kp-sign-cap" />` : '') +
               (s.ttd ? `<img src="${esc(s.ttd)}" alt="TTD KS" class="kp-sign-ttd" />` : '');
  return `<div class="kp-sign">
    ${s.tgl ? `<div class="kp-sign-tgl">${esc(s.tgl)}</div>` : ''}
    <div class="kp-sign-role">Kepala Sekolah</div>
    <div class="kp-sign-area">${imgs}</div>
    ${s.nama ? `<div class="kp-sign-nama">${esc(s.nama)}</div>` : ''}
    ${s.nip ? `<div class="kp-sign-nip">NIP. ${esc(s.nip)}</div>` : ''}
  </div>`;
}

function kpCardHtml(x, showPrintBtn = false) {
  const escH = esc;
  const foto = x.foto_url ? `<img src="${escH(safeHref(x.foto_url))}" alt="Foto ${escH(x.nama_siswa)}" class="kp-id-foto-img" />` : `<div class="kp-id-foto-ph">${escH(kpInisial(x.nama_siswa))}</div>`;
  const btn = showPrintBtn
    ? `<button type="button" onclick="kpCetakSatu(${ja(x.id_siswa)})" class="kp-card-act"><i class="ph-bold ph-printer"></i> Cetak Kartu</button>`
    : '';
  return `
    <div class="kp-id-wrap">
      <div class="kp-id-card">
        <div class="kp-id-kop">
          <img src="logo-sekolah.png" alt="Logo SD Negeri 1 Godegan" class="kp-id-logo" />
          <div class="kp-id-kop-txt">
            <div class="kp-id-title">KARTU PELAJAR</div>
            <div class="kp-id-sch">SD NEGERI 1 GODEGAN</div>
            <div class="kp-id-sub">Bantul, Daerah Istimewa Yogyakarta</div>
          </div>
        </div>
        <div class="kp-id-stripe"></div>
        <div class="kp-id-body">
          <div class="kp-id-foto">${foto}</div>
          <div class="kp-id-info">
            <div class="kp-id-nama">${escH(x.nama_siswa || '-')}</div>
            <div class="kp-id-rows">
              <div><span>NIS / NISN</span><b>${escH(kpNisNisn(x))}</b></div>
              <div><span>Kelas</span><b>${escH(x.kelas || '-')}</b></div>
              <div><span>TTL</span><b>${escH(kpTtl(x))}</b></div>
              <div><span>Alamat</span><b class="kp-id-addr">${escH(kpAlamatSingkat(x))}</b></div>
            </div>
          </div>
        </div>
        <div class="kp-id-foot">
          <div class="kp-id-foot-left">
            ${kpBarcodeSvg(x.nis)}
            <span class="kp-id-foot-sub">ID: ${escH(x.id_siswa || '-')}</span>
          </div>
          ${kpSignHtml()}
        </div>
      </div>
      ${btn}
    </div>
  `;
}

function kpGetFilteredStaffList() {
  const kls = AppState.kpKelas;
  const cached = AppState.kpData && AppState.kpData[kls];
  const list = (cached && Array.isArray(cached.siswa)) ? cached.siswa : [];
  const q = String(AppState.kpQ || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter(x =>
    String(x.nama_siswa || '').toLowerCase().includes(q) ||
    String(x.nisn || '').toLowerCase().includes(q) ||
    String(x.nis || '').toLowerCase().includes(q) ||
    String(x.id_siswa || '').toLowerCase().includes(q)
  );
}

function kpRenderStaffCards() {
  if (AppState.kpLoading) {
    return `<div class="p-8 text-center text-sm text-slate-500"><i class="ph ph-spinner animate-spin text-2xl mb-2 inline-block"></i><div>Memuat data siswa...</div></div>`;
  }
  const list = kpGetFilteredStaffList();
  if (!list.length) {
    return `<div class="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">Tidak ada data siswa yang cocok.</div>`;
  }
  return `<div class="kp-preview-grid">${list.map(x => kpCardHtml(x, true)).join('')}</div>`;
}

function kpCetakDaftar(list, judul) {
  if (!list || !list.length) {
    showToast('Tidak ada kartu untuk dicetak.', 'warning');
    return;
  }
  const w = window.open('', '_blank');
  if (!w) {
    showToast('Izinkan pop-up browser untuk mencetak Kartu Pelajar.', 'warning');
    return;
  }
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const cards = list.map(x => kpCardHtml(x, false)).join('');
  w.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<base href="${esc(baseHref)}" />
<title>${esc(judul)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif; background: #fff; color: #0f172a; }
  .p-head { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 5px; margin-bottom: 8mm; border-bottom: 1px solid #cbd5e1; }
  .p-head h1 { font-size: 13px; margin: 0; }
  .p-head span { font-size: 10px; color: #475569; }
  .p-grid { display: grid; grid-template-columns: repeat(2, 85.6mm); gap: 8mm 10mm; justify-content: center; }
  .kp-id-wrap { break-inside: avoid; page-break-inside: avoid; }
  .kp-id-card {
    width: 85.6mm; height: 54mm; border: 0.4mm solid #14532d; border-radius: 3mm;
    overflow: hidden; background: #fff; display: flex; flex-direction: column;
    outline: 0.3mm dashed #94a3b8; outline-offset: 2mm;
  }
  .kp-id-kop { display: flex; align-items: center; gap: 2.5mm; padding: 1.9mm 3mm; background: linear-gradient(135deg, #14532d 0%, #166534 100%); color: #fff; }
  .kp-id-logo { width: 8.5mm; height: 8.5mm; object-fit: contain; background: #fff; border-radius: 1.5mm; padding: 0.5mm; flex: 0 0 auto; }
  .kp-id-kop-txt { line-height: 1.15; min-width: 0; }
  .kp-id-title { font-size: 9pt; font-weight: 800; letter-spacing: .08em; }
  .kp-id-sch { font-size: 8.2pt; font-weight: 700; }
  .kp-id-sub { font-size: 6pt; opacity: .9; }
  .kp-id-stripe { height: 1.1mm; background: #eab308; }
  .kp-id-body { flex: 1; display: flex; gap: 3mm; padding: 2.2mm 3.2mm 1.4mm; align-items: stretch; min-height: 0; }
  .kp-id-foto { width: 16.5mm; height: 21mm; border: 0.3mm solid #cbd5e1; border-radius: 1.8mm; overflow: hidden; background: #f1f5f9; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; align-self: center; }
  .kp-id-foto-img { width: 100%; height: 100%; object-fit: cover; }
  .kp-id-foto-ph { font-size: 13pt; font-weight: 800; color: #166534; }
  .kp-id-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  .kp-id-nama { font-size: 8.8pt; font-weight: 800; color: #0f172a; line-height: 1.18; margin-bottom: 1.8mm; text-transform: uppercase; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .kp-id-rows { display: flex; flex-direction: column; gap: 0.9mm; font-size: 6.4pt; line-height: 1.22; }
  .kp-id-rows > div { display: grid; grid-template-columns: 15mm 1fr; gap: 1mm; }
  .kp-id-rows span { color: #475569; font-weight: 600; }
  .kp-id-rows b { color: #0f172a; font-weight: 700; min-width: 0; }
  .kp-id-addr { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .kp-id-foot { display: flex; justify-content: space-between; align-items: flex-end; gap: 2mm; padding: 0.9mm 3mm 1.1mm; background: #fff; border-top: 0.25mm solid #cbd5e1; font-size: 5.6pt; color: #14532d; font-weight: 700; } .kp-id-foot-meta { display: flex; flex-direction: column; gap: 0.4mm; line-height: 1.15; } .kp-id-foot-sub { font-size: 5pt; color: #64748b; font-weight: 600; } .kp-bc-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; padding: 0.4mm 0.8mm; } .kp-bc-svg { height: 5mm; width: 29mm; display: block; fill: #000; } .kp-bc-txt { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 5pt; letter-spacing: .12em; color: #0f172a; line-height: 1.1; margin-top: 0.4mm; } .kp-bc-empty { font-size: 5.2pt; color: #94a3b8; font-style: italic; } .kp-id-foot-left { display: flex; flex-direction: column; align-items: flex-start; gap: 0.4mm; min-width: 0; } .kp-sign { position: relative; text-align: center; line-height: 1.08; min-width: 28mm; max-width: 34mm; flex: 0 0 auto; } .kp-sign-tgl { font-size: 4.5pt; color: #334155; font-weight: 500; } .kp-sign-role { font-size: 4.7pt; color: #0f172a; font-weight: 700; } .kp-sign-area { position: relative; height: 6.2mm; display: flex; align-items: center; justify-content: center; margin: 0.2mm 0; } .kp-sign-cap { position: absolute; left: 2mm; top: -1.4mm; height: 8.5mm; width: auto; opacity: .78; pointer-events: none; } .kp-sign-ttd { position: relative; z-index: 1; height: 6.2mm; width: auto; max-width: 24mm; object-fit: contain; } .kp-sign-nama { font-size: 4.7pt; font-weight: 800; color: #0f172a; text-decoration: underline; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .kp-sign-nip { font-size: 4.2pt; color: #475569; font-weight: 600; }
  @media screen { body { padding: 16px; background: #f1f5f9; } }
</style>
</head>
<body>
  <div class="p-head">
    <h1>${esc(judul)}</h1>
    <span>Ukuran CR80 (85,6 × 54 mm) · ${list.length} kartu · Gunting mengikuti garis putus-putus</span>
  </div>
  <div class="p-grid">${cards}</div>
  <script>
    window.addEventListener('load', () => { setTimeout(() => window.print(), 220); });
  <\/script>
</body>
</html>`);
  w.document.close();
}

function kpCetakSatu(sid) {
  let item = null;
  if (isStaff()) {
    const list = kpGetFilteredStaffList();
    item = list.find(x => String(x.id_siswa) === String(sid));
  } else {
    const anak = (AppState.biodataData && AppState.biodataData.anak) || [];
    item = anak.find(x => String(x.id_siswa) === String(sid)) || anak[0];
  }
  if (!item) return;
  kpCetakDaftar([item], `Kartu Pelajar — ${item.nama_siswa || ''}`);
}

function kpCetakSemua() {
  const list = kpGetFilteredStaffList();
  kpCetakDaftar(list, `Kartu Pelajar — Kelas ${AppState.kpKelas || 'Semua'}`);
}

function renderKartuPelajarView() {
  kpEnsureState();
  const isAdm = isAdminUser();

  if (isStaff()) {
    const klsList = kpKelasList();
    const selHtml = klsList.length
      ? `<select onchange="kpPilihKelas(this.value)" class="px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-brand-500 focus:outline-none">
          ${klsList.map(k => `<option value="${esc(k)}" ${k === AppState.kpKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
        </select>`
      : `<span class="text-xs text-slate-500">Belum ada kelas</span>`;

    return `
      <div class="view-enter space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
            <p class="text-xs text-slate-500 mt-0.5">${isAdm ? 'Cetak kartu pelajar resmi (CR80) untuk semua kelas.' : 'Cetak kartu pelajar resmi (CR80) untuk siswa kelas Anda.'}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${selHtml}
            <button type="button" onclick="kpLoad(true)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
              <i class="ph-bold ph-arrows-clockwise"></i> Segarkan
            </button>
            <button type="button" onclick="kpCetakSemua()" class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <i class="ph-bold ph-printer"></i> Cetak Kelas (A4)
            </button>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 p-3">
          <input type="search" value="${esc(AppState.kpQ || '')}" oninput="kpCariInput(this.value)"
            placeholder="Cari nama siswa, NIS, atau NISN..."
            class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>

        ${isAdm ? `<div class="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed">Pengesahan kartu (nama KS, NIP, TTD, cap, dan tanggal terbit) diatur di tab <b>Konfigurasi</b> spreadsheet SIS: <code>KS_NAMA</code>, <code>KS_NIP</code>, <code>KS_TTD_URL</code>, <code>CAP_SEKOLAH_URL</code>, dan <code>KARTU_TGL_TERBIT</code>.</div>` : ""}
        <div id="kp-list-wrap">${kpRenderStaffCards()}</div>
      </div>
    `;
  }

  // Siswa & Orang Tua
  const anak = (AppState.biodataData && Array.isArray(AppState.biodataData.anak)) ? AppState.biodataData.anak : [];
  if (AppState.kpLoading && !anak.length) {
    return `<div class="view-enter p-10 text-center text-sm text-slate-500"><i class="ph ph-spinner animate-spin text-2xl mb-2 inline-block"></i><div>Memuat Kartu Pelajar...</div></div>`;
  }
  if (!anak.length) {
    return `
      <div class="view-enter space-y-4">
        <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
        <div class="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
          Data siswa belum tersedia. Coba tekan tombol segarkan di bawah.
          <div class="mt-3">
            <button type="button" onclick="kpLoad(true)" class="px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">Muat Ulang</button>
          </div>
        </div>
      </div>
    `;
  }

  const activeId = AppState.kpAnakId || (AppState.selectedChildId || anak[0].id_siswa);
  const current = anak.find(x => String(x.id_siswa) === String(activeId)) || anak[0];

  const switcher = anak.length > 1
    ? `<div class="flex flex-wrap gap-2">${anak.map(a => `<button type="button" onclick="kpPilihAnak(${ja(a.id_siswa)})" class="px-3 py-1.5 rounded-full text-xs font-semibold border ${String(a.id_siswa) === String(current.id_siswa) ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200'}">${esc(a.nama_siswa)}</button>`).join('')}</div>`
    : '';

  return `
    <div class="view-enter space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kartu identitas resmi peserta didik SD Negeri 1 Godegan.</p>
        </div>
        <button type="button" onclick="kpLoad(true)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
          <i class="ph-bold ph-arrows-clockwise"></i> Segarkan
        </button>
      </div>
      ${switcher}
      <div class="max-w-md mx-auto">${kpCardHtml(current, true)}</div>
      <p class="text-center text-xs text-slate-500">Data diambil dari Biodata Siswa. Jika ada perubahan, silakan perbarui atau ajukan koreksi di menu <b>Biodata</b>.</p>
    </div>
  `;
}
