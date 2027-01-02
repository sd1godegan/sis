'use strict';

/* ==========================================================================
 *  11. HALAMAN ANANDA: 7KAIH (0–7 SALAT, 0–4 NON-SALAT), GEMBIRA & IZIN
 * ======================================================================== */
function presensiStatusMeta(code) {
  const k = String(code || '').toUpperCase().trim();
  if (k === 'H' || k === 'HADIR') return { code: 'H', label: 'Hadir', cls: 'h' };
  if (k === 'I' || k === 'IZIN')  return { code: 'I', label: 'Izin',  cls: 'i' };
  if (k === 'S' || k === 'SAKIT') return { code: 'S', label: 'Sakit', cls: 's' };
  if (k === 'A' || k === 'ALPHA' || k === 'ALPA') return { code: 'A', label: 'Alpha', cls: 'a' };
  return { code: '', label: 'Belum dicatat', cls: '' };
}

function geserBulanPresensi(delta) {
  const cur = String(AppState.presensiAnakBulan || currentMonthIso()).split('-').map(Number);
  const d = new Date(cur[0], (cur[1] || 1) - 1 + delta, 1);
  AppState.presensiAnakBulan = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  AppState.presensiAnakData = null;
  AppState.presensiAnakLoading = true;
  renderApp();
  loadRiwayatPresensiAnak(false);
}

function labelBulanId(ym) {
  const NAMA = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const p = String(ym || currentMonthIso()).split('-').map(Number);
  return `${NAMA[(p[1] || 1) - 1] || ''} ${p[0] || ''}`.trim();
}

function renderPresensiAnakPanel(anak, b, izinAnak) {
  const bulan = AppState.presensiAnakBulan || currentMonthIso();
  const data = (AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === anak.id_siswa && AppState.presensiAnakData.bulan === bulan)
    ? AppState.presensiAnakData : null;

  // Saat loading, jangan jalankan fallback agar baris kosong / catatan backend tidak berkedip
  const isLoading = !!AppState.presensiAnakLoading && !data;
  let items = data && Array.isArray(data.items) ? data.items.slice() : [];
  let sum = (data && data.ringkasan) ? Object.assign({ H: 0, I: 0, S: 0, A: 0 }, data.ringkasan) : { H: 0, I: 0, S: 0, A: 0 };
  const usingFallback = !data && !isLoading;
  if (usingFallback) {
    const presToday = (b.presensi_hari_ini || []).find(p => p.id_siswa === anak.id_siswa);
    const todayCode = presToday ? presensiStatusMeta(presToday.status).code : '';
    if (todayCode && b.hari_ini && String(b.hari_ini).slice(0, 7) === bulan) {
      items.push({ tanggal: b.hari_ini, status: presToday.status, keterangan: presToday.keterangan || 'Tercatat guru kelas', jam_masuk: presToday.jam_masuk || '' });
    }
    (izinAnak || []).filter(iz => iz.status_verifikasi === 'DITERIMA' && String(iz.tanggal_izin || '').slice(0, 7) === bulan).forEach(iz => {
      if (!items.some(x => x.tanggal === iz.tanggal_izin)) {
        items.push({ tanggal: iz.tanggal_izin, status: String(iz.jenis || 'I').toUpperCase().startsWith('S') ? 'S' : 'I', keterangan: iz.alasan || 'Izin disetujui', jam_masuk: '' });
      }
    });
    items.sort((a, z) => String(z.tanggal).localeCompare(String(a.tanggal)));
    items.forEach(it => { const m = presensiStatusMeta(it.status); if (m.code && sum[m.code] != null) sum[m.code]++; });
  }
  const kpiVal = (n) => isLoading ? '–' : (n || 0);

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-4 gap-2 sis-tabnum">
        <div class="sis-kpi h"><b>${kpiVal(sum.H)}</b><small>Hadir</small></div>
        <div class="sis-kpi s"><b>${kpiVal(sum.S)}</b><small>Sakit</small></div>
        <div class="sis-kpi i"><b>${kpiVal(sum.I)}</b><small>Izin</small></div>
        <div class="sis-kpi a"><b>${kpiVal(sum.A)}</b><small>Alpha</small></div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <div class="inline-flex items-center gap-1 sis-card px-2 py-1.5 rounded-2xl">
          <button type="button" onclick="geserBulanPresensi(-1)" aria-label="Bulan sebelumnya" class="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center font-bold">‹</button>
          <span class="text-xs font-extrabold px-2 whitespace-nowrap">${esc(labelBulanId(bulan))}</span>
          <button type="button" onclick="geserBulanPresensi(1)" ${bulan >= currentMonthIso() ? 'disabled' : ''} aria-label="Bulan berikutnya" class="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center font-bold disabled:opacity-35 disabled:cursor-not-allowed">›</button>
        </div>
        ${isSiswa() ? '' : `<button type="button" onclick="setAnakSub('izin')" class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 whitespace-nowrap shrink-0">+ Ajukan Izin</button>`}
      </div>

      <div class="sis-card p-5">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-base font-extrabold">Riwayat kehadiran</h3>
        </div>
        ${isLoading ? `
          <div class="space-y-3 py-2" role="status" aria-label="Memuat riwayat kehadiran">
            <div class="skel h-11 rounded-xl"></div>
            <div class="skel h-11 rounded-xl"></div>
            <div class="skel h-11 rounded-xl"></div>
          </div>` : (items.length ? `
          <div class="divide-y divide-slate-100">
            ${items.map(it => {
              const m = presensiStatusMeta(it.status);
              const sub = it.jam_masuk ? `Jam masuk ${esc(it.jam_masuk)}` : (it.keterangan ? esc(it.keterangan) : (m.code === 'H' ? 'Tercatat guru kelas' : 'Tidak ada keterangan'));
              return `
                <div class="flex items-center justify-between gap-3 py-3.5">
                  <div class="min-w-0">
                    <div class="text-sm font-extrabold">${esc(formatTanggalId(it.tanggal))}</div>
                    <div class="text-xs sis-mute mt-0.5 truncate">${sub}</div>
                  </div>
                  ${m.cls ? `<span class="sis-pill ${m.cls}">${esc(m.label)}</span>` : `<span class="text-xs sis-mute font-semibold">${esc(m.label)}</span>`}
                </div>`;
            }).join('')}
          </div>` : `
          <div class="text-center py-6">
            <div class="flex justify-center sis-mute mb-2">${sisIcon('i-check', 30)}</div>
            <p class="text-xs font-semibold">Belum ada catatan kehadiran di bulan ${esc(labelBulanId(bulan))}.</p>
          </div>`)}
        ${usingFallback && items.length ? `<p class="text-[11px] sis-mute mt-3 pt-3 border-t border-dashed border-slate-200">Menampilkan status terbaru & izin disetujui. Riwayat bulanan lengkap akan otomatis aktif setelah backend diperbarui.</p>` : ''}
      </div>
    </div>`;
}

function renderAnakView() {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    return `
      <div class="sis-card p-8 text-center view-enter">
        <div class="w-14 h-14 rounded-2xl sis-tone-t1 flex items-center justify-center mx-auto mb-3">${sisIcon('i-kids', 28)}</div>
        <h2 class="text-base font-extrabold">Belum Ada Data Siswa Terhubung</h2>
        <p class="text-xs sis-mute mt-1">Hubungi operator sekolah apabila akun Anda belum ditautkan dengan data putra/putri Anda.</p>
      </div>
    `;
  }

  const activeId = AppState.selectedChildId || anakList[0].id_siswa;
  const activeAnak = anakList.find(a => a.id_siswa === activeId) || anakList[0];
  const detail = AppState.detailAnak && AppState.detailAnak.semua_anak
    ? AppState.detailAnak.semua_anak[activeAnak.id_siswa]
    : AppState.detailAnak;

  const kaih = detail && detail.kebiasaan ? detail.kebiasaan : { tersedia: false, logs: [] };
  const gmb = detail && detail.gembira ? detail.gembira : { tersedia: false, ringkasan: { positif: 0, negatif: 0, poin: 0 }, catatan: [] };
  const izinAnak = (b.izin || []).filter(iz => iz.id_siswa === activeAnak.id_siswa);
  const menungguIzin = izinAnak.filter(iz => iz.status_verifikasi === 'MENUNGGU').length;
  const presToday = (b.presensi_hari_ini || []).find(p => p.id_siswa === activeAnak.id_siswa);
  const todayMeta = presensiStatusMeta(presToday && presToday.status);
  const memuat = !detail && !AppState.detailError && (AppState.detailLoading || !AppState.detailAnak);
  const sub = AppState.anakSubTab || 'menu';

  const childSwitcher = anakList.length > 1 ? `
    <div class="grid ${anakList.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:flex sm:flex-wrap'} gap-2">
      ${anakList.map(a => `
        <button type="button" onclick="selectChild(${ja(a.id_siswa)})"
          class="px-3 py-2.5 rounded-2xl text-xs font-bold border text-center truncate transition ${a.id_siswa === activeAnak.id_siswa ? 'bg-brand-700 text-white border-brand-700 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
          ${esc(String(a.nama_siswa || '').split(' ').slice(0, 2).join(' '))} (Kls ${esc(a.kelas)})
        </button>
      `).join('')}
    </div>` : '';

  // 1. Halaman Utama (Hub Ananda — 5 Kartu Menu Vertikal + Ringkasan 1 Baris)
  if (sub === 'menu') {
    const kaihLog = (kaih.logs && kaih.logs[0]) || null;
    const kaihSub = kaihLog && kaihLog.skor && kaihLog.skor.persen != null
      ? `${kaihLog.skor.persen}% pekan terakhir${kaihLog.skor.predikat ? ' · ' + kaihLog.skor.predikat : ''}`
      : (memuat ? 'Memuat capaian pekan ini…' : 'Pembiasaan & ibadah mingguan');
    const gmbPoin = gmb && gmb.ringkasan ? Number(gmb.ringkasan.poin) || 0 : 0;
    const gmbCnt = (gmb && Array.isArray(gmb.catatan)) ? gmb.catatan.length : 0;
    const gmbSub = gmbCnt ? `${gmbPoin >= 0 ? '+' : ''}${gmbPoin} poin · ${gmbCnt} catatan` : (memuat ? 'Memuat catatan perilaku…' : 'Catatan sikap & karakter');
    const izinSub = menungguIzin > 0 ? `${menungguIzin} menunggu verifikasi` : (izinAnak.length ? `${izinAnak.length} riwayat pengajuan` : 'Tidak ada pengajuan aktif');

    const menuCards = [
      { id: 'presensi', title: 'Presensi Siswa', desc: todayMeta.code ? `Hari ini: ${todayMeta.label}` : 'Riwayat kehadiran bulanan', icon: 'i-check', tone: 't1', badge: 0 },
      { id: 'kaih',     title: '7KAIH',          desc: kaihSub, icon: 'i-star', tone: 't3', badge: 0 },
      { id: 'gembira',  title: 'GEMBIRA',        desc: gmbSub,  icon: 'i-shield', tone: 't4', badge: 0 },
      { id: 'izin',     title: 'Ajukan Izin',    desc: izinSub, icon: 'i-send', tone: 't2', badge: menungguIzin },
      { id: 'biodata',  title: 'Biodata Ananda', desc: 'Lihat & perbarui kontak darurat', icon: 'i-user', tone: 't5', badge: 0 }
    ];

    return `
      <div class="max-w-4xl mx-auto space-y-4 pb-28 sm:pb-8 view-enter">
        <div>
          <h2 class="text-2xl font-extrabold tracking-tight">Ananda</h2>
          <p class="text-xs sis-mute mt-0.5">Pantau kehadiran, pembiasaan, perilaku, dan data putra/putri Anda.</p>
        </div>
        ${childSwitcher}

        ${(() => {
          const fotoUrl = String(activeAnak.foto_url || '').trim();
          const avatarHtml = fotoUrl
            ? `<img src="${esc(fotoUrl)}" alt="${esc(activeAnak.nama_siswa)}" class="w-14 h-14 rounded-full object-cover shrink-0 border-2 border-white/40 bg-white" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" /><div class="w-14 h-14 rounded-full items-center justify-center font-extrabold text-base shrink-0 border-2 border-amber-200/70" style="display:none;background:#fde68a;color:#78350f">${esc(getInitials(activeAnak.nama_siswa))}</div>`
            : `<div class="w-14 h-14 rounded-full flex items-center justify-center font-extrabold text-base shrink-0 border-2 border-amber-200/70" style="background:#fde68a;color:#78350f">${esc(getInitials(activeAnak.nama_siswa))}</div>`;
          const kaihChip = (kaihLog && kaihLog.skor && kaihLog.skor.persen != null) ? `${kaihLog.skor.persen}%` : '—';
          const gmbChip = gmbCnt ? `${gmbPoin >= 0 ? '+' : ''}${gmbPoin} poin` : '—';
          const absenTxt = activeAnak.no_absen ? `Absen ${esc(activeAnak.no_absen)}` : '';
          return `
        <div class="relative overflow-hidden rounded-2xl p-4 text-white shadow-md" style="background:linear-gradient(135deg,#166534 0%,#14532d 100%)">
          <div style="position:absolute;top:-28px;right:-24px;width:110px;height:110px;border-radius:999px;background:rgba(255,255,255,.08);pointer-events:none"></div>
          <div class="relative z-10 flex items-center gap-3.5">
            ${avatarHtml}
            <div class="flex-1 min-w-0">
              <div class="text-base font-extrabold leading-snug text-white truncate">${esc(activeAnak.nama_siswa)}</div>
              <div class="flex flex-wrap items-center gap-1.5 mt-1">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold" style="background:rgba(255,255,255,.18);color:#fff">Kelas ${esc(activeAnak.kelas)}</span>
                ${activeAnak.nisn ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" style="background:rgba(255,255,255,.12);color:#ecfdf5">NISN ${esc(activeAnak.nisn)}</span>` : ''}
                ${absenTxt ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold" style="background:rgba(255,255,255,.12);color:#ecfdf5">${absenTxt}</span>` : ''}
              </div>
            </div>
            ${todayMeta.cls ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0" style="background:#fef3c7;color:#78350f">${esc(todayMeta.label)}</span>` : ''}
          </div>
          <div class="relative z-10 grid grid-cols-2 gap-2 mt-3.5 pt-3" style="border-top:1px solid rgba(255,255,255,.18)">
            <div class="rounded-xl px-3 py-1.5 flex items-center justify-between" style="background:rgba(255,255,255,.1)">
              <span class="text-[11px] font-semibold" style="color:#d1fae5">7KAIH</span>
              <strong class="text-xs font-extrabold text-white">${esc(kaihChip)}</strong>
            </div>
            <div class="rounded-xl px-3 py-1.5 flex items-center justify-between" style="background:rgba(255,255,255,.1)">
              <span class="text-[11px] font-semibold" style="color:#d1fae5">GEMBIRA</span>
              <strong class="text-xs font-extrabold text-white">${esc(gmbChip)}</strong>
            </div>
          </div>
        </div>`;
        })()}

        ${(() => {
          const grp1 = menuCards.filter(c => ['presensi', 'kaih', 'gembira'].includes(c.id));
          const grp2 = menuCards.filter(c => ['izin', 'biodata'].includes(c.id));
          const renderGrp = (title, arr) => `
            <div>
              <div class="sis-sec-lbl">${esc(title)}</div>
              <div class="sis-list-card">
                ${arr.map(c => `
                  <button type="button" onclick="setAnakSub(${ja(c.id)})" data-nobusy class="sis-list-row">
                    <span class="w-10 h-10 rounded-xl sis-tone-${c.tone} flex items-center justify-center shrink-0">${sisIcon(c.icon, 20)}</span>
                    <span class="flex-1 min-w-0">
                      <span class="block text-sm font-bold text-slate-900 truncate">${esc(c.title)}</span>
                      <span class="block text-xs sis-mute truncate">${esc(c.desc)}</span>
                    </span>
                    ${c.badge > 0 ? `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">${c.badge}</span>` : ''}
                    <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
                  </button>`).join('')}
              </div>
            </div>`;
          return `<div class="space-y-4 pt-1">${renderGrp('Kehadiran & Karakter', grp1)}${renderGrp('Administrasi & Data', grp2)}</div>`;
        })()}
      </div>`;
  }

  // 2. Halaman Dalam Fokus (Tombol Kembali ← ke Hub Ananda)
  const TITLES = {
    presensi: 'Presensi Siswa',
    kaih: '7KAIH',
    gembira: 'GEMBIRA',
    izin: 'Pengajuan Izin',
    biodata: 'Biodata Ananda'
  };

  return `
    <div class="max-w-4xl mx-auto space-y-5 view-enter">
      <div class="flex items-center gap-3.5 pt-1">
        <button type="button" onclick="setAnakSub('menu')" aria-label="Kembali ke Ananda" class="sis-back-btn shrink-0">
          ${sisIcon('i-back', 22)}
        </button>
        <div class="min-w-0 flex-1">
          <h2 class="text-2xl font-extrabold tracking-tight leading-tight">${esc(TITLES[sub] || 'Ananda')}</h2>
          <p class="text-xs font-medium sis-mute mt-0.5 truncate">${esc(activeAnak.nama_siswa)} · Kelas ${esc(activeAnak.kelas)}</p>
        </div>
      </div>
      ${childSwitcher}

      ${sub === 'presensi' ? renderPresensiAnakPanel(activeAnak, b, izinAnak) : ''}
      ${['kaih', 'gembira'].includes(sub) ? (AppState.detailError && !detail ? Skel.fail("retryLoad('anak')", 'Data ananda belum dapat dimuat.') : memuat ? renderAnakSkeleton() : `
        ${sub === 'kaih' ? renderKaihPanel(kaih) : ''}
        ${sub === 'gembira' ? renderGembiraPanel(gmb) : ''}`) : ''}
      ${sub === 'izin' ? renderIzinAnakPanel(activeAnak, izinAnak) : ''}
      ${sub === 'biodata' ? renderBiodataPanel(activeAnak) : ''}
    </div>
  `;
}

function renderAnakSkeleton() {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-6 space-y-4" role="status" aria-live="polite" aria-label="Memuat data ananda">
      ${Skel.line('w-32', 'h-3')}${Skel.line('w-40', 'h-9')}${Skel.line('w-full', 'h-3')}
      <div class="grid grid-cols-5 gap-2">${'<div class="skel h-20 rounded-2xl"></div>'.repeat(5)}</div>
    </div>`;
}

function retryLoad(key) {
  AppState.loadErr[key] = false;
  if (key === 'anak') AppState.detailError = false;
  renderApp();
  const fn = {
    beranda: () => refreshBeranda(true), dokumen: () => loadDokumen(false), galeri: () => loadGaleri(false), berita: () => loadBerita(false),
    laporan: () => loadLaporan(false), anak: () => loadDetailAnak(false), karya: () => loadKarya(false)
  }[key];
  if (fn) fn();
}

function selectChild(sid) {
  AppState.detailError = false;
  AppState.selectedChildId = sid;
  AppState.selectedKaihWeekIdx = 0;
  AppState.karyaSiswa = '';
  const _inPres = AppState.activeTab === 'anak' && AppState.anakSubTab === 'presensi';
  if (_inPres) { AppState.presensiAnakData = null; AppState.presensiAnakLoading = true; }
  renderApp();
  if (_inPres) loadRiwayatPresensiAnak(false);
  if (!AppState.detailLoading && (!AppState.detailAnak || !AppState.detailAnak.semua_anak || !AppState.detailAnak.semua_anak[sid])) {
    loadDetailAnak(false);
  }
}

function renderKaihPanel(kaih) {
  const logs = kaih.logs || [];

  if (!logs.length) {
    return `
      <div class="bg-white rounded-3xl border border-slate-200 p-7 text-center">
        <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <i class="ph-fill ph-sun-horizon text-2xl"></i>
        </div>
        <h3 class="text-sm font-bold text-slate-900">${kaih.tersedia === false ? 'Data 7KAIH Belum Tersedia' : 'Belum Ada Catatan Mingguan 7KAIH'}</h3>
        <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          ${kaih.tersedia === false
            ? 'Data 7KAIH belum tersedia di sistem. Silakan hubungi admin sekolah.'
            : 'Belum ada jurnal mingguan yang tercatat atas nama ananda. Jika ananda sudah mengisi, hubungi guru kelas untuk memeriksa kecocokan NISN/ID siswa.'}
          <br><br>Skor pembiasaan anak menggunakan skala <strong>0–7 per waktu salat</strong> (maks. 35) dan <strong>0–4 untuk 7 kebiasaan lainnya</strong> (maks. 28).
        </p>
      </div>
    `;
  }

  const sc = kaih.skala || {};
  const salatPer = Number(sc.salat_per_waktu) || 7;
  const lainPer = Number(sc.lain_per_kebiasaan) || 4;
  const ambang = (sc.ambang && sc.ambang.length === 3) ? sc.ambang : [85, 70, 50];
  const KAIH_KEBIASAAN = [
    { key: 'bangun', label: 'Bangun Pagi', icon: 'ph-alarm', color: 'bg-sky-500' },
    { key: 'tidur', label: 'Tidur Cepat', icon: 'ph-moon-stars', color: 'bg-indigo-500' },
    { key: 'mengaji', label: 'Mengaji / Ibadah', icon: 'ph-book-open', color: 'bg-emerald-500' },
    { key: 'olahraga', label: 'Berolahraga', icon: 'ph-person-simple-run', color: 'bg-orange-500' },
    { key: 'makan', label: 'Makan Sehat & Bergizi', icon: 'ph-bowl-food', color: 'bg-lime-600' },
    { key: 'belajar', label: 'Gemar Belajar', icon: 'ph-pencil-ruler', color: 'bg-cyan-600' },
    { key: 'sosial', label: 'Bermasyarakat', icon: 'ph-hand-heart', color: 'bg-rose-500' }
  ];
  const WAKTU_SALAT = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
  const predCls = (p) => ({
    'Sangat Baik': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Baik': 'bg-sky-100 text-sky-800 border-sky-200',
    'Cukup': 'bg-amber-100 text-amber-800 border-amber-200'
  }[p] || 'bg-rose-100 text-rose-800 border-rose-200');
  const predText = (pct) => pct >= ambang[0] ? 'Sangat Baik' : pct >= ambang[1] ? 'Baik' : pct >= ambang[2] ? 'Cukup' : 'Perlu Pendampingan';
  // Lengkapi total/persen di sisi klien bila backend lama belum mengirimnya.
  const norm = (lg) => {
    const s = Object.assign({}, lg.skor || {});
    const sl = s.salat || {};
    if (s.salat_total == null) s.salat_total = WAKTU_SALAT.reduce((a, [k]) => a + (Number(sl[k]) || 0), 0);
    const salatMaks = salatPer * 5, lainMaks = lainPer * 7, maks = salatMaks + lainMaks;
    const lain = KAIH_KEBIASAAN.reduce((a, it) => a + (Number(s[it.key]) || 0), 0);
    if (s.total == null) s.total = s.salat_total + lain;
    s.lain_total = s.lain_total != null ? s.lain_total : lain;
    s.maks = s.maks || maks;
    if (s.persen == null) s.persen = Math.round(Math.min(s.total, s.maks) / s.maks * 100);
    s.predikat = s.predikat || predText(s.persen);
    return Object.assign({}, lg, { skor: s });
  };
  const nlogs = logs.map(norm);
  nlogs.forEach((l, i) => { if (l.skor.selisih === undefined && nlogs[i + 1]) l.skor.selisih = l.skor.persen - nlogs[i + 1].skor.persen; });

  const idx = Math.min(AppState.selectedKaihWeekIdx, nlogs.length - 1);
  const cur = nlogs[idx];
  const sk = cur.skor;
  const salat = sk.salat || {};
  const salatMaks = sk.salat_maks || salatPer * 5;
  const lainMaks = sk.lain_maks || lainPer * 7;

  const waktuSalat = WAKTU_SALAT.map(([k, label]) => ({ label, val: Number(salat[k]) || 0 }));
  const items = KAIH_KEBIASAAN.map(it => Object.assign({ val: Number(sk[it.key]) || 0, max: lainPer }, it));

  // Catatan otomatis: apa yang sudah baik & apa yang perlu dibantu
  const semua = [
    ...waktuSalat.map(w => ({ nama: 'Salat ' + w.label, rasio: w.val / salatPer })),
    ...items.map(it => ({ nama: it.label, rasio: it.val / it.max }))
  ];
  const perlu = semua.filter(x => x.rasio < 0.5).sort((a, b) => a.rasio - b.rasio).slice(0, 3);
  const kuat = semua.filter(x => x.rasio >= 0.85).slice(0, 3);
  const sel = sk.selisih;

  // Tren beberapa minggu terakhir (lama → baru)
  const tren = nlogs.slice(0, 8).map((l, i) => ({ i, l })).reverse();

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-slate-100">
          <span class="self-start text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">7 Kebiasaan Anak Indonesia Hebat</span>
          <div class="flex items-center gap-2">
            <select onchange="AppState.selectedKaihWeekIdx=Number(this.value); renderApp()" aria-label="Pilih Minggu 7KAIH"
              class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:ring-2 focus:ring-brand-500">
              ${nlogs.map((lg, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>Minggu ${esc(lg.minggu_ke)} (${esc(lg.bulan)} ${esc(lg.tahun)})</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span class="text-xs font-semibold text-slate-500">Capaian pekan ini</span>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-extrabold text-slate-900">${esc(sk.persen)}%</span>
              <span class="text-xs text-slate-500">(${esc(sk.total)} dari ${esc(sk.maks)} poin)</span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1">
            <div class="flex flex-wrap items-center justify-end gap-1.5">
              <span class="px-3 py-1 rounded-xl text-xs font-extrabold border ${predCls(sk.predikat)}">${esc(sk.predikat)}</span>
              <span class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${(Number(sk.persen) || 0) >= (200 / 3) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}">${(Number(sk.persen) || 0) >= (200 / 3) ? 'Sudah Terbiasa' : 'Belum Terbiasa'}</span>
            </div>
            ${sel == null ? '' : `<span class="text-[11px] font-semibold ${sel > 0 ? 'text-emerald-700' : sel < 0 ? 'text-rose-700' : 'text-slate-500'}">
              ${sel > 0 ? '▲ naik ' + esc(sel) + '%' : sel < 0 ? '▼ turun ' + esc(Math.abs(sel)) + '%' : '■ sama'} dari pekan sebelumnya</span>`}
          </div>
        </div>
        <div class="w-full h-3 rounded-full bg-slate-100 overflow-hidden mt-3">
          <div class="h-full rounded-full bg-brand-700" style="width:${Math.min(100, Number(sk.persen) || 0)}%"></div>
        </div>

        ${(perlu.length || kuat.length) ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            ${kuat.length ? `<div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"><strong>👍 Sudah baik:</strong> ${esc(kuat.map(x => x.nama).join(', '))}</div>` : ''}
            ${perlu.length ? `<div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><strong>💡 Perlu didampingi:</strong> ${esc(perlu.map(x => x.nama).join(', '))}</div>` : ''}
          </div>` : ''}

        <details class="mt-3 text-[11px] text-slate-500">
          <summary class="cursor-pointer font-semibold text-slate-600">Cara membaca angka</summary>
          <ul class="mt-1.5 list-disc pl-5 space-y-1">
            <li><strong>Salat:</strong> nilai 0–${salatPer} per waktu salat (misal <em>5/${salatPer}</em> = 5 dari ${salatPer} hari). Lima waktu → maksimum ${salatMaks} poin.</li>
            <li><strong>Kebiasaan lain:</strong> nilai 0–${lainPer} untuk tiap dari 7 kebiasaan → maksimum ${lainMaks} poin.</li>
            <li><strong>Persen</strong> = total poin ÷ ${sk.maks}. Predikat: Sangat Baik ≥ ${ambang[0]}%, Baik ≥ ${ambang[1]}%, Cukup ≥ ${ambang[2]}%, di bawahnya Perlu Pendampingan. Status kebiasaan (Panduan 2025): <strong>Sudah Terbiasa</strong> ≥ 2/3 (66,7%).</li>
          </ul>
        </details>
      </div>

      ${tren.length > 1 ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Perkembangan ${tren.length} Pekan Terakhir</h4>
        <div class="mt-3 flex items-end gap-2 h-28">
          ${tren.map(({ i, l }) => `
            <button type="button" onclick="AppState.selectedKaihWeekIdx=${i}; renderApp()" aria-label="Minggu ${esc(l.minggu_ke)}"
              class="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span class="text-[11px] font-bold text-slate-600">${esc(l.skor.persen)}</span>
              <div class="w-full rounded-t-lg ${i === idx ? 'bg-amber-500' : 'bg-slate-300'}" style="height:${Math.max(6, Math.min(100, Number(l.skor.persen) || 0))}%"></div>
              <span class="text-[11px] text-slate-500">M${esc(l.minggu_ke)}</span>
            </button>`).join('')}
        </div>
      </div>` : ''}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="ph-fill ph-mosque text-lg"></i></div>
            <div>
              <h4 class="text-sm font-bold text-slate-900">Beribadah: Salat 5 Waktu</h4>
              <p class="text-[11px] text-slate-500">Jumlah hari salat dilaksanakan (maks. ${salatPer} hari per waktu)</p>
            </div>
          </div>
          <span class="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold whitespace-nowrap shrink-0">${esc(sk.salat_total)} / ${salatMaks}</span>
        </div>
        <div class="grid grid-cols-5 gap-2">
          ${waktuSalat.map(w => `
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <div class="text-[11px] font-semibold text-slate-500">${esc(w.label)}</div>
              <div class="text-base sm:text-lg font-extrabold text-slate-900 mt-1">${esc(w.val)}<span class="text-[11px] font-medium text-slate-400">/${salatPer}</span></div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden"><div class="h-full rounded-full ${w.val / salatPer < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'}" style="width:${Math.round(w.val / salatPer * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div>
            <h4 class="text-sm font-bold text-slate-900">Kebiasaan Harian Lainnya</h4>
            <p class="text-[11px] text-slate-500">Skala 0–${lainPer} per kebiasaan — makin tinggi makin konsisten</p>
          </div>
          <span class="text-xs font-bold text-slate-600 whitespace-nowrap shrink-0 ml-2">${esc(sk.lain_total)} / ${lainMaks}</span>
        </div>
        <div class="divide-y divide-slate-100">
          ${items.map(it => `
            <div class="py-3 first:pt-1 last:pb-1">
              <div class="flex items-center justify-between mb-1.5">
                <span class="flex items-center gap-2 text-xs font-bold text-slate-800"><i class="ph-fill ${it.icon} text-base text-brand-700"></i><span>${esc(it.label)}</span></span>
                <span class="text-xs font-extrabold text-slate-900 sis-tabnum">${esc(it.val)} <span class="text-slate-400 font-medium">/ ${it.max}</span></span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full rounded-full ${it.color}" style="width:${Math.round(Math.min(1, it.val / it.max) * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderGembiraPanel(gmb) {
  const r = gmb.ringkasan || { positif: 0, negatif: 0, poin: 0 };
  const catatan = gmb.catatan || [];

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-2.5">
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">Apresiasi</div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-1.5">${esc(r.positif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold text-amber-700 whitespace-nowrap">Pembinaan</div>
          <div class="text-2xl font-extrabold text-amber-600 mt-1.5">${esc(r.negatif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-3.5 text-center shadow-sm sis-gembira-kpi">
          <div class="text-[11px] font-semibold ${Number(r.poin) < 0 ? 'text-rose-700' : 'text-brand-700'} whitespace-nowrap">Total Poin</div>
          <div class="text-2xl font-extrabold ${Number(r.poin) < 0 ? 'text-rose-600' : 'text-brand-800'} mt-1.5">${esc(r.poin)}</div>
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <h3 class="text-sm font-bold text-slate-900">Riwayat Catatan Perilaku (GEMBIRA)</h3>
        </div>
        ${catatan.length ? `
          <div class="space-y-2.5">
            ${catatan.map(c => {
              const isPos = c.jenis === 'Positif';
              return `
                <div class="p-3.5 rounded-2xl border ${isPos ? 'bg-emerald-50/40 border-emerald-200' : 'bg-amber-50/40 border-amber-200'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                      ${esc(c.kategori)} (${c.poin > 0 ? '+' : ''}${esc(c.poin)} poin)
                    </span>
                    <span class="text-[11px] text-slate-500">${esc(formatTanggalId(c.tanggal))}</span>
                  </div>
                  <p class="text-xs sm:text-sm text-slate-800 mt-2">${esc(c.deskripsi || '-')}</p>
                  <div class="text-[11px] text-slate-500 mt-1.5">Dicatat oleh: ${esc(c.pencatat)}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
            <i class="ph ph-shield-star text-3xl text-slate-300"></i>
            <p class="text-xs text-slate-500">Belum ada catatan perilaku GEMBIRA untuk ananda.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function renderIzinAnakPanel(anak, izinList) {
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <p class="text-xs text-slate-500">Izin yang diterima otomatis tercatat ke presensi kelas.</p>
        <button type="button" onclick="openFormIzinModal(${ja(anak.id_siswa)})"
          class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition">
          <i class="ph-bold ph-plus"></i>
          <span>Ajukan Izin</span>
        </button>
      </div>

      ${izinList.length ? `
        <div class="sis-list-card">
          ${izinList.map(iz => {
            const st = STATUS_IZIN_META[iz.status_verifikasi] || STATUS_IZIN_META.MENUNGGU;
            const hasProof = !!safeHref(iz.bukti_url);
            const isWait = iz.status_verifikasi === 'MENUNGGU';
            return `
              <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-md shrink-0 ${iz.jenis_izin === 'Sakit' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}">
                      ${esc(iz.jenis_izin)}
                    </span>
                    <span class="text-xs font-bold text-slate-800 truncate">${esc(formatTanggalId(iz.tanggal_izin))}</span>
                  </div>
                  <span class="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.cls}">${esc(st.label)}</span>
                </div>
                <p class="text-xs text-slate-700">${esc(iz.keterangan)}</p>
                ${iz.catatan_guru ? `
                  <div class="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/70 text-xs text-emerald-950">
                    <span class="font-bold text-emerald-800">Catatan Wali Kelas:</span> ${esc(iz.catatan_guru)}
                  </div>
                ` : ''}
                ${(hasProof || isWait) ? `
                  <div class="flex items-center justify-between pt-1">
                    ${hasProof ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(iz.bukti_url))}, 'Lampiran Surat Izin', ${ja(iz.nama_siswa)})"
                        class="text-xs font-semibold text-brand-700 no-underline hover:opacity-80 transition-opacity flex items-center gap-1">
                        <i class="ph ph-image"></i><span>Lihat Lampiran</span>
                      </button>
                    ` : `<span></span>`}
                    ${isWait ? `
                      <div class="flex gap-2">
                        <button type="button" onclick="openFormIzinModal(${ja(iz.id_siswa)}, ${ja(iz.id_izin)})"
                          class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100">Ubah</button>
                        <button type="button" onclick="confirmBatalIzin(${ja(iz.id_izin)})"
                          class="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100">Batalkan</button>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p class="text-xs text-slate-500">Belum ada riwayat pengajuan izin untuk ${esc(anak.nama_siswa)}.</p>
        </div>
      `}
    </div>
  `;
}

function openFormIzinModal(defaultSid = '', editIdIzin = '') {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    showToast('Tidak ada data siswa yang terhubung dengan akun Anda.', 'warning');
    return;
  }
  const existing = editIdIzin ? (b.izin || []).find(x => x.id_izin === editIdIzin) : null;
  const selSid = existing ? existing.id_siswa : (defaultSid || AppState.selectedChildId || anakList[0].id_siswa);

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Ubah Pengajuan Izin' : 'Ajukan Izin / Sakit Digital'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <form id="form-izin" class="mt-4 space-y-4">
        ${!existing ? `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Siswa</label>
            <select name="id_siswa" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${anakList.map(a => `<option value="${esc(a.id_siswa)}" ${a.id_siswa === selSid ? 'selected' : ''}>${esc(a.nama_siswa)} (Kelas ${esc(a.kelas)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Tidak Masuk</label>
            <input type="date" name="tanggal_izin" required value="${esc(existing ? existing.tanggal_izin : todayIso())}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Keterangan</label>
            <select name="jenis_izin" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="Sakit" ${existing && existing.jenis_izin === 'Sakit' ? 'selected' : ''}>Sakit</option>
              <option value="Izin" ${existing && existing.jenis_izin === 'Izin' ? 'selected' : ''}>Izin Keluarga / Acara</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Alasan / Keterangan Lengkap</label>
          <textarea name="keterangan" rows="3" required minlength="3" maxlength="500"
            placeholder="Tuliskan alasan ketidakhadiran ananda secara jelas..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.keterangan : '')}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto Surat Dokter / Bukti (Opsional)</label>
          <input type="file" id="izin-file-input" accept="image/*"
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          <input type="hidden" name="bukti_url" id="izin-bukti-url" value="${esc(existing ? existing.bukti_url : '')}" />
          <div id="izin-upload-status" class="text-[11px] text-slate-500 mt-1">
            ${existing && existing.bukti_url ? 'Lampiran sebelumnya tersimpan.' : 'Format JPG/PNG/WebP (otomatis dikompresi).'}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-submit-izin" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 hover:bg-brand-800 text-white">
            ${existing ? 'Simpan Perubahan' : 'Kirim Pengajuan'}
          </button>
        </div>
      </form>
    </div>
  `);

  const fileInp = document.getElementById('izin-file-input');
  fileInp.onchange = async () => {
    const f = fileInp.files && fileInp.files[0];
    if (!f) return;
    const stEl = document.getElementById('izin-upload-status');
    stEl.textContent = 'Mengompresi & mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'izin' });
      if (up && up.ok) {
        document.getElementById('izin-bukti-url').value = up.url;
        stEl.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        stEl.innerHTML = `<span class="text-rose-600">${esc((up && up.message) || 'Gagal mengunggah.')}</span>`;
      }
    } catch (err) {
      stEl.innerHTML = `<span class="text-rose-600">${esc(err.message)}</span>`;
    }
  };

  document.getElementById('form-izin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-izin');
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    const fd = new FormData(e.target);
    const payload = {
      tanggal_izin: fd.get('tanggal_izin'),
      jenis_izin: fd.get('jenis_izin'),
      keterangan: fd.get('keterangan'),
      bukti_url: fd.get('bukti_url')
    };
    let res;
    if (existing) {
      payload.id_izin = existing.id_izin;
      res = await ApiClient.post('edit_izin', payload);
    } else {
      payload.id_siswa = fd.get('id_siswa');
      res = await ApiClient.post('kirim_izin', payload);
    }
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengajuan izin diperbarui.' : 'Pengajuan izin berhasil dikirim ke wali kelas.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim izin.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan Perubahan' : 'Kirim Pengajuan';
    }
  };
}

function confirmBatalIzin(idIzin) {
  openConfirmModal({
    title: 'Batalkan Pengajuan Izin?',
    message: 'Pengajuan izin yang dibatalkan tidak akan diproses oleh wali kelas.',
    confirmLabel: 'Ya, Batalkan',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('batal_izin', { id_izin: idIzin });
      if (res && res.ok) {
        showToast('Pengajuan izin telah dibatalkan.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal membatalkan izin.', 'error');
      }
    }
  });
}
