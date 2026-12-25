/* ============================================================================
 *  22-akademik.js — Menu Akademik (Siswa & Orang Tua / Wali)
 *  Menampilkan gabungan nilai Ujian Digital (yang sudah dirilis) dan nilai
 *  manual dari guru (yang berstatus TERBIT / Tampil ke Ortu).
 *  Nilai manual berstatus PRIBADI tidak pernah dikirim oleh server.
 * ========================================================================== */
const AK_STATE = {
  loading: false,
  error: '',
  anakId: '',
  mapel: '',
  jenis: '',
  status: '',
  data: {} // id_siswa -> { item: [], digital: [], manual: [], ts }
};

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
    if (AppState.activeTab === 'akademik') renderApp();
    return;
  }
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
      AK_STATE.data[sid] = {
        item: Array.isArray(res.item) ? res.item : [],
        ts: Date.now()
      };
      AK_STATE.error = '';
    } else {
      AK_STATE.error = (res && res.message) || 'Belum dapat memuat nilai akademik.';
    }
  } catch (e) {
    AK_STATE.error = 'Koneksi ke server nilai bermasalah. Coba muat ulang.';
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
  akademikLoad(false);
}

function akPilihMapel(m) {
  AK_STATE.mapel = m || '';
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihJenis(j) {
  AK_STATE.jenis = j || '';
  if (AppState.activeTab === 'akademik') renderApp();
}

function akPilihStatus(s) {
  AK_STATE.status = s || '';
  if (AppState.activeTab === 'akademik') renderApp();
}

function akResetFilter() {
  AK_STATE.mapel = '';
  AK_STATE.jenis = '';
  AK_STATE.status = '';
  if (AppState.activeTab === 'akademik') renderApp();
}

function renderAkademikView() {
  const listAnak = akDaftarAnak();
  const sid = akActiveId();
  const rec = sid ? AK_STATE.data[sid] : null;
  const rawItems = rec ? rec.item : [];
  const mapelSet = Array.from(new Set(rawItems.map(x => String(x.mapel || '').trim()).filter(Boolean))).sort();
  const jenisSet = Array.from(new Set(rawItems.map(x => String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim()).filter(Boolean))).sort();
  const items = rawItems.filter(x => {
    const mapel = String(x.mapel || '').trim();
    const jenis = String(x.jenis || (x.sumber === 'digital' ? 'Digital' : '')).trim();
    const nilai = Number(x.nilai);
    const kkm = Number(x.kkm || 75);
    const status = nilai >= kkm ? 'tuntas' : 'belum';
    return (!AK_STATE.mapel || mapel === AK_STATE.mapel)
      && (!AK_STATE.jenis || jenis === AK_STATE.jenis)
      && (!AK_STATE.status || status === AK_STATE.status);
  });
  const filterAktif = !!(AK_STATE.mapel || AK_STATE.jenis || AK_STATE.status);

  const avg = items.length
    ? Math.round((items.reduce((s, x) => s + (Number(x.nilai) || 0), 0) / items.length) * 10) / 10
    : null;
  const tuntas = items.filter(x => Number(x.nilai) >= Number(x.kkm || 75)).length;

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
    bodyHtml = `<div class="bg-white rounded-3xl border border-slate-200 p-6 text-center">
      <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center mx-auto mb-2.5">${sisIcon('i-chart', 22)}</div>
      <div class="text-sm font-bold text-slate-800">${filterAktif ? 'Tidak ada nilai yang sesuai filter' : 'Belum ada nilai yang diterbitkan'}</div>
      <div class="text-xs text-slate-500 mt-1">${filterAktif ? 'Coba ubah pilihan mata pelajaran, jenis, atau status penilaian.' : 'Nilai ujian digital yang sudah dirilis atau catatan nilai dari guru akan muncul di sini.'}</div>
      ${filterAktif ? `<button type="button" onclick="akResetFilter()" class="mt-3 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">Hapus filter</button>` : ''}
    </div>`;
  } else {
    bodyHtml = `<div class="space-y-2.5">
      ${items.map(it => {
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
      }).join('')}
    </div>`;
  }

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h2 class="text-base font-extrabold text-slate-900">Akademik</h2>
            <p class="text-xs text-slate-500 mt-0.5">Nilai ujian digital &amp; penilaian yang diterbitkan guru</p>
          </div>
          <button type="button" onclick="akademikLoad(true)" class="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition">Muat ulang</button>
        </div>
        ${childPills ? `<div class="mt-3">${childPills}</div>` : ''}
        ${rawItems.length ? `
        <div class="grid grid-cols-3 gap-2 mt-3">
          <div class="rounded-2xl bg-slate-50 border border-slate-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Penilaian</div>
            <div class="text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">${items.length}</div>
          </div>
          <div class="rounded-2xl bg-emerald-50 border border-emerald-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-emerald-700 uppercase">Rata-rata</div>
            <div class="text-base font-extrabold text-emerald-900 mt-0.5 tabular-nums">${avg === null ? '-' : avg}</div>
          </div>
          <div class="rounded-2xl bg-sky-50 border border-sky-100 p-2.5 text-center">
            <div class="text-[11px] font-bold text-sky-700 uppercase">Tuntas</div>
            <div class="text-base font-extrabold text-sky-900 mt-0.5 tabular-nums">${tuntas}/${items.length}</div>
          </div>
        </div>` : ''}
        ${(mapelSet.length > 1 || jenisSet.length > 1 || rawItems.length > 1) ? `
        <div class="mt-3 space-y-2.5">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            ${mapelSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Mata Pelajaran</span>
              <select aria-label="Filter mata pelajaran" onchange="akPilihMapel(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold bg-white">
                <option value="">Semua Mata Pelajaran</option>
                ${mapelSet.map(m => `<option value="${esc(m)}" ${AK_STATE.mapel === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </label>` : ''}
            ${jenisSet.length > 1 ? `
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Jenis Penilaian</span>
              <select aria-label="Filter jenis penilaian" onchange="akPilihJenis(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold bg-white">
                <option value="">Semua Jenis</option>
                ${jenisSet.map(j => `<option value="${esc(j)}" ${AK_STATE.jenis === j ? 'selected' : ''}>${esc(j)}</option>`).join('')}
              </select>
            </label>` : ''}
            <label class="block min-w-0">
              <span class="block text-[11px] font-bold text-slate-500 mb-1">Status Ketuntasan</span>
              <select aria-label="Filter status ketuntasan" onchange="akPilihStatus(this.value)" class="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold bg-white">
                <option value="">Semua Status</option>
                <option value="tuntas" ${AK_STATE.status === 'tuntas' ? 'selected' : ''}>Tuntas</option>
                <option value="belum" ${AK_STATE.status === 'belum' ? 'selected' : ''}>Belum Tuntas</option>
              </select>
            </label>
          </div>
          ${filterAktif ? `
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500">Menampilkan ${items.length} dari ${rawItems.length} penilaian</span>
            <button type="button" onclick="akResetFilter()" class="text-[11px] font-bold text-brand-700 hover:underline">Hapus filter</button>
          </div>` : ''}
        </div>` : ''}
      </div>
      ${bodyHtml}
    </div>`;
}
