'use strict';

/* ==========================================================================
 *  10. HALAMAN BERANDA (ORANG TUA / SISWA & OPERASIONAL GURU/ADMIN)
 * ======================================================================== */

/* ===== Desain gaya aplikasi layanan: ubin menu berwarna ===== */
const TILE_STYLE = {
  beranda: 'bg-brand-50 text-brand-700', operasional: 'bg-emerald-50 text-emerald-600', info: 'bg-amber-50 text-amber-600',
  dokumen: 'bg-sky-50 text-sky-600', jadwal: 'bg-indigo-50 text-indigo-600', berita: 'bg-rose-50 text-rose-600',
  galeri: 'bg-violet-50 text-violet-600', laporan: 'bg-orange-50 text-orange-600', skm: 'bg-teal-50 text-teal-600',
  anak: 'bg-pink-50 text-pink-600', agenda: 'bg-cyan-50 text-cyan-700', karya: 'bg-fuchsia-50 text-fuchsia-600'
};
const TILE_SVG = {
  beranda: 'i-home', operasional: 'i-check', rekap: 'i-chart', izin: 'i-send', info: 'i-mega',
  dokumen: 'i-doc', jadwal: 'i-clock', agenda: 'i-cal', berita: 'i-news', galeri: 'i-img',
  karya: 'i-palette', laporan: 'i-shield', skm: 'i-chart', anak: 'i-kids', belajar: 'i-book',
  ujian: 'i-edit', mpi: 'i-book', profil: 'i-user', persuratan: 'i-doc', kartu_pelajar: 'i-doc', akun: 'i-shield', koreksi: 'i-edit', akademik: 'i-chart', gembira: 'i-star', kaih7: 'i-check', web: 'i-news', perilaku: 'i-star', _: 'i-grid'
};
const TILE_TONE = {
  operasional: 'sis-tone-t1', rekap: 'sis-tone-t2', izin: 'sis-tone-t3', info: 'sis-tone-t4',
  berita: 'sis-tone-t5', jadwal: 'sis-tone-t1', agenda: 'sis-tone-t3', galeri: 'sis-tone-t4',
  karya: 'sis-tone-t5', dokumen: 'sis-tone-t6', laporan: 'sis-tone-t5', skm: 'sis-tone-t6',
  anak: 'sis-tone-t1', belajar: 'sis-tone-t2', ujian: 'sis-tone-t3', mpi: 'sis-tone-t6',
  profil: 'sis-tone-t2', persuratan: 'sis-tone-t3', kartu_pelajar: 'sis-tone-t2', akun: 'sis-tone-t6', koreksi: 'sis-tone-t6', akademik: 'sis-tone-t1', gembira: 'sis-tone-t5', kaih7: 'sis-tone-t2', web: 'sis-tone-t1', perilaku: 'sis-tone-t5'
};
function tileHtml(it, onclickJs) {
  const svgId = TILE_SVG[it.id] || 'i-grid';
  const tone = TILE_TONE[it.id] || 'sis-tone-t1';
  return `
    <button type="button" onclick="${onclickJs}" class="sis-menu-tile">
      <span class="sis-menu-ic ${tone}">${sisIcon(svgId, 26)}${it.badge > 0 ? `<span class="sis-menu-dot">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
      <span class="sis-menu-lbl">${esc(it.label)}</span>
    </button>`;
}
/** Ubin layanan di beranda: pintasan utama menurut peran + tombol "Semua Menu". */
function renderLayananGrid() {
  const b = AppState.beranda || {};
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const koreksi = AppState.koreksiMenunggu || 0;
  const laporanAktif = b.laporan_aktif || 0;
  const ujianAktif = typeof ujianAktifCount === 'function' ? ujianAktifCount() : 0;
  let tiles;
  if (isAdminUser()) {
    tiles = [
      { id: 'operasional', label: 'Presensi', badge: 0, go: "switchTab('operasional',{guruSubTab:'presensi'})" },
      { id: 'rekap', label: 'Rekap', badge: 0, go: "switchTab('operasional',{guruSubTab:'rekap'})" },
      { id: 'izin', label: 'Izin Siswa', badge: pendingIzin, go: "switchTab('operasional',{guruSubTab:'izin'})" },
      { id: 'gembira', label: 'GEMBIRA', badge: 0, go: "bukaGembira()" },
      { id: 'kaih7', label: '7KAIH', badge: 0, go: "buka7Kaih()" },
      { id: 'web', label: 'Kelola Web', badge: 0, go: "location.href='web.html'" },
      { id: 'persuratan', label: 'Persuratan', badge: 0, go: "switchTab('persuratan')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" }
    ];
  } else if (isStaff()) {
    tiles = [
      { id: 'operasional', label: 'Presensi', badge: 0, go: "switchTab('operasional',{guruSubTab:'presensi'})" },
      { id: 'rekap', label: 'Rekap', badge: 0, go: "switchTab('operasional',{guruSubTab:'rekap'})" },
      { id: 'izin', label: 'Izin Siswa', badge: pendingIzin, go: "switchTab('operasional',{guruSubTab:'izin'})" },
      { id: 'gembira', label: 'GEMBIRA', badge: 0, go: "bukaGembira()" },
      { id: 'kaih7', label: '7KAIH', badge: 0, go: "buka7Kaih()" },
      { id: 'ujian', label: 'Ujian', badge: 0, go: "switchTab('ujian')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'jadwal', label: 'Jadwal', badge: 0, go: "switchTab('jadwal')" }
    ];
  } else if (isSiswa()) {
    tiles = [
      { id: 'belajar', label: 'Belajar', badge: 0, go: "switchTab('belajar')" },
      { id: 'ujian', label: 'Ujian', badge: ujianAktif, go: "switchTab('ujian')" },
      { id: 'jadwal', label: 'Jadwal', badge: 0, go: "switchTab('jadwal')" },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', badge: 0, go: "switchTab('kartu_pelajar')" },
      { id: 'agenda', label: 'Agenda', badge: 0, go: "switchTab('agenda')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'karya', label: 'Karya', badge: 0, go: "switchTab('karya')" },
      { id: 'akademik', label: 'Akademik', badge: 0, go: "switchTab('akademik')" }
    ];
  } else {
    tiles = [
      { id: 'anak', label: 'Ananda', badge: 0, go: "switchTab('anak')" },
      { id: 'izin', label: 'Ajukan Izin', badge: 0, go: "switchTab('anak',{anakSubTab:'izin'})" },
      { id: 'perilaku', label: 'Perilaku', badge: 0, go: "switchTab('anak',{anakSubTab:'gembira'})" },
      { id: 'akademik', label: 'Akademik', badge: 0, go: "switchTab('akademik')" },
      { id: 'persuratan', label: 'Surat', badge: 0, go: "switchTab('persuratan')" },
      { id: 'kartu_pelajar', label: 'Kartu Pelajar', badge: 0, go: "switchTab('kartu_pelajar')" },
      { id: 'info', label: 'Info & Pesan', badge: unreadInfo, go: "switchTab('info')" },
      { id: 'laporan', label: 'Lapor BSAN', badge: laporanAktif, go: "switchTab('laporan')" }
    ];
  }
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-extrabold text-slate-900">Layanan</h3>
        <button type="button" onclick="switchTab('menu')" class="text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua menu →</button>
      </div>
      <div class="sis-card p-4">
        <div class="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-4">
          ${tiles.slice(0, 8).map(t => tileHtml(t, t.go, t.st)).join('')}
        </div>
      </div>
    </section>`;
}

let _bslideIdx = 0, _bslidePauseUntil = 0, _bslideTimer = null;
function sisBeritaGo(idx) {
  const track = document.getElementById('sis-bslide-track');
  if (!track) return;
  const total = track.children.length;
  if (total <= 1) return;
  _bslideIdx = ((idx % total) + total) % total;
  track.scrollTo({ left: _bslideIdx * (track.clientWidth + 12), behavior: 'smooth' });
  sisBeritaSyncDots();
}
function sisBeritaSyncDots() {
  const dots = document.querySelectorAll('#sis-bslide-dots .sis-bslide-dot');
  dots.forEach((d, i) => d.classList.toggle('on', i === _bslideIdx));
}
function sisBeritaPause() { _bslidePauseUntil = Date.now() + 8000; }
function sisBeritaOnScroll(el) {
  if (!el || !el.clientWidth || window.innerWidth >= 640) return;
  const idx = Math.round(el.scrollLeft / (el.clientWidth + 12));
  if (idx !== _bslideIdx && idx >= 0 && idx < el.children.length) {
    _bslideIdx = idx;
    sisBeritaSyncDots();
  }
}
function sisBeritaInitAuto() {
  if (_bslideTimer) return;
  _bslideTimer = setInterval(() => {
    if (document.hidden || window.innerWidth >= 640 || AppState.activeTab !== 'beranda') return;
    if (Date.now() < _bslidePauseUntil) return;
    const track = document.getElementById('sis-bslide-track');
    if (track && track.children.length > 1) sisBeritaGo(_bslideIdx + 1);
  }, 5000);
}

/** Slider berita terbaru di beranda: maks. 3 berita, full-width auto-slide di HP, grid 3 kolom di desktop. */
function renderBeritaSlider() {
  const list = ((AppState.beranda && AppState.beranda.berita_terbaru) || []).slice(0, 3);
  if (!list.length) return '';
  if (_bslideIdx >= list.length) _bslideIdx = 0;
  sisBeritaInitAuto();
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-news', 20)}</span><span>Berita Kegiatan</span></h3>
        <button type="button" onclick="switchTab('berita')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua Berita →</button>
      </div>
      <div id="sis-bslide-track" class="sis-bslide-track no-scrollbar pb-1"
        ontouchstart="sisBeritaPause()" onpointerdown="sisBeritaPause()" onscroll="sisBeritaOnScroll(this)">
        ${list.map(x => {
          const img = safeHref(x.foto_kecil || x.foto_url);
          return `
          <button type="button" onclick="openBeritaDetail(${ja(x.id_berita)})"
            class="sis-bslide-card snap-center shrink-0 rounded-3xl overflow-hidden relative text-left bg-brand-800 shadow-sm active:scale-[.99] transition">
            ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover" onerror="this.style.display='none'" />` : `<div class="absolute inset-0 flex items-center justify-center text-white/30">${sisIcon('i-news', 40)}</div>`}
            <div class="absolute inset-0 sis-bslide-scrim"></div>
            <div class="absolute left-0 right-0 bottom-0 p-3.5 text-white">
              <span class="inline-block text-[11px] font-bold uppercase tracking-wide bg-white/20 backdrop-blur px-2 py-0.5 rounded-full">${esc(x.kategori)}</span>
              <div class="text-sm font-extrabold leading-snug mt-1.5 line-clamp-2">${esc(x.judul)}</div>
              <div class="text-[11px] text-white/80 mt-0.5">${esc(x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '')}${x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase()) ? ' • Kelas ' + esc(x.target_kelas) : ''}</div>
            </div>
          </button>`;
        }).join('')}
      </div>
      ${list.length > 1 ? `<div id="sis-bslide-dots" class="sis-bslide-dots">${list.map((_, i) => `<button type="button" data-nobusy aria-label="Berita ${i + 1}" onclick="sisBeritaPause(); sisBeritaGo(${i})" class="sis-bslide-dot${i === _bslideIdx ? ' on' : ''}"></button>`).join('')}</div>` : ''}
    </section>`;
}

/** Bagian Karya Pilihan di beranda (maks. 3 karya unggulan dari get_beranda). */
function renderKaryaPilihan() {
  const list = ((AppState.beranda && AppState.beranda.karya_pilihan) || []);
  if (!list.length) return '';
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><span class="text-brand-700">${sisIcon('i-palette', 20)}</span><span>Karya Pilihan Siswa</span></h3>
        <button type="button" onclick="switchTab('karya')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">Semua Karya →</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${list.slice(0, 3).map(it => {
          const img = safeHref(it.foto_kecil || it.foto_url || it.foto_besar);
          const meta = typeof karyaJenisMeta === 'function' ? karyaJenisMeta(it.jenis) : { label: it.jenis || 'Karya', icon: 'ph-palette', cls: 'bg-fuchsia-50 text-fuchsia-700' };
          return `
            <button type="button" onclick="openKaryaDetail(${ja(it.id_karya)})"
              class="text-left bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md active:scale-[.99] transition flex flex-col">
              <div class="relative w-full bg-slate-100" style="aspect-ratio:16/10">
                ${img ? `<img src="${esc(img)}" alt="${esc(it.judul)}" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'" />`
                      : `<div class="absolute inset-0 flex items-center justify-center ${meta.cls}"><i class="ph-fill ${meta.icon} text-4xl opacity-80"></i></div>`}
                <span class="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-amber-950 shadow-sm inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>
              </div>
              <div class="p-3">
                <div class="text-xs font-extrabold text-slate-900 line-clamp-1">${esc(it.judul)}</div>
                <div class="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">${esc(it.nama_panggilan || 'Siswa')}${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}</div>
              </div>
            </button>`;
        }).join('')}
      </div>
    </section>`;
}

function renderBerandaView() {
  if (!AppState.beranda) {
    if (AppState.loadErr.beranda) return Skel.fail("retryLoad('beranda')", 'Beranda belum dapat dimuat.');
    // Belum ada data server: sapaan, tanggal, dan menu layanan tidak bergantung pada data → tampil langsung; hanya isinya yang menunggu.
    const iso = todayIso();
    return `
    <div class="space-y-5 view-enter">
      ${berandaBanner({ hari_ini: iso }, namaHariIni(iso))}
      ${renderLayananGrid()}
      <div role="status" aria-label="Memuat beranda" class="space-y-3"><div class="skel h-5 w-40 rounded-lg"></div><div class="skel h-24 rounded-3xl"></div><div class="skel h-40 rounded-3xl"></div></div>
    </div>`;
  }
  const b = AppState.beranda;
  const hariSekarang = namaHariIni(b.hari_ini);
  const infoHari = getInfoHariIni(b, hariSekarang);
  const hariLibur = infoHari.hariLibur;

  return `
    <div class="space-y-5 view-enter">
      ${berandaBanner(b, hariSekarang, infoHari)}

      ${infoHari.liburAgenda ? '' : renderLiburBanner()}

      ${isStaff() ? renderDasborStaf(infoHari.hariLibur) : ''}
      ${berandaStatusAnak(b, infoHari)}

      ${renderLayananGrid()}

      ${isSiswa() ? berandaMateri() : ''}

      ${renderAgendaTerdekat()}

      ${renderBeritaSlider()}

      ${renderKaryaPilihan()}

      ${hariLibur
        ? berandaInfo(b)
        : `<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            ${berandaJadwal(b, hariSekarang, hariLibur, infoHari)}
            ${berandaInfo(b)}
          </div>`}

      ${renderPushBanner()}

      ${isSiswa() ? '' : berandaSkm(b)}

      ${berandaGaleri(b)}
    </div>
  `;
}

function parseJamRange(str) {
  const m = String(str || '').match(/(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/);
  if (!m) return null;
  return { start: (+m[1]) * 60 + (+m[2]), end: (+m[3]) * 60 + (+m[4]), label: `${m[1].padStart(2,'0')}.${m[2]} – ${m[3].padStart(2,'0')}.${m[4]}` };
}

function fmtMenit(total) {
  const h = Math.floor(total / 60), m = total % 60;
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

/** Sisipkan baris "Istirahat" otomatis bila ada jeda >= 10 menit antar pelajaran di kelas yang sama. */
function withIstirahatRows(list) {
  if (!Array.isArray(list) || list.length < 2) return list || [];
  const kelasSet = new Set(list.map(j => String(j.kelas || '').toUpperCase()).filter(Boolean));
  if (kelasSet.size > 1) return list;
  const withR = list.map((j, i) => ({ j, r: parseJamRange(j.waktu_belajar), i }));
  withR.sort((a, b) => {
    if (a.r && b.r) return a.r.start - b.r.start;
    if (a.r) return -1;
    if (b.r) return 1;
    return a.i - b.i;
  });
  const out = [];
  for (let i = 0; i < withR.length; i++) {
    out.push(withR[i].j);
    const cur = withR[i], nxt = withR[i + 1];
    if (cur.r && nxt && nxt.r && nxt.r.start - cur.r.end >= 10) {
      out.push({
        _istirahat: true,
        durasi: nxt.r.start - cur.r.end,
        label: `${fmtMenit(cur.r.end)} – ${fmtMenit(nxt.r.start)}`
      });
    }
  }
  return out;
}

function findJadwalBerlangsung(b, hariSekarang) {
  const list = ((b && b.jadwal) || []).filter(j => j.hari === hariSekarang);
  if (!list.length) return { current: null, next: null, mode: 'empty' };
  const nowMs = typeof serverNow === 'function' ? serverNow() : Date.now();
  const d = new Date(nowMs);
  const mins = d.getHours() * 60 + d.getMinutes();
  const parsed = list.map(j => ({ j, r: parseJamRange(j.waktu_belajar) })).filter(x => x.r).sort((a, b) => a.r.start - b.r.start);
  if (!parsed.length) return { current: null, next: list[0], mode: 'upcoming' };
  const curIdx = parsed.findIndex(x => mins >= x.r.start && mins < x.r.end);
  if (curIdx >= 0) {
    return { current: parsed[curIdx].j, currentTime: parsed[curIdx].r.label, next: parsed[curIdx + 1] ? parsed[curIdx + 1].j : null, nextTime: parsed[curIdx + 1] ? parsed[curIdx + 1].r.label.split(' – ')[0] : '', mode: 'live' };
  }
  const nextIdx = parsed.findIndex(x => x.r.start > mins);
  if (nextIdx >= 0) {
    const nextItem = parsed[nextIdx];
    const prevItem = nextIdx > 0 ? parsed[nextIdx - 1] : null;
    const sameKelas = prevItem && (!prevItem.j.kelas || !nextItem.j.kelas || String(prevItem.j.kelas).toUpperCase() === String(nextItem.j.kelas).toUpperCase());
    if (prevItem && sameKelas && prevItem.r.end <= mins && nextItem.r.start - prevItem.r.end >= 10) {
      return {
        current: null,
        mode: 'break',
        breakRange: `${fmtMenit(prevItem.r.end)} – ${fmtMenit(nextItem.r.start)}`,
        breakMins: nextItem.r.start - prevItem.r.end,
        next: nextItem.j,
        nextTime: nextItem.r.label.split(' – ')[0]
      };
    }
    return { current: null, next: nextItem.j, nextTime: nextItem.r.label.split(' – ')[0], mode: 'upcoming' };
  }
  return { current: null, next: null, mode: 'done' };
}

function getInfoHariIni(b, hariSekarang) {
  const isWeekend = hariSekarang === 'Minggu' || (hariSekarang === 'Sabtu' && !!(b && b.lima_hari_sekolah));
  const liburAgenda = String((b && b.libur_hari_ini) || '').trim();
  const hariLibur = isWeekend || !!liburAgenda;
  const today = String((b && b.hari_ini) || '');
  const agendaHariIni = ((b && b.agenda_terdekat) || []).filter(a =>
    a && a.kategori !== 'Libur' && a.tanggal_mulai && a.tanggal_selesai && today &&
    a.tanggal_mulai <= today && a.tanggal_selesai >= today
  );
  return { isWeekend, liburAgenda, hariLibur, agendaHariIni };
}

/** Kepala beranda hijau sekolah + kartu melayang "Sedang berlangsung" berbasis serverNow(). */
function berandaBanner(b, hariSekarang, infoHariOpt) {
  const u = AppState.user;
  const totalNotif = (b.belum_dibaca || 0) + (b.info_belum_dibaca || 0);
  const infoHari = infoHariOpt || getInfoHariIni(b, hariSekarang);
  const hariLibur = infoHari.hariLibur;
  const st = hariLibur ? { mode: 'holiday' } : findJadwalBerlangsung(b, hariSekarang);
  const _wibH = new Date(((typeof serverNow === 'function' ? serverNow() : Date.now()) + 7 * 3600 * 1000)).getUTCHours();
  const sapaanWaktu = _wibH < 11 ? 'Selamat pagi,' : _wibH < 15 ? 'Selamat siang,' : _wibH < 18 ? 'Selamat sore,' : 'Selamat malam,';

  let heroInner = '';
  if (st.mode === 'live' && st.current) {
    const j = st.current;
    heroInner = `
      <span class="sis-live-badge"><i class="sis-live-dot"></i>Sedang berlangsung</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">${esc(j.mata_pelajaran)}</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(st.currentTime || j.waktu_belajar || '-')}</span>
        ${j.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(j.kelas)}</span>` : ''}
        ${j.guru_pengampu ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(j.guru_pengampu)}</span>` : ''}
      </div>
      ${st.next ? `<div class="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-between text-xs"><span class="sis-mute">Berikutnya</span><b class="font-bold truncate ml-2">${esc(st.next.mata_pelajaran)}${st.nextTime ? ` · ${esc(st.nextTime)}` : ''}</b></div>` : ''}`;
  } else if (st.mode === 'break' && st.next) {
    heroInner = `
      <span class="sis-live-badge !bg-amber-100 !text-amber-900"><i class="ph-bold ph-coffee"></i>Waktu istirahat</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">Istirahat (${esc(st.breakMins)} menit)</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(st.breakRange)}</span>
        ${st.next.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(st.next.kelas)}</span>` : ''}
      </div>
      <div class="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-between text-xs"><span class="sis-mute">Berikutnya</span><b class="font-bold truncate ml-2">${esc(st.next.mata_pelajaran)}${st.nextTime ? ` · ${esc(st.nextTime)}` : ''}</b></div>`;
  } else if (st.mode === 'upcoming' && st.next) {
    const j = st.next;
    heroInner = `
      <span class="sis-live-badge"><i class="ph-bold ph-clock"></i>Pelajaran berikutnya</span>
      <h3 class="text-lg sm:text-xl font-extrabold mt-2.5 leading-snug">${esc(j.mata_pelajaran)}</h3>
      <div class="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium sis-mute mt-1.5">
        <span class="inline-flex items-center gap-1"><i class="ph ph-clock"></i>${esc(j.waktu_belajar || st.nextTime || '-')}</span>
        ${j.kelas ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>Kelas ${esc(j.kelas)}</span>` : ''}
        ${j.guru_pengampu ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(j.guru_pengampu)}</span>` : ''}
      </div>`;
  } else if (st.mode === 'holiday') {
    const isAgendaLibur = !!infoHari.liburAgenda;
    heroInner = `
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-start gap-2.5 min-w-0 flex-1">
          <span class="w-8 h-8 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0 mt-0.5"><i class="ph-bold ph-sun text-sm"></i></span>
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold text-slate-800 leading-snug">Tidak ada pembelajaran hari ini</div>
            <div class="text-[11px] font-medium sis-mute mt-0.5 leading-snug break-words">${isAgendaLibur ? esc(infoHari.liburAgenda) : 'Hari libur akhir pekan'}</div>
          </div>
        </div>
        <button type="button" onclick="switchTab('${isAgendaLibur ? 'agenda' : 'jadwal'}')" class="px-2.5 py-1.5 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-bold shrink-0 hover:bg-brand-100 transition">${isAgendaLibur ? 'Agenda' : 'Jadwal'}</button>
      </div>`;
  } else {
    heroInner = `
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <span class="sis-live-badge"><i class="ph-bold ph-calendar-check"></i>${st.mode === 'done' ? 'Pelajaran hari ini selesai' : 'Jadwal hari ini'}</span>
          <h3 class="text-base sm:text-lg font-extrabold mt-2">${st.mode === 'done' ? 'Waktunya beristirahat & mengulang materi' : 'Belum ada jadwal aktif saat ini'}</h3>
        </div>
        <button type="button" onclick="switchTab('jadwal')" class="px-3 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold shrink-0">Lihat Jadwal</button>
      </div>`;
  }

  const _namaRaw = String(u.nama_tampilan || '').trim();
  const _mWali = _namaRaw.match(/^([^(]+?)\s*\([^)]+\)\s*$/);
  const namaUtama = _mWali ? _mWali[1].trim() : _namaRaw;
  const _sudahAdaSapaan = /^(bapak|ibu|bp\.?|bpk\.?|bu)\b/i.test(namaUtama);
  const sapaanTampil = (u.peran === 'ortu' && !_sudahAdaSapaan)
    ? `${sapaanWaktu} Bapak/Ibu`
    : sapaanWaktu;

  return `
  <div>
    <div class="sis-hero-top">
      <div class="flex items-center justify-between gap-3 relative z-10">
        <div class="flex-1 min-w-0">
          <div class="text-xs font-medium text-emerald-100/85">${esc(sapaanTampil)}</div>
          <div class="text-[17px] sm:text-xl font-extrabold truncate leading-tight mt-0.5">${esc(namaUtama)}</div>
        </div>
        <div class="flex lg:hidden items-center gap-2 shrink-0">
          <button type="button" onclick="switchTab('info', { infoSubTab: 'notifikasi' })" aria-label="Notifikasi" class="sis-hero-bell">
            ${sisIcon('i-bell', 21)}
            ${totalNotif > 0 ? '<span class="dot"></span>' : ''}
          </button>
          <button type="button" onclick="switchTab('profil')" aria-label="Profil" class="shrink-0 rounded-full overflow-hidden ring-2 ring-amber-300/70 shadow-sm">
            ${renderAvatar(u, 'w-10 h-10 text-xs font-extrabold')}
          </button>
        </div>
      </div>
    </div>
    <div class="sis-hero-card">
      <div class="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
        <span class="inline-flex items-center gap-1.5 min-w-0 truncate">
          <i class="ph ph-calendar-blank text-brand-700 text-sm shrink-0"></i>
          <span class="truncate">${esc(hariSekarang)}, ${esc(formatTanggalId(b.hari_ini))}</span>
        </span>
        <span class="sis-live-clock-short inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold tabular-nums shrink-0">${typeof sisFormatClock === 'function' ? sisFormatClock(false) : ''}</span>
      </div>
      ${heroInner}
      ${!hariLibur && infoHari.agendaHariIni.length ? `
        <button type="button" onclick="openAgendaDetail(${ja(infoHari.agendaHariIni[0].id_agenda)})"
          class="mt-3 pt-2.5 w-full text-left border-t border-dashed border-slate-200 flex items-center justify-between gap-2 text-xs hover:opacity-80 transition">
          <span class="inline-flex items-center gap-1.5 min-w-0 text-slate-700">
            <span class="text-brand-700 shrink-0">${sisIcon('i-cal', 14)}</span>
            <span class="font-semibold shrink-0">Agenda hari ini:</span>
            <span class="font-bold text-slate-900 truncate">${esc(infoHari.agendaHariIni[0].judul)}</span>
          </span>
          <span class="text-[11px] font-bold text-brand-700 shrink-0">${infoHari.agendaHariIni.length > 1 ? `+${infoHari.agendaHariIni.length - 1} lainnya` : 'Detail →'}</span>
        </button>` : ''}
    </div>
  </div>`;
}

/** Ajakan mengisi SKM bila survei aktif dan belum diisi. */
function berandaSkm(b) {
  return `
  ${b.skm && b.skm.perlu_diisi ? `
    <div class="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
          <i class="ph-fill ph-star text-xl"></i>
        </div>
        <div>
          <div class="text-sm font-bold text-amber-950">Survei Kepuasan Masyarakat (${esc(b.skm.label)})</div>
          <p class="text-xs text-amber-800 mt-0.5">Isi ±1 menit untuk membantu sekolah meningkatkan layanan.</p>
        </div>
      </div>
      <button type="button" onclick="switchTab('skm', { skmSubTab: 'isi' })"
        class="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition">
        Isi Survei Sekarang
      </button>
    </div>
  ` : ''}
  `;
}

/** Kartu status presensi tiap anak (orang tua/siswa) — adaptif 1 anak penuh / >1 anak 2 kolom. */
function berandaStatusAnak(b, infoHariOpt) {
  const list = (b && b.daftar_anak) || [];
  if (!list.length) return '';
  const single = list.length === 1;
  const hariSekarang = namaHariIni(b.hari_ini);
  const hariLibur = (infoHariOpt || getInfoHariIni(b, hariSekarang)).hariLibur;
  if (hariLibur) return '';
  return `
    <section>
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-kids', 20)}</span>
          <span>${isSiswa() ? 'Kehadiranmu Hari Ini' : 'Status Ananda Hari Ini'}</span>
        </h3>
        ${isSiswa() ? '' : `<button type="button" onclick="openFormIzinModal()"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition whitespace-nowrap shrink-0">
          ${sisIcon('i-send', 15)}
          <span>Ajukan Izin</span>
        </button>`}
      </div>
      <div class="grid grid-cols-1 ${single ? '' : 'md:grid-cols-2'} gap-3.5">
        ${list.map(anak => {
          const pres = (b.presensi_hari_ini || []).find(p => p.id_siswa === anak.id_siswa);
          const st = pres && pres.status ? PRESENSI_META[pres.status] : null;
          const badgeCls = st ? st.cls : (hariLibur ? 'bg-brand-50 text-brand-700 border-brand-200' : 'bg-slate-100 text-slate-600 border-slate-200');
          const badgeTxt = st ? st.label : (hariLibur ? 'Hari Libur' : 'Belum Tercatat');
          return `
            <div class="sis-card p-4 sm:p-5 hover:border-brand-300 transition ${single ? 'flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4' : ''}">
              <div class="flex items-center justify-between gap-3 ${single ? 'lg:flex-1 min-w-0' : ''}">
                <div class="flex items-center gap-3.5 min-w-0">
                  <div class="w-12 h-12 rounded-2xl bg-brand-50 text-brand-700 font-extrabold text-sm flex items-center justify-center border border-brand-100 shrink-0">
                    ${esc(getInitials(anak.nama_siswa))}
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${esc(anak.nama_siswa)}</div>
                    <div class="text-xs sis-mute">Kelas ${esc(anak.kelas)} • Absen #${esc(anak.no_absen)}</div>
                  </div>
                </div>
                <span class="px-3 py-1 rounded-full text-xs font-bold border shrink-0 ${badgeCls}">
                  ${esc(badgeTxt)}
                </span>
              </div>
              ${pres && pres.keterangan ? `<div class="${single ? 'lg:hidden' : 'mt-2.5'} text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">${esc(pres.keterangan)}</div>` : ''}
              ${isSiswa() ? '' : `<button type="button" onclick="AppState.selectedChildId=${ja(anak.id_siswa)}; switchTab('anak', { anakSubTab: 'menu' })"
                class="${single ? 'w-full lg:w-auto lg:px-5 lg:shrink-0 mt-0' : 'w-full mt-3.5'} py-2.5 px-4 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition whitespace-nowrap">
                <span>Lihat Perkembangan</span>
                <span aria-hidden="true">→</span>
              </button>`}
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function berandaJadwal(b, hariSekarang, hariLibur, infoHariOpt) {
  const infoHari = infoHariOpt || getInfoHariIni(b, hariSekarang);
  const isLibur = hariLibur || infoHari.hariLibur;
  if (isLibur) return '';
  const jadwalHariIni = (b.jadwal || []).filter(j => j.hari === hariSekarang);
  const agToday = infoHari.agendaHariIni;
  return `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-clock', 20)}</span>
          <span>Jadwal Belajar (${esc(hariSekarang)})</span>
        </h3>
        <button type="button" onclick="switchTab('jadwal')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Semua Hari →
        </button>
      </div>
      ${agToday.length ? `
        <div class="mb-3 space-y-1.5">
          ${agToday.slice(0, 2).map(a => `
            <button type="button" onclick="openAgendaDetail(${ja(a.id_agenda)})"
              class="w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-amber-50 border border-amber-200 hover:bg-amber-100/70 transition">
              <span class="flex items-center gap-2 min-w-0">
                <span class="text-amber-700 shrink-0">${sisIcon('i-cal', 15)}</span>
                <span class="text-xs font-bold text-amber-950 truncate">${esc(a.judul)}</span>
              </span>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-amber-800 border border-amber-200 shrink-0">${esc(a.kategori || 'Agenda')}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}
      ${jadwalHariIni.length ? `
        <div class="space-y-2.5">
          ${withIstirahatRows(jadwalHariIni.slice(0, 5)).map(j => j._istirahat ? `
            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-dashed border-amber-200 text-amber-900">
              <span class="inline-flex items-center gap-1.5 text-xs font-bold"><i class="ph-bold ph-coffee"></i>Istirahat</span>
              <span class="text-[11px] font-semibold">${esc(j.label)} (${esc(j.durasi)} menit)</span>
            </div>` : `
            <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-brand-100 text-brand-800">Kls ${esc(j.kelas)}</span>
                  <span class="text-xs font-semibold text-slate-500">${esc(j.waktu_belajar || '-')}</span>
                </div>
                <div class="text-sm font-bold text-slate-900 mt-1 truncate">${esc(j.mata_pelajaran)}</div>
                <div class="text-[11px] text-slate-500 truncate">
                  ${esc(j.guru_pengampu || '')} ${(() => { const sLbl = typeof resolveSeragamPekan === 'function' ? resolveSeragamPekan(j.seragam, hariSekarang, typeof jadwalMingguKe === 'function' ? jadwalMingguKe(b.hari_ini, hariSekarang) : 1, j.mata_pelajaran, b.hari_ini) : j.seragam; return sLbl ? `• Seragam: ${esc(sLbl)}` : ''; })()}
                </div>
              </div>
              ${safeHref(j.link_mpi) ? `
                <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                  class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0 transition">
                  MPI
                </a>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="text-center py-5 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          ${isLibur
            ? `<div class="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-brand-50 text-brand-700 mb-2">${sisIcon('i-cal', 20)}</div>
               <p class="text-sm font-extrabold text-brand-800">${esc(infoHari.liburAgenda || 'Selamat berlibur!')}</p>
               <p class="text-xs text-slate-500 mt-0.5">${infoHari.liburAgenda ? `Sesuai agenda sekolah, tidak ada pembelajaran hari ${esc(hariSekarang)}.` : `Hari ${esc(hariSekarang)} libur sekolah. Sampai jumpa hari Senin.`}</p>
               ${infoHari.liburAgenda ? `<button type="button" onclick="switchTab('agenda')" class="mt-3 px-3.5 py-1.5 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition">Lihat Agenda</button>` : ''}`
            : `<i class="ph ph-sun text-2xl text-slate-400"></i><p class="text-xs font-medium text-slate-500 mt-1">Tidak ada jadwal pelajaran terjadwal untuk hari ${esc(hariSekarang)}.</p>`}
        </div>
      `}
    </section>
  `;
}

function berandaInfo(b) {
  const infoTerbaru = (b.info || []).slice(0, 3);
  return `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-mega', 20)}</span>
          <span>Pengumuman Terbaru</span>
        </h3>
        <button type="button" onclick="switchTab('info')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Lihat Semua →
        </button>
      </div>
      ${infoTerbaru.length ? `
        <div class="space-y-2.5">
          ${infoTerbaru.map(inf => `
            <button type="button" onclick="openInfoDetailModal(${ja(inf.id_info)})"
              class="w-full text-left p-3.5 rounded-2xl border transition ${inf._sudah_baca ? 'bg-white border-slate-100 hover:bg-slate-50' : 'bg-brand-50/50 border-brand-200 hover:bg-brand-50'}">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  ${esc(inf.kategori)}${isStaff() || (inf.target_kelas && !['SEMUA','ALL'].includes(String(inf.target_kelas).toUpperCase())) ? ` • ${esc(sasaranLabel(inf.target_kelas))}` : ''}
                </span>
                <span class="text-[11px] text-slate-400">${esc(sisFormatWaktuIndo(inf.waktu_buat))}</span>
              </div>
              <div class="flex items-center gap-2 mt-1.5">
                ${!inf._sudah_baca ? `<span class="w-2 h-2 rounded-full bg-brand-600 shrink-0"></span>` : ''}
                <div class="text-sm font-bold text-slate-900 truncate">${esc(inf.judul)}</div>
              </div>
              <p class="text-xs text-slate-600 mt-1 line-clamp-2">${esc(inf.isi_pesan)}</p>
            </button>
          `).join('')}
        </div>
      ` : `
        <div class="text-center py-5 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <i class="ph ph-newspaper text-2xl text-slate-400"></i>
          <p class="text-xs font-medium text-slate-500 mt-1">Belum ada pengumuman sekolah terbaru.</p>
        </div>
      `}
    </section>
  `;
}

/** Sorotan galeri (bila ada foto). */
function berandaGaleri(b) {
  const slider = b.galeri_slider || [];
  return `
  ${slider.length ? `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-img', 20)}</span>
          <span>Sorotan Kegiatan Sekolah</span>
        </h3>
        <button type="button" onclick="switchTab('galeri')" class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity">
          Buka Galeri →
        </button>
      </div>
      <div class="flex gap-3.5 overflow-x-auto no-scrollbar pb-1">
        ${slider.map(g => `
          <button type="button" onclick="openLightboxModal(${ja(g.foto_besar || g.foto_url)}, ${ja(g.judul)}, ${ja(g.keterangan || g.album)})"
            class="w-56 sm:w-64 shrink-0 group text-left rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative">
            <div class="aspect-[16/10] w-full overflow-hidden bg-slate-200">
              <img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="${esc(g.judul)}" loading="lazy"
                onerror="this.src='https://placehold.co/480x300/e2e8f0/475569?text=Galeri+Sekolah'"
                class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
            </div>
            <div class="p-3 bg-white">
              <div class="text-[11px] font-bold text-brand-700 uppercase">${esc(g.album)}</div>
              <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(g.judul)}</div>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  ` : ''}
  `;
}

function sisFormatWaktuIndo(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return s;
  const bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const mm = parseInt(m[2], 10);
  const dd = parseInt(m[3], 10);
  const tgl = `${dd} ${bln[mm - 1] || m[2]} ${m[1]}`;
  return (m[4] && m[5]) ? `${tgl}, ${m[4]}.${m[5]}` : tgl;
}
