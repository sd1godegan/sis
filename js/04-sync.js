'use strict';

/* ==========================================================================
 *  6. SINKRONISASI DATA, INSTANT HYDRATION & BACKGROUND PREFETCH
 * ======================================================================== */
function isStaff() {
  return AppState.user && (AppState.user.peran === 'guru' || AppState.user.peran === 'admin');
}

function getAvailableClasses() {
  const set = new Set();
  const isAllUser = !!(AppState.user && (AppState.user.peran === 'admin' || /^(ALL|SEMUA|\*)$/i.test(String(AppState.user.kelas || '').trim())));
  const isLockedGuru = !!(AppState.user && AppState.user.peran === 'guru' && !isAllUser && String(AppState.user.kelas || '').trim());
  if (AppState.user) {
    if (isAllUser) {
      const kd = AppState.beranda && Array.isArray(AppState.beranda.kelas_daftar) ? AppState.beranda.kelas_daftar : [];
      (kd.length ? kd : ['1', '2', '3', '4', '5', '6']).forEach(k => set.add(String(k).trim().toUpperCase()));
    } else if (AppState.user.kelas) {
      String(AppState.user.kelas).split(',').map(s => s.trim().replace(/^KELAS\s*/i, '').toUpperCase()).filter(k => k && !/^(ALL|SEMUA|\*)$/.test(k)).forEach(k => set.add(k));
    }
  }
  // Jangan mencampur kelas jadwal lintas kelas ke daftar milik wali kelas tunggal
  if (!isLockedGuru) {
    if (AppState.beranda && Array.isArray(AppState.beranda.daftar_anak)) {
      AppState.beranda.daftar_anak.forEach(a => {
        if (a.kelas) set.add(String(a.kelas).trim().toUpperCase());
      });
    }
    if (AppState.beranda && Array.isArray(AppState.beranda.jadwal)) {
      AppState.beranda.jadwal.forEach(j => {
        if (j.kelas) set.add(String(j.kelas).trim().toUpperCase());
      });
    }
    if (AppState.detailAnak && Array.isArray(AppState.detailAnak.anak)) {
      AppState.detailAnak.anak.forEach(a => { if (a && a.kelas) set.add(String(a.kelas).trim().toUpperCase()); });
    }
  }
  // Daftar 1–6 hanya sebagai cadangan staf; orang tua/siswa tidak boleh "kebagian" kelas tebakan.
  if (!set.size && isStaff()) ['1', '2', '3', '4', '5', '6'].forEach(k => set.add(k));
  return Array.from(set).sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0) || a.localeCompare(b, 'id'));
}

/** Pilihan kelas yang tersimpan dipakai bila ada; bila kosong, utamakan kelas akun guru sebelum kelas pertama. */
function kelasTerpilih(val, classes) {
  const v = String(val || '').trim().toUpperCase();
  if (v && classes.some(k => String(k).toUpperCase() === v)) return classes.find(k => String(k).toUpperCase() === v);
  if (AppState.user && AppState.user.kelas) {
    const own = String(AppState.user.kelas).split(',').map(s => s.trim().replace(/^KELAS\s*/i, '').toUpperCase()).filter(k => k && !/^(ALL|SEMUA|\*)$/.test(k));
    const hit = own.find(k => classes.some(c => String(c).toUpperCase() === k));
    if (hit) return classes.find(c => String(c).toUpperCase() === hit);
  }
  return classes[0] || '';
}

/** Kosongkan pilihan tampilan milik pengguna sebelumnya (kelas jadwal/presensi, hari, anak terpilih). */
function resetPilihanPengguna() {
  AppState.selectedKelasJadwal = '';
  AppState.selectedKelasOps = '';
  AppState.selectedHariJadwal = '';
  AppState.selectedChildId = '';
}

function hydrateAllFromCache() {
  const cBeranda = CacheStore.get('beranda');
  if (cBeranda && cBeranda.data) {
    AppState.beranda = cBeranda.data;
    if (cBeranda.data.links) AppState.links = onlyLinks(cBeranda.data.links);
    ensureDefaultSelections();
  }
  const cAnak = CacheStore.get('detail_anak');
  if (cAnak && cAnak.data) AppState.detailAnak = cAnak.data;

  const cDok = CacheStore.get('dokumen');
  if (cDok && cDok.data) AppState.dokumenData = cDok.data;

  const cGal = CacheStore.get('galeri');
  if (cGal && cGal.data) AppState.galeriData = cGal.data;
  const cBrt = CacheStore.get('berita');
  if (cBrt && cBrt.data) AppState.beritaData = cBrt.data;
  const cKry = CacheStore.get('karya');
  if (cKry && cKry.data) AppState.karyaData = cKry.data;

  const cLap = CacheStore.get('laporan');
  if (cLap && cLap.data) AppState.laporanData = cLap.data;

  const cSkm = CacheStore.get('skm_form');
  if (cSkm && cSkm.data) AppState.skmForm = cSkm.data;

  const cSkmHasil = CacheStore.get('skm_hasil');
  if (cSkmHasil && cSkmHasil.data) AppState.skmHasil = cSkmHasil.data;

  const cSiswa = CacheStore.get('daftar_siswa');
  if (cSiswa && cSiswa.data) AppState.siswaData = cSiswa.data;

  const cUsers = CacheStore.get('daftar_users');
  if (cUsers && cUsers.data) AppState.usersData = cUsers.data;

  const cAg = CacheStore.get('agenda');
  if (cAg && cAg.data && cAg.data.tahun && cAg.data.tahun === agTahunKey(AppState.agendaBulan)) AppState.agendaData = cAg.data;
  const cBio = CacheStore.get('biodata');
  if (cBio && cBio.data) AppState.biodataData = cBio.data;
}

function ensureDefaultSelections() {
  const b = AppState.beranda;
  if (!b) return;
  if (!AppState.selectedChildId && Array.isArray(b.daftar_anak) && b.daftar_anak.length) {
    AppState.selectedChildId = b.daftar_anak[0].id_siswa;
  }
  if (!AppState.selectedHariJadwal) {
    const hari = namaHariIni(b.hari_ini);
    const maxHari = b.lima_hari_sekolah ? HARI_LIST.slice(0, 5) : HARI_LIST;
    AppState.selectedHariJadwal = maxHari.includes(hari) ? hari : 'Senin';
  }
  const classes = getAvailableClasses();
  if (!AppState.selectedKelasJadwal && classes.length) {
    AppState.selectedKelasJadwal = classes[0];
  }
  if (!AppState.selectedKelasOps && classes.length) {
    AppState.selectedKelasOps = classes[0];
  }
}

/** Pasang data beranda dari server (get_beranda atau yang dibawa respons login). */
function applyBeranda(res) {
  AppState.beranda = res;
  if (res.user) {
    AppState.user = res.user;
    saveSession();
  }
  if (res.links) AppState.links = onlyLinks(res.links);
  CacheStore.set('beranda', res);
  ensureDefaultSelections();
  AppState.loadErr.beranda = false;
}
function berandaSesudahTerpasang() {
  if (isSiswa()) { belajarHangatkan(); ujianMuat(false); }
}

async function refreshBeranda(forceFull = false, _try = 0) {
  if (!AppState.token) return;
  AppState.syncing = true;
  updateSyncBadge();
  try {
    const since = (!forceFull && AppState.beranda && AppState.beranda.v) ? AppState.beranda.v : '';
    const res = await ApiClient.post('get_beranda', { since }, { quiet: true });   // kerangka/isi cache sudah tampil + lencana Sinkronisasi → tanpa bar atas
    if (res && res.ok) {
      if (!res.notModified) {
        applyBeranda(res);
        renderApp();
      }
      berandaSesudahTerpasang();
    } else if (!AppState.beranda) {
      if (!berandaUlang(forceFull, _try)) { AppState.loadErr.beranda = true; renderApp(); }
    }
  } catch (_) {
    if (!AppState.beranda && !berandaUlang(forceFull, _try)) { AppState.loadErr.beranda = true; renderApp(); }
  } finally {
    AppState.syncing = false;
    AppState._lastBeranda = Date.now();
    updateSyncBadge();
  }
}

/** Gagal memuat beranda saat belum ada data: ulangi diam-diam (kerangka tetap tampil), baru tampilkan pesan gagal setelah beberapa kali. */
function berandaUlang(forceFull, n) {
  if (n >= 3 || !AppState.token) return false;
  setTimeout(() => { if (AppState.token && !AppState.beranda) refreshBeranda(forceFull, n + 1); }, [900, 1800, 3000][n]);
  return true;
}

/* Umur cache lokal (ms); Infinity bila belum ada. */
function cacheAge(name) {
  const c = CacheStore.get(name);
  return c && c.ts ? Date.now() - c.ts : Infinity;
}

/* Koneksi hemat data / sangat lambat: jangan prefetch apa pun. */
function koneksiHemat() {
  try {
    const c = navigator.connection;
    return !!(c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')));
  } catch (_) { return false; }
}

/* Prefetch modul di latar belakang. Hemat kuota: modul yang cache lokalnya masih segar (<20 menit)
 * dilewati; data yang tidak berubah dijawab server singkat lewat parameter `since`. */
function scheduleBackgroundPrefetch() {
  if (!AppState.token || AppState.wajibGantiPin) return;
  if (koneksiHemat()) { if (isStaff()) loadDasbor(true).catch(() => {}); return; }
  const tasks = [];
  const FRESH = 20 * 60 * 1000;
  const perlu = (name) => cacheAge(name) > FRESH;

  const hasAnak = (AppState.beranda && AppState.beranda.daftar_anak && AppState.beranda.daftar_anak.length > 0) ||
                  (AppState.user && AppState.user.relasi_id_siswa);
  if (hasAnak && perlu('detail_anak')) tasks.push(() => loadDetailAnak(true));
  if (perlu('dokumen')) tasks.push(() => loadDokumen(true));
  if (AppState.beranda && AppState.beranda.skm && perlu('skm_form')) tasks.push(() => loadSkmForm(true));
  if (perlu('galeri')) tasks.push(() => loadGaleri(true));
  if (perlu('karya')) tasks.push(() => loadKarya(true));
  if (perlu('laporan')) tasks.push(() => loadLaporan(true));

  if (isStaff()) {
    if (Date.now() - (AppState._dasborTs || 0) > 60000) tasks.unshift(() => loadDasbor(true));   // konten utama beranda staf (dilewati bila baru dimuat)
    tasks.push(() => loadPresensi(true));
    if (perlu('skm_hasil')) tasks.push(() => loadSkmHasil(true));
    tasks.push(() => loadKoreksi(true));
  } else if (hasAnak && perlu('biodata')) {
    tasks.push(() => loadBiodata(true));
  }

  // Semua dimulai bersamaan: ApiClient menggabungkannya menjadi SATU permintaan `multi` (bukan antrean 5–8 permintaan ±1,5 dtk).
  setTimeout(() => {
    if (!AppState.token) return;
    tasks.forEach(fn => { Busy.quiet(fn).catch(() => {}); });
  }, 150);
}

async function loadRiwayatPresensiAnak(silent = false) {
  const b = AppState.beranda || {};
  const list = b.daftar_anak || [];
  const sid = AppState.selectedChildId || (list[0] && list[0].id_siswa) || '';
  const bulan = AppState.presensiAnakBulan || currentMonthIso();
  if (!sid || !AppState.token) return null;
  const cacheKey = `pres_anak_${sid}_${bulan}`;
  const cached = CacheStore.get(cacheKey);
  if (cached && cached.data && !AppState.presensiAnakData) {
    AppState.presensiAnakData = cached.data;
  }
  const since = (AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === sid && AppState.presensiAnakData.bulan === bulan && AppState.presensiAnakData.v) || '';
  const _seq = (AppState._presAnakSeq = (AppState._presAnakSeq || 0) + 1);
  AppState.presensiAnakLoading = true;
  let res = null;
  try {
    res = await ApiClient.post('get_riwayat_presensi_anak', { id_siswa: sid, bulan, since }, { quiet: silent });
  } catch (_) {
    res = null;
  } finally {
    if (AppState._presAnakSeq === _seq) AppState.presensiAnakLoading = false;
  }
  // Jawaban terlambat untuk anak/bulan yang sudah ditinggalkan: simpan di cache saja, jangan timpa tampilan sekarang.
  const sidNow = AppState.selectedChildId || (list[0] && list[0].id_siswa) || '';
  if (!AppState.token) return res;
  if (res && res.ok && Array.isArray(res.items) && (sidNow !== sid || (AppState.presensiAnakBulan || currentMonthIso()) !== bulan)) {
    CacheStore.set(cacheKey, Object.assign({ id_siswa: sid, bulan }, res));
    return res;
  }
  if (res && res.ok && res.notModified && AppState.presensiAnakData) {
    if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') renderApp();
  } else if (res && res.ok && Array.isArray(res.items)) {
    const payload = Object.assign({ id_siswa: sid, bulan }, res);
    AppState.presensiAnakData = payload;
    CacheStore.set(cacheKey, payload);
    if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') renderApp();
  } else if (!silent && AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi') {
    // Graceful fallback (rute belum ada di Code.gs lama): tetap render data lokal tanpa pesan error kasar.
    renderApp();
  }
  return res;
}

async function loadDetailAnak(silent = false, force = false) {
  if (AppState._detailAnakInFlight) return AppState._detailAnakInFlight;
  const _selId = AppState.selectedChildId || '';
  const _hasAllForSel = !_selId || !!(AppState.detailAnak && AppState.detailAnak.semua_anak && AppState.detailAnak.semua_anak[_selId]);
  if (!force && AppState.detailAnak && _hasAllForSel && (Date.now() - (AppState._detailAnakAt || 0) < 60000)) {
    return AppState.detailAnak;
  }
  const sudahAda = !!AppState.detailAnak;
  AppState.detailLoading = true;
  AppState._detailAnakInFlight = (async () => {
    let res;
    try { const _reqAll = (AppState.user && (AppState.user.peran === 'ortu' || AppState.user.peran === 'siswa')); res = await ApiClient.post('detail_anak', { id_siswa: _reqAll ? '' : (AppState.selectedChildId || ''), since: (_hasAllForSel && AppState.detailAnak && AppState.detailAnak.v) || '' }); }
    finally { AppState.detailLoading = false; AppState._detailAnakInFlight = null; }
    if (res && res.ok && res.notModified && AppState.detailAnak) {
      AppState.detailError = false;
      AppState._detailAnakAt = Date.now();
    } else if (res && res.ok) {
      AppState.detailAnak = res;
      AppState.detailError = false;
      AppState._detailAnakAt = Date.now();
      CacheStore.set('detail_anak', res);
      // Render ulang bila pengguna sedang melihat tab ini (juga saat sebelumnya masih tampil "memuat")
      if ((!silent || !sudahAda) && AppState.activeTab === 'anak') renderApp();
    } else if (!AppState.detailAnak || (AppState.activeTab === 'anak')) {
      AppState.detailError = true;
      if (AppState.activeTab === 'anak') renderApp();
    }
    return res;
  })();
  return AppState._detailAnakInFlight;
}

async function loadDasbor(silent = false) {
  if (!AppState.token || !isStaff()) return null;
  const first = !AppState.dasbor;
  const _g = reqGuard('dasbor');
  const res = await ApiClient.post('dasbor_kelas', { kelas: AppState.dasborKelas || '' });
  if (!reqOk('dasbor', _g)) return res;
  if (res && res.ok) {
    AppState.dasbor = res; AppState._dasborTs = Date.now();
    if ((!silent || first) && AppState.activeTab === 'beranda') renderApp();
  } else if (first) {
    AppState.dasbor = { _gagal: true, message: (res && res.message) || '' };
    if (AppState.activeTab === 'beranda') renderApp();
  }
  return res;
}

function pilihKelasDasbor(k) {
  AppState.dasborKelas = k;
  AppState.dasbor = null;
  renderApp();
  loadDasbor(false);
}

function renderDasborStaf(hariLibur = false) {
  const d = AppState.dasbor;
  const head = (judul, sub) => `
    <div class="flex items-center justify-between gap-2 mb-3">
      <div><h3 class="text-sm font-bold text-slate-900">${esc(judul)}</h3><p class="text-[11px] text-slate-500">${esc(sub)}</p></div>
      <button type="button" onclick="AppState.dasbor=null; renderApp(); loadDasbor(false)" data-nobusy aria-label="Segarkan ringkasan"
        class="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"><i class="ph ph-arrows-clockwise"></i></button>
    </div>`;
  if (!d) return hariLibur ? '' : `<div class="bg-white rounded-3xl border border-slate-200 p-5" role="status" aria-label="Memuat ringkasan">${Skel.line('w-40', 'h-4')}<div class="grid grid-cols-5 gap-2 mt-3">${'<div class="skel h-14 rounded-xl"></div>'.repeat(5)}</div></div>`;
  if (d._gagal) return '';   // data induk siswa belum terhubung / tidak tersedia: sembunyikan kartu
  const chip = (k, n) => {
    const m = PRESENSI_META[k] || { label: 'Belum', cls: 'bg-slate-100 text-slate-700 border-slate-300' };
    return `<div class="rounded-xl border px-2 py-2 text-center ${m.cls}"><div class="text-lg font-extrabold leading-none">${esc(n)}</div><div class="text-[11px] font-semibold mt-1">${esc(m.label)}</div></div>`;
  };
  const chips = (r) => `<div class="grid grid-cols-5 gap-2">${['H', 'S', 'I', 'A'].map(k => chip(k, r[k] || 0)).join('')}${chip('belum', r.belum || 0)}</div>`;

  const izinBanner = (n, label) => `
    <button type="button" onclick="switchTab('operasional', { guruSubTab: 'izin' })"
      class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 transition shadow-sm">
      <span class="inline-flex items-center gap-2 text-xs sm:text-sm font-bold"><i class="ph-bold ph-warning-circle text-amber-600 text-base"></i>${esc(n)} ${label}</span>
      <span class="text-[11px] font-bold text-amber-700 inline-flex items-center gap-1 shrink-0">Tinjau <i class="ph-bold ph-caret-right"></i></span>
    </button>`;

  // Admin: ringkasan seluruh kelas
  if (Array.isArray(d.kelas)) {
    const total = d.kelas.reduce((a, k) => a + (k.jumlah_siswa || 0), 0);
    const hadir = d.kelas.reduce((a, k) => a + ((k.presensi && k.presensi.H) || 0), 0);
    const izin = d.kelas.reduce((a, k) => a + (k.izin_menunggu || 0), 0);
    if (hariLibur) return izin > 0 ? izinBanner(izin, 'izin siswa menunggu ditinjau') : '';
    return `<div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      ${head('Ringkasan Sekolah Hari Ini', `${formatTanggalId(d.tanggal)} • ${hadir} hadir dari ${total} siswa${izin ? ` • ${izin} izin menunggu` : ''}`)}
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        ${d.kelas.map(k => {
          const r = k.presensi || {};
          const pct = k.jumlah_siswa ? Math.round(((r.H || 0) / k.jumlah_siswa) * 100) : 0;
          return `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'presensi' })" class="text-left p-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition">
            <div class="flex items-center justify-between"><span class="text-sm font-extrabold text-slate-900">Kelas ${esc(k.kelas)}</span>${k.izin_menunggu ? `<span class="px-1.5 rounded-full bg-amber-500 text-white text-[11px] font-bold">${esc(k.izin_menunggu)}</span>` : ''}</div>
            <div class="text-[11px] text-slate-500 mt-0.5">${esc(r.H || 0)} / ${esc(k.jumlah_siswa)} hadir${r.belum ? ` • ${esc(r.belum)} belum dicatat` : ''}</div>
            <div class="h-1.5 rounded-full bg-slate-200 mt-2 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${pct}%"></div></div>
          </button>`;
        }).join('')}
      </div>
    </div>`;
  }

  // Guru: ringkasan satu kelas
  const kd = (AppState.beranda && Array.isArray(AppState.beranda.kelas_daftar)) ? AppState.beranda.kelas_daftar : [];
  const picker = kd.length > 1 ? `<select onchange="pilihKelasDasbor(this.value)" aria-label="Pilih kelas" class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">${kd.map(k => `<option value="${esc(k)}" ${k === d.kelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}</select>` : '';
  const r = d.presensi || {};
  const k7 = d.kaih || {};
  const belumIsi = (k7.siswa || []).filter(x => !x.jumlah_log).map(x => x.nama_siswa);
  const izinN = (d.izin_menunggu || []).length;
  if (hariLibur) return izinN > 0 ? izinBanner(izinN, 'izin menunggu verifikasi') : '';
  return `<div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3.5">
    <div class="flex items-start justify-between gap-2">
      <div><h3 class="text-sm font-bold text-slate-900">Ringkasan Kelas ${esc(d.kelas)} Hari Ini</h3>
      <p class="text-[11px] text-slate-500">${esc(formatTanggalId(d.tanggal))} • ${esc(d.jumlah_siswa)} siswa${d.pencatat_presensi ? ` • presensi dicatat ${esc(d.pencatat_presensi.nama)}` : ''}</p></div>
      <div class="flex items-center gap-1.5">${picker}
        <button type="button" onclick="AppState.dasbor=null; renderApp(); loadDasbor(false)" data-nobusy aria-label="Segarkan ringkasan" class="w-10 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"><i class="ph ph-arrows-clockwise"></i></button></div>
    </div>
    ${chips(r)}
    <div class="flex flex-wrap gap-2">
      ${(r.belum || 0) > 0 ? `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'presensi' })" class="px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Catat Presensi (${esc(r.belum)} belum)</button>` : ''}
      ${izinN ? `<button type="button" onclick="switchTab('operasional', { guruSubTab: 'izin' })" class="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold">${izinN} izin menunggu verifikasi</button>` : ''}
    </div>
    ${k7.tersedia !== false && (k7.siswa || []).length ? `
      <div class="pt-3 border-t border-slate-100">
        <div class="text-xs font-bold text-slate-800">Pengisian 7KAIH: ${esc(k7.aktif || 0)} dari ${esc((k7.siswa || []).length)} siswa sudah memiliki jurnal</div>
        ${belumIsi.length ? `<p class="text-[11px] text-slate-500 mt-1">Belum ada jurnal: ${esc(belumIsi.slice(0, 6).join(', '))}${belumIsi.length > 6 ? ` dan ${belumIsi.length - 6} lainnya` : ''}.</p>` : '<p class="text-[11px] text-emerald-700 mt-1">Semua siswa sudah memiliki jurnal.</p>'}
      </div>` : ''}
  </div>`;
}

async function loadDokumen(silent = false) {
  const since = (AppState.dokumenData && AppState.dokumenData.v && !AppState.dokumenKategori && !AppState.dokumenSearch)
    ? AppState.dokumenData.v : '';
  const first = !AppState.dokumenData;
  const _g = reqGuard('dokumen');
  const res = await ApiClient.post('get_dokumen', {
    since,
    kategori: AppState.dokumenKategori,
    q: AppState.dokumenSearch
  });
  if (!reqOk('dokumen', _g)) return res;
  if (res && res.ok && !res.notModified) {
    AppState.dokumenData = res;
    if (!AppState.dokumenKategori && !AppState.dokumenSearch) {
      CacheStore.set('dokumen', res);
    }
    AppState.loadErr.dokumen = false;
    if ((!silent || first) && AppState.activeTab === 'dokumen') renderApp();
  } else if (first && !(res && res.ok)) {
    AppState.loadErr.dokumen = true;
    if (AppState.activeTab === 'dokumen') renderApp();
  }
  return res;
}

async function loadGaleri(silent = false) {
  const first = AppState.galeriAlbum ? !AppState.galeriAlbumData : !AppState.galeriData;
  const _g = reqGuard('galeri');
  const res = await ApiClient.post('get_galeri', {
    album: AppState.galeriAlbum,
    kelola: AppState.galeriKelola,
    halaman: 1,
    limit: 48,
    since: ((AppState.galeriAlbum ? AppState.galeriAlbumData : AppState.galeriData) || {}).v || ''
  });
  if (!reqOk('galeri', _g)) return res;
  if (res && res.ok) {
    if (res.notModified) { if (!silent && AppState.activeTab === 'galeri') renderApp(); return res; }
    if (AppState.galeriAlbum) AppState.galeriAlbumData = res; else AppState.galeriData = res;
    if (!AppState.galeriAlbum && !AppState.galeriKelola) {
      CacheStore.set('galeri', res);
    }
    AppState.loadErr.galeri = false;
    if ((!silent || first) && AppState.activeTab === 'galeri') renderApp();
  } else if (first) {
    AppState.loadErr.galeri = true;
    if (AppState.activeTab === 'galeri') renderApp();
  }
  return res;
}

async function loadKarya(silent = false) {
  const first = !AppState.karyaData;
  const unfiltered = !AppState.karyaJenis && !AppState.karyaKelas && !AppState.karyaKelola && !AppState.karyaSiswa;
  const _g = reqGuard('karya');
  const res = await ApiClient.post('get_karya', {
    jenis: AppState.karyaJenis,
    kelas: AppState.karyaKelas,
    id_siswa: AppState.karyaSiswa,
    kelola: AppState.karyaKelola,
    halaman: 1,
    limit: 30,
    since: (unfiltered && AppState.karyaData && AppState.karyaData.v) || ''
  });
  if (!reqOk('karya', _g)) return res;
  if (res && res.ok && res.notModified && AppState.karyaData) {
    AppState.loadErr.karya = false;
    if (!silent && AppState.activeTab === 'karya') renderApp();
  } else if (res && res.ok) {
    AppState.karyaData = res;
    if (unfiltered) CacheStore.set('karya', res);
    AppState.loadErr.karya = false;
    if ((!silent || first) && AppState.activeTab === 'karya') renderApp();
  } else if (first) {
    AppState.loadErr.karya = true;
    if (AppState.activeTab === 'karya') renderApp();
  }
  return res;
}

async function loadBerita(silent = false) {
  const first = !AppState.beritaData;
  const _g = reqGuard('berita');
  const res = await ApiClient.post('get_berita', { kategori: AppState.beritaKategori, kelola: isStaff(), halaman: 1, limit: 12, since: (AppState.beritaData && AppState.beritaData.v) || '' });
  if (!reqOk('berita', _g)) return res;
  if (res && res.ok && res.notModified && AppState.beritaData) {
    AppState.loadErr.berita = false;
    if (!silent && AppState.activeTab === 'berita') renderApp();
  } else if (res && res.ok) {
    AppState.beritaData = res;
    if (!AppState.beritaKategori) CacheStore.set('berita', res);
    AppState.loadErr.berita = false;
    if ((!silent || first) && AppState.activeTab === 'berita') renderApp();
  } else if (first) {
    AppState.loadErr.berita = true;
    if (AppState.activeTab === 'berita') renderApp();
  }
  return res;
}

async function loadLaporan(silent = false) {
  const first = !AppState.laporanData;
  const _g = reqGuard('laporan');
  const res = await ApiClient.post('get_laporan', {
    status_laporan: AppState.laporanFilterStatus,
    since: (AppState.laporanData && AppState.laporanData.v) || ''
  });
  if (!reqOk('laporan', _g)) return res;
  if (res && res.ok && res.notModified && AppState.laporanData) {
    AppState.loadErr.laporan = false;
    if (!silent && AppState.activeTab === 'laporan') renderApp();
  } else if (res && res.ok) {
    AppState.laporanData = res;
    if (!AppState.laporanFilterStatus) {
      CacheStore.set('laporan', res);
    }
    AppState.loadErr.laporan = false;
    if ((!silent || first) && AppState.activeTab === 'laporan') renderApp();
  } else if (first) {
    AppState.loadErr.laporan = true;
    if (AppState.activeTab === 'laporan') renderApp();
  }
  return res;
}

const WEB_SKM_API = 'https://script.google.com/macros/s/AKfycbykLU92VwPj4hzSHx1M9pyarGMqMraD5vmTljvRWy1Q70PsQ6iF0rF_MHkh4ghOjfw/exec';
const WEB_SKM_FALLBACK_UNSUR = [
  { kode: 'u1', nama: 'Persyaratan', deskripsi: 'Kejelasan dan kesesuaian syarat pengurusan layanan.' },
  { kode: 'u2', nama: 'Sistem, Mekanisme, dan Prosedur', deskripsi: 'Alur dan kemudahan langkah pelayanan hingga selesai.' },
  { kode: 'u3', nama: 'Waktu Penyelesaian', deskripsi: 'Ketepatan dan kecepatan proses penyelesaian layanan.' },
  { kode: 'u4', nama: 'Biaya / Tarif', deskripsi: 'Keterbukaan informasi biaya dan kepastian bebas pungutan liar.' },
  { kode: 'u5', nama: 'Produk Layanan', deskripsi: 'Kesesuaian dan kerapian hasil layanan yang diterima.' },
  { kode: 'u6', nama: 'Kompetensi Pelaksana', deskripsi: 'Penguasaan, ketelitian, dan keterampilan petugas melayani.' },
  { kode: 'u7', nama: 'Perilaku Pelaksana', deskripsi: 'Kesopanan, keramahan, dan keadilan petugas saat melayani.' },
  { kode: 'u8', nama: 'Penanganan Pengaduan, Saran, dan Masukan', deskripsi: 'Kemudahan akses dan ketanggapan sekolah menindaklanjuti masukan.' },
  { kode: 'u9', nama: 'Sarana dan Prasarana', deskripsi: 'Kebersihan, kenyamanan, dan kelayakan fasilitas layanan.' }
];
const WEB_SKM_FALLBACK_SKALA = [
  { nilai: 1, label: 'Kurang' }, { nilai: 2, label: 'Cukup' },
  { nilai: 3, label: 'Baik' }, { nilai: 4, label: 'Sangat Baik' }
];

function _skmPeriodeNow() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function _buildSkmFormFromWeb(cfg) {
  const rawU = Array.isArray(cfg && cfg.unsur) && cfg.unsur.length ? cfg.unsur : WEB_SKM_FALLBACK_UNSUR;
  const rawS = Array.isArray(cfg && cfg.soal) ? cfg.soal : [];
  const peranList = Array.isArray(cfg && cfg.peran) && cfg.peran.length
    ? cfg.peran
    : ['Orang Tua / Wali Murid', 'Tamu / Masyarakat Umum', 'Alumni', 'Murid', 'Instansi / Mitra'];
  const layananList = Array.isArray(cfg && cfg.layanan) && cfg.layanan.length
    ? cfg.layanan
    : ['Informasi Umum & Kegiatan', 'SPMB / Pendaftaran Murid Baru', 'Legalisasi & Surat Keterangan', 'Mutasi & Administrasi Murid', 'Perpustakaan & UKS', 'Konsultasi & Komunikasi Orang Tua', 'Pengaduan / Aspirasi'];
  const skala = Array.isArray(cfg && cfg.skala) && cfg.skala.length ? cfg.skala : WEB_SKM_FALLBACK_SKALA;

  const roleCode = String((AppState.user && AppState.user.peran) || '').toLowerCase();
  const defaultPeran = roleCode === 'ortu'
    ? (peranList.find(p => /orang tua|wali/i.test(p)) || peranList[0])
    : roleCode === 'siswa'
      ? (peranList.find(p => /murid|siswa/i.test(p)) || peranList[0])
      : (peranList.find(p => /guru|tendik|pegawai/i.test(p)) || peranList[0]);
  if (!AppState.skmPeran) AppState.skmPeran = defaultPeran;
  if (!AppState.skmLayanan) AppState.skmLayanan = layananList[0];

  const roleLow = String(AppState.skmPeran || '').trim().toLowerCase();
  const svcLow = String(AppState.skmLayanan || '').trim().toLowerCase();
  const periode = _skmPeriodeNow();
  let sudah = false;
  try { sudah = localStorage.getItem('sis_skm_web_done_' + periode) === '1'; } catch (_) {}

  const bagian = rawU.map((u, i) => {
    const k = String(u.kode || u.kode_unsur || ('u' + (i + 1))).trim().toLowerCase();
    const nama = String(u.nama || u.nama_unsur || ('Unsur ' + (i + 1))).trim();
    const ket = String(u.deskripsi || '').trim();
    let qs = rawS.filter(s => {
      const sk = String(s.unsur || s.kode_unsur || '').trim().toLowerCase();
      if (sk !== k) return false;
      const tp = String(s.target_peran || 'semua').trim().toLowerCase();
      const okP = !tp || tp === 'semua' || tp.split(',').map(x => x.trim()).includes(roleLow);
      const tl = String(s.target_layanan || 'semua').trim().toLowerCase();
      const okL = !tl || tl === 'semua' || tl.split(',').map(x => x.trim()).includes(svcLow);
      return okP && okL;
    }).sort((a, b) => Number(a.urutan || 0) - Number(b.urutan || 0));

    if (!qs.length) {
      qs = [{ id: k.toUpperCase() + '.1', unsur: k, pertanyaan: 'Bagaimana penilaian Anda terhadap ' + nama + ' untuk layanan {layanan}?' }];
    }
    return {
      kode: k.toUpperCase(),
      nama,
      keterangan: ket,
      soal: qs.map(q => ({
        id: String(q.id || q.id_soal || '').trim(),
        teks: String(q.pertanyaan || '').replace(/\{layanan\}/gi, AppState.skmLayanan || 'sekolah'),
        tipe: 'SKALA',
        wajib: true
      }))
    };
  });

  const canFill = !(typeof isSiswa === 'function' && isSiswa());
  return {
    ok: true,
    sumber: 'web',
    v: 'web-' + periode,
    periode,
    label: 'Terintegrasi Website (' + periode + ')',
    buka: true,
    boleh_mengisi: canFill,
    sudah_mengisi: sudah,
    skala,
    peran_opsi: peranList,
    layanan_opsi: layananList,
    bagian,
    raw_cfg: { unsur: rawU, soal: rawS, peran: peranList, layanan: layananList, skala },
    saran_maks: 1000
  };
}

async function loadSkmForm(silent = false) {
  try {
    const resp = await fetch(WEB_SKM_API + '?action=publicSkmConfig', { mode: 'cors', credentials: 'omit' });
    const cfg = await resp.json();
    const mapped = _buildSkmFormFromWeb(cfg);
    AppState.skmForm = mapped;
    CacheStore.set('skm_form', mapped);
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return mapped;
  } catch (e) {
    if (!AppState.skmForm) {
      const fb = _buildSkmFormFromWeb(null);
      AppState.skmForm = fb;
    }
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return AppState.skmForm;
  }
}

async function loadSkmHasil(silent = false) {
  if (!isStaff()) return null;
  try {
    const resp = await fetch(WEB_SKM_API + '?action=publicSkmSummary', { mode: 'cors', credentials: 'omit' });
    const s = await resp.json();
    const n = Number(s && s.total_responden || 0);
    const mutuObj = (s && s.mutu) || {};
    const mapped = {
      ok: true,
      sumber: 'web',
      periode: (s && s.periode_terakhir) || _skmPeriodeNow(),
      label: 'Gabungan Web Publik + SIS',
      periode_tersedia: [{ periode: (s && s.periode_terakhir) || _skmPeriodeNow(), label: 'Semua Responden (Web + SIS)' }],
      min_responden: 1,
      buka: true,
      mutu_tabel: [
        { min: 88.55, mutu: 'A', kategori: 'Sangat Baik' },
        { min: 76.61, mutu: 'B', kategori: 'Baik' },
        { min: 65.00, mutu: 'C', kategori: 'Kurang Baik' },
        { min: 0, mutu: 'D', kategori: 'Tidak Baik' }
      ],
      sekolah: {
        n,
        ikm: s && s.ikm != null ? Number(s.ikm).toFixed(2) : null,
        mutu: mutuObj.kode || '',
        kategori: mutuObj.label || '',
        disamarkan: n < 1,
        unsur: ((s && s.unsur) || []).map(u => ({
          kode: u.kode,
          nama: u.nama,
          rata: u.rata,
          indeks: u.indeks != null ? Number(u.indeks).toFixed(2) : null,
          mutu: u.indeks == null ? '' : (u.indeks >= 88.55 ? 'A' : u.indeks >= 76.61 ? 'B' : u.indeks >= 65 ? 'C' : 'D')
        })),
        butir: []
      },
      partisipasi: { responden: n, sasaran: n, persen: 100 },
      per_peran: [],
      per_kelas: [],
      tren: [],
      saran_disamarkan: false,
      saran: []
    };
    AppState.skmHasil = mapped;
    CacheStore.set('skm_hasil', mapped);
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return mapped;
  } catch (e) {
    if (!silent && AppState.activeTab === 'skm') renderApp();
    return null;
  }
}

async function loadPresensi(silent = false) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const _g = reqGuard('presensi');
  const res = await ApiClient.post('get_presensi', {
    kelas,
    tanggal: AppState.presensiTanggal,
    since: (AppState.presensiData && AppState.presensiData.v) || ''
  });
  if (!reqOk('presensi', _g)) return res;
  if (res && res.ok && res.notModified && AppState.presensiData) {
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  } else if (res && res.ok) {
    AppState.presensiData = res;
    AppState.presensiDraft = {};
    (res.siswa || []).forEach(sw => {
      AppState.presensiDraft[sw.id_siswa] = {
        status: sw.status || '',
        keterangan: sw.keterangan || ''
      };
    });
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadRekapPresensi(silent = false) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const _g = reqGuard('rekap_presensi');
  const res = await ApiClient.post('rekap_presensi', {
    kelas,
    bulan: AppState.rekapBulan
  });
  if (!reqOk('rekap_presensi', _g)) return res;
  if (res && res.ok) {
    AppState.rekapData = res;
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadDaftarSiswa(silent = false, kelasOpt = null) {
  if (!isStaff()) return null;
  const kelas = kelasTerpilih(kelasOpt || AppState.selectedKelasOps, getAvailableClasses()) || '1';
  const sameKelas = AppState.siswaData && String(AppState.siswaData.kelas || '') === String(kelas);
  const _g = reqGuard('daftar_siswa');
  const res = await ApiClient.post('daftar_siswa', { kelas, since: (sameKelas && AppState.siswaData.v) || '' });
  if (!reqOk('daftar_siswa', _g)) return res;
  if (res && res.ok && res.notModified && sameKelas) {
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  } else if (res && res.ok) {
    AppState.siswaData = res;
    CacheStore.set('daftar_siswa', res);
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

async function loadDaftarUsers(silent = false) {
  if (!AppState.user || AppState.user.peran !== 'admin') return null;
  const _g = reqGuard('daftar_users');
  const res = await ApiClient.post('daftar_users', {});
  if (!reqOk('daftar_users', _g)) return res;
  if (res && res.ok) {
    AppState.usersData = res;
    CacheStore.set('daftar_users', res);
    if (!silent && AppState.activeTab === 'operasional') renderApp();
  }
  return res;
}

function updateSyncBadge() {
  const el = document.getElementById('sync-indicator');
  if (!el) return;
  if (AppState.syncing) {
    el.innerHTML = `<span class="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200"><i class="ph ph-arrows-clockwise animate-spin"></i><span class="hidden sm:inline">Sinkronisasi</span></span>`;
  } else {
    el.innerHTML = `<button type="button" onclick="manualSyncAll()" title="Segarkan data terbaru" class="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-brand-700 bg-slate-100 hover:bg-brand-50 px-2.5 py-1.5 rounded-full transition"><i class="ph ph-arrows-clockwise text-sm"></i><span class="hidden sm:inline">Segarkan</span></button>`;
  }
}

async function manualSyncAll() {
  showToast('Menyegarkan data terbaru...', 'info', 1800);
  await refreshBeranda(true);
  if (AppState.activeTab === 'anak') await loadDetailAnak(false, true);
  else if (AppState.activeTab === 'dokumen') await loadDokumen(false);
  else if (AppState.activeTab === 'galeri') await loadGaleri(false);
  else if (AppState.activeTab === 'berita') await loadBerita(false);
  else if (AppState.activeTab === 'agenda') await loadAgenda(false);
  else if (AppState.activeTab === 'laporan') await loadLaporan(false);
  else if (AppState.activeTab === 'skm') {
    await loadSkmForm(false);
    if (isStaff()) await loadSkmHasil(false);
  } else if (AppState.activeTab === 'operasional') {
    if (AppState.guruSubTab === 'presensi') await loadPresensi(false);
    else if (AppState.guruSubTab === 'rekap') await loadRekapPresensi(false);
    else if (AppState.guruSubTab === 'biodata') await loadDaftarSiswa(false);
    else if (AppState.guruSubTab === 'akun') await loadDaftarUsers(false);
    else if (AppState.guruSubTab === 'koreksi') await loadKoreksi(false);
  }
  if (AppState.activeTab === 'anak' && AppState.anakSubTab === 'biodata') await loadBiodata(false);
}

/* ==========================================================================
 *  7. NAVIGASI TAB & REVALIDASI SENYAP SAAT PERPINDAHAN MENU
 * ======================================================================== */
function getNavItems() {
  const b = AppState.beranda || {};
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const laporanAktif = b.laporan_aktif || 0;
  const skmPerlu = b.skm && b.skm.perlu_diisi ? 1 : 0;

  if (isStaff()) {
    return [
      { id: 'beranda',       label: 'Beranda',       icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'operasional',   label: 'Kelas',         icon: 'ph-clipboard-text',      badge: pendingIzin + (AppState.koreksiMenunggu || 0), primary: true, group: 'Utama' },
      { id: 'info',          label: 'Info & Pesan',  icon: 'ph-megaphone',           badge: unreadInfo, primary: true, group: 'Utama' },
      { id: 'dokumen',       label: 'Dokumen',       icon: 'ph-folder-open',         badge: 0, primary: true,  group: 'Utama' },
      { id: 'gembira',       label: 'GEMBIRA',       icon: 'ph-star',                badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'bukaGembira()' },
  { id: 'kegiatan',      label: 'Kegiatan',      icon: 'ph-flag',                badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'bukaKegiatan()' },
      { id: 'kaih7',         label: '7KAIH',         icon: 'ph-check-square',        badge: 0, primary: false, group: 'Aplikasi & Layanan', go: 'buka7Kaih()' },
      { id: 'catatan',       label: 'Jurnal',       icon: 'ph-notebook',            badge: 0, primary: false, group: 'Aplikasi & Layanan', go: "location.href='catatan.html'" },
      { id: 'akademik',      label: 'Akademik',      icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      { id: 'ujian',         label: 'Ujian',         icon: 'ph-pencil-simple-line',  badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      ...(isAdminUser() ? [{ id: 'persuratan', label: 'Persuratan', icon: 'ph-file-text', badge: 0, primary: false, group: 'Aplikasi & Layanan' }] : []),
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', icon: 'ph-identification-card', badge: 0, primary: false, group: 'Aplikasi & Layanan' },
      ...(isAdminUser() ? [{ id: 'web', label: 'Kelola Web', icon: 'ph-globe', badge: 0, primary: false, group: 'Aplikasi & Layanan', go: "location.href='web.html'" }] : []),
      { id: 'jadwal',        label: 'Jadwal',        icon: 'ph-calendar-blank',      badge: 0, primary: false, group: 'Informasi' },
      { id: 'agenda',        label: 'Agenda',        icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
      { id: 'berita',        label: 'Berita',        icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
      { id: 'galeri',        label: 'Galeri',        icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
      { id: 'karya',         label: 'Karya',         icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' },
      { id: 'laporan',       label: 'Laporan BSAN',  icon: 'ph-shield-warning',      badge: laporanAktif, primary: false, group: 'Informasi' },
      { id: 'skm',           label: 'Survei SKM',    icon: 'ph-chart-bar',           badge: skmPerlu, primary: false, group: 'Informasi' }
    ];
  }

  // Siswa: menu sendiri, tanpa urusan orang tua (Ananda, Lapor BSAN, SKM, Dokumen)
  if (isSiswa()) {
    return [
      { id: 'beranda',       label: 'Beranda',       icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'belajar',       label: 'Belajar',       icon: 'ph-books',               badge: 0, primary: true,  group: 'Utama' },
      { id: 'ujian',         label: 'Ujian',         icon: 'ph-pencil-simple-line',  badge: ujianAktifCount(), primary: true, group: 'Utama' },
      { id: 'akademik',      label: 'Akademik',      icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Utama' },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', icon: 'ph-identification-card', badge: 0, primary: false, group: 'Utama' },
      { id: 'jadwal',        label: 'Jadwal',        icon: 'ph-calendar-blank',      badge: 0, primary: false, group: 'Informasi' },
      { id: 'agenda',        label: 'Agenda',        icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
      { id: 'info',          label: 'Info Sekolah',  icon: 'ph-megaphone',           badge: unreadInfo, primary: false, group: 'Informasi' },
      { id: 'berita',        label: 'Berita',        icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
      { id: 'galeri',        label: 'Galeri',        icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
      { id: 'karya',         label: 'Karya',         icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' }
    ];
  }

  // Fokus utama Orang Tua / Wali
  return [
    { id: 'beranda',       label: 'Beranda',          icon: 'ph-house',               badge: 0, primary: true,  group: 'Utama' },
    { id: 'anak',          label: 'Ananda',           icon: 'ph-heart-half',          badge: 0, primary: true,  group: 'Utama' },
    { id: 'jadwal',        label: 'Jadwal',           icon: 'ph-calendar-blank',      badge: 0, primary: true,  group: 'Utama' },
    { id: 'info',          label: 'Info Sekolah',     icon: 'ph-megaphone',           badge: unreadInfo, primary: true, group: 'Utama' },
    { id: 'akademik',      label: 'Akademik',         icon: 'ph-chart-line-up',       badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'kartu_pelajar', label: 'Kartu Pelajar',    icon: 'ph-identification-card', badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'persuratan',    label: 'Permohonan Surat', icon: 'ph-file-text',           badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'belajar',       label: 'Belajar',          icon: 'ph-books',               badge: 0, primary: false, group: 'Akademik & Layanan' },
    { id: 'laporan',       label: 'Lapor BSAN',       icon: 'ph-shield-warning',      badge: laporanAktif, primary: false, group: 'Akademik & Layanan' },
    ...(b.skm ? [{ id: 'skm', label: 'Survei SKM', icon: 'ph-star', badge: skmPerlu, primary: false, group: 'Akademik & Layanan' }] : []),
    { id: 'agenda',        label: 'Agenda',           icon: 'ph-calendar-dots',       badge: 0, primary: false, group: 'Informasi' },
    { id: 'dokumen',       label: 'Dokumen',          icon: 'ph-folder-open',         badge: 0, primary: false, group: 'Informasi' },
    { id: 'berita',        label: 'Berita',           icon: 'ph-newspaper',           badge: 0, primary: false, group: 'Informasi' },
    { id: 'galeri',        label: 'Galeri',           icon: 'ph-images',              badge: 0, primary: false, group: 'Informasi' },
    { id: 'karya',         label: 'Karya',            icon: 'ph-palette',             badge: 0, primary: false, group: 'Informasi' }
  ];
}

function switchTab(tabId, subOpts = {}) {
  if (typeof sisCancelDebounces === 'function') sisCancelDebounces();
  if (AppState.beritaOpen) {
    AppState.beritaOpen = ''; AppState.beritaPage = null;
    try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {}
  }
  if (tabId === 'ujian' && isStaff() && typeof ujianBuka === 'function') { ujianBuka(); return; }
  if (AppState.activeTab && AppState.activeTab !== tabId) AppState._prevTab = AppState.activeTab;
  AppState.activeTab = tabId;
  if (tabId !== 'menu') AppState.menuSearch = '';
  if (tabId === 'agenda' && AppState.agendaFocus) {
    const ag = findAgenda(AppState.agendaFocus); AppState.agendaFocus = '';
    if (ag) { AppState.agendaBulan = ag.tanggal_mulai.slice(0, 7); AppState.agendaSel = ag.tanggal_mulai; if (!agPakai(AppState.agendaBulan)) AppState.agendaData = null; setTimeout(() => { if (AppState.activeTab === 'agenda') openAgendaDetail(ag.id_agenda); }, 200); }
  }
  if (tabId === 'galeri' && !subOpts.keepAlbum) { AppState.galeriAlbum = ''; AppState.galeriAlbumData = null; AppState.galIdx = 0; }
  if (subOpts.anakSubTab) AppState.anakSubTab = subOpts.anakSubTab;
  else if (tabId === 'anak') AppState.anakSubTab = 'menu';
  if (subOpts.infoSubTab) AppState.infoSubTab = subOpts.infoSubTab;
  else if (tabId === 'info') AppState.infoSubTab = 'pengumuman';
  if (subOpts.guruSubTab) AppState.guruSubTab = subOpts.guruSubTab;
  else if (tabId === 'operasional') AppState.guruSubTab = 'menu';
  if (subOpts.skmSubTab) AppState.skmSubTab = subOpts.skmSubTab;

  // 1. Render SEKETIKA dari cache lokal (0ms tanpa spinner)
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });

  // 2. Revalidasi senyap di latar belakang (dilewati bila baru saja disinkronkan: hemat kuota)
  const _kunci = { beranda: 'beranda', anak: 'detailAnak', agenda: 'agendaData', dokumen: 'dokumenData', galeri: 'galeriData', karya: 'karyaData', berita: 'beritaData', laporan: 'laporanData', skm: 'skmForm' }[tabId];
  AppState._tabSync = AppState._tabSync || {};
  const _baru = _kunci && AppState[_kunci] && !subOpts.force && (Date.now() - (AppState._tabSync[tabId] || 0) < 45000);
  if (_kunci) AppState._tabSync[tabId] = Date.now();
  if (_baru) return;
  if (tabId === 'beranda') {
    refreshBeranda(false);
    if (isStaff()) loadDasbor(false);
  } else if (tabId === 'anak') {
    loadDetailAnak(false);
    loadBiodata(AppState.anakSubTab !== 'biodata');
    if (AppState.anakSubTab === 'presensi') loadRiwayatPresensiAnak(false);
  } else if (tabId === 'agenda') {
    loadAgenda(false);
  } else if (tabId === 'belajar') {
    belajarHangatkan();
  } else if (tabId === 'kartu_pelajar') {
    kpLoad(false);
  } else if (tabId === 'persuratan') {
    srtLoad(false);
  } else if (tabId === 'ujian') {
    ujianMuat(false);
  } else if (tabId === 'akademik') {
    akademikLoad(false);
  } else if (tabId === 'dokumen') {
    loadDokumen(false);
  } else if (tabId === 'galeri') {
    loadGaleri(false);
  } else if (tabId === 'karya') {
    loadKarya(false);
  } else if (tabId === 'berita') {
    loadBerita(false);
  } else if (tabId === 'laporan') {
    loadLaporan(false);
  } else if (tabId === 'skm') {
    loadSkmForm(false);
    if (isStaff()) {
      if (!AppState.skmForm || !AppState.skmForm.boleh_mengisi) AppState.skmSubTab = 'hasil';
      loadSkmHasil(false);
    }
  } else if (tabId === 'operasional' && isStaff()) {
    if (AppState.guruSubTab === 'presensi') loadPresensi(false);
    else if (AppState.guruSubTab === 'rekap') loadRekapPresensi(false);
    else if (AppState.guruSubTab === 'biodata') loadDaftarSiswa(false);
    else if (AppState.guruSubTab === 'akun') loadDaftarUsers(false);
    else if (AppState.guruSubTab === 'koreksi') loadKoreksi(false);
  }
}

function openMoreMenuDrawer() {
  switchTab('menu');
}


/* ==================== FIREBASE RTDB SIGNAL POLLER (0 KONEKSI PERSISTEN, v8.55) ==================== */
(function () {
  if (typeof window === 'undefined' || !window.fetch) return;
  if (location.search.indexOf('demo=1') >= 0) return;
  var FB_SIGNALS_URL = 'https://sdn1godegan-sis-default-rtdb.asia-southeast1.firebasedatabase.app/signals.json';
  var POLL_MS = 45000;
  var seenVer = {};
  var initialized = false;
  var pollTimer = null;
  var busy = false;

  function handleSignal(mod, data) {
    if (!mod || !data || !data.ver) return;
    var prev = seenVer[mod];
    seenVer[mod] = data.ver;
    if (!initialized || prev === undefined || String(prev) === String(data.ver)) return;
    try {
      localStorage.setItem('sis_fb_sig_' + mod, String(data.ver));
      window.dispatchEvent(new CustomEvent('sis:signal', { detail: { modul: mod, ver: data.ver, label: data.label || '', updated_at: data.updated_at || '' } }));
    } catch (_) {}
    var role = '';
    try { role = String((window.AppState && AppState.user && AppState.user.role) || localStorage.getItem('sis_role') || '').toLowerCase(); } catch (_) {}
    var isOrtu = role === 'ortu' || role === 'orang_tua' || role === 'wali';
    var aud = String(data.audience || 'guru').toLowerCase();
    if (isOrtu && aud === 'guru') return;
    if (!isOrtu && aud === 'ortu') return;
    if (typeof showToast === 'function' && data.label) {
      showToast('Pembaruan ' + mod.toUpperCase() + ': ' + data.label, 'info');
    }
  }

  function pollOnce() {
    if (busy || document.hidden) return;
    busy = true;
    fetch(FB_SIGNALS_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data !== 'object') { initialized = true; return; }
        Object.keys(data).forEach(function (k) { handleSignal(k, data[k]); });
        initialized = true;
      })
      .catch(function () {})
      .then(function () { busy = false; });
  }

  function startPoll() {
    stopPoll();
    if (document.hidden) return;
    pollOnce();
    pollTimer = setInterval(pollOnce, POLL_MS);
  }

  function stopPoll() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(startPoll, 1200); });
  } else {
    setTimeout(startPoll, 1200);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPoll();
    else startPoll();
  });
  window.addEventListener('pagehide', stopPoll);
  window.addEventListener('beforeunload', stopPoll);
  /* Router Targeted Refresh untuk event 'sis:signal' (v8.55) */
  var REFRESH_THROTTLE_MS = 5000;
  var lastRefreshAt = {};
  var BERANDA_MODS = { beranda: 1, kegiatan: 1, agenda: 1, berita: 1, web: 1, info: 1, pengumuman: 1, sis: 1 };
  window.__SIS_DIRTY_MODS = window.__SIS_DIRTY_MODS || {};
  window.addEventListener('sis:signal', function (ev) {
    var d = (ev && ev.detail) || {};
    var mod = String(d.modul || '').toLowerCase();
    if (!mod) return;
    window.__SIS_DIRTY_MODS[mod] = d.ver || Date.now();
    if (document.hidden) return;
    var now = Date.now();
    if (now - (lastRefreshAt[mod] || 0) < REFRESH_THROTTLE_MS) return;
    lastRefreshAt[mod] = now;
    if (BERANDA_MODS[mod] && typeof refreshBeranda === 'function' && window.AppState && AppState.token) {
      refreshBeranda(false);
    }
  });
})();
