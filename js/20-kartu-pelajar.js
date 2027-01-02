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
      if (j % 2 === 0) bars += `<rect x="${x}" y="0" width="${w}" height="30"/>`;
      x += w;
    }
  }
  const totalW = x + quiet;
  return `<div class="kp-bc-wrap"><svg class="kp-bc-svg" viewBox="0 0 ${totalW} 30" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Barcode NIS ${esc(txt)}">${bars}</svg><span class="kp-bc-txt">${esc(txt)}</span></div>`;
}

function kpPengesahan() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    nama: String(p.ks_nama || '').trim(),
    nip: String(p.ks_nip || '').trim(),
    ttd: safeHref(p.ks_ttd_url || ''),
    cap: safeHref(p.cap_url || ''),
    logoKiri: safeHref(p.logo_kiri_url || ''),
    logoKanan: safeHref(p.logo_kanan_url || ''),
    sekolahNama: String(p.sekolah_nama || 'SD NEGERI 1 GODEGAN').trim(),
    sekolahAlamat: String(p.sekolah_alamat || 'Godegan, Trimurti, Srandakan, Bantul').trim(),
    tgl: String(p.tgl_terbit || '').trim()
  };
}

function kpSignHtml() {
  const s = kpPengesahan();
  if (!s.nama && !s.nip && !s.ttd && !s.cap) return '';
  const imgs = (s.ttd ? `<img src="${esc(s.ttd)}" alt="TTD KS" class="kp-sign-ttd" />` : '') +
               (s.cap ? `<img src="${esc(s.cap)}" alt="Cap" class="kp-sign-cap" />` : '');
  return `<div class="kp-sign">
    ${s.tgl ? `<div class="kp-sign-tgl">${esc(s.tgl)}</div>` : ''}
    <div class="kp-sign-role">Kepala Sekolah</div>
    <div class="kp-sign-area">${imgs}</div>
    ${s.nama ? `<div class="kp-sign-nama">${esc(s.nama)}</div>` : ''}
    ${s.nip ? `<div class="kp-sign-nip">NIP. ${esc(s.nip)}</div>` : ''}
  </div>`;
}

function kpNamaCls(nama) {
  const n = String(nama || '').trim().length;
  if (n > 33) return ' kp-id-nama-sm';
  if (n > 27) return ' kp-id-nama-md';
  return '';
}

function kpCardHtml(x, showPrintBtn = false) {
  const escH = esc;
  const s = kpPengesahan();
  const foto = x.foto_url ? `<img src="${escH(safeHref(x.foto_url))}" alt="Foto ${escH(x.nama_siswa)}" class="kp-id-foto-img" />` : `<div class="kp-id-foto-ph">${escH(kpInisial(x.nama_siswa))}</div>`;
  const btn = showPrintBtn
    ? `<div class="kp-card-acts">
        <button type="button" onclick="kpCetakSatu(${ja(x.id_siswa)})" class="kp-card-act"><i class="ph-bold ph-printer"></i> Cetak Kartu</button>
        <button type="button" onclick="kpUnduhSatu(${ja(x.id_siswa)}, this)" class="kp-card-act kp-card-act-dl"><i class="ph-bold ph-download-simple"></i> Unduh PNG</button>
      </div>`
    : '';
  return `
    <div class="kp-id-wrap">
      <div class="kp-id-card">
        <div class="kp-id-kop">
          <img src="${escH(s.logoKiri || 'logo-sekolah.png')}" alt="Logo Kiri" class="kp-id-logo" />
          <div class="kp-id-kop-txt">
            <div class="kp-id-title">KARTU PELAJAR</div>
            <div class="kp-id-sch">${escH(s.sekolahNama)}</div>
            <div class="kp-id-sub">${escH(s.sekolahAlamat)}</div>
          </div>
          ${s.logoKanan ? `<img src="${escH(s.logoKanan)}" alt="Logo Kanan" class="kp-id-logo" />` : '<span class="kp-id-logo-sp" aria-hidden="true"></span>'}
        </div>
        <div class="kp-id-stripe"></div>
        <div class="kp-id-body">
          <div class="kp-id-foto">${foto}</div>
          <div class="kp-id-info">
            <div class="kp-id-nama${kpNamaCls(x.nama_siswa)}">${escH(x.nama_siswa || '-')}</div>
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
  .p-head span { font-size:11px; color: #475569; }
  .p-grid { display: grid; grid-template-columns: repeat(2, 85.6mm); gap: 8mm 10mm; justify-content: center; }
  .kp-id-wrap { break-inside: avoid; page-break-inside: avoid; }
  .kp-id-card {
    width: 85.6mm; height: 54mm; border: 0.4mm solid #14532d; border-radius: 3mm;
    overflow: hidden; background: #fff; display: flex; flex-direction: column;
    outline: 0.3mm dashed #94a3b8; outline-offset: 2mm;
  }
  .kp-id-kop { display: grid; grid-template-columns: 8.5mm minmax(0, 1fr) 8.5mm; align-items: center; gap: 2mm; padding: 1.9mm 3mm; background: linear-gradient(135deg, #14532d 0%, #166534 100%); color: #fff; }
  .kp-id-logo { width: 8.5mm; height: 8.5mm; object-fit: contain; background: #fff; border-radius: 1.5mm; padding: 0.5mm; flex: 0 0 auto; }
  .kp-id-logo-sp { width: 8.5mm; height: 8.5mm; }
  .kp-id-kop-txt { line-height: 1.15; min-width: 0; text-align: center; }
  .kp-id-title { font-size: 9pt; font-weight: 800; letter-spacing: .08em; }
  .kp-id-sch { font-size: 8.2pt; font-weight: 700; }
  .kp-id-sub { font-size: 6pt; opacity: .9; }
  .kp-id-stripe { height: 1.1mm; background: #eab308; }
  .kp-id-body { flex: 1; display: flex; gap: 2.8mm; padding: 2.4mm 3.2mm 1.8mm; align-items: flex-start; min-height: 0; overflow: hidden; }
  .kp-id-foto { width: 15.8mm; height: 20.0mm; border: 0.3mm solid #cbd5e1; border-radius: 1.8mm; overflow: hidden; background: #f1f5f9; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; align-self: flex-start; }
  .kp-id-foto-img { width: 100%; height: 100%; object-fit: cover; }
  .kp-id-foto-ph { font-size: 13pt; font-weight: 800; color: #166534; }
  .kp-id-info { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  .kp-id-nama { font-size: 8.2pt; font-weight: 800; color: #0f172a; line-height: 1.14; margin-bottom: 1.3mm; text-transform: uppercase; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .kp-id-nama-md { font-size: 7.5pt; line-height: 1.12; margin-bottom: 1.0mm; }
  .kp-id-nama-sm { font-size: 6.8pt; line-height: 1.1; margin-bottom: 0.8mm; }
  .kp-id-rows { display: flex; flex-direction: column; gap: 0.65mm; font-size: 6.1pt; line-height: 1.18; }
  .kp-id-rows > div { display: grid; grid-template-columns: 15mm 1fr; gap: 1mm; }
  .kp-id-rows span { color: #475569; font-weight: 600; }
  .kp-id-rows b { color: #0f172a; font-weight: 700; min-width: 0; }
  .kp-id-addr { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .kp-id-foot { flex: 0 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 2mm; padding: 1.8mm 3mm 1.2mm; height: 15.2mm; box-sizing: border-box; background: #fff; border-top: 0.25mm solid #cbd5e1; font-size: 5.6pt; color: #14532d; font-weight: 700; } .kp-id-foot-meta { display: flex; flex-direction: column; gap: 0.4mm; line-height: 1.15; } .kp-id-foot-sub { font-size: 5pt; color: #64748b; font-weight: 600; } .kp-bc-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #fff; padding: 0.4mm 0.8mm; } .kp-bc-svg { height: 7.4mm; width: 41mm; display: block; fill: #000; } .kp-bc-txt { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 5.8pt; font-weight: 700; letter-spacing: .18em; color: #0f172a; line-height: 1.1; margin-top: 0.4mm; } .kp-bc-empty { font-size: 5.2pt; color: #94a3b8; font-style: italic; } .kp-id-foot-left { display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; min-width: 0; } .kp-sign { position: relative; text-align: center; line-height: 1.08; min-width: 28mm; max-width: 34mm; flex: 0 0 auto; } .kp-sign-tgl { font-size: 4.5pt; color: #334155; font-weight: 500; } .kp-sign-role { font-size: 4.7pt; color: #0f172a; font-weight: 700; } .kp-sign-area { position: relative; z-index: 10; height: 5.2mm; display: flex; align-items: center; justify-content: center; margin: 0.15mm 0; } .kp-sign-cap { position: absolute; left: 0.2mm; top: auto; height: 10.8mm; width: auto; opacity: .88; pointer-events: none; z-index: 10; } .kp-sign-ttd { position: relative; z-index: 1; height: 8.8mm; width: auto; max-width: 22mm; object-fit: contain; } .kp-sign-nama { font-size: 4.7pt; font-weight: 800; color: #0f172a; text-decoration: underline; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .kp-sign-nip { font-size: 4.2pt; color: #475569; font-weight: 600; }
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


/* ---------- UNDUH PNG 600 DPI (CR80: 85.6 × 54 mm) ---------- */
function kpFindItemById(sid) {
  if (isStaff()) {
    const list = kpGetFilteredStaffList();
    return list.find(x => String(x.id_siswa) === String(sid)) || null;
  }
  const anak = (AppState.biodataData && AppState.biodataData.anak) || [];
  return anak.find(x => String(x.id_siswa) === String(sid)) || anak[0] || null;
}

function kpLoadImg(url, useCors = true) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 9000);
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
    img.src = url;
  });
}

function kpRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function kpWrapLines(ctx, text, maxW, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = cur + ' ' + words[i];
    if (ctx.measureText(next).width <= maxW) {
      cur = next;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let tail = rest;
        while (ctx.measureText(tail).width > maxW && tail.length > 3) {
          tail = tail.slice(0, -1);
        }
        if (tail !== rest && tail.length > 1) tail = tail.slice(0, -1) + '…';
        lines.push(tail);
        return lines;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function kpDrawImageCover(ctx, img, x, y, w, h) {
  const ir = img.naturalWidth / img.naturalHeight;
  const br = w / h;
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (ir > br) {
    sw = img.naturalHeight * br;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / br;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

const _kpDataUrlCache = {};
async function kpFetchDataUrls(urls) {
  const uniq = Array.from(new Set(urls.filter(u => u && /^https:\/\//i.test(u))));
  const need = uniq.filter(u => !(u in _kpDataUrlCache));
  if (need.length) {
    try {
      const r = await ApiClient.post('get_aset_base64', { urls: need }, { quiet: true });
      if (r && r.ok && r.items) {
        need.forEach(u => { if (r.items[u]) _kpDataUrlCache[u] = r.items[u]; });
      }
    } catch (_) {}
  }
  const out = {};
  uniq.forEach(u => { out[u] = _kpDataUrlCache[u] || u; });
  return out;
}

async function kpRenderCardCanvas(item) {
  const DPI = 600;
  const mm = v => v * DPI / 25.4;
  const pt = v => v * DPI / 72;
  const W = Math.round(mm(85.6));
  const H = Math.round(mm(54));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const s = kpPengesahan();

  const fotoUrl = safeHref(item.foto_url || '');
  const kiriUrl = s.logoKiri || 'logo-sekolah.png';
  const proxyMap = await kpFetchDataUrls([kiriUrl, s.logoKanan, fotoUrl, s.cap, s.ttd]);
  const srcFor = (u) => {
    if (!u) return '';
    const mapped = proxyMap[u] || u;
    return mapped;
  };
  const loadSafe = (u, isLocal) => {
    if (!u) return Promise.resolve(null);
    const src = srcFor(u);
    const useCors = !isLocal && !src.startsWith('data:');
    return kpLoadImg(src, useCors);
  };
  const [logoImg, logoKananImg, fotoImg, capImg, ttdImg] = await Promise.all([
    loadSafe(kiriUrl, kiriUrl === 'logo-sekolah.png'),
    s.logoKanan ? loadSafe(s.logoKanan, false) : Promise.resolve(null),
    fotoUrl ? loadSafe(fotoUrl, false) : Promise.resolve(null),
    s.cap ? loadSafe(s.cap, false) : Promise.resolve(null),
    s.ttd ? loadSafe(s.ttd, false) : Promise.resolve(null)
  ]);
  const missingAssets = [];
  if (s.cap && !capImg) missingAssets.push('cap');
  if (s.ttd && !ttdImg) missingAssets.push('TTD');
  if (fotoUrl && !fotoImg) missingAssets.push('foto');

  const cardR = mm(3);
  ctx.save();
  kpRoundRect(ctx, 0, 0, W, H, cardR);
  ctx.clip();

  // Background putih
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Header gradient (kop)
  const kopH = mm(12.4);
  const grad = ctx.createLinearGradient(0, 0, W, kopH);
  grad.addColorStop(0, '#14532d');
  grad.addColorStop(1, '#166534');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, kopH);

  // Logo kotak putih
  const logoSz = mm(8.5);
  const logoX = mm(3), logoY = (kopH - logoSz) / 2;
  ctx.fillStyle = '#ffffff';
  kpRoundRect(ctx, logoX, logoY, logoSz, logoSz, mm(1.5));
  ctx.fill();
  if (logoImg) {
    const pad = mm(0.5);
    const ratio = Math.min((logoSz - pad * 2) / logoImg.naturalWidth, (logoSz - pad * 2) / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * ratio, dh = logoImg.naturalHeight * ratio;
    ctx.drawImage(logoImg, logoX + (logoSz - dw) / 2, logoY + (logoSz - dh) / 2, dw, dh);
  }

  // Logo kanan (opsional)
  if (logoKananImg) {
    const rLogoX = W - mm(3) - logoSz;
    ctx.fillStyle = '#ffffff';
    kpRoundRect(ctx, rLogoX, logoY, logoSz, logoSz, mm(1.5));
    ctx.fill();
    const pad = mm(0.5);
    const ratio = Math.min((logoSz - pad * 2) / logoKananImg.naturalWidth, (logoSz - pad * 2) / logoKananImg.naturalHeight);
    const dw = logoKananImg.naturalWidth * ratio, dh = logoKananImg.naturalHeight * ratio;
    ctx.drawImage(logoKananImg, rLogoX + (logoSz - dw) / 2, logoY + (logoSz - dh) / 2, dw, dh);
  }

  // Teks kop rata tengah
  const cx = W / 2;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `800 ${pt(9)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText('KARTU PELAJAR', cx, mm(2.1));
  ctx.font = `700 ${pt(8.2)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(s.sekolahNama, cx, mm(5.6));
  ctx.globalAlpha = 0.9;
  ctx.font = `500 ${pt(5.8)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  ctx.fillText(s.sekolahAlamat, cx, mm(8.9));
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  // Strip kuning emas
  const stripeY = kopH;
  const stripeH = mm(1.1);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, stripeY, W, stripeH);

  // Body & footer boundary
  const bodyTop = stripeY + stripeH;
  const footH = mm(14.4);
  const footY = H - footH;

  // Foto siswa
  const fx = mm(3.2), fw = mm(16.5), fh = mm(21);
  const fy = bodyTop + (footY - bodyTop - fh) / 2;
  ctx.save();
  kpRoundRect(ctx, fx, fy, fw, fh, mm(1.8));
  ctx.fillStyle = '#f1f5f9';
  ctx.fill();
  ctx.clip();
  if (fotoImg) {
    kpDrawImageCover(ctx, fotoImg, fx, fy, fw, fh);
  } else {
    ctx.fillStyle = '#166534';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${pt(13)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(kpInisial(item.nama_siswa), fx + fw / 2, fy + fh / 2);
  }
  ctx.restore();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = mm(0.3);
  kpRoundRect(ctx, fx, fy, fw, fh, mm(1.8));
  ctx.stroke();

  // Biodata siswa
  const ix = fx + fw + mm(3);
  const iw = W - ix - mm(3.2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#0f172a';
  const namaStr = String(item.nama_siswa || '-').trim().toUpperCase();
  const namaPt = namaStr.length > 33 ? 6.8 : (namaStr.length > 27 ? 7.5 : 8.2);
  ctx.font = `800 ${pt(namaPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
  const namaLines = kpWrapLines(ctx, namaStr, iw, 2);
  let cy = fy;
  const namaLH = pt(namaPt * 1.15);
  namaLines.forEach((ln) => {
    ctx.fillText(ln, ix, cy);
    cy += namaLH;
  });
  cy += mm(namaLines.length > 1 ? 0.7 : 1.2);

  const labelW = mm(15.2);
  const valW = iw - labelW - mm(1);
  const rows = [
    ['NIS / NISN', kpNisNisn(item), 1],
    ['Kelas', String(item.kelas || '-'), 1],
    ['TTL', kpTtl(item), 1],
    ['Alamat', kpAlamatSingkat(item), 2]
  ];
  const rowPt = namaLines.length > 1 ? 6.0 : 6.3;
  const rowLH = pt(rowPt * 1.2);
  rows.forEach(([lbl, val, maxL]) => {
    ctx.fillStyle = '#475569';
    ctx.font = `600 ${pt(rowPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText(lbl, ix, cy);
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${pt(rowPt)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    const vLines = kpWrapLines(ctx, val, valW, maxL);
    vLines.forEach((vl, idx) => {
      ctx.fillText(vl, ix + labelW + mm(1), cy + idx * rowLH);
    });
    cy += Math.max(1, vLines.length) * rowLH + mm(namaLines.length > 1 ? 0.55 : 0.75);
  });

  // Garis atas footer
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, footY, W, Math.max(1, Math.round(mm(0.25))));

  // Area tanda tangan (kanan) & barcode (kiri)
  const signW = mm(32);
  const signX = W - mm(3) - signW;
  const signCenterX = signX + signW / 2;

  // Barcode Code 128B (kiri)
  const bcAreaX = mm(3);
  const bcAreaW = signX - bcAreaX - mm(2);
  const bcRaw = String(item.nis || '').trim().replace(/[^\x20-\x7E]/g, '');
  if (bcRaw) {
    const codes = [104];
    let checksum = 104;
    for (let i = 0; i < bcRaw.length; i++) {
      const v = bcRaw.charCodeAt(i) - 32;
      codes.push(v);
      checksum += v * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106);
    const quiet = 6;
    let totalModules = quiet * 2;
    for (let cIdx = 0; cIdx < codes.length; cIdx++) {
      const pat = _C128_PAT[codes[cIdx]];
      for (let j = 0; j < pat.length; j++) totalModules += parseInt(pat[j], 10);
    }
    const bcDrawW = Math.min(mm(41), bcAreaW);
    const bcDrawH = mm(7.4);
    const bcX = bcAreaX + (bcAreaW - bcDrawW) / 2;
    const bcY = footY + mm(1.6);
    const modW = bcDrawW / totalModules;
    let cursor = bcX + quiet * modW;
    ctx.fillStyle = '#000000';
    for (let cIdx = 0; cIdx < codes.length; cIdx++) {
      const pat = _C128_PAT[codes[cIdx]];
      for (let j = 0; j < pat.length; j++) {
        const w = parseInt(pat[j], 10) * modW;
        if (j % 2 === 0) ctx.fillRect(cursor, bcY, w, bcDrawH);
        cursor += w;
      }
    }
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `700 ${pt(5.8)}px ui-monospace, SFMono-Regular, Consolas, monospace`;
    ctx.fillText(bcRaw, bcAreaX + bcAreaW / 2, bcY + bcDrawH + mm(0.6));
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 500 ${pt(5.2)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText('NIS belum diisi', bcAreaX + bcAreaW / 2, footY + footH / 2);
  }

  // Pengesahan KS (kanan) — proporsional dengan CR80 cetak v5.96
  if (s.nama || s.nip || s.ttd || s.cap) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let sy = footY + mm(0.8);
    if (s.tgl) {
      ctx.fillStyle = '#334155';
      ctx.font = `500 ${pt(4.4)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      ctx.fillText(s.tgl, signCenterX, sy);
      sy += pt(4.9);
    }
    ctx.fillStyle = '#0f172a';
    ctx.font = `700 ${pt(4.6)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    ctx.fillText('Kepala Sekolah', signCenterX, sy);
    sy += pt(4.8);

    const areaH = mm(6.0);
    const areaMidY = sy + areaH / 2;

    if (ttdImg) {
      let th = mm(8.8);
      let tw = th * (ttdImg.naturalWidth / ttdImg.naturalHeight);
      const maxTw = mm(22);
      if (tw > maxTw) {
        tw = maxTw;
        th = tw * (ttdImg.naturalHeight / ttdImg.naturalWidth);
      }
      ctx.drawImage(ttdImg, signCenterX - tw / 2, areaMidY - th / 2, tw, th);
    }

    const nameY = footY + footH - mm(4.5);
    if (s.nama) {
      ctx.fillStyle = '#0f172a';
      ctx.font = `800 ${pt(4.6)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      const nLine = kpWrapLines(ctx, s.nama, signW, 1)[0] || s.nama;
      ctx.fillText(nLine, signCenterX, nameY);
      const nw = Math.min(signW, ctx.measureText(nLine).width);
      ctx.fillRect(signCenterX - nw / 2, nameY + pt(4.9), nw, Math.max(1, mm(0.14)));
    }
    if (s.nip) {
      ctx.fillStyle = '#475569';
      ctx.font = `600 ${pt(4.1)}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
      ctx.fillText(`NIP. ${s.nip}`, signCenterX, nameY + pt(5.4));
    }
    if (capImg) {
      const ch = mm(10.8);
      const cw = ch * (capImg.naturalWidth / capImg.naturalHeight);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.88;
      ctx.drawImage(capImg, signX + mm(3), areaMidY - ch / 2, cw, ch);
      ctx.restore();
    }
  }

  ctx.restore();

  // Border luar kartu
  const bw = mm(0.4);
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = bw;
  kpRoundRect(ctx, bw / 2, bw / 2, W - bw, H - bw, cardR);
  ctx.stroke();

  c._missingAssets = missingAssets;
  return c;
}

async function kpUnduhSatu(sid, btn = null) {
  const item = kpFindItemById(sid);
  if (!item) return;
  const origHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-spinner animate-spin"></i> Menyiapkan...';
  }
  try {
    const canvas = await kpRenderCardCanvas(item);
    const blob = await new Promise((resolve, reject) => {
      try {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error('empty_blob')), 'image/png');
      } catch (err) {
        reject(err);
      }
    });
    const safeName = String(item.nama_siswa || 'siswa').trim().replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'siswa';
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `Kartu_Pelajar_${safeName}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    const miss = (canvas && canvas._missingAssets) || [];
    if (miss.length) {
      showToast(`PNG terunduh, tetapi ${miss.join('/')} gagal dimuat (pastikan backend v4.22.17 sudah di-deploy).`, 'warning');
    } else {
      showToast('Kartu Pelajar (PNG 600 DPI) berhasil diunduh.', 'success');
    }
  } catch (err) {
    const isCors = err && (err.name === 'SecurityError' || /tainted|cross-origin/i.test(String(err.message || '')));
    const isFileProto = location.protocol === 'file:';
    showToast(
      isFileProto
        ? 'Unduh PNG diblokir browser saat dibuka dari file lokal (file://). Buka lewat GitHub Pages atau gunakan Cetak Kartu → Simpan sebagai PDF.'
        : (isCors
            ? 'Gambar eksternal (foto/cap/TTD) membatasi ekspor PNG langsung. Gunakan Cetak Kartu → Simpan sebagai PDF.'
            : 'Gagal membuat gambar Kartu Pelajar. Coba lagi atau gunakan Cetak Kartu.'),
      'warning',
      6000
    );
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }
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
          <div class="flex items-center gap-3 min-w-0">
            ${sisBackBtn('kartu_pelajar')}
            <div class="min-w-0">
              <div class="flex items-center gap-3">${sisBackBtn('kartu_pelajar')}<h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1></div>
              <p class="text-xs text-slate-500 mt-0.5">${isAdm ? 'Cetak kartu pelajar resmi (CR80) untuk semua kelas.' : 'Cetak kartu pelajar resmi (CR80) untuk siswa kelas Anda.'}</p>
            </div>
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
          <input type="search" value="${esc(AppState.kpQ || '')}" oninput="sisDebounce('kp', () => kpCariInput(this.value), 200)"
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
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('kartu_pelajar')}
          <div class="min-w-0">
            <h1 class="text-xl font-bold text-slate-900">Kartu Pelajar</h1>
            <p class="text-xs text-slate-500 mt-0.5">Kartu identitas resmi peserta didik SD Negeri 1 Godegan.</p>
          </div>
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
