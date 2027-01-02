'use strict';

/* ==========================================================================
 *  16. HALAMAN KANAL LAPORAN BSAN (BUDAYA SEKOLAH AMAN & NYAMAN)
 * ======================================================================== */
function renderLaporanView() {
  if (!AppState.laporanData) {
    return AppState.loadErr.laporan ? Skel.fail("retryLoad('laporan')", 'Laporan belum dapat dimuat.') : Skel.page(3, 'Memuat laporan');
  }
  const data = AppState.laporanData || { items: [], ringkasan: { total: 0, baru: 0, diproses: 0, selesai: 0 } };
  const items = data.items || [];
  const r = data.ringkasan || {};

  return `
    <div class="space-y-4 view-enter sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('laporan')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Kanal Budaya Sekolah Aman &amp; Nyaman (BSAN)</h2>
            <p class="text-xs text-slate-500">Saluran pengaduan, saran keselamatan, dan pencegahan perundungan (mendukung mode anonim).</p>
          </div>
        </div>
        <button type="button" onclick="openFormLaporanModal()"
          class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-1.5">
          <i class="ph-bold ph-plus-circle"></i>
          <span>Kirim Laporan / Saran</span>
        </button>
      </div>

      <!-- Filter Status -->
      <div class="sis-seg w-full overflow-x-auto">
        ${[
          { id: '', label: `Semua (${r.total || 0})` },
          { id: 'BARU', label: `Baru${r.baru ? ' (' + r.baru + ')' : ''}` },
          { id: 'DIPROSES', label: `Proses${r.diproses ? ' (' + r.diproses + ')' : ''}` },
          { id: 'SELESAI', label: `Selesai${r.selesai ? ' (' + r.selesai + ')' : ''}` }
        ].map(f => `
          <button type="button" class="${AppState.laporanFilterStatus === f.id ? 'is-active' : ''}" onclick="AppState.laporanFilterStatus='${f.id}'; loadLaporan(false)">
            ${esc(f.label)}
          </button>
        `).join('')}
      </div>

      ${items.length ? `
        <div class="space-y-3">
          ${items.map(lap => {
            const st = STATUS_LAPORAN_META[lap.status_laporan] || STATUS_LAPORAN_META.BARU;
            return `
              <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-800 truncate">
                    ${esc(lap.kategori_bsan)}
                  </span>
                  <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.cls}">${esc(st.label)}</span>
                </div>

                <div>
                  <h3 class="text-base font-extrabold text-slate-900">${esc(lap.judul)}</h3>
                  <p class="text-xs sm:text-sm text-slate-700 mt-1 whitespace-pre-line">${esc(lap.uraian)}</p>
                  <div class="text-[11px] text-slate-400 mt-2">
                    ${esc(formatWaktuId(lap.waktu_kirim))} • ${esc(lap.nama_pelapor)}${lap.lokasi_kejadian ? ` • Lokasi: ${esc(lap.lokasi_kejadian)}` : ''}${lap.nama_siswa_terkait ? ` • Siswa: ${esc(lap.nama_siswa_terkait)}` : ''}
                  </div>
                </div>

                ${lap.tanggapan_sekolah ? `
                  <div class="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                    <div class="text-xs font-bold text-emerald-900">Tindak Lanjut Sekolah (${esc(lap.ditangani_oleh || 'Tim Sekolah')}):</div>
                    <p class="text-xs text-emerald-950 mt-1">${esc(lap.tanggapan_sekolah)}</p>
                  </div>
                ` : ''}

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <div class="flex gap-3">
                    ${safeHref(lap.bukti_url) ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(lap.bukti_url))}, 'Bukti Laporan BSAN', ${ja(lap.judul)})"
                        class="text-xs font-semibold text-brand-700 hover:underline flex items-center gap-1">
                        <i class="ph ph-image"></i><span>Bukti Pelapor</span>
                      </button>
                    ` : ''}
                    ${safeHref(lap.bukti_tindak_lanjut) ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(lap.bukti_tindak_lanjut))}, 'Bukti Tindak Lanjut', ${ja(lap.judul)})"
                        class="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1">
                        <i class="ph ph-check-circle"></i><span>Bukti Penanganan</span>
                      </button>
                    ` : ''}
                  </div>

                  <div class="flex gap-2">
                    ${lap.milik_saya && lap.status_laporan === 'BARU' ? `
                      <button type="button" onclick="openFormLaporanModal(${ja(lap.id_laporan)})"
                        class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">
                        Ubah
                      </button>
                      <button type="button" onclick="confirmBatalLaporan(${ja(lap.id_laporan)})"
                        class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold">
                        Batalkan
                      </button>
                    ` : ''}
                    ${lap.bisa_tindak_lanjut ? `
                      <button type="button" onclick="openTindakLanjutModal(${ja(lap.id_laporan)})"
                        class="px-3.5 py-1.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">
                        Tindak Lanjuti
                      </button>
                    ` : ''}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
          <i class="ph ph-shield-check text-4xl text-emerald-400"></i>
          <p class="text-xs font-medium text-slate-500 mt-2">Tidak ada laporan BSAN pada status ini.</p>
        </div>
      `}
    </div>
  `;
}

function openFormLaporanModal(editId = '') {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  const ex = editId ? ((AppState.laporanData && AppState.laporanData.items) || []).find(x => x.id_laporan === editId) : null;
  if (editId && !ex) { showToast('Laporan tidak ditemukan. Segarkan halaman.', 'error'); return; }
  const sel = (a, b2) => (a === b2 ? 'selected' : '');
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${ex ? 'Ubah Laporan / Saran BSAN' : 'Kirim Laporan / Saran BSAN'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-laporan" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori_bsan" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_BSAN_LIST.map(k => `<option value="${esc(k)}" ${ex ? sel(ex.kategori_bsan, k) : ''}>${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tujuan Penerima</label>
            <select name="tujuan_penerima" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="SEMUA" ${ex ? sel(ex.tujuan_penerima, 'SEMUA') : ''}>Wali Kelas & Kepala Sekolah</option>
              <option value="GURU" ${ex ? sel(ex.tujuan_penerima, 'GURU') : ''}>Wali Kelas</option>
              <option value="ADMIN" ${ex ? sel(ex.tujuan_penerima, 'ADMIN') : ''}>Kepala Sekolah / Admin</option>
            </select>
          </div>
        </div>

        ${anakList.length ? `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Siswa Terkait (Opsional)</label>
            <select name="id_siswa_terkait" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${anakList.map(a => `<option value="${esc(a.id_siswa)}" ${ex ? sel(ex.id_siswa_terkait, a.id_siswa) : ''}>${esc(a.nama_siswa)} (Kelas ${esc(a.kelas)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Laporan</label>
          <input type="text" name="judul" required minlength="4" maxlength="160" placeholder="Ringkasan topik laporan..." value="${esc(ex ? ex.judul : '')}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lokasi Kejadian (Opsional)</label>
          <input type="text" name="lokasi_kejadian" maxlength="120" placeholder="Contoh: Halaman sekolah / Ruang kelas" value="${esc(ex ? ex.lokasi_kejadian : '')}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Uraian Kronologi / Saran</label>
          <textarea name="uraian" rows="4" required minlength="10" maxlength="2000"
            placeholder="Jelaskan kejadian atau masukan secara rinci..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(ex ? ex.uraian : '')}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto Pendukung (Opsional)</label>
          <input type="file" id="lap-file-input" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="bukti_url" id="lap-bukti-url" value="${esc(ex ? ex.bukti_url : '')}" />
          <div id="lap-upload-st" class="text-[11px] text-slate-500 mt-1">${ex && ex.bukti_url ? 'Foto pendukung sebelumnya dipertahankan (pilih foto baru untuk mengganti).' : ''}</div>
        </div>

        <label class="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
          <input type="checkbox" name="anonim" ${ex && ex.anonim ? 'checked' : ''} class="mt-0.5 rounded text-brand-700" />
          <div class="text-xs">
            <span class="font-bold text-slate-800">Kirim sebagai Pelapor Anonim</span>
            <p class="text-[11px] text-slate-500">Identitas nama Anda akan disembunyikan dari penerima laporan.</p>
          </div>
        </label>

        <div class="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-3 pb-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-lap" class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">${ex ? 'Simpan Perubahan' : 'Kirim Laporan'}</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('lap-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('lap-upload-st');
    st.textContent = 'Mengunggah foto bukti...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'bsan' });
      if (up && up.ok) {
        document.getElementById('lap-bukti-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Foto bukti terunggah.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-laporan').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-lap');
    btn.disabled = true;
    btn.textContent = ex ? 'Menyimpan...' : 'Mengirim...';
    const fd = new FormData(e.target);
    const payload = {
      kategori_bsan: fd.get('kategori_bsan'),
      tujuan_penerima: fd.get('tujuan_penerima'),
      id_siswa_terkait: fd.get('id_siswa_terkait') || '',
      judul: fd.get('judul'),
      lokasi_kejadian: fd.get('lokasi_kejadian'),
      uraian: fd.get('uraian'),
      bukti_url: fd.get('bukti_url'),
      anonim: Boolean(fd.get('anonim'))
    };
    if (ex) { payload.id_laporan = ex.id_laporan; payload.kelas = ex.kelas; }
    const res = await ApiClient.post(ex ? 'edit_laporan' : 'kirim_laporan', payload);
    if (res && res.ok) {
      closeModal();
      showToast(ex ? 'Laporan BSAN diperbarui.' : 'Laporan BSAN berhasil dikirim.', 'success');
      await loadLaporan(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim laporan.', 'error');
      btn.disabled = false;
      btn.textContent = ex ? 'Simpan Perubahan' : 'Kirim Laporan';
    }
  };
}

function confirmBatalLaporan(idLap) {
  openConfirmModal({
    title: 'Batalkan Laporan?',
    message: 'Laporan yang dibatalkan tidak akan diproses lebih lanjut.',
    confirmLabel: 'Batalkan',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('batal_laporan', { id_laporan: idLap });
      if (res && res.ok) {
        showToast('Laporan dibatalkan.', 'success');
        await loadLaporan(false);
      } else {
        showToast((res && res.message) || 'Gagal membatalkan laporan.', 'error');
      }
    }
  });
}

function openTindakLanjutModal(idLap) {
  const lap = (AppState.laporanData && AppState.laporanData.items || []).find(x => x.id_laporan === idLap);
  if (!lap) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Tindak Lanjut Laporan BSAN</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div class="font-bold text-slate-900">${esc(lap.judul)}</div>
        <p class="text-slate-600 mt-1">${esc(lap.uraian)}</p>
      </div>
      <form id="form-tl-bsan" class="mt-4 space-y-3.5">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Status Penanganan</label>
          <select name="status_laporan" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="DIPROSES" ${lap.status_laporan === 'DIPROSES' ? 'selected' : ''}>Sedang Diproses</option>
            <option value="SELESAI" ${lap.status_laporan === 'SELESAI' ? 'selected' : ''}>Selesai Ditangani</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggapan / Hasil Penanganan Sekolah</label>
          <textarea name="tanggapan_sekolah" rows="4" required minlength="5" maxlength="2000"
            placeholder="Tuliskan langkah penyelesaian atau tanggapan resmi sekolah..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(lap.tanggapan_sekolah || '')}</textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-tl" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Tanggapan</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-tl-bsan').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-tl');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('tindak_lanjut_laporan', {
      id_laporan: idLap,
      status_laporan: fd.get('status_laporan'),
      tanggapan_sekolah: fd.get('tanggapan_sekolah')
    });
    if (res && res.ok) {
      closeModal();
      showToast('Tindak lanjut laporan disimpan.', 'success');
      await loadLaporan(false);
      refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan tindak lanjut.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Tanggapan';
    }
  };
}

/* ==========================================================================
 *  17. HALAMAN SURVEI KEPUASAN MASYARAKAT (ISI SURVEI DARI SHEET + HASIL IKM)
 *  Pertanyaan, skala, unsur & mutu sepenuhnya dikirim backend dari tab SKM_* di Google Sheet.
 * ======================================================================== */
const PERAN_LABEL = { ortu: 'Orang Tua / Wali', guru: 'Guru', siswa: 'Siswa', admin: 'Kepala Sekolah / Admin' };

function mutuCls(m) {
  const c = String(m || '').trim().charAt(0).toUpperCase();
  if (c === 'A') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (c === 'B') return 'bg-sky-100 text-sky-800 border-sky-200';
  if (c === 'C') return 'bg-amber-100 text-amber-800 border-amber-200';
  if (c === 'D') return 'bg-rose-100 text-rose-800 border-rose-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function renderSkmView() {
  const form = AppState.skmForm;
  const canSeeHasil = isStaff();
  const bolehIsi = Boolean(form && form.boleh_mengisi);
  const tampilHasil = canSeeHasil && (!bolehIsi || AppState.skmSubTab === 'hasil');

  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${sisBackBtn('skm')}
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Survei Kepuasan Masyarakat (SKM)</h2>
            <p class="text-xs text-slate-500">Evaluasi mutu layanan SD Negeri 1 Godegan${form && form.label ? ' — ' + esc(form.label) : ''}.</p>
          </div>
        </div>
        ${canSeeHasil && bolehIsi ? `
          <div class="bg-white p-1 rounded-xl border border-slate-200 flex gap-1">
            <button type="button" onclick="AppState.skmSubTab='isi'; renderApp()"
              class="px-3 py-1.5 rounded-lg text-xs font-bold ${AppState.skmSubTab !== 'hasil' ? 'bg-brand-700 text-white' : 'text-slate-600'}">Isi Survei</button>
            <button type="button" onclick="AppState.skmSubTab='hasil'; loadSkmHasil(false); renderApp()"
              class="px-3 py-1.5 rounded-lg text-xs font-bold ${AppState.skmSubTab === 'hasil' ? 'bg-brand-700 text-white' : 'text-slate-600'}">Hasil & IKM</button>
          </div>
        ` : ''}
      </div>
      ${tampilHasil ? renderSkmHasilPanel() : renderSkmFormPanel(form)}
    </div>
  `;
}

function skmBox(icon, color, title, text) {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
      <div class="w-14 h-14 rounded-2xl ${color} flex items-center justify-center mx-auto mb-3"><i class="ph-fill ${icon} text-3xl"></i></div>
      <h3 class="text-base font-extrabold text-slate-900">${esc(title)}</h3>
      <p class="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">${esc(text)}</p>
    </div>`;
}

function renderSkmFormPanel(form) {
  if (!form) return Skel.page(3, 'Memuat survei');
  if (!form.boleh_mengisi) return skmBox('ph-info', 'bg-slate-100 text-slate-500', 'Survei tidak ditujukan untuk akun ini', 'Survei kepuasan diisi oleh orang tua/wali dan guru.');
  if (!form.buka) return skmBox('ph-lock-simple', 'bg-slate-100 text-slate-500', 'Survei sedang ditutup', 'Survei akan dibuka kembali pada periode berikutnya.');
  if (form.sudah_mengisi) return skmBox('ph-check-circle', 'bg-emerald-100 text-emerald-600', 'Terima kasih, survei sudah terisi', `Jawaban Anda untuk ${form.label || 'periode ini'} telah kami terima dan tersimpan secara anonim.`);
  if (!(form.bagian || []).length) return skmBox('ph-clipboard-text', 'bg-amber-50 text-amber-600', 'Belum ada pertanyaan', 'Pertanyaan survei untuk peran Anda belum diisi oleh sekolah.');

  const A = AppState.skmAnswers;
  const skala = form.skala || [];
  const renderSoal = (q, no) => {
    const val = A[q.id] == null ? '' : String(A[q.id]);
    let input = '';
    if (q.tipe === 'SKALA') {
      input = `<div class="${skala.length <= 5 ? 'grid' : 'flex flex-wrap'} gap-2 mt-2.5" ${skala.length <= 5 ? `style="grid-template-columns:repeat(${skala.length},minmax(0,1fr))"` : ''}>${skala.map(k => `
        <label class="${skala.length <= 5 ? '' : 'flex-1 min-w-[4.6rem]'} cursor-pointer">
          <input type="radio" class="peer sr-only" name="j:${esc(q.id)}" value="${esc(k.nilai)}" ${val === String(k.nilai) ? 'checked' : ''} />
          <div class="h-full flex flex-col justify-center text-center px-1 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 transition">
            <div class="text-sm font-extrabold">${esc(k.nilai)}</div>
            <div class="text-[10px] font-semibold leading-tight mt-0.5">${esc(k.label)}</div>
          </div>
        </label>`).join('')}</div>`;
    } else if (q.tipe === 'PILIHAN') {
      input = `<div class="flex flex-wrap gap-2 mt-2.5">${(q.pilihan || []).map(o => `
        <label class="cursor-pointer">
          <input type="radio" class="peer sr-only" name="j:${esc(q.id)}" value="${esc(o)}" ${val === o ? 'checked' : ''} />
          <div class="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 peer-checked:bg-brand-700 peer-checked:text-white peer-checked:border-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 transition">${esc(o)}</div>
        </label>`).join('')}</div>`;
    } else {
      input = `<textarea name="j:${esc(q.id)}" rows="3" maxlength="${esc(form.teks_maks || 500)}" placeholder="Tulis jawaban Anda..."
        class="mt-2.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(val)}</textarea>`;
    }
    return `
      <div class="py-3.5 border-t border-slate-100 first:border-t-0" data-soal="${esc(q.id)}" data-wajib="${q.wajib ? '1' : '0'}">
        <div class="flex items-start gap-1.5 text-sm font-semibold text-slate-900"><span class="text-slate-400 shrink-0 w-4 sis-tabnum">${no}.</span><span class="min-w-0 flex-1">${esc(q.teks)}${q.wajib ? '' : ' <span class="text-[11px] font-medium text-slate-400">(opsional)</span>'}</span></div>
        ${input}
      </div>`;
  };

  const bagian = form.bagian || [];
  const nStep = bagian.length + 1;                       // + langkah terakhir (Saran & Masukan)
  const step = Math.min(Math.max(AppState.skmStep || 0, 0), nStep - 1);
  const last = step === nStep - 1;
  const wajibIds = bagian.flatMap(b => b.soal.filter(q => q.wajib).map(q => q.id));
  const terjawab = wajibIds.filter(id => A[id] != null && String(A[id]).trim() !== '').length;
  const pct = wajibIds.length ? Math.round((terjawab / wajibIds.length) * 100) : 0;
  const offset = bagian.slice(0, Math.min(step, bagian.length)).reduce((a, b) => a + b.soal.length, 0);
  const judulLangkah = last ? 'Saran & Masukan' : bagian[step].nama;

  const isiLangkah = last ? `
      <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <label class="block text-sm font-extrabold text-slate-900" for="skm-saran">Saran & Masukan (opsional)</label>
        <p class="text-xs text-slate-500 mt-0.5">Bagian terakhir. Tuliskan bila ada hal yang ingin kami perbaiki.</p>
        <textarea id="skm-saran" name="saran" rows="4" maxlength="${esc(form.saran_maks || 500)}" placeholder="Tuliskan saran agar layanan sekolah semakin baik..."
          class="mt-3 w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(AppState.skmSaran)}</textarea>
        <div class="mt-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
          <span class="font-bold text-slate-800">${terjawab} dari ${wajibIds.length}</span> pertanyaan wajib sudah terjawab.
        </div>
      </section>` : `
      <section class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h3 class="text-base font-extrabold text-slate-900">${esc(bagian[step].nama)}</h3>
        ${bagian[step].keterangan ? `<p class="text-xs text-slate-500 mt-0.5">${esc(bagian[step].keterangan)}</p>` : ''}
        <div class="mt-2">${bagian[step].soal.map((q, k) => renderSoal(q, offset + k + 1)).join('')}</div>
      </section>`;

  return `
    <form id="form-skm" class="space-y-3.5 sis-safe-pb" novalidate>
      ${step === 0 ? `
      <div class="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-xs text-sky-900 flex items-center gap-2">
        <i class="ph-fill ph-shield-check text-base shrink-0"></i>
        <span>Anonim • Terintegrasi survei SKM website sekolah.</span>
      </div>
      ${form.sumber === 'web' ? `
      <div class="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="skm-peran-sel">Peran Anda</label>
          <select id="skm-peran-sel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            ${(form.peran_opsi || []).map(p => `<option value="${esc(p)}" ${p === AppState.skmPeran ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 mb-1" for="skm-layanan-sel">Layanan yang Dinilai</label>
          <select id="skm-layanan-sel" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
            ${(form.layanan_opsi || []).map(l => `<option value="${esc(l)}" ${l === AppState.skmLayanan ? 'selected' : ''}>${esc(l)}</option>`).join('')}
          </select>
        </div>
      </div>` : ''}` : ''}
      <div class="bg-white rounded-2xl border border-slate-200 px-4 py-3" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Kemajuan pengisian survei">
        <div class="flex items-center justify-between gap-3 text-xs">
          <span class="font-bold text-slate-800">Bagian ${step + 1} dari ${nStep} <span class="font-semibold text-slate-500">• ${esc(judulLangkah)}</span></span>
          <span class="font-extrabold text-brand-700 shrink-0">${pct}%</span>
        </div>
        <div class="h-2 rounded-full bg-slate-200 mt-2 overflow-hidden"><div class="h-full bg-brand-700 rounded-full transition-all" style="width:${pct}%"></div></div>
      </div>
      ${isiLangkah}
      <div class="sticky bottom-[4.75rem] sm:bottom-4 z-10 bg-white/95 backdrop-blur rounded-2xl border border-slate-200 shadow-lg p-2.5 flex items-center gap-2.5">
        <button type="button" id="btn-skm-prev" data-nobusy class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold ${step === 0 ? 'invisible' : ''}">Kembali</button>
        <div class="flex-1 text-center text-xs text-slate-500 whitespace-nowrap"><span id="skm-progress" class="font-extrabold text-slate-900">${terjawab}</span> / ${wajibIds.length} terjawab</div>
        ${last
          ? `<button type="submit" id="btn-skm-submit" class="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold disabled:opacity-50 whitespace-nowrap">Kirim</button>`
          : `<button type="button" id="btn-skm-next" data-nobusy class="px-5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold whitespace-nowrap">Lanjut</button>`}
      </div>
    </form>`;
}

function bindSkmFormEvents() {
  const formEl = document.getElementById('form-skm');
  const form = AppState.skmForm;
  if (!formEl || !form) return;
  const bagian = form.bagian || [];
  const kosong = (id) => { const v = AppState.skmAnswers[id]; return v === undefined || v === null || String(v).trim() === ''; };
  const wajibKosong = (b) => b.soal.filter(q => q.wajib && kosong(q.id));
  const goto = (n) => { AppState.skmStep = n; renderApp(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const updateProgress = () => {
    const ids = bagian.flatMap(b => b.soal.filter(q => q.wajib).map(q => q.id));
    const done = ids.filter(id => !kosong(id)).length;
    const el = document.getElementById('skm-progress');
    if (el) el.textContent = done;
    return { done, total: ids.length };
  };
  const tandaiKosong = (qs) => {
    formEl.querySelectorAll('[data-soal]').forEach(d => d.classList.remove('ring-2', 'ring-rose-400', 'rounded-2xl'));
    let first = null;
    qs.forEach(q => { const d = formEl.querySelector(`[data-soal="${CSS.escape(q.id)}"]`); if (d) { d.classList.add('ring-2', 'ring-rose-400', 'rounded-2xl'); first = first || d; } });
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const sync = (e) => {
    const t = e.target;
    if (!t.name) return;
    if (t.name === 'saran') { AppState.skmSaran = t.value; return; }
    if (t.name.startsWith('j:')) {
      AppState.skmAnswers[t.name.slice(2)] = t.value;
      const d = t.closest('[data-soal]'); if (d) d.classList.remove('ring-2', 'ring-rose-400', 'rounded-2xl');
    }
    updateProgress();
  };
  formEl.addEventListener('change', sync);
  formEl.addEventListener('input', sync);

  const peranSel = document.getElementById('skm-peran-sel');
  if (peranSel) peranSel.onchange = () => {
    AppState.skmPeran = peranSel.value;
    if (AppState.skmForm && AppState.skmForm.raw_cfg) {
      AppState.skmForm = _buildSkmFormFromWeb(AppState.skmForm.raw_cfg);
      AppState.skmAnswers = {};
      renderApp();
    }
  };
  const laySel = document.getElementById('skm-layanan-sel');
  if (laySel) laySel.onchange = () => {
    AppState.skmLayanan = laySel.value;
    if (AppState.skmForm && AppState.skmForm.raw_cfg) {
      AppState.skmForm = _buildSkmFormFromWeb(AppState.skmForm.raw_cfg);
      AppState.skmAnswers = {};
      renderApp();
    }
  };
  const prev = document.getElementById('btn-skm-prev');
  if (prev) prev.onclick = () => goto(Math.max(0, (AppState.skmStep || 0) - 1));
  const next = document.getElementById('btn-skm-next');
  if (next) next.onclick = () => {
    const b = bagian[AppState.skmStep || 0];
    const sisa = b ? wajibKosong(b) : [];
    if (sisa.length) {
      showToast(`Masih ada ${sisa.length} pertanyaan wajib di bagian ini.`, 'warning');
      tandaiKosong(sisa);
      return;
    }
    goto((AppState.skmStep || 0) + 1);
  };

  formEl.onsubmit = async (e) => {
    e.preventDefault();
    const idx = bagian.findIndex(b => wajibKosong(b).length);
    if (idx >= 0) {
      showToast(`Bagian ${idx + 1} masih memiliki pertanyaan wajib yang belum dijawab.`, 'warning');
      goto(idx);
      setTimeout(() => tandaiKosong(wajibKosong(bagian[idx])), 350);
      return;
    }
    const btn = document.getElementById('btn-skm-submit');
    btn.disabled = true; btn.textContent = 'Mengirim...';
    let res = null;
    try {
      const resp = await fetch(WEB_SKM_API, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'public_skm_submit',
          sumber: 'SIS',
          nama: 'Anonim',
          unsur_hubungan: AppState.skmPeran || 'Orang Tua / Wali Murid',
          jenis_layanan: AppState.skmLayanan || 'Informasi Umum & Kegiatan',
          saran: AppState.skmSaran || '',
          detail_jawaban: AppState.skmAnswers
        })
      });
      res = await resp.json();
    } catch (err) {
      res = { ok: false, message: 'Koneksi terputus saat mengirim survei.' };
    }
    if (res && res.ok) {
      showToast('Terima kasih! Survei tersimpan dan tergabung dengan rekap Website.', 'success');
      const per = (AppState.skmForm && AppState.skmForm.periode) || _skmPeriodeNow();
      try { localStorage.setItem('sis_skm_web_done_' + per, '1'); } catch (_) {}
      AppState.skmAnswers = {}; AppState.skmSaran = ''; AppState.skmStep = 0;
      if (AppState.skmForm) AppState.skmForm.sudah_mengisi = true;
      if (AppState.beranda && AppState.beranda.skm) AppState.beranda.skm.perlu_diisi = false;
      CacheStore.set('skm_form', AppState.skmForm);
      if (AppState.beranda) CacheStore.set('beranda', AppState.beranda);
      renderApp();
      if (isStaff()) loadSkmHasil(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim survei.', 'error');
      btn.disabled = false; btn.textContent = 'Kirim';
    }
  };
}

function skmIkmCard(ag, label, extra) {
  if (!ag) return '';
  if (ag.disamarkan || ag.ikm == null) {
    return `<div class="p-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500">
      <strong class="text-slate-700">${esc(label)}</strong> — ${esc(ag.n)} responden. Nilai ditampilkan setelah minimal ${esc((AppState.skmHasil || {}).min_responden || 5)} responden (menjaga anonimitas).</div>`;
  }
  return `<div class="p-4 rounded-2xl border border-slate-200 bg-white">
    <div class="flex items-center justify-between gap-2">
      <div class="text-xs font-bold text-slate-700">${esc(label)}</div>
      <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${mutuCls(ag.mutu)}">${esc(ag.mutu)} • ${esc(ag.kategori || '')}</span>
    </div>
    <div class="text-2xl font-extrabold text-slate-900 mt-1">${esc(ag.ikm)}<span class="text-xs font-semibold text-slate-400"> / 100</span></div>
    <div class="text-[11px] text-slate-500">${esc(ag.n)} responden${extra ? ' • ' + esc(extra) : ''}</div>
  </div>`;
}

function renderSkmHasilPanel() {
  const h = AppState.skmHasil;
  if (!h) return Skel.page(3, 'Memuat hasil survei');
  const periodeSel = `
    <select onchange="AppState.skmSelectedPeriode=this.value; loadSkmHasil(false)" aria-label="Pilih periode"
      class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white">
      ${(h.periode_tersedia || []).map(p => `<option value="${esc(p.periode)}" ${p.periode === h.periode ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
    </select>`;

  // Tampilan guru: hanya per kelas
  if (!h.sekolah) {
    const kel = h.per_kelas || [];
    return `
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2"><h3 class="text-sm font-extrabold text-slate-900">Hasil Survei Kelas Anda</h3>${periodeSel}</div>
        ${kel.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${kel.map(k => skmIkmCard(k, 'Kelas ' + k.kelas)).join('')}</div>`
          : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Belum ada responden dari kelas Anda pada periode ini.</div>`}
        <p class="text-[11px] text-slate-400">Dihitung dari responden ${esc(h.per_kelas_dari || 'selain guru')}.</p>
      </div>`;
  }

  const sk = h.sekolah, pt = h.partisipasi || {};
  const unsurAda = (sk.unsur || []).filter(u => u.indeks != null);
  const terendah = unsurAda.length ? unsurAda.reduce((a, b) => (b.indeks < a.indeks ? b : a)) : null;

  return `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-extrabold text-slate-900">Hasil Survei — ${esc(h.label)}</h3>${periodeSel}
      </div>

      ${(h.peringatan || []).length ? `
        <details class="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900">
          <summary class="cursor-pointer font-bold">⚠ ${h.peringatan.length} catatan pada konfigurasi survei (di Google Sheet)</summary>
          <ul class="mt-2 list-disc pl-5 space-y-1">${h.peringatan.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
          <p class="mt-2 text-[11px]">Perbaiki di tab <strong>SKM_Unsur</strong>, <strong>SKM_Soal</strong>, <strong>SKM_Skala</strong>, atau <strong>SKM_Mutu</strong>.</p>
        </details>` : ''}

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        ${skmIkmCard(sk, 'IKM Sekolah', `partisipasi ${pt.persen || 0}% (${pt.responden || 0}/${pt.sasaran || 0})`)}
        ${(h.per_peran || []).map(p => skmIkmCard(p, PERAN_LABEL[p.peran] || p.peran, `terisi ${p.persen}% (${p.n}/${p.sasaran})`)).join('')}
      </div>

      ${sk.disamarkan ? '' : `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Nilai per Unsur Pelayanan</h4>
        <p class="text-[11px] text-slate-500">Indeks 0–100 (skala jawaban dinormalisasi). Semakin tinggi semakin baik.${terendah ? ` Perlu perhatian: <strong>${esc(terendah.nama)}</strong>.` : ''}</p>
        <div class="mt-3 space-y-2.5">
          ${(sk.unsur || []).map(u => `
            <div>
              <div class="flex items-center justify-between text-xs gap-2">
                <span class="font-semibold text-slate-800">${esc(u.kode)} • ${esc(u.nama)}</span>
                <span class="font-extrabold text-slate-900 shrink-0">${u.indeks == null ? '—' : esc(u.indeks)} ${u.mutu ? `<span class="ml-1 px-1.5 py-0.5 rounded border text-[11px] ${mutuCls(u.mutu)}">${esc(u.mutu)}</span>` : ''}</span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-100 mt-1 overflow-hidden">
                <div class="h-full rounded-full ${terendah && u.kode === terendah.kode ? 'bg-amber-500' : 'bg-brand-600'}" style="width:${Math.max(0, Math.min(100, Number(u.indeks) || 0))}%"></div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Rincian per Pertanyaan</h4>
        <div class="mt-2 divide-y divide-slate-100">
          ${(sk.butir || []).map(b => `
            <details class="py-2.5">
              <summary class="cursor-pointer text-xs font-semibold text-slate-800 flex items-center justify-between gap-2">
                <span>${esc(b.id)} • ${esc(b.teks)}</span>
                <span class="shrink-0 text-slate-500">${b.rata != null ? 'rata-rata ' + esc(b.rata) : esc(b.n) + ' jawaban'}</span>
              </summary>
              <div class="mt-2 space-y-1.5">
                ${(b.distribusi || []).map(d => `
                  <div class="flex items-center gap-2 text-[11px]">
                    <span class="w-28 shrink-0 text-slate-600 truncate">${esc(d.label != null ? d.nilai + ' • ' + d.label : d.pilihan)}</span>
                    <div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-emerald-500" style="width:${Math.min(100, Number(d.persen) || 0)}%"></div></div>
                    <span class="w-14 text-right text-slate-500">${esc(d.n)} (${esc(d.persen)}%)</span>
                  </div>`).join('')}
              </div>
            </details>`).join('')}
        </div>
      </div>`}

      ${(h.per_kelas || []).length ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Per Kelas <span class="text-[11px] font-medium text-slate-400">(responden selain guru)</span></h4>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">${h.per_kelas.map(k => skmIkmCard(k, 'Kelas ' + k.kelas)).join('')}</div>
      </div>` : ''}

      ${(h.tren || []).length > 1 ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Tren IKM</h4>
        <div class="mt-3 flex items-end gap-3 h-28">
          ${h.tren.map(t => `
            <div class="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span class="text-[11px] font-bold text-slate-700">${t.ikm == null ? '—' : esc(t.ikm)}</span>
              <div class="w-full rounded-t-lg ${t.ikm == null ? 'bg-slate-200' : 'bg-brand-600'}" style="height:${t.ikm == null ? 6 : Math.max(6, Math.min(100, t.ikm))}%"></div>
              <span class="text-[11px] text-slate-500 text-center leading-tight">${esc(t.periode)}</span>
            </div>`).join('')}
        </div>
      </div>` : ''}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Saran & Masukan</h4>
        ${h.saran_disamarkan ? `<p class="text-xs text-slate-500 mt-2">Ditampilkan setelah minimal ${esc(h.min_responden)} responden agar identitas tetap terjaga.</p>`
          : (h.saran || []).length ? `<div class="mt-2 space-y-2">${h.saran.map(s => `
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
              <div class="text-[11px] font-bold text-slate-400 uppercase">${esc(PERAN_LABEL[s.peran] || s.peran)} • ${esc(s.soal)}</div>
              <p class="text-slate-700 mt-0.5 whitespace-pre-line">${esc(s.teks)}</p>
            </div>`).join('')}</div>`
          : `<p class="text-xs text-slate-500 mt-2">Belum ada saran tertulis.</p>`}
      </div>

      <details class="text-[11px] text-slate-500">
        <summary class="cursor-pointer font-semibold">Cara membaca nilai IKM</summary>
        <p class="mt-1.5">IKM = rata-rata nilai unsur (dinormalisasi ke 0–100). Kategori mutu: ${(h.mutu_tabel || []).map(m => `${esc(m.mutu)} ≥ ${esc(m.min)} (${esc(m.kategori)})`).join(', ')}. Tabel ini dapat diubah sekolah di sheet SKM_Mutu.</p>
      </details>
    </div>`;
}
