/* ============================================================================
 *  22-akademik.js — Menu Akademik (Siswa & Orang Tua / Wali) [v8.56]
 *  Mendukung:
 *  - Gabungan Ujian Digital (rilis) & Nilai Manual (TERBIT)
 *  - Pengelompokan Paket multi-mapel (TKA, Try Out, PTS, SAS, USBD)
 *  - Rata-rata kontekstual (muncul saat filter mapel spesifik / dalam paket)
 *  - Progres & Perbandingan Paket (grafik SVG ringan + delta naik/turun)
 *  - Pencarian judul/paket, filter ringkas, & Load More (10 entri/halaman)
 * ========================================================================== */
const AK_STATE = {
  loading: false,
  error: '',
  anakId: '',
  mapel: '',
  jenis: '',
  status: '',
  q: '',
  limit: 10,
  expanded: {}, // paketKey -> true
  progMetric: '__AVG__',
  lastSid: '',
  data: {} // id_siswa -> { item: [], ts, serverSid }
};

function akResetState() {
  AK_STATE.loading = false;
  AK_STATE.error = '';
  AK_STATE.anakId = '';
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  AK_STATE.expanded = {};
  AK_STATE.progMetric = '__AVG__';
  AK_STATE.lastSid = '';
  AK_STATE.data = {};
}

function akDaftarAnak() {
  if (isSiswa()) {
    const u = AppState.user || {};
    return [{ id_siswa: u.id_user || '', nama_siswa: u.nama_tampilan || '', kelas: u.kelas || '' }];
  }
  const b = AppState.beranda || {};
  return Array.isArray(b.daftar_anak) ? b.daftar_anak : [];
}

function akActiveId() {
  const list = akDaftarAnak();
  if (!list.length) return '';
  if (AK_STATE.anakId && list.some(a => a.id_siswa === AK_STATE.anakId)) return AK_STATE.anakId;
  AK_STATE.anakId = list[0].id_siswa;
  return AK_STATE.anakId;
}

function akFormatJam(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  } catch (_) {
    return '';
  }
}

function akPaketKey(nama) {
  return String(nama || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function akShortMapel(m) {
  const s = String(m || '').trim();
  const map = {
    'Matematika': 'MTK',
    'Bahasa Indonesia': 'B. Indo',
    'Bahasa Inggris': 'B. Ing',
    'Bahasa Jawa': 'B. Jawa',
    'Pendidikan Agama Islam dan Budi Pekerti': 'PAI',
    'PAI & BP': 'PAI',
    'Pendidikan Pancasila': 'PPKn',
    'Pancasila': 'PPKn',
    'IPAS': 'IPAS',
    'IPA': 'IPA',
    'IPS': 'IPS',
    'PJOK': 'PJOK',
    'Seni Budaya': 'Seni',
    'Seni Rupa': 'Seni'
  };
  return map[s] || (s.length > 10 ? s.slice(0, 9) + '…' : s);
}

function akRound1(v) {
  return Math.round(v * 10) / 10;
}

async function akPanggil(action, extra) {
  if (window.SIS_DEMO_MODE && window.SisDemoApi && typeof window.SisDemoApi.handleAkademik === 'function') {
    return window.SisDemoApi.handleAkademik(action, extra || {});
  }
  for (let i = 0; i < 2; i++) {
    const token = await ujianToken(i === 1);
    if (!token) return { ok: false, message: 'Gagal mendapatkan token nilai. Coba keluar lalu masuk kembali.' };
    const payload = Object.assign({ action, token }, extra || {});
    const r = await fetch(UJIAN_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      redirect: 'follow',
      body: JSON.stringify(payload)
    });
    const j = await r.json();
    if (j && /^TOKEN_/.test(j.error || '') && i === 0) {
      AppState._ujianTok = null;
      try { localStorage.removeItem('ujian_tok'); } catch (_) {}
      continue;
    }
    return j;
  }
  return { ok: false, message: 'Sesi nilai berakhir. Coba muat ulang.' };
}

async function akademikLoad(force) {
  const sid = akActiveId();
  if (!sid) {
    AK_STATE.error = 'Belum ada data siswa yang terhubung.';
    if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'warning');
    if (AppState.activeTab === 'akademik') renderApp();
    return;
  }
  if (AK_STATE.loading) return;
  const cached = AK_STATE.data[sid];
  if (!force && cached && (Date.now() - cached.ts) < 2 * 60 * 1000) {
    if (AppState.activeTab === 'akademik') renderApp();
    return;
  }
  AK_STATE.loading = true;
  AK_STATE.error = '';
  if (AppState.activeTab === 'akademik') renderApp();
  try {
    const res = await akPanggil('akademik_nilai', { id_siswa: sid });
    if (res && res.ok) {
      const rawList = Array.isArray(res.item) ? res.item : (Array.isArray(res.items) ? res.items : []);
      const list = rawList.map(x => ({
        id: String(x.id || x.id_nilai || x.id_penilaian || ''),
        sumber: x.sumber === 'digital' ? 'digital' : 'manual',
        judul: String(x.judul || ''),
        mapel: String(x.mapel || ''),
        jenis: String(x.jenis || (x.sumber === 'digital' ? 'Digital' : 'UH')),
        tanggal: String(x.tanggal || ''),
        kkm: Number(x.kkm || x.kktp || 75),
        paket: String(x.paket || '').trim(),
        nilai: Number(x.nilai),
        catatan: String(x.catatan || '')
      }));
      const serverSid = res.id_siswa ? String(res.id_siswa) : String(sid);
      AK_STATE.data[sid] = {
        item: list,
        ts: Date.now(),
        serverSid
      };
      AK_STATE.lastSid = serverSid;
      AK_STATE.error = '';
      if (force && typeof showToast === 'function') {
        showToast(
          list.length
            ? `Nilai akademik diperbarui (${list.length} penilaian).`
            : 'Data nilai dimuat ulang (belum ada nilai diterbitkan).',
          list.length ? 'success' : 'info'
        );
      }
    } else {
      AK_STATE.error = (res && res.message) || 'Belum dapat memuat nilai akademik.';
      if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'error');
    }
  } catch (e) {
    AK_STATE.error = 'Koneksi ke server nilai bermasalah. Coba muat ulang.';
    if (force && typeof showToast === 'function') showToast(AK_STATE.error, 'error');
  } finally {
    AK_STATE.loading = false;
    if (AppState.activeTab === 'akademik') renderApp();
  }
}

function akPilihAnak(sid) {
  AK_STATE.anakId = sid;
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  AK_STATE.expanded = {};
  AK_STATE.progMetric = '__AVG__';
  akademikLoad(false);
}

function akPilihMapel(m) {
  AK_STATE.mapel = m || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihJenis(j) {
  AK_STATE.jenis = j || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihStatus(s) {
  AK_STATE.status = s || '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akCari(v) {
  AK_STATE.q = String(v || '');
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akResetFilter() {
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  AK_STATE.q = '';
  AK_STATE.limit = 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akLoadMore() {
  AK_STATE.limit += 10;
  if (AppState.activeTab === 'akademik') renderApp();
}

function akTogglePaket(key) {
  AK_STATE.expanded[key] = !AK_STATE.expanded[key];
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihProgMetric(m) {
  AK_STATE.progMetric = m || '__AVG__';
  if (AppState.activeTab === 'akademik') renderApp();
}

function akBuildGroups(items) {
  const groups = [];
  const paketMap = {};
  items.forEach(it => {
    const pk = akPaketKey(it.paket);
    if (!pk) {
      groups.push({ type: 'single', tanggal: it.tanggal || '', item: it });
      return;
    }
    if (!paketMap[pk]) {
      paketMap[pk] = {
        type: 'paket',
        key: pk,
        nama: String(it.paket).trim(),
        tanggal: it.tanggal || '',
        items: []
      };
      groups.push(paketMap[pk]);
    }
    paketMap[pk].items.push(it);
    if (String(it.tanggal || '') > String(paketMap[pk].tanggal || '')) {
      paketMap[pk].tanggal = it.tanggal;
    }
  });
  groups.forEach(g => {
    if (g.type !== 'paket') return;
    g.items.sort((a, b) => String(a.mapel || '').localeCompare(String(b.mapel || '')));
    g.total = akRound1(g.items.reduce((s, x) => s + (Number(x.nilai) || 0), 0));
    g.avg = g.items.length ? akRound1(g.total / g.items.length) : 0;
    g.tuntas = g.items.filter(x => Number(x.nilai) >= Number(x.kkm || 75)).length;
  });
  groups.sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));
  return groups;
}

function akRenderProgressPanel(rawItems) {
  // Kelompokkan semua item yang punya paket
  const pktMap = {};
  rawItems.forEach(it => {
    const pk = akPaketKey(it.paket);
    if (!pk) return;
    if (!pktMap[pk]) pktMap[pk] = { key: pk, nama: String(it.paket).trim(), tanggal: it.tanggal || '', items: [] };
    pktMap[pk].items.push(it);
    if (String(it.tanggal || '') > String(pktMap[pk].tanggal || '')) pktMap[pk].tanggal = it.tanggal;
  });
  const pakets = Object.values(pktMap).filter(p => p.items.length > 0);
  if (pakets.length < 2) return '';

  // Cari mapel yang muncul di >= 2 paket (perbandingan yang adil)
  const mapelCount = {};
  pakets.forEach(p => {
    const seen = new Set();
    p.items.forEach(it => {
      const m = String(it.mapel || '').trim();
      if (m && !seen.has(m)) {
        seen.add(m);
        mapelCount[m] = (mapelCount[m] || 0) + 1;
      }
    });
  });
  const sharedMapels = Object.keys(mapelCount).filter(m => mapelCount[m] >= 2).sort();
  if (!sharedMapels.length) return '';

  // Pilih seri paket berdasarkan urutan tanggal naik (kiri = lama, kanan = terbaru)
  pakets.sort((a, b) => {
    const cmp = String(a.tanggal || '').localeCompare(String(b.tanggal || ''));
    return cmp !== 0 ? cmp : String(a.nama).localeCompare(String(b.nama));
  });

  // Apakah metrik aktif valid?
  let metric = AK_STATE.progMetric;
  if (metric !== '__AVG__' && sharedMapels.indexOf(metric) < 0) metric = '__AVG__';

  let points = [];
  if (metric === '__AVG__') {
    // Gunakan hanya paket yang memiliki >= 2 mapel bersama atau seluruh paket dengan label jelas
    const refMapel = pakets.map(p => p.items.map(x => String(x.mapel || '').trim()).sort().join('|'));
    const sameComp = refMapel.every(x => x === refMapel[0]);
    const pool = sameComp ? pakets : pakets.filter(p => p.items.some(x => sharedMapels.indexOf(String(x.mapel || '').trim()) >= 0));
    points = pool.map(p => {
      const vals = sameComp ? p.items : p.items.filter(x => sharedMapels.indexOf(String(x.mapel || '').trim()) >= 0);
      const avg = vals.length ? akRound1(vals.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / vals.length) : 0;
      return { label: p.nama, tanggal: p.tanggal, value: avg };
    });
  } else {
    points = pakets
      .map(p => {
        const hit = p.items.filter(x => String(x.mapel || '').trim() === metric);
        if (!hit.length) return null;
        const avg = akRound1(hit.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / hit.length);
        return { label: p.nama, tanggal: p.tanggal, value: avg };
      })
      .filter(Boolean);
  }
  if (points.length < 2) return '';

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const delta = akRound1(last.value - prev.value);
  const deltaCls = delta > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : (delta < 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-600 border-slate-200');
  const deltaTxt = delta > 0 ? `+${delta}` : (delta < 0 ? `${delta}` : 'Tetap');

  // Render grafik SVG sederhana & responsif
  const W = 320, H = 112, PADL = 28, PADR = 16, PADT = 18, PADB = 26;
  const vals = points.map(p => p.value);
  const minV = Math.max(0, Math.floor((Math.min.apply(null, vals) - 8) / 5) * 5);
  const maxV = Math.min(100, Math.ceil((Math.max.apply(null, vals) + 6) / 5) * 5);
  const spanV = Math.max(10, maxV - minV);
  const stepX = points.length > 1 ? (W - PADL - PADR) / (points.length - 1) : 0;
  const xy = points.map((p, i) => ({
    x: Math.round((PADL + i * stepX) * 10) / 10,
    y: Math.round((PADT + ((maxV - p.value) / spanV) * (H - PADT - PADB)) * 10) / 10,
    label: p.label,
    value: p.value
  }));
  const poly = xy.map(p => `${p.x},${p.y}`).join(' ');
  const midV = Math.round((minV + maxV) / 2);

  const pills = [{ key: '__AVG__', label: 'Rata-rata Paket' }]
    .concat(sharedMapels.map(m => ({ key: m, label: akShortMapel(m) })))
    .map(opt => {
      const act = opt.key === metric;
      return `<button type="button" onclick="akPilihProgMetric(${ja(opt.key)})"
        class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 border transition ${act ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'}">${esc(opt.label)}</button>`;
    }).join('');

  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-sm font-extrabold text-slate-900">Progres &amp; Perbandingan Paket</h3>
          <p class="text-[11px] text-slate-500 mt-0.5">${esc(prev.label)} (${esc(prev.value)}) → ${esc(last.label)} (${esc(last.value)})</p>
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-extrabold border tabular-nums ${deltaCls}">${esc(deltaTxt)}</span>
      </div>
      <div class="flex gap-1.5 overflow-x-auto pb-0.5">${pills}</div>
      <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto block" role="img" aria-label="Grafik progres paket nilai">
        <line x1="${PADL}" y1="${PADT}" x2="${W - PADR}" y2="${PADT}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
        <line x1="${PADL}" y1="${Math.round((PADT + H - PADB) / 2)}" x2="${W - PADR}" y2="${Math.round((PADT + H - PADB) / 2)}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
        <line x1="${PADL}" y1="${H - PADB}" x2="${W - PADR}" y2="${H - PADB}" stroke="#cbd5e1"/>
        <text x="${PADL - 5}" y="${PADT + 4}" text-anchor="end" font-size="9" fill="#64748b">${maxV}</text>
        <text x="${PADL - 5}" y="${Math.round((PADT + H - PADB) / 2) + 3}" text-anchor="end" font-size="9" fill="#64748b">${midV}</text>
        <text x="${PADL - 5}" y="${H - PADB + 3}" text-anchor="end" font-size="9" fill="#64748b">${minV}</text>
        <polyline fill="none" stroke="#15803d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
        ${xy.map(p => {
          const shortLbl = p.label.length > 12 ? p.label.replace(/^Try Out\s+/i, '').slice(0, 12) : p.label;
          return `
            <circle cx="${p.x}" cy="${p.y}" r="4" fill="#ffffff" stroke="#15803d" stroke-width="2.5"/>
            <text x="${p.x}" y="${Math.max(10, p.y - 8)}" text-anchor="middle" font-size="10" font-weight="700" fill="#14532d">${p.value}</text>
            <text x="${p.x}" y="${H - 8}" text-anchor="middle" font-size="9" fill="#475569">${esc(shortLbl)}</text>
          `;
        }).join('')}
      </svg>
    </div>`;
}

function akRenderSingleCard(it) {
  const nilai = Number(it.nilai);
  const kkm = Number(it.kkm || 75);
  const ok = nilai >= kkm;
  const isDig = it.sumber === 'digital';
  return `<div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex items-start gap-3">
    <div class="w-14 h-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}">
      <span class="text-lg font-extrabold leading-none tabular-nums">${esc(it.nilai)}</span>
      <span class="text-[11px] font-bold uppercase mt-1 opacity-75">KKM ${esc(kkm)}</span>
    </div>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-1.5 mb-1">
        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${isDig ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}">${esc(isDig ? 'Ujian Digital' : it.jenis)}</span>
        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${ok ? 'Tuntas' : 'Perlu Bimbingan'}</span>
      </div>
      <div class="text-sm font-bold text-slate-900 leading-snug">${esc(it.judul)}</div>
      <div class="text-[11px] text-slate-500 mt-0.5">${esc(it.mapel)}${it.tanggal ? ` · ${esc(formatTanggalId ? formatTanggalId(it.tanggal) : it.tanggal)}` : ''}</div>
      ${it.catatan ? `<div class="mt-2 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700"><b>Catatan guru:</b> ${esc(it.catatan)}</div>` : ''}
    </div>
  </div>`;
}

function akRenderPaketCard(g) {
  const isOpen = !!AK_STATE.expanded[g.key];
  const allOk = g.tuntas === g.items.length;
  const chips = g.items.map(it => {
    const ok = Number(it.nilai) >= Number(it.kkm || 75);
    return `<span class="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-bold border ${ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'}">
      <span>${esc(akShortMapel(it.mapel))}:</span>
      <span class="tabular-nums">${esc(it.nilai)}</span>
    </span>`;
  }).join('');

  return `<div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <button type="button" onclick="akTogglePaket(${ja(g.key)})" class="w-full text-left p-3.5 hover:bg-slate-50/70 transition">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">Paket · ${g.items.length} mapel</span>
            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${allOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}">Tuntas ${g.tuntas}/${g.items.length}</span>
          </div>
          <div class="text-sm font-extrabold text-slate-900 leading-snug">${esc(g.nama)}</div>
          <div class="text-[11px] text-slate-500 mt-0.5">${g.tanggal ? esc(formatTanggalId ? formatTanggalId(g.tanggal) : g.tanggal) : 'Paket penilaian'} · Jumlah <b>${esc(g.total)}</b> · Rata-rata <b>${esc(g.avg)}</b></div>
        </div>
        <span class="shrink-0 w-7 h-7 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">${isOpen ? '−' : '+'}</span>
      </div>
      <div class="flex flex-wrap gap-1.5 mt-2.5">${chips}</div>
    </button>
    ${isOpen ? `<div class="px-3.5 pb-3.5 pt-2 border-t border-slate-100 bg-slate-50/60 space-y-2">
      ${g.items.map(it => akRenderSingleCard(it)).join('')}
    </div>` : ''}
  </div>`;
}

function renderAkademikView() {
  const listAnak = akDaftarAnak();
  const sid = akActiveId();
  const rec = sid ? AK_STATE.data[sid] : null;
  const rawItems = rec ? rec.item : [];
  const mapelSet = Array.from(new Set(rawItems.map(x => String(x.mapel || '').trim()).filter(Boolean))).sort();
  const jenisSet = Array.from(new Set(rawItems.map(x => String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim()).filter(Boolean))).sort();
  const qNorm = String(AK_STATE.q || '').trim().toLowerCase();

  const items = rawItems.filter(x => {
    const mapel = String(x.mapel || '').trim();
    const jenis = String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim();
    const nilai = Number(x.nilai);
    const kkm = Number(x.kkm || 75);
    const status = nilai >= kkm ? 'tuntas' : 'belum';
    const hay = `${x.judul || ''} ${x.mapel || ''} ${x.paket || ''} ${x.jenis || ''}`.toLowerCase();
    return (!AK_STATE.mapel || mapel === AK_STATE.mapel)
      && (!AK_STATE.jenis || jenis === AK_STATE.jenis)
      && (!AK_STATE.status || status === AK_STATE.status)
      && (!qNorm || hay.indexOf(qNorm) >= 0);
  });
  const filterAktif = !!(AK_STATE.mapel || AK_STATE.jenis || AK_STATE.status || qNorm);
  const displaySid = (rec && rec.serverSid) || sid || '';
  const jamSync = rec && rec.ts ? akFormatJam(rec.ts) : '';

  const showAvg = !!AK_STATE.mapel && items.length > 0;
  const avg = showAvg
    ? akRound1(items.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / items.length)
    : null;
  const tuntas = items.filter(x => Number(x.nilai) >= Number(x.kkm || 75)).length;
  const belumTuntas = items.length - tuntas;

  const groups = akBuildGroups(items);
  const visibleGroups = groups.slice(0, AK_STATE.limit);
  const sisaGroups = Math.max(0, groups.length - visibleGroups.length);

  const progressHtml = (!filterAktif && rawItems.length >= 2) ? akRenderProgressPanel(rawItems) : '';

  const childPills = listAnak.length > 1 ? `
    <div class="flex gap-2 overflow-x-auto pb-1">
      ${listAnak.map(a => {
        const active = a.id_siswa === sid;
        return `<button type="button" onclick="akPilihAnak(${ja(a.id_siswa)})"
          class="px-3.5 py-2 rounded-2xl text-xs font-bold shrink-0 border transition ${active ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'}">
          ${esc(a.nama_siswa)}${a.kelas ? ` <span class="opacity-80">· ${esc(a.kelas)}</span>` : ''}
        </button>`;
      }).join('')}
    </div>` : '';

  const inlineErrorBanner = (AK_STATE.error && rec) ? `
    <div class="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-rose-800">
      <span class="min-w-0">${esc(AK_STATE.error)}</span>
      <button type="button" onclick="akademikLoad(true)" class="shrink-0 font-bold no-underline hover:opacity-80">Coba Lagi</button>
    </div>` : '';

  let bodyHtml = '';
  if (AK_STATE.loading && !rec) {
    bodyHtml = `<div class="space-y-3"><div class="skel h-20 rounded-2xl"></div><div class="skel h-24 rounded-2xl"></div><div class="skel h-24 rounded-2xl"></div></div>`;
  } else if (AK_STATE.error && !rec) {
    bodyHtml = `<div class="bg-white rounded-3xl border border-slate-200 p-6 text-center">
      <div class="text-sm font-bold text-slate-800">Belum bisa memuat nilai</div>
      <div class="text-xs text-slate-500 mt-1">${esc(AK_STATE.error)}</div>
      <button type="button" onclick="akademikLoad(true)" class="mt-3 px-4 py-2 rounded-xl bg-brand-700 text-white text-xs font-bold">Coba Lagi</button>
    </div>`;
  } else if (!items.length) {
    bodyHtml = `<div class="bg-white rounded-3xl border border-slate-200 p-6 text-center ${AK_STATE.loading ? 'opacity-70 transition-opacity' : ''}">
      <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-2.5">${sisIcon('i-chart', 22)}</div>
      <div class="text-sm font-bold text-slate-800">${filterAktif ? 'Tidak ada nilai yang sesuai filter' : 'Belum ada nilai yang diterbitkan'}</div>
      <div class="text-xs text-slate-500 mt-1">${filterAktif ? 'Coba ubah kata kunci atau pilihan filter penilaian.' : 'Nilai ujian digital yang sudah dirilis atau catatan nilai dari guru akan muncul di sini.'}</div>
      ${(!filterAktif && displaySid) ? `<div class="text-[11px] text-slate-400 mt-2">ID siswa: ${esc(displaySid)}</div>` : ''}
      ${filterAktif ? `<button type="button" onclick="akResetFilter()" class="mt-3 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">Hapus filter</button>` : ''}
    </div>`;
  } else {
    bodyHtml = `<div class="space-y-2.5 ${AK_STATE.loading ? 'opacity-70 transition-opacity' : ''}">
      ${visibleGroups.map(g => g.type === 'paket' ? akRenderPaketCard(g) : akRenderSingleCard(g.item)).join('')}
      ${sisaGroups > 0 ? `<button type="button" onclick="akLoadMore()" class="w-full py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-brand-700 hover:bg-brand-50 transition">
        Tampilkan ${Math.min(10, sisaGroups)} berikutnya (sisa ${sisaGroups})
      </button>` : ''}
    </div>`;
  }

  return `
    <div class="space-y-3.5">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-3 min-w-0">
            ${sisBackBtn('akademik')}
            <div class="min-w-0">
              <h2 class="text-base font-extrabold text-slate-900">Akademik</h2>
              <p class="text-xs text-slate-500 mt-0.5">Nilai ujian digital &amp; penilaian yang diterbitkan guru${jamSync ? ` · Disinkron ${esc(jamSync)}` : ''}</p>
            </div>
          </div>
          <button type="button" onclick="akademikLoad(true)" ${AK_STATE.loading ? 'disabled aria-busy="true"' : ''}
            class="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition disabled:opacity-60 disabled:cursor-wait">
            ${AK_STATE.loading ? '<span class="inline-block w-3.5 h-3.5 rounded-full border-2 border-brand-700 border-t-transparent animate-spin" aria-hidden="true"></span><span>Memuat…</span>' : '<span>Muat ulang</span>'}
          </button>
        </div>
        ${childPills ? `<div class="mt-3">${childPills}</div>` : ''}
        ${rawItems.length ? `
        <div class="grid grid-cols-3 gap-2 mt-3">
          <div class="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Penilaian</div>
            <div class="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">${items.length}</div>
          </div>
          ${showAvg ? `
          <div class="rounded-2xl bg-emerald-50 border border-emerald-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-emerald-700 uppercase truncate">Rata-rata</div>
            <div class="text-base font-extrabold text-emerald-900 mt-0.5 tabular-nums">${avg}</div>
          </div>` : `
          <div class="rounded-2xl ${belumTuntas ? 'bg-amber-50 border-amber-100' : 'bg-emerald-50 border-emerald-100'} border p-2.5 text-center">
            <div class="text-[11px] font-bold ${belumTuntas ? 'text-amber-700' : 'text-emerald-700'} uppercase">Bimbingan</div>
            <div class="text-base font-extrabold ${belumTuntas ? 'text-amber-900' : 'text-emerald-900'} mt-0.5 tabular-nums">${belumTuntas}</div>
          </div>`}
          <div class="rounded-2xl bg-sky-50 border border-sky-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-sky-700 uppercase">Tuntas</div>
            <div class="text-base font-extrabold text-sky-900 mt-0.5 tabular-nums">${tuntas}/${items.length}</div>
          </div>
        </div>` : ''}
        ${rawItems.length > 1 ? `
        <div class="mt-3 space-y-2">
          <input type="search" value="${esc(AK_STATE.q)}" oninput="akCari(this.value)" placeholder="Cari judul, mapel, atau nama paket…"
            aria-label="Cari penilaian" class="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white placeholder:text-slate-400">
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            ${mapelSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Mapel</span>
              <select aria-label="Filter mata pelajaran" onchange="akPilihMapel(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                ${mapelSet.map(m => `<option value="${esc(m)}" ${AK_STATE.mapel === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </label>` : ''}
            ${jenisSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Jenis</span>
              <select aria-label="Filter jenis penilaian" onchange="akPilihJenis(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                ${jenisSet.map(j => `<option value="${esc(j)}" ${AK_STATE.jenis === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}
              </select>
            </label>` : ''}
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Status</span>
              <select aria-label="Filter status ketuntasan" onchange="akPilihStatus(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-semibold bg-white">
                <option value="">Semua</option>
                <option value="tuntas" ${AK_STATE.status === 'tuntas' ? 'selected' : ''}>Tuntas</option>
                <option value="belum" ${AK_STATE.status === 'belum' ? 'selected' : ''}>Belum Tuntas</option>
              </select>
            </label>
          </div>
          ${filterAktif ? `
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Menampilkan ${items.length} dari ${rawItems.length} penilaian</span>
            <button type="button" onclick="akResetFilter()" class="text-[11px] font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Hapus filter</button>
          </div>` : ''}
        </div>` : ''}
      </div>
      ${inlineErrorBanner}
      ${progressHtml}
      ${bodyHtml}
    </div>`;
}
