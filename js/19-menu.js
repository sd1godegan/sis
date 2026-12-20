'use strict';

/* ==========================================================================
 *  19. HALAMAN SEMUA MENU (IKON SVG GARIS BERSIH + PENCARIAN LANGSUNG)
 * ======================================================================== */
function getMenuGroups() {
  const b = AppState.beranda || {};
  const unreadInfo = (b.info_belum_dibaca || 0) + (b.belum_dibaca || 0);
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const laporanAktif = b.laporan_aktif || 0;
  const skmPerlu = b.skm && b.skm.perlu_diisi ? 1 : 0;
  const koreksi = AppState.koreksiMenunggu || 0;

  const go = (tab, opts) => opts ? `switchTab(${ja(tab)}, ${JSON.stringify(opts).replace(/"/g, '&quot;')})` : `switchTab(${ja(tab)})`;

  if (isStaff()) {
    return [
      {
        title: 'Kelas',
        items: [
          { label: 'Presensi Kelas', icon: 'i-check',  tone: 't1', badge: 0, go: go('operasional', { guruSubTab: 'presensi' }) },
          { label: 'Rekap',          icon: 'i-chart',  tone: 't2', badge: 0, go: go('operasional', { guruSubTab: 'rekap' }) },
          { label: 'Izin Siswa',     icon: 'i-send',   tone: 't3', badge: pendingIzin, go: go('operasional', { guruSubTab: 'izin' }) },
          { label: 'Dasbor Kelas',   icon: 'i-kids',   tone: 't4', badge: 0, go: go('beranda') },
          { label: 'Biodata Siswa',  icon: 'i-user',   tone: 't5', badge: 0, go: go('operasional', { guruSubTab: 'biodata' }) },
          { label: 'Kartu Pelajar',  icon: 'i-doc',    tone: 't2', badge: 0, go: go('kartu_pelajar') },
          { label: 'Koreksi Data',   icon: 'i-edit',   tone: 't6', badge: koreksi, go: go('operasional', { guruSubTab: 'koreksi' }) },
          ...(isAdminUser() ? [{ label: 'Akun Pengguna', icon: 'i-shield', tone: 't1', badge: 0, go: go('operasional', { guruSubTab: 'akun' }) }] : [])
        ]
      },
      {
        title: 'Ujian & Belajar',
        items: [
          { label: 'Ujian Digital', icon: 'i-edit',    tone: 't2', badge: 0, go: go('ujian') },
          { label: 'Karya Siswa',   icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') },
          { label: 'Materi MPI', icon: 'i-book', tone: 't1', badge: 0, go: go('belajar') }
        ]
      },
      {
        title: 'Informasi Sekolah',
        items: [
          { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
          { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
          { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
          { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) },
          { label: 'Dokumen',    icon: 'i-doc',  tone: 't5', badge: 0, go: go('dokumen') }
        ]
      },
      {
        title: 'Layanan',
        items: [
          ...(isAdminUser() ? [{ label: 'Persuratan', icon: 'i-doc', tone: 't3', badge: 0, go: go('persuratan') }] : []),
          { label: 'Lapor BSAN',      icon: 'i-shield', tone: 't5', badge: laporanAktif, go: go('laporan') },
          { label: 'Survei SKM',      icon: 'i-chart',  tone: 't6', badge: skmPerlu, go: go('skm') },
          { label: 'Jadwal Mengajar', icon: 'i-clock',  tone: 't1', badge: 0, go: go('jadwal') },
          { label: 'Profil',          icon: 'i-user',   tone: 't2', badge: 0, go: go('profil') }
        ]
      }
    ];
  }

  if (isSiswa()) {
    return [
      {
        title: 'Belajar',
        items: [
          { label: 'Materi MPI',  icon: 'i-book',    tone: 't1', badge: 0, go: go('belajar') },
          { label: 'Ujian',       icon: 'i-edit',    tone: 't2', badge: typeof ujianAktifCount === 'function' ? ujianAktifCount() : 0, go: go('ujian') },
          { label: 'Jadwal',      icon: 'i-clock',   tone: 't3', badge: 0, go: go('jadwal') },
          { label: 'Karya Siswa', icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') }
        ]
      },
      {
        title: 'Informasi Sekolah',
        items: [
          { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
          { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
          { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
          { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) }
        ]
      },
      {
        title: 'Akun',
        items: [
          { label: 'Kartu Pelajar', icon: 'i-doc', tone: 't1', badge: 0, go: go('kartu_pelajar') },
          { label: 'Profil', icon: 'i-user', tone: 't2', badge: 0, go: go('profil') }
        ]
      }
    ];
  }

  // Orang Tua / Wali
  return [
    {
      title: 'Ananda',
      items: [
        { label: 'Jadwal',      icon: 'i-clock', tone: 't1', badge: 0, go: go('jadwal') },
        { label: 'Presensi',    icon: 'i-check', tone: 't1', badge: 0, go: go('anak', { anakSubTab: 'presensi' }) },
        { label: 'Ajukan Izin', icon: 'i-send',  tone: 't3', badge: 0, go: go('anak', { anakSubTab: 'izin' }) },
        { label: 'Biodata',     icon: 'i-user',  tone: 't4', badge: 0, go: go('anak', { anakSubTab: 'biodata' }) },
        { label: 'Kartu Pelajar', icon: 'i-doc', tone: 't2', badge: 0, go: go('kartu_pelajar') },
        { label: 'Perilaku',    icon: 'i-star',  tone: 't5', badge: 0, go: go('anak', { anakSubTab: 'gembira' }) }
      ]
    },
    {
      title: 'Belajar',
      items: [
        { label: 'Materi MPI',  icon: 'i-book',    tone: 't1', badge: 0, go: go('belajar') },
        { label: 'Karya Siswa', icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') }
      ]
    },
    {
      title: 'Informasi Sekolah',
      items: [
        { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
        { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
        { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
        { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) },
        { label: 'Dokumen',    icon: 'i-doc',  tone: 't5', badge: 0, go: go('dokumen') }
      ]
    },
    {
      title: 'Layanan',
      items: [
        { label: 'Permohonan Surat', icon: 'i-doc', tone: 't3', badge: 0, go: go('persuratan') },
        { label: 'Lapor BSAN', icon: 'i-shield', tone: 't5', badge: laporanAktif, go: go('laporan') },
        ...(b.skm ? [{ label: 'Survei SKM', icon: 'i-chart', tone: 't6', badge: skmPerlu, go: go('skm') }] : []),
        { label: 'Profil',     icon: 'i-user',   tone: 't2', badge: 0, go: go('profil') }
      ]
    }
  ];
}

function menuFilterInput(val) {
  AppState.menuSearch = String(val || '');
  const box = document.getElementById('sis-menu-groups-wrap');
  if (box) box.innerHTML = renderMenuGroupsHtml(AppState.menuSearch);
}

function renderMenuGroupsHtml(query) {
  const q = String(query || '').trim().toLowerCase();
  const groups = getMenuGroups().map(g => ({
    title: g.title,
    items: q ? g.items.filter(it => it.label.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)) : g.items
  })).filter(g => g.items.length > 0);

  if (!groups.length) {
    return `
      <div class="sis-card p-8 text-center mt-5">
        <div class="flex justify-center sis-mute">${sisIcon('i-search', 32)}</div>
        <div class="text-sm font-bold mt-2">Menu tidak ditemukan</div>
        <p class="text-xs sis-mute mt-1">Coba kata kunci lain seperti Jadwal, Karya, Berita, atau Izin.</p>
      </div>`;
  }

  return groups.map(g => `
    <section class="mt-5">
      <div class="sis-menu-group">${esc(g.title)}</div>
      <div class="sis-menu-grid">
        ${g.items.map(it => `
          <button type="button" onclick="${it.go}" class="sis-menu-tile">
            <span class="sis-menu-ic sis-tone-${it.tone}">${sisIcon(it.icon, 26)}${it.badge > 0 ? `<span class="sis-menu-dot">${it.badge > 99 ? '99+' : it.badge}</span>` : ''}</span>
            <span class="sis-menu-lbl">${esc(it.label)}</span>
          </button>`).join('')}
      </div>
    </section>`).join('');
}

function renderSemuaMenuView() {
  const roleSub = isStaff()
    ? (isAdminUser() ? 'Menu untuk admin & guru' : 'Menu untuk guru')
    : isSiswa() ? 'Menu untuk siswa' : 'Menu untuk orang tua';
  const backTab = AppState._prevTab && AppState._prevTab !== 'menu' ? AppState._prevTab : 'beranda';

  return `
    <div class="max-w-4xl mx-auto pb-4 view-enter">
      <div class="flex items-center gap-3.5 pt-1">
        <button type="button" onclick="switchTab(${ja(backTab)})" aria-label="Kembali"
          class="sis-back-btn shrink-0">
          ${sisIcon('i-back', 22)}
        </button>
        <div class="min-w-0">
          <h2 class="text-2xl font-extrabold tracking-tight leading-tight">Semua Menu</h2>
          <p class="text-xs font-medium sis-mute mt-0.5">${esc(roleSub)}</p>
        </div>
      </div>

      <label class="sis-menu-search mt-4">
        <span class="sis-mute shrink-0">${sisIcon('i-search', 20)}</span>
        <input type="search" value="${esc(AppState.menuSearch || '')}" oninput="sisDebounce('menu', () => menuFilterInput(this.value), 160)"
          placeholder="Cari menu…" autocomplete="off"
          class="w-full bg-transparent outline-none text-sm font-medium" />
      </label>

      <div id="sis-menu-groups-wrap">
        ${renderMenuGroupsHtml(AppState.menuSearch || '')}
      </div>
    </div>`;
}
