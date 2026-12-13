'use strict';

/* ==========================================================================
 *  10. HALAMAN BERANDA (ORANG TUA / SISWA & OPERASIONAL GURU/ADMIN)
 * ======================================================================== */

/* ===== Desain gaya aplikasi layanan: ubin menu berwarna ===== */
const TILE_STYLE = {
  beranda: 'bg-brand-50 text-brand-700', operasional: 'bg-emerald-50 text-emerald-600', info: 'bg-amber-50 text-amber-600',
  dokumen: 'bg-sky-50 text-sky-600', jadwal: 'bg-indigo-50 text-indigo-600', berita: 'bg-rose-50 text-rose-600',
  galeri: 'bg-violet-50 text-violet-600', laporan: 'bg-orange-50 text-orange-600', skm: 'bg-teal-50 text-teal-600',
  anak: 'bg-pink-50 text-pink-600', agenda: 'bg-cyan-50 text-cyan-700'
};
function tileHtml(it, onclickJs, styleCls) {
  const cls = styleCls || TILE_STYLE[it.id] || 'bg-slate-100 text-slate-600';
  return `
    <button type="button" onclick="${onclickJs}" class="relative flex flex-col items-center gap-1.5 p-1 rounded-2xl active:scale-95 transition">
      <span class="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ${cls} flex items-center justify-center">
        <i class="ph-fill ${it.icon} text-2xl"></i>
      </span>
      <span class="text-[11px] sm:text-xs font-semibold text-slate-700 text-center leading-tight line-clamp-2">${esc(it.label)}</span>
      ${it.badge > 0 ? `<span class="absolute top-0 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">${it.badge}</span>` : ''}
    </button>`;
}
/** Ubin layanan di beranda: pintasan utama menurut peran + tombol "Semua Menu". */
function renderLayananGrid() {
  const b = AppState.beranda || {};
  const nav = getNavItems().filter(n => n.id !== 'beranda');
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  let tiles;
  if (isStaff()) {
    tiles = [
      { id: 'operasional', label: 'Presensi', icon: 'ph-check-square-offset', badge: 0, go: "switchTab('operasional',{guruSubTab:'presensi'})" },
      { id: 'rekap', label: 'Rekap', icon: 'ph-table', badge: 0, go: "switchTab('operasional',{guruSubTab:'rekap'})", st: 'bg-sky-50 text-sky-600' },
      { id: 'izin', label: 'Izin Siswa', icon: 'ph-envelope-open', badge: pendingIzin, go: "switchTab('operasional',{guruSubTab:'izin'})", st: 'bg-amber-50 text-amber-600' },
      { id: 'info', label: 'Info & Pesan', icon: 'ph-megaphone', badge: 0, go: "switchTab('info')" }
    ].concat(nav.filter(n => ['berita', 'jadwal', 'agenda', 'galeri'].includes(n.id)).map(n => Object.assign({ go: `switchTab('${n.id}')` }, n)));
  } else if (isSiswa()) {
    tiles = ['belajar', 'ujian', 'jadwal', 'agenda', 'info', 'berita', 'galeri'].map(id => nav.find(n => n.id === id)).filter(Boolean).map(n => Object.assign({ go: `switchTab('${n.id}')` }, n));
  } else {
    const mpi = safeHref(AppState.links && AppState.links.mpi);
    tiles = nav.filter(n => ['anak', 'jadwal', 'agenda', 'info', 'galeri', 'dokumen', 'laporan'].includes(n.id)).map(n => Object.assign({ go: `switchTab('${n.id}')` }, n));
    if (mpi) tiles.push({ id: 'mpi', label: 'Rumah MPI', icon: 'ph-book-open-text', badge: 0, st: 'bg-sky-50 text-sky-600', go: `window.open(${ja(mpi)}, '_blank', 'noopener')` });
  }
  return `
    <section class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
      <div class="grid grid-cols-4 gap-x-2 gap-y-4">
        ${tiles.slice(0, 8).map(t => tileHtml(t, t.go, t.st)).join('')}
        ${tiles.length < 8 ? tileHtml({ id: '_', label: 'Semua Menu', icon: 'ph-squares-four', badge: 0 }, 'openMoreMenuDrawer()') : ''}
      </div>
    </section>`;
}

/** Slider berita terbaru di beranda: kartu foto besar, geser ke samping (snap). */
function renderBeritaSlider() {
  const list = ((AppState.beranda && AppState.beranda.berita_terbaru) || []);
  if (!list.length) return '';
  return `
    <section>
      <div class="flex items-center justify-between mb-2.5 px-0.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2"><i class="ph-fill ph-newspaper text-brand-700 text-lg"></i><span>Berita Kegiatan</span></h3>
        <button type="button" onclick="switchTab('berita')" class="text-xs font-semibold text-brand-700 hover:underline">Semua Berita →</button>
      </div>
      <div class="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
        ${list.map(x => {
          const img = safeHref(x.foto_kecil || x.foto_url);
          return `
          <button type="button" onclick="openBeritaDetail(${ja(x.id_berita)})"
            class="snap-start shrink-0 w-[82%] sm:w-80 rounded-3xl overflow-hidden relative text-left bg-brand-800 shadow-sm active:scale-[.99] transition" style="aspect-ratio:16/10">
            ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="absolute inset-0 w-full h-full object-cover" onerror="this.style.display='none'" />` : '<div class="absolute inset-0 flex items-center justify-center"><i class="ph-fill ph-newspaper text-5xl text-white/25"></i></div>'}
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"></div>
            <div class="absolute left-0 right-0 bottom-0 p-3.5 text-white">
              <span class="inline-block text-[10px] font-bold uppercase tracking-wide bg-white/20 backdrop-blur px-2 py-0.5 rounded-full">${esc(x.kategori)}</span>
              <div class="text-sm font-extrabold leading-snug mt-1.5 line-clamp-2">${esc(x.judul)}</div>
              <div class="text-[11px] text-white/80 mt-0.5">${esc(x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '')}${x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase()) ? ' • Kelas ' + esc(x.target_kelas) : ''}</div>
            </div>
          </button>`;
        }).join('')}
      </div>
    </section>`;
}

function renderBerandaView() {
  if (!AppState.beranda) {
    return AppState.loadErr.beranda ? Skel.fail("retryLoad('beranda')", 'Beranda belum dapat dimuat.') : Skel.beranda();
  }
  const b = AppState.beranda;
  const hariSekarang = namaHariIni(b.hari_ini);
  const hariLibur = hariSekarang === 'Minggu' || (hariSekarang === 'Sabtu' && b.lima_hari_sekolah);

  return `
    <div class="space-y-5 view-enter">
      ${berandaBanner(b, hariSekarang)}

      ${renderLiburBanner()}

      ${renderLayananGrid()}

      ${renderAgendaTerdekat()}

      ${renderBeritaSlider()}

      ${renderPushBanner()}
      ${isStaff() ? renderDasborStaf() : ''}

      ${isSiswa() ? berandaMateri() : berandaSkm(b)}

      ${berandaStatusAnak(b)}

      <!-- Grid 2 Kolom: Jadwal Hari Ini & Info Terbaru -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        ${berandaJadwal(b, hariSekarang, hariLibur)}
        ${berandaInfo(b)}
      </div>

      ${berandaGaleri(b)}
    </div>
  `;
}

/** Kartu sambutan + tiga ringkasan (peran staf berbeda dari orang tua/siswa). */
function berandaBanner(b, hariSekarang) {
  const u = AppState.user;
  return `
  <div class="bg-gradient-to-r from-brand-800 via-brand-700 to-sky-700 rounded-3xl p-4 sm:p-6 text-white shadow-lg shadow-brand-900/10 relative overflow-hidden">
    <div class="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none"></div>
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
      <div>
        <div class="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full text-sky-100">
          <i class="ph-fill ph-calendar-check"></i>
          <span>${esc(hariSekarang)}, ${esc(formatTanggalId(b.hari_ini))}</span>
        </div>
        <div class="flex items-center gap-3 mt-2.5">
          ${renderAvatar(u, 'w-12 h-12 sm:w-14 sm:h-14 text-sm')}
          <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight min-w-0 break-words">Halo, ${esc(u.nama_tampilan)}!</h2>
        </div>
        <p class="text-xs sm:text-sm text-sky-100/90 mt-1">
          ${isStaff()
            ? 'Kelola presensi, izin, dokumen, dan komunikasi wali murid.'
            : isSiswa() ? 'Ayo belajar dan kerjakan tugasmu hari ini!' : 'Pantau kehadiran, 7KAIH, dan kabar sekolah ananda.'}
        </p>
      </div>
    </div>
    ${berandaRingkasan(b, hariSekarang)}
  </div>
  `;
}

function berandaRingkasan(b, hariSekarang) {
  const unread = (b.belum_dibaca || 0) + (b.info_belum_dibaca || 0);
  const libur = !!b.libur_hari_ini || hariSekarang === 'Minggu' || (hariSekarang === 'Sabtu' && b.lima_hari_sekolah);
  const pend = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  let st;
  if (isStaff()) {
    const kl = getAvailableClasses();
    const semua = AppState.user.peran === 'admin' || String(AppState.user.kelas || '').toUpperCase() === 'ALL';
    st = [[semua ? 'Semua Kelas' : (kl[0] ? 'Kelas ' + kl[0] : '-') + (kl.length > 1 ? ' +' + (kl.length - 1) : ''), 'Kelas saya'], [pend, 'Izin menunggu'], [unread, 'Belum dibaca']];
  } else {
    const a0 = (b.daftar_anak || [])[0];
    const pr = a0 ? (b.presensi_hari_ini || []).find(p => p.id_siswa === a0.id_siswa) : null;
    st = [[libur ? 'Libur' : (pr && pr.status ? ((PRESENSI_META[pr.status] || {}).label || '-') : 'Belum'), 'Presensi hari ini'], [b.info_belum_dibaca || 0, 'Pengumuman baru'], [b.belum_dibaca || 0, 'Notifikasi']];
  }
  return `<div class="grid grid-cols-3 gap-2 mt-4 relative z-10">${st.map(x => `<div class="rounded-2xl bg-white/15 border border-white/15 px-2 py-2.5 text-center"><div class="text-base sm:text-lg font-extrabold leading-tight truncate">${esc(x[0])}</div><div class="text-[10px] sm:text-[11px] text-sky-100/90 mt-0.5">${esc(x[1])}</div></div>`).join('')}</div>`;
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

/** Kartu status presensi tiap anak (orang tua/siswa). */
function berandaStatusAnak(b) {
  return `
  ${(b.daftar_anak && b.daftar_anak.length > 0) ? `
    <section>
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-sm font-bold text-slate-800 flex items-center gap-2">
          <i class="ph-fill ph-student text-brand-700 text-lg"></i>
          <span>${isSiswa() ? 'Kehadiranmu Hari Ini' : 'Status Ananda Hari Ini'}</span>
        </h3>
        ${isSiswa() ? '' : `<button type="button" onclick="openFormIzinModal()"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold transition whitespace-nowrap shrink-0">
          <i class="ph-bold ph-paper-plane-tilt"></i>
          <span>Ajukan Izin</span>
        </button>`}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        ${b.daftar_anak.map(anak => {
          const pres = (b.presensi_hari_ini || []).find(p => p.id_siswa === anak.id_siswa);
          const st = pres && pres.status ? PRESENSI_META[pres.status] : null;
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-brand-300 transition">
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-11 h-11 rounded-2xl bg-brand-50 text-brand-700 font-extrabold text-sm flex items-center justify-center border border-brand-100 shrink-0">
                    ${esc(getInitials(anak.nama_siswa))}
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${esc(anak.nama_siswa)}</div>
                    <div class="text-xs text-slate-500">Kelas ${esc(anak.kelas)} • Absen #${esc(anak.no_absen)}</div>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 ${st ? st.cls : 'bg-slate-100 text-slate-600 border-slate-200'}">
                  ${st ? esc(st.label) : 'Belum Tercatat'}
                </span>
              </div>
              ${pres && pres.keterangan ? `<div class="mt-2.5 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">${esc(pres.keterangan)}</div>` : ''}
              ${isSiswa() ? '' : `<button type="button" onclick="AppState.selectedChildId=${ja(anak.id_siswa)}; switchTab('anak', { anakSubTab: 'kaih' })"
                class="w-full mt-3.5 py-2.5 px-3 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-800 text-sm font-bold flex items-center justify-center gap-2 transition">
                <span>Lihat Perkembangan</span>
                <i class="ph-bold ph-arrow-right"></i>
              </button>`}
            </div>
          `;
        }).join('')}
      </div>
    </section>
  ` : ''}
  `;
}

function berandaJadwal(b, hariSekarang, hariLibur) {
  const jadwalHariIni = (b.jadwal || []).filter(j => j.hari === hariSekarang);
  return `
    <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
      <div class="flex items-center justify-between mb-3.5">
        <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2">
          <i class="ph-fill ph-calendar-blank text-brand-700 text-lg"></i>
          <span>Jadwal Belajar (${esc(hariSekarang)})</span>
        </h3>
        <button type="button" onclick="switchTab('jadwal')" class="text-xs font-semibold text-brand-700 hover:underline">
          Semua Hari →
        </button>
      </div>
      ${jadwalHariIni.length ? `
        <div class="space-y-2.5">
          ${jadwalHariIni.slice(0, 5).map(j => `
            <div class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-brand-100 text-brand-800">Kls ${esc(j.kelas)}</span>
                  <span class="text-xs font-semibold text-slate-500">${esc(j.waktu_belajar || '-')}</span>
                </div>
                <div class="text-sm font-bold text-slate-900 mt-1 truncate">${esc(j.mata_pelajaran)}</div>
                <div class="text-[11px] text-slate-500 truncate">
                  ${esc(j.guru_pengampu || '')} ${j.seragam ? `• Seragam: ${esc(j.seragam)}` : ''}
                </div>
              </div>
              ${safeHref(j.link_mpi) ? `
                <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                  class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shrink-0 transition">
                  MPI
                </a>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          ${hariLibur
            ? `<div class="text-3xl leading-none">🌴</div><p class="text-sm font-extrabold text-emerald-800 mt-2">Selamat berlibur!</p><p class="text-xs text-slate-500 mt-0.5">Hari ${esc(hariSekarang)} libur sekolah. Sampai jumpa hari Senin.</p>`
            : `<i class="ph ph-sun text-3xl text-slate-400"></i><p class="text-xs font-medium text-slate-500 mt-2">Tidak ada jadwal pelajaran terjadwal untuk hari ${esc(hariSekarang)}.</p>`}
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
          <i class="ph-fill ph-megaphone text-brand-700 text-lg"></i>
          <span>Pengumuman Terbaru</span>
        </h3>
        <button type="button" onclick="switchTab('info')" class="text-xs font-semibold text-brand-700 hover:underline">
          Lihat Semua →
        </button>
      </div>
      ${infoTerbaru.length ? `
        <div class="space-y-2.5">
          ${infoTerbaru.map(inf => `
            <button type="button" onclick="openInfoDetailModal(${ja(inf.id_info)})"
              class="w-full text-left p-3.5 rounded-2xl border transition ${inf._sudah_baca ? 'bg-white border-slate-100 hover:bg-slate-50' : 'bg-brand-50/50 border-brand-200 hover:bg-brand-50'}">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  ${esc(inf.kategori)} • ${esc(sasaranLabel(inf.target_kelas))}
                </span>
                <span class="text-[11px] text-slate-400">${esc(inf.waktu_buat)}</span>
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
        <div class="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <i class="ph ph-newspaper text-3xl text-slate-400"></i>
          <p class="text-xs font-medium text-slate-500 mt-2">Belum ada pengumuman sekolah terbaru.</p>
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
          <i class="ph-fill ph-images text-brand-700 text-lg"></i>
          <span>Sorotan Kegiatan Sekolah</span>
        </h3>
        <button type="button" onclick="switchTab('galeri')" class="text-xs font-semibold text-brand-700 hover:underline">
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
              <div class="text-[10px] font-bold text-brand-700 uppercase">${esc(g.album)}</div>
              <div class="text-xs font-bold text-slate-900 truncate mt-0.5">${esc(g.judul)}</div>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  ` : ''}
  `;
}
