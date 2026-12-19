'use strict';

/* ==========================================================================
 *  21. RUANG PERSURATAN (BUKU AGENDA & PERMOHONAN SURAT ORANG TUA)
 *  - Admin/Guru: Tab Permohonan (proses + terbitkan nomor otomatis 422/...)
 *                Tab Buku Agenda (Surat Keluar 422, Undangan 005, Surat Masuk)
 *                Cetak Surat A4 Resmi (kop gambar KOP_SURAT_URL / fallback teks)
 *                Export CSV & Cetak Buku Agenda
 *  - Orang Tua:  Ajukan permohonan surat + pantau status + cetak bila SIAP/SELESAI
 * ======================================================================== */

const SURAT_JENIS_LABEL = {
  AKTIF_SEKOLAH: 'Surat Keterangan Aktif Sekolah',
  KELAKUAN_BAIK: 'Surat Keterangan Berkelakuan Baik',
  PINDAH_MUTASI: 'Surat Keterangan Pindah / Mutasi',
  LEGALISIR: 'Permohonan Legalisir / Salinan Dokumen'
};

const SURAT_STATUS_STYLE = {
  MENUNGGU: { cls: 'bg-amber-50 text-amber-800 border-amber-200', lbl: 'Menunggu' },
  DIPROSES: { cls: 'bg-sky-50 text-sky-800 border-sky-200', lbl: 'Diproses' },
  SIAP:     { cls: 'bg-emerald-50 text-emerald-800 border-emerald-200', lbl: 'Siap Diambil' },
  SELESAI:  { cls: 'bg-emerald-100 text-emerald-900 border-emerald-300', lbl: 'Selesai' },
  DITOLAK:  { cls: 'bg-rose-50 text-rose-800 border-rose-200', lbl: 'Ditolak' }
};

function srtEnsureState() {
  if (!AppState.srtTab) AppState.srtTab = isStaff() ? 'permohonan' : 'ortu';
  if (!AppState.srtArah) AppState.srtArah = 'ALL';
  if (!AppState.srtTahun) AppState.srtTahun = String(new Date().getFullYear());
  if (!AppState.srtStatus) AppState.srtStatus = 'ALL';
  if (AppState.srtQ == null) AppState.srtQ = '';
}

function srtFmtTglIndo(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return s || '-';
  const bln = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return `${parseInt(m[3], 10)} ${bln[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
}

function srtCfg() {
  const p = (AppState.beranda && AppState.beranda.pengesahan) || {};
  return {
    ks_nama: String(p.ks_nama || '').trim(),
    ks_nip: String(p.ks_nip || '').trim(),
    ks_ttd_url: safeHref(p.ks_ttd_url || ''),
    cap_url: safeHref(p.cap_url || ''),
    kop_url: safeHref(p.kop_url || ''),
    tgl_terbit: String(p.tgl_terbit || '').trim(),
    kode_unit: String(p.kode_unit || 'SRA.D.01').trim(),
    kode_keluar: String(p.kode_keluar || '422').trim(),
    kode_undangan: String(p.kode_undangan || '005').trim()
  };
}

async function srtLoad(force = false) {
  srtEnsureState();
  if (!isStaff()) {
    AppState.srtLoading = true;
    if (AppState.activeTab === 'persuratan') renderApp();
    try {
      const r = await ApiClient.post('get_surat_permohonan', {}, { quiet: true });
      if (r && r.ok) AppState.srtPermohonan = r;
      else showToast((r && r.message) || 'Gagal memuat permohonan surat.', 'error');
    } catch (_) {
      showToast('Tidak dapat terhubung ke server.', 'error');
    } finally {
      AppState.srtLoading = false;
      if (AppState.activeTab === 'persuratan') renderApp();
    }
    return;
  }

  if (!force && AppState.srtPermohonan && AppState.srtAgenda) {
    if (AppState.activeTab === 'persuratan') renderApp();
    return;
  }
  AppState.srtLoading = true;
  if (AppState.activeTab === 'persuratan') renderApp();
  try {
    const [rP, rA] = await Promise.all([
      ApiClient.post('get_surat_permohonan', { status: 'ALL' }, { quiet: true }),
      ApiClient.post('get_surat_agenda', { tahun: AppState.srtTahun, arah: 'ALL' }, { quiet: true })
    ]);
    if (rP && rP.ok) AppState.srtPermohonan = rP;
    if (rA && rA.ok) AppState.srtAgenda = rA;
  } catch (_) {
    showToast('Gagal memuat data persuratan.', 'error');
  } finally {
    AppState.srtLoading = false;
    if (AppState.activeTab === 'persuratan') renderApp();
  }
}

function srtSwitchTab(t) {
  AppState.srtTab = t;
  renderApp();
}

function srtSetTahun(y) {
  AppState.srtTahun = y;
  srtLoad(true);
}

function srtSetArah(a) {
  AppState.srtArah = a;
  renderApp();
}

function srtSetStatus(st) {
  AppState.srtStatus = st;
  renderApp();
}

function srtCari(val) {
  AppState.srtQ = String(val || '');
  const el = document.getElementById('srt-body-wrap');
  if (el) el.innerHTML = AppState.srtTab === 'agenda' ? srtRenderAgendaList() : srtRenderPermohonanList();
}

/* ---------- ORANG TUA: AJUKAN PERMOHONAN ---------- */
async function srtOrtuSubmit(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_siswa: String(fd.get('id_siswa') || '').trim(),
    jenis_surat: String(fd.get('jenis_surat') || 'AKTIF_SEKOLAH').trim(),
    keperluan: String(fd.get('keperluan') || '').trim(),
    catatan: String(fd.get('catatan') || '').trim()
  };
  if (payload.keperluan.length < 3) return showToast('Isi keperluan surat minimal 3 karakter.', 'warning');
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Mengirim...'; }
  try {
    const r = await ApiClient.post('ajukan_surat_permohonan', payload, { quiet: true });
    if (r && r.ok) {
      showToast('Permohonan surat berhasil dikirim.', 'success');
      e.target.reset();
      await srtLoad(true);
    } else {
      showToast((r && r.message) || 'Gagal mengirim permohonan.', 'error');
    }
  } catch (_) {
    showToast('Koneksi terganggu. Coba lagi.', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Ajukan Permohonan'; }
  }
}

/* ---------- STAF: MODAL PROSES PERMOHONAN ---------- */
function srtOpenProses(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const saran = (AppState.srtPermohonan && AppState.srtPermohonan.saran_nomor) || '';
  const noVal = item.nomor_surat || saran;
  const old = document.getElementById('srt-modal');
  if (old) old.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h3 class="text-base font-bold text-slate-900">Proses Permohonan Surat</h3>
          <p class="text-xs text-slate-500 mt-0.5">${esc(item.nama_siswa)} · Kelas ${esc(item.kelas)}</p>
        </div>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <div class="bg-slate-50 rounded-xl p-3 text-xs space-y-1 text-slate-700">
        <div><b>Jenis:</b> ${esc(SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat)}</div>
        <div><b>Keperluan:</b> ${esc(item.keperluan)}</div>
        ${item.catatan ? `<div><b>Catatan ortu:</b> ${esc(item.catatan)}</div>` : ''}
      </div>
      <form onsubmit="srtSubmitProses(event, ${ja(item.id_surat)})" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Status</label>
          <select name="status" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
            ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${item.status === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat (otomatis masuk Buku Agenda Keluar saat Siap/Selesai)</label>
          <input type="text" name="nomor_surat" value="${esc(noVal)}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Admin (opsional)</label>
          <textarea name="catatan_admin" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" placeholder="Contoh: Bisa diambil di ruang TU jam 08.00–13.00">${esc(item.catatan_admin || '')}</textarea>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan &amp; Proses</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

async function srtSubmitProses(e, idSurat) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {
    id_surat: idSurat,
    status: String(fd.get('status') || 'DIPROSES'),
    nomor_surat: String(fd.get('nomor_surat') || '').trim(),
    catatan_admin: String(fd.get('catatan_admin') || '').trim(),
    terbitkan_nomor: true
  };
  const r = await ApiClient.post('proses_surat_permohonan', payload, { quiet: true });
  if (r && r.ok) {
    showToast(`Permohonan diperbarui (${r.nomor_surat || r.status}).`, 'success');
    document.getElementById('srt-modal')?.remove();
    await srtLoad(true);
  } else {
    showToast((r && r.message) || 'Gagal memproses permohonan.', 'error');
  }
}

/* ---------- STAF: MODAL TAMBAH / EDIT BUKU AGENDA ---------- */
function srtOpenAgendaModal(idAgenda = '') {
  const list = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const item = idAgenda ? list.find(x => String(x.id_agenda) === String(idAgenda)) : null;
  const arahInit = item ? item.arah : 'KELUAR';
  const today = new Date().toISOString().slice(0, 10);

  const old = document.getElementById('srt-modal');
  if (old) old.remove();
  const div = document.createElement('div');
  div.id = 'srt-modal';
  div.className = 'fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4';
  div.innerHTML = `
    <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-base font-bold text-slate-900">${item ? 'Edit Agenda Surat' : 'Catat Surat Baru'}</h3>
        <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="text-slate-400 hover:text-slate-700 text-lg leading-none">&times;</button>
      </div>
      <form onsubmit="srtSubmitAgenda(event, ${ja(idAgenda)})" class="space-y-3">
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Agenda</label>
            <select name="arah" id="srt-ag-arah" onchange="srtAgendaArahChange(this.value)" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="KELUAR" ${arahInit === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${arahInit === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="MASUK" ${arahInit === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Surat</label>
            <input type="date" name="tanggal_surat" value="${esc((item && item.tanggal_surat) || today)}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nomor Surat <span class="text-slate-400 font-normal">(kosongkan = otomatis)</span></label>
          <input type="text" name="nomor_surat" id="srt-ag-no" value="${esc(item ? item.nomor_surat : (arahInit === 'UNDANGAN' ? saran.undangan_nomor : (arahInit === 'MASUK' ? '' : saran.keluar_nomor)) || '')}" placeholder="Contoh: 422/001/SRA.D.01/XII/2026" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Asal / Tujuan</label>
          <input type="text" name="pihak" value="${esc((item && item.pihak) || '')}" placeholder="Contoh: Dinas Pendidikan Bantul / Wali Murid" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Perihal</label>
          <input type="text" name="perihal" value="${esc((item && item.perihal) || '')}" required placeholder="Contoh: Undangan Rapat Komite Sekolah" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Keterangan (opsional)</label>
          <input type="text" name="keterangan" value="${esc((item && item.keterangan) || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tautan Arsip PDF/Foto (opsional)</label>
          <input type="url" name="arsip_url" value="${esc((item && item.arsip_url) || '')}" placeholder="https://drive.google.com/..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" onclick="document.getElementById('srt-modal')?.remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">Batal</button>
          <button type="submit" class="flex-1 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Simpan</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(div);
}

function srtAgendaArahChange(arah) {
  const inp = document.getElementById('srt-ag-no');
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  if (!inp) return;
  if (arah === 'UNDANGAN') inp.value = saran.undangan_nomor || '';
  else if (arah === 'KELUAR') inp.value = saran.keluar_nomor || '';
  else inp.value = '';
}

async function srtSubmitAgenda(e, idAgenda) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = Object.fromEntries(fd.entries());
  if (idAgenda) payload.id_agenda = idAgenda;
  const r = await ApiClient.post('simpan_surat_agenda', payload, { quiet: true });
  if (r && r.ok) {
    showToast(`Tersimpan: ${r.nomor_surat}`, 'success');
    document.getElementById('srt-modal')?.remove();
    await srtLoad(true);
  } else {
    showToast((r && r.message) || 'Gagal menyimpan agenda surat.', 'error');
  }
}

async function srtHapusAgenda(idAgenda) {
  if (!confirm('Hapus catatan agenda surat ini?')) return;
  const r = await ApiClient.post('hapus_surat_agenda', { id_agenda: idAgenda }, { quiet: true });
  if (r && r.ok) {
    showToast('Agenda dihapus.', 'success');
    await srtLoad(true);
  } else {
    showToast((r && r.message) || 'Gagal menghapus.', 'error');
  }
}

/* ---------- CETAK SURAT A4 RESMI ---------- */
function srtCetakSurat(idSurat) {
  const list = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const item = list.find(x => String(x.id_surat) === String(idSurat));
  if (!item) return;
  const bio = item.siswa_bio || {};
  const cfg = srtCfg();
  const judul = SURAT_JENIS_LABEL[item.jenis_surat] || item.jenis_surat;
  const tglSurat = item.tgl_proses ? `Bantul, ${srtFmtTglIndo(item.tgl_proses)}` : (cfg.tgl_terbit || `Bantul, ${srtFmtTglIndo(new Date().toISOString().slice(0, 10))}`);
  const alamat = [bio.alamat, bio.dusun, bio.rt_rw ? `RT/RW ${bio.rt_rw}` : ''].filter(Boolean).join(', ') || '-';
  const ttl = [bio.tempat_lahir, bio.tanggal_lahir ? srtFmtTglIndo(bio.tanggal_lahir) : ''].filter(Boolean).join(', ') || '-';
  const baseHref = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');

  const kopHtml = cfg.kop_url
    ? `<img src="${esc(cfg.kop_url)}" alt="Kop Surat" class="kop-img" />`
    : `<div class="kop-fallback">
        <img src="logo-sekolah.png" alt="Logo" class="kop-logo" />
        <div class="kop-txt">
          <div class="kop-dinas">PEMERINTAH KABUPATEN BANTUL<br/>DINAS PENDIDIKAN, KEPEMUDAAN, DAN OLAHRAGA</div>
          <div class="kop-sch">SD NEGERI 1 GODEGAN</div>
          <div class="kop-addr">Bantul, Daerah Istimewa Yogyakarta</div>
        </div>
      </div>`;

  const ttdImgs = (cfg.cap_url ? `<img src="${esc(cfg.cap_url)}" alt="Cap" class="sign-cap" />` : '') +
                  (cfg.ks_ttd_url ? `<img src="${esc(cfg.ks_ttd_url)}" alt="TTD" class="sign-ttd" />` : '');

  const w = window.open('', '_blank');
  if (!w) return showToast('Izinkan pop-up browser untuk mencetak surat.', 'warning');
  w.document.write(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><base href="${esc(baseHref)}" />
<title>${esc(judul)} — ${esc(bio.nama_siswa || item.nama_siswa)}</title>
<style>
  @page { size: A4 portrait; margin: 15mm 20mm 20mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: 'Times New Roman', Times, Georgia, serif; font-size: 12pt; line-height: 1.55; color: #000; background: #fff; }
  .kop-img { width: 100%; height: auto; display: block; margin-bottom: 12px; }
  .kop-fallback { display: flex; align-items: center; gap: 14px; border-bottom: 3.5px double #000; padding-bottom: 10px; margin-bottom: 18px; }
  .kop-logo { width: 72px; height: 72px; object-fit: contain; }
  .kop-txt { flex: 1; text-align: center; line-height: 1.25; }
  .kop-dinas { font-size: 11.5pt; font-weight: 700; }
  .kop-sch { font-size: 16pt; font-weight: 800; letter-spacing: .04em; margin: 2px 0; }
  .kop-addr { font-size: 10pt; font-style: italic; }
  .title-wrap { text-align: center; margin: 14px 0 18px; }
  .title { font-size: 13pt; font-weight: 700; text-decoration: underline; text-transform: uppercase; letter-spacing: .03em; }
  .nomor { font-size: 11.5pt; margin-top: 2px; }
  p { margin: 0 0 12px; text-align: justify; }
  table.bio { width: 100%; border-collapse: collapse; margin: 8px 0 14px 28px; width: calc(100% - 28px); }
  table.bio td { padding: 3px 0; vertical-align: top; }
  table.bio td.lbl { width: 170px; }
  table.bio td.sep { width: 14px; }
  table.bio td.val { font-weight: 700; }
  .sign-wrap { width: 260px; margin: 28px 0 0 auto; text-align: center; line-height: 1.35; }
  .sign-area { position: relative; height: 74px; display: flex; align-items: center; justify-content: center; margin: 4px 0; }
  .sign-cap { position: absolute; left: 10px; top: -8px; height: 86px; width: auto; opacity: .82; }
  .sign-ttd { position: relative; z-index: 1; height: 68px; width: auto; max-width: 190px; object-fit: contain; }
  .sign-nama { font-weight: 700; text-decoration: underline; }
  .sign-nip { font-size: 11pt; }
</style></head><body>
  ${kopHtml}
  <div class="title-wrap">
    <div class="title">${esc(judul)}</div>
    <div class="nomor">Nomor: ${esc(item.nomor_surat || '............................')}</div>
  </div>
  <p>Yang bertanda tangan di bawah ini, Kepala SD Negeri 1 Godegan, Kabupaten Bantul, Daerah Istimewa Yogyakarta, menerangkan dengan sebenarnya bahwa:</p>
  <table class="bio">
    <tr><td class="lbl">Nama Lengkap</td><td class="sep">:</td><td class="val">${esc(bio.nama_siswa || item.nama_siswa)}</td></tr>
    <tr><td class="lbl">NIS / NISN</td><td class="sep">:</td><td>${esc([bio.nis, bio.nisn].filter(Boolean).join(' / ') || '-')}</td></tr>
    <tr><td class="lbl">Tempat, Tanggal Lahir</td><td class="sep">:</td><td>${esc(ttl)}</td></tr>
    <tr><td class="lbl">Kelas</td><td class="sep">:</td><td>${esc(bio.kelas || item.kelas || '-')}</td></tr>
    <tr><td class="lbl">Nama Orang Tua / Wali</td><td class="sep">:</td><td>${esc(bio.nama_ortu || item.nama_pengaju || '-')}</td></tr>
    <tr><td class="lbl">Alamat</td><td class="sep">:</td><td>${esc(alamat)}</td></tr>
  </table>
  <p>Adalah benar-benar peserta didik SD Negeri 1 Godegan yang tercatat aktif pada tahun ajaran berjalan. Surat keterangan ini dibuat untuk keperluan: <b>${esc(item.keperluan || '-')}</b>.</p>
  <p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
  <div class="sign-wrap">
    <div>${esc(tglSurat)}</div>
    <div>Kepala Sekolah,</div>
    <div class="sign-area">${ttdImgs}</div>
    <div class="sign-nama">${esc(cfg.ks_nama || '(................................)')}</div>
    ${cfg.ks_nip ? `<div class="sign-nip">NIP. ${esc(cfg.ks_nip)}</div>` : ''}
  </div>
  <script>window.addEventListener('load', () => setTimeout(() => window.print(), 250));<\/script>
</body></html>`);
  w.document.close();
}

/* ---------- EXPORT CSV & CETAK BUKU AGENDA ---------- */
function srtGetFilteredAgenda() {
  const all = (AppState.srtAgenda && AppState.srtAgenda.items) || [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  return all.filter(x => {
    if (AppState.srtArah !== 'ALL' && x.arah !== AppState.srtArah) return false;
    if (q) {
      const hay = `${x.nomor_surat} ${x.pihak} ${x.perihal} ${x.keterangan}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function srtExportCsv() {
  const list = srtGetFilteredAgenda();
  if (!list.length) return showToast('Tidak ada data agenda untuk diekspor.', 'warning');
  const q = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const rows = [['No', 'Jenis', 'Tanggal', 'Nomor Surat', 'Asal/Tujuan', 'Perihal', 'Keterangan', 'Pencatat']];
  list.forEach((x, i) => rows.push([i + 1, x.arah, x.tanggal_surat, x.nomor_surat, x.pihak, x.perihal, x.keterangan, x.nama_pencatat]));
  const csv = '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `buku-agenda-surat-${AppState.srtTahun || 'semua'}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- RENDER LISTS ---------- */
function srtRenderPermohonanList() {
  const all = (AppState.srtPermohonan && AppState.srtPermohonan.items) || [];
  const q = String(AppState.srtQ || '').trim().toLowerCase();
  const list = all.filter(x => {
    if (AppState.srtStatus !== 'ALL' && x.status !== AppState.srtStatus) return false;
    if (q && !`${x.nama_siswa} ${x.kelas} ${x.keperluan} ${x.nomor_surat}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada permohonan surat.</div>`;

  return `<div class="space-y-3">${list.map(x => {
    const st = SURAT_STATUS_STYLE[x.status] || SURAT_STATUS_STYLE.MENUNGGU;
    const canPrint = x.nomor_surat && (x.status === 'SIAP' || x.status === 'SELESAI');
    return `<div class="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="space-y-1 min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.cls}">${esc(st.lbl)}</span>
          <span class="text-xs text-slate-500">${esc(srtFmtTglIndo(x.waktu))}</span>
          ${x.nomor_surat ? `<span class="text-xs font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">${esc(x.nomor_surat)}</span>` : ''}
        </div>
        <div class="text-sm font-bold text-slate-900">${esc(SURAT_JENIS_LABEL[x.jenis_surat] || x.jenis_surat)}</div>
        <div class="text-xs text-slate-600">${esc(x.nama_siswa)} · Kelas ${esc(x.kelas)} · Wali: ${esc(x.nama_pengaju)}</div>
        <div class="text-xs text-slate-700">Keperluan: <b>${esc(x.keperluan)}</b></div>
        ${x.catatan_admin ? `<div class="text-xs text-emerald-800 bg-emerald-50 rounded-lg px-2.5 py-1.5 mt-1">Catatan admin: ${esc(x.catatan_admin)}</div>` : ''}
      </div>
      <div class="flex flex-wrap gap-2 flex-shrink-0">
        ${canPrint ? `<button type="button" onclick="srtCetakSurat(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center gap-1.5"><i class="ph-bold ph-printer"></i> Cetak Surat</button>` : ''}
        ${isStaff() ? `<button type="button" onclick="srtOpenProses(${ja(x.id_surat)})" class="px-3 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">Proses</button>` : ''}
      </div>
    </div>`;
  }).join('')}</div>`;
}

function srtRenderAgendaList() {
  const list = srtGetFilteredAgenda();
  if (!list.length) return `<div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada catatan pada buku agenda surat.</div>`;
  const tag = {
    KELUAR: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    UNDANGAN: 'bg-sky-50 text-sky-800 border-sky-200',
    MASUK: 'bg-amber-50 text-amber-800 border-amber-200'
  };
  return `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
    <table class="w-full text-xs text-left">
      <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
        <tr>
          <th class="px-3 py-2.5">Jenis</th>
          <th class="px-3 py-2.5">Tanggal</th>
          <th class="px-3 py-2.5">Nomor Surat</th>
          <th class="px-3 py-2.5">Asal / Tujuan</th>
          <th class="px-3 py-2.5">Perihal</th>
          <th class="px-3 py-2.5 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${list.map(x => `<tr class="hover:bg-slate-50">
          <td class="px-3 py-2.5"><span class="px-2 py-0.5 rounded-full border font-bold ${tag[x.arah] || ''}">${esc(x.arah)}</span></td>
          <td class="px-3 py-2.5 whitespace-nowrap">${esc(srtFmtTglIndo(x.tanggal_surat))}</td>
          <td class="px-3 py-2.5 font-mono font-bold whitespace-nowrap text-slate-900">${esc(x.nomor_surat)}</td>
          <td class="px-3 py-2.5">${esc(x.pihak || '-')}</td>
          <td class="px-3 py-2.5">${esc(x.perihal)}${x.arsip_url ? ` <a href="${esc(safeHref(x.arsip_url))}" target="_blank" rel="noopener" class="text-brand-700 underline ml-1">Arsip</a>` : ''}</td>
          <td class="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
            <button type="button" onclick="srtOpenAgendaModal(${ja(x.id_agenda)})" class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold">Edit</button>
            ${isAdminUser() ? `<button type="button" onclick="srtHapusAgenda(${ja(x.id_agenda)})" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold">Hapus</button>` : ''}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderPersuratanView() {
  srtEnsureState();
  if (!isStaff()) {
    const anak = (AppState.beranda && AppState.beranda.daftar_anak) || [];
    const listHtml = AppState.srtLoading && !AppState.srtPermohonan
      ? `<div class="p-8 text-center text-sm text-slate-500">Memuat riwayat permohonan...</div>`
      : srtRenderPermohonanList();

    return `
      <div class="view-enter space-y-4">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Permohonan Surat</h1>
          <p class="text-xs text-slate-500 mt-0.5">Ajukan surat keterangan sekolah dan cetak langsung setelah disetujui.</p>
        </div>
        <form onsubmit="srtOrtuSubmit(event)" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${anak.length > 1 ? `<div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Untuk Ananda</label>
              <select name="id_siswa" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${anak.map(a => `<option value="${esc(a.id_siswa)}">${esc(a.nama_siswa)} (${esc(a.kelas)})</option>`).join('')}
              </select>
            </div>` : `<input type="hidden" name="id_siswa" value="${esc((anak[0] && anak[0].id_siswa) || '')}" />`}
            <div class="${anak.length > 1 ? '' : 'sm:col-span-2'}">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Surat</label>
              <select name="jenis_surat" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                ${Object.entries(SURAT_JENIS_LABEL).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Keperluan</label>
            <input type="text" name="keperluan" required placeholder="Contoh: Persyaratan pendaftaran PIP / BPJS / Lomba" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan (opsional)</label>
            <input type="text" name="catatan" placeholder="Keterangan lain bila perlu" class="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <button type="submit" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold">Ajukan Permohonan</button>
        </form>
        <div class="space-y-2">
          <h2 class="text-sm font-bold text-slate-800">Riwayat Permohonan</h2>
          ${listHtml}
        </div>
      </div>
    `;
  }

  // Staff: Permohonan + Buku Agenda
  const saran = (AppState.srtAgenda && AppState.srtAgenda.saran) || {};
  const isAg = AppState.srtTab === 'agenda';
  const curYr = new Date().getFullYear();
  const years = [String(curYr), String(curYr - 1), String(curYr - 2), 'ALL'];

  return `
    <div class="view-enter space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Ruang Persuratan</h1>
          <p class="text-xs text-slate-500 mt-0.5">Kelola permohonan surat orang tua, nomor otomatis (<b>422</b> / <b>005</b>), dan buku agenda sekolah.</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="srtLoad(true)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">Segarkan</button>
          ${isAg ? `<button type="button" onclick="srtExportCsv()" class="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">Export CSV</button>
          <button type="button" onclick="srtOpenAgendaModal('')" class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">+ Catat Surat</button>` : ''}
        </div>
      </div>

      ${saran.keluar_nomor ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-emerald-900">Nomor keluar berikutnya: <b class="font-mono">${esc(saran.keluar_nomor)}</b></div>
        <div class="bg-sky-50 border border-sky-200 rounded-xl px-3.5 py-2 text-sky-900">Nomor undangan berikutnya: <b class="font-mono">${esc(saran.undangan_nomor)}</b></div>
      </div>` : ''}

      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div class="flex gap-1.5">
          <button type="button" onclick="srtSwitchTab('permohonan')" class="px-3.5 py-2 rounded-xl text-xs font-bold ${!isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Permohonan Ortu</button>
          <button type="button" onclick="srtSwitchTab('agenda')" class="px-3.5 py-2 rounded-xl text-xs font-bold ${isAg ? 'bg-brand-700 text-white' : 'bg-white border border-slate-200 text-slate-700'}">Buku Agenda Surat</button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          ${isAg ? `
            <select onchange="srtSetTahun(this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              ${years.map(y => `<option value="${y}" ${AppState.srtTahun === y ? 'selected' : ''}>${y === 'ALL' ? 'Semua Tahun' : y}</option>`).join('')}
            </select>
            <select onchange="srtSetArah(this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtArah === 'ALL' ? 'selected' : ''}>Semua Jenis</option>
              <option value="KELUAR" ${AppState.srtArah === 'KELUAR' ? 'selected' : ''}>Surat Keluar (422)</option>
              <option value="UNDANGAN" ${AppState.srtArah === 'UNDANGAN' ? 'selected' : ''}>Undangan (005)</option>
              <option value="MASUK" ${AppState.srtArah === 'MASUK' ? 'selected' : ''}>Surat Masuk</option>
            </select>`
          : `<select onchange="srtSetStatus(this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold">
              <option value="ALL" ${AppState.srtStatus === 'ALL' ? 'selected' : ''}>Semua Status</option>
              ${['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI', 'DITOLAK'].map(st => `<option value="${st}" ${AppState.srtStatus === st ? 'selected' : ''}>${SURAT_STATUS_STYLE[st].lbl}</option>`).join('')}
            </select>`}
        </div>
      </div>

      <input type="search" value="${esc(AppState.srtQ || '')}" oninput="srtCari(this.value)" placeholder="${isAg ? 'Cari nomor surat, asal/tujuan, perihal...' : 'Cari nama siswa, kelas, keperluan, nomor surat...'}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none" />

      <div id="srt-body-wrap">${AppState.srtLoading && !(isAg ? AppState.srtAgenda : AppState.srtPermohonan) ? '<div class="p-8 text-center text-sm text-slate-500">Memuat data persuratan...</div>' : (isAg ? srtRenderAgendaList() : srtRenderPermohonanList())}</div>
    </div>
  `;
}
