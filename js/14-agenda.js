'use strict';

/* ======================= AGENDA ======================= */
const AGENDA_META = {
  Kegiatan: { cls: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500', icon: 'ph-flag' },
  Ujian:    { cls: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', icon: 'ph-pencil-line' },
  'Ulangan Harian': { cls: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', icon: 'ph-pencil-simple-line' },
  Rapat:    { cls: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500', icon: 'ph-users-three' },
  Lomba:    { cls: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500', icon: 'ph-trophy' },
  Rapor:    { cls: 'bg-teal-50 text-teal-700 border-teal-200', dot: 'bg-teal-500', icon: 'ph-notebook' },
  Libur:    { cls: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500', icon: 'ph-sun-horizon' },
  Lainnya:  { cls: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400', icon: 'ph-dots-three-circle' }
};
const agMeta = (k) => AGENDA_META[k] || AGENDA_META.Lainnya;
const AGENDA_KATEGORI = ['Kegiatan', 'Ujian', 'Ulangan Harian', 'Rapat', 'Lomba', 'Rapor', 'Libur', 'Lainnya'];

const agKelas = (a) => String(a.target_kelas || '').split(',').map(x => x.trim()).filter(Boolean).join(', ');
function agJam(a) { return a.jam_mulai ? `${a.jam_mulai}${a.jam_selesai ? '–' + a.jam_selesai : ''} WIB` : ''; }
function agRentang(a) {
  return a.tanggal_selesai && a.tanggal_selesai !== a.tanggal_mulai
    ? `${formatTanggalId(a.tanggal_mulai)} – ${formatTanggalId(a.tanggal_selesai)}` : formatTanggalId(a.tanggal_mulai);
}
function agLabelHari(a, today) {
  if (today < a.tanggal_mulai) { const d = isoDiff(today, a.tanggal_mulai); return d === 1 ? 'Besok' : `${d} hari lagi`; }
  if (today <= a.tanggal_selesai) return a.tanggal_mulai === a.tanggal_selesai ? 'Hari ini' : 'Berlangsung';
  return 'Selesai';
}
function findAgenda(id) {
  const pools = [(AppState.agendaData && AppState.agendaData.items) || [], (AppState.beranda && AppState.beranda.agenda_terdekat) || []];
  for (const p of pools) { const a = p.find(x => x.id_agenda === id); if (a) return a; }
  const mAuto = String(id || '').match(/^auto-(?:kamis-pon|ahad-pahing|korpri|pgri)-(\d{4}-\d{2}-\d{2})$/);
  if (mAuto) {
    const iso = mAuto[1];
    if (typeof getAgendaPasaran === 'function') {
      const a1 = getAgendaPasaran(iso);
      if (a1 && a1.id_agenda === id) return a1;
    }
    if (typeof getAgendaSeragamTanggal === 'function') {
      const a2 = getAgendaSeragamTanggal(iso);
      if (a2 && a2.id_agenda === id) return a2;
    }
  }
  return null;
}

/* Admin mengelola semua agenda; guru hanya agenda kelasnya (hak ubah/hapus per item: a.milik_saya). */
const isAgendaPengelola = () => !!(AppState.user && (AppState.user.peran === 'admin' || AppState.user.peran === 'guru'));

/* Agenda dimuat SATU TAHUN AJARAN (Juli–Juni) sekali jalan; pindah bulan murni lokal (tanpa loading). */
const agTahunKey = bulan => { const [y, m] = bulan.split('-').map(Number); return String(m >= 7 ? y : y - 1); };
const agTahunRentang = bulan => { const t = Number(agTahunKey(bulan)); return { dari: `${t}-07-01`, sampai: `${t + 1}-06-30` }; };
const agKelolaAktif = () => !!(AppState.agendaKelola && isAgendaPengelola());
function agPakai(bulan) {
  const d = AppState.agendaData;
  return d && d.tahun === agTahunKey(bulan) && !!d.kelola === agKelolaAktif() ? d : null;
}

async function loadAgenda(silent = false) {
  if (!AppState.token) return null;
  const bulan = AppState.agendaBulan, kel = agKelolaAktif(), tahun = agTahunKey(bulan), r = agTahunRentang(bulan);
  const ada = agPakai(bulan);
  const res = await ApiClient.post('get_agenda', { dari: r.dari, sampai: r.sampai, kelola: kel, since: (ada && ada.v) || '' });
  if (agTahunKey(AppState.agendaBulan) !== tahun || kel !== agKelolaAktif()) return res;   // pengguna sudah pindah tahun ajaran / mode
  if (res && res.ok && res.notModified && ada) {
    AppState.loadErr.agenda = false;
    if (!silent && AppState.activeTab === 'agenda') renderApp();
  } else if (res && res.ok) {
    res.tahun = tahun; res.kelola = kel;
    AppState.agendaData = res; AppState.loadErr.agenda = false;
    if (tahun === agTahunKey(currentMonthIso()) && !kel) CacheStore.set('agenda', res);
    if ((!silent || !ada) && AppState.activeTab === 'agenda') renderApp();
  } else if (!ada) {
    AppState.loadErr.agenda = true;
    if (AppState.activeTab === 'agenda') renderApp();
  }
  return res;
}

function agendaPatch() {
  const el = document.getElementById('sis-agenda-body');
  if (el && AppState.activeTab === 'agenda') el.innerHTML = renderAgendaBodyHtml();
  else renderApp();
}
function agendaGeser(n) {
  AppState.agendaBulan = n === 0 ? currentMonthIso() : bulanGeser(AppState.agendaBulan, n);
  AppState.agendaSel = '';
  const ada = agPakai(AppState.agendaBulan);
  if (!ada) { AppState.agendaData = null; AppState.loadErr.agenda = false; }
  agendaPatch();
  if (!ada) loadAgenda(false);
}
function agendaPilih(iso) { AppState.agendaSel = iso; agendaPatch(); }
function agendaKategoriSet(k) { AppState.agendaKategori = AppState.agendaKategori === k ? '' : k; agendaPatch(); }
function agendaToggleKelola() { AppState.agendaKelola = !AppState.agendaKelola; AppState.agendaData = null; agendaPatch(); loadAgenda(false); }

function agendaKartu(a, today, opsi = {}) {
  const m = agMeta(a.kategori);
  const lbl = agLabelHari(a, today);
  const jam = agJam(a);
  const multiDay = a.tanggal_selesai && a.tanggal_selesai !== a.tanggal_mulai;
  const clsWrap = opsi.flat
    ? 'sis-list-row items-center gap-3'
    : `w-full text-left flex items-stretch gap-3 p-3 rounded-2xl border ${a.tampil ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50'} hover:border-brand-300 transition`;
  return `
    <button type="button" onclick="openAgendaDetail(${ja(a.id_agenda)})" class="${clsWrap}">
      <div class="w-11 shrink-0 rounded-xl border ${m.cls} flex flex-col items-center justify-center py-1.5">
        <span class="text-base font-extrabold leading-none">${esc(String(Number(a.tanggal_mulai.slice(8, 10))))}</span>
        <span class="text-[10px] font-bold uppercase mt-0.5">${esc(BULAN_PENDEK[Number(a.tanggal_mulai.slice(5, 7)) - 1])}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-2">
          <div class="text-sm font-bold text-slate-900 leading-snug line-clamp-2">${esc(a.judul)}</div>
          ${opsi.tanpaLabel || lbl === 'Selesai' ? '' : `<span class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${lbl === 'Hari ini' || lbl === 'Berlangsung' ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600'}">${esc(lbl)}</span>`}
        </div>
        <div class="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          ${(!opsi.flat || multiDay) ? `<span class="inline-flex items-center gap-1"><i class="ph ph-calendar-blank"></i>${esc(agRentang(a))}</span>` : ''}
          ${jam ? `<span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(jam)}</span>` : ''}
          ${a.tempat ? `<span class="inline-flex items-center gap-1"><i class="ph ph-map-pin"></i>${esc(a.tempat)}</span>` : ''}
          ${opsi.flat ? `<span class="font-semibold text-slate-600">${esc(a.kategori)}</span>` : ''}
          ${a.target_kelas && !['SEMUA','ALL'].includes(String(a.target_kelas).toUpperCase()) ? `<span class="font-semibold text-slate-500">· Kls ${esc(agKelas(a))}</span>` : ''}
          ${a.tampil ? '' : '<span class="font-bold text-slate-500">· Disembunyikan</span>'}
        </div>
        ${opsi.flat ? '' : `<div class="mt-1.5 flex flex-wrap items-center gap-1.5"><span class="text-[11px] font-bold px-2 py-0.5 rounded-full border ${m.cls}">${esc(a.kategori)}</span></div>`}
      </div>
    </button>`;
}

/** Kartu "Agenda Berikutnya" di beranda (deduplikasi judul berurutan; agenda libur tetap tampil 1 kartu). */
function renderAgendaTerdekat() {
  const raw = (AppState.beranda && AppState.beranda.agenda_terdekat) || [];
  const today = hariIniServer();

  // Gabungkan entri dengan judul & kategori sama (mis. Libur 21, 22, 23 Des)
  const seen = new Map();
  const uniq = [];
  for (const a of raw) {
    const j = String(a.judul || '').trim();
    if (!j) continue;
    const key = j.toLowerCase() + '|' + String(a.kategori || '');
    if (seen.has(key)) {
      const prev = seen.get(key);
      if (a.tanggal_mulai && a.tanggal_mulai < prev.tanggal_mulai) prev.tanggal_mulai = a.tanggal_mulai;
      if (a.tanggal_selesai && a.tanggal_selesai > prev.tanggal_selesai) prev.tanggal_selesai = a.tanggal_selesai;
    } else {
      const copy = Object.assign({}, a);
      seen.set(key, copy);
      uniq.push(copy);
    }
  }
  const tampil = uniq.slice(0, 2);
  const pesanKosong = 'Belum ada agenda terdekat.';
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-1">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-cal', 18)}</span><span>Agenda Berikutnya</span></h3>
        <button type="button" onclick="switchTab('agenda')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Lihat Semua →</button>
      </div>
      ${tampil.length
        ? `<div class="sis-list-card">${tampil.map(a => agendaKartu(a, today, { flat: true })).join('')}</div>`
        : `<div class="sis-list-card flex items-center gap-2.5 px-4 py-3 text-xs text-slate-500">
            <i class="ph ph-calendar-blank text-slate-400 text-base shrink-0"></i>
            <span class="truncate">${pesanKosong}</span>
          </div>`}
    </section>`;
}

function renderLiburBanner() {
  const l = AppState.beranda && AppState.beranda.libur_hari_ini;
  if (!l) return '';
  return `
    <div class="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-center gap-3">
      <div class="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0"><i class="ph-fill ph-sun-horizon text-xl"></i></div>
      <div class="min-w-0"><div class="text-sm font-bold text-rose-900">Hari ini libur</div><div class="text-xs text-rose-800 line-clamp-2">${esc(l)}</div></div>
    </div>`;
}

function renderAgendaBodyHtml() {
  const bulan = AppState.agendaBulan;
  const [y, m] = bulan.split('-').map(Number);
  const d = agPakai(bulan);
  const today = hariIniServer();
  const adm = isAgendaPengelola();
  const kat = AppState.agendaKategori;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const awalBln = `${bulan}-01`, akhirBln = `${bulan}-${String(dim).padStart(2, '0')}`;
  const allSheetMonth = d ? d.items.filter(a => a.tanggal_mulai <= akhirBln && a.tanggal_selesai >= awalBln) : [];
  const autoPasaran = [];
  for (let day = 1; day <= dim; day++) {
    const iso = `${bulan}-${String(day).padStart(2, '0')}`;
    const evAuto = typeof getAgendaPasaran === 'function' ? getAgendaPasaran(iso) : null;
    if (evAuto && (!kat || evAuto.kategori === kat)) autoPasaran.push(evAuto);
    const isLiburTgl = allSheetMonth.some(s => s.kategori === 'Libur' && s.tanggal_mulai <= iso && s.tanggal_selesai >= iso);
    if (!isLiburTgl && typeof getAgendaSeragamTanggal === 'function') {
      const evSer = getAgendaSeragamTanggal(iso);
      if (evSer && (!kat || evSer.kategori === kat)) autoPasaran.push(evSer);
    }
  }
  const sheetItems = allSheetMonth.filter(a => !kat || a.kategori === kat);
  const items = sheetItems.concat(autoPasaran.filter(a => !sheetItems.some(s => {
    if (!(s.tanggal_mulai <= a.tanggal_mulai && s.tanggal_selesai >= a.tanggal_mulai)) return false;
    if (a.id_agenda.startsWith('auto-kamis-pon-')) return /pakaian adat|kebaya|kamis pon/i.test(s.judul || '');
    if (a.id_agenda.startsWith('auto-korpri-')) return /korpri/i.test(s.judul || '');
    if (a.id_agenda.startsWith('auto-pgri-')) return /pgri/i.test(s.judul || '');
    return /pengajian|ahad pahing/i.test(s.judul || '');
  })));
  const startDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const sel = AppState.agendaSel && AppState.agendaSel.startsWith(bulan) ? AppState.agendaSel : (today.startsWith(bulan) ? today : `${bulan}-01`);
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<div></div>');
  for (let day = 1; day <= dim; day++) {
    const iso = `${bulan}-${String(day).padStart(2, '0')}`;
    const ev = items.filter(a => a.tanggal_mulai <= iso && a.tanggal_selesai >= iso);
    const libur = ev.some(a => a.kategori === 'Libur');
    const dow = (startDow + day - 1) % 7;
    const isSel = iso === sel, isToday = iso === today;
    const dots = Array.from(new Set(ev.map(a => a.kategori))).slice(0, 3).map(k => `<i class="w-2 h-2 rounded-full ${isSel ? 'bg-white' : agMeta(k).dot}"></i>`).join('');
    cells.push(`
      <button type="button" onclick="agendaPilih('${iso}')" data-nobusy aria-label="${esc(formatTanggalId(iso))}${ev.length ? ', ' + ev.length + ' agenda' : ''}"
        class="h-11 sm:h-14 rounded-xl flex flex-col items-center justify-center gap-0.5 text-sm font-bold transition ${isSel ? 'bg-brand-700 text-white' : libur ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' : dow === 6 ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-800 hover:bg-slate-100'} ${isToday && !isSel ? 'ring-2 ring-brand-600' : ''}">
        <span>${day}</span><span class="flex gap-0.5 h-2">${dots}</span>
      </button>`);
  }
  const hariTerpilih = items.filter(a => a.tanggal_mulai <= sel && a.tanggal_selesai >= sel);

  return `
    <div class="sis-ag-split">
      <div class="bg-white rounded-3xl border border-slate-200 p-3 sm:p-4 shadow-sm">
        <div class="flex items-center justify-between mb-2.5">
          <button type="button" onclick="agendaGeser(-1)" data-nobusy aria-label="Bulan sebelumnya" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
          <button type="button" onclick="agendaGeser(0)" data-nobusy class="text-sm font-extrabold text-slate-900 px-3 py-1.5 rounded-xl hover:bg-slate-100">${esc(BULAN_PANJANG[m - 1])} ${y}</button>
          <button type="button" onclick="agendaGeser(1)" data-nobusy aria-label="Bulan berikutnya" class="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button>
        </div>
        <div class="grid grid-cols-7 gap-1 text-center text-[11px] sm:text-[11px] font-bold text-slate-400 mb-1">
          ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(h => `<div>${h}</div>`).join('')}
        </div>
        ${!d && AppState.loadErr.agenda
          ? Skel.fail('agendaGeser(0)', 'Agenda belum dapat dimuat.')
          : `<div class="grid grid-cols-7 gap-1"${d ? '' : ' aria-busy="true"'}>${cells.join('')}</div>`}
      </div>

      <section class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <h3 class="text-sm font-bold text-slate-900 mb-2.5">${esc(namaHariIni(sel))}, ${esc(formatTanggalId(sel))}</h3>
        ${!d ? (AppState.loadErr.agenda ? '' : `<div class="space-y-2" role="status" aria-label="Memuat agenda"><div class="skel h-16 rounded-2xl"></div></div>`)
          : (hariTerpilih.length ? `<div class="space-y-2">${hariTerpilih.map(a => agendaKartu(a, today, { tanpaLabel: true })).join('')}</div>` : '<div class="text-xs text-slate-500 py-6 text-center">Tidak ada agenda pada tanggal ini.</div>')}
      </section>
    </div>

    <div class="flex items-center">
      <label class="sis-filter-wrap">
        <span class="w-2 h-2 rounded-full ${kat ? agMeta(kat).dot : 'bg-slate-400'} mr-2 shrink-0"></span>
        <span class="sis-filter-label">Kategori:</span>
        <select aria-label="Filter kategori agenda" class="sis-filter-select"
          onchange="agendaKategoriSet(this.value)">
          <option value="" ${!kat ? 'selected' : ''}>Semua</option>
          ${AGENDA_KATEGORI.map(k => `<option value="${esc(k)}" ${kat === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
        </select>
        <i class="ph-bold ph-caret-down sis-filter-caret"></i>
      </label>
    </div>

    ${d ? `
    <section class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
      <div class="flex flex-wrap items-center justify-between mb-2.5 gap-2">
        <h3 class="text-sm font-bold text-slate-900">Semua agenda ${esc(BULAN_PANJANG[m - 1])} <span class="text-slate-400 font-semibold">(${agendaGroupBerurutan(items).length})</span></h3>
        ${adm ? `<button type="button" onclick="agendaToggleKelola()" data-nobusy class="text-[11px] font-bold ${AppState.agendaKelola ? 'text-brand-700' : 'text-slate-500'} no-underline hover:opacity-80 transition-opacity">${AppState.agendaKelola ? '✓ ' : ''}Tampilkan yang disembunyikan</button>` : ''}
      </div>
      ${items.length ? `<div class="divide-y divide-slate-100 -mx-4">${agendaGroupBerurutan(items).map(a => agendaKartu(a, today, { flat: true })).join('')}</div>` : '<div class="text-xs text-slate-500 py-3 text-center">Belum ada agenda bulan ini.</div>'}
      ${d.total > d.items.length ? `<div class="text-[11px] text-slate-500 mt-2 text-center">Tidak semua agenda tahun ajaran termuat (${d.items.length} dari ${d.total}).</div>` : ''}
    </section>` : ''}`;
}

function renderAgendaView() {
  const adm = isAgendaPengelola();
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('agenda')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Agenda Sekolah</h2>
            <p class="text-xs text-slate-500">${adm && !isAdminUser() ? 'Kegiatan, ulangan harian, dan jadwal penting untuk kelas Anda.' : 'Kegiatan, ujian, rapat, lomba, dan hari libur sekolah.'}</p>
          </div>
        </div>
        ${adm ? `<button type="button" onclick="openAgendaForm()" class="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-plus"></i><span>Tambah</span></button>` : ''}
      </div>
      <div id="sis-agenda-body" class="space-y-4">
        ${renderAgendaBodyHtml()}
      </div>
    </div>`;
}

function openAgendaDetail(id) {
  const a = findAgenda(id);
  if (!a) return;
  const m = agMeta(a.kategori), jam = agJam(a), adm = isAgendaPengelola() && !!a.milik_saya;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${m.cls}"><i class="ph-fill ${m.icon}"></i>${esc(a.kategori)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-2 break-words">${esc(a.judul)}</h3>
        </div>
        <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 space-y-2.5 text-sm text-slate-700">
        <div class="flex items-start gap-2.5"><i class="ph-fill ph-calendar-blank text-brand-700 mt-0.5"></i><span>${esc(agRentang(a))}</span></div>
        ${jam ? `<div class="flex items-start gap-2.5"><i class="ph-fill ph-clock text-brand-700 mt-0.5"></i><span>${esc(jam)}</span></div>` : ''}
        ${a.tempat ? `<div class="flex items-start gap-2.5"><i class="ph-fill ph-map-pin text-brand-700 mt-0.5"></i><span>${esc(a.tempat)}</span></div>` : ''}
        <div class="flex items-start gap-2.5"><i class="ph-fill ph-users-three text-brand-700 mt-0.5"></i><span>${a.target_kelas && !['SEMUA','ALL'].includes(String(a.target_kelas).toUpperCase()) ? 'Kelas ' + esc(agKelas(a)) : 'Seluruh sekolah'}</span></div>
      </div>
      ${a.keterangan ? `<p class="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">${esc(a.keterangan)}</p>` : ''}
      <div class="flex justify-end gap-2 pt-5">
        ${adm ? `<button type="button" onclick="agendaHapus(${ja(a.id_agenda)})" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-rose-50 text-rose-700 border border-rose-200">Hapus</button>
        <button type="button" onclick="closeModal(); openAgendaForm(${ja(a.id_agenda)})" class="px-4 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Ubah</button>`
        : `<button type="button" onclick="closeModal()" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Tutup</button>`}
      </div>
    </div>`, 'max-w-md');
}

function agendaHapus(id) {
  closeModal();
  openConfirmModal({
    title: 'Hapus agenda?', message: 'Agenda akan dihapus permanen dari kalender sekolah.', confirmLabel: 'Ya, Hapus', danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_agenda', { id_agenda: id });
      if (res && res.ok) { showToast('Agenda dihapus.', 'success'); loadAgenda(false); refreshBeranda(true); }
      else { showToast((res && res.message) || 'Gagal menghapus agenda.', 'error'); throw new Error('gagal'); }
    }
  });
}

function jamSelect(name, val) {
  const [h, mi] = /^\d{2}:\d{2}$/.test(val || '') ? val.split(':') : ['', ''];
  const hs = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const ms = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
  if (mi && !ms.includes(mi)) { ms.push(mi); ms.sort(); }
  const opt = (arr, cur) => `<option value="">--</option>` + arr.map(x => `<option value="${x}" ${x === cur ? 'selected' : ''}>${x}</option>`).join('');
  return `<div class="flex items-center gap-1.5">
    <select name="${name}_h" aria-label="Jam" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${opt(hs, h)}</select>
    <span class="font-bold text-slate-400">:</span>
    <select name="${name}_m" aria-label="Menit" class="flex-1 min-w-0 px-2.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${opt(ms, mi)}</select>
  </div>`;
}

/* Chip kelas (centang banyak). Admin punya chip "Seluruh sekolah" yang saling meniadakan dengan chip kelas. */
function agendaKelasChips(classes, cur) {
  const target = cur ? String(cur.target_kelas || 'SEMUA').toUpperCase() : '';
  const dipilih = target ? target.split(',').map(x => x.trim()).filter(Boolean) : [];
  const semua = dipilih.includes('SEMUA') || dipilih.includes('ALL') || (!cur && isAdminUser());
  const kls = classes.filter(k => k !== 'SEMUA');
  const awal = !cur && !isAdminUser() && kls.length === 1 ? [kls[0]] : dipilih;
  const daftar = kls.slice(); awal.forEach(k => { if (k !== 'SEMUA' && k !== 'ALL' && !daftar.includes(k)) daftar.push(k); });
  const chip = (val, label, on, grup) => `<label class="cursor-pointer select-none"><input type="checkbox" name="${grup}" value="${esc(val)}" ${on ? 'checked' : ''} onchange="agendaKelasToggle(this)" class="sr-only peer" />
    <span class="inline-flex items-center justify-center min-h-[36px] min-w-[44px] px-3 rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-600 transition peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500">${esc(label)}</span></label>`;
  return (isAdminUser() ? chip('SEMUA', 'Seluruh sekolah', semua, 'kelas_semua') : '') +
    daftar.map(k => chip(k, k, !semua && awal.includes(k), 'kelas_pilih')).join('');
}
function agendaKelasToggle(el) {
  const box = document.getElementById('ag-kelas'); if (!box) return;
  if (el.name === 'kelas_semua' && el.checked) box.querySelectorAll('input[name=kelas_pilih]').forEach(i => { i.checked = false; });
  if (el.name === 'kelas_pilih' && el.checked) box.querySelectorAll('input[name=kelas_semua]').forEach(i => { i.checked = false; });
}
function agendaKelasNilai() {
  const box = document.getElementById('ag-kelas'); if (!box) return '';
  if (box.querySelector('input[name=kelas_semua]:checked')) return 'SEMUA';
  return [...box.querySelectorAll('input[name=kelas_pilih]:checked')].map(i => i.value).join(',');
}

function openAgendaForm(id) {
  const cur = id ? findAgenda(id) : null;
  if (id && !cur) return;
  const classes = isAdminUser() ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  const v = (k) => esc(cur ? cur[k] || '' : '');
  const mulai = cur ? cur.tanggal_mulai : (AppState.agendaSel || hariIniServer());
  const selesai = cur && cur.tanggal_selesai !== cur.tanggal_mulai ? cur.tanggal_selesai : '';
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      ${modalHeader(`${cur ? 'Ubah Agenda' : 'Tambah Agenda'}`)}
      <form id="form-agenda" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul</label>
          <input type="text" name="judul" required minlength="3" maxlength="150" value="${v('judul')}" placeholder="Contoh: Penilaian Akhir Semester" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
          <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${AGENDA_KATEGORI.map(k => `<option value="${k}" ${(cur ? cur.kategori : 'Kegiatan') === k ? 'selected' : ''}>${k}</option>`).join('')}</select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk kelas <span class="font-normal text-slate-400">(boleh lebih dari satu)</span></label>
          <div id="ag-kelas" class="flex flex-wrap gap-1.5">${agendaKelasChips(classes, cur)}</div>
          ${isAdminUser() ? '' : '<p class="text-[11px] text-slate-500 mt-1.5">Agenda hanya tampil bagi orang tua dan siswa kelas yang dipilih.</p>'}
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Mulai</label>
            <input type="date" name="tanggal_mulai" required value="${esc(mulai)}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Selesai <span class="font-normal text-slate-400">(opsional)</span></label>
            <input type="date" name="tanggal_selesai" value="${esc(selesai)}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold text-slate-700 mb-1">Jam Mulai</label>${jamSelect('jam_mulai', cur ? cur.jam_mulai : '')}</div>
          <div><label class="block text-xs font-semibold text-slate-700 mb-1">Jam Selesai</label>${jamSelect('jam_selesai', cur ? cur.jam_selesai : '')}</div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tempat <span class="font-normal text-slate-400">(opsional)</span></label>
          <input type="text" name="tempat" maxlength="100" value="${v('tempat')}" placeholder="Contoh: Aula sekolah" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan <span class="font-normal text-slate-400">(opsional)</span></label>
          <textarea name="keterangan" rows="3" maxlength="1000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${v('keterangan')}</textarea>
        </div>
        ${cur
          ? `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="tampil" ${cur.tampil ? 'checked' : ''} class="rounded text-brand-700" /><span>Tampilkan ke orang tua & guru</span></label>`
          : `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="kirim_notif" class="rounded text-brand-700" /><span>Kirim notifikasi ke orang tua</span></label>`}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-agenda" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${cur ? 'Simpan Perubahan' : 'Simpan Agenda'}</button>
        </div>
      </form>
    </div>`, 'max-w-lg');

  document.getElementById('form-agenda').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const jam = (n) => { const h = fd.get(n + '_h'), mi = fd.get(n + '_m'); return h ? `${h}:${mi || '00'}` : ''; };
    const body = {
      judul: fd.get('judul'), kategori: fd.get('kategori'), target_kelas: agendaKelasNilai(),
      tanggal_mulai: fd.get('tanggal_mulai'), tanggal_selesai: fd.get('tanggal_selesai') || '',
      jam_mulai: jam('jam_mulai'), jam_selesai: jam('jam_selesai'),
      tempat: fd.get('tempat'), keterangan: fd.get('keterangan')
    };
    if (!body.target_kelas) { showToast('Pilih minimal satu kelas.', 'warning'); return; }
    if (body.tanggal_selesai && body.tanggal_selesai < body.tanggal_mulai) { showToast('Tanggal selesai tidak boleh sebelum tanggal mulai.', 'warning'); return; }
    if (body.jam_selesai && !body.jam_mulai) { showToast('Isi jam mulai bila jam selesai diisi.', 'warning'); return; }
    const btn = document.getElementById('btn-save-agenda');
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    const res = cur
      ? await ApiClient.post('edit_agenda', Object.assign({ id_agenda: cur.id_agenda, tampil: Boolean(fd.get('tampil')) }, body))
      : await ApiClient.post('tambah_agenda', Object.assign(body, { kirim_notif: Boolean(fd.get('kirim_notif')) }));
    if (res && res.ok) {
      closeModal(); showToast(cur ? 'Agenda diperbarui.' : 'Agenda disimpan.', 'success');
      AppState.agendaBulan = body.tanggal_mulai.slice(0, 7); AppState.agendaSel = body.tanggal_mulai;
      if (!agPakai(AppState.agendaBulan)) AppState.agendaData = null;
      if (AppState.activeTab === 'agenda') renderApp();
      await loadAgenda(false); refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan agenda.', 'error');
      btn.disabled = false; btn.textContent = cur ? 'Simpan Perubahan' : 'Simpan Agenda';
    }
  };
}

function agendaGroupBerurutan(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const nextDay = (ymd) => {
    const d = new Date(ymd + 'T12:00:00');
    if (isNaN(d.getTime())) return '';
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  const out = [];
  for (const raw of list) {
    const a = { ...raw };
    const prev = out[out.length - 1];
    if (prev && prev.judul === a.judul && prev.kategori === a.kategori && prev.tampil === a.tampil && !a.jam_mulai && !prev.jam_mulai) {
      const prevEnd = prev.tanggal_selesai || prev.tanggal_mulai;
      if (a.tanggal_mulai === nextDay(prevEnd) || a.tanggal_mulai <= prevEnd) {
        const aEnd = a.tanggal_selesai || a.tanggal_mulai;
        if (aEnd > prevEnd) prev.tanggal_selesai = aEnd;
        continue;
      }
    }
    out.push(a);
  }
  return out;
}
