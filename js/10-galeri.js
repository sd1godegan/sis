'use strict';

/* ==========================================================================
 *  15. HALAMAN GALERI KEGIATAN
 * ======================================================================== */
/* ---- Galeri: daftar ALBUM (satu kartu per album) -> buka album = slider foto ---- */
function bukaAlbum(nama) {
  AppState.galeriAlbum = nama; AppState.galeriAlbumData = null; AppState.galIdx = 0;
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  loadGaleri(false);
}
function tutupAlbum() {
  AppState.galeriAlbum = ''; AppState.galeriAlbumData = null; AppState.galIdx = 0;
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  loadGaleri(true);
}
function galCaptionHtml(g) {
  if (!g) return '';
  return `
    <div class="min-w-0">
      <h3 class="text-sm font-extrabold text-slate-900 break-words">${esc(g.judul)}</h3>
      ${g.keterangan ? `<p class="text-xs text-slate-600 mt-1 whitespace-pre-line">${esc(g.keterangan)}</p>` : ''}
      ${g.nama_penulis ? `<p class="text-[11px] text-slate-400 mt-1">Oleh ${esc(g.nama_penulis)}</p>` : ''}
    </div>
    <div class="flex flex-wrap gap-2 mt-3">
      ${g.dari_berita ? `<button type="button" onclick="openBeritaDetail(${ja(g.dari_berita)})" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-100"><i class="ph-bold ph-newspaper"></i>Baca berita</button>` : ''}
      ${g.milik_saya ? `
        <button type="button" onclick="openEditGaleriModal(${ja(g.id_galeri)})" class="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Edit</button>
        <button type="button" onclick="confirmHapusGaleri(${ja(g.id_galeri)})" class="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-100">Hapus</button>` : ''}
    </div>`;
}
function galSet(i) {
  const d = AppState.galeriAlbumData; const items = (d && d.items) || [];
  if (!items.length) return;
  i = Math.max(0, Math.min(items.length - 1, i));
  AppState.galIdx = i;
  const cap = document.getElementById('gal-caption'); if (cap) cap.innerHTML = galCaptionHtml(items[i]);
  const cnt = document.getElementById('gal-count'); if (cnt) cnt.textContent = `${i + 1} / ${items.length}`;
  document.querySelectorAll('[data-gal-thumb]').forEach(t => {
    const on = Number(t.dataset.galThumb) === i;
    t.classList.toggle('ring-2', on); t.classList.toggle('ring-brand-600', on); t.classList.toggle('opacity-60', !on);
    if (on && t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (_) {} }
  });
}
function galGo(i) {
  const el = document.getElementById('gal-slider'); if (!el) return;
  el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
}
function galNext(dir) { galGo(Math.max(0, (AppState.galIdx || 0) + dir)); }
function galBind() {
  const el = document.getElementById('gal-slider'); if (!el) return;
  if (AppState.galIdx) el.scrollLeft = AppState.galIdx * el.clientWidth;
  let t = 0;
  el.addEventListener('scroll', () => {
    clearTimeout(t);
    t = setTimeout(() => { const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)); if (i !== AppState.galIdx) galSet(i); }, 70);
  }, { passive: true });
  galSet(AppState.galIdx || 0);
}

function renderGaleriView() {
  const data = AppState.galeriData;
  const album = AppState.galeriAlbum;
  const addBtn = isStaff() ? `
    <button type="button" onclick="openFormGaleriModal()"
      class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
      <i class="ph-bold ph-camera-plus"></i><span>Unggah Foto</span>
    </button>` : '';

  /* --- dalam sebuah album --- */
  if (album) {
    const ad = AppState.galeriAlbumData;
    const back = `<button type="button" onclick="tutupAlbum()" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold shadow-sm hover:bg-slate-50"><i class="ph-bold ph-arrow-left"></i>Semua Album</button>`;
    if (!ad) {
      return `<div class="space-y-4 max-w-3xl mx-auto">${back}${AppState.loadErr.galeri ? Skel.fail("retryLoad('galeri')", 'Album belum dapat dimuat.') : `<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-64')}<div class="p-4">${Skel.line('w-1/2', 'h-5')}</div></div>`}</div>`;
    }
    const items = ad.items || [];
    return `
      <div class="space-y-4 max-w-3xl mx-auto view-enter">
        <div class="flex items-center justify-between gap-2">${back}${addBtn}</div>
        <div>
          <h2 class="text-lg font-extrabold text-slate-900 break-words">${esc(album)}</h2>
          <p class="text-xs text-slate-500">${items.length} foto${ad.total > items.length ? ` (menampilkan ${items.length} terbaru)` : ''}</p>
        </div>
        ${items.length ? `
          <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div class="relative bg-slate-950">
              <div id="gal-slider" class="flex overflow-x-auto snap-x snap-mandatory" style="scrollbar-width:none;-webkit-overflow-scrolling:touch">
                ${items.map((g, i) => `
                  <button type="button" onclick="openLightboxModal(${ja(g.foto_besar || g.foto_url)}, ${ja(g.judul)}, ${ja(g.keterangan || g.album)})"
                    class="min-w-full snap-center flex items-center justify-center bg-slate-950" style="height:min(62vh,420px)">
                    <img src="${esc(safeHref(i < 2 ? (g.foto_besar || g.foto_url) : (g.foto_kecil || g.foto_url)))}" ${i < 2 ? '' : 'loading="lazy"'} alt="${esc(g.judul)}" class="max-w-full max-h-full object-contain"
                      onerror="this.style.opacity=.2" />
                  </button>`).join('')}
              </div>
              ${items.length > 1 ? `
                <button type="button" onclick="galNext(-1)" aria-label="Sebelumnya" class="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/60 text-white flex items-center justify-center"><i class="ph-bold ph-caret-left"></i></button>
                <button type="button" onclick="galNext(1)" aria-label="Berikutnya" class="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/45 hover:bg-black/60 text-white flex items-center justify-center"><i class="ph-bold ph-caret-right"></i></button>` : ''}
              <span id="gal-count" class="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/55 text-white text-[11px] font-bold">1 / ${items.length}</span>
            </div>
            ${items.length > 1 ? `
              <div class="flex flex-wrap gap-2 p-3 border-b border-slate-100 max-h-[7.5rem] overflow-y-auto">
                ${items.map((g, i) => `<button type="button" data-gal-thumb="${i}" onclick="galGo(${i})" class="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100 opacity-60 transition"><img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="" loading="lazy" class="w-full h-full object-cover" /></button>`).join('')}
              </div>` : ''}
            <div id="gal-caption" class="p-4 sm:p-5"></div>
          </div>
        ` : `
          <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
            <i class="ph ph-images text-4xl text-slate-300"></i>
            <p class="text-xs text-slate-500 mt-2">Belum ada foto pada album ini.</p>
          </div>`}
      </div>`;
  }

  /* --- daftar album --- */
  if (!data) {
    return AppState.loadErr.galeri ? Skel.fail("retryLoad('galeri')", 'Galeri belum dapat dimuat.') : `<div class="space-y-4">${Skel.line('w-56', 'h-5')}${Skel.grid(6)}</div>`;
  }
  const albums = data.album_daftar || [];
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('galeri')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Galeri Kegiatan Sekolah</h2>
            <p class="text-xs text-slate-500">Dokumentasi pembelajaran, prestasi, dan momen kebersamaan siswa.</p>
          </div>
        </div>
        ${addBtn}
      </div>
      ${albums.length ? `
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          ${albums.map(al => `
            <button type="button" onclick="bukaAlbum(${ja(al.album)})" class="group h-full flex flex-col text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition active:scale-[.98]">
              <div class="aspect-[4/3] w-full overflow-hidden bg-slate-100 relative shrink-0">
                ${al.cover_kecil ? `<img src="${esc(safeHref(al.cover_kecil))}" alt="" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" onerror="this.style.display='none'" />` : '<div class="w-full h-full flex items-center justify-center"><i class="ph ph-images text-4xl text-slate-300"></i></div>'}
                <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[11px] font-bold inline-flex items-center gap-1"><i class="ph-fill ph-images"></i>${al.jumlah}</span>
                ${al.dari_berita ? '<span class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 text-brand-800 text-[11px] font-bold inline-flex items-center gap-1"><i class="ph-fill ph-newspaper"></i>Berita</span>' : ''}
              </div>
              <div class="p-3 flex-1 flex flex-col justify-between gap-1">
                <h3 class="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">${esc(al.album)}</h3>
                <p class="text-[11px] text-slate-500 sis-tabnum">${al.jumlah} foto</p>
              </div>
            </button>`).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-images text-4xl text-slate-300"></i>
          <p class="text-xs text-slate-500 mt-2">Belum ada album foto.</p>
        </div>`}
    </div>`;
}

function openEditGaleriModal(idGal) {
  const items = ((AppState.galeriAlbumData && AppState.galeriAlbumData.items) || (AppState.galeriData && AppState.galeriData.items) || []);
  const g = items.find(x => x.id_galeri === idGal);
  if (!g) { showToast('Foto tidak ditemukan. Segarkan halaman.', 'error'); return; }
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Edit Foto Galeri</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-edit-galeri" class="mt-4 space-y-3.5">
        <img src="${esc(safeHref(g.foto_kecil || g.foto_url))}" alt="" class="w-full h-40 object-cover rounded-2xl border border-slate-200" />
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Foto</label>
          <input type="text" name="judul" required minlength="2" maxlength="120" value="${esc(g.judul)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Album</label>
            <input type="text" name="album" maxlength="40" value="${esc(g.album)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Urutan</label>
            <input type="number" name="urutan" min="0" max="999" value="${esc(g.urutan)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan</label>
          <textarea name="keterangan" rows="2" maxlength="300" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(g.keterangan)}</textarea>
        </div>
        <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
          <input type="checkbox" name="tampil" ${g.tampil !== false ? 'checked' : ''} class="rounded text-brand-700" />
          <span>Tampilkan di galeri & slider beranda</span>
        </label>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Perubahan</button>
        </div>
      </form>
    </div>
  `);
  document.getElementById('form-edit-galeri').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = await ApiClient.post('edit_galeri', {
      id_galeri: idGal, judul: fd.get('judul'), album: fd.get('album'), keterangan: fd.get('keterangan'),
      urutan: fd.get('urutan'), tampil: fd.get('tampil') ? 'YA' : 'TIDAK'
    });
    if (res && res.ok) {
      closeModal(); showToast('Foto galeri diperbarui.', 'success');
      await loadGaleri(false); refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal memperbarui foto.', 'error');
    }
  };
}


/* ==========================================================================
 *  BERITA KEGIATAN
 * ======================================================================== */
function beritaCardHtml(x, compact) {
  const img = safeHref(x.foto_kecil || x.foto_url);
  const tgl = x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '';
  return `
    <button type="button" onclick="openBeritaDetail(${ja(x.id_berita)})"
      class="w-full text-left flex gap-3 p-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 transition ${x.tampil === false ? 'opacity-60' : ''}">
      <div class="${compact ? 'w-20 h-20' : 'w-24 h-24 sm:w-28 sm:h-28'} rounded-xl overflow-hidden bg-slate-100 shrink-0 flex items-center justify-center">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" class="w-full h-full object-cover" onerror="this.style.display='none'" />` : `<span class="text-slate-300">${sisIcon('i-news', 28)}</span>`}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[11px] font-bold text-brand-700 uppercase">${esc(x.kategori)}</span>
          ${x.tampil === false ? '<span class="text-[11px] font-bold text-slate-500 bg-slate-200 px-1.5 rounded">Disembunyikan</span>' : ''}
          ${x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase()) ? `<span class="text-[11px] font-semibold text-slate-500">Kelas ${esc(x.target_kelas)}</span>` : ''}
        </div>
        <div class="text-sm font-bold text-slate-900 leading-snug line-clamp-2">${esc(x.judul)}</div>
        ${compact ? '' : `<p class="text-xs text-slate-500 mt-0.5 line-clamp-2">${esc(x.ringkasan)}</p>`}
        <div class="text-[11px] text-slate-400 mt-1">${esc(tgl)}${x.nama_penulis ? ` • ${esc(x.nama_penulis)}` : ''}</div>
      </div>
    </button>`;
}

function renderBeritaView() {
  if (!AppState.beritaData && !((AppState.beranda && AppState.beranda.berita_terbaru) || []).length) {
    return AppState.loadErr.berita ? Skel.fail("retryLoad('berita')", 'Berita belum dapat dimuat.') : `<div class="space-y-3">${Skel.line('w-48', 'h-5')}${Skel.list(4)}</div>`;
  }
  const data = AppState.beritaData || { items: (AppState.beranda && AppState.beranda.berita_terbaru) || [], kategori_daftar: [] };
  const items = data.items || [];
  const kats = data.kategori_daftar || [];
  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('berita')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Berita Kegiatan</h2>
            <p class="text-xs text-slate-500">Kabar kegiatan dan prestasi siswa dari sekolah dan kelas.</p>
          </div>
        </div>
        ${isStaff() ? `<button type="button" onclick="openFormBeritaModal()" class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto"><i class="ph-bold ph-plus"></i><span>Tulis Berita</span></button>` : ''}
      </div>
      ${kats.length ? `<div class="flex items-center">
        <label class="sis-filter-wrap">
          <span class="sis-filter-label">Kategori:</span>
          <select aria-label="Filter kategori berita" class="sis-filter-select"
            onchange="AppState.beritaKategori=this.value; renderApp(); loadBerita(false)">
            <option value="" ${!AppState.beritaKategori ? 'selected' : ''}>Semua</option>
            ${kats.map(k => `<option value="${esc(k)}" ${AppState.beritaKategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
          </select>
          <i class="ph-bold ph-caret-down sis-filter-caret"></i>
        </label>
      </div>` : ''}
      ${items.length
        ? `<div class="sis-berita-grid">${items.map(x => beritaCardHtml(x, false)).join('')}</div>`
        : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><div class="inline-flex text-slate-300">${sisIcon('i-news', 36)}</div><div class="text-sm font-bold text-slate-800 mt-2">Belum ada berita</div><p class="text-xs text-slate-500 mt-1">${isStaff() ? 'Tekan "Tulis Berita" untuk menerbitkan kegiatan terbaru.' : 'Berita kegiatan akan muncul di sini.'}</p></div>`}
    </div>`;
}

/* ---- Berita sebagai HALAMAN PENUH (dibaca dari atas, seperti artikel web) ---- */
function openBeritaDetail(id) {
  closeModal();
  if (!AppState.beritaOpen) AppState.beritaFrom = AppState.activeTab === 'berita' ? 'berita' : AppState.activeTab;
  AppState.beritaOpen = id;
  AppState.activeTab = 'berita';
  AppState.beritaPageErr = '';
  AppState.beritaPage = (AppState._beritaCache && AppState._beritaCache[id]) || null;
  try { history.pushState({ sisBerita: id }, ''); } catch (_) {}
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
  muatBeritaPage(id);
}
async function muatBeritaPage(id) {
  const res = await ApiClient.post('detail_berita', { id_berita: id });
  if (AppState.beritaOpen !== id) return;
  if (res && res.ok) {
    AppState._beritaCache = AppState._beritaCache || {};
    AppState._beritaCache[id] = res.berita;
    AppState._beritaDetail = res.berita;
    AppState.beritaPage = res.berita;
    AppState.beritaPageErr = '';
  } else if (!AppState.beritaPage) {
    AppState.beritaPageErr = (res && res.message) || 'Berita tidak dapat dimuat.';
  }
  if (AppState.beritaOpen === id && AppState.activeTab === 'berita') renderApp();
}
function tutupBerita(viaPop) {
  if (!AppState.beritaOpen) return;
  if (!viaPop && history.state && history.state.sisBerita) { history.back(); return; }
  AppState.beritaOpen = ''; AppState.beritaPage = null; AppState.beritaPageErr = '';
  AppState.activeTab = AppState.beritaFrom || 'berita';
  renderApp();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
window.addEventListener('popstate', () => { if (AppState.beritaOpen) tutupBerita(true); });
function lihatAlbumBerita(judul) {
  AppState.beritaOpen = ''; AppState.beritaPage = null;
  try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {}
  AppState.galeriAlbum = String(judul || '').trim().slice(0, 40); AppState.galeriAlbumData = null; AppState.galIdx = 0;
  switchTab('galeri', { keepAlbum: true });
}
function renderBeritaPage() {
  const x = AppState.beritaPage;
  const back = `<button type="button" onclick="tutupBerita()" aria-label="Kembali" class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-brand-700"><span class="sis-back-btn shrink-0">${sisIcon('i-back', 20)}</span><span>Kembali</span></button>`;
  if (!x) {
    if (AppState.beritaPageErr) return `<div class="space-y-4 max-w-3xl mx-auto">${back}<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><i class="ph ph-warning-circle text-4xl text-slate-300"></i><p class="text-sm text-slate-700 mt-2">${esc(AppState.beritaPageErr)}</p></div></div>`;
    return `<div class="space-y-4 max-w-3xl mx-auto">${back}<div class="bg-white rounded-3xl border border-slate-200 overflow-hidden">${Skel.line('w-full', 'h-56')}<div class="p-5 space-y-3">${Skel.line('w-2/3', 'h-6')}${Skel.list(4)}</div></div></div>`;
  }
  const fotos = x.foto || [];
  const tgl = x.tanggal_kegiatan ? formatTanggalId(x.tanggal_kegiatan) : '';
  const paras = String(x.isi || x.ringkasan || '').split(/\n{2,}/).map(t => t.trim()).filter(Boolean)
    .map(t => `<p class="text-slate-700">${esc(t)}</p>`).join('');
  const isKelas = x.target_kelas && !['SEMUA','ALL'].includes(String(x.target_kelas).toUpperCase());
  const kelasTxt = isKelas ? 'Kelas ' + esc(x.target_kelas) : (isStaff() ? 'Seluruh sekolah' : '');
  return `
    <article class="max-w-3xl mx-auto space-y-4 view-enter">
      <div class="sticky top-16 z-10 -mx-4 px-4 py-2 bg-slate-50/90 backdrop-blur flex items-center gap-2">
        ${back}
      </div>
      <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        ${fotos.length ? `<button type="button" onclick="openLightboxModal(${ja(fotos[0].besar)}, ${ja(x.judul)}, '')" class="block w-full bg-slate-100">
          <img src="${esc(safeHref(fotos[0].besar))}" alt="" class="sis-berita-hero" onerror="this.style.display='none'" /></button>` : ''}
        <div class="p-5 sm:p-8 space-y-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-800 border border-brand-200">${esc(x.kategori)}</span>
            ${x.tampil === false ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-600">Disembunyikan</span>' : ''}
          </div>
          <h1 class="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${esc(x.judul)}</h1>
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            ${tgl ? `<span class="inline-flex items-center gap-1"><i class="ph ph-calendar-blank"></i>${esc(tgl)}</span>` : ''}
            ${x.nama_penulis ? `<span class="inline-flex items-center gap-1"><i class="ph ph-user"></i>${esc(x.nama_penulis)}</span>` : ''}
            ${kelasTxt ? `<span class="inline-flex items-center gap-1"><i class="ph ph-users-three"></i>${kelasTxt}</span>` : ''}
          </div>
          <div class="sis-berita-prose space-y-3.5 pt-1">${paras}</div>
          ${fotos.length > 1 ? `
            <div class="pt-2">
              <div class="text-xs font-bold text-slate-800 mb-2">Foto kegiatan</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                ${fotos.slice(1).map(f => `<button type="button" onclick="openLightboxModal(${ja(f.besar)}, ${ja(x.judul)}, '')" class="sis-berita-thumb rounded-xl overflow-hidden bg-slate-100 border border-slate-200"><img src="${esc(safeHref(f.kecil))}" alt="" loading="lazy" class="w-full h-full object-cover" /></button>`).join('')}
              </div>
            </div>` : ''}
          ${fotos.length ? `<button type="button" onclick="lihatAlbumBerita(${ja(x.judul)})" class="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 no-underline hover:opacity-80 transition-opacity"><i class="ph-bold ph-images"></i>Lihat di Galeri</button>` : ''}
          ${x.milik_saya ? `<div class="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
            <button type="button" onclick="openFormBeritaModal(${ja(x.id_berita)})" class="px-3.5 py-2 rounded-xl bg-brand-50 text-brand-700 text-xs font-bold border border-brand-100">Ubah</button>
            <button type="button" onclick="toggleTampilBerita(${ja(x.id_berita)}, ${x.tampil === false ? 'true' : 'false'})" class="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">${x.tampil === false ? 'Tampilkan' : 'Sembunyikan'}</button>
            <button type="button" onclick="hapusBerita(${ja(x.id_berita)})" class="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-100">Hapus</button>
          </div>` : ''}
        </div>
      </div>
      <div class="pb-2">${back}</div>
    </article>`;
}

async function toggleTampilBerita(id, tampil) {
  const res = await ApiClient.post('edit_berita', { id_berita: id, tampil });
  if (res && res.ok) { closeModal(); showToast(tampil ? 'Berita ditampilkan.' : 'Berita disembunyikan.', 'success'); if (AppState._beritaCache) delete AppState._beritaCache[id]; await loadBerita(false); refreshBeranda(true); if (AppState.beritaOpen === id) muatBeritaPage(id); }
  else showToast((res && res.message) || 'Gagal mengubah berita.', 'error');
}
async function hapusBerita(id) {
  openConfirmModal({
    title: 'Hapus berita?', message: 'Berita beserta fotonya akan dihapus dan tidak dapat dikembalikan.',
    confirmLabel: 'Ya, Hapus', danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_berita', { id_berita: id });
      if (res && res.ok) { showToast('Berita dihapus.', 'success'); if (AppState._beritaCache) delete AppState._beritaCache[id]; if (AppState.beritaOpen === id) { AppState.beritaOpen = ''; AppState.beritaPage = null; try { if (history.state && history.state.sisBerita) history.replaceState(null, ''); } catch (_) {} AppState.activeTab = 'berita'; renderApp(); } await loadBerita(false); refreshBeranda(true); }
      else { showToast((res && res.message) || 'Gagal menghapus berita.', 'error'); }
    }
  });
}

const BeritaForm = { fotos: [], uploading: 0 };
function beritaRenderFotoDraft() {
  const el = document.getElementById('brt-fotos'); if (!el) return;
  el.innerHTML = BeritaForm.fotos.map((u, i) => `
    <div class="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
      <img src="${esc(safeHref(u))}" alt="" class="w-full h-full object-cover" />
      ${i === 0 ? '<span class="absolute bottom-0 inset-x-0 text-[11px] font-bold text-white bg-black/50 text-center">Sampul</span>' : ''}
      <button type="button" onclick="BeritaForm.fotos.splice(${i},1); beritaRenderFotoDraft()" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-[11px] flex items-center justify-center"><i class="ph-bold ph-x"></i></button>
    </div>`).join('');
}

async function openFormBeritaModal(idEdit) {
  let cur = null;
  if (idEdit) {
    cur = AppState._beritaDetail && AppState._beritaDetail.id_berita === idEdit ? AppState._beritaDetail : null;
    if (!cur) { const r = await ApiClient.post('detail_berita', { id_berita: idEdit }); if (r && r.ok) cur = r.berita; }
    if (!cur) { showToast('Berita tidak dapat dimuat.', 'error'); return; }
  }
  BeritaForm.fotos = cur ? (cur.foto || []).map(f => f.foto_url) : [];
  BeritaForm.uploading = 0;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  const kats = (AppState.beritaData && AppState.beritaData.kategori_daftar && AppState.beritaData.kategori_daftar.length) ? AppState.beritaData.kategori_daftar : ['Kegiatan', 'Prestasi', 'Pembelajaran', 'Ekstrakurikuler', 'Lainnya'];
  const v = (k) => cur ? esc(cur[k] || '') : '';
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto max-h-[92vh]">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${cur ? 'Ubah Berita' : 'Tulis Berita Kegiatan'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-berita" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul</label>
          <input type="text" name="judul" required minlength="3" maxlength="150" value="${v('judul')}" placeholder="Contoh: Siswa Kelas 4 Juara Lomba Kebersihan" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${kats.map(k => `<option value="${esc(k)}" ${cur && cur.kategori === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Kegiatan</label>
            <input type="date" name="tanggal_kegiatan" max="${esc(todayIso())}" value="${esc(cur && cur.tanggal_kegiatan ? cur.tanggal_kegiatan : todayIso())}" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk</label>
          <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            ${classes.map(k => `<option value="${esc(k)}" ${cur && cur.target_kelas === k ? 'selected' : ''}>${k === 'SEMUA' ? 'Seluruh sekolah' : 'Kelas ' + esc(k)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Berita</label>
          <textarea name="isi" rows="6" required minlength="10" maxlength="3000" placeholder="Ceritakan kegiatan: apa, kapan, siapa yang terlibat, dan hasilnya." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${v('isi')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto (maks. 5, foto pertama jadi sampul)</label>
          <input type="file" id="brt-file" accept="image/*" multiple class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <div id="brt-st" class="text-[11px] text-slate-500 mt-1">Foto dikompresi otomatis.</div>
          <div id="brt-fotos" class="flex flex-wrap gap-2 mt-2"></div>
        </div>
        ${cur ? '' : `<label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"><input type="checkbox" name="kirim_notif" class="rounded text-brand-700" /><span>Kirim notifikasi ke orang tua</span></label>`}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-brt" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${cur ? 'Simpan Perubahan' : 'Terbitkan'}</button>
        </div>
      </form>
    </div>`, 'max-w-2xl');
  beritaRenderFotoDraft();

  document.getElementById('brt-file').onchange = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const st = document.getElementById('brt-st');
    const room = 5 - BeritaForm.fotos.length;
    if (!room) { st.textContent = 'Maksimal 5 foto.'; return; }
    const pick = files.slice(0, room);
    BeritaForm.uploading += pick.length;
    let okN = 0;
    for (const f of pick) {
      st.textContent = `Mengunggah foto ${okN + 1} dari ${pick.length}...`;
      try {
        const b64 = await compressImageFile(f);
        const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'berita' });
        if (up && up.ok) { BeritaForm.fotos.push(up.url); okN++; beritaRenderFotoDraft(); }
        else { st.textContent = (up && up.message) || 'Gagal mengunggah foto.'; }
      } catch (err) { st.textContent = err.message; }
      BeritaForm.uploading--;
    }
    if (okN === pick.length) st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${okN} foto siap.</span>${files.length > room ? ' Sebagian foto dilewati (maks. 5).' : ''}`;
  };

  document.getElementById('form-berita').onsubmit = async (e) => {
    e.preventDefault();
    if (BeritaForm.uploading > 0) { showToast('Tunggu hingga unggah foto selesai.', 'warning'); return; }
    const fd = new FormData(e.target);
    const btn = document.getElementById('btn-save-brt');
    btn.disabled = true; btn.textContent = 'Menyimpan...';
    const body = {
      judul: fd.get('judul'), kategori: fd.get('kategori'), tanggal_kegiatan: fd.get('tanggal_kegiatan'),
      target_kelas: fd.get('target_kelas'), isi: fd.get('isi'), fotos: BeritaForm.fotos.slice()
    };
    let res;
    if (cur) res = await ApiClient.post('edit_berita', Object.assign({ id_berita: cur.id_berita }, body));
    else res = await ApiClient.post('tambah_berita', Object.assign(body, { kirim_notif: Boolean(fd.get('kirim_notif')) }));
    if (res && res.ok) {
      closeModal(); showToast(cur ? 'Berita diperbarui.' : 'Berita diterbitkan.', 'success');
      AppState._beritaDetail = null;
      const idOpen = AppState.beritaOpen; if (idOpen && AppState._beritaCache) delete AppState._beritaCache[idOpen];
      await loadBerita(false); refreshBeranda(true);
      if (idOpen) muatBeritaPage(idOpen);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan berita.', 'error');
      btn.disabled = false; btn.textContent = cur ? 'Simpan Perubahan' : 'Terbitkan';
    }
  };
}

function openLightboxModal(url, title, desc) {
  const cleanUrl = safeHref(url);
  if (!cleanUrl) return;
  openModal(`
    <div class="bg-slate-950 text-white flex flex-col max-h-[92vh]">
      <div class="flex items-center justify-between p-4 border-b border-white/10">
        <div class="min-w-0">
          <h3 class="text-sm font-bold truncate">${esc(title || 'Pratinjau Gambar')}</h3>
          ${desc ? `<p class="text-xs text-slate-400 truncate">${esc(desc)}</p>` : ''}
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <div class="flex-1 overflow-auto flex items-center justify-center p-2 bg-black">
        <img src="${esc(cleanUrl)}" alt="${esc(title)}" class="max-w-full max-h-[76vh] object-contain rounded-lg" />
      </div>
    </div>
  `, 'max-w-3xl');
}

function openFormGaleriModal() {
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Unggah Foto Galeri Kegiatan</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-galeri" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Foto Kegiatan</label>
          <input type="file" id="gal-file-input" accept="image/*" required
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="foto_url" id="gal-foto-url" />
          <div id="gal-upload-st" class="text-[11px] text-slate-500 mt-1">Otomatis dikompresi agar cepat dimuat di ponsel wali murid.</div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Foto</label>
          <input type="text" name="judul" required minlength="2" maxlength="140" placeholder="Contoh: Praktik Sains Kelas 4"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Album</label>
            <input type="text" name="album" value="Kegiatan Belajar" maxlength="60"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas Sasaran</label>
            <select name="target_kelas" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}">${k === 'SEMUA' ? 'Semua Kelas' : 'Kelas ' + esc(k)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan (Opsional)</label>
          <textarea name="keterangan" rows="2" maxlength="300" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-gal" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Foto</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('gal-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('gal-upload-st');
    st.textContent = 'Mengompresi & mengunggah foto...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'galeri' });
      if (up && up.ok) {
        document.getElementById('gal-foto-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Foto siap diterbitkan.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah foto.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-galeri').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!fd.get('foto_url')) {
      showToast('Tunggu hingga proses unggah foto selesai.', 'warning');
      return;
    }
    const btn = document.getElementById('btn-save-gal');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const res = await ApiClient.post('tambah_galeri', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Foto ditambahkan ke galeri.', 'success');
      await loadGaleri(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan foto.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Foto';
    }
  };
}

function confirmHapusGaleri(idGal) {
  openConfirmModal({
    title: 'Hapus Foto Galeri?',
    message: 'Foto akan dihapus dari galeri sekolah.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_galeri', { id_galeri: idGal });
      if (res && res.ok) {
        showToast('Foto dihapus.', 'success');
        await loadGaleri(false);
      } else {
        showToast((res && res.message) || 'Gagal menghapus foto.', 'error');
      }
    }
  });
}
