'use strict';

/* ======================= BIODATA ANANDA (ORANG TUA) ======================= */
const BIO_LABEL = {
  nama_panggilan: 'Nama panggilan', nama_ayah: 'Nama ayah', nama_ibu: 'Nama ibu', nama_wali: 'Nama wali',
  no_hp_wali: 'No. HP / WhatsApp wali', no_hp_cadangan: 'No. HP cadangan', alamat: 'Alamat', dusun: 'Dusun / Padukuhan', rt_rw: 'RT/RW',
  golongan_darah: 'Golongan darah', alergi_penyakit: 'Alergi / riwayat penyakit', darurat_nama: 'Nama kontak darurat',
  darurat_hubungan: 'Hubungan', darurat_hp: 'No. HP kontak darurat', catatan_darurat: 'Catatan darurat'
};
const BIO_GRUP = [
  ['Ananda', 'ph-smiley', ['nama_panggilan']],
  ['Orang tua / wali', 'ph-users', ['nama_ayah', 'nama_ibu', 'nama_wali', 'no_hp_wali', 'no_hp_cadangan']],
  ['Alamat', 'ph-house-line', ['alamat', 'dusun', 'rt_rw']],
  ['Kesehatan', 'ph-heartbeat', ['golongan_darah', 'alergi_penyakit']],
  ['Kontak darurat', 'ph-phone-call', ['darurat_nama', 'darurat_hubungan', 'darurat_hp', 'catatan_darurat']]
];
const BIO_IDENT = [['nama_siswa', 'Nama lengkap'], ['nisn', 'NISN'], ['nis', 'NIS'], ['jenis_kelamin', 'Jenis kelamin'], ['tempat_lahir', 'Tempat lahir'], ['tanggal_lahir', 'Tanggal lahir'], ['agama', 'Agama']];
const BIO_MAX = { nama_panggilan: 40, dusun: 60, rt_rw: 20, darurat_hubungan: 40, alamat: 300, alergi_penyakit: 300, catatan_darurat: 300 };
const BIO_TEXTAREA = ['alamat', 'alergi_penyakit', 'catatan_darurat'];
const BIO_PHONE = ['no_hp_wali', 'no_hp_cadangan', 'darurat_hp'];
const GOL_DARAH = ['A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const KOREKSI_STATUS = {
  BARU: ['Menunggu', 'bg-amber-50 text-amber-700 border-amber-200'],
  DITERAPKAN: ['Diterapkan', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  SELESAI: ['Selesai', 'bg-sky-50 text-sky-700 border-sky-200'],
  DITOLAK: ['Ditolak', 'bg-rose-50 text-rose-700 border-rose-200']
};

function setAnakSub(id) {
  AppState.anakSubTab = id;
  if (id === 'presensi') {
    const _sid = AppState.selectedChildId || ((AppState.beranda && AppState.beranda.daftar_anak && AppState.beranda.daftar_anak[0] && AppState.beranda.daftar_anak[0].id_siswa) || '');
    const _bln = AppState.presensiAnakBulan || currentMonthIso();
    const _hasCur = AppState.presensiAnakData && AppState.presensiAnakData.id_siswa === _sid && AppState.presensiAnakData.bulan === _bln;
    if (!_hasCur) AppState.presensiAnakLoading = true;
  }
  renderApp(); window.scrollTo({ top: 0, behavior: 'instant' });
  if (id === 'presensi') loadRiwayatPresensiAnak(false);
  if (id === 'biodata') loadBiodata(false);
}

async function loadBiodata(silent = false) {
  if (!AppState.token || isStaff()) return null;
  const first = !AppState.biodataData;
  const res = await ApiClient.post('get_biodata_anak', { since: (AppState.biodataData && AppState.biodataData.v) || '' });
  const aktif = () => AppState.activeTab === 'anak' && AppState.anakSubTab === 'biodata';
  if (res && res.ok) {
    if (!res.notModified) { AppState.biodataData = res; CacheStore.set('biodata', res); }
    AppState.biodataErr = false;
    if ((!silent || first) && aktif()) renderApp();
  } else if (first) {
    AppState.biodataErr = true;
    if (aktif()) renderApp();
  }
  return res;
}

function bioNilai(k, v) {
  if (!v) return '<span class="text-slate-400">Belum diisi</span>';
  if (k === 'jenis_kelamin') return v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : esc(v);
  if (k === 'tanggal_lahir') return esc(formatTanggalId(v));
  return esc(v);
}

function bioField(a, k) {
  const val = a[k] || '';
  const base = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm';
  let input;
  if (k === 'golongan_darah') {
    input = `<select name="${k}" class="${base} bg-white"><option value="">Belum tahu</option>${GOL_DARAH.map(g => `<option value="${g}" ${g === val ? 'selected' : ''}>${g}</option>`).join('')}</select>`;
  } else if (BIO_TEXTAREA.includes(k)) {
    input = `<textarea name="${k}" rows="2" maxlength="${BIO_MAX[k] || 300}" class="${base}">${esc(val)}</textarea>`;
  } else {
    input = `<input type="${BIO_PHONE.includes(k) ? 'tel' : 'text'}" ${BIO_PHONE.includes(k) ? 'inputmode="tel" placeholder="08..."' : ''} name="${k}" maxlength="${BIO_MAX[k] || 120}" value="${esc(val)}" class="${base}" />`;
  }
  return `<div><label class="block text-xs font-semibold text-slate-700 mb-1">${esc(BIO_LABEL[k])}</label>${input}</div>`;
}

function renderBiodataPanel(activeAnak) {
  const bd = AppState.biodataData;
  if (!bd) return AppState.biodataErr ? Skel.fail("AppState.biodataErr=false; renderApp(); loadBiodata(false)", 'Biodata belum dapat dimuat.') : Skel.page(2, 'Memuat biodata');
  const a = (bd.anak || []).find(x => x.id_siswa === activeAnak.id_siswa);
  if (!a) return `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Biodata ananda belum tersedia. Hubungi operator sekolah.</div>`;
  const edit = a.bisa_ubah;
  const sid = a.id_siswa;
  const menunggu = new Set((a.koreksi || []).filter(k => k.status === 'BARU').map(k => k.kolom));
  const pct = Math.max(0, Math.min(100, Number(a.kelengkapan) || 0));
  const card = (judul, icon, inner) => `
    <section class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <h3 class="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3"><i class="ph-fill ${icon} text-brand-700 text-lg"></i><span>${judul}</span></h3>${inner}
    </section>`;
  return `
    <div class="space-y-4 sis-safe-pb">
      <section class="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm font-extrabold text-slate-900 truncate">${esc(a.nama_siswa)}</div>
            <div class="text-[11px] text-slate-500">Kelas ${esc(a.kelas)}${a.no_absen ? ' • Absen #' + esc(a.no_absen) : ''}</div>
          </div>
          <div class="text-right shrink-0"><div class="text-lg font-extrabold text-brand-700 leading-none">${pct}%</div><div class="text-[11px] text-slate-500">Kelengkapan</div></div>
        </div>
        <div class="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden"><div class="h-full rounded-full bg-brand-600" style="width:${pct}%"></div></div>
        ${a.diperbarui ? `<div class="text-[11px] text-slate-500 mt-2">Diperbarui ${esc(a.diperbarui)}${a.diperbarui_oleh ? ' • ' + esc(a.diperbarui_oleh) : ''}</div>` : ''}
        ${edit && pct < 100 ? '<div class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-3">Mohon lengkapi data di bawah agar sekolah mudah menghubungi Bapak/Ibu.</div>' : ''}
      </section>

      ${card('Identitas Resmi', 'ph-identification-card', `
        <div class="divide-y divide-slate-100">
          ${BIO_IDENT.map(([k, l]) => `
            <div class="py-2.5 flex items-center gap-3">
              <div class="min-w-0 flex-1"><div class="text-[11px] text-slate-500">${l}</div><div class="text-sm font-semibold text-slate-900 break-words">${bioNilai(k, a[k])}</div></div>
              ${edit ? (menunggu.has(k)
                ? '<span class="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">Menunggu</span>'
                : `<button type="button" onclick="openKoreksiModal(${ja(sid)}, '${k}')" data-nobusy class="sis-chip shrink-0 !h-8 !min-h-[32px] !px-2.5 !text-[11px] !text-brand-700 !border-brand-200 !bg-brand-50/60">Koreksi</button>`) : ''}
            </div>`).join('')}
        </div>
        ${edit ? '<p class="text-[11px] text-slate-500 mt-2">Identitas resmi tidak dapat diubah langsung. Ketuk <b>Koreksi</b> bila ada yang kurang tepat; pengajuan dikirim ke wali kelas.</p>' : ''}`)}

      ${(a.koreksi || []).length ? card('Pengajuan Koreksi', 'ph-pencil-simple-line', `
        <div class="space-y-2">
          ${a.koreksi.map(k => { const st = KOREKSI_STATUS[k.status] || KOREKSI_STATUS.BARU; return `
            <div class="p-3 rounded-2xl border border-slate-200">
              <div class="flex items-start justify-between gap-2">
                <div class="text-xs font-bold text-slate-900">${esc(k.label)}</div>
                <span class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
              </div>
              <div class="text-[11px] text-slate-600 mt-1 break-words">${esc(k.nilai_lama || '-')} → <b>${esc(k.nilai_usulan)}</b></div>
              ${k.catatan_staf ? `<div class="text-[11px] mt-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 text-slate-700 break-words">Catatan sekolah: ${esc(k.catatan_staf)}</div>` : ''}
              <div class="text-[11px] text-slate-400 mt-1">${esc(k.waktu)}</div>
            </div>`; }).join('')}
        </div>`) : ''}

      ${edit ? `
      <form id="form-biodata-${esc(sid)}" data-keep oninput="this.dataset.dirty='1'" onsubmit="simpanBiodata(event, ${ja(sid)})" class="space-y-4">
        ${BIO_GRUP.map(([judul, icon, ks]) => card(judul, icon, `<div class="space-y-3">${ks.map(k => bioField(a, k)).join('')}</div>`)).join('')}
        <button type="submit" class="w-full min-h-[46px] py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan Biodata</button>
      </form>`
      : BIO_GRUP.map(([judul, icon, ks]) => card(judul, icon, `
        <div class="divide-y divide-slate-100">${ks.map(k => `<div class="py-2.5"><div class="text-[11px] text-slate-500">${esc(BIO_LABEL[k])}</div><div class="text-sm font-semibold text-slate-900 break-words">${bioNilai(k, a[k])}</div></div>`).join('')}</div>`)).join('')}
    </div>`;
}

async function simpanBiodata(e, sid) {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector('button[type=submit]');
  const body = { id_siswa: sid };
  Object.keys(BIO_LABEL).forEach(k => { const el = f.elements[k]; if (el) body[k] = el.value; });
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  const res = await ApiClient.post('simpan_biodata_anak', body);
  if (res && res.ok) {
    f.dataset.dirty = '';
    showToast('Biodata ananda tersimpan.', 'success');
    await loadBiodata(false);
  } else {
    showToast((res && res.message) || 'Gagal menyimpan biodata.', 'error');
    btn.disabled = false; btn.textContent = 'Simpan Biodata';
  }
}

function openKoreksiModal(sid, kolom) {
  const bd = AppState.biodataData;
  const a = bd && (bd.anak || []).find(x => x.id_siswa === sid);
  if (!a) return;
  const label = (bd.kolom_koreksi && bd.kolom_koreksi[kolom]) || kolom;
  const lama = a[kolom] || '';
  const base = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm';
  let input;
  if (kolom === 'jenis_kelamin') input = `<select name="nilai_usulan" class="${base} bg-white"><option value="L" ${lama === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${lama === 'P' ? 'selected' : ''}>Perempuan</option></select>`;
  else if (kolom === 'agama') input = `<select name="nilai_usulan" class="${base} bg-white">${['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map(x => `<option value="${x}" ${x === lama ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  else if (kolom === 'tanggal_lahir') input = `<input type="date" name="nilai_usulan" required max="${esc(todayIso())}" value="${esc(lama)}" class="${base}" />`;
  else input = `<input type="text" name="nilai_usulan" required maxlength="${kolom === 'nisn' ? 10 : 120}" ${kolom === 'nisn' ? 'inputmode="numeric"' : ''} value="${esc(lama)}" class="${base}" />`;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      ${modalHeader(`Koreksi ${esc(label)}`)}
      <form id="form-koreksi" class="mt-4 space-y-3.5">
        <div class="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">Data saat ini: <b>${bioNilai(kolom, lama)}</b></div>
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Data yang benar</label>${input}</div>
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Catatan <span class="font-normal text-slate-400">(opsional)</span></label>
          <textarea name="catatan" rows="2" maxlength="300" placeholder="Contoh: sesuai akta kelahiran" class="${base}"></textarea></div>
        <p class="text-[11px] text-slate-500">Pengajuan akan diperiksa wali kelas dan admin. Anda mendapat pemberitahuan setelah diproses.</p>
        <div class="flex justify-end gap-2 pt-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-kirim-koreksi" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Kirim Pengajuan</button>
        </div>
      </form>
    </div>`, 'max-w-md');
  document.getElementById('form-koreksi').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const btn = document.getElementById('btn-kirim-koreksi');
    btn.disabled = true; btn.textContent = 'Mengirim...';
    const res = await ApiClient.post('ajukan_koreksi', { id_siswa: sid, kolom, nilai_usulan: fd.get('nilai_usulan'), catatan: fd.get('catatan') });
    if (res && res.ok) { closeModal(); showToast('Pengajuan koreksi terkirim ke sekolah.', 'success'); loadBiodata(false); }
    else { showToast((res && res.message) || 'Gagal mengirim pengajuan.', 'error'); btn.disabled = false; btn.textContent = 'Kirim Pengajuan'; }
  };
}

/* ======================= ANTREAN KOREKSI (GURU / ADMIN) ======================= */
async function loadKoreksi(silent = false) {
  if (!AppState.token || !isStaff()) return null;
  const filter = AppState.koreksiFilter;
  const first = !AppState.koreksiData;
  const res = await ApiClient.post('get_koreksi', { status: filter, since: (AppState.koreksiData && AppState.koreksiData.v) || '' });
  if (filter !== AppState.koreksiFilter) return res;
  const aktif = () => AppState.activeTab === 'operasional' && AppState.guruSubTab === 'koreksi';
  if (res && res.ok) {
    if (!res.notModified) AppState.koreksiData = res;
    const nPrev = AppState.koreksiMenunggu;
    AppState.koreksiMenunggu = res.menunggu != null ? res.menunggu : AppState.koreksiMenunggu;
    if ((!silent || first) && aktif()) renderApp();
    else if (nPrev !== AppState.koreksiMenunggu && ['beranda', 'operasional'].includes(AppState.activeTab)) renderApp();
  } else if (first && aktif()) { AppState.koreksiErr = true; renderApp(); }
  return res;
}

function koreksiFilterSet(f) { AppState.koreksiFilter = f; AppState.koreksiData = null; AppState.koreksiErr = false; renderApp(); loadKoreksi(false); }

function renderKoreksiPanel() {
  const d = AppState.koreksiData;
  const f = AppState.koreksiFilter;
  const segBtn = (val, label) => `<button type="button" onclick="koreksiFilterSet('${val}')" data-nobusy class="${f === val ? 'is-active' : ''}">${label}</button>`;
  let body;
  if (!d) body = AppState.koreksiErr ? Skel.fail('AppState.koreksiErr=false; renderApp(); loadKoreksi(false)', 'Antrean koreksi belum dapat dimuat.') : Skel.list(2);
  else if (!d.items.length) body = `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center"><i class="ph ph-check-circle text-4xl text-slate-300"></i><div class="text-sm font-bold text-slate-800 mt-2">${f ? 'Tidak ada pengajuan yang menunggu' : 'Belum ada pengajuan koreksi'}</div><p class="text-xs text-slate-500 mt-1">Pengajuan koreksi identitas dari orang tua akan muncul di sini.</p></div>`;
  else body = `<div class="sis-list-card">${d.items.map(k => {
    const st = KOREKSI_STATUS[k.status] || KOREKSI_STATUS.BARU;
    return `
      <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm font-bold text-slate-900 truncate">${esc(k.nama_siswa)}</div>
            <div class="text-[11px] text-slate-500">Kls ${esc(k.kelas)} • ${esc(k.nama_pengaju || 'orang tua')}</div>
          </div>
          <span class="shrink-0 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st[1]}">${st[0]}</span>
        </div>
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div class="text-[10px] font-bold uppercase tracking-wide text-slate-500">${esc(k.label)}</div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <span class="text-slate-500 line-through break-words">${esc(k.nilai_lama || '-')}</span>
            <i class="ph-bold ph-arrow-right text-slate-400 text-[11px]"></i>
            <span class="font-bold text-brand-800 break-words">${esc(k.nilai_usulan)}</span>
          </div>
        </div>
        ${k.catatan ? `<div class="text-[11px] text-slate-600 break-words">Catatan: ${esc(k.catatan)}</div>` : ''}
        ${k.status === 'BARU' ? `
          ${k.bisa_diterapkan ? '' : '<div class="text-[11px] text-amber-700">Nama lengkap bersumber dari Master_Siswa. Ubah di sana, lalu tekan “Tandai Selesai”.</div>'}
          <div class="grid ${k.bisa_diterapkan ? 'grid-cols-3' : 'grid-cols-2'} gap-2">
            ${k.bisa_diterapkan ? `<button type="button" onclick="koreksiTerapkan(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-brand-700 text-white text-xs font-bold">Terapkan</button>` : ''}
            <button type="button" onclick="koreksiSelesai(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Selesai</button>
            <button type="button" onclick="koreksiTolak(${ja(k.id_koreksi)})" class="min-h-[40px] rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">Tolak</button>
          </div>` : `<div class="text-[11px] text-slate-500">Diproses ${esc(k.ditangani_oleh || '-')} • ${esc(k.waktu_tangani || '')}${k.catatan_staf ? ' • ' + esc(k.catatan_staf) : ''}</div>`}
      </div>`; }).join('')}</div>`;
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="sis-seg w-full sm:w-auto">${segBtn('BARU', `Menunggu${AppState.koreksiMenunggu ? ' (' + AppState.koreksiMenunggu + ')' : ''}`)}${segBtn('', 'Semua')}</div>
      ${body}
    </div>`;
}

function koreksiCari(id) { return AppState.koreksiData && (AppState.koreksiData.items || []).find(x => x.id_koreksi === id); }
async function koreksiProses(id, aksi, catatan_staf) {
  const res = await ApiClient.post('proses_koreksi', { id_koreksi: id, aksi, catatan_staf: catatan_staf || '' });
  if (res && res.ok) {
    showToast(aksi === 'tolak' ? 'Pengajuan ditolak.' : aksi === 'terapkan' ? 'Koreksi diterapkan ke biodata.' : 'Pengajuan ditandai selesai.', 'success');
    AppState.koreksiData = null;
    await loadKoreksi(false);
    if (aksi === 'terapkan') { try { loadDaftarSiswa(true); } catch (_) {} }
    return true;
  }
  showToast((res && res.message) || 'Gagal memproses pengajuan.', 'error');
  if (res && res.error === 'conflict') { AppState.koreksiData = null; loadKoreksi(false); }
  return false;
}
function koreksiTerapkan(id) {
  const k = koreksiCari(id); if (!k) return;
  openConfirmModal({ title: 'Terapkan koreksi?', message: `${k.label} ${k.nama_siswa}: “${k.nilai_lama || '-'}” menjadi “${k.nilai_usulan}”. Biodata siswa akan diperbarui dan orang tua diberi tahu.`, confirmLabel: 'Ya, Terapkan',
    onConfirm: async () => { if (!(await koreksiProses(id, 'terapkan'))) throw new Error('gagal'); } });
}
function koreksiSelesai(id) {
  const k = koreksiCari(id); if (!k) return;
  openConfirmModal({ title: 'Tandai selesai?', message: `Pengajuan ${k.label} ${k.nama_siswa} ditandai sudah ditangani (tanpa mengubah biodata). Orang tua diberi tahu.`, confirmLabel: 'Ya, Selesai',
    onConfirm: async () => { if (!(await koreksiProses(id, 'selesai'))) throw new Error('gagal'); } });
}
function koreksiTolak(id) {
  const k = koreksiCari(id); if (!k) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <h3 class="text-base font-bold text-slate-900">Tolak pengajuan</h3>
      <p class="text-xs text-slate-500 mt-1">${esc(k.label)} • ${esc(k.nama_siswa)}</p>
      <form id="form-tolak" class="mt-4 space-y-3">
        <div><label class="block text-xs font-semibold text-slate-700 mb-1">Alasan penolakan</label>
          <textarea name="alasan" rows="3" required minlength="3" maxlength="300" placeholder="Contoh: data sudah sesuai dengan akta kelahiran" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea></div>
        <div class="flex justify-end gap-2 pt-1">
          ${BTN_BATAL}
          <button type="submit" id="btn-tolak" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 text-white">Tolak</button>
        </div>
      </form>
    </div>`, 'max-w-md');
  document.getElementById('form-tolak').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-tolak'); btn.disabled = true;
    const ok = await koreksiProses(id, 'tolak', new FormData(e.target).get('alasan'));
    if (ok) closeModal(); else btn.disabled = false;
  };
}

/* ---- jaga isian formulir saat layar dirender ulang oleh sinkronisasi latar belakang ---- */
function snapForms() {
  const o = {};
  document.querySelectorAll('#app form[data-keep]').forEach(f => {
    if (!f.id || f.dataset.dirty !== '1') return;
    const v = {};
    Array.from(f.elements).forEach(el => { if (el.name && !['file', 'submit', 'button'].includes(el.type)) v[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
    const ae = document.activeElement;
    o[f.id] = { v, focus: ae && f.contains(ae) ? ae.name : '', pos: ae && ae.selectionStart != null ? ae.selectionStart : null };
  });
  return o;
}
function restoreForms(snap) {
  Object.keys(snap).forEach(id => {
    const f = document.getElementById(id); if (!f) return;
    Object.keys(snap[id].v).forEach(n => {
      const el = f.elements[n]; if (!el || el.length) return;
      if (el.type === 'checkbox') el.checked = snap[id].v[n]; else el.value = snap[id].v[n];
    });
    f.dataset.dirty = '1';
    const fe = snap[id].focus && f.elements[snap[id].focus];
    if (fe && fe.focus) { try { fe.focus({ preventScroll: true }); if (snap[id].pos != null && fe.setSelectionRange) fe.setSelectionRange(snap[id].pos, snap[id].pos); } catch (_) {} }
  });
}
