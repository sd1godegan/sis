'use strict';

/* ==========================================================================
 *  18. HALAMAN OPERASIONAL GURU & ADMIN (PRESENSI, REKAP, IZIN, BIODATA, AKUN)
 * ======================================================================== */
function renderOperasionalView() {
  const classes = getAvailableClasses();
  const selKelas = kelasTerpilih(AppState.selectedKelasOps, classes) || '1';
  const isAdm = AppState.user && AppState.user.peran === 'admin';
  const b = AppState.beranda || {};
  const pendingIzin = (b.izin || []).filter(x => x.status_verifikasi === 'MENUNGGU').length;
  const koreksiN = AppState.koreksiMenunggu || 0;
  let sub = AppState.guruSubTab || 'menu';
  if (!isAdm && sub === 'akun') sub = 'menu';

  const cards = [
    { id: 'presensi', label: 'Presensi Harian', sub: 'Presensi per tanggal', icon: 'i-check', tone: 'sis-tone-t1', badge: 0 },
    { id: 'rekap',    label: 'Rekap Presensi',  sub: 'Kehadiran bulanan', icon: 'i-chart', tone: 'sis-tone-t2', badge: 0 },
    { id: 'izin',     label: 'Izin Siswa',      sub: pendingIzin ? `${pendingIzin} pengajuan menunggu verifikasi` : 'Verifikasi surat izin wali murid', icon: 'i-send', tone: 'sis-tone-t3', badge: pendingIzin },
    { id: 'biodata',  label: 'Buku Saku Siswa', sub: 'Biodata & kontak ortu', icon: 'i-user', tone: 'sis-tone-t4', badge: 0 },
    { id: 'koreksi',  label: 'Koreksi Data',    sub: koreksiN ? `${koreksiN} usulan koreksi menunggu` : 'Tinjau permintaan perbaikan biodata', icon: 'i-edit', tone: 'sis-tone-t6', badge: koreksiN },
    { id: 'pulang',   label: 'Kabar Pulang',    sub: 'Notifikasi pulang & jemput', icon: 'i-bell', tone: 'sis-tone-t3', badge: 0 },
    ...(isAdm ? [{ id: 'akun', label: 'Akun Pengguna', sub: 'Akun guru, ortu & murid', icon: 'i-shield', tone: 'sis-tone-t5', badge: 0 }] : [])
  ];
  const kelasSelect = classes.length ? `
    <div class="flex items-center shrink-0">
      <select data-tone="emerald" onchange="changeKelasOperasional(this.value)" aria-label="Pilih Kelas Operasional"
        class="px-3.5 h-11 rounded-2xl border border-emerald-200 text-xs font-bold bg-emerald-50 text-emerald-900">
        ${classes.map(k => `<option value="${esc(k)}" ${k === selKelas ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
      </select>
    </div>` : '';

  if (sub === 'menu') {
    const lib = presensiLiburInfo(b.hari_ini);
    const grpHarian = cards.filter(c => ['presensi', 'rekap', 'izin', 'pulang'].includes(c.id));
    const grpData = cards.filter(c => ['biodata', 'koreksi', 'akun'].includes(c.id));
    const renderGrp = (title, items) => items.length ? `
      <div>
        <div class="sis-sec-lbl">${esc(title)}</div>
        <div class="sis-list-card">
          ${items.map(c => `
            <button type="button" onclick="switchTab('operasional', { guruSubTab: '${c.id}' })" class="sis-list-row">
              <span class="w-10 h-10 rounded-xl ${c.tone} flex items-center justify-center shrink-0">${sisIcon(c.icon, 20)}</span>
              <span class="flex-1 min-w-0">
                <span class="block text-sm font-bold text-slate-900 truncate">${esc(c.label)}</span>
                <span class="block text-xs text-slate-500 truncate">${esc(c.sub)}</span>
              </span>
              ${c.badge > 0 ? `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full bg-amber-400 text-amber-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">${c.badge > 99 ? '99+' : c.badge}</span>` : ''}
              <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
            </button>
          `).join('')}
        </div>
      </div>` : '';
    return `
      <div class="max-w-3xl mx-auto space-y-4 view-enter">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold text-slate-900">Kelas & Kesiswaan</h2>
            <p class="text-xs text-slate-500">Kelola data dan presensi Kelas ${esc(selKelas)}.</p>
          </div>
          ${kelasSelect}
        </div>
        ${lib.isLibur ? `
          <div class="rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 flex items-center gap-2 text-xs text-brand-900">
            <i class="ph-fill ph-calendar-blank text-brand-700 text-base shrink-0"></i>
            <span class="font-bold truncate">${esc(lib.nama || `Libur (${namaHariIni(b.hari_ini)})`)}</span>
          </div>` : ''}
        <div class="space-y-4">
          ${renderGrp('Kehadiran & Harian', grpHarian)}
          ${renderGrp('Data & Akun', grpData)}
        </div>
      </div>`;
  }

  const activeMeta = cards.find(c => c.id === sub) || cards[0];
  return `
    <div class="space-y-4 view-enter">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button type="button" onclick="switchTab('operasional', { guruSubTab: 'menu' })" aria-label="Kembali ke Kelas" class="sis-back-btn shrink-0">
            ${sisIcon('i-back', 20)}
          </button>
          <div class="min-w-0">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 truncate">${esc(activeMeta.label)}</h2>
            <p class="text-xs text-slate-500 truncate">${sub === 'akun' ? 'Semua Akun Sekolah' : (['presensi', 'rekap', 'izin', 'biodata', 'pulang'].includes(sub) ? esc(activeMeta.sub) : 'Kelas ' + esc(selKelas))}</p>
          </div>
        </div>
        ${['presensi', 'rekap', 'izin', 'biodata', 'pulang'].includes(sub) ? kelasSelect : (sub === 'akun' && isAdm ? `<button type="button" onclick="openFormUserModal()" class="px-3.5 h-10 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shrink-0 inline-flex items-center gap-1">+ Akun</button>` : '')}
      </div>

      ${sub === 'presensi' ? renderPresensiPanel() : ''}
      ${sub === 'rekap'    ? renderRekapPresensiPanel() : ''}
      ${sub === 'izin'     ? renderVerifikasiIzinPanel() : ''}
      ${sub === 'biodata'  ? renderBiodataSiswaPanel() : ''}
      ${sub === 'koreksi'  ? renderKoreksiPanel() : ''}
      ${sub === 'pulang'   ? renderKabarPulangPanel() : ''}
      ${sub === 'akun'     ? renderManajemenAkunPanel() : ''}
    </div>
  `;
}

function changeKelasOperasional(k) {
  AppState.selectedKelasOps = k;
  if (AppState.siswaData && String(AppState.siswaData.kelas || '') !== String(k)) {
    AppState.siswaData = null;
  }
  renderApp();
  if (AppState.guruSubTab === 'presensi') loadPresensi(false);
  else if (AppState.guruSubTab === 'rekap') loadRekapPresensi(false);
  else if (AppState.guruSubTab === 'biodata') loadDaftarSiswa(false, k);
  else if (AppState.guruSubTab === 'pulang') { _kpState.selectedIds.clear(); _kpEnsureSiswa(k); }
}

function presensiLiburInfo(tglOpt) {
  const tgl = String(tglOpt || AppState.presensiTanggal || '');
  const b = AppState.beranda || {};
  const h = namaHariIni(tgl);
  const isWeekend = h === 'Sabtu' || h === 'Minggu';
  let nama = '';
  if (tgl && b.hari_ini && tgl === b.hari_ini && String(b.libur_hari_ini || '').trim()) {
    nama = String(b.libur_hari_ini).trim();
  } else if (tgl) {
    const pools = [(AppState.agendaData && AppState.agendaData.items) || [], b.agenda_terdekat || []];
    for (const list of pools) {
      const hit = list.find(a => a && a.kategori === 'Libur' && a.tanggal_mulai && a.tanggal_selesai && a.tanggal_mulai <= tgl && a.tanggal_selesai >= tgl);
      if (hit) { nama = hit.judul || 'Libur Sekolah'; break; }
    }
  }
  return { isLibur: isWeekend || !!nama, nama, isWeekend };
}
function presensiLibur() {
  return presensiLiburInfo(AppState.presensiTanggal).isLibur;
}
function renderPresensiPanel() {
  const p = AppState.presensiData;
  const siswa = (p && p.siswa) || [];
  const bolehSimpan = p ? p.boleh_simpan : true;
  const lib = presensiLiburInfo(AppState.presensiTanggal);
  const belum = presensiBelumDiisi();
  const terisi = Math.max(0, siswa.length - belum);

  if (lib.isLibur) {
    return `
      <div class="space-y-3 sis-safe-pb">
        <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-2.5">
          <input type="date" value="${esc(AppState.presensiTanggal)}"
            onchange="AppState.presensiTanggal=this.value; loadPresensi(false)"
            class="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold" />
        </div>
        <div class="rounded-3xl border border-brand-200 bg-brand-50 px-5 py-8 text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white text-brand-700 border border-brand-200 mb-3">${sisIcon('i-cal', 24)}</div>
          <div class="text-base font-extrabold text-brand-900">${esc(lib.nama || 'Hari libur sekolah')}</div>
          <div class="text-xs text-brand-800 mt-1 max-w-xs mx-auto">${lib.nama ? `Sesuai agenda sekolah, tanggal ini tidak ada kegiatan belajar mengajar dan presensi tidak diisi.` : `${esc(namaHariIni(AppState.presensiTanggal))} bukan hari sekolah, presensi tidak diisi. Pilih tanggal Senin–Jumat.`}</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2.5">
          <input type="date" value="${esc(AppState.presensiTanggal)}"
            onchange="AppState.presensiTanggal=this.value; loadPresensi(false)"
            class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold min-w-0" />
          ${bolehSimpan && siswa.length ? `
            <button type="button" onclick="setSemuaHadir()"
              class="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold shrink-0">
              Hadir Semua
            </button>
          ` : ''}
        </div>
        ${p && p.pencatat_terakhir ? `<div class="text-[11px] text-slate-500">Terakhir dicatat: <strong>${esc(p.pencatat_terakhir)}</strong></div>` : ''}
        ${siswa.length && bolehSimpan ? (belum ? `<div class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2"><strong>${belum} siswa belum diisi.</strong> Tekan <strong>Hadir Semua</strong> lalu ubah yang tidak hadir.</div>` : `<div class="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">Semua siswa sudah terisi. Tekan <strong>Simpan Presensi</strong> di bawah.</div>`) : ''}
      </div>

      ${siswa.length ? `
        <div class="sis-list-card">
          ${siswa.map(sw => {
            const draft = AppState.presensiDraft[sw.id_siswa] || { status: sw.status || '', keterangan: sw.keterangan || '' };
            const showNote = ['S', 'I', 'A'].includes(draft.status) || String(draft.keterangan || '').trim().length > 0;
            return `
              <div class="px-4 py-3 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs sm:text-sm font-bold text-slate-900">
                      <span class="text-slate-400 font-semibold mr-1.5 sis-tabnum">${esc(sw.no_absen)}.</span>${esc(sw.nama_siswa)}
                    </div>
                    ${sw.status ? `<div class="text-[11px] text-slate-400">Tersimpan: ${esc(PRESENSI_META[sw.status]?.label || sw.status)} ${sw.waktu ? `(${esc(sw.waktu)})` : ''}</div>` : ''}
                  </div>
                  <div class="grid grid-cols-4 gap-1.5 sm:flex shrink-0">
                    ${['H', 'S', 'I', 'A'].map(kode => {
                      const meta = PRESENSI_META[kode];
                      const isSel = draft.status === kode;
                      return `
                        <button type="button" ${bolehSimpan ? '' : 'disabled'}
                          onclick="setDraftPresensi(${ja(sw.id_siswa)}, '${kode}')"
                          class="h-10 sm:h-9 sm:w-10 rounded-xl text-sm sm:text-xs font-extrabold border transition ${isSel ? meta.active : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
                          ${kode}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
                ${showNote ? `
                  <input type="text" placeholder="Catatan (${draft.status === 'S' ? 'sakit' : draft.status === 'I' ? 'izin' : 'keterangan'})..." value="${esc(draft.keterangan)}" ${bolehSimpan ? '' : 'disabled'}
                    onchange="setDraftKetPresensi(${ja(sw.id_siswa)}, this.value)"
                    class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs" />
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">
          ${p ? 'Tidak ada data siswa aktif pada kelas ini.' : 'Memuat daftar siswa kelas...'}
        </div>
      `}

      ${bolehSimpan && siswa.length ? `
        <div class="sis-sticky-save">
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 sis-tabnum">${terisi}/${siswa.length} terisi</div>
            <div class="text-[11px] text-slate-500 truncate">${belum ? `${belum} siswa lagi` : 'Siap disimpan'}</div>
          </div>
          <button type="button" id="btn-save-presensi" onclick="submitPresensi()" ${belum ? 'disabled' : ''}
            class="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed shrink-0">
            Simpan Presensi
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function presensiBelumDiisi() {
  const siswa = (AppState.presensiData && AppState.presensiData.siswa) || [];
  return siswa.filter(sw => !(AppState.presensiDraft[sw.id_siswa] && AppState.presensiDraft[sw.id_siswa].status)).length;
}

function setDraftPresensi(sid, status) {
  if (!AppState.presensiDraft[sid]) AppState.presensiDraft[sid] = { status: '', keterangan: '' };
  AppState.presensiDraft[sid].status = status;
  renderApp();
}

function setDraftKetPresensi(sid, ket) {
  if (!AppState.presensiDraft[sid]) AppState.presensiDraft[sid] = { status: '', keterangan: '' };
  AppState.presensiDraft[sid].keterangan = ket;
}

function setSemuaHadir() {
  const siswa = (AppState.presensiData && AppState.presensiData.siswa) || [];
  siswa.forEach(sw => {
    if (!AppState.presensiDraft[sw.id_siswa]) AppState.presensiDraft[sw.id_siswa] = { status: 'H', keterangan: '' };
    else if (!AppState.presensiDraft[sw.id_siswa].status) AppState.presensiDraft[sw.id_siswa].status = 'H';
  });
  renderApp();
}

async function submitPresensi() {
  const p = AppState.presensiData;
  if (!p || !p.siswa) return;
  if (presensiBelumDiisi()) { showToast(presensiBelumDiisi() + ' siswa belum diisi.', 'warning'); return; }
  const btn = document.getElementById('btn-save-presensi');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
  const items = p.siswa.map(sw => {
    const d = AppState.presensiDraft[sw.id_siswa] || { status: '', keterangan: '' };
    return { id_siswa: sw.id_siswa, status: d.status, keterangan: d.keterangan || '' };
  });
  const res = await ApiClient.post('simpan_presensi', {
    kelas: p.kelas,
    tanggal: p.tanggal,
    items,
    wajib_lengkap: true
  });
  if (res && res.ok) {
    showToast(`Presensi tersimpan (${res.ditambah} baru, ${res.diubah} diperbarui).`, 'success');
    await loadPresensi(false);
    refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal menyimpan presensi.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Presensi'; }
  }
}

function persenHadir(sw) {
  const t = (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0);
  return t ? Math.round((+sw.H || 0) / t * 100) : null;
}
/* ---- Pembuat berkas .xlsx minimal (tanpa pustaka; dibuat di perangkat, tanpa kuota server) ---- */
const Xlsx = {
  _crcT: null,
  crc32(b) {
    if (!this._crcT) { this._crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this._crcT[n] = c >>> 0; } }
    let c = 0xFFFFFFFF;
    for (let i = 0; i < b.length; i++) c = this._crcT[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  },
  zip(files) {   // penyimpanan tanpa kompresi
    const enc = new TextEncoder(); const parts = []; const cen = []; let off = 0;
    const u16 = (v) => [v & 255, (v >> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach(f => {
      const name = enc.encode(f.name), data = enc.encode(f.data), crc = this.crc32(data);
      const head = new Uint8Array([0x50, 0x4B, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)]);
      parts.push(head, name, data);
      cen.push(new Uint8Array([0x50, 0x4B, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), name);
      off += head.length + name.length + data.length;
    });
    let cs = 0; cen.forEach(c => { cs += c.length; });
    const end = new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), 0, 0]);
    return new Blob([...parts, ...cen, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  },
  colName(i) { let n = ''; i++; while (i > 0) { const m = (i - 1) % 26; n = String.fromCharCode(65 + m) + n; i = Math.floor((i - 1) / 26); } return n; },
  x(v) { return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); },
  /** rows: array of arrays; sel: angka → numerik; objek {t:'b'} → tebal. widths: lebar kolom. */
  build(rows, widths, sheetName) {
    const sd = rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((c, ci) => {
      if (c === null || c === undefined || c === '') return '';
      const ref = this.colName(ci) + (ri + 1);
      const bold = c && typeof c === 'object' && c.b; const v = c && typeof c === 'object' ? c.v : c;
      if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${bold ? ' s="1"' : ''}><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"${bold ? ' s="1"' : ''}><is><t xml:space="preserve">${this.x(v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    const cols = (widths || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
    const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    return this.zip([
      { name: '[Content_Types].xml', data: head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: head + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${this.x(String(sheetName || 'Sheet1').replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: head + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
      { name: 'xl/worksheets/sheet1.xml', data: head + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cols ? '<cols>' + cols + '</cols>' : ''}<sheetData>${sd}</sheetData></worksheet>` }
    ]);
  },
  save(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
};

function namaBulanId(ym) {
  const b = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '')); return m ? `${b[+m[2] - 1] || m[2]} ${m[1]}` : String(ym || '');
}
function persenHadirRekap(sw) {
  if (sw.persen_hadir !== undefined && sw.persen_hadir !== null) return sw.persen_hadir;
  const t = (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0);
  return t ? Math.round((+sw.H || 0) / t * 1000) / 10 : null;
}
/** Unduh rekap bulan ini sebagai Excel (.xlsx), dibuat di perangkat. */
function unduhRekapXlsx() {
  const r = AppState.rekapData;
  if (!r || !(r.siswa || []).length) { showToast('Belum ada data untuk diunduh.', 'error'); return; }
  const rows = [
    [{ v: `Rekap Kehadiran Siswa — ${r.sekolah || ''}`, b: 1 }],
    [`Kelas ${r.kelas}`, namaBulanId(r.bulan)],
    [`Wali kelas: ${r.wali_kelas || '-'}`, `Hari efektif tercatat: ${r.hari_tercatat || 0}`],
    [],
    ['No', 'Nama Siswa', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Jumlah', 'Persen Hadir (%)'].map(v => ({ v, b: 1 }))
  ];
  r.siswa.forEach(sw => {
    const p = persenHadirRekap(sw);
    rows.push([+sw.no_absen || sw.no_absen, sw.nama_siswa, +sw.H || 0, +sw.S || 0, +sw.I || 0, +sw.A || 0,
      (+sw.H || 0) + (+sw.S || 0) + (+sw.I || 0) + (+sw.A || 0), p === null ? '' : p]);
  });
  Xlsx.save(Xlsx.build(rows, [6, 34, 9, 9, 9, 9, 9, 16], 'Kelas ' + r.kelas), `Rekap Presensi Kelas ${r.kelas} ${r.bulan}.xlsx`);
}
/** Cetak rekap (kop + tabel) lewat dialog cetak bawaan peramban. */
function cetakRekap() {
  const r = AppState.rekapData;
  if (!r || !(r.siswa || []).length) { showToast('Belum ada data untuk dicetak.', 'error'); return; }
  const old = document.getElementById('print-sheet'); if (old) old.remove();
  const d = document.createElement('div');
  d.id = 'print-sheet';
  d.innerHTML = `<div style="text-align:center;margin-bottom:10px"><div style="font-size:15px;font-weight:700">REKAP KEHADIRAN SISWA</div><div style="font-size:13px">${esc(r.sekolah || '')}</div><div style="font-size:12px">Kelas ${esc(r.kelas)} · ${esc(namaBulanId(r.bulan))}</div></div>
    <table><thead><tr><th>No</th><th style="text-align:left">Nama Siswa</th><th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>
    ${r.siswa.map(sw => { const p = persenHadirRekap(sw); return `<tr><td>${esc(sw.no_absen)}</td><td style="text-align:left">${esc(sw.nama_siswa)}</td><td>${sw.H}</td><td>${sw.S}</td><td>${sw.I}</td><td>${sw.A}</td><td>${p === null ? '-' : p}</td></tr>`; }).join('')}
    </tbody></table>
    <div style="margin-top:8px;font-size:11px">Hari efektif tercatat: ${esc(r.hari_tercatat || 0)}. H=Hadir, S=Sakit, I=Izin, A=Alpa.</div>
    <div style="margin-top:36px;display:flex;justify-content:flex-end;font-size:12px"><div style="text-align:center;min-width:180px">Wali Kelas<br><br><br><br><u>${esc(r.wali_kelas || '................................')}</u></div></div>`;
  document.body.appendChild(d);
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); d.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { window.print(); setTimeout(() => { if (document.getElementById('print-sheet')) done(); }, 1500); }, 60);
}
function renderRekapPresensiPanel() {
  const r = AppState.rekapData;
  const list = (r && r.siswa) || [];
  const cntCls = (val, activeCls) => Number(val) > 0 ? activeCls : 'text-slate-300 font-normal';
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <input type="month" value="${esc(AppState.rekapBulan)}"
            onchange="AppState.rekapBulan=this.value; loadRekapPresensi(false)"
            class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold min-w-0" />
          ${list.length ? `
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" onclick="unduhRekapXlsx()" class="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1"><i class="ph-bold ph-file-xls"></i><span>Excel</span></button>
              <button type="button" onclick="cetakRekap()" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1"><i class="ph-bold ph-printer"></i><span>Cetak</span></button>
            </div>
          ` : ''}
        </div>
        ${list.length ? `
          <div class="overflow-x-auto -mx-1 px-1">
            <table class="w-full text-left border-collapse text-xs sis-tabnum">
              <thead>
                <tr class="border-b border-slate-200 text-slate-500">
                  <th class="py-2 pr-2 w-7">No</th>
                  <th class="py-2 pr-2">Nama Siswa</th>
                  <th class="py-2 px-1.5 text-center text-emerald-700">H</th>
                  <th class="py-2 px-1.5 text-center text-amber-700">S</th>
                  <th class="py-2 px-1.5 text-center text-sky-700">I</th>
                  <th class="py-2 px-1.5 text-center text-rose-700">A</th>
                  <th class="py-2 pl-1.5 text-center">%</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${list.map(sw => {
                  const pct = persenHadirRekap(sw);
                  return `
                  <tr>
                    <td class="py-2.5 pr-2 text-slate-400">${esc(sw.no_absen)}</td>
                    <td class="py-2.5 pr-2 font-semibold text-slate-800">${esc(sw.nama_siswa)}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.H, 'text-emerald-700')}">${sw.H}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.S, 'text-amber-700')}">${sw.S}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.I, 'text-sky-700')}">${sw.I}</td>
                    <td class="py-2.5 px-1.5 text-center font-bold ${cntCls(sw.A, 'text-rose-700')}">${sw.A}</td>
                    <td class="py-2.5 pl-1.5 text-center font-bold ${pct === null ? 'text-slate-300' : pct < 80 ? 'text-rose-700' : 'text-slate-700'}">${pct === null ? '-' : Math.round(pct) + '%'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : Skel.list(2)}
      </div>
    </div>
  `;
}

function renderVerifikasiIzinPanel() {
  const allIzin = (AppState.beranda && AppState.beranda.izin) || [];
  const menungguN = allIzin.filter(i => i.status_verifikasi === 'MENUNGGU').length;
  const filtered = AppState.izinFilter === 'SEMUA'
    ? allIzin
    : allIzin.filter(i => i.status_verifikasi === 'MENUNGGU');

  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div class="sis-seg w-full sm:w-auto">
          <button type="button" class="${AppState.izinFilter !== 'SEMUA' ? 'is-active' : ''}" onclick="AppState.izinFilter='MENUNGGU'; renderApp()">
            Menunggu (${menungguN})
          </button>
          <button type="button" class="${AppState.izinFilter === 'SEMUA' ? 'is-active' : ''}" onclick="AppState.izinFilter='SEMUA'; renderApp()">
            Semua Riwayat (${allIzin.length})
          </button>
        </div>
        <button type="button" onclick="openKirimPesanWaliModal()"
          class="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0">
          <i class="ph-bold ph-paper-plane-tilt"></i><span>Kirim Pesan ke Wali</span>
        </button>
      </div>

      ${filtered.length ? `
        <div class="sis-list-card">
          ${filtered.map(iz => {
            const st = STATUS_IZIN_META[iz.status_verifikasi] || STATUS_IZIN_META.MENUNGGU;
            const hasProof = !!safeHref(iz.bukti_url);
            const isWait = iz.status_verifikasi === 'MENUNGGU';
            return `
              <div class="px-4 py-3.5 border-b border-slate-100 last:border-b-0 space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-slate-900 truncate">${esc(iz.nama_siswa)}</div>
                    <div class="text-[11px] text-slate-500">Kls ${esc(iz.kelas)} • ${esc(formatTanggalId(iz.tanggal_izin))}</div>
                  </div>
                  <span class="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.cls}">${esc(st.label)}</span>
                </div>
                <p class="text-xs text-slate-700">
                  <strong class="text-brand-800">[${esc(iz.jenis_izin)}]</strong> ${esc(iz.keterangan)}
                </p>
                ${(hasProof || isWait) ? `
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    ${hasProof ? `
                      <button type="button" onclick="openLightboxModal(${ja(safeHref(iz.bukti_url))}, ${ja('Bukti Izin ' + iz.nama_siswa)}, '')"
                        class="text-xs font-semibold text-brand-700 hover:underline">Lihat Bukti</button>
                    ` : `<span></span>`}
                    ${isWait ? `
                      <div class="flex gap-2">
                        <button type="button" onclick="prosesVerifikasiIzin(${ja(iz.id_izin)}, 'DITOLAK')"
                          class="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold">
                          Tolak
                        </button>
                        <button type="button" onclick="prosesVerifikasiIzin(${ja(iz.id_izin)}, 'DITERIMA')"
                          class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                          Terima &amp; Sinkron
                        </button>
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      ` : `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Tidak ada pengajuan izin pada kategori ini.</div>`}
    </div>
  `;
}

const _izinVerifBusy = new Set();
async function prosesVerifikasiIzin(idIzin, status) {
  const key = String(idIzin || '');
  if (_izinVerifBusy.has(key)) return;
  _izinVerifBusy.add(key);
  let res;
  try {
    res = await ApiClient.post('verifikasi_izin', { id_izin: idIzin, status, catatan_guru: '' });
  } finally {
    _izinVerifBusy.delete(key);
  }
  if (res && res.ok) {
    showToast(`Pengajuan izin ${status === 'DITERIMA' ? 'diterima & disinkronkan ke presensi' : 'ditolak'}.`, 'success');
    await refreshBeranda(true);
  } else {
    showToast((res && res.message) || 'Gagal memverifikasi izin.', 'error');
  }
}

async function openKirimPesanWaliModal(kelasOpt = null) {
  const classes = getAvailableClasses();
  const selKelas = kelasTerpilih(kelasOpt || AppState.selectedKelasOps, classes) || '1';
  AppState.selectedKelasOps = selKelas;
  if (!AppState.siswaData || String(AppState.siswaData.kelas || '') !== String(selKelas)) {
    await loadDaftarSiswa(true, selKelas);
  }
  const list = (AppState.siswaData && String(AppState.siswaData.kelas || '') === String(selKelas) && Array.isArray(AppState.siswaData.siswa))
    ? AppState.siswaData.siswa : [];
  const kelasField = classes.length > 1 ? `
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Kelas</label>
          <select id="pw-kelas-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white font-semibold">
            ${classes.map(k => `<option value="${esc(k)}" ${String(k) === String(selKelas) ? 'selected' : ''}>Kelas ${esc(k)}</option>`).join('')}
          </select>
        </div>` : '';
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">Kirim Pesan / Notifikasi ke Wali Murid</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-pesan-wali" class="mt-4 space-y-3.5">
        ${kelasField}
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pilih Siswa (Kelas ${esc(selKelas)})</label>
          <select id="pw-siswa-select" name="id_siswa" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            ${list.length
              ? list.map(sw => `<option value="${esc(sw.id_siswa)}">${esc(sw.no_absen)}. ${esc(sw.nama_siswa)} (Kls ${esc(sw.kelas)})</option>`).join('')
              : `<option value="">Memuat / tidak ada siswa…</option>`}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Template Pesan Cepat</label>
          <select id="pw-tpl-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
            <option value="">— Pilih template (atau tulis sendiri) —</option>
            <option value="belajar">Informasi Perkembangan Belajar</option>
            <option value="tugas">Pengingat Tugas / PR</option>
            <option value="kehadiran">Konfirmasi Kehadiran &amp; Kedisiplinan</option>
            <option value="undangan">Undangan Komunikasi Orang Tua</option>
            <option value="jemput">Konfirmasi Penjemputan</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Pesan</label>
          <input type="text" id="pw-judul-input" name="judul" required minlength="2" maxlength="120" placeholder="Contoh: Informasi Perkembangan Belajar"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Isi Pesan</label>
          <textarea id="pw-pesan-input" name="pesan" rows="3" required minlength="3" maxlength="400" placeholder="Tulis pesan untuk wali murid..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"></textarea>
        </div>
        <div class="grid grid-cols-2 sm:flex sm:justify-end gap-2 pt-2">
          <button type="button" onclick="closeModal()" class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-send-pw" class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Kirim Notifikasi</button>
        </div>
      </form>
    </div>
  `);

  const PW_TEMPLATES = {
    belajar:   { judul: 'Informasi Perkembangan Belajar', pesan: 'Mohon perhatian Bapak/Ibu wali murid terkait perkembangan belajar ananda di kelas minggu ini. Mari kita dampingi bersama di rumah.' },
    tugas:     { judul: 'Pengingat Tugas / PR', pesan: 'Mengingatkan bahwa ananda memiliki tugas yang perlu diselesaikan di rumah dan dikumpulkan pada pertemuan berikutnya. Terima kasih.' },
    kehadiran: { judul: 'Konfirmasi Kehadiran & Kedisiplinan', pesan: 'Mohon konfirmasi kehadiran atau hal terkait kedisiplinan ananda hari ini. Bapak/Ibu dapat membalas atau menghubungi wali kelas.' },
    undangan:  { judul: 'Undangan Komunikasi Orang Tua', pesan: 'Kami mengundang Bapak/Ibu untuk berdiskusi singkat mengenai perkembangan ananda di sekolah sesuai waktu yang disepakati bersama.' },
    jemput:    { judul: 'Konfirmasi Penjemputan', pesan: 'Mohon konfirmasi rencana penjemputan ananda hari ini. Ananda saat ini berada dalam pengawasan guru di sekolah.' }
  };
  const pwTplEl = document.getElementById('pw-tpl-select');
  if (pwTplEl) {
    pwTplEl.onchange = () => {
      const t = PW_TEMPLATES[pwTplEl.value];
      if (!t) return;
      const j = document.getElementById('pw-judul-input');
      const p = document.getElementById('pw-pesan-input');
      if (j) j.value = t.judul;
      if (p) p.value = t.pesan;
    };
  }
  const pwKelasEl = document.getElementById('pw-kelas-select');
  if (pwKelasEl) {
    pwKelasEl.onchange = async () => {
      const k = pwKelasEl.value;
      AppState.selectedKelasOps = k;
      const selEl = document.getElementById('pw-siswa-select');
      const lblEl = selEl ? selEl.previousElementSibling : null;
      if (lblEl) lblEl.textContent = `Pilih Siswa (Kelas ${k})`;
      if (selEl) { selEl.disabled = true; selEl.innerHTML = '<option value="">Memuat daftar siswa…</option>'; }
      const res = await loadDaftarSiswa(true, k);
      const nextList = (res && res.ok && Array.isArray(res.siswa)) ? res.siswa : ((AppState.siswaData && String(AppState.siswaData.kelas || '') === String(k) && Array.isArray(AppState.siswaData.siswa)) ? AppState.siswaData.siswa : []);
      if (selEl) {
        selEl.innerHTML = nextList.length
          ? nextList.map(sw => `<option value="${esc(sw.id_siswa)}">${esc(sw.no_absen)}. ${esc(sw.nama_siswa)} (Kls ${esc(sw.kelas)})</option>`).join('')
          : '<option value="">Tidak ada siswa di kelas ini</option>';
        selEl.disabled = false;
      }
      renderApp();
    };
  }

  document.getElementById('form-pesan-wali').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-send-pw');
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('kirim_pesan_siswa', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Notifikasi berhasil dikirim ke orang tua siswa.', 'success');
    } else {
      showToast((res && res.message) || 'Gagal mengirim pesan.', 'error');
      btn.disabled = false;
      btn.textContent = 'Kirim Notifikasi';
    }
  };
}

function siswaListHtml() {
  const data = AppState.siswaData;
  const list = (data && data.siswa) || [];
  const q = String(AppState.siswaSearch || '').trim().toLowerCase();
  const filtered = q ? list.filter(s => `${s.nama_siswa} ${s.nisn} ${s.nama_wali}`.toLowerCase().includes(q)) : list;
  if (!filtered.length) {
    return data ? `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Data siswa tidak ditemukan.</div>` : Skel.list(3);
  }
  return `
    <div class="sis-list-card">
      ${filtered.map(sw => {
        const wa = safeHref(sw.wa_link);
        const isFull = Number(sw.kelengkapan) >= 100;
        return `
          <div class="sis-list-row" role="button" tabindex="0" onclick="openEditKontakSiswaModal(${ja(sw.id_siswa)})">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 min-w-0">
                <div class="text-sm font-bold text-slate-900 truncate"><span class="text-slate-400 font-semibold mr-1 sis-tabnum">${esc(sw.no_absen)}.</span>${esc(sw.nama_siswa)}</div>
                ${isFull
                  ? `<i class="ph-fill ph-check-circle text-emerald-500 text-sm shrink-0" title="Lengkap 100%"></i>`
                  : `<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0 sis-tabnum">${sw.kelengkapan}%</span>`}
              </div>
              <div class="text-[11px] text-slate-500 truncate">NISN: ${esc(sw.nisn || '-')} • Wali: ${esc(sw.nama_wali || '-')}</div>
              ${sw.alergi_penyakit ? `<div class="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-800 max-w-full truncate">⚠ ${esc(sw.alergi_penyakit)}</div>` : ''}
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              ${wa ? `
                <a href="${esc(wa)}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" aria-label="Chat WhatsApp Wali"
                  class="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <i class="ph-fill ph-whatsapp-logo text-base"></i>
                </a>
              ` : ''}
              <i class="ph-bold ph-caret-right text-slate-400 text-sm shrink-0" aria-hidden="true"></i>
            </div>
          </div>`;
      }).join('')}
    </div>`;
}
function siswaCariInput(val) {
  AppState.siswaSearch = val;
  const el = document.getElementById('sis-siswa-list-wrap');
  if (el) el.innerHTML = siswaListHtml();
  else renderApp();
}
function renderBiodataSiswaPanel() {
  const data = AppState.siswaData;
  const rk = data && data.ringkasan;
  const pct = rk && rk.total ? Math.round((rk.lengkap / rk.total) * 100) : 0;
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
        ${rk ? `
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-600">Biodata lengkap</span>
              <strong class="text-slate-900 sis-tabnum">${rk.lengkap} / ${rk.total} siswa</strong>
            </div>
            <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div class="h-full rounded-full bg-emerald-500 transition-all" style="width:${pct}%"></div>
            </div>
          </div>
        ` : ''}
        <input type="search" value="${esc(AppState.siswaSearch)}" oninput="sisDebounce('siswa', () => siswaCariInput(this.value), 200)"
          placeholder="Cari nama siswa / NISN / wali..."
          class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs outline-none" />
      </div>
      <div id="sis-siswa-list-wrap">${siswaListHtml()}</div>
    </div>
  `;
}

function openEditKontakSiswaModal(sid) {
  const sw = (AppState.siswaData && AppState.siswaData.siswa || []).find(x => x.id_siswa === sid);
  if (!sw) return;
  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h3 class="text-base font-bold text-slate-900">Biodata & Kontak Darurat</h3>
          <p class="text-xs text-slate-500">${esc(sw.nama_siswa)} (Kelas ${esc(sw.kelas)})</p>
        </div>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-kontak-siswa" class="mt-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">NISN (10 Digit)</label>
            <input type="text" name="nisn" maxlength="10" value="${esc(sw.nisn)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Lahir</label>
            <input type="date" name="tanggal_lahir" value="${esc(sw.tanggal_lahir)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Wali Utama</label>
            <input type="text" name="nama_wali" value="${esc(sw.nama_wali)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">No. WhatsApp Wali</label>
            <input type="tel" name="no_hp_wali" value="${esc(sw.no_hp_wali)}" placeholder="08..." class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Alamat Domisili</label>
          <input type="text" name="alamat" value="${esc(sw.alamat)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kontak Darurat (Nama)</label>
            <input type="text" name="darurat_nama" value="${esc(sw.darurat_nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">No. HP Darurat</label>
            <input type="tel" name="darurat_hp" value="${esc(sw.darurat_hp)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Riwayat Alergi / Catatan Medis</label>
          <input type="text" name="alergi_penyakit" value="${esc(sw.alergi_penyakit)}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-save-kontak" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Biodata</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-kontak-siswa').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-kontak');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const payload = Object.assign({ id_siswa: sid }, sw, Object.fromEntries(fd.entries()));
    const res = await ApiClient.post('simpan_kontak', payload);
    if (res && res.ok) {
      closeModal();
      showToast('Biodata siswa berhasil diperbarui.', 'success');
      await loadDaftarSiswa(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan biodata.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Biodata';
    }
  };
}

function usersListHtml() {
  const data = AppState.usersData;
  const list = (data && data.users) || [];
  const roleF = String(AppState.usersRoleFilter || 'ALL').toLowerCase();
  const q = String(AppState.usersSearch || '').trim().toLowerCase();
  const byRole = roleF === 'all' ? list : list.filter(u => String(u.peran || '').toLowerCase() === roleF);
  const filtered = q ? byRole.filter(u => `${u.nama_tampilan} ${u.username} ${u.kelas || ''} ${u.peran}`.toLowerCase().includes(q)) : byRole;
  if (!filtered.length) {
    return data ? `<div class="bg-white rounded-3xl border border-slate-200 p-8 text-center text-xs text-slate-500">Akun tidak ditemukan.</div>` : Skel.list(3);
  }
  const lim = Math.max(20, Number(AppState.usersLimit) || 20);
  const shown = filtered.slice(0, lim);
  const rem = filtered.length - shown.length;
  const isAdm = AppState.user && AppState.user.peran === 'admin';
  const roleCls = r => {
    const k = String(r || '').toLowerCase();
    return ['admin', 'guru', 'ortu', 'siswa'].includes(k) ? `sis-role-${k}` : 'bg-slate-100 text-slate-700';
  };
  return `
    <div class="text-[11px] text-slate-500 px-1">Menampilkan <b class="sis-tabnum">${shown.length}</b> dari <b class="sis-tabnum">${filtered.length}</b> akun</div>
    <div class="sis-list-card overflow-visible">
      ${shown.map((u, idx) => {
        const menuId = `akun-kb-${idx}`;
        return `
          <div class="px-4 py-3 border-b border-slate-100 last:border-b-0 flex items-center justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs sm:text-sm font-bold text-slate-900 break-words">${esc(u.nama_tampilan)}</span>
                <span class="sis-role-pill ${roleCls(u.peran)}">${esc(u.peran)}</span>
              </div>
              <div class="text-[11px] text-slate-500 truncate mt-0.5">
                @${esc(u.username)}${u.kelas ? ` • ${String(u.kelas).toUpperCase() === 'ALL' ? 'Semua kelas' : 'Kls ' + esc(u.kelas)}` : ''}
              </div>
            </div>
            ${isAdm ? `
              <div class="sis-kebab-wrap shrink-0">
                <button type="button" class="sis-kebab-btn" aria-label="Menu akun ${esc(u.nama_tampilan)}"
                  onclick="event.stopPropagation();document.querySelectorAll('.sis-kebab-pop').forEach(p=>{if(p.id!=='${menuId}')p.hidden=true});const m=document.getElementById('${menuId}');if(m)m.hidden=!m.hidden">
                  <i class="ph-bold ph-dots-three-vertical"></i>
                </button>
                <div id="${menuId}" class="sis-kebab-pop" hidden>
                  <button type="button" onclick="event.stopPropagation();document.getElementById('${menuId}').hidden=true;openFormUserModal(${ja(u.id_user)})">
                    <i class="ph-bold ph-pencil-simple"></i><span>Edit Akun</span>
                  </button>
                  <button type="button" class="is-danger" onclick="event.stopPropagation();document.getElementById('${menuId}').hidden=true;confirmResetPin(${ja(u.id_user)}, ${ja(u.nama_tampilan)})">
                    <i class="ph-bold ph-key"></i><span>Reset PIN</span>
                  </button>
                </div>
              </div>
            ` : ''}
          </div>`;
      }).join('')}
    </div>
    ${rem > 0 ? `
      <div class="pt-1">
        <button type="button" onclick="usersLoadMore()"
          class="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
          Tampilkan lebih banyak (${rem} lagi)
        </button>
      </div>` : ''}`;
}
function usersCariInput(val) {
  AppState.usersSearch = val;
  AppState.usersLimit = 20;
  const el = document.getElementById('sis-users-list-wrap');
  if (el) el.innerHTML = usersListHtml();
  else renderApp();
}
function usersSetRoleFilter(r) {
  AppState.usersRoleFilter = r;
  AppState.usersLimit = 20;
  renderApp();
}
function usersLoadMore() {
  AppState.usersLimit = (Number(AppState.usersLimit) || 20) + 20;
  const el = document.getElementById('sis-users-list-wrap');
  if (el) el.innerHTML = usersListHtml();
  else renderApp();
}

function renderManajemenAkunPanel() {
  const curRole = String(AppState.usersRoleFilter || 'ALL');
  const roles = [
    { id: 'ALL', label: 'Semua' },
    { id: 'guru', label: 'Guru' },
    { id: 'ortu', label: 'Ortu' },
    { id: 'siswa', label: 'Siswa' },
    { id: 'admin', label: 'Admin' }
  ];
  return `
    <div class="space-y-3 sis-safe-pb">
      <div class="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm space-y-2.5">
        <div class="sis-seg w-full overflow-x-auto">
          ${roles.map(r => `
            <button type="button" class="${curRole === r.id ? 'is-active' : ''}" onclick="usersSetRoleFilter('${r.id}')">${r.label}</button>
          `).join('')}
        </div>
        <input type="search" value="${esc(AppState.usersSearch)}" oninput="sisDebounce('users', () => usersCariInput(this.value), 200)"
          placeholder="Cari nama / username..."
          class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs outline-none" />
      </div>
      <div id="sis-users-list-wrap" class="space-y-2">${usersListHtml()}</div>
    </div>
  `;
}

function openFormUserModal(uid = '') {
  const existing = uid && AppState.usersData ? (AppState.usersData.users || []).find(x => x.id_user === uid) : null;
  openModal(`
    <div class="p-5 sm:p-6">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Edit Akun Pengguna' : 'Tambah Akun Pengguna Baru'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center"><i class="ph ph-x"></i></button>
      </div>
      <form id="form-user-admin" class="mt-4 space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">ID User Unik</label>
            <input type="text" name="id_user" required ${existing ? 'readonly' : ''} value="${esc(existing ? existing.id_user : 'USR-' + Date.now().toString().slice(-5))}"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-slate-50" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
            <select name="peran" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
              ${['ortu', 'siswa', 'guru', 'admin'].map(p => `<option value="${p}" ${existing && existing.peran === p ? 'selected' : ''}>${p.toUpperCase()}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Username Login</label>
          <input type="text" name="username" required value="${esc(existing ? existing.username : '')}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan</label>
          <input type="text" name="nama_tampilan" required value="${esc(existing ? existing.nama_tampilan : '')}" class="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Kelas (mis. 1 atau ALL)</label>
            <input type="text" name="kelas" value="${esc(existing ? existing.kelas : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Relasi ID Siswa (koma)</label>
            <input type="text" name="relasi_id_siswa" value="${esc(existing ? existing.relasi_id_siswa : '')}" class="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-3">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100">Batal</button>
          <button type="submit" id="btn-save-usr" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 text-white">Simpan Akun</button>
        </div>
      </form>
    </div>
  `);

  document.getElementById('form-user-admin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-usr');
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    const fd = new FormData(e.target);
    const res = await ApiClient.post('simpan_user', Object.fromEntries(fd.entries()));
    if (res && res.ok) {
      closeModal();
      showToast('Akun pengguna disimpan.', 'success');
      await loadDaftarUsers(false);
    } else {
      showToast((res && res.message) || 'Gagal menyimpan akun.', 'error');
      btn.disabled = false;
      btn.textContent = 'Simpan Akun';
    }
  };
}

function confirmResetPin(uid, nama) {
  openConfirmModal({
    title: `Reset PIN ${nama}?`,
    message: 'PIN pengguna akan dikembalikan ke PIN bawaan sekolah dan wajib diganti saat login berikutnya.',
    confirmLabel: 'Reset PIN',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('reset_pin_user', { id_user: uid });
      if (res && res.ok) {
        showToast(`PIN berhasil direset ke: ${res.pin_default || res.pin_bawaan}`, 'success', 6000);
      } else {
        showToast((res && res.message) || 'Gagal mereset PIN.', 'error');
      }
    }
  });
}


const KABAR_PULANG_TEMPLATES = [
  { id: 'belajar', label: 'Belajar selesai', judul: 'Pembelajaran Selesai', pesan: 'Pembelajaran hari ini telah berakhir. Mohon segera menjemput ananda.' },
  { id: 'ekstra',  label: 'Ekstra selesai',       judul: 'Ekstrakurikuler Selesai', pesan: 'Kegiatan ekstrakurikuler telah selesai. Ananda siap dijemput di sekolah.' },
  { id: 'jemput',  label: 'Belum dijemput',       judul: 'Menunggu Penjemputan', pesan: 'Ananda masih menunggu penjemputan di sekolah. Mohon segera menjemput atau menghubungi guru.' }
];

const _kpState = {
  mode: 'kelas',
  tplId: 'belajar',
  judul: KABAR_PULANG_TEMPLATES[0].judul,
  pesan: KABAR_PULANG_TEMPLATES[0].pesan,
  search: '',
  selectedIds: new Set(),
  cacheSiswa: {},
  sending: false
};

function _kpCurKelas() {
  const classes = getAvailableClasses();
  return kelasTerpilih(AppState.selectedKelasOps, classes) || classes[0] || '1';
}

function renderKabarPulangPanel() {
  const k = _kpCurKelas();
  const isKelas = _kpState.mode === 'kelas';
  const q = (_kpState.search || '').trim().toLowerCase();
  const listRaw = _kpState.cacheSiswa[k];
  const loading = !isKelas && listRaw === undefined;
  const arr = (listRaw || []).filter(sw => !q || String(sw.nama_siswa || '').toLowerCase().includes(q));

  // Trigger fetch siswa automatically when entering Siswa Tertentu mode
  if (loading) setTimeout(() => _kpEnsureSiswa(k), 0);

  const summary = isKelas
    ? `Akan dikirim ke seluruh wali murid Kelas ${esc(k)}.`
    : (_kpState.selectedIds.size > 0
      ? `Akan dikirim ke wali murid ${_kpState.selectedIds.size} siswa terpilih (Kelas ${esc(k)}).`
      : 'Pilih minimal 1 siswa di atas sebelum mengirim.');

  return `
    <form onsubmit="_kpSubmit(event)" class="max-w-2xl mx-auto space-y-4 sis-safe-pb">
      <div class="sis-card p-4 sm:p-5 space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Sasaran Penerima</label>
          <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
            <button type="button" onclick="_kpSetMode('kelas')"
              class="py-2 rounded-lg text-xs font-bold transition ${isKelas ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Satu Kelas</button>
            <button type="button" onclick="_kpSetMode('siswa')"
              class="py-2 rounded-lg text-xs font-bold transition ${!isKelas ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}">Siswa Tertentu</button>
          </div>
        </div>

        ${!isKelas ? `
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <label class="text-xs font-semibold text-slate-700">Pilih Siswa Kelas ${esc(k)} <span class="text-brand-700 font-extrabold">(${_kpState.selectedIds.size})</span></label>
              ${_kpState.selectedIds.size ? `<button type="button" onclick="_kpClearSiswa()" class="text-[11px] font-bold text-slate-500 hover:text-slate-700">Kosongkan</button>` : ''}
            </div>
            <input type="search" value="${esc(_kpState.search)}" oninput="_kpSearch(this.value)" placeholder="Cari nama siswa..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:border-brand-500 outline-none" />
            <div class="max-h-64 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
              ${loading ? `<div class="p-4 text-xs text-slate-500 text-center">Memuat daftar siswa Kelas ${esc(k)}...</div>`
                : arr.length ? arr.map(sw => {
                  const id = String(sw.id_siswa || '');
                  const checked = _kpState.selectedIds.has(id) ? 'checked' : '';
                  return `
                    <label class="flex items-center gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-slate-50 transition">
                      <input type="checkbox" ${checked} onchange="_kpToggleSiswa(${ja(id)}, this.checked)" class="w-4 h-4 rounded border-slate-300 text-brand-700 shrink-0" />
                      <span class="text-xs sm:text-sm font-semibold text-slate-800 truncate">${esc(sw.no_absen ? sw.no_absen + '. ' : '')}${esc(sw.nama_siswa)}</span>
                    </label>`;
                }).join('')
                : `<div class="p-4 text-xs text-slate-500 text-center">Tidak ada siswa yang cocok.</div>`}
            </div>
          </div>
        ` : ''}

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1.5">Template Cepat</label>
          <div class="grid grid-cols-3 gap-1.5">
            ${KABAR_PULANG_TEMPLATES.map(t => `
              <button type="button" onclick="_kpPickTpl(${ja(t.id)})"
                class="w-full px-1.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold border text-center leading-tight transition ${t.id === _kpState.tplId ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'}">${esc(t.label)}</button>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Judul Notifikasi</label>
          <input type="text" required minlength="2" maxlength="120" value="${esc(_kpState.judul)}"
            oninput="_kpState.judul = this.value"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white" />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-xs font-semibold text-slate-700">Isi Pesan</label>
            <span id="kp-char-count" class="text-[11px] text-slate-400">${_kpState.pesan.length}/240</span>
          </div>
          <textarea rows="3" required minlength="3" maxlength="240"
            oninput="_kpState.pesan = this.value; const c = document.getElementById('kp-char-count'); if (c) c.textContent = this.value.length + '/240';"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">${esc(_kpState.pesan)}</textarea>
        </div>

        <div class="rounded-xl bg-brand-50 border border-brand-100 px-3.5 py-2.5 text-xs font-semibold text-brand-800">${summary}</div>

        <div class="pt-1">
          <button type="submit" id="btn-send-kp" data-nobusy="1" ${(_kpState.sending || (!isKelas && _kpState.selectedIds.size === 0)) ? 'disabled' : ''}
            class="w-full px-4 py-3 rounded-xl text-sm font-bold bg-brand-700 text-white hover:bg-brand-800 transition inline-flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed">
            ${sisIcon('i-send', 15)}<span>${_kpState.sending ? 'Mengirim...' : 'Kirim Notifikasi'}</span>
          </button>
        </div>
      </div>
    </form>`;
}

function _kpSetMode(m) {
  _kpState.mode = m;
  renderApp();
  if (m === 'siswa') _kpEnsureSiswa(_kpCurKelas());
}

function _kpPickTpl(id) {
  const tpl = KABAR_PULANG_TEMPLATES.find(t => t.id === id);
  if (!tpl) return;
  _kpState.tplId = id;
  _kpState.judul = tpl.judul;
  _kpState.pesan = tpl.pesan;
  renderApp();
}

function _kpToggleSiswa(id, checked) {
  if (checked) _kpState.selectedIds.add(id);
  else _kpState.selectedIds.delete(id);
  renderApp();
}

function _kpClearSiswa() {
  _kpState.selectedIds.clear();
  renderApp();
}

function _kpSearch(v) {
  sisDebounce('kabar_pulang_search', () => {
    _kpState.search = v || '';
    renderApp();
  }, 160);
}

async function _kpEnsureSiswa(k) {
  if (_kpState.cacheSiswa[k] !== undefined) return;
  if (AppState.siswaData && String(AppState.siswaData.kelas || '') === String(k) && Array.isArray(AppState.siswaData.siswa)) {
    _kpState.cacheSiswa[k] = AppState.siswaData.siswa;
    if (AppState.activeTab === 'operasional' && AppState.guruSubTab === 'pulang') renderApp();
    return;
  }
  const res = await ApiClient.post('daftar_siswa', { kelas: k, since: '' });
  if (res && res.ok && Array.isArray(res.siswa)) {
    _kpState.cacheSiswa[k] = res.siswa;
  } else {
    _kpState.cacheSiswa[k] = [];
    showToast((res && res.message) || 'Gagal memuat daftar siswa.', 'error');
  }
  if (AppState.activeTab === 'operasional' && AppState.guruSubTab === 'pulang' && _kpCurKelas() === k) renderApp();
}

async function _kpSubmit(e) {
  e.preventDefault();
  if (_kpState.sending) return;
  const k = _kpCurKelas();
  if (_kpState.mode === 'siswa' && _kpState.selectedIds.size === 0) {
    showToast('Pilih minimal 1 siswa terlebih dahulu.', 'error');
    return;
  }
  const judul = (_kpState.judul || '').trim();
  const pesan = (_kpState.pesan || '').trim();
  if (!judul || !pesan) {
    showToast('Judul dan isi pesan wajib diisi.', 'error');
    return;
  }
  _kpState.sending = true;
  renderApp();
  const payload = _kpState.mode === 'kelas'
    ? { mode: 'kelas', kelas: k, judul, pesan }
    : { mode: 'siswa', kelas: k, id_siswa_list: Array.from(_kpState.selectedIds), judul, pesan };
  const res = await ApiClient.post('kirim_kabar_pulang', payload);
  _kpState.sending = false;
  if (res && res.ok) {
    const label = _kpState.mode === 'kelas' ? `wali murid Kelas ${k}` : `wali murid ${_kpState.selectedIds.size} siswa`;
    _kpState.selectedIds.clear();
    showToast(`Kabar pulang terkirim ke ${label}.`, 'success');
  } else {
    showToast((res && res.message) || 'Gagal mengirim kabar pulang.', 'error');
  }
  renderApp();
}
