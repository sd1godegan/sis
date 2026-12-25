'use strict';

/* ==========================================================================
 *  18. HALAMAN KARYA SISWA (GET / TAMBAH / EDIT / HAPUS / MODERASI)
 * ======================================================================== */
const KARYA_JENIS_META = {
  GAMBAR:    { label: 'Gambar',    icon: 'ph-paint-brush-broad', cls: 'bg-pink-50 text-pink-700 border-pink-100' },
  TULISAN:   { label: 'Tulisan',   icon: 'ph-article',           cls: 'bg-sky-50 text-sky-700 border-sky-100' },
  KALIGRAFI: { label: 'Kaligrafi', icon: 'ph-pen-nib',           cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  POSTER:    { label: 'Poster',    icon: 'ph-image-square',      cls: 'bg-amber-50 text-amber-700 border-amber-100' },
  VIDEO:     { label: 'Video',     icon: 'ph-play-circle',       cls: 'bg-rose-50 text-rose-700 border-rose-100' },
  LAINNYA:   { label: 'Lainnya',   icon: 'ph-sparkle',           cls: 'bg-violet-50 text-violet-700 border-violet-100' }
};

function karyaJenisMeta(jenis) {
  const k = String(jenis || 'LAINNYA').toUpperCase();
  return KARYA_JENIS_META[k] || KARYA_JENIS_META.LAINNYA;
}

function karyaVideoHref(url) {
  const h = safeHref(url);
  if (!h || !h.startsWith('https://')) return '';
  try {
    const host = new URL(h).hostname.toLowerCase();
    const ok = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'drive.google.com', 'docs.google.com'];
    return ok.includes(host) ? h : '';
  } catch (_) {
    return '';
  }
}

function karyaById(id) {
  const list = (AppState.karyaData && AppState.karyaData.items) || [];
  let found = list.find(x => x.id_karya === id);
  if (!found && AppState.beranda && Array.isArray(AppState.beranda.karya_pilihan)) {
    found = AppState.beranda.karya_pilihan.find(x => x.id_karya === id);
  }
  return found || null;
}

function setKaryaFilter(patch) {
  Object.assign(AppState, patch || {});
  renderApp();
  loadKarya(false);
}

function renderKaryaView() {
  const data = AppState.karyaData;
  const staff = isStaff();
  const isOrtu = !staff && !isSiswa();
  const classes = getAvailableClasses();
  const hasAnak = !!(AppState.beranda && Array.isArray(AppState.beranda.daftar_anak) && AppState.beranda.daftar_anak.length);
  const selectedChild = hasAnak ? (AppState.beranda.daftar_anak.find(a => a.id_siswa === AppState.selectedChildId) || AppState.beranda.daftar_anak[0]) : null;

  const header = `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div>
        <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <span class="text-brand-700">${sisIcon('i-palette', 24)}</span><span>Karya Siswa</span>
        </h2>
        <p class="text-xs sm:text-sm text-slate-500 mt-0.5">Galeri kreativitas, tulisan, kaligrafi, poster, dan video karya murid SD Negeri 1 Godegan.</p>
      </div>
      ${staff ? `
        <div class="flex items-center gap-2 self-start sm:self-auto">
          <button type="button" onclick="setKaryaFilter({ karyaKelola: !AppState.karyaKelola })"
            class="px-3.5 py-2.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${AppState.karyaKelola ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
            <i class="ph-bold ph-sliders-horizontal"></i><span>${AppState.karyaKelola ? 'Mode Kelola' : 'Kelola'}</span>
          </button>
          <button type="button" onclick="openKaryaForm(null)"
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5">
            <i class="ph-bold ph-plus"></i><span>Unggah Karya</span>
          </button>
        </div>` : ''}
    </div>`;

  if (!data) {
    if (AppState.loadErr.karya) return `<div class="space-y-4 view-enter">${header}${Skel.fail("retryLoad('karya')", 'Karya siswa belum dapat dimuat.')}</div>`;
    return `
      <div class="space-y-4 view-enter">
        ${header}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Memuat karya">
          ${[1, 2, 3].map(() => `<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-44')}<div class="p-4 space-y-2">${Skel.line('w-2/3', 'h-4')}${Skel.line('w-1/2', 'h-3')}</div></div>`).join('')}
        </div>
      </div>`;
  }

  const items = data.items || [];
  const jenisDaftar = data.jenis_daftar || [];
  const totalAll = data.total != null ? data.total : items.length;

  const filterChips = `
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" onclick="setKaryaFilter({ karyaJenis: '' })"
        class="px-3 py-1.5 rounded-full text-xs font-bold border transition ${!AppState.karyaJenis ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
        Semua${!AppState.karyaJenis ? ` (${totalAll})` : ''}
      </button>
      ${jenisDaftar.map(j => {
        const meta = karyaJenisMeta(j.jenis);
        const on = String(AppState.karyaJenis).toUpperCase() === String(j.jenis).toUpperCase();
        return `
          <button type="button" onclick="setKaryaFilter({ karyaJenis: ${ja(j.jenis)} })"
            class="px-3 py-1.5 rounded-full text-xs font-bold border transition inline-flex items-center gap-1 ${on ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
            <i class="ph-bold ${meta.icon}"></i><span>${esc(meta.label)}</span>
            <span class="${on ? 'text-sky-100' : 'text-slate-400'}">(${j.jumlah})</span>
          </button>`;
      }).join('')}
    </div>`;

  const secondaryControls = `
    <div class="flex flex-wrap items-center gap-2 -mt-1">
      ${staff && classes.length ? `
        <select aria-label="Filter kelas" onchange="setKaryaFilter({ karyaKelas: this.value })"
          class="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700">
          <option value="">Semua Kelas</option>
          ${classes.map(k => `<option value="${esc(k)}" ${AppState.karyaKelas === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
        </select>` : ''}
      ${isOrtu && selectedChild ? `
        <button type="button" onclick="setKaryaFilter({ karyaSiswa: AppState.karyaSiswa ? '' : ${ja(selectedChild.id_siswa)} })"
          class="px-3 py-2 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${AppState.karyaSiswa ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
          <i class="ph-bold ph-heart"></i><span>Karya Ananda</span>
        </button>` : ''}
      ${AppState.karyaKelola ? `<span class="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">Menampilkan karya tersembunyi & aktif</span>` : ''}
    </div>`;

  const grid = items.length ? `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      ${items.map(it => {
        const meta = karyaJenisMeta(it.jenis);
        const img = safeHref(it.foto_kecil || it.foto_url || it.foto_besar);
        const hidden = it.tampil === false;
        return `
          <button type="button" onclick="openKaryaDetail(${ja(it.id_karya)})"
            class="group text-left bg-white rounded-3xl border ${hidden ? 'border-dashed border-amber-300 opacity-85' : 'border-slate-200'} overflow-hidden shadow-sm hover:shadow-md active:scale-[.99] transition flex flex-col">
            <div class="relative w-full bg-slate-100 overflow-hidden" style="aspect-ratio:4/3">
              ${img
                ? `<img src="${esc(img)}" alt="${esc(it.judul)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300" onerror="this.style.display='none'" />`
                : `<div class="absolute inset-0 flex flex-col items-center justify-center p-4 text-center ${meta.cls.replace(/border-\S+/g, '')}">
                    <i class="ph-fill ${meta.icon} text-4xl opacity-80"></i>
                    ${it.isi_tulisan ? `<p class="text-[11px] mt-2 line-clamp-3 font-medium opacity-90">${esc(it.isi_tulisan)}</p>` : ''}
                  </div>`}
              <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/95 backdrop-blur text-slate-800 shadow-sm inline-flex items-center gap-1">
                  <i class="ph-bold ${meta.icon}"></i>${esc(meta.label)}
                </span>
                ${it.pilihan ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-amber-950 shadow-sm inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>` : ''}
                ${hidden ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800/90 text-white shadow-sm">Disembunyikan</span>` : ''}
              </div>
              ${it.milik_anak_saya ? `<span class="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-700 text-white shadow-sm">Karya Ananda</span>` : ''}
            </div>
            <div class="p-4 flex-1 flex flex-col">
              <h3 class="text-sm font-extrabold text-slate-900 line-clamp-2 leading-snug">${esc(it.judul)}</h3>
              <div class="text-xs font-semibold text-slate-600 mt-1.5 flex items-center gap-1.5">
                <i class="ph-fill ph-student text-brand-700"></i>
                <span class="truncate">${esc(it.nama_panggilan || 'Siswa')}${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}</span>
              </div>
              <div class="mt-auto pt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                <span class="truncate">${esc(it.mapel || '')}</span>
                <span class="shrink-0">${esc(it.waktu ? formatTanggalId(String(it.waktu).slice(0, 10)) : '')}</span>
              </div>
            </div>
          </button>`;
      }).join('')}
    </div>` : `
    <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center">
      <i class="ph ph-palette text-4xl text-slate-300"></i>
      <div class="text-sm font-bold text-slate-800 mt-2">Belum ada karya siswa</div>
      <p class="text-xs text-slate-500 mt-1">${staff ? 'Tekan "Unggah Karya" untuk menampilkan karya terbaik siswa.' : 'Karya terbaik siswa akan tampil di sini.'}</p>
    </div>`;

  return `
    <div class="space-y-4 view-enter">
      ${header}
      <div class="space-y-2.5">
        ${filterChips}
        ${secondaryControls}
      </div>
      ${grid}
    </div>`;
}

function openKaryaDetail(id) {
  const it = karyaById(id);
  if (!it) { showToast('Karya tidak ditemukan.', 'error'); return; }
  const meta = karyaJenisMeta(it.jenis);
  const pics = [];
  const mainBig = safeHref(it.foto_besar || it.foto_url || it.foto_kecil);
  if (mainBig) pics.push(mainBig);
  (it.foto_lain || []).forEach(p => {
    const u = safeHref((p && (p.foto_besar || p.foto_kecil)) || '');
    if (u && !pics.includes(u)) pics.push(u);
  });
  const vidUrl = karyaVideoHref(it.tautan_video);

  openModal(`
    <div class="bg-white rounded-3xl w-full max-w-xl mx-auto shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
      <div class="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100">
        <div class="flex items-center gap-2 min-w-0">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${meta.cls}">
            <i class="ph-bold ${meta.icon}"></i>${esc(meta.label)}
          </span>
          ${it.pilihan ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 inline-flex items-center gap-1"><i class="ph-fill ph-star"></i>Pilihan</span>` : ''}
          ${it.tampil === false ? `<span class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">Disembunyikan</span>` : ''}
        </div>
        <button type="button" onclick="closeModal()" aria-label="Tutup" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center shrink-0">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <div class="overflow-y-auto p-5 space-y-4">
        ${pics.length ? `
          <div class="space-y-2">
            <img src="${esc(pics[0])}" alt="${esc(it.judul)}" class="w-full rounded-2xl object-contain bg-slate-100 max-h-[52vh]" />
            ${pics.length > 1 ? `
              <div class="grid grid-cols-3 gap-2">
                ${pics.slice(1).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener" class="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50"><img src="${esc(u)}" alt="" loading="lazy" class="w-full h-24 object-cover" /></a>`).join('')}
              </div>` : ''}
          </div>` : ''}
        <div>
          <h3 class="text-lg font-extrabold text-slate-900 leading-snug break-words">${esc(it.judul)}</h3>
          <p class="text-xs font-semibold text-slate-600 mt-1">
            Karya <span class="text-slate-900">${esc(it.nama_panggilan || 'Siswa')}</span>${it.kelas ? ` · Kelas ${esc(it.kelas)}` : ''}${it.mapel ? ` · ${esc(it.mapel)}` : ''}
          </p>
        </div>
        ${it.isi_tulisan ? `<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-line leading-relaxed">${esc(it.isi_tulisan)}</div>` : ''}
        ${it.keterangan ? `<p class="text-xs sm:text-sm text-slate-600 whitespace-pre-line leading-relaxed">${esc(it.keterangan)}</p>` : ''}
        ${vidUrl ? `
          <a href="${esc(vidUrl)}" target="_blank" rel="noopener"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm">
            <i class="ph-fill ph-play-circle text-lg"></i><span>Tonton Video Karya</span>
          </a>` : ''}
        ${it.nama_penulis ? `<p class="text-[11px] text-slate-400">Diunggah oleh ${esc(it.nama_penulis)}${it.waktu ? ` · ${esc(formatTanggalId(String(it.waktu).slice(0, 10)))}` : ''}</p>` : ''}
        ${(it.dapat_moderasi || it.dapat_ubah) ? `
          <div class="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            ${it.dapat_moderasi ? `
              <button type="button" onclick="toggleKaryaPilihan(${ja(it.id_karya)}, ${!it.pilihan})"
                class="px-3 py-2 rounded-xl text-xs font-bold border ${it.pilihan ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}">
                <i class="ph-bold ph-star mr-1"></i>${it.pilihan ? 'Lepas Pilihan' : 'Tandai Pilihan'}
              </button>
              <button type="button" onclick="toggleKaryaTampil(${ja(it.id_karya)}, ${it.tampil === false})"
                class="px-3 py-2 rounded-xl text-xs font-bold border bg-slate-50 text-slate-700 border-slate-200">
                <i class="ph-bold ${it.tampil === false ? 'ph-eye' : 'ph-eye-slash'} mr-1"></i>${it.tampil === false ? 'Tampilkan' : 'Sembunyikan'}
              </button>` : ''}
            ${it.dapat_ubah ? `
              <button type="button" onclick="openKaryaForm(karyaById(${ja(it.id_karya)}))"
                class="px-3 py-2 rounded-xl text-xs font-bold bg-brand-50 text-brand-700 border border-brand-100">
                <i class="ph-bold ph-pencil-simple mr-1"></i>Edit
              </button>
              <button type="button" onclick="confirmHapusKarya(${ja(it.id_karya)})"
                class="px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-100">
                <i class="ph-bold ph-trash mr-1"></i>Hapus
              </button>` : ''}
          </div>` : ''}
      </div>
    </div>`);
}

async function toggleKaryaPilihan(id, val) {
  const res = await ApiClient.post('edit_karya', { id_karya: id, pilihan: val ? 'YA' : '' });
  if (res && res.ok) {
    closeModal();
    showToast(val ? 'Ditandai sebagai karya pilihan.' : 'Status pilihan dilepas.', 'success');
    await loadKarya(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memperbarui status pilihan.', 'error');
  }
}

async function toggleKaryaTampil(id, val) {
  const res = await ApiClient.post('edit_karya', { id_karya: id, tampil: val ? 'YA' : 'TIDAK' });
  if (res && res.ok) {
    closeModal();
    showToast(val ? 'Karya ditampilkan kembali.' : 'Karya disembunyikan.', 'success');
    await loadKarya(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memperbarui visibilitas karya.', 'error');
  }
}

function confirmHapusKarya(id) {
  openConfirmModal({
    title: 'Hapus Karya Siswa?',
    message: 'Karya siswa ini akan dihapus permanen beserta fotonya.',
    confirmLabel: 'Ya, Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_karya', { id_karya: id });
      if (res && res.ok) {
        closeModal();
        showToast('Karya berhasil dihapus.', 'success');
        await loadKarya(false);
        refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus karya.', 'error');
      }
    }
  });
}

const KaryaFormState = { fotos: [], uploading: 0, siswaByKelas: {} };

function karyaRenderFotoDraft() {
  const wrap = document.getElementById('karya-foto-draft');
  if (!wrap) return;
  wrap.innerHTML = KaryaFormState.fotos.map((u, idx) => `
    <div class="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 h-20">
      <img src="${esc(safeHref(u))}" alt="" class="w-full h-full object-cover" />
      ${idx === 0 ? `<span class="absolute bottom-1 left-1 text-[11px] font-bold bg-black/70 text-white px-1.5 py-0.5 rounded">Sampul</span>` : ''}
      <button type="button" onclick="KaryaFormState.fotos.splice(${idx},1);karyaRenderFotoDraft();" aria-label="Hapus foto"
        class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-xs flex items-center justify-center">&times;</button>
    </div>`).join('');
}

async function karyaLoadSiswaOptions(kelas, selectedId) {
  const sel = document.getElementById('karya-id-siswa');
  if (!sel) return;
  if (!kelas) {
    sel.innerHTML = '<option value="">Pilih kelas terlebih dahulu…</option>';
    return;
  }
  if (!KaryaFormState.siswaByKelas[kelas]) {
    sel.innerHTML = '<option value="">Memuat daftar siswa…</option>';
    const res = await ApiClient.post('daftar_siswa', { kelas });
    KaryaFormState.siswaByKelas[kelas] = (res && res.ok && Array.isArray(res.siswa)) ? res.siswa : [];
  }
  const list = KaryaFormState.siswaByKelas[kelas] || [];
  sel.innerHTML = `<option value="">Pilih siswa…</option>` + list.map(s =>
    `<option value="${esc(s.id_siswa)}" ${String(s.id_siswa) === String(selectedId || '') ? 'selected' : ''}>${esc(s.nama_siswa || s.nama || s.id_siswa)}</option>`
  ).join('');
}

function openKaryaForm(existing) {
  if (!isStaff()) return;
  const cur = existing || null;
  const classes = getAvailableClasses();
  const defKelas = (cur && cur.kelas) || AppState.karyaKelas || classes[0] || '';
  KaryaFormState.fotos = [];
  if (cur && cur.foto_url) KaryaFormState.fotos.push(cur.foto_url);
  if (cur && Array.isArray(cur.foto_lain)) {
    cur.foto_lain.forEach(p => {
      const u = (p && (p.foto_besar || p.foto_kecil)) || '';
      if (u && !KaryaFormState.fotos.includes(u) && KaryaFormState.fotos.length < 4) KaryaFormState.fotos.push(u);
    });
  }
  KaryaFormState.uploading = 0;

  openModal(`
    <form id="form-karya" class="bg-white rounded-3xl w-full max-w-lg mx-auto shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
      <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
        <h3 class="text-base font-extrabold text-slate-900">${cur ? 'Edit Karya Siswa' : 'Unggah Karya Siswa'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div class="overflow-y-auto p-5 space-y-3.5 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="block">
            <span class="font-bold text-slate-700">Kelas</span>
            <select id="karya-kelas" onchange="karyaLoadSiswaOptions(this.value, '')"
              class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold" ${cur ? 'disabled' : ''}>
              ${classes.map(k => `<option value="${esc(k)}" ${k === defKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          </label>
          <label class="block">
            <span class="font-bold text-slate-700">Siswa</span>
            <select id="karya-id-siswa" required class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold" ${cur ? 'disabled' : ''}>
              <option value="${esc((cur && cur.id_siswa) || '')}">${cur ? esc(cur.nama_panggilan || 'Siswa') : 'Memuat…'}</option>
            </select>
          </label>
        </div>
        <label class="block">
          <span class="font-bold text-slate-700">Judul Karya</span>
          <input id="karya-judul" type="text" required maxlength="120" value="${esc((cur && cur.judul) || '')}"
            placeholder="Contoh: Poster Menjaga Kebersihan Sungai"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold" />
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="block">
            <span class="font-bold text-slate-700">Jenis Karya</span>
            <select id="karya-jenis" class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold">
              ${Object.keys(KARYA_JENIS_META).map(k => `<option value="${k}" ${((cur && String(cur.jenis).toUpperCase()) || 'GAMBAR') === k ? 'selected' : ''}>${KARYA_JENIS_META[k].label}</option>`).join('')}
            </select>
          </label>
          <label class="block">
            <span class="font-bold text-slate-700">Mata Pelajaran (opsional)</span>
            <input id="karya-mapel" type="text" maxlength="60" value="${esc((cur && cur.mapel) || '')}"
              placeholder="SBdP, PAI, Bahasa Indonesia…"
              class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200" />
          </label>
        </div>
        <label class="block">
          <span class="font-bold text-slate-700">Foto Karya (maks. 4 foto)</span>
          <input id="karya-file" type="file" accept="image/*" multiple class="mt-1 block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-bold" />
          <div id="karya-upload-status" class="text-[11px] text-slate-500 mt-1"></div>
          <div id="karya-foto-draft" class="grid grid-cols-4 gap-2 mt-2"></div>
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Isi Tulisan / Puisi / Cerita (opsional, maks. 1500 karakter)</span>
          <textarea id="karya-tulisan" rows="3" maxlength="1500" placeholder="Tulis isi puisi, cerita pendek, atau refleksi siswa…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200">${esc((cur && cur.isi_tulisan) || '')}</textarea>
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Tautan Video (opsional, YouTube/Drive HTTPS)</span>
          <input id="karya-video" type="url" value="${esc((cur && cur.tautan_video) || '')}" placeholder="https://youtu.be/…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200" />
        </label>
        <label class="block">
          <span class="font-bold text-slate-700">Keterangan Tambahan (opsional)</span>
          <textarea id="karya-keterangan" rows="2" maxlength="500" placeholder="Catatan singkat atau konteks tugas…"
            class="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200">${esc((cur && cur.keterangan) || '')}</textarea>
        </label>
        <div class="flex flex-wrap gap-4 pt-1">
          <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
            <input id="karya-pilihan" type="checkbox" ${cur && cur.pilihan ? 'checked' : ''} class="rounded border-slate-300 text-amber-500" />
            <span>Tandai sebagai Karya Pilihan (tampil di Beranda)</span>
          </label>
          ${!cur ? `
            <label class="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input id="karya-notif" type="checkbox" class="rounded border-slate-300 text-brand-700" />
              <span>Kirim notifikasi ke orang tua</span>
            </label>` : ''}
        </div>
      </div>
      <div class="px-5 py-3.5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold">Batal</button>
        <button type="submit" id="karya-submit" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">${cur ? 'Simpan Perubahan' : 'Terbitkan Karya'}</button>
      </div>
    </form>`);

  karyaRenderFotoDraft();
  if (!cur) karyaLoadSiswaOptions(defKelas, '');

  const fileEl = document.getElementById('karya-file');
  fileEl.onchange = async () => {
    const files = Array.from(fileEl.files || []);
    if (!files.length) return;
    const room = Math.max(0, 4 - KaryaFormState.fotos.length);
    const pick = files.slice(0, room);
    const st = document.getElementById('karya-upload-status');
    if (!pick.length) { st.textContent = 'Maksimal 4 foto per karya.'; return; }
    let okN = 0;
    for (const f of pick) {
      KaryaFormState.uploading++;
      st.textContent = `Mengunggah foto ${okN + 1} dari ${pick.length}…`;
      try {
        const b64 = await compressImageFile(f, 1280, 0.82);
        const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'karya' });
        if (up && up.ok && up.url) {
          KaryaFormState.fotos.push(up.url);
          okN++;
          karyaRenderFotoDraft();
        } else {
          st.textContent = (up && up.message) || 'Gagal mengunggah foto.';
        }
      } catch (err) {
        st.textContent = err.message || 'Gagal mengompres gambar.';
      }
      KaryaFormState.uploading--;
    }
    if (okN === pick.length) {
      st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${okN} foto siap diterbitkan.</span>${files.length > room ? ' Sebagian dilewati (maks. 4).' : ''}`;
    }
    fileEl.value = '';
  };

  document.getElementById('form-karya').onsubmit = async (e) => {
    e.preventDefault();
    if (KaryaFormState.uploading > 0) {
      showToast('Tunggu unggahan foto selesai terlebih dahulu.', 'warning');
      return;
    }
    const tautan = document.getElementById('karya-video').value.trim();
    if (tautan && !karyaVideoHref(tautan)) {
      showToast('Tautan video harus https:// dari YouTube atau Google Drive.', 'error');
      return;
    }
    const payload = {
      judul: document.getElementById('karya-judul').value.trim(),
      jenis: document.getElementById('karya-jenis').value,
      mapel: document.getElementById('karya-mapel').value.trim(),
      keterangan: document.getElementById('karya-keterangan').value.trim(),
      isi_tulisan: document.getElementById('karya-tulisan').value.trim(),
      tautan_video: tautan,
      fotos: KaryaFormState.fotos.slice(0, 4),
      pilihan: document.getElementById('karya-pilihan').checked ? 'YA' : ''
    };
    if (cur) {
      payload.id_karya = cur.id_karya;
    } else {
      payload.id_siswa = document.getElementById('karya-id-siswa').value;
      if (!payload.id_siswa) { showToast('Pilih siswa terlebih dahulu.', 'error'); return; }
      const notifEl = document.getElementById('karya-notif');
      if (notifEl && notifEl.checked) payload.kirim_notif = true;
    }
    const res = await ApiClient.post(cur ? 'edit_karya' : 'tambah_karya', payload);
    if (res && res.ok) {
      closeModal();
      showToast(cur ? 'Karya diperbarui.' : 'Karya siswa berhasil diterbitkan.', 'success');
      await loadKarya(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan karya.', 'error');
    }
  };
}
