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
          { label: 'Kelola Website', icon: 'i-news', tone: 't1', badge: 0, go: "location.href='web.html'" },
          { label: 'GEMBIRA', icon: 'i-star', tone: 't5', badge: 0, go: 'bukaGembira()' },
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
}


/* ==================== AUTO-SSO GEMBIRA & 7KAIH (v6.97 — navigasi instan pola web.html/guru.html) ==================== */
function bukaGembira() { location.href = 'gembira.html'; }
function buka7Kaih() { location.href = '7kaih.html'; }
