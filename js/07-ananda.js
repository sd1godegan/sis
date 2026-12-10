'use strict';

/* ==========================================================================
 *  11. HALAMAN ANANDA: 7KAIH (0–7 SALAT, 0–4 NON-SALAT), GEMBIRA & IZIN
 * ======================================================================== */
function renderAnakView() {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    return `
      <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center view-enter">
        <i class="ph ph-student text-4xl text-slate-400"></i>
        <h2 class="text-base font-bold text-slate-900 mt-2">Belum Ada Data Siswa Terhubung</h2>
        <p class="text-xs text-slate-500 mt-1">Hubungi operator sekolah apabila akun Anda belum ditautkan dengan data putra/putri Anda.</p>
      </div>
    `;
  }

  const activeId = AppState.selectedChildId || anakList[0].id_siswa;
  const activeAnak = anakList.find(a => a.id_siswa === activeId) || anakList[0];
  const detail = AppState.detailAnak && AppState.detailAnak.semua_anak
    ? AppState.detailAnak.semua_anak[activeAnak.id_siswa]
    : AppState.detailAnak;

  const kaih = detail && detail.kebiasaan ? detail.kebiasaan : { tersedia: false, logs: [] };
  const gmb = detail && detail.gembira ? detail.gembira : { tersedia: false, ringkasan: { positif: 0, negatif: 0, poin: 0 }, catatan: [] };
  const izinAnak = (b.izin || []).filter(iz => iz.id_siswa === activeAnak.id_siswa);
  // Belum ada data & belum ada error = masih memuat (jangan tampilkan "belum ada data")
  const memuat = !detail && !AppState.detailError && (AppState.detailLoading || !AppState.detailAnak);

  return `
    <div class="space-y-5 view-enter">
      <!-- Pemilih Anak (Jika > 1 Anak) -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-slate-900">Perkembangan & Kehadiran Ananda</h2>
          <p class="text-xs text-slate-500">Biodata, pembiasaan 7KAIH, perilaku GEMBIRA, dan pengajuan izin digital.</p>
        </div>
        ${anakList.length > 1 ? `
          <div class="flex flex-wrap gap-2">
            ${anakList.map(a => `
              <button type="button" onclick="selectChild(${ja(a.id_siswa)})"
                class="px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 transition ${a.id_siswa === activeAnak.id_siswa ? 'bg-brand-700 text-white border-brand-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}">
                ${esc(a.nama_siswa)} (Kls ${esc(a.kelas)})
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Sub-Navigasi Modul Anak -->
      <div class="bg-white p-1.5 rounded-2xl border border-slate-200 grid grid-cols-4 gap-1">
        ${[
          { id: 'biodata', label: 'Biodata', icon: 'ph-identification-card' },
          { id: 'kaih', label: '7KAIH', icon: 'ph-sun-horizon' },
          { id: 'gembira', label: 'GEMBIRA', icon: 'ph-smiley' },
          { id: 'izin', label: `Izin (${izinAnak.length})`, icon: 'ph-envelope-simple' }
        ].map(t => `
          <button type="button" onclick="setAnakSub('${t.id}')" data-nobusy
            class="min-h-[52px] sm:min-h-[44px] py-1.5 px-1 rounded-xl text-[11px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition ${AppState.anakSubTab === t.id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}">
            <i class="ph-fill ${t.icon} text-lg sm:text-base"></i>
            <span class="truncate max-w-full">${esc(t.label)}</span>
          </button>
        `).join('')}
      </div>

      ${['kaih', 'gembira'].includes(AppState.anakSubTab) ? (AppState.detailError && !detail ? Skel.fail("retryLoad('anak')", 'Data ananda belum dapat dimuat.') : memuat ? renderAnakSkeleton() : `
      ${AppState.anakSubTab === 'kaih' ? renderKaihPanel(kaih) : ''}
      ${AppState.anakSubTab === 'gembira' ? renderGembiraPanel(gmb) : ''}`) : ''}
      ${AppState.anakSubTab === 'izin' ? renderIzinAnakPanel(activeAnak, izinAnak) : ''}
      ${AppState.anakSubTab === 'biodata' ? renderBiodataPanel(activeAnak) : ''}
    </div>
  `;
}

function renderAnakSkeleton() {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-6 space-y-4" role="status" aria-live="polite" aria-label="Memuat data ananda">
      ${Skel.line('w-32', 'h-3')}${Skel.line('w-40', 'h-9')}${Skel.line('w-full', 'h-3')}
      <div class="grid grid-cols-5 gap-2">${'<div class="skel h-20 rounded-2xl"></div>'.repeat(5)}</div>
    </div>`;
}

function retryLoad(key) {
  AppState.loadErr[key] = false;
  if (key === 'anak') AppState.detailError = false;
  renderApp();
  const fn = {
    beranda: () => refreshBeranda(true), dokumen: () => loadDokumen(false), galeri: () => loadGaleri(false), berita: () => loadBerita(false),
    laporan: () => loadLaporan(false), anak: () => loadDetailAnak(false)
  }[key];
  if (fn) fn();
}

function selectChild(sid) {
  AppState.detailError = false;
  AppState.selectedChildId = sid;
  AppState.selectedKaihWeekIdx = 0;
  renderApp();
  if (!AppState.detailAnak || !AppState.detailAnak.semua_anak || !AppState.detailAnak.semua_anak[sid]) {
    loadDetailAnak(false);
  }
}

function renderKaihPanel(kaih) {
  const logs = kaih.logs || [];

  if (!logs.length) {
    return `
      <div class="bg-white rounded-3xl border border-slate-200 p-7 text-center">
        <div class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <i class="ph-fill ph-sun-horizon text-2xl"></i>
        </div>
        <h3 class="text-sm font-bold text-slate-900">${kaih.tersedia === false ? 'Data 7KAIH Belum Tersedia' : 'Belum Ada Catatan Mingguan 7KAIH'}</h3>
        <p class="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          ${kaih.tersedia === false
            ? 'Data 7KAIH belum tersedia di sistem. Silakan hubungi admin sekolah.'
            : 'Belum ada jurnal mingguan yang tercatat atas nama ananda. Jika ananda sudah mengisi, hubungi guru kelas untuk memeriksa kecocokan NISN/ID siswa.'}
          <br><br>Skor pembiasaan anak menggunakan skala <strong>0–7 per waktu salat</strong> (maks. 35) dan <strong>0–4 untuk 7 kebiasaan lainnya</strong> (maks. 28).
        </p>
      </div>
    `;
  }

  const sc = kaih.skala || {};
  const salatPer = Number(sc.salat_per_waktu) || 7;
  const lainPer = Number(sc.lain_per_kebiasaan) || 4;
  const ambang = (sc.ambang && sc.ambang.length === 3) ? sc.ambang : [85, 70, 50];
  const KAIH_KEBIASAAN = [
    { key: 'bangun', label: 'Bangun Pagi', icon: 'ph-alarm', color: 'bg-sky-500' },
    { key: 'tidur', label: 'Tidur Cepat', icon: 'ph-moon-stars', color: 'bg-indigo-500' },
    { key: 'mengaji', label: 'Mengaji / Ibadah', icon: 'ph-book-open', color: 'bg-emerald-500' },
    { key: 'olahraga', label: 'Berolahraga', icon: 'ph-person-simple-run', color: 'bg-orange-500' },
    { key: 'makan', label: 'Makan Sehat & Bergizi', icon: 'ph-bowl-food', color: 'bg-lime-600' },
    { key: 'belajar', label: 'Gemar Belajar', icon: 'ph-pencil-ruler', color: 'bg-cyan-600' },
    { key: 'sosial', label: 'Bermasyarakat', icon: 'ph-hand-heart', color: 'bg-rose-500' }
  ];
  const WAKTU_SALAT = [['subuh', 'Subuh'], ['dzuhur', 'Dzuhur'], ['ashar', 'Ashar'], ['maghrib', 'Maghrib'], ['isya', 'Isya']];
  const predCls = (p) => ({
    'Sangat Baik': 'bg-emerald-100 text-emerald-800 border-emerald-200',
    'Baik': 'bg-sky-100 text-sky-800 border-sky-200',
    'Cukup': 'bg-amber-100 text-amber-800 border-amber-200'
  }[p] || 'bg-rose-100 text-rose-800 border-rose-200');
  const predText = (pct) => pct >= ambang[0] ? 'Sangat Baik' : pct >= ambang[1] ? 'Baik' : pct >= ambang[2] ? 'Cukup' : 'Perlu Pendampingan';
  // Lengkapi total/persen di sisi klien bila backend lama belum mengirimnya.
  const norm = (lg) => {
    const s = Object.assign({}, lg.skor || {});
    const sl = s.salat || {};
    if (s.salat_total == null) s.salat_total = WAKTU_SALAT.reduce((a, [k]) => a + (Number(sl[k]) || 0), 0);
    const salatMaks = salatPer * 5, lainMaks = lainPer * 7, maks = salatMaks + lainMaks;
    const lain = KAIH_KEBIASAAN.reduce((a, it) => a + (Number(s[it.key]) || 0), 0);
    if (s.total == null) s.total = s.salat_total + lain;
    s.lain_total = s.lain_total != null ? s.lain_total : lain;
    s.maks = s.maks || maks;
    if (s.persen == null) s.persen = Math.round(Math.min(s.total, s.maks) / s.maks * 100);
    s.predikat = s.predikat || predText(s.persen);
    return Object.assign({}, lg, { skor: s });
  };
  const nlogs = logs.map(norm);
  nlogs.forEach((l, i) => { if (l.skor.selisih === undefined && nlogs[i + 1]) l.skor.selisih = l.skor.persen - nlogs[i + 1].skor.persen; });

  const idx = Math.min(AppState.selectedKaihWeekIdx, nlogs.length - 1);
  const cur = nlogs[idx];
  const sk = cur.skor;
  const salat = sk.salat || {};
  const salatMaks = sk.salat_maks || salatPer * 5;
  const lainMaks = sk.lain_maks || lainPer * 7;

  const waktuSalat = WAKTU_SALAT.map(([k, label]) => ({ label, val: Number(salat[k]) || 0 }));
  const items = KAIH_KEBIASAAN.map(it => Object.assign({ val: Number(sk[it.key]) || 0, max: lainPer }, it));

  // Catatan otomatis: apa yang sudah baik & apa yang perlu dibantu
  const semua = [
    ...waktuSalat.map(w => ({ nama: 'Salat ' + w.label, rasio: w.val / salatPer })),
    ...items.map(it => ({ nama: it.label, rasio: it.val / it.max }))
  ];
  const perlu = semua.filter(x => x.rasio < 0.5).sort((a, b) => a.rasio - b.rasio).slice(0, 3);
  const kuat = semua.filter(x => x.rasio >= 0.85).slice(0, 3);
  const sel = sk.selisih;

  // Tren beberapa minggu terakhir (lama → baru)
  const tren = nlogs.slice(0, 8).map((l, i) => ({ i, l })).reverse();

  return `
    <div class="space-y-4">
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">7 Kebiasaan Anak Indonesia Hebat</span>
            <h3 class="text-base font-extrabold text-slate-900 mt-1.5">Minggu ke-${esc(cur.minggu_ke)} • ${esc(cur.bulan)} ${esc(cur.tahun)}</h3>
          </div>
          <div class="flex items-center gap-2">
            <select onchange="AppState.selectedKaihWeekIdx=Number(this.value); renderApp()" aria-label="Pilih Minggu 7KAIH"
              class="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white focus:ring-2 focus:ring-brand-500">
              ${nlogs.map((lg, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>Minggu ${esc(lg.minggu_ke)} (${esc(lg.bulan)} ${esc(lg.tahun)})</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span class="text-xs font-semibold text-slate-500">Capaian pekan ini</span>
            <div class="flex items-baseline gap-2">
              <span class="text-3xl font-extrabold text-slate-900">${esc(sk.persen)}%</span>
              <span class="text-xs text-slate-500">(${esc(sk.total)} dari ${esc(sk.maks)} poin)</span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1">
            <span class="px-3 py-1 rounded-xl text-xs font-extrabold border ${predCls(sk.predikat)}">${esc(sk.predikat)}</span>
            ${sel == null ? '' : `<span class="text-[11px] font-semibold ${sel > 0 ? 'text-emerald-700' : sel < 0 ? 'text-rose-700' : 'text-slate-500'}">
              ${sel > 0 ? '▲ naik ' + esc(sel) + '%' : sel < 0 ? '▼ turun ' + esc(Math.abs(sel)) + '%' : '■ sama'} dari pekan sebelumnya</span>`}
          </div>
        </div>
        <div class="w-full h-3 rounded-full bg-slate-100 overflow-hidden mt-3">
          <div class="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500" style="width:${Math.min(100, Number(sk.persen) || 0)}%"></div>
        </div>

        ${(perlu.length || kuat.length) ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            ${kuat.length ? `<div class="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900"><strong>👍 Sudah baik:</strong> ${esc(kuat.map(x => x.nama).join(', '))}</div>` : ''}
            ${perlu.length ? `<div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900"><strong>💡 Perlu didampingi:</strong> ${esc(perlu.map(x => x.nama).join(', '))}</div>` : ''}
          </div>` : ''}

        <details class="mt-3 text-[11px] text-slate-500">
          <summary class="cursor-pointer font-semibold text-slate-600">Cara membaca angka</summary>
          <ul class="mt-1.5 list-disc pl-5 space-y-1">
            <li><strong>Salat:</strong> nilai 0–${salatPer} per waktu salat (misal <em>5/${salatPer}</em> = 5 dari ${salatPer} hari). Lima waktu → maksimum ${salatMaks} poin.</li>
            <li><strong>Kebiasaan lain:</strong> nilai 0–${lainPer} untuk tiap dari 7 kebiasaan → maksimum ${lainMaks} poin.</li>
            <li><strong>Persen</strong> = total poin ÷ ${sk.maks}. Predikat: Sangat Baik ≥ ${ambang[0]}%, Baik ≥ ${ambang[1]}%, Cukup ≥ ${ambang[2]}%, di bawahnya Perlu Pendampingan.</li>
          </ul>
        </details>
      </div>

      ${tren.length > 1 ? `
      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <h4 class="text-sm font-bold text-slate-900">Perkembangan ${tren.length} Pekan Terakhir</h4>
        <div class="mt-3 flex items-end gap-2 h-28">
          ${tren.map(({ i, l }) => `
            <button type="button" onclick="AppState.selectedKaihWeekIdx=${i}; renderApp()" aria-label="Minggu ${esc(l.minggu_ke)}"
              class="flex-1 flex flex-col items-center justify-end h-full gap-1">
              <span class="text-[10px] font-bold text-slate-600">${esc(l.skor.persen)}</span>
              <div class="w-full rounded-t-lg ${i === idx ? 'bg-amber-500' : 'bg-slate-300'}" style="height:${Math.max(6, Math.min(100, Number(l.skor.persen) || 0))}%"></div>
              <span class="text-[10px] text-slate-500">M${esc(l.minggu_ke)}</span>
            </button>`).join('')}
        </div>
      </div>` : ''}

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center"><i class="ph-fill ph-mosque text-lg"></i></div>
            <div>
              <h4 class="text-sm font-bold text-slate-900">Beribadah: Salat 5 Waktu</h4>
              <p class="text-[11px] text-slate-500">Jumlah hari salat dilaksanakan (maks. ${salatPer} hari per waktu)</p>
            </div>
          </div>
          <span class="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-extrabold whitespace-nowrap shrink-0">${esc(sk.salat_total)} / ${salatMaks}</span>
        </div>
        <div class="grid grid-cols-5 gap-2">
          ${waktuSalat.map(w => `
            <div class="p-2.5 rounded-2xl bg-slate-50 border border-slate-100 text-center">
              <div class="text-[11px] font-semibold text-slate-500">${esc(w.label)}</div>
              <div class="text-base sm:text-lg font-extrabold text-slate-900 mt-1">${esc(w.val)}<span class="text-[11px] font-medium text-slate-400">/${salatPer}</span></div>
              <div class="text-[10px] text-slate-500">${esc(w.val)} dari ${salatPer} hari</div>
              <div class="w-full h-1.5 rounded-full bg-slate-200 mt-1.5 overflow-hidden"><div class="h-full rounded-full ${w.val / salatPer < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'}" style="width:${Math.round(w.val / salatPer * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <div>
            <h4 class="text-sm font-bold text-slate-900">Kebiasaan Harian Lainnya</h4>
            <p class="text-[11px] text-slate-500">Skala 0–${lainPer} per kebiasaan — makin tinggi makin konsisten</p>
          </div>
          <span class="text-xs font-bold text-slate-600 whitespace-nowrap shrink-0 ml-2">${esc(sk.lain_total)} / ${lainMaks}</span>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${items.map(it => `
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
              <div class="flex items-center justify-between mb-2">
                <span class="flex items-center gap-2 text-xs font-bold text-slate-800"><i class="ph-fill ${it.icon} text-base text-brand-700"></i><span>${esc(it.label)}</span></span>
                <span class="text-xs font-extrabold text-slate-900">${esc(it.val)} <span class="text-slate-400 font-medium">/ ${it.max}</span></span>
              </div>
              <div class="w-full h-2 rounded-full bg-slate-200 overflow-hidden"><div class="h-full rounded-full ${it.color}" style="width:${Math.round(Math.min(1, it.val / it.max) * 100)}%"></div></div>
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderGembiraPanel(gmb) {
  const r = gmb.ringkasan || { positif: 0, negatif: 0, poin: 0 };
  const catatan = gmb.catatan || [];

  return `
    <div class="space-y-4">
      <div class="grid grid-cols-3 gap-3">
        <div class="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm">
          <div class="text-[11px] font-semibold text-emerald-700">Apresiasi Positif</div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-1">${esc(r.positif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm">
          <div class="text-[11px] font-semibold text-amber-700">Catatan Pembinaan</div>
          <div class="text-2xl font-extrabold text-amber-600 mt-1">${esc(r.negatif)}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-sm">
          <div class="text-[11px] font-semibold text-brand-700">Total Poin</div>
          <div class="text-2xl font-extrabold text-brand-800 mt-1">${esc(r.poin)}</div>
        </div>
      </div>

      <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm">
        <div class="flex items-center justify-between mb-3.5">
          <h3 class="text-sm font-bold text-slate-900">Riwayat Catatan Perilaku (GEMBIRA)</h3>
        </div>
        ${catatan.length ? `
          <div class="space-y-2.5">
            ${catatan.map(c => {
              const isPos = c.jenis === 'Positif';
              return `
                <div class="p-3.5 rounded-2xl border ${isPos ? 'bg-emerald-50/40 border-emerald-200' : 'bg-amber-50/40 border-amber-200'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                      ${esc(c.kategori)} (${c.poin > 0 ? '+' : ''}${esc(c.poin)} poin)
                    </span>
                    <span class="text-[11px] text-slate-500">${esc(formatTanggalId(c.tanggal))}</span>
                  </div>
                  <p class="text-xs sm:text-sm text-slate-800 mt-2">${esc(c.deskripsi || '-')}</p>
                  <div class="text-[11px] text-slate-500 mt-1.5">Dicatat oleh: ${esc(c.pencatat)}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <p class="text-xs text-slate-500">Belum ada catatan perilaku GEMBIRA untuk ananda.</p>
          </div>
        `}
      </div>
    </div>
  `;
}

function renderIzinAnakPanel(anak, izinList) {
  return `
    <div class="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm font-bold text-slate-900">Riwayat Pengajuan Izin & Sakit</h3>
          <p class="text-xs text-slate-500">Izin yang diterima otomatis tercatat ke daftar presensi kelas.</p>
        </div>
        <button type="button" onclick="openFormIzinModal(${ja(anak.id_siswa)})"
          class="px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5 transition">
          <i class="ph-bold ph-plus"></i>
          <span>Ajukan Izin</span>
        </button>
      </div>

      ${izinList.length ? `
        <div class="space-y-3">
          ${izinList.map(iz => {
            const st = STATUS_IZIN_META[iz.status_verifikasi] || STATUS_IZIN_META.MENUNGGU;
            return `
              <div class="p-4 rounded-2xl border border-slate-200 bg-slate-50/60">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-lg ${iz.jenis_izin === 'Sakit' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}">
                      ${esc(iz.jenis_izin)}
                    </span>
                    <span class="text-xs font-bold text-slate-800">${esc(formatTanggalId(iz.tanggal_izin))}</span>
                  </div>
                  <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.cls}">${esc(st.label)}</span>
                </div>
                <p class="text-xs sm:text-sm text-slate-700 mt-2">${esc(iz.keterangan)}</p>
                ${iz.catatan_guru ? `
                  <div class="mt-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                    <span class="font-bold text-brand-700">Catatan Wali Kelas:</span> ${esc(iz.catatan_guru)}
                  </div>
                ` : ''}
                <div class="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-200/70">
                  ${safeHref(iz.bukti_url) ? `
                    <button type="button" onclick="openLightboxModal(${ja(safeHref(iz.bukti_url))}, 'Lampiran Surat Izin', ${ja(iz.nama_siswa)})"
                      class="text-xs font-semibold text-brand-700 hover:underline flex items-center gap-1">
                      <i class="ph ph-image"></i><span>Lihat Lampiran</span>
                    </button>
                  ` : `<span></span>`}
                  ${iz.status_verifikasi === 'MENUNGGU' ? `
                    <div class="flex gap-2">
                      <button type="button" onclick="openFormIzinModal(${ja(iz.id_siswa)}, ${ja(iz.id_izin)})"
                        class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                        Ubah
                      </button>
                      <button type="button" onclick="confirmBatalIzin(${ja(iz.id_izin)})"
                        class="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100">
                        Batalkan
                      </button>
                    </div>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          <p class="text-xs text-slate-500">Belum ada riwayat pengajuan izin untuk ${esc(anak.nama_siswa)}.</p>
        </div>
      `}
    </div>
  `;
}

function openFormIzinModal(defaultSid = '', editIdIzin = '') {
  const b = AppState.beranda || {};
  const anakList = b.daftar_anak || [];
  if (!anakList.length) {
    showToast('Tidak ada data siswa yang terhubung dengan akun Anda.', 'warning');
    return;
  }
  const existing = editIdIzin ? (b.izin || []).find(x => x.id_izin === editIdIzin) : null;
  const selSid = existing ? existing.id_siswa : (defaultSid || AppState.selectedChildId || anakList[0].id_siswa);

  openModal(`
    <div class="p-5 sm:p-6 overflow-y-auto">
      <div class="flex items-center justify-between pb-3 border-b border-slate-100">
        <h3 class="text-base font-bold text-slate-900">${existing ? 'Ubah Pengajuan Izin' : 'Ajukan Izin / Sakit Digital'}</h3>
        <button type="button" onclick="closeModal()" class="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center">
          <i class="ph ph-x text-lg"></i>
        </button>
      </div>
      <form id="form-izin" class="mt-4 space-y-4">
        ${!existing ? `
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Siswa</label>
            <select name="id_siswa" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${anakList.map(a => `<option value="${esc(a.id_siswa)}" ${a.id_siswa === selSid ? 'selected' : ''}>${esc(a.nama_siswa)} (Kelas ${esc(a.kelas)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Tidak Masuk</label>
            <input type="date" name="tanggal_izin" required value="${esc(existing ? existing.tanggal_izin : todayIso())}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Jenis Keterangan</label>
            <select name="jenis_izin" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="Sakit" ${existing && existing.jenis_izin === 'Sakit' ? 'selected' : ''}>Sakit</option>
              <option value="Izin" ${existing && existing.jenis_izin === 'Izin' ? 'selected' : ''}>Izin Keluarga / Acara</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Alasan / Keterangan Lengkap</label>
          <textarea name="keterangan" rows="3" required minlength="3" maxlength="500"
            placeholder="Tuliskan alasan ketidakhadiran ananda secara jelas..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">${esc(existing ? existing.keterangan : '')}</textarea>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Foto Surat Dokter / Bukti (Opsional)</label>
          <input type="file" id="izin-file-input" accept="image/*"
            class="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100" />
          <input type="hidden" name="bukti_url" id="izin-bukti-url" value="${esc(existing ? existing.bukti_url : '')}" />
          <div id="izin-upload-status" class="text-[11px] text-slate-500 mt-1">
            ${existing && existing.bukti_url ? 'Lampiran sebelumnya tersimpan.' : 'Format JPG/PNG/WebP (otomatis dikompresi).'}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          ${BTN_BATAL}
          <button type="submit" id="btn-submit-izin" class="px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-700 hover:bg-brand-800 text-white">
            ${existing ? 'Simpan Perubahan' : 'Kirim Pengajuan'}
          </button>
        </div>
      </form>
    </div>
  `);

  const fileInp = document.getElementById('izin-file-input');
  fileInp.onchange = async () => {
    const f = fileInp.files && fileInp.files[0];
    if (!f) return;
    const stEl = document.getElementById('izin-upload-status');
    stEl.textContent = 'Mengompresi & mengunggah lampiran...';
    try {
      const b64 = await compressImageFile(f);
      const up = await ApiClient.post('upload_gambar', { base64: b64, kategori_upload: 'izin' });
      if (up && up.ok) {
        document.getElementById('izin-bukti-url').value = up.url;
        stEl.innerHTML = '<span class="text-emerald-700 font-semibold">✓ Lampiran berhasil diunggah.</span>';
      } else {
        stEl.innerHTML = `<span class="text-rose-600">${esc((up && up.message) || 'Gagal mengunggah.')}</span>`;
      }
    } catch (err) {
      stEl.innerHTML = `<span class="text-rose-600">${esc(err.message)}</span>`;
    }
  };

  document.getElementById('form-izin').onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-izin');
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    const fd = new FormData(e.target);
    const payload = {
      tanggal_izin: fd.get('tanggal_izin'),
      jenis_izin: fd.get('jenis_izin'),
      keterangan: fd.get('keterangan'),
      bukti_url: fd.get('bukti_url')
    };
    let res;
    if (existing) {
      payload.id_izin = existing.id_izin;
      res = await ApiClient.post('edit_izin', payload);
    } else {
      payload.id_siswa = fd.get('id_siswa');
      res = await ApiClient.post('kirim_izin', payload);
    }
    if (res && res.ok) {
      closeModal();
      showToast(existing ? 'Pengajuan izin diperbarui.' : 'Pengajuan izin berhasil dikirim ke wali kelas.', 'success');
      await refreshBeranda(true);
    } else {
      showToast((res && res.message) || 'Gagal mengirim izin.', 'error');
      btn.disabled = false;
      btn.textContent = existing ? 'Simpan Perubahan' : 'Kirim Pengajuan';
    }
  };
}

function confirmBatalIzin(idIzin) {
  openConfirmModal({
    title: 'Batalkan Pengajuan Izin?',
    message: 'Pengajuan izin yang dibatalkan tidak akan diproses oleh wali kelas.',
    confirmLabel: 'Ya, Batalkan',
    danger: true,
    onConfirm: async () => {
      const res = await ApiClient.post('batal_izin', { id_izin: idIzin });
      if (res && res.ok) {
        showToast('Pengajuan izin telah dibatalkan.', 'success');
        await refreshBeranda(true);
      } else {
        showToast((res && res.message) || 'Gagal membatalkan izin.', 'error');
      }
    }
  });
}
