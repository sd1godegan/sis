'use strict';

/* ==========================================================================
 *  12. HALAMAN JADWAL PELAJARAN & RUMAH MPI
 * ======================================================================== */
function renderJadwalView() {
  const b = AppState.beranda || {};
  const allJadwal = b.jadwal || [];
  const classes = getAvailableClasses();
  if (!classes.length) {
    return `<div class="space-y-4 view-enter">
      <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran & Materi MPI</h2>
      <div class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Kelas ananda belum terdeteksi, jadi jadwal belum bisa ditampilkan. Hubungi guru kelas atau admin untuk memeriksa data siswa pada akun Anda.
      </div></div>`;
  }
  const selKelas = kelasTerpilih(AppState.selectedKelasJadwal, classes);
  const hariAktif = b.lima_hari_sekolah ? HARI_LIST.slice(0, 5) : HARI_LIST;
  const selHari = hariAktif.includes(AppState.selectedHariJadwal) ? AppState.selectedHariJadwal : hariAktif[0];

  const filtered = allJadwal.filter(j =>
    String(j.kelas).toUpperCase() === String(selKelas).toUpperCase() && j.hari === selHari
  );

  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Jadwal Pelajaran & Materi MPI</h2>
          <p class="text-xs text-slate-500">Informasi jadwal harian, seragam sekolah, dan tautan Media Pembelajaran Interaktif.</p>
        </div>
        <div class="flex items-center gap-2">
          ${classes.length > 1 ? `
            <select onchange="AppState.selectedKelasJadwal=this.value; renderApp()" aria-label="Pilih Kelas"
              class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${k === selKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          ` : `<span class="px-3 py-1.5 rounded-xl bg-brand-50 text-brand-800 border border-brand-200 text-xs font-bold">Kelas ${esc(selKelas)}</span>`}

          ${isStaff() ? `
            <button type="button" onclick="openFormJadwalModal()"
              class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5">
              <i class="ph-bold ph-plus"></i><span>Tambah</span>
            </button>
          ` : ''}
        </div>
      </div>

      ${(() => {
        const hr = namaHariIni(b.hari_ini);
        const liburAgenda = String(b.libur_hari_ini || '').trim();
        const isWeekend = hr === 'Minggu' || (hr === 'Sabtu' && b.lima_hari_sekolah);
        if (!liburAgenda && !isWeekend) return '';
        return `<div class="rounded-2xl border border-brand-200 bg-brand-50 p-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-brand-700 text-white flex items-center justify-center shrink-0">${sisIcon('i-cal', 20)}</div>
            <div class="min-w-0">
              <div class="text-sm font-extrabold text-brand-900">${esc(liburAgenda || 'Selamat berlibur!')}</div>
              <div class="text-xs text-brand-800">${liburAgenda ? `Sesuai agenda sekolah, hari ${esc(hr)} tidak ada kegiatan belajar mengajar.` : `Hari ${esc(hr)} libur sekolah. Pembelajaran berlanjut hari Senin.`}</div>
            </div>
          </div>
          ${liburAgenda ? `<button type="button" onclick="switchTab('agenda')" class="px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-brand-800 text-xs font-bold shrink-0 hover:bg-brand-100 transition">Agenda</button>` : ''}
        </div>`;
      })()}

      <!-- Tab Hari -->
      <div class="grid gap-1.5" style="grid-template-columns:repeat(${Math.min(hariAktif.length,6)},minmax(0,1fr))">
        ${hariAktif.map(h => `
          <button type="button" onclick="AppState.selectedHariJadwal='${h}'; renderApp()"
            class="px-1 py-2.5 rounded-xl text-xs font-bold border transition truncate ${h === selHari ? 'bg-brand-700 text-white border-brand-700 shadow-sm' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
            ${esc(h)}
          </button>
        `).join('')}
      </div>

      <!-- Daftar Mapel -->
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        ${filtered.length ? `
          <div class="space-y-3">
            ${(typeof withIstirahatRows === 'function' ? withIstirahatRows(filtered) : filtered).map(j => j._istirahat ? `
              <div class="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-amber-50 border border-dashed border-amber-200 text-amber-900">
                <span class="inline-flex items-center gap-2 text-xs font-bold"><i class="ph-bold ph-coffee text-sm"></i>Waktu Istirahat</span>
                <span class="text-xs font-semibold">${esc(j.label)} • ${esc(j.durasi)} menit</span>
              </div>` : `
              <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-lg bg-brand-100 text-brand-800 text-xs font-bold">
                      <i class="ph ph-clock mr-1"></i>${esc(j.waktu_belajar || 'Jam Pelajaran')}
                    </span>
                    ${j.seragam ? `
                      <span class="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                        Seragam: ${esc(j.seragam)}
                      </span>
                    ` : ''}
                  </div>
                  <h3 class="text-base font-extrabold text-slate-900 mt-1.5">${esc(j.mata_pelajaran)}</h3>
                  <p class="text-xs text-slate-500 mt-0.5">Pengampu: ${esc(j.guru_pengampu || '-')}</p>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  ${safeHref(j.link_mpi) ? `
                    <a href="${esc(safeHref(j.link_mpi))}" target="_blank" rel="noopener noreferrer"
                      class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 transition">
                      <i class="ph-fill ph-play-circle text-base"></i>
                      <span>Buka Materi MPI</span>
                    </a>
                  ` : ''}
                  ${isStaff() ? `
                    <button type="button" onclick="openFormJadwalModal(${ja(j.id_jadwal)})" aria-label="Edit Jadwal"
                      class="w-9 h-9 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center text-slate-700">
                      <i class="ph ph-pencil-simple text-base"></i>
                    </button>
                    <button type="button" onclick="confirmHapusJadwal(${ja(j.id_jadwal)})" aria-label="Hapus Jadwal"
                      class="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 flex items-center justify-center text-rose-700">
                      <i class="ph ph-trash text-base"></i>
                    </button>
                  ` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="text-center py-10">
            <i class="ph ph-calendar-x text-4xl text-slate-300"></i>
            <p class="text-xs font-medium text-slate-500 mt-2">Belum ada jadwal pelajaran untuk Kelas ${esc(selKelas)} pada hari ${esc(selHari)}.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function openFormJadwalModal(idJadwal = '') {
  const b = AppState.beranda || {};
  const existing = idJadwal ? (b.jadwal || []).find(x => x.id_jadwal === idJadwal) : null;
  const classes = getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-jadwal" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas</label>
            <select name="kelas" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${classes.map(k => `<option value="${esc(k)}" ${(existing ? existing.kelas : AppState.selectedKelasJadwal) === k ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Hari</label>
            <select name="hari" required class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${HARI_LIST.map(h => `<option value="${h}" ${(existing ? existing.hari : AppState.selectedHariJadwal) === h ? 'selected' : ''}>${h}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Waktu Belajar</label>
          <input type="text" name="waktu_belajar" value="${esc(existing ? existing.waktu_belajar : '07.30 - 09.00')}"
            placeholder="Contoh: 07.30 - 09.00" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
          <input type="text" name="mata_pelajaran" required value="${esc(existing ? existing.mata_pelajaran : '')}"
            placeholder="Contoh: Matematika / IPAS" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Guru Pengampu</label>
            <input type="text" name="guru_pengampu" value="${esc(existing ? existing.guru_pengampu : AppState.user.nama_tampilan)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Seragam</label>
            <input type="text" name="seragam" value="${esc(existing ? existing.seragam : '')}"
              placeholder="Contoh: Merah Putih / Batik" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tautan Materi MPI (Opsional, https://)</label>
          <input type="url" name="link_mpi" value="${esc(existing ? existing.link_mpi : '')}"
            placeholder="https://..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-jadwal" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Jadwal</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-jadwal').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-jadwal');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = Object.fromEntries(fd.entries());
    const res = existing
      ? await ApiClient.post('edit_jadwal', Object.assign({ id_jadwal: existing.id_jadwal }, payload))
      : await ApiClient.post('tambah_jadwal', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Jadwal berhasil disimpan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan jadwal.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Jadwal';
    }
  };
}

function confirmHapusJadwal(idJadwal) {
  openConfirmModal({
    title: 'Hapus Jadwal Pelajaran?',
    message: 'Data jadwal ini akan dihapus permanen.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_jadwal', { id_jadwal: idJadwal });
      if (res && res.ok) {
        showToast('Jadwal dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus jadwal.', 'error');
      }
    }
  });
}

/* ==========================================================================
 *  13. HALAMAN INFO SEKOLAH, NOTIFIKASI & STATISTIK BACA
 * ======================================================================== */
function renderInfoView() {
  const b = AppState.beranda || { info: [], notifikasi: [] };
  const infos = b.info || [];
  const notifs = b.notifikasi || [];

  return `
    <div class="space-y-4 view-enter">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Info Sekolah & Kotak Notifikasi</h2>
          <p class="text-xs text-slate-500">Pengumuman resmi sekolah, agenda kegiatan, dan pemberitahuan pribadi.</p>
        </div>
        ${isStaff() ? `
          <div class="flex gap-2">
            <button type="button" onclick="openStatistikBacaModal()"
              class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5">
              <i class="ph-fill ph-chart-pie-slice text-brand-700"></i>
              <span>Statistik Baca</span>
            </button>
            <button type="button" onclick="openFormInfoModal()"
              class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5">
              <i class="ph-bold ph-plus"></i>
              <span>Buat Info</span>
            </button>
          </div>
        ` : ''}
      </div>

      <div class="bg-white p-1.5 rounded-2xl border border-slate-200 grid grid-cols-2 gap-1.5 max-w-md">
        <button type="button" onclick="AppState.infoSubTab='pengumuman'; renderApp()"
          class="py-2 px-3 rounded-xl text-xs font-bold transition ${AppState.infoSubTab === 'pengumuman' ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">
          Pengumuman (${infos.length})
        </button>
        <button type="button" onclick="AppState.infoSubTab='notifikasi'; renderApp()"
          class="py-2 px-3 rounded-xl text-xs font-bold transition ${AppState.infoSubTab === 'notifikasi' ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}">
          Notifikasi Masuk (${notifs.length})
        </button>
      </div>

      ${AppState.infoSubTab === 'pengumuman' ? `
        <div class="space-y-3">
          ${infos.length ? infos.map(inf => `
            <article class="bg-white rounded-3xl border ${inf._sudah_baca ? 'border-slate-200' : 'border-brand-300 ring-1 ring-brand-100'} p-5 shadow-sm cursor-pointer" onclick="if(!event.target.closest('a,button'))openInfoDetailModal(${ja(inf.id_info)})">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-50 text-brand-800 border border-brand-200">
                    ${esc(inf.kategori)}
                  </span>
                  <span class="text-xs font-semibold text-slate-500">Sasaran: ${esc(sasaranLabel(inf.target_kelas))}</span>
                </div>
                <span class="text-xs text-slate-400">${esc(inf.waktu_buat)}</span>
              </div>
              <h3 class="text-base font-extrabold text-slate-900 mt-2">${!inf._sudah_baca ? '<span class="inline-block w-2 h-2 rounded-full bg-brand-600 mr-1.5 align-middle"></span>' : ''}${esc(inf.judul)}</h3>
              <p class="text-xs sm:text-sm text-slate-700 mt-2 whitespace-pre-line leading-relaxed" style="display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${esc(inf.isi_pesan)}</p>
              <button type="button" onclick="openInfoDetailModal(${ja(inf.id_info)})" class="text-xs font-bold text-brand-700 mt-1.5 hover:underline">Baca selengkapnya</button>

              <div class="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
                <div class="flex items-center gap-3">
                  <span class="text-xs text-slate-500">Oleh: <strong>${esc(inf.nama_penulis)}</strong></span>
                  ${safeHref(inf.lampiran_url) ? `
                    <a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer"
                      class="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline">
                      <i class="ph-bold ph-paperclip"></i><span>Buka Lampiran</span>
                    </a>
                  ` : ''}
                </div>
                ${isStaff() && (AppState.user.peran === 'admin' || inf._milik) ? `
                  <div class="flex gap-2">
                    <button type="button" onclick="openFormInfoModal(${ja(inf.id_info)})"
                      class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">Edit</button>
                    <button type="button" onclick="confirmHapusInfo(${ja(inf.id_info)})"
                      class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                ` : ''}
              </div>
            </article>
          `).join('') : `
            <div class="bg-white rounded-3xl border border-slate-200 p-10 text-center">
              <p class="text-xs text-slate-500">Belum ada pengumuman yang tersedia.</p>
            </div>
          `}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-2.5">
          ${notifs.length ? `<div class="flex items-center justify-between gap-2 pb-1">
              <span class="text-[11px] text-slate-500">Ketuk notifikasi untuk membaca detailnya.</span>
              ${notifs.some(n => !n._sudah_baca) ? `<button type="button" onclick="tandaiSemuaNotifDibaca()" class="text-xs font-bold text-brand-700 hover:underline whitespace-nowrap">Tandai semua dibaca</button>` : ''}
            </div>` : ''}
          ${notifs.length ? notifs.map(n => `
            <button type="button" onclick="openNotifDetail(${ja(n.id_notif)})" class="w-full text-left p-3.5 rounded-2xl border transition ${n._sudah_baca ? 'border-slate-200 bg-slate-50/60' : 'border-brand-200 bg-brand-50/60'}">
              <div class="flex items-center justify-between gap-2">
                <span class="flex items-center gap-1.5">
                  ${n._sudah_baca ? '' : '<span class="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>'}
                  <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-sky-100 text-sky-800">${esc(n.sumber_app)}</span>
                </span>
                <span class="text-[11px] text-slate-400">${esc(n.waktu)}</span>
              </div>
              <div class="text-sm ${n._sudah_baca ? 'font-semibold' : 'font-extrabold'} text-slate-900 mt-1">${esc(n.judul)}</div>
              <p class="text-xs text-slate-600 mt-0.5 line-clamp-2">${esc(n.ringkasan)}</p>
            </button>
          `).join('') : `
            <div class="text-center py-8 text-xs text-slate-500">Belum ada riwayat notifikasi masuk.</div>
          `}
        </div>
      `}
    </div>
  `;
}

function tandaiNotifLokal(ids) {
  const b = AppState.beranda; if (!b) return [];
  const baru = [];
  (b.notifikasi || []).forEach(n => {
    if (ids.includes(n.id_notif) && !n._sudah_baca) { n._sudah_baca = true; baru.push(n.id_notif); }
  });
  if (baru.length) {
    b.belum_dibaca = Math.max(0, (b.belum_dibaca || 0) - baru.length);
    CacheStore.set('beranda', b);
    ApiClient.post('tandai_baca', { ids: baru }).catch(() => {});
  }
  return baru;
}
function tandaiSemuaNotifDibaca() {
  const b = AppState.beranda; if (!b) return;
  const n = tandaiNotifLokal((b.notifikasi || []).map(x => x.id_notif));
  if (n.length) showToast(n.length + ' notifikasi ditandai sudah dibaca.', 'success');
  renderApp();
}
function openNotifDetail(idNotif) {
  const b = AppState.beranda || {};
  const n = (b.notifikasi || []).find(x => x.id_notif === idNotif);
  if (!n) return;
  const ref = n.ref_id || '';
  const src = String(n.sumber_app || '').toUpperCase();
  let buka = '';
  if (ref && src === 'INFO_SEKOLAH' && (b.info || []).some(i => i.id_info === ref)) buka = `closeModal(); openInfoDetailModal(${ja(ref)})`;
  else if (ref && src === 'BERITA') buka = `closeModal(); openBeritaDetail(${ja(ref)})`;
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div class="min-w-0">
          <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-sky-100 text-sky-800">${esc(n.sumber_app)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-2 leading-snug">${esc(n.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(n.waktu)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(n.ringkasan)}</div>
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        ${buka ? `<button type="button" onclick="${buka}" class="px-4 py-2.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-100 text-xs font-bold">Buka selengkapnya</button>` : ''}
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${n._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiNotifLokal([${ja(idNotif)}]); closeModal(); renderApp(); showToast('Ditandai sudah dibaca.','success')" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>`, 'max-w-md');
}
function tandaiInfoDibaca(idInfo) {
  const b = AppState.beranda; if (!b) return;
  const inf = (b.info || []).find(x => x.id_info === idInfo);
  if (inf && !inf._sudah_baca) {
    inf._sudah_baca = true;
    if (b.info_belum_dibaca > 0) b.info_belum_dibaca--;
    CacheStore.set('beranda', b);
    ApiClient.post('tandai_baca', { ids: [idInfo] }).catch(() => {});
  }
  closeModal(); renderApp(); showToast('Ditandai sudah dibaca.', 'success');
}

function openInfoDetailModal(idInfo) {
  const inf = (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo);
  if (!inf) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-800">${esc(inf.kategori)} • ${esc(sasaranLabel(inf.target_kelas))}</span>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900 mt-2">${esc(inf.judul)}</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(inf.waktu_buat)} • Oleh ${esc(inf.nama_penulis)}</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0"><i class="ph ph-x"></i></button>
      </div>
      <div class="mt-4 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${esc(inf.isi_pesan)}</div>
      ${safeHref(inf.lampiran_url) ? `
        <div class="mt-4 pt-3 border-t border-slate-100">
          <a href="${esc(safeHref(inf.lampiran_url))}" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold">
            <i class="ph-bold ph-paperclip"></i><span>Buka Lampiran</span>
          </a>
        </div>
      ` : ''}
      <div class="mt-5 flex flex-wrap gap-2 justify-end">
        <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Tutup</button>
        ${inf._sudah_baca ? `<span class="px-3 py-2.5 text-xs font-bold text-emerald-700 inline-flex items-center gap-1"><i class="ph-bold ph-checks"></i>Sudah dibaca</span>`
          : `<button type="button" onclick="tandaiInfoDibaca(${ja(idInfo)})" class="px-4 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5"><i class="ph-bold ph-check"></i>Sudah dibaca</button>`}
      </div>
    </div>
  `);
}

function openFormInfoModal(idInfo = '') {
  const existing = idInfo ? (AppState.beranda && AppState.beranda.info || []).find(x => x.id_info === idInfo) : null;
  const classes = AppState.user.peran === 'admin' ? ['SEMUA'].concat(getAvailableClasses()) : getAvailableClasses();

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Pengumuman' : 'Terbitkan Pengumuman Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-info" class="mt-4 space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select name="kategori" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${KATEGORI_INFO_LIST.map(k => `<option value="${k}" ${existing && existing.kategori === k ? 'selected' : ''}>${k}</option>`).join('')}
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
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Pengumuman</label>
          <input type="text" name="judul" required minlength="3" maxlength="160" value="${esc(existing ? existing.judul : '')}"
            placeholder="Judul pengumuman..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
          <textarea name="isi_pesan" rows="4" required minlength="5"
            placeholder="Tuliskan isi pengumuman secara lengkap..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.isi_pesan : '')}</textarea>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Lampiran Gambar (Opsional)</label>
          <input type="file" id="info-file-input" accept="image/*" class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold" />
          <input type="hidden" name="lampiran_url" id="info-lampiran-url" value="${esc(existing ? existing.lampiran_url : '')}" />
          <div id="info-upload-st" class="text-[11px] text-slate-500 mt-1">${existing && existing.lampiran_url ? 'Lampiran terpasang.' : ''}</div>
        </div>
        ${!existing ? `
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="kirim_notif" checked class="rounded text-brand-700" />
            <span>Kirim notifikasi push ke orang tua / siswa sasaran</span>
          </label>
        ` : ''}
        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-save-info" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">
            ${existing ? 'Simpan' : 'Terbitkan'}
          </button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('info-file-input').onchange = async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const st = document.getElementById('info-upload-st');
    st.textContent = 'Mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'info' });
      if (up && up.ok) {
        document.getElementById('info-lampiran-url').value = up.url;
        st.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        st.textContent = (up && up.message) || 'Gagal mengunggah.';
      }
    } catch (err) {
      st.textContent = err.message;
    }
  };

  document.getElementById('form-info').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-info');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = {
      kategori: fd.get('kategori'),
      target_kelas: fd.get('target_kelas'),
      judul: fd.get('judul'),
      isi_pesan: fd.get('isi_pesan'),
      lampiran_url: fd.get('lampiran_url'),
      kirim_notif: Boolean(fd.get('kirim_notif'))
    };
    const res = existing
      ? await ApiClient.post('edit_info', Object.assign({ id_info: existing.id_info }, payload))
      : await ApiClient.post('tambah_info', payload);
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengumuman diperbarui.' : 'Pengumuman diterbitkan.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan pengumuman.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan' : 'Terbitkan';
    }
  };
}

function confirmHapusInfo(idInfo) {
  openConfirmModal({
    title: 'Hapus Pengumuman?',
    message: 'Pengumuman beserta lampirannya akan dihapus.',
    confirmLabel: 'Hapus',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('hapus_info', { id_info: idInfo });
      if (res && res.ok) {
        showToast('Pengumuman dihapus.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal menghapus.', 'error');
      }
    }
  });
}

async function openStatistikBacaModal() {
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Statistik Keterbacaan Pengumuman</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <div id="stat-baca-body" class="mt-4 space-y-3 text-xs text-slate-500">${Skel.list(2)}</div>
    </div>
  `, 'max-w-xl');

  const res = await ApiClient.post('statistik_baca', {});
  const container = document.getElementById('stat-baca-body');
  if (!container) return;
  if (!res || !res.ok || !res.statistik || !res.statistik.length) {
    container.innerHTML = '<p class="text-center py-6">Belum ada data statistik keterbacaan.</p>';
    return;
  }
  container.innerHTML = res.statistik.map(st => `
    <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50">
      <div class="flex items-center justify-between gap-2">
        <div class="font-bold text-slate-900 text-sm">${esc(st.judul)}</div>
        <span class="px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 font-bold">${st.dibaca}/${st.total} (${st.persen}%)</span>
      </div>
      <div class="w-full h-2 rounded-full bg-slate-200 mt-2 overflow-hidden">
        <div class="h-full bg-emerald-500" style="width:${st.persen}%"></div>
      </div>
      ${st.belum_dibaca && st.belum_dibaca.length ? `
        <details class="mt-2">
          <summary class="cursor-pointer text-[11px] font-semibold text-amber-700">Belum membaca (${st.belum_dibaca.length} wali murid)</summary>
          <p class="mt-1 text-[11px] text-slate-600 leading-relaxed">${esc(st.belum_dibaca.join(', '))}</p>
        </details>
      ` : `<div class="mt-1.5 text-[11px] text-emerald-700 font-semibold">✓ Seluruh sasaran telah membaca.</div>`}
    </div>
  `).join('');
}
