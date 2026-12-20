'use strict';

/* ==========================================================================
 *  14. HALAMAN PUSAT DOKUMEN (UNGGAH & UNDUH)
 * ======================================================================== */
function renderDokumenView() {
  if (!AppState.dokumenData) {
    return AppState.loadErr.dokumen ? Skel.fail("retryLoad('dokumen')", 'Dokumen belum dapat dimuat.') : Skel.page(4, 'Memuat dokumen');
  }
  const data = AppState.dokumenData || { items: [], kategori_daftar: KATEGORI_DOK_LIST };
  const items = data.items || [];
  const cats = data.kategori_daftar || KATEGORI_DOK_LIST;

  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Pusat Dokumen Sekolah</h2>
          <p class="text-xs text-slate-500">Unduh surat edaran, formulir, kalender akademik, dan materi belajar resmi.</p>
        </div>
        ${isStaff() ? `
          <button type="button" onclick="openFormDokumenModal()"
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
            <i class="ph-bold ph-upload-simple"></i>
            <span>Unggah Dokumen</span>
          </button>
        ` : ''}
      </div>

      <!-- Pencarian & Filter Kategori -->
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <div class="relative">
          <i class="ph ph-magnifying-glass text-slate-400 text-lg absolute left-3.5 top-1/2 -translate-y-1/2"></i>
          <input type="search" value="${esc(AppState.dokumenSearch)}"
            oninput="sisDebounce('dok', () => dokumenCari(this.value), 200)"
            placeholder="Cari judul dokumen atau nama file..."
            class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="AppState.dokumenKategori=''; loadDokumen(false)"
            class="px-3 min-h-[36px] rounded-xl text-xs font-semibold border shrink-0 whitespace-nowrap ${!AppState.dokumenKategori ? 'bg-brand-700 text-white border-brand-700' : 'bg-slate-50 text-slate-600 border-slate-200'}">
            Semua
          </button>
          ${cats.map(c => `
            <button type="button" onclick="AppState.dokumenKategori=${ja(c)}; loadDokumen(false)"
              class="px-3 min-h-[36px] rounded-xl text-xs font-semibold border shrink-0 whitespace-nowrap ${AppState.dokumenKategori === c ? 'bg-brand-700 text-white border-brand-700' : 'bg-slate-50 text-slate-600 border-slate-200'}">
              ${esc(c)}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Daftar Dokumen -->
      ${items.length ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${items.map(d => {
            const tipeColors = {
              PDF: 'bg-rose-100 text-rose-700',
              DOCX: 'bg-sky-100 text-sky-700',
              XLSX: 'bg-emerald-100 text-emerald-700',
              PPTX: 'bg-amber-100 text-amber-700'
            };
            const tipeU = String(d.tipe || '').toUpperCase();
            const badgeCls = tipeColors[tipeU] || 'bg-slate-100 text-slate-700';
            return `
              <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-3">
                <div>
                  <div class="flex items-start justify-between gap-2">
                    <span class="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${badgeCls}">
                      ${esc(tipeU || 'FILE')} ${d.ukuran_kb ? `• ${esc(d.ukuran_kb)} KB` : ''}
                    </span>
                    <span class="text-[11px] text-slate-400">${esc(d.waktu)}</span>
                  </div>
                  <h3 class="text-sm font-bold text-slate-900 mt-2">${esc(d.judul)}</h3>
                  ${d.deskripsi ? `<p class="text-xs text-slate-600 mt-1 line-clamp-2">${esc(d.deskripsi)}</p>` : ''}
                  <div class="text-[11px] text-slate-400 mt-2">
                    ${esc(d.kategori)} • ${esc(sasaranLabel(d.target_kelas))} • Oleh ${esc(d.nama_penulis)}
                  </div>
                </div>

                <div class="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
                  <div class="flex gap-2">
                    ${safeHref(d.file_url) ? `
                      <a href="${esc(safeHref(d.file_url))}" target="_blank" rel="noopener noreferrer"
                        class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1">
                        <i class="ph ph-eye"></i><span>Lihat</span>
                      </a>
                    ` : ''}
                    ${safeHref(d.unduh_url) ? `
                      <a href="${esc(safeHref(d.unduh_url))}" target="_blank" rel="noopener noreferrer"
                        class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1">
                        <i class="ph-bold ph-download-simple"></i><span>Unduh</span>
                      </a>
                    ` : ''}
                  </div>

                  ${d.milik_saya ? `
                    <div class="flex gap-1.5">
                      <button type="button" onclick="openFormDokumenModal(${ja(d.id_dokumen)})" aria-label="Edit Dokumen"
                        class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700">
                        <i class="ph ph-pencil-simple"></i>
                      </button>
                      <button type="button" onclick="confirmHapusDokumen(${ja(d.id_dokumen)})" aria-label="Hapus Dokumen"
                        class="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 flex items-center justify-center text-rose-700">
                        <i class="ph ph-trash"></i>
                      </button>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-folder-open text-4xl text-slate-300"></i>
          <p class="text-xs font-medium text-slate-500 mt-2">Tidak ada dokumen yang sesuai dengan filter saat ini.</p>
        </div>
      `}
    </div>
  `;
}

function openFormDokumenModal(idDok = '') {
  const existing = idDok && AppState.dokumenData ? (AppState.dokumenData.items || []).find(x => x.id_dokumen === idDok) : null;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Dokumen' : 'Unggah Dokumen Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-dokumen" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Berkas (PDF, DOCX, XLSX, PPTX — Maks. 5 MB)</label>
          <input type="file" id="dok-file-input" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" ${existing ? '' : 'required'}
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="file_url" id="dok-file-url" value="${esc(existing ? existing.file_url : '')}" />
          <input type="hidden" name="nama_file" id="dok-nama-file" value="${esc(existing ? existing.nama_file : '')}" />
          <input type="hidden" name="tipe_file" id="dok-tipe-file" value="${esc(existing ? existing.tipe : '')}" />
          <input type="hidden" name="ukuran_kb" id="dok-ukuran-kb" value="${esc(existing ? existing.ukuran_kb : 0)}" />
          <div id="dok-upload-st" class="text-[11px] text-slate-500 mt-1">${existing ? `File saat ini: ${esc(existing.nama_file)}` : ''}</div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Dokumen</label>
          <input type="text" name="judul" id="dok-judul-input" required minlength="3" maxlength="160" value="${esc(existing ? existing.judul : '')}"
            placeholder="Contoh: Surat Edaran Libur Semester" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_DOK_LIST.map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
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
          <label class="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Singkat (Opsional)</label>
          <textarea name="deskripsi" rows="2" maxlength="400" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.deskripsi : '')}</textarea>
        </div>

        ${!existing ? `
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="kirim_notif" checked class="rounded text-brand-700" />
            <span>Kirim notifikasi push ke sasaran dokumen</span>
          </label>
        ` : ''}

        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-dok" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Dokumen</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('dok-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      showToast('Ukuran dokumen maksimal 5 MB.', 'warning');
      e.target.value = '';
      return;
    }
    const st = document.getElementById('dok-upload-st');
    st.textContent = 'Mengunggah berkas ke Google Drive...';
    try {
      const b64 = await fileToBase64(f);
      const up = await ApiClient.post('upload_dokumen', { base64: b64, nama_file: f.name });
      if (up && up.ok) {
        document.getElementById('dok-file-url').value = up.url;
        document.getElementById('dok-nama-file').value = f.name;
        document.getElementById('dok-tipe-file').value = up.tipe || '';
        document.getElementById('dok-ukuran-kb').value = up.ukuran_kb;
        const judulInp = document.getElementById('dok-judul-input');
        if (!judulInp.value.trim()) {
          judulInp.value = f.name.replace(/\.[^.]+$/, '');
        }
        st.innerHTML = `<span class="text-emerald-700 font-semibold">✓ ${esc(f.name)} (${esc(up.ukuran_kb)} KB) siap disimpan.</span>`;
      } else {
        st.innerHTML = `<span class="text-rose-600">${esc((up && up.message) || 'Gagal mengunggah.')}</span>`;
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-dokumen').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (!fd.get('file_url')) {
      showToast('Silakan tunggu berkas selesai diunggah terlebih dahulu.', 'warning');
      return;
    }
    const btn = document.getElementById('btn-save-dok');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const payload = {
      judul: fd.get('judul'),
      deskripsi: fd.get('deskripsi'),
      kategori: fd.get('kategori'),
      target_kelas: fd.get('target_kelas'),
      file_url: fd.get('file_url'),
      nama_file: fd.get('nama_file'),
      tipe_file: fd.get('tipe_file'),
      ukuran_kb: Number(fd.get('ukuran_kb')) || 0,
      kirim_notif: Boolean(fd.get('kirim_notif'))
    };
    const res = existing
      ? await ApiClient.post('edit_dokumen', Object.assign({ id_dokumen: existing.id_dokumen }, payload))
      : await ApiClient.post('tambah_dokumen', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Dokumen berhasil disimpan.', 'success');
      await loadDokumen(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan dokumen.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Dokumen';
    }
  };
}

function confirmHapusDokumen(idDok) {
  openConfirmModal({
    title: 'Hapus Dokumen?',
    message: 'Dokumen akan dihapus dari daftar unduhan.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_dokumen', { id_dokumen: idDok });
      if (res && res.ok) {
        showToast('Dokumen dihapus.', 'success');
        await loadDokumen(false);
      } else {
        showToast((res && res.message) || 'Gagal menghapus dokumen.', 'error');
      }
    }
  });
}

/** Cari dokumen: tunggu pengguna berhenti mengetik (±350 ms) agar tidak memanggil server tiap huruf. */
let _dokCariT = null;
function dokumenCari(v) {
  AppState.dokumenSearch = v;
  clearTimeout(_dokCariT);
  _dokCariT = setTimeout(() => loadDokumen(false), 350);
}
