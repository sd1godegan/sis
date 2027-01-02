'use strict';

/* ==========================================================================
 *  12. HALAMAN JADWAL PELAJARAN & RUMAH MPI
 * ======================================================================== */

/* ---------- SERAGAM PEKAN KE-1..5 & PIKET PAGI (override via Konfigurasi Sheet) ---------- */
const DEF_BATIK_PEKAN = ['Batik Merah', 'Batik Hitam', 'Batik Kuning', 'Batik Coklat', 'Batik Kuning Lama'];
const DEF_OR_PEKAN    = ['Kaos Merah', 'Kaos Hijau', 'Kaos Orange', 'Kaos Kuning', 'Kaos Hijau Tosca'];
const DEF_PIKET_PAGI  = {
  Senin:  'Jumaryati, S.Pd.; Liliana Fitriani, S.Pd.',
  Selasa: 'Prihwiyatiningsih, S.Pd.; Wahyuningrum Pratiwi, S.Pd.',
  Rabu:   'Ardika Riski Rahmawan, S.Pd.; Erni Palupi, S.Pd.',
  Kamis:  'Diah Nurhidayati, S.Pd.; Nur Wahyuni, S.Pd.',
  Jumat:  'Nur Ika Sudaryani, S.Pd.; Fitriyana, S.Pd.'
};

function jadwalCfgList(raw, fallback) {
  const arr = String(raw || '').split('|').map(s => s.trim()).filter(Boolean);
  return arr.length >= 1 ? arr : fallback;
}

function jadwalMingguKe(hariIniIso, selHari) {
  const iso = String(hariIniIso || todayIso()).slice(0, 10);
  const parts = iso.split('-').map(n => parseInt(n, 10));
  const d = (parts.length === 3 && !isNaN(parts[0])) ? new Date(parts[0], parts[1] - 1, parts[2]) : new Date();
  const idxMap = { Senin: 1, Selasa: 2, Rabu: 3, Kamis: 4, Jumat: 5, Sabtu: 6, Minggu: 0 };
  const targetDow = idxMap[selHari];
  if (typeof targetDow === 'number') {
    const curDow = d.getDay();
    const diff = targetDow === 0 ? (curDow === 0 ? 0 : 7 - curDow) : (targetDow - (curDow === 0 ? 7 : curDow));
    d.setDate(d.getDate() + diff);
  }
  return Math.min(5, Math.max(1, Math.ceil(d.getDate() / 7)));
}

const JAWA_PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
const JAWA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/** Hitung hari & pasaran Jawa untuk tanggal ISO YYYY-MM-DD (patokan 1945-08-17 = Jumat Legi). */
function getPasaranJawa(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return { hari: '', pasaran: '', label: '' };
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const anchor = Date.UTC(1945, 7, 17);
  const diffDays = Math.round((utc - anchor) / 86400000);
  const p = JAWA_PASARAN[((diffDays % 5) + 5) % 5];
  const h = JAWA_HARI[new Date(utc).getUTCDay()];
  return { hari: h, pasaran: p, label: `${h === 'Minggu' ? 'Ahad' : h} ${p}` };
}

/** Tanggal ISO terdekat (mulai dari hariIniIso) yang jatuh pada nama hari target. */
function getIsoUntukHari(hariIniIso, targetHari) {
  const m = String(hariIniIso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  const base = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : new Date();
  const curIdx = base.getUTCDay();
  const tgtIdx = JAWA_HARI.indexOf(targetHari);
  if (tgtIdx >= 0) {
    let diff = tgtIdx - curIdx;
    if (diff < -3) diff += 7;
    if (diff > 3) diff -= 7;
    base.setUTCDate(base.getUTCDate() + diff);
  }
  return base.toISOString().slice(0, 10);
}

/** Agenda otomatis berdasarkan weton Jawa: Kamis Pon & Ahad Pahing (siklus 35 hari). */
function getAgendaPasaran(iso) {
  const jw = getPasaranJawa(iso);
  if (jw.hari === 'Kamis' && jw.pasaran === 'Pon') {
    return {
      id_agenda: `auto-kamis-pon-${iso}`,
      judul: 'Pakaian Adat Kamis Pon',
      kategori: 'Kegiatan',
      tanggal_mulai: iso,
      tanggal_selesai: iso,
      jam_mulai: '',
      jam_selesai: '',
      deskripsi: 'Hari Kamis Pon: guru, pegawai, dan siswa mengenakan pakaian adat.',
      target_kelas: '',
      milik_saya: false,
      tampil: true,
      _otomatis: true
    };
  }
  if (jw.hari === 'Minggu' && jw.pasaran === 'Pahing') {
    return {
      id_agenda: `auto-ahad-pahing-${iso}`,
      judul: 'Pengajian Ahad Pahing',
      kategori: 'Kegiatan',
      tanggal_mulai: iso,
      tanggal_selesai: iso,
      jam_mulai: '',
      jam_selesai: '',
      deskripsi: 'Pengajian rutin Ahad Pahing.',
      target_kelas: '',
      milik_saya: false,
      tampil: true,
      _otomatis: true
    };
  }
  return null;
}

/** Penanda agenda otomatis khusus guru/pegawai: Tgl 17 (Korpri) & Tgl 25 (PGRI) jika bukan libur & bukan Kamis Pon. */
function getAgendaSeragamTanggal(iso) {
  if (!isStaff()) return null;
  const m = String(iso || '').match(/^\d{4}-\d{2}-(\d{2})$/);
  if (!m) return null;
  const tgl = Number(m[1]);
  if (tgl !== 17 && tgl !== 25) return null;
  const jw = getPasaranJawa(iso);
  const b = AppState.beranda || {};
  if (jw.hari === 'Minggu' || (jw.hari === 'Sabtu' && !!b.lima_hari_sekolah)) return null;
  if (jw.hari === 'Kamis' && jw.pasaran === 'Pon') return null;
  const nama = tgl === 17 ? 'Korpri' : 'PGRI';
  return {
    id_agenda: `auto-${nama.toLowerCase()}-${iso}`,
    judul: `Seragam ${nama}`,
    kategori: 'Kegiatan',
    tanggal_mulai: iso,
    tanggal_selesai: iso,
    jam_mulai: '',
    jam_selesai: '',
    deskripsi: `Tanggal ${tgl}: guru/pegawai mengenakan seragam ${nama}.`,
    target_kelas: '',
    milik_saya: false,
    tampil: true,
    _otomatis: true
  };
}

function isSeragamBerotasi(rawSeragam, hari, mapel) {
  if (!isStaff()) return false;
  const cfg = ((AppState.beranda || {}).jadwal_cfg) || {};
  if (hari === 'Kamis') return true;
  if (hari === 'Jumat' && !String(cfg.guru_jumat || '').trim()) return true;
  return false;
}

function resolveSeragamPekan(rawSeragam, hari, mingguKe, mapel, tanggalIso) {
  const s = String(rawSeragam || '').trim();
  const b = AppState.beranda || {};
  const cfg = b.jadwal_cfg || {};
  const iso = tanggalIso || getIsoUntukHari(b.hari_ini, hari);
  const jw = getPasaranJawa(iso);
  // Kamis Pon berlaku untuk semua (guru & siswa), prioritas di atas tgl 17/25
  if (hari === 'Kamis' && jw.pasaran === 'Pon') {
    return String(cfg.kamis_pon || 'Pakaian Adat (Kamis Pon)').trim();
  }
  // Aturan seragam khusus guru/pegawai (siswa mengikuti Sheet)
  if (!isStaff()) return s;
  // Tanggal 17 = Korpri, tanggal 25 = PGRI (hanya jika tidak libur)
  const dm = String(iso || '').match(/^\d{4}-\d{2}-(\d{2})$/);
  const tglNum = dm ? Number(dm[1]) : 0;
  const isLiburIni = (jw.hari === 'Minggu') || (jw.hari === 'Sabtu' && !!b.lima_hari_sekolah) || (iso === b.hari_ini && !!String(b.libur_hari_ini || '').trim());
  if (!isLiburIni && tglNum === 17) return String(cfg.tgl_17 || 'Korpri (Tgl 17)').trim();
  if (!isLiburIni && tglNum === 25) return String(cfg.tgl_25 || 'PGRI (Tgl 25)').trim();
  const batikList = jadwalCfgList(cfg.seragam_batik, DEF_BATIK_PEKAN);
  const orList = jadwalCfgList(cfg.seragam_olahraga, DEF_OR_PEKAN);
  const idx = Math.min(Math.max(1, mingguKe || 1), 5) - 1;
  // Seragam harian guru/pegawai dari Konfigurasi Sheet (Kaos Olahraga hanya Jumat; jam PJOK ikut siswa di Sheet)
  if (hari === 'Senin') return String(cfg.guru_senin || 'Keki').trim();
  if (hari === 'Selasa') return String(cfg.guru_selasa || 'Biru').trim();
  if (hari === 'Rabu') return String(cfg.guru_rabu || 'Putih Hitam').trim();
  if (hari === 'Kamis') return batikList[idx] || batikList[batikList.length - 1] || s;
  if (hari === 'Jumat') {
    const customJumat = String(cfg.guru_jumat || '').trim();
    return customJumat || orList[idx] || orList[orList.length - 1] || s;
  }
  return s;
}

function getPiketHari(hari) {
  const cfgPiket = ((AppState.beranda || {}).jadwal_cfg || {}).piket || {};
  const raw = String(cfgPiket[hari] || DEF_PIKET_PAGI[hari] || '').trim();
  return raw ? raw.split(';').map(s => s.trim()).filter(Boolean) : [];
}

function normNamaGuru(s) {
  return String(s || '').toLowerCase()
    .replace(/\b(s\.pd(\.sd|\.i)?|m\.pd|s\.ag|s\.si|s\.kom|s\.or|gr|hj|h)\b\.?/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function isJadwalGuruCocok(guruPengampu, namaUser) {
  const g = normNamaGuru(guruPengampu);
  const u = normNamaGuru(namaUser);
  if (!g || !u) return false;
  if (g.includes(u) || u.includes(g)) return true;
  const ut = u.split(' ').filter(w => w.length >= 3);
  return ut.length >= 1 && ut.every(w => g.includes(w));
}

function renderJadwalView() {
  const b = AppState.beranda || {};
  const allJadwal = b.jadwal || [];
  const classes = getAvailableClasses();
  if (!classes.length) {
    return `<div class="space-y-4 view-enter">
      <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran</h2>
      <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Kelas ananda belum terdeteksi, jadi jadwal belum bisa ditampilkan. Hubungi guru kelas atau admin untuk memeriksa data siswa pada akun Anda.
      </div></div>`;
  }
  const selKelas = kelasTerpilih(AppState.selectedKelasJadwal, classes);
  const hariAktif = b.lima_hari_sekolah ? HARI_LIST.slice(0, 5) : HARI_LIST;
  const hariIniNama = namaHariIni(b.hari_ini);
  const selHari = hariAktif.includes(AppState.selectedHariJadwal) ? AppState.selectedHariJadwal : (hariAktif.includes(hariIniNama) ? hariIniNama : hariAktif[0]);
  const PENDEK = { Senin: 'Sen', Selasa: 'Sel', Rabu: 'Rab', Kamis: 'Kam', Jumat: 'Jum', Sabtu: 'Sab', Minggu: 'Min' };

  const canMySched = isStaff() && classes.length > 1;
  const modeSaya = canMySched && AppState.jadwalMode === 'saya';
  const namaLogin = (AppState.user && AppState.user.nama_tampilan) || '';
  const selIso = getIsoUntukHari(b.hari_ini, selHari);
  const selPasaran = getPasaranJawa(selIso);
  const isKamisPon = selHari === 'Kamis' && selPasaran.pasaran === 'Pon';
  const mingguKe = jadwalMingguKe(b.hari_ini, selHari);
  const piketList = isStaff() ? getPiketHari(selHari) : [];

  let filtered = allJadwal.filter(j => j.hari === selHari);
  if (modeSaya) {
    filtered = filtered.filter(j => isJadwalGuruCocok(j.guru_pengampu, namaLogin));
    filtered.sort((a, b2) => {
      const ra = typeof parseJamRange === 'function' ? parseJamRange(a.waktu_belajar) : null;
      const rb = typeof parseJamRange === 'function' ? parseJamRange(b2.waktu_belajar) : null;
      return (ra ? ra.start : 9999) - (rb ? rb.start : 9999);
    });
  } else {
    filtered = filtered.filter(j => String(j.kelas).toUpperCase() === String(selKelas).toUpperCase());
  }
  const ordered = (!modeSaya && typeof withIstirahatRows === 'function') ? withIstirahatRows(filtered) : filtered;
  const seragamResolved = filtered.map(j => resolveSeragamPekan(j.seragam, selHari, mingguKe, j.mata_pelajaran, selIso)).filter(Boolean);
  const seragamUnik = Array.from(new Set(seragamResolved));
  const seragamUtama = (!modeSaya && seragamUnik.length) ? seragamUnik.join(' · ') : '';
  const selTglNum = Number((selIso.match(/-(\d{2})$/) || [])[1] || 0);
  const isKorpriPgri = isStaff() && (selTglNum === 17 || selTglNum === 25);
  const showMingguKe = isStaff() && !isKamisPon && !isKorpriPgri && filtered.some(j => isSeragamBerotasi(j.seragam, selHari, j.mata_pelajaran));

  const nowMs = typeof serverNow === 'function' ? serverNow() : Date.now();
  const dNow = new Date(nowMs);
  const minsNow = dNow.getHours() * 60 + dNow.getMinutes();
  const liburAgenda = String(b.libur_hari_ini || '').trim();
  const isWeekend = hariIniNama === 'Minggu' || (hariIniNama === 'Sabtu' && b.lima_hari_sekolah);
  const isTodayHoliday = selHari === hariIniNama && (isWeekend || !!liburAgenda);

  return `
    <div class="max-w-4xl mx-auto space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="min-w-0">
          <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran</h2>
          <p class="text-xs text-slate-500">Urutan jam belajar harian & info seragam.</p>
        </div>
        <div class="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
          ${canMySched ? `
            <div class="grid grid-cols-2 sm:inline-flex p-0.5 rounded-xl bg-slate-100 border border-slate-200 text-xs sm:text-[11px] font-bold w-full sm:w-auto">
              <button type="button" onclick="AppState.jadwalMode='kelas'; renderApp()"
                class="px-3 py-2 sm:py-1.5 rounded-lg transition text-center ${!modeSaya ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Per Kelas</button>
              <button type="button" onclick="AppState.jadwalMode='saya'; renderApp()"
                class="px-3 py-2 sm:py-1.5 rounded-lg transition text-center ${modeSaya ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Jadwal Saya</button>
            </div>
          ` : ''}
          <div class="flex items-center gap-2 w-full sm:w-auto">
            ${(!modeSaya && classes.length > 1) ? `
              <select data-tone="emerald" onchange="AppState.selectedKelasJadwal=this.value; renderApp()" aria-label="Pilih Kelas"
                class="flex-1 min-w-0 sm:flex-none px-3 py-2 rounded-xl border border-emerald-200 text-xs font-bold bg-emerald-50 text-emerald-900">
                ${classes.map(k => `<option value="${esc(k)}" ${k === selKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
              </select>
            ` : (!modeSaya ? `<span class="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-brand-50 text-brand-800 border border-brand-200 text-xs font-bold">Kelas ${esc(selKelas)}</span>` : '')}
            ${isAdminUser() ? `
              <button type="button" onclick="openFormJadwalModal()"
                class="ml-auto shrink-0 justify-center px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <i class="ph-bold ph-plus"></i><span>Tambah</span>
              </button>
            ` : ''}
          </div>
        </div>
      </div>

      ${(liburAgenda || isWeekend) ? `
        <div class="rounded-2xl border border-brand-200 bg-brand-50 p-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center shrink-0">${sisIcon('i-cal', 20)}</div>
            <div class="min-w-0">
              <div class="text-sm font-extrabold text-brand-900">${esc(liburAgenda || 'Selamat berlibur!')}</div>
              <div class="text-xs text-brand-800">${liburAgenda ? `Sesuai agenda sekolah, hari ${esc(hariIniNama)} tidak ada kegiatan belajar mengajar.` : `Hari ${esc(hariIniNama)} libur sekolah. Pembelajaran berlanjut hari Senin.`}</div>
            </div>
          </div>
          ${liburAgenda ? `<button type="button" onclick="switchTab('agenda')" class="px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-brand-800 text-xs font-bold shrink-0 hover:bg-brand-100 transition">Agenda</button>` : ''}
        </div>
      ` : ''}

      <!-- Tab Hari model kapsul -->
      <div class="sis-card p-1.5 grid gap-1" style="grid-template-columns:repeat(${Math.min(hariAktif.length,6)},minmax(0,1fr))">
        ${hariAktif.map(h => {
          const aktif = h === selHari;
          const isToday = h === hariIniNama;
          return `
            <button type="button" onclick="AppState.selectedHariJadwal='${h}'; renderApp()"
              class="relative py-2.5 px-1 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${aktif ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">
              <span class="sis-day-short">${esc(PENDEK[h] || h)}</span>
              <span class="sis-day-long">${esc(h)}</span>
              ${isToday ? `<span class="w-1.5 h-1.5 rounded-full ${aktif ? 'bg-amber-300' : 'bg-brand-600'} shrink-0" aria-label="Hari ini"></span>` : ''}
            </button>`;
        }).join('')}
      </div>

      ${(seragamUtama || piketList.length) ? `
        <div class="sis-info-strip">
          ${seragamUtama ? `
            <div class="sis-info-strip-row">
              <span class="inline-flex items-center gap-1.5 text-amber-800 font-bold shrink-0">
                ${sisIcon('i-star', 15)}
                <span>Seragam${showMingguKe ? ` <span class="font-medium opacity-75">(Mgg ${mingguKe})</span>` : ''}</span>
              </span>
              <span class="font-extrabold text-slate-900 text-right">${esc(seragamUtama)}</span>
            </div>
          ` : ''}
          ${piketList.length ? `
            <div class="sis-info-strip-row">
              <span class="text-brand-800 font-bold shrink-0">Piket Pagi</span>
              <span class="font-semibold text-slate-700 text-right leading-snug">${piketList.map(esc).join(' · ')}</span>
            </div>
          ` : ''}
        </div>
      ` : ''}

      <!-- Timeline Harian (dengan penggabungan visual jam berurutan sama) -->
      ${(() => {
        const grouped = [];
        for (const item of ordered) {
          if (item._istirahat) { grouped.push(item); continue; }
          const prev = grouped[grouped.length - 1];
          const rng = typeof parseJamRange === 'function' ? parseJamRange(item.waktu_belajar) : null;
          if (prev && !prev._istirahat &&
              String(prev.mata_pelajaran || '').trim() === String(item.mata_pelajaran || '').trim() &&
              String(prev.guru_pengampu || '').trim() === String(item.guru_pengampu || '').trim() &&
              String(prev.kelas || '') === String(item.kelas || '') &&
              String(prev.link_mpi || '') === String(item.link_mpi || '') &&
              prev._endMin !== undefined && rng && rng.start === prev._endMin) {
            prev._slots.push(item);
            prev._endMin = rng.end;
            prev._endLbl = rng.label.split('–').map(s => s.trim())[1] || '';
          } else {
            const tp = rng ? rng.label.split('–').map(s => s.trim()) : [item.waktu_belajar || '-', ''];
            grouped.push(Object.assign({}, item, {
              _slots: [item],
              _startMin: rng ? rng.start : undefined,
              _endMin: rng ? rng.end : undefined,
              _startLbl: tp[0] || '',
              _endLbl: tp[1] || ''
            }));
          }
        }
        return grouped.length ? `
        <div class="sis-tl">
          ${grouped.map((j, idx) => {
            const posCls = grouped.length === 1 ? 'is-only' : (idx === 0 ? 'is-first' : (idx === grouped.length - 1 ? 'is-last' : ''));
            if (j._istirahat) {
              const parts = String(j.label || '').split('–').map(s => s.trim());
              return `
                <div class="sis-tl-row is-break ${posCls}">
                  <div class="sis-tl-time">
                    <div class="t-start">${esc(parts[0] || '')}</div>
                    ${parts[1] ? `<div class="t-end">${esc(parts[1])}</div>` : ''}
                  </div>
                  <div class="sis-tl-rail"><span class="sis-tl-dot"></span></div>
                  <div class="sis-tl-body">
                    <div class="sis-tl-break">
                      <span class="inline-flex items-center gap-1.5 text-xs font-bold"><i class="ph-bold ph-coffee"></i>Istirahat</span>
                      <span class="text-xs font-semibold">${esc(j.durasi)} mnt</span>
                    </div>
                  </div>
                </div>`;
            }
            const isLive = !isTodayHoliday && selHari === hariIniNama && j._startMin !== undefined && minsNow >= j._startMin && minsNow < j._endMin;
            const seragamItem = resolveSeragamPekan(j.seragam, selHari, mingguKe, j.mata_pelajaran, selIso);
            const showSeragam = seragamItem && (!seragamUtama || modeSaya);
            const jpCount = j._slots.length;
            const menuId = 'jdl-kb-' + idx;
            return `
              <div class="sis-tl-row ${isLive ? 'is-live' : ''} ${posCls}">
                <div class="sis-tl-time">
                  <div class="t-start">${esc(j._startLbl)}</div>
                  ${j._endLbl ? `<div class="t-end">${esc(j._endLbl)}</div>` : ''}
                </div>
                <div class="sis-tl-rail"><span class="sis-tl-dot"></span></div>
                <div class="sis-tl-body">
                  <div class="sis-tl-card">
                    <div class="min-w-0">
                      ${isLive ? `<span class="sis-live-badge mb-1.5"><i class="sis-live-dot"></i>Sedang berlangsung</span>` : ''}
                      <div class="flex items-center gap-2 flex-wrap">
                        <h3 class="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">${esc(j.mata_pelajaran)}</h3>
                        ${jpCount > 1 ? `<span class="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">${jpCount} JP</span>` : ''}
                      </div>
                      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sis-mute mt-0.5">
                        ${modeSaya ? `<span class="px-2 py-0.5 rounded-md bg-brand-100 text-brand-800 text-[11px] font-bold">Kls ${esc(j.kelas)}</span>` : ''}
                        <span class="inline-flex items-start gap-1 leading-snug"><span class="mt-0.5 shrink-0">${sisIcon('i-user', 13)}</span><span>${esc(j.guru_pengampu || '-')}</span></span>
                        ${showSeragam ? `<span class="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">${esc(seragamItem)}</span>` : ''}
                      </div>
                    </div>
                    <div class="flex items-center justify-end gap-1 shrink-0">
                      ${safeHref(j.link_mpi) ? `
                        <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                          class="px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition">
                          MPI
                        </a>
                      ` : ''}
                      ${isAdminUser() ? `
                        <div class="sis-kebab-wrap">
                          <button type="button" class="sis-kebab-btn" aria-label="Menu jadwal" onclick="event.stopPropagation();document.querySelectorAll('.sis-kebab-pop').forEach(p=>{if(p.id!=='${menuId}')p.hidden=true});const m=document.getElementById('${menuId}');if(m)m.hidden=!m.hidden">
                            <i class="ph-bold ph-dots-three-vertical"></i>
                          </button>
                          <div id="${menuId}" class="sis-kebab-pop" hidden>
                            ${j._slots.map((sl, si) => `
                              <button type="button" onclick="openFormJadwalModal(${ja(sl.id_jadwal)})">
                                <i class="ph ph-pencil-simple"></i><span>Ubah${jpCount > 1 ? ' jam ' + (si + 1) : ''}</span>
                              </button>
                              <button type="button" class="is-danger" onclick="confirmHapusJadwal(${ja(sl.id_jadwal)})">
                                <i class="ph ph-trash"></i><span>Hapus${jpCount > 1 ? ' jam ' + (si + 1) : ''}</span>
                              </button>
                            `).join('')}
                          </div>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>
              </div>`;
          }).join('')}
        </div>
      ` : `
        <div class="sis-card p-10 text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mb-2">${sisIcon('i-clock', 24)}</div>
          <p class="text-sm font-bold text-slate-700">Belum ada jadwal</p>
          <p class="text-xs sis-mute mt-0.5">Tidak ada jadwal pelajaran untuk Kelas ${esc(selKelas)} pada hari ${esc(selHari)}.</p>
        </div>
      `; })()}
    </div>
  `;
}

function openFormJadwalModal(idJadwal = '') {
  if (!isAdminUser()) return;
  const b = AppState.beranda || {};
  const existing = idJadwal ? (b.jadwal || []).find(x => x.id_jadwal === idJadwal) : null;
  const classes = getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-jadwal" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
            <select name="kelas" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${(existing ? existing.kelas : AppState.selectedKelasJadwal) === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Hari</label>
            <select name="hari" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${HARI_LIST.map(h => `<option value="${h}" ${(existing ? existing.hari : AppState.selectedHariJadwal) === h ? 'selected' : ''}>${h}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Waktu Belajar</label>
          <input type="text" name="waktu_belajar" value="${esc(existing ? existing.waktu_belajar : '07.30 - 09.00')}"
            placeholder="Contoh: 07.30 - 09.00" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
          <input type="text" name="mata_pelajaran" required value="${esc(existing ? existing.mata_pelajaran : '')}"
            placeholder="Contoh: Matematika / IPAS" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Guru Pengampu</label>
            <input type="text" name="guru_pengampu" value="${esc(existing ? existing.guru_pengampu : AppState.user.nama_tampilan)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Seragam</label>
            <input type="text" name="seragam" value="${esc(existing ? existing.seragam : '')}"
              placeholder="Contoh: Merah Putih / Batik" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tautan Materi MPI (Opsional, https://)</label>
          <input type="url" name="link_mpi" value="${esc(existing ? existing.link_mpi : '')}"
            placeholder="https://..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-jadwal" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Jadwal</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-jadwal').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-jadwal');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    const res = existing
      ? await ApiClient.post('edit_jadwal', Object.assign({ id_jadwal: existing.id_jadwal }, payload))
      : await ApiClient.post('tambah_jadwal', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Jadwal berhasil disimpan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan jadwal.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Jadwal';
    }
  };
}

function confirmHapusJadwal(idJadwal) {
  if (!isAdminUser()) return;
  openConfirmModal({
    title: 'Hapus Jadwal Pelajaran?',
    message: 'Data jadwal ini akan dihapus permanen.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_jadwal', { id_jadwal: idJadwal });
      if (res && res.ok) {
        showToast('Jadwal dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus jadwal.', 'error');
      }
    }
  });
}

/* ==========================================================================
 *  13. HALAMAN INFO SEKOLAH, NOTIFIKASI & STATISTIK BACA
 * ======================================================================== */
function renderInfoView() {
  const b = AppState.beranda || { info: [], notifikasi: [] };
  const infos = b.info || [];
  const notifs = b.notifikasi || [];

  // Halaman khusus Notifikasi (dibuka dari ikon lonceng)
  if (AppState.infoSubTab === 'notifikasi') {
    const unread = notifs.filter(n => !n._sudah_baca).length;
    const backTab = AppState._prevTab && AppState._prevTab !== 'info' ? AppState._prevTab : 'beranda';
    return `
      <div class="max-w-3xl mx-auto space-y-4 view-enter">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <button type="button" onclick="switchTab(${ja(backTab)})" aria-label="Kembali" class="sis-back-btn shrink-0">
              ${sisIcon('i-back', 20)}
            </button>
            <div class="min-w-0">
              <h2 class="text-lg font-extrabold text-slate-900 truncate">Notifikasi Masuk</h2>
              <p class="text-xs text-slate-500 truncate">${unread ? `${unread} belum dibaca` : 'Semua notifikasi sudah dibaca'}</p>
            </div>
          </div>
          ${unread ? `<button type="button" onclick="tandaiSemuaNotifDibaca()" class="px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs font-bold whitespace-nowrap shrink-0 transition">Tandai dibaca</button>` : ''}
        </div>

        <div class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-2.5">
          ${notifs.length ? notifs.map(n => `
            <button type="button" onclick="openNotifDetail(${ja(n.id_notif)})" class="w-full text-left p-3.5 rounded-2xl border transition ${n._sudah_baca ? 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/60' : 'border-brand-200 bg-brand-50/60 hover:bg-brand-50'}">
              <div class="flex items-center justify-between gap-2">
                <span class="flex items-center gap-1.5">
                  ${n._sudah_baca ? '' : '<span class="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>'}
                  <span class="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-100 text-brand-800">${esc(n.sumber_app)}</span>
                </span>
                <span class="text-[11px] text-slate-400">${esc(n.waktu)}</span>
              </div>
              <div class="text-sm ${n._sudah_baca ? 'font-semibold' : 'font-extrabold'} text-slate-900 mt-1">${esc(n.judul)}</div>
              <p class="text-xs text-slate-600 mt-0.5 line-clamp-2">${esc(n.ringkasan)}</p>
            </button>
          `).join('') : `
            <div class="text-center py-10">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mb-2">${sisIcon('i-bell', 24)}</div>
              <p class="text-sm font-bold text-slate-700">Belum ada notifikasi</p>
              <p class="text-xs text-slate-500 mt-0.5">Pemberitahuan izin, koreksi data, dan info baru akan muncul di sini.</p>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // Halaman khusus Pengumuman Sekolah
  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Pengumuman Sekolah</h2>
          <p class="text-xs text-slate-500">Informasi dan pemberitahuan resmi dari sekolah untuk kelas Anda.</p>
        </div>
        ${isStaff() ? `
          <div class="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
            <button type="button" onclick="openStatistikBacaModal()"
              class="px-3.5 py-2.5 sm:py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5">
              ${sisIcon('i-chart', 16)}
              <span>Statistik Baca</span>
            </button>
            <button type="button" onclick="openFormInfoModal()"
              class="px-3.5 py-2.5 sm:py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
              <i class="ph-bold ph-plus"></i>
              <span>Buat Info</span>
            </button>
          </div>
        ` : ''}
      </div>

      <div class="space-y-3">
        ${infos.length ? infos.map(inf => `
          <article class="bg-white rounded-3xl border ${inf._sudah_baca ? 'border-slate-200' : 'border-brand-300 ring-1 ring-brand-100'} p-5 shadow-sm cursor-pointer" onclick="if(!event.target.closest('a,button'))openInfoDetailModal(${ja(inf.id_info)})">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-800 border border-brand-200">
                  ${esc(inf.kategori)}
                </span>
                ${isStaff() ? `<span class="text-xs font-semibold text-slate-500">Sasaran: ${esc(sasaranLabel(inf.target_kelas))}</span>` : (inf.target_kelas && !['SEMUA','ALL'].includes(String(inf.target_kelas).toUpperCase()) ? `<span class="text-xs font-semibold text-slate-500">${esc(sasaranLabel(inf.target_kelas))}</span>` : '')}
              </div>
              <span class="text-xs text-slate-400">${esc(inf.waktu_buat)}</span>
            </div>
            <h3 class="text-base font-extrabold text-slate-900 mt-2">${!inf._sudah_baca ? '<span class="inline-block w-2 h-2 rounded-full bg-brand-600 mr-1.5 align-middle"></span>' : ''}${esc(inf.judul)}</h3>
            <p class="text-xs sm:text-sm text-slate-700 mt-2 whitespace-pre-line leading-relaxed" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(inf.isi_pesan)}</p>
            <button type="button" onclick="openInfoDetailModal(${ja(inf.id_info)})" class="text-xs font-bold text-brand-700 mt-1.5 no-underline hover:opacity-80 transition-opacity">Baca selengkapnya</button>

            <div class="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
              <div class="flex items-center gap-3">
                <span class="text-xs text-slate-500">Oleh: <strong>${esc(inf.nama_penulis)}</strong></span>
                ${safeHref(inf.lampiran_url) ? `
                  <a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">
                    <i class="ph-bold ph-paperclip"></i><span>Buka Lampiran</span>
                  </a>
                ` : ''}
              </div>
              ${isStaff() && (AppState.user.peran === 'admin' || inf._milik) ? `
                <div class="flex gap-2">
                  <button type="button" onclick="openFormInfoModal(${ja(inf.id_info)})"
                    class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">Edit</button>
                  <button type="button" onclick="confirmHapusInfo(${ja(inf.id_info)})"
                    class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700">Hapus</button>
                </div>
              ` : ''}
            </div>
          </article>
        `).join('') : `
          <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <p class="text-xs text-slate-500">Belum ada pengumuman yang tersedia.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function tandaiNotifLokal(ids) {
  const b = AppState.beranda; if (!b) return [];
  const baru = [];
  (b.notifikasi || []).forEach(n => {
    if (ids.includes(n.id_notif) && !n._sudah_baca) { n._sudah_baca = true; baru.push(n.id_notif); }
  });
  if (baru.length) {
    b.belum_dibaca = Math.max(0, (b.belum_dibaca || 0) - baru.length);
    CacheStore.set('beranda', b);
    try { Badge.sync(); } catch (_) {}
    ApiClient.post('tandai_baca', { ids: baru }).catch(() => {});
  }
  return baru;
}
function tandaiSemuaNotifDibaca() {
  const b = AppState.beranda; if (!b) return;
  const n = tandaiNotifLokal((b.notifikasi || []).map(x => x.id_notif));
  if (n.length) showToast(n.length + ' notifikasi ditandai sudah dibaca.', 'success');
  renderApp();
}
function openNotifDetail(idNotif) {
  const b = AppState.beranda || {};
  const n = (b.notifikasi || []).find(x => x.id_notif === idNotif);
  if (!n) return;
  const ref = n.ref_id || '';
  const src = String(n.sumber_app || '').toUpperCase();
  let buka = '';
  if (ref && src === 'INFO_SEKOLAH' && (b.info || []).some(i => i.id_info === ref)) buka = `closeModal(); openInfoDetailModal(${ja(ref)})`;
  else if (ref && src === 'BERITA') buka = `closeModal(); openBeritaDetail(${ja(ref)})`;
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div class="min-w-0">
          <span class="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-sky-100 text-sky-800">${esc(n.sumber_app)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-2 leading-snug">${esc(n.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(n.waktu)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(n.ringkasan)}</div>
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        ${buka ? `<button type="button" onclick="${buka}" class="px-4 py-2.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-100 text-xs font-bold">Buka selengkapnya</button>` : ''}
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${n._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiNotifLokal([${ja(idNotif)}]); closeModal(); renderApp(); showToast('Ditandai sudah dibaca.','success')" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>`, 'max-w-md');
}
function tandaiInfoDibaca(idInfo) {
  const b = AppState.beranda; if (!b) return;
  const inf = (b.info || []).find(x => x.id_info === idInfo);
  if (inf && !inf._sudah_baca) {
    inf._sudah_baca = true;
    if (b.info_belum_dibaca > 0) b.info_belum_dibaca--;
    CacheStore.set('beranda', b);
    ApiClient.post('tandai_baca', { ids: [idInfo] }).catch(() => {});
  }
  closeModal(); renderApp(); showToast('Ditandai sudah dibaca.', 'success');
}

function openInfoDetailModal(idInfo) {
  const inf = (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo);
  if (!inf) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-800">${esc(inf.kategori)} • ${esc(sasaranLabel(inf.target_kelas))}</span>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-2">${esc(inf.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(inf.waktu_buat)} • Oleh ${esc(inf.nama_penulis)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(inf.isi_pesan)}</div>
      ${safeHref(inf.lampiran_url) ? `
        <div class="mt-4 pt-3 border-t border-slate-100">
          <a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold">
            <i class="ph-bold ph-paperclip"></i><span>Buka Lampiran</span>
          </a>
        </div>
      ` : ''}
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${inf._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiInfoDibaca(${ja(idInfo)})" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>
  `);
}

function openFormInfoModal(idInfo = '') {
  const existing = idInfo ? (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo) : null;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Pengumuman' : 'Terbitkan Pengumuman Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-info" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_INFO_LIST.map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
            <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${existing && existing.target_kelas === k ? 'selected' : ''}>${k === 'SEMUA' ? 'Semua Kelas' : 'Kelas ' + esc(k)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Pengumuman</label>
          <input type="text" name="judul" required minlength="3" maxlength="160" value="${esc(existing ? existing.judul : '')}"
            placeholder="Judul pengumuman..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
          <textarea name="isi_pesan" rows="4" required minlength="5"
            placeholder="Tuliskan isi pengumuman secara lengkap..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.isi_pesan : '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lampiran Gambar (Opsional)</label>
          <input type="file" id="info-file-input" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="lampiran_url" id="info-lampiran-url" value="${esc(existing ? existing.lampiran_url : '')}" />
          <div id="info-upload-st" class="text-[11px] text-slate-500 mt-1">${existing && existing.lampiran_url ? 'Lampiran terpasang.' : ''}</div>
        </div>
        ${!existing ? `
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="kirim_notif" checked class="rounded text-brand-700" />
            <span>Kirim notifikasi push ke orang tua / siswa sasaran</span>
          </label>
        ` : ''}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-info" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">
            ${existing ? 'Simpan' : 'Terbitkan'}
          </button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('info-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('info-upload-st');
    st.textContent = 'Mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'info' });
      if (up && up.ok) {
        document.getElementById('info-lampiran-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-info').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-info');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = {
      kategori: fd.get('kategori'),
      target_kelas: fd.get('target_kelas'),
      judul: fd.get('judul'),
      isi_pesan: fd.get('isi_pesan'),
      lampiran_url: fd.get('lampiran_url'),
      kirim_notif: Boolean(fd.get('kirim_notif'))
    };
    const res = existing
      ? await ApiClient.post('edit_info', Object.assign({ id_info: existing.id_info }, payload))
      : await ApiClient.post('tambah_info', payload);
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengumuman diperbarui.' : 'Pengumuman diterbitkan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan pengumuman.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan' : 'Terbitkan';
    }
  };
}

function confirmHapusInfo(idInfo) {
  openConfirmModal({
    title: 'Hapus Pengumuman?',
    message: 'Pengumuman beserta lampirannya akan dihapus.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_info', { id_info: idInfo });
      if (res && res.ok) {
        showToast('Pengumuman dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus.', 'error');
      }
    }
  });
}

async function openStatistikBacaModal() {
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Statistik Keterbacaan Pengumuman</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div id="stat-baca-body" class="mt-4 space-y-3 text-xs text-slate-500">${Skel.list(2)}</div>
    </div>
  `, 'max-w-xl');

  const res = await ApiClient.post('statistik_baca', {});
  const container = document.getElementById('stat-baca-body');
  if (!container) return;
  if (!res || !res.ok || !res.statistik || !res.statistik.length) {
    container.innerHTML = '<p class="text-center py-6">Belum ada data statistik keterbacaan.</p>';
    return;
  }
  container.innerHTML = res.statistik.map(st => `
    <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50">
      <div class="flex items-center justify-between gap-2">
        <div class="font-bold text-slate-900 text-sm">${esc(st.judul)}</div>
        <span class="px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 font-bold">${st.dibaca}/${st.total} (${st.persen}%)</span>
      </div>
      <div class="w-full h-2 rounded-full bg-slate-200 mt-2 overflow-hidden">
        <div class="h-full bg-emerald-500" style="width:${st.persen}%"></div>
      </div>
      ${st.belum_dibaca && st.belum_dibaca.length ? `
        <details class="mt-2">
          <summary class="cursor-pointer text-[11px] font-semibold text-amber-700">Belum membaca (${st.belum_dibaca.length} wali murid)</summary>
          <p class="mt-1 text-[11px] text-slate-600 leading-relaxed">${esc(st.belum_dibaca.join(', '))}</p>
        </details>
      ` : `<div class="mt-1.5 text-[11px] text-emerald-700 font-semibold">✓ Seluruh sasaran telah membaca.</div>`}
    </div>
  `).join('');
}

if (typeof document !== 'undefined' && !window._sisKebabBound) { window._sisKebabBound = true; document.addEventListener('click', () => document.querySelectorAll('.sis-kebab-pop').forEach(p => { p.hidden = true; })); }
