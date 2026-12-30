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
          { label: 'Siswa Baru',     icon: 'i-user',   tone: 't1', badge: 0, go: 'openModalSiswaBaru()' },
          ...(isAdminUser() ? [
            { label: 'Akun Pengguna', icon: 'i-shield', tone: 't1', badge: 0, go: go('operasional', { guruSubTab: 'akun' }) },
            { label: 'Pemeliharaan',  icon: 'i-shield', tone: 't3', badge: 0, go: 'openModalAdminSyncCache()' }
          ] : [])
        ]
      },
      {
        title: 'Ujian & Belajar',
        items: [
          { label: 'Ujian Digital', icon: 'i-edit',    tone: 't2', badge: 0, go: go('ujian') },
          { label: 'Karya Siswa',   icon: 'i-palette', tone: 't4', badge: 0, go: go('karya') },
          { label: 'Materi MPI', icon: 'i-book', tone: 't1', badge: 0, go: go('belajar') },
          { label: 'Jurnal',    icon: 'i-doc',  tone: 't3', badge: 0, go: "location.href='catatan.html'" }
        ]
      },
      {
        title: 'Informasi Sekolah',
        items: [
          { label: 'Agenda',     icon: 'i-cal',  tone: 't1', badge: 0, go: go('agenda') },
          { label: 'Berita',     icon: 'i-news', tone: 't2', badge: 0, go: go('berita') },
          { label: 'Galeri',     icon: 'i-img',  tone: 't3', badge: 0, go: go('galeri') },
          { label: 'Pengumuman', icon: 'i-mega', tone: 't4', badge: unreadInfo, go: go('info', { infoSubTab: 'pengumuman' }) },
          { label: 'Dokumen',        icon: 'i-doc',  tone: 't5', badge: 0, go: go('dokumen') },
          ...(isAdminUser() ? [{ label: 'Kelola Website', icon: 'i-news', tone: 't1', badge: 0, go: "location.href='web.html'" }] : []),
          { label: 'GEMBIRA', icon: 'i-star', tone: 't5', badge: 0, go: 'bukaGembira()' },
  { label: 'Kegiatan', icon: 'i-flag', tone: 't2', badge: 0, go: 'bukaKegiatan()' },
          { label: '7KAIH',   icon: 'i-check', tone: 't2', badge: 0, go: 'buka7Kaih()' }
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
          { label: 'Akademik',    icon: 'i-chart',   tone: 't1', badge: 0, go: go('akademik') },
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
        { label: 'Akademik',      icon: 'i-chart', tone: 't1', badge: 0, go: go('akademik') },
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
    <div class="max-w-4xl mx-auto pb-16 view-enter">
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


/* ==================== MODAL TAMBAH SISWA BARU (SPMB OFFLINE -> MASTER_SISWA 7KAIH) ==================== */
function openModalSiswaBaru() {
  const old = document.getElementById('modalSiswaBaruOv');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'modalSiswaBaruOv';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,.55);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:14px';
  ov.innerHTML = `
    <div role="dialog" aria-modal="true" style="width:100%;max-width:460px;max-height:90vh;overflow-y:auto;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(15,23,42,.28);border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:14px 16px;border-bottom:3px solid #eab308;display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div>
          <div style="font-size:15px;font-weight:800">Tambah Siswa Baru</div>
          <div style="font-size:11px;opacity:.88">Langsung masuk ke Master_Siswa 7KAIH</div>
        </div>
        <button type="button" id="sbCloseBtn" style="background:rgba(255,255,255,.18);border:none;color:#fff;width:30px;height:30px;border-radius:8px;font-size:18px;cursor:pointer">×</button>
      </div>
      <div style="padding:14px 16px;display:flex;flex-direction:column;gap:12px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f1f5f9;padding:4px;border-radius:11px">
          <button type="button" id="sbTab1" style="padding:8px;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:#fff;color:#14532d;box-shadow:0 1px 3px rgba(0,0,0,.08)">Tambah Satuan</button>
          <button type="button" id="sbTab2" style="padding:8px;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;background:transparent;color:#64748b">Tempel dari Excel</button>
        </div>
        <div id="sbPane1" style="display:flex;flex-direction:column;gap:9px">
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">NIS *</label><input id="sbNis" type="text" placeholder="Contoh: 2627001" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Nama Lengkap Siswa *</label><input id="sbNama" type="text" placeholder="Nama lengkap sesuai akta" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Kelas *</label><select id="sbKelas" style="width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;background:#fff;box-sizing:border-box">${['1','2','3','4','5','6'].map(k=>`<option value="${k}">Kelas ${k}</option>`).join('')}</select></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">No. Absen (opsional)</label><input id="sbAbsen" type="number" min="1" placeholder="Otomatis" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
          </div>
          <div><label style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:3px">Nama Orang Tua / Wali</label><input id="sbOrtu" type="text" placeholder="Nama wali siswa" style="width:100%;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;box-sizing:border-box" /></div>
        </div>
        <div id="sbPane2" style="display:none;flex-direction:column;gap:8px">
          <div style="font-size:11px;color:#475569;line-height:1.45;background:#f0fdf4;border:1px solid #dcfce7;padding:8px 10px;border-radius:10px">Salin baris dari Excel/Spreadsheet dengan urutan kolom:<br><b>NIS &nbsp;⇥&nbsp; Nama_Siswa &nbsp;⇥&nbsp; Kelas &nbsp;⇥&nbsp; No_Absen &nbsp;⇥&nbsp; Nama_Ortu</b></div>
          <textarea id="sbBulk" placeholder="2627001\tBudi Santoso\t1\t1\tSiti Aminah" style="width:100%;min-height:130px;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;line-height:1.5;box-sizing:border-box;font-family:monospace"></textarea>
          <div id="sbBulkInfo" style="font-size:11px;color:#64748b;font-weight:600">0 baris siap disimpan</div>
        </div>
        <div id="sbMsg" style="display:none;font-size:12px;padding:8px 10px;border-radius:9px;font-weight:600"></div>
        <button type="button" id="sbSaveBtn" style="width:100%;padding:11px;border:none;border-radius:11px;background:#166534;color:#fff;font-size:13px;font-weight:800;cursor:pointer">Simpan ke Master_Siswa</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.querySelector('#sbCloseBtn').onclick = close;

  let mode = 1;
  const t1 = ov.querySelector('#sbTab1'), t2 = ov.querySelector('#sbTab2');
  const p1 = ov.querySelector('#sbPane1'), p2 = ov.querySelector('#sbPane2');
  const setMode = m => {
    mode = m;
    p1.style.display = m === 1 ? 'flex' : 'none';
    p2.style.display = m === 2 ? 'flex' : 'none';
    t1.style.background = m === 1 ? '#fff' : 'transparent'; t1.style.color = m === 1 ? '#14532d' : '#64748b';
    t2.style.background = m === 2 ? '#fff' : 'transparent'; t2.style.color = m === 2 ? '#14532d' : '#64748b';
  };
  t1.onclick = () => setMode(1);
  t2.onclick = () => setMode(2);

  const parseBulk = () => String(ov.querySelector('#sbBulk').value || '').split(/\r?\n/)
    .map(l => l.trim()).filter(Boolean)
    .map(l => {
      const c = l.split('\t').map(x => x.trim());
      if (c.length < 3 || /^nis$/i.test(c[0])) return null;
      return { nis: c[0], nama_siswa: c[1], kelas: c[2], no_absen: c[3] || '', nama_ortu: c[4] || '' };
    }).filter(Boolean);
  ov.querySelector('#sbBulk').oninput = () => {
    ov.querySelector('#sbBulkInfo').textContent = `${parseBulk().length} baris siap disimpan`;
  };

  const msgEl = ov.querySelector('#sbMsg');
  const showMsg = (txt, ok) => {
    msgEl.style.display = 'block';
    msgEl.textContent = txt;
    msgEl.style.background = ok ? '#dcfce7' : '#fee2e2';
    msgEl.style.color = ok ? '#166534' : '#991b1b';
  };

  ov.querySelector('#sbSaveBtn').onclick = async () => {
    const btn = ov.querySelector('#sbSaveBtn');
    const items = mode === 1
      ? [{
          nis: ov.querySelector('#sbNis').value.trim(),
          nama_siswa: ov.querySelector('#sbNama').value.trim(),
          kelas: ov.querySelector('#sbKelas').value,
          no_absen: ov.querySelector('#sbAbsen').value.trim(),
          nama_ortu: ov.querySelector('#sbOrtu').value.trim()
        }]
      : parseBulk();
    if (!items.length || !items[0].nis || !items[0].nama_siswa) {
      return showMsg('Lengkapi NIS, Nama Lengkap, dan Kelas terlebih dahulu.', false);
    }
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    try {
      const res = await ApiClient.post('tambah_siswa_baru', { items });
      if (!res || !res.ok) return showMsg((res && (res.error || res.message)) || 'Gagal menyimpan siswa.', false);
      const dupTxt = res.skipped_dup ? ` (${res.skipped_dup} NIS duplikat dilewati)` : '';
      showMsg(`Berhasil menambah ${res.added} siswa${dupTxt}.`, true);
      if (typeof showToast === 'function') showToast(`${res.added} siswa baru ditambahkan.`, 'success');
      if (mode === 1) {
        ov.querySelector('#sbNis').value = '';
        ov.querySelector('#sbNama').value = '';
        ov.querySelector('#sbAbsen').value = '';
        ov.querySelector('#sbOrtu').value = '';
      } else {
        ov.querySelector('#sbBulk').value = '';
        ov.querySelector('#sbBulkInfo').textContent = '0 baris siap disimpan';
      }
    } catch (err) {
      showMsg(err.message || 'Gagal menghubungi server.', false);
    } finally {
      btn.disabled = false; btn.textContent = 'Simpan ke Master_Siswa';
    }
  };
}


/* ==========================================================================
 *  MODAL SEGARKAN CACHE SERVER (ADMIN — SIS v6.47)
 * ======================================================================== */
function openModalAdminSyncCache() {
  if (!isAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Admin yang dapat mengakses Pemeliharaan Sistem.', 'error');
    return;
  }
  const existing = document.getElementById('modalAdminSyncCache');
  if (existing) existing.remove();

  const ov = document.createElement('div');
  ov.id = 'modalAdminSyncCache';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;backdrop-filter:blur(3px)';
  ov.innerHTML = `
    <div style="background:#fff;border-radius:18px;width:100%;max-width:480px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.22);overflow:hidden;border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:16px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0">
        <div>
          <div style="font-size:15px;font-weight:800;letter-spacing:.2px">Pemeliharaan Sistem (Admin)</div>
          <div style="font-size:12px;opacity:.88;margin-top:2px">Sync cache, tarik akun, nonaktifkan lulus &amp; backup Drive</div>
        </div>
        <button type="button" id="scCloseBtn" aria-label="Tutup" style="background:rgba(255,255,255,.16);border:none;color:#fff;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;line-height:1">×</button>
      </div>
      <div style="padding:16px;overflow-y:auto;font-size:13px;color:#334155;line-height:1.5;display:flex;flex-direction:column;gap:10px">
        <div id="scStatusMsg" style="display:none;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:600;word-break:break-word"></div>

        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#0f172a">1. Segarkan Cache Server</div>
            <div style="font-size:12px;color:#64748b">Bersihkan cache SIS setelah naik kelas / edit sheet.</div>
          </div>
          <button type="button" id="scSyncBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#166534;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Sync</button>
        </div>

        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#0f172a">2. Sinkron Akun</div>
            <div style="font-size:12px;color:#64748b">Tarik guru dari GEMBIRA &amp; siswa/ortu dari 7KAIH.</div>
          </div>
          <button type="button" id="scAkunBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Tarik Akun</button>
        </div>

        <div style="border:1px solid #fecaca;background:#fef2f2;border-radius:12px;padding:12px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div>
              <div style="font-weight:800;color:#991b1b">3. Nonaktifkan Akun Lulus</div>
              <div style="font-size:12px;color:#7f1d1d">Akun siswa/ortu di luar Master_Siswa (riwayat aman).</div>
            </div>
            <button type="button" id="scLulusPreviewBtn" style="padding:8px 12px;border-radius:10px;border:1px solid #fca5a5;background:#fff;color:#991b1b;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Cek Daftar</button>
          </div>
          <div id="scLulusBox" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed #fca5a5;font-size:12px;color:#7f1d1d">
            <div id="scLulusList" style="margin-bottom:8px;white-space:pre-line"></div>
            <button type="button" id="scLulusConfirmBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#b91c1c;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px">Ya, Nonaktifkan Sekarang</button>
          </div>
        </div>

        <div style="border:1px solid #fde68a;background:#fffbeb;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#92400e">4. Backup Spreadsheet SIS</div>
            <div style="font-size:12px;color:#a16207">Buat salinan lengkap file SIS ke Google Drive.</div>
          </div>
          <button type="button" id="scBackupBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#b45309;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Backup</button>
        </div>
        ${window.SIS_DEMO_MODE ? '' : `
        <div style="border:1px solid #bbf7d0;background:#f0fdf4;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-weight:800;color:#14532d">5. Kartu Login Awal (Sosialisasi)</div>
            <div style="font-size:12px;color:#166534">Cetak/unduh PDF A4 berisi akun orang tua, murid &amp; QR Code.</div>
          </div>
          <button type="button" id="scKartuLoginBtn" style="padding:8px 12px;border-radius:10px;border:none;background:#166534;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;min-height:40px;white-space:nowrap">Buat Kartu</button>
        </div>`}
      </div>
    </div>
  `;
  document.body.appendChild(ov);

  const close = () => ov.remove();
  ov.querySelector('#scCloseBtn').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

  const msgEl = ov.querySelector('#scStatusMsg');
  const showMsg = (htmlText, okFlag) => {
    msgEl.style.display = 'block';
    msgEl.style.background = okFlag ? '#dcfce7' : '#fee2e2';
    msgEl.style.color = okFlag ? '#14532d' : '#991b1b';
    msgEl.style.border = okFlag ? '1px solid #86efac' : '1px solid #fca5a5';
    msgEl.innerHTML = htmlText;
  };
  const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  let busy = false;
  const run = async (btn, labelBusy, fn) => {
    if (busy) return;
    busy = true;
    const orig = btn.textContent;
    btn.disabled = true; btn.textContent = labelBusy;
    try { await fn(); }
    catch (err) { showMsg(esc((err && err.message) || 'Gagal menghubungi server.'), false); }
    finally { busy = false; btn.disabled = false; btn.textContent = orig; }
  };

  ov.querySelector('#scSyncBtn').onclick = (e) => run(e.currentTarget, 'Sync...', async () => {
    const res = await ApiClient.post('admin_sync_data', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal menyegarkan cache.'), false);
    try { if (typeof CacheStore !== 'undefined' && typeof CacheStore.clear === 'function') CacheStore.clear(); } catch (_) {}
    showMsg(esc(res.message || 'Cache SIS berhasil disegarkan. Memuat ulang...'), true);
    if (typeof showToast === 'function') showToast('Cache server SIS berhasil disegarkan.', 'success');
    setTimeout(() => window.location.reload(), 900);
  });

  ov.querySelector('#scAkunBtn').onclick = (e) => run(e.currentTarget, 'Menarik...', async () => {
    const res = await ApiClient.post('admin_sync_akun', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal sinkron akun.'), false);
    showMsg(esc(res.message || 'Sinkronisasi akun selesai.'), true);
    if (typeof showToast === 'function') showToast('Sinkronisasi akun selesai.', 'success');
  });

  const lulusBox = ov.querySelector('#scLulusBox');
  const lulusList = ov.querySelector('#scLulusList');
  ov.querySelector('#scLulusPreviewBtn').onclick = (e) => run(e.currentTarget, 'Mengecek...', async () => {
    const res = await ApiClient.post('admin_nonaktifkan_lulus', { preview: true });
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal mengecek akun lulus.'), false);
    if (!res.count) {
      lulusBox.style.display = 'none';
      return showMsg(esc(res.message || 'Tidak ada akun yatim.'), true);
    }
    const extra = res.count > (res.sample || []).length ? `\n...dan ${res.count - res.sample.length} akun lainnya.` : '';
    lulusList.textContent = `Ditemukan ${res.count} akun aktif di luar Master_Siswa:\n` + (res.sample || []).join('\n') + extra;
    lulusBox.style.display = 'block';
    showMsg(`Pratinjau selesai: ${res.count} akun siap dinonaktifkan.`, true);
  });

  ov.querySelector('#scLulusConfirmBtn').onclick = (e) => run(e.currentTarget, 'Memproses...', async () => {
    const res = await ApiClient.post('admin_nonaktifkan_lulus', { preview: false });
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal menonaktifkan akun.'), false);
    lulusBox.style.display = 'none';
    showMsg(esc(res.message || 'Akun berhasil dinonaktifkan.'), true);
    if (typeof showToast === 'function') showToast(`${res.count || 0} akun dinonaktifkan.`, 'success');
  });

  ov.querySelector('#scBackupBtn').onclick = (e) => run(e.currentTarget, 'Backup...', async () => {
    const res = await ApiClient.post('admin_backup', {});
    if (!res || !res.ok) return showMsg(esc((res && (res.error || res.message)) || 'Gagal backup SIS.'), false);
    const link = res.url ? ` — <a href="${esc(res.url)}" target="_blank" rel="noopener" style="color:#14532d;text-decoration:underline">Buka di Drive</a>` : '';
    showMsg(esc(res.message || 'Backup berhasil dibuat.') + link, true);
    if (typeof showToast === 'function') showToast('Backup SIS berhasil dibuat di Drive.', 'success');
  });

  const klBtn = ov.querySelector('#scKartuLoginBtn');
  if (klBtn) {
    klBtn.onclick = () => {
      close();
      openModalKartuLoginAwal();
    };
  }
}

/* ==========================================================================
 *  CETAK KARTU LOGIN AWAL SOSIALISASI (ADMIN ONLY — SIS v7.101)
 *  Username orang tua & murid sama (id_siswa / NIS), PIN awal berbeda:
 *  Orang Tua: 123456 · Murid: 112233 · QR Code offline ke portal SIS
 * ======================================================================== */
const _SIS_LOGIN_PORTAL_URL = 'https://sd1godegan.github.io/sis/';
const _SIS_LOGIN_QR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 33 33" shape-rendering="crispEdges"><rect width="33" height="33" fill="#fff"/><path d="M2,2h7v1h-7zM10,2h2v1h-2zM15,2h3v1h-3zM20,2h1v1h-1zM24,2h7v1h-7zM2,3h1v1h-1zM8,3h1v1h-1zM10,3h1v1h-1zM12,3h1v1h-1zM14,3h4v1h-4zM20,3h3v1h-3zM24,3h1v1h-1zM30,3h1v1h-1zM2,4h1v1h-1zM4,4h3v1h-3zM8,4h1v1h-1zM10,4h1v1h-1zM14,4h3v1h-3zM20,4h3v1h-3zM24,4h1v1h-1zM26,4h3v1h-3zM30,4h1v1h-1zM2,5h1v1h-1zM4,5h3v1h-3zM8,5h1v1h-1zM13,5h2v1h-2zM16,5h2v1h-2zM19,5h1v1h-1zM24,5h1v1h-1zM26,5h3v1h-3zM30,5h1v1h-1zM2,6h1v1h-1zM4,6h3v1h-3zM8,6h1v1h-1zM10,6h1v1h-1zM12,6h4v1h-4zM17,6h1v1h-1zM19,6h1v1h-1zM21,6h1v1h-1zM24,6h1v1h-1zM26,6h3v1h-3zM30,6h1v1h-1zM2,7h1v1h-1zM8,7h1v1h-1zM11,7h2v1h-2zM15,7h2v1h-2zM19,7h1v1h-1zM22,7h1v1h-1zM24,7h1v1h-1zM30,7h1v1h-1zM2,8h7v1h-7zM10,8h1v1h-1zM12,8h1v1h-1zM14,8h1v1h-1zM16,8h1v1h-1zM18,8h1v1h-1zM20,8h1v1h-1zM22,8h1v1h-1zM24,8h7v1h-7zM12,9h2v1h-2zM16,9h1v1h-1zM21,9h2v1h-2zM2,10h1v1h-1zM5,10h7v1h-7zM13,10h1v1h-1zM15,10h5v1h-5zM23,10h1v1h-1zM26,10h1v1h-1zM28,10h3v1h-3zM3,11h1v1h-1zM6,11h2v1h-2zM9,11h2v1h-2zM12,11h2v1h-2zM16,11h1v1h-1zM20,11h2v1h-2zM25,11h2v1h-2zM28,11h2v1h-2zM2,12h2v1h-2zM5,12h1v1h-1zM8,12h3v1h-3zM12,12h1v1h-1zM16,12h1v1h-1zM20,12h1v1h-1zM24,12h1v1h-1zM28,12h1v1h-1zM2,13h3v1h-3zM7,13h1v1h-1zM9,13h3v1h-3zM13,13h2v1h-2zM16,13h2v1h-2zM19,13h5v1h-5zM26,13h2v1h-2zM30,13h1v1h-1zM6,14h1v1h-1zM8,14h1v1h-1zM11,14h1v1h-1zM13,14h1v1h-1zM15,14h2v1h-2zM18,14h1v1h-1zM20,14h3v1h-3zM24,14h2v1h-2zM30,14h1v1h-1zM3,15h2v1h-2zM6,15h1v1h-1zM10,15h1v1h-1zM12,15h1v1h-1zM14,15h1v1h-1zM19,15h2v1h-2zM24,15h7v1h-7zM2,16h4v1h-4zM8,16h2v1h-2zM13,16h2v1h-2zM16,16h2v1h-2zM19,16h1v1h-1zM21,16h1v1h-1zM24,16h3v1h-3zM28,16h1v1h-1zM30,16h1v1h-1zM3,17h1v1h-1zM5,17h1v1h-1zM10,17h1v1h-1zM12,17h1v1h-1zM15,17h3v1h-3zM20,17h2v1h-2zM24,17h1v1h-1zM26,17h1v1h-1zM28,17h1v1h-1zM30,17h1v1h-1zM4,18h1v1h-1zM7,18h2v1h-2zM11,18h2v1h-2zM21,18h2v1h-2zM27,18h1v1h-1zM2,19h1v1h-1zM5,19h1v1h-1zM7,19h1v1h-1zM9,19h1v1h-1zM11,19h1v1h-1zM17,19h2v1h-2zM20,19h2v1h-2zM25,19h2v1h-2zM28,19h2v1h-2zM2,20h2v1h-2zM6,20h3v1h-3zM10,20h1v1h-1zM12,20h1v1h-1zM15,20h3v1h-3zM19,20h4v1h-4zM24,20h4v1h-4zM30,20h1v1h-1zM2,21h3v1h-3zM6,21h2v1h-2zM9,21h1v1h-1zM11,21h2v1h-2zM15,21h1v1h-1zM17,21h1v1h-1zM23,21h1v1h-1zM25,21h4v1h-4zM2,22h4v1h-4zM7,22h3v1h-3zM11,22h1v1h-1zM13,22h3v1h-3zM17,22h1v1h-1zM19,22h1v1h-1zM22,22h8v1h-8zM10,23h1v1h-1zM12,23h1v1h-1zM15,23h1v1h-1zM17,23h1v1h-1zM19,23h2v1h-2zM22,23h1v1h-1zM26,23h2v1h-2zM2,24h7v1h-7zM10,24h1v1h-1zM12,24h2v1h-2zM15,24h1v1h-1zM17,24h2v1h-2zM21,24h2v1h-2zM24,24h1v1h-1zM26,24h2v1h-2zM2,25h1v1h-1zM8,25h1v1h-1zM10,25h1v1h-1zM12,25h1v1h-1zM15,25h1v1h-1zM18,25h2v1h-2zM21,25h2v1h-2zM26,25h1v1h-1zM29,25h2v1h-2zM2,26h1v1h-1zM4,26h3v1h-3zM8,26h1v1h-1zM10,26h4v1h-4zM15,26h1v1h-1zM18,26h1v1h-1zM20,26h8v1h-8zM29,26h2v1h-2zM2,27h1v1h-1zM4,27h3v1h-3zM8,27h1v1h-1zM10,27h1v1h-1zM13,27h8v1h-8zM22,27h2v1h-2zM30,27h1v1h-1zM2,28h1v1h-1zM4,28h3v1h-3zM8,28h1v1h-1zM11,28h1v1h-1zM14,28h2v1h-2zM17,28h1v1h-1zM19,28h1v1h-1zM21,28h1v1h-1zM23,28h1v1h-1zM25,28h2v1h-2zM28,28h3v1h-3zM2,29h1v1h-1zM8,29h1v1h-1zM11,29h1v1h-1zM16,29h3v1h-3zM23,29h3v1h-3zM27,29h2v1h-2zM30,29h1v1h-1zM2,30h7v1h-7zM10,30h1v1h-1zM17,30h2v1h-2zM21,30h2v1h-2zM24,30h4v1h-4z" fill="#0f172a"/></svg>';

function openModalKartuLoginAwal() {
  if (window.SIS_DEMO_MODE) {
    if (typeof showToast === 'function') showToast('Fitur Kartu Login Awal tidak tersedia di mode demo.', 'error');
    return;
  }
  if (!isAdminUser()) {
    if (typeof showToast === 'function') showToast('Hanya Admin yang dapat membuat Kartu Login Awal.', 'error');
    return;
  }
  const existing = document.getElementById('modalKartuLoginAwal');
  if (existing) existing.remove();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const baseHref = (() => {
    try { return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); }
    catch (_) { return _SIS_LOGIN_PORTAL_URL; }
  })();
  const logoUrl = baseHref + 'logo-sekolah.png?v=7.101';

  const ov = document.createElement('div');
  ov.id = 'modalKartuLoginAwal';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(3px)';
  ov.innerHTML = `
    <div style="background:#fff;border-radius:18px;width:100%;max-width:760px;max-height:92vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.24);overflow:hidden;border:1px solid #e2e8f0">
      <div style="background:linear-gradient(135deg,#14532d,#166534);color:#fff;padding:15px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0">
        <div>
          <div style="font-size:15px;font-weight:800;letter-spacing:.2px">Kartu Login Awal (Sosialisasi)</div>
          <div style="font-size:12px;opacity:.9;margin-top:2px">Orang Tua PIN awal <b>123456</b> · Murid PIN awal <b>112233</b> · QR Code portal</div>
        </div>
        <button type="button" id="klCloseBtn" aria-label="Tutup" style="background:rgba(255,255,255,.16);border:none;color:#fff;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;line-height:1">×</button>
      </div>

      <div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#f8fafc;flex-shrink:0">
        <select id="klKelasSel" style="height:38px;padding:0 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;background:#fff;min-width:150px">
          <option value="1">Kelas 1</option>
          <option value="2">Kelas 2</option>
          <option value="3">Kelas 3</option>
          <option value="4">Kelas 4</option>
          <option value="5">Kelas 5</option>
          <option value="6">Kelas 6</option>
          <option value="ALL">Semua Kelas (1–6)</option>
        </select>
        <input id="klSearchInp" type="search" placeholder="Cari nama atau NIS/ID..." style="flex:1;min-width:170px;height:38px;padding:0 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;color:#0f172a;background:#fff;outline:none" />
        <button type="button" id="klPrintBtn" disabled style="height:38px;padding:0 15px;border:none;border-radius:10px;background:#166534;color:#fff;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;opacity:.6">Cetak / PDF (A4)</button>
      </div>

      <div id="klMeta" style="padding:8px 16px;font-size:12px;color:#475569;background:#f0fdf4;border-bottom:1px solid #dcfce7;flex-shrink:0">
        Memuat data murid...
      </div>

      <div id="klPreview" style="padding:14px 16px;overflow-y:auto;flex:1;background:#f1f5f9"></div>
    </div>
  `;
  document.body.appendChild(ov);

  const close = () => ov.remove();
  ov.querySelector('#klCloseBtn').onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });

  const kelasSel = ov.querySelector('#klKelasSel');
  const searchInp = ov.querySelector('#klSearchInp');
  const printBtn = ov.querySelector('#klPrintBtn');
  const metaEl = ov.querySelector('#klMeta');
  const previewEl = ov.querySelector('#klPreview');

  const cache = {};
  let currentRows = [];

  function cardHtml(s) {
    const nama = String(s.nama_siswa || s.nama || '-').trim();
    const sid = String(s.id_siswa || s.nis || '-').trim();
    const kls = String(s.kelas || '').trim();
    return `
      <div class="kl-card">
        <div class="kl-hd">
          <img src="${esc(logoUrl)}" alt="" class="kl-logo" />
          <div class="kl-hd-txt">
            <div class="kl-sch">SD Negeri 1 Godegan</div>
            <div class="kl-sub">Kartu Login Awal Portal SIS</div>
          </div>
          <div class="kl-kls">Kls ${esc(kls)}</div>
        </div>
        <div class="kl-body">
          <div class="kl-info">
            <div class="kl-nama">${esc(nama)}</div>
            <div class="kl-acc">
              <div class="kl-role kl-ortu">ORANG TUA</div>
              <div class="kl-cred"><span>User</span><b>${esc(sid)}</b></div>
              <div class="kl-cred"><span>PIN awal</span><b>123456</b></div>
              <div class="kl-pin-new"><span>PIN baru</span><span class="kl-pin-box"></span></div>
            </div>
            <div class="kl-acc">
              <div class="kl-role kl-murid">MURID</div>
              <div class="kl-cred"><span>User</span><b>${esc(sid)}</b></div>
              <div class="kl-cred"><span>PIN awal</span><b>112233</b></div>
              <div class="kl-pin-new"><span>PIN baru</span><span class="kl-pin-box"></span></div>
            </div>
          </div>
          <div class="kl-qr-wrap">
            <div class="kl-qr">${_SIS_LOGIN_QR_SVG}</div>
            <div class="kl-qr-cap">Scan untuk masuk</div>
          </div>
        </div>
        <div class="kl-ft">
          <span>sd1godegan.github.io/sis</span>
          <b>Wajib ganti PIN &amp; catat di kotak</b>
        </div>
      </div>
    `;
  }

  function renderPreview() {
    const q = String(searchInp.value || '').trim().toLowerCase();
    const sel = kelasSel.value;
    let pool = [];
    if (sel === 'ALL') {
      ['1','2','3','4','5','6'].forEach(k => {
        (cache[k] || []).forEach(x => pool.push(x));
      });
    } else {
      pool = (cache[sel] || []).slice();
    }
    if (q) {
      pool = pool.filter(x => {
        const hay = `${x.nama_siswa || x.nama || ''} ${x.id_siswa || ''} ${x.nis || ''} ${x.nisn || ''}`.toLowerCase();
        return hay.includes(q);
      });
    }
    currentRows = pool;
    const pages = Math.max(1, Math.ceil(pool.length / 8));
    if (!pool.length) {
      metaEl.textContent = 'Tidak ada data murid yang sesuai filter.';
      printBtn.disabled = true;
      printBtn.style.opacity = '.55';
      previewEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:36px 12px;font-size:13px">Tidak ada kartu untuk ditampilkan.</div>';
      return;
    }
    metaEl.innerHTML = `Menampilkan <b>${pool.length}</b> kartu murid · Estimasi <b>${pages}</b> halaman A4 (8 kartu/halaman) · Semua kartu dilengkapi QR Code.`;
    printBtn.disabled = false;
    printBtn.style.opacity = '1';

    const style = `<style>
      .kl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}
      .kl-card{background:#fff;border:1.5px dashed #94a3b8;border-radius:10px;padding:9px 10px;display:flex;flex-direction:column;gap:6px;color:#0f172a;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
      .kl-hd{display:flex;align-items:center;gap:7px;padding-bottom:5px;border-bottom:1.5px solid #166534}
      .kl-logo{width:24px;height:24px;object-fit:contain;flex:0 0 auto}
      .kl-hd-txt{flex:1;min-width:0}
      .kl-sch{font-size:10.5px;font-weight:800;color:#14532d;line-height:1.15}
      .kl-sub{font-size:8.5px;color:#475569;font-weight:600}
      .kl-kls{background:#166534;color:#fff;font-size:9px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap}
      .kl-body{display:flex;gap:8px;align-items:center}
      .kl-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
      .kl-nama{font-size:11.5px;font-weight:800;color:#0f172a;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .kl-acc{background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:3.5px 6px}
      .kl-role{font-size:7.5px;font-weight:800;letter-spacing:.4px;margin-bottom:1px}
      .kl-ortu{color:#166534}
      .kl-murid{color:#0f766e}
      .kl-cred{display:flex;justify-content:space-between;gap:6px;font-size:9.5px;line-height:1.25}
      .kl-cred span{color:#64748b;font-weight:600}
      .kl-cred b{font-family:ui-monospace,Consolas,monospace;font-size:10px;color:#0f172a;letter-spacing:.2px}
      .kl-pin-new{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:3px;font-size:8.5px;color:#475569;font-weight:700}
      .kl-pin-box{flex:1;max-width:96px;height:18px;border:1px solid #94a3b8;border-radius:4px;background:#fff}
      .kl-qr-wrap{flex:0 0 74px;display:flex;flex-direction:column;align-items:center;gap:2px}
      .kl-qr{width:70px;height:70px;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;background:#fff;padding:2px}
      .kl-qr svg{width:100%;height:100%;display:block}
      .kl-qr-cap{font-size:7.2px;font-weight:700;color:#475569;text-align:center}
      .kl-ft{display:flex;justify-content:space-between;gap:6px;align-items:center;padding-top:4px;border-top:1px solid #e2e8f0;font-size:7.6px;color:#475569}
      .kl-ft b{color:#b45309;font-weight:700;text-align:right}
    </style>`;
    previewEl.innerHTML = style + `<div class="kl-grid">${pool.map(cardHtml).join('')}</div>`;
  }

  async function loadKelas(sel) {
    metaEl.textContent = sel === 'ALL' ? 'Memuat data murid Kelas 1–6...' : `Memuat data murid Kelas ${sel}...`;
    printBtn.disabled = true;
    printBtn.style.opacity = '.55';
    previewEl.innerHTML = '<div style="text-align:center;color:#64748b;padding:32px;font-size:13px">Mengambil daftar murid dari server...</div>';
    try {
      const targets = sel === 'ALL' ? ['1','2','3','4','5','6'] : [sel];
      const need = targets.filter(k => !Array.isArray(cache[k]));
      if (need.length) {
        const results = await Promise.all(need.map(k => ApiClient.post('daftar_siswa', { kelas: k, since: '' }, { quiet: true })));
        need.forEach((k, idx) => {
          const r = results[idx];
          cache[k] = (r && r.ok && Array.isArray(r.siswa)) ? r.siswa : [];
        });
      }
      renderPreview();
    } catch (err) {
      metaEl.textContent = 'Gagal memuat data murid.';
      previewEl.innerHTML = `<div style="text-align:center;color:#b91c1c;padding:28px;font-size:13px">${esc((err && err.message) || 'Tidak dapat terhubung ke server.')}</div>`;
    }
  }

  function printA4() {
    if (!currentRows.length) return;
    const chunks = [];
    for (let i = 0; i < currentRows.length; i += 8) {
      chunks.push(currentRows.slice(i, i + 8));
    }
    const pagesHtml = chunks.map((grp) => `
      <section class="sheet">
        ${grp.map(cardHtml).join('')}
      </section>
    `).join('');
    const title = kelasSel.value === 'ALL' ? 'Kartu Login Awal SIS — Semua Kelas' : `Kartu Login Awal SIS — Kelas ${kelasSel.value}`;
    const docHtml = `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8" /><title>${esc(title)}</title>
      <style>
        @page { size: A4 portrait; margin: 7mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        html, body { margin: 0; padding: 0; background: #fff; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; color: #0f172a; }
        .no-print { padding: 10px 16px; background: #14532d; color: #fff; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; }
        .no-print button { background: #fff; color: #14532d; border: none; border-radius: 8px; padding: 7px 14px; font-weight: 800; cursor: pointer; font-size: 13px; }
        .sheet { width: 196mm; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(4, 67mm); gap: 3.5mm; page-break-after: always; break-after: page; padding: 2mm 0; }
        .sheet:last-child { page-break-after: auto; break-after: auto; }
        .kl-card { background: #fff; border: 0.4mm dashed #64748b; border-radius: 3mm; padding: 3mm 3.4mm; display: flex; flex-direction: column; justify-content: space-between; gap: 1.8mm; overflow: hidden; }
        .kl-hd { display: flex; align-items: center; gap: 2mm; padding-bottom: 1.6mm; border-bottom: 0.5mm solid #166534; }
        .kl-logo { width: 7.5mm; height: 7.5mm; object-fit: contain; flex: 0 0 auto; }
        .kl-hd-txt { flex: 1; min-width: 0; }
        .kl-sch { font-size: 9.5pt; font-weight: 800; color: #14532d; line-height: 1.1; }
        .kl-sub { font-size: 7pt; color: #475569; font-weight: 600; }
        .kl-kls { background: #166534; color: #fff; font-size: 7.5pt; font-weight: 800; padding: 0.8mm 2.4mm; border-radius: 99px; white-space: nowrap; }
        .kl-body { display: flex; gap: 2.5mm; align-items: center; flex: 1; }
        .kl-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1.6mm; }
        .kl-nama { font-size: 10pt; font-weight: 800; color: #0f172a; line-height: 1.18; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .kl-acc { background: #f8fafc; border: 0.25mm solid #cbd5e1; border-radius: 2mm; padding: 1.4mm 2.2mm; }
        .kl-role { font-size: 6.4pt; font-weight: 800; letter-spacing: .3px; margin-bottom: 0.5mm; }
        .kl-ortu { color: #166534; }
        .kl-murid { color: #0f766e; }
        .kl-cred { display: flex; justify-content: space-between; gap: 2mm; font-size: 8pt; line-height: 1.25; }
        .kl-cred span { color: #64748b; font-weight: 600; }
        .kl-cred b { font-family: ui-monospace, Consolas, monospace; font-size: 8.5pt; color: #0f172a; }
        .kl-pin-new { display: flex; align-items: center; justify-content: space-between; gap: 2mm; margin-top: 0.9mm; font-size: 6.6pt; color: #475569; font-weight: 700; }
        .kl-pin-box { flex: 1; max-width: 28mm; height: 5.4mm; border: 0.3mm solid #64748b; border-radius: 1mm; background: #fff; }
        .kl-qr-wrap { flex: 0 0 24mm; display: flex; flex-direction: column; align-items: center; gap: 0.8mm; }
        .kl-qr { width: 22.5mm; height: 22.5mm; border: 0.25mm solid #cbd5e1; border-radius: 1.8mm; padding: 0.8mm; background: #fff; }
        .kl-qr svg { width: 100%; height: 100%; display: block; }
        .kl-qr-cap { font-size: 6.2pt; font-weight: 700; color: #475569; text-align: center; }
        .kl-ft { display: flex; justify-content: space-between; gap: 2mm; align-items: center; padding-top: 1.2mm; border-top: 0.25mm solid #cbd5e1; font-size: 6.5pt; color: #475569; }
        .kl-ft b { color: #b45309; font-weight: 700; text-align: right; }
        @media print { .no-print { display: none !important; } .sheet { padding: 0; } }
      </style></head><body>
      <div class="no-print"><span><b>${esc(title)}</b> · ${currentRows.length} kartu · ${chunks.length} halaman A4</span><button onclick="window.print()">Cetak / Simpan PDF</button></div>
      ${pagesHtml}
      <script>window.addEventListener('load',function(){setTimeout(function(){try{window.print();}catch(_){}},250);});<\/script>
    </body></html>`;
    const win = window.open('', '_blank');
    if (!win) {
      if (typeof showToast === 'function') showToast('Pop-up diblokir browser. Izinkan pop-up untuk mencetak PDF.', 'error');
      return;
    }
    win.document.open();
    win.document.write(docHtml);
    win.document.close();
  }

  kelasSel.addEventListener('change', () => loadKelas(kelasSel.value));
  searchInp.addEventListener('input', renderPreview);
  printBtn.addEventListener('click', printA4);

  loadKelas('1');
}


/* ==================== AUTO-SSO GEMBIRA & 7KAIH (v6.97 — navigasi instan pola web.html/guru.html) ==================== */
function bukaGembira() { location.href = 'gembira.html'; }
function bukaKegiatan() { location.href = 'kegiatan.html'; }
function buka7Kaih() { location.href = '7kaih.html'; }
