/**
 * js/views-cases.js — Lapor Kasus (+ Waktu Laporan), Rekap Kolektif, Daftar Kasus (Mobile Card), & Bank Solusi (Full-Screen Reader)
 */
window.ViewsCases = {
  caseFilters: {
    search: '',
    wilayah: 'ALL',
    klaster: 'ALL',
    urgensi: 'ALL',
    status: 'ALL',
    periode: 'ALL',
    izinEdit: 'ALL',
    limit: 15,
    offset: 0
  },

  solusiFilters: {
    search: '',
    klaster: 'ALL',
    kategori: 'ALL',
    limit: 12,
    offset: 0
  },

  batchMode: 'table',
  batchRows: [],

  /* ===================== 1. LAPOR KASUS SATUAN ===================== */
  renderLapor: function() {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;

    var user = boot.user;
    var isWilayah = user.peran === 'WILAYAH';
    var defaultKode = isWilayah ? user.kodeWilayah : (boot.wilayahList[0] ? boot.wilayahList[0].kodeWilayah : 'IST');
    var activePeriod = (boot.periods || []).find(function(p) { return p.statusAktif === 'Aktif'; });
    var defaultPeriode = activePeriod ? activePeriod.namaPeriode : '2026/2027';

    var wilayahOpts = (boot.wilayahList || []).map(function(w) {
      return { value: w.kodeWilayah, label: w.namaWilayah + ' (' + w.kodeWilayah + ')' };
    });
    var periodeOpts = (boot.periods || []).map(function(p) {
      return { value: p.namaPeriode, label: p.namaPeriode };
    });
    var laporStatusOpts = (boot.taxonomy.statusKasus || []).filter(function(s) {
      return s !== 'Baru Masuk';
    });
    var defaultUrgency = (boot.taxonomy.tingkatUrgensi || [])[0] || 'Biasa';

    main.innerHTML =
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('lapor_title', 'Lapor Kasus')) + '</h1>' +
      '</div>' +

      '<div class="notice-banner">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' +
        '<div>' + U.escapeHtml(U.t('lapor_privacy_note', 'Jaga kerahasiaan: isi inisial pelapor saja, jangan tulis nama lengkap atau nomor paspor.')) + '</div>' +
      '</div>' +

      '<div class="card">' +
        '<form id="lapor-form" class="form-stack" onsubmit="event.preventDefault(); return false;">' +
          '<div class="form-grid-2">' +
            '<div class="field-group">' +
              '<label for="lapor-tiket-preview">' + U.escapeHtml(U.t('lapor_ticket_label', 'Nomor Laporan Otomatis')) + '</label>' +
              '<input id="lapor-tiket-preview" class="mono" type="text" value="..." readonly>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-tanggal">' + U.escapeHtml(U.t('lapor_date_label', 'Tanggal Laporan')) + '</label>' +
              '<input id="lapor-tanggal" type="date" value="' + U.nowDateInput() + '" required>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-periode">' + U.escapeHtml(U.t('lapor_periode_label', 'Periode Kepengurusan')) + '</label>' +
              '<select id="lapor-periode" required>' + U.buildOptions(periodeOpts, defaultPeriode) + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-wilayah">' + U.escapeHtml(U.t('lapor_wilayah_label', 'PPI Wilayah')) + '</label>' +
              '<select id="lapor-wilayah" ' + (isWilayah ? 'disabled' : '') + ' required>' + U.buildOptions(wilayahOpts, defaultKode) + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-provinsi">' + U.escapeHtml(U.t('lapor_provinsi_label', 'Provinsi')) + '</label>' +
              '<select id="lapor-provinsi" required></select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-inisial">' + U.escapeHtml(U.t('lapor_inisial_label', 'Inisial Pelapor')) + '</label>' +
              '<input id="lapor-inisial" type="text" maxlength="10" placeholder="Contoh: A.R." required>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-kategori">' + U.escapeHtml(U.t('lapor_kategori_label', 'Status Pelapor')) + '</label>' +
              '<select id="lapor-kategori" required>' + U.buildOptions(boot.taxonomy.kategoriDiaspora, 'S1') + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-klaster">' + U.escapeHtml(U.t('lapor_klaster_label', 'Jenis Masalah')) + '</label>' +
              '<select id="lapor-klaster" required>' + U.buildOptions(boot.taxonomy.klasterMasalah, boot.taxonomy.klasterMasalah[0]) + '</select>' +
              '<div id="lapor-klaster-custom-wrap" class="hidden" style="margin-top:6px;">' +
                '<input id="lapor-klaster-custom" type="text" maxlength="80" placeholder="Tuliskan jenis masalahnya secara mandiri...">' +
              '</div>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-urgensi">' + U.escapeHtml(U.t('lapor_urgensi_label', 'Tingkat Prioritas')) + '</label>' +
              '<select id="lapor-urgensi" required>' + U.buildOptions(boot.taxonomy.tingkatUrgensi, defaultUrgency) + '</select>' +
            '</div>' +
            '<div class="field-group">' +
              '<label for="lapor-status">' + U.escapeHtml(U.t('lapor_status_label', 'Status Kasus')) + '</label>' +
              '<select id="lapor-status" required>' + U.buildOptions(laporStatusOpts, 'Sedang Berjalan') + '</select>' +
            '</div>' +
          '</div>' +

          '<div class="field-group">' +
            '<label for="lapor-kronologi">' + U.escapeHtml(U.t('lapor_kronologi_label', 'Cerita Singkat Kejadian')) + '</label>' +
            '<textarea id="lapor-kronologi" rows="3" minlength="10" placeholder="Ceritakan singkat kejadian yang dilaporkan (minimal 10 huruf)..." required></textarea>' +
          '</div>' +

          '<div id="lapor-solusi-wrap" class="field-group hidden">' +
            '<label for="lapor-penyelesaian">' + U.escapeHtml(U.t('lapor_penyelesaian_label', 'Cara Penanganan')) + '</label>' +
            '<textarea id="lapor-penyelesaian" rows="3" placeholder="Tuliskan cara penyelesaian atau langkah yang dilakukan..."></textarea>' +
            '<label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-weight:500;">' +
              '<input id="lapor-ajukan-solusi" type="checkbox" style="width:auto;"> ' + U.escapeHtml(U.t('lapor_ajukan_label', 'Usulkan ke Bank Solusi (Contoh Kasus)')) +
            '</label>' +
          '</div>' +

          '<div style="display:flex;justify-content:flex-end;margin-top:4px;">' +
            '<button id="lapor-submit-btn" type="submit" class="btn btn-primary">' + U.escapeHtml(U.t('lapor_submit_btn', 'Simpan Laporan')) + '</button>' +
          '</div>' +
        '</form>' +
      '</div>';

    var wilayahEl = document.getElementById('lapor-wilayah');
    var tanggalEl = document.getElementById('lapor-tanggal');
    var provEl = document.getElementById('lapor-provinsi');
    var klasterEl = document.getElementById('lapor-klaster');
    var klasterCustomWrap = document.getElementById('lapor-klaster-custom-wrap');
    var klasterCustomEl = document.getElementById('lapor-klaster-custom');
    var statusEl = document.getElementById('lapor-status');
    var solusiWrap = document.getElementById('lapor-solusi-wrap');

    var syncProvincesAndTicket = function() {
      var kode = wilayahEl.value;
      var wObj = (boot.wilayahList || []).find(function(w) { return w.kodeWilayah === kode; });
      var provs = wObj ? wObj.daftarProvinsi : [];
      provEl.innerHTML = U.buildOptions(provs, provs[0] || '');
      self.refreshTicketPreview(kode, tanggalEl.value);
    };

    wilayahEl.addEventListener('change', syncProvincesAndTicket);
    tanggalEl.addEventListener('change', function() {
      self.refreshTicketPreview(wilayahEl.value, tanggalEl.value);
    });
    klasterEl.addEventListener('change', function() {
      if (klasterEl.value === 'Lainnya') {
        klasterCustomWrap.classList.remove('hidden');
        klasterCustomEl.required = true;
      } else {
        klasterCustomWrap.classList.add('hidden');
        klasterCustomEl.required = false;
        klasterCustomEl.value = '';
      }
    });
    statusEl.addEventListener('change', function() {
      if (statusEl.value === 'Selesai') {
        solusiWrap.classList.remove('hidden');
      } else {
        solusiWrap.classList.add('hidden');
      }
    });

    syncProvincesAndTicket();

    var form = document.getElementById('lapor-form');
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      var chosenKlaster = klasterEl.value;
      if (chosenKlaster === 'Lainnya') {
        var customKlaster = klasterCustomEl.value.trim();
        if (!customKlaster) {
          U.showToast('Harap tuliskan jenis masalah pada kolom Lainnya.', 'error');
          klasterCustomEl.focus();
          return;
        }
        chosenKlaster = 'Lainnya: ' + customKlaster;
      }

      var btn = document.getElementById('lapor-submit-btn');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';

      var payload = {
        tanggalLapor: document.getElementById('lapor-tanggal').value,
        periode: document.getElementById('lapor-periode').value,
        kodeWilayah: document.getElementById('lapor-wilayah').value,
        provinsi: document.getElementById('lapor-provinsi').value,
        inisialPelapor: document.getElementById('lapor-inisial').value.trim(),
        kategoriDiaspora: document.getElementById('lapor-kategori').value,
        klasterMasalah: chosenKlaster,
        tingkatUrgensi: document.getElementById('lapor-urgensi').value,
        statusKasus: document.getElementById('lapor-status').value,
        kronologiSingkat: document.getElementById('lapor-kronologi').value.trim(),
        langkahPenyelesaian: document.getElementById('lapor-penyelesaian').value.trim(),
        ajukanBankSolusi: document.getElementById('lapor-ajukan-solusi').checked
      };

      window.AppApi.call('createCase', payload)
        .then(function(res) {
          window.AppApi.invalidateCache(['dashboard:', 'cases:', 'lpj:', 'ticket:']);
          U.showToast('Laporan tersimpan: ' + res.item.nomorTiket, 'success');
          form.reset();
          wilayahEl.value = defaultKode;
          tanggalEl.value = U.nowDateInput();
          statusEl.value = 'Sedang Berjalan';
          klasterCustomWrap.classList.add('hidden');
          klasterCustomEl.required = false;
          syncProvincesAndTicket();
          solusiWrap.classList.add('hidden');
        })
        .catch(function(err) {
          U.showToast(err.message, 'error');
        })
        .finally(function() {
          btn.disabled = false;
          btn.textContent = U.t('lapor_submit_btn', 'Simpan Laporan');
        });
    });
  },

  refreshTicketPreview: function(kodeWilayah, tanggalLapor) {
    var input = document.getElementById('lapor-tiket-preview');
    if (!input) return;
    var cacheKey = 'ticket:' + kodeWilayah + ':' + (tanggalLapor || '');
    var cached = window.AppApi.cache[cacheKey];
    input.value = cached ? cached.previewTicket : '...';
    window.AppApi.call('getNextTicketPreview', { kodeWilayah: kodeWilayah, tanggalLapor: tanggalLapor || '' }, { cacheKey: cacheKey, silent: Boolean(cached) })
      .then(function(data) {
        if (document.getElementById('lapor-tiket-preview')) {
          document.getElementById('lapor-tiket-preview').value = data.previewTicket;
        }
      })
      .catch(function() {
        if (document.getElementById('lapor-tiket-preview')) {
          document.getElementById('lapor-tiket-preview').value = 'Otomatis';
        }
      });
  },

  /* ===================== 2. INPUT REKAP KOLEKTIF ===================== */
  renderKolektif: function() {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;

    var user = boot.user;
    var defaultKode = user.peran === 'WILAYAH' ? user.kodeWilayah : 'IST';
    var activePeriod = (boot.periods || []).find(function(p) { return p.statusAktif === 'Aktif'; });
    var defaultPeriode = activePeriod ? activePeriod.namaPeriode : '2026/2027';

    if (self.batchRows.length === 0) {
      self.batchRows.push(self.createEmptyBatchRow(defaultKode, boot));
    }

    main.innerHTML =
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('kolektif_title', 'Input Banyak Kasus')) + '</h1>' +
        '<div class="segmented">' +
          '<button type="button" id="batch-tab-table" class="' + (self.batchMode === 'table' ? 'active' : '') + '">' + U.escapeHtml(U.t('kolektif_tab_table', 'Isi Tabel Langsung')) + '</button>' +
          '<button type="button" id="batch-tab-file" class="' + (self.batchMode === 'file' ? 'active' : '') + '">' + U.escapeHtml(U.t('kolektif_tab_file', 'Unggah File CSV / Excel')) + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="field-group batch-periode-box">' +
          '<label for="batch-periode">Periode Default</label>' +
          '<select id="batch-periode">' +
            U.buildOptions((boot.periods || []).map(function(p) { return p.namaPeriode; }), defaultPeriode) +
          '</select>' +
        '</div>' +
        '<div id="batch-panel-container"></div>' +
      '</div>';

    document.getElementById('batch-tab-table').addEventListener('click', function() {
      self.batchMode = 'table';
      self.renderKolektif();
    });
    document.getElementById('batch-tab-file').addEventListener('click', function() {
      self.batchMode = 'file';
      self.renderKolektif();
    });

    if (self.batchMode === 'table') {
      self.renderBatchTablePanel(boot, defaultKode);
    } else {
      self.renderBatchFilePanel(boot, defaultKode);
    }
  },

  createEmptyBatchRow: function(kodeWilayah, boot) {
    var wObj = (boot.wilayahList || []).find(function(w) { return w.kodeWilayah === kodeWilayah; }) || boot.wilayahList[0];
    return {
      tanggalLapor: '',
      kodeWilayah: wObj ? wObj.kodeWilayah : 'IST',
      provinsi: wObj && wObj.daftarProvinsi[0] ? wObj.daftarProvinsi[0] : 'İstanbul',
      inisialPelapor: '',
      kategoriDiaspora: 'S1',
      klasterMasalah: boot.taxonomy.klasterMasalah[0],
      klasterCustom: '',
      tingkatUrgensi: (boot.taxonomy.tingkatUrgensi || [])[0] || 'Biasa',
      statusKasus: 'Selesai',
      kronologiSingkat: '',
      langkahPenyelesaian: ''
    };
  },

  renderBatchTablePanel: function(boot, defaultKode) {
    var self = this;
    var U = window.AppUtils;
    var container = document.getElementById('batch-panel-container');
    var isWilayah = boot.user.peran === 'WILAYAH';
    var batchStatusOpts = (boot.taxonomy.statusKasus || []).filter(function(s) {
      return s !== 'Baru Masuk';
    });

    var rowsHtml = self.batchRows.map(function(row, idx) {
      var wObj = (boot.wilayahList || []).find(function(w) { return w.kodeWilayah === row.kodeWilayah; }) || boot.wilayahList[0];
      var provs = wObj ? wObj.daftarProvinsi : [];
      if (provs.indexOf(row.provinsi) === -1 && provs.length > 0) row.provinsi = provs[0];

      return (
        '<tr data-row-idx="' + idx + '">' +
          '<td class="mono batch-cell-num"><span class="batch-mob-prefix">Baris #</span>' + (idx + 1) + '</td>' +
          '<td data-label="Tanggal (Opsional)"><input type="date" class="batch-table-input" data-field="tanggalLapor" value="' + U.escapeHtml(row.tanggalLapor || '') + '"></td>' +
          '<td data-label="Wilayah"><select class="batch-table-input" data-field="kodeWilayah" ' + (isWilayah ? 'disabled' : '') + '>' +
            U.buildOptions(boot.wilayahList.map(function(w) { return { value: w.kodeWilayah, label: w.kodeWilayah }; }), row.kodeWilayah) +
          '</select></td>' +
          '<td data-label="Provinsi"><select class="batch-table-input" data-field="provinsi">' + U.buildOptions(provs, row.provinsi) + '</select></td>' +
          '<td data-label="Inisial"><input class="batch-table-input" data-field="inisialPelapor" maxlength="10" placeholder="A.R." value="' + U.escapeHtml(row.inisialPelapor) + '"></td>' +
          '<td data-label="Status Pelapor"><select class="batch-table-input" data-field="kategoriDiaspora">' + U.buildOptions(boot.taxonomy.kategoriDiaspora, row.kategoriDiaspora) + '</select></td>' +
          '<td data-label="Jenis Masalah">' +
            '<select class="batch-table-input" data-field="klasterMasalah">' + U.buildOptions(boot.taxonomy.klasterMasalah, row.klasterMasalah) + '</select>' +
            '<input type="text" class="batch-table-input batch-klaster-custom ' + (row.klasterMasalah === 'Lainnya' ? '' : 'hidden') + '" data-field="klasterCustom" maxlength="80" placeholder="Tuliskan jenis masalah..." value="' + U.escapeHtml(row.klasterCustom || '') + '">' +
          '</td>' +
          '<td data-label="Prioritas"><select class="batch-table-input" data-field="tingkatUrgensi">' + U.buildOptions(boot.taxonomy.tingkatUrgensi, row.tingkatUrgensi) + '</select></td>' +
          '<td data-label="Status"><select class="batch-table-input" data-field="statusKasus">' + U.buildOptions(batchStatusOpts, row.statusKasus) + '</select></td>' +
          '<td class="batch-cell-wide" data-label="Cerita Kejadian"><input class="batch-table-input" data-field="kronologiSingkat" placeholder="Min. 10 huruf" value="' + U.escapeHtml(row.kronologiSingkat) + '"></td>' +
          '<td class="batch-cell-wide" data-label="Cara Penanganan"><input class="batch-table-input" data-field="langkahPenyelesaian" placeholder="Jika selesai" value="' + U.escapeHtml(row.langkahPenyelesaian) + '"></td>' +
          '<td class="batch-cell-action"><button type="button" class="btn btn-ghost btn-sm" data-remove-idx="' + idx + '">Hapus</button></td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="table-wrap batch-table-wrap">' +
        '<table class="data-table batch-entry-table">' +
          '<thead><tr>' +
            '<th>#</th><th>Tanggal (Opsional)</th><th>Wilayah</th><th>Provinsi</th><th>Inisial</th><th>Status Pelapor</th><th>Jenis Masalah</th><th>Prioritas</th><th>Status</th><th>Cerita Kejadian</th><th>Cara Penanganan</th><th>Aksi</th>' +
          '</tr></thead>' +
          '<tbody id="batch-tbody">' + rowsHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="batch-actions-bar">' +
        '<div class="batch-actions-left">' +
          '<button type="button" id="batch-add-row" class="btn btn-secondary btn-sm">+ Tambah Baris</button>' +
          '<button type="button" id="batch-dup-row" class="btn btn-secondary btn-sm">Duplikat Terakhir</button>' +
        '</div>' +
        '<button type="button" id="batch-submit-btn" class="btn btn-primary">' + U.escapeHtml(U.t('kolektif_submit_btn', 'Simpan Semua')) + ' (' + self.batchRows.length + ')</button>' +
      '</div>';

    var tbody = document.getElementById('batch-tbody');
    tbody.addEventListener('change', function(e) {
      var tr = e.target.closest('tr');
      if (!tr) return;
      var idx = parseInt(tr.getAttribute('data-row-idx'), 10);
      var field = e.target.getAttribute('data-field');
      if (field && self.batchRows[idx]) {
        self.batchRows[idx][field] = e.target.value;
        if (field === 'kodeWilayah' || field === 'klasterMasalah') {
          if (field === 'klasterMasalah' && e.target.value !== 'Lainnya') {
            self.batchRows[idx].klasterCustom = '';
          }
          self.renderBatchTablePanel(boot, defaultKode);
        }
      }
    });
    tbody.addEventListener('input', function(e) {
      var tr = e.target.closest('tr');
      if (!tr) return;
      var idx = parseInt(tr.getAttribute('data-row-idx'), 10);
      var field = e.target.getAttribute('data-field');
      if (field && self.batchRows[idx]) {
        self.batchRows[idx][field] = e.target.value;
      }
    });
    tbody.addEventListener('click', function(e) {
      var btn = e.target.closest('[data-remove-idx]');
      if (!btn) return;
      if (self.batchRows.length <= 1) {
        U.showToast('Minimal 1 baris.', 'error');
        return;
      }
      var idx = parseInt(btn.getAttribute('data-remove-idx'), 10);
      self.batchRows.splice(idx, 1);
      self.renderBatchTablePanel(boot, defaultKode);
    });

    document.getElementById('batch-add-row').addEventListener('click', function() {
      self.batchRows.push(self.createEmptyBatchRow(defaultKode, boot));
      self.renderBatchTablePanel(boot, defaultKode);
    });
    document.getElementById('batch-dup-row').addEventListener('click', function() {
      var last = self.batchRows[self.batchRows.length - 1];
      self.batchRows.push(JSON.parse(JSON.stringify(last)));
      self.renderBatchTablePanel(boot, defaultKode);
    });
    document.getElementById('batch-submit-btn').addEventListener('click', function() {
      var prepared = [];
      for (var i = 0; i < self.batchRows.length; i++) {
        var r = self.batchRows[i];
        var copy = JSON.parse(JSON.stringify(r));
        if (copy.klasterMasalah === 'Lainnya') {
          var detail = String(copy.klasterCustom || '').trim();
          if (!detail) {
            U.showToast('Baris #' + (i + 1) + ': harap tuliskan jenis masalah untuk opsi Lainnya.', 'error');
            return;
          }
          copy.klasterMasalah = 'Lainnya: ' + detail;
        }
        delete copy.klasterCustom;
        prepared.push(copy);
      }
      self.submitBatchItems(prepared, document.getElementById('batch-submit-btn'), function() {
        self.batchRows = [self.createEmptyBatchRow(defaultKode, boot)];
        self.renderBatchTablePanel(boot, defaultKode);
      });
    });
  },

  renderBatchFilePanel: function(boot, defaultKode) {
    var self = this;
    var U = window.AppUtils;
    var container = document.getElementById('batch-panel-container');
    var parsedItems = [];

    container.innerHTML =
      '<div class="batch-upload-bar">' +
        '<button type="button" id="download-excel-template" class="btn btn-secondary btn-sm">Unduh Template Excel (.xlsx)</button>' +
        '<input id="batch-file-input" class="batch-file-input" type="file" accept=".xlsx,.xls,.csv">' +
      '</div>' +
      '<p class="batch-template-hint">File Excel sudah dilengkapi kolom pilihan dropdown (<strong>Wilayah</strong>, <strong>Provinsi</strong>, <strong>Status Pelapor</strong>, <strong>Jenis Masalah</strong>, <strong>Prioritas</strong>, <strong>Status Kasus</strong>). Jika Anda menulis jenis masalah di luar pilihan sistem pada Excel, sistem otomatis memasukkannya ke kategori <strong>Lainnya</strong>.</p>' +
      '<div id="batch-file-preview"></div>';

    document.getElementById('download-excel-template').addEventListener('click', function() {
      self.downloadBatchExcelTemplate(boot, defaultKode);
    });

    document.getElementById('batch-file-input').addEventListener('change', function(e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var ext = file.name.split('.').pop().toLowerCase();

      var processMatrix = function(matrix) {
        if (!matrix || matrix.length < 2) {
          U.showToast('File kosong.', 'error');
          return;
        }
        parsedItems = [];
        for (var r = 1; r < matrix.length; r++) {
          var row = matrix[r];
          if (!row || row.every(function(c) { return String(c || '').trim() === ''; })) continue;
          var krono = String(row[7] || '').trim();
          var penang = String(row[8] || '').trim();
          if (r === 1 && krono.indexOf('Contoh cerita singkat kejadian') === 0 && penang.indexOf('Contoh cara penanganan') === 0) {
            continue;
          }
          parsedItems.push({
            kodeWilayah: String(row[0] || defaultKode).trim().toUpperCase(),
            provinsi: String(row[1] || '').trim(),
            inisialPelapor: String(row[2] || '').trim(),
            kategoriDiaspora: String(row[3] || '').trim(),
            klasterMasalah: String(row[4] || '').trim(),
            tingkatUrgensi: String(row[5] || '').trim(),
            statusKasus: String(row[6] || '').trim(),
            kronologiSingkat: krono,
            langkahPenyelesaian: penang,
            tanggalLapor: self.normalizeBatchDate(row[9])
          });
        }
        if (parsedItems.length === 0) {
          U.showToast('Tidak ada baris kasus valid untuk diimpor (isi minimal 1 baris di bawah header).', 'error');
          return;
        }
        var previewEl = document.getElementById('batch-file-preview');
        previewEl.innerHTML =
          '<div class="notice-banner"><div>Terbaca <strong>' + parsedItems.length + ' baris</strong> siap disimpan.</div></div>' +
          '<div class="table-wrap"><table class="data-table mobile-card-table"><thead><tr><th>#</th><th>Wilayah & Provinsi</th><th>Inisial</th><th>Jenis Masalah</th><th>Status</th><th>Cerita Kejadian</th></tr></thead><tbody>' +
          parsedItems.slice(0, 30).map(function(it, i) {
            return '<tr>' +
              '<td class="mono">' + (i + 1) + '</td>' +
              '<td><strong>' + U.escapeHtml(it.kodeWilayah) + '</strong><span class="subline">' + U.escapeHtml(it.provinsi) + '</span></td>' +
              '<td>' + U.escapeHtml(it.inisialPelapor) + '</td>' +
              '<td>' + U.escapeHtml(it.klasterMasalah) + '</td>' +
              '<td>' + U.escapeHtml(it.statusKasus) + '</td>' +
              '<td>' + U.escapeHtml(it.kronologiSingkat) + '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:12px;">' +
            '<button type="button" id="batch-file-submit-btn" class="btn btn-primary">' + U.escapeHtml(U.t('kolektif_submit_btn', 'Simpan Semua')) + ' (' + parsedItems.length + ')</button>' +
          '</div>';

        document.getElementById('batch-file-submit-btn').addEventListener('click', function() {
          self.submitBatchItems(parsedItems, document.getElementById('batch-file-submit-btn'), function() {
            previewEl.innerHTML = '';
            document.getElementById('batch-file-input').value = '';
          });
        });
      };

      if (ext === 'csv') {
        var reader = new FileReader();
        reader.onload = function(ev) { processMatrix(U.parseCsvText(ev.target.result)); };
        reader.readAsText(file, 'UTF-8');
      } else if (typeof XLSX !== 'undefined') {
        var readerX = new FileReader();
        readerX.onload = function(ev) {
          var wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          var sheet = wb.Sheets[wb.SheetNames[0]];
          processMatrix(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false }));
        };
        readerX.readAsArrayBuffer(file);
      } else {
        U.showToast('Gunakan format CSV.', 'error');
      }
    });
  },

  normalizeBatchDate: function(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    var mYmdSlash = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (mYmdSlash) {
      return mYmdSlash[1] + '-' + String(mYmdSlash[2]).padStart(2, '0') + '-' + String(mYmdSlash[3]).padStart(2, '0');
    }
    var mDmy = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (mDmy) {
      var yr = mDmy[3].length === 2 ? ('20' + mDmy[3]) : mDmy[3];
      var a = parseInt(mDmy[1], 10);
      var b = parseInt(mDmy[2], 10);
      var day = a;
      var mon = b;
      if (s.indexOf('/') !== -1 && b > 12 && a <= 12) {
        mon = a;
        day = b;
      }
      return yr + '-' + String(mon).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    }
    return s;
  },

  downloadBatchExcelTemplate: function(boot, defaultKode) {
    var U = window.AppUtils;
    var headers = [
      'KodeWilayah', 'Provinsi', 'InisialPelapor', 'KategoriDiaspora',
      'KlasterMasalah', 'TingkatUrgensi', 'StatusKasus', 'KronologiSingkat', 'LangkahPenyelesaian', 'TanggalLapor'
    ];
    var isWilayah = boot.user.peran === 'WILAYAH';
    var wObj = (boot.wilayahList || []).find(function(w) { return w.kodeWilayah === defaultKode; }) || boot.wilayahList[0];
    var sampleProv = wObj && wObj.daftarProvinsi[0] ? wObj.daftarProvinsi[0] : 'İstanbul';
    var sampleRow = [
      defaultKode, sampleProv, 'A.R.', 'S1',
      (boot.taxonomy.klasterMasalah || [])[0] || 'Keimigrasian & İkamet',
      (boot.taxonomy.tingkatUrgensi || [])[0] || 'Biasa',
      'Selesai',
      'Contoh cerita singkat kejadian minimal 10 karakter (baris contoh ini bisa ditimpa atau dihapus).',
      'Contoh cara penanganan.',
      '2026-10-15'
    ];

    if (typeof window.ExcelJS === 'undefined') {
      U.downloadCsv('template-input-banyak-kasus-ppit.csv', headers, [sampleRow]);
      U.showToast('Library Excel belum termuat, mengunduh template CSV sebagai cadangan.', '');
      return;
    }

    var kodeChoices = isWilayah
      ? [defaultKode]
      : (boot.wilayahList || []).map(function(w) { return w.kodeWilayah; });
    var provSet = {};
    var provChoices = [];
    var provSource = isWilayah && wObj ? [wObj] : (boot.wilayahList || []);
    provSource.forEach(function(w) {
      (w.daftarProvinsi || []).forEach(function(p) {
        if (p && !provSet[p]) {
          provSet[p] = true;
          provChoices.push(p);
        }
      });
    });
    var katChoices = (boot.taxonomy.kategoriDiaspora || ['S1', 'S2', 'S3', 'Pekerja', 'Keluarga/Umum']).slice();
    var klasterChoices = (boot.taxonomy.klasterMasalah || []).slice();
    var urgChoices = (boot.taxonomy.tingkatUrgensi || ['Biasa', 'Mendesak', 'Darurat']).slice();
    var statusChoices = (boot.taxonomy.statusKasus || []).filter(function(s) { return s !== 'Baru Masuk'; });

    var wb = new window.ExcelJS.Workbook();
    wb.creator = 'Advokasi PPIT';
    wb.created = new Date();

    var ws = wb.addWorksheet('InputKasus', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });
    var refWs = wb.addWorksheet('ReferensiPilihan');

    var colDefs = [
      { header: 'KodeWilayah', key: 'kodeWilayah', width: 14 },
      { header: 'Provinsi', key: 'provinsi', width: 18 },
      { header: 'InisialPelapor', key: 'inisialPelapor', width: 15 },
      { header: 'KategoriDiaspora', key: 'kategoriDiaspora', width: 18 },
      { header: 'KlasterMasalah', key: 'klasterMasalah', width: 26 },
      { header: 'TingkatUrgensi', key: 'tingkatUrgensi', width: 16 },
      { header: 'StatusKasus', key: 'statusKasus', width: 22 },
      { header: 'KronologiSingkat', key: 'kronologiSingkat', width: 46 },
      { header: 'LangkahPenyelesaian', key: 'langkahPenyelesaian', width: 46 },
      { header: 'TanggalLapor', key: 'tanggalLapor', width: 16 }
    ];
    ws.columns = colDefs;

    var headerRow = ws.getRow(1);
    headerRow.height = 30;
    for (var c = 1; c <= 10; c++) {
      var hCell = headerRow.getCell(c);
      hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001535' } };
      hCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      hCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      hCell.border = {
        top: { style: 'thin', color: { argb: 'FF001535' } },
        left: { style: 'thin', color: { argb: 'FF1E3A5F' } },
        right: { style: 'thin', color: { argb: 'FF1E3A5F' } },
        bottom: { style: 'medium', color: { argb: 'FFFACA2A' } }
      };
    }

    var refLists = [
      { title: 'KodeWilayah', colLetter: 'A', wsCol: 1, items: kodeChoices },
      { title: 'Provinsi', colLetter: 'B', wsCol: 2, items: provChoices },
      { title: 'KategoriDiaspora', colLetter: 'C', wsCol: 4, items: katChoices },
      { title: 'KlasterMasalah', colLetter: 'D', wsCol: 5, items: klasterChoices },
      { title: 'TingkatUrgensi', colLetter: 'E', wsCol: 6, items: urgChoices },
      { title: 'StatusKasus', colLetter: 'F', wsCol: 7, items: statusChoices }
    ];
    refWs.columns = refLists.map(function(rl) {
      return { header: rl.title, width: 26 };
    });
    var refHeader = refWs.getRow(1);
    refHeader.height = 24;
    for (var rc = 1; rc <= refLists.length; rc++) {
      var rCell = refHeader.getCell(rc);
      rCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001535' } };
      rCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      rCell.alignment = { vertical: 'middle', horizontal: 'center' };
    }
    refLists.forEach(function(rl, listIdx) {
      rl.items.forEach(function(val, itemIdx) {
        refWs.getCell(2 + itemIdx, listIdx + 1).value = val;
      });
    });

    ws.getRow(2).values = sampleRow;
    var maxTemplateRows = 151;
    var thinBorder = {
      top: { style: 'thin', color: { argb: 'FFD5DDE8' } },
      left: { style: 'thin', color: { argb: 'FFD5DDE8' } },
      right: { style: 'thin', color: { argb: 'FFD5DDE8' } },
      bottom: { style: 'thin', color: { argb: 'FFD5DDE8' } }
    };

    for (var r = 2; r <= maxTemplateRows; r++) {
      var rowObj = ws.getRow(r);
      var isSample = (r === 2);
      var fillArgb = isSample ? 'FFFEF9E7' : (r % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFD');
      rowObj.height = isSample ? 36 : 24;
      for (var col = 1; col <= 10; col++) {
        var cell = rowObj.getCell(col);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fillArgb } };
        cell.font = {
          name: 'Calibri',
          size: 10,
          italic: isSample,
          color: { argb: isSample ? 'FF475569' : 'FF0F172A' }
        };
        var isCenter = (col === 1 || col === 3 || col === 10);
        cell.alignment = {
          vertical: 'middle',
          horizontal: isCenter ? 'center' : 'left',
          wrapText: true
        };
        cell.border = thinBorder;
        if (col === 10) cell.numFmt = '@';
      }
    }

    refLists.forEach(function(rl) {
      if (!rl.items || rl.items.length === 0) return;
      var rangeRef = 'ReferensiPilihan!$' + rl.colLetter + '$2:$' + rl.colLetter + '$' + (1 + rl.items.length);
      var dvObj = {
        type: 'list',
        allowBlank: true,
        formulae: [rangeRef],
        showErrorMessage: true,
        errorStyle: 'warning',
        errorTitle: 'Pilihan Standar (' + rl.title + ')',
        error: 'Disarankan memilih nilai dari daftar dropdown agar terbaca tepat saat diunggah.'
      };
      for (var r = 2; r <= maxTemplateRows; r++) {
        ws.getCell(r, rl.wsCol).dataValidation = dvObj;
      }
    });

    wb.xlsx.writeBuffer()
      .then(function(buf) {
        var blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'template-input-banyak-kasus-ppit.xlsx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function() { URL.revokeObjectURL(url); }, 1500);
        U.showToast('Template Excel (.xlsx) dengan pilihan dropdown berhasil diunduh.', 'success');
      })
      .catch(function() {
        U.downloadCsv('template-input-banyak-kasus-ppit.csv', headers, [sampleRow]);
        U.showToast('Gagal membuat .xlsx di browser ini, mengunduh template CSV.', '');
      });
  },

  submitBatchItems: function(items, btn, onDone) {
    var U = window.AppUtils;
    var periode = document.getElementById('batch-periode').value;
    btn.disabled = true;
    var oldText = btn.textContent;
    btn.textContent = 'Mengimpor...';

    window.AppApi.call('createBatchCases', { periode: periode, items: items })
      .then(function(res) {
        window.AppApi.invalidateCache(['dashboard:', 'cases:', 'lpj:', 'ticket:']);
        U.showToast('Berhasil menyimpan ' + res.insertedCount + ' kasus.', 'success');
        if (typeof onDone === 'function') onDone();
      })
      .catch(function(err) {
        U.showToast(err.message, 'error');
      })
      .finally(function() {
        btn.disabled = false;
        btn.textContent = oldText;
      });
  },

  /* ===================== 3. DAFTAR & KELOLA KASUS ===================== */
  renderKasus: function(forceRefresh) {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;

    var isSuper = boot.user.peran === 'SUPER_ADMIN';
    var f = self.caseFilters;
    if (!isSuper) f.wilayah = boot.user.kodeWilayah;

    var wilayahOpts = [{ value: 'ALL', label: 'Semua Wilayah' }].concat(
      (boot.wilayahList || []).map(function(w) { return { value: w.kodeWilayah, label: w.namaWilayah }; })
    );
    var periodeOpts = [{ value: 'ALL', label: 'Semua Periode' }].concat(
      (boot.periods || []).map(function(p) { return { value: p.namaPeriode, label: p.namaPeriode }; })
    );

    var quickMode = f.izinEdit === 'Menunggu Izin'
      ? 'IZIN_PUSAT'
      : (f.urgensi === 'Darurat' ? 'DARURAT' : (f.status !== 'ALL' ? f.status : 'ALL'));

    main.innerHTML =
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('kasus_title', 'Daftar Kasus')) + '</h1>' +
      '</div>' +

      '<div class="card">' +
        '<div id="cases-izin-alert" class="hidden"></div>' +
        '<div class="quick-pills" id="case-quick-pills">' +
          '<button type="button" class="quick-pill ' + (quickMode === 'ALL' ? 'active' : '') + '" data-qfilter="ALL">Semua</button>' +
          '<button type="button" class="quick-pill ' + (quickMode === 'DARURAT' ? 'active' : '') + '" data-qfilter="DARURAT">Darurat</button>' +
          '<button type="button" class="quick-pill ' + (quickMode === 'Diteruskan ke Pusat' ? 'active' : '') + '" data-qfilter="Diteruskan ke Pusat">Diteruskan ke Pusat</button>' +
          '<button type="button" class="quick-pill ' + (quickMode === 'Sedang Berjalan' ? 'active' : '') + '" data-qfilter="Sedang Berjalan">Berjalan</button>' +
          '<button type="button" class="quick-pill ' + (quickMode === 'Selesai' ? 'active' : '') + '" data-qfilter="Selesai">Selesai</button>' +
          '<button type="button" class="quick-pill ' + (quickMode === 'IZIN_PUSAT' ? 'active' : '') + '" data-qfilter="IZIN_PUSAT" id="quick-pill-izin">' + (isSuper ? 'Menunggu Izin Wilayah' : 'Permintaan Izin Pusat') + '</button>' +
        '</div>' +

        '<div class="filter-bar">' +
          '<input id="case-search" type="search" placeholder="Cari nomor laporan, provinsi, kata kunci..." value="' + U.escapeHtml(f.search) + '">' +
          (isSuper ? '<select id="case-wilayah">' + U.buildOptions(wilayahOpts, f.wilayah) + '</select>' : '<select id="case-periode">' + U.buildOptions(periodeOpts, f.periode) + '</select>') +
          '<select id="case-klaster">' + U.buildOptions(boot.taxonomy.klasterMasalah, f.klaster, 'Semua Jenis Masalah') + '</select>' +
          '<select id="case-urgensi">' + U.buildOptions(boot.taxonomy.tingkatUrgensi, f.urgensi, 'Semua Prioritas') + '</select>' +
          '<select id="case-status">' + U.buildOptions(boot.taxonomy.statusKasus, f.status, 'Semua Status') + '</select>' +
        '</div>' +
        (isSuper ? '<div style="margin-bottom:10px;max-width:210px;"><select id="case-periode" style="width:100%;padding:7px 10px;border:1px solid var(--border-strong);border-radius:8px;background:#fff;font-size:0.82rem;">' + U.buildOptions(periodeOpts, f.periode) + '</select></div>' : '') +
        '<div id="cases-table-container"><div class="empty-state">Memuat data...</div></div>' +
      '</div>';

    var reload = function(resetOffset) {
      if (resetOffset) f.offset = 0;
      self.fetchAndRenderCases(forceRefresh);
    };

    document.getElementById('case-quick-pills').addEventListener('click', function(e) {
      var btn = e.target.closest('[data-qfilter]');
      if (!btn) return;
      var q = btn.getAttribute('data-qfilter');
      if (q === 'ALL') { f.urgensi = 'ALL'; f.status = 'ALL'; f.izinEdit = 'ALL'; }
      else if (q === 'DARURAT') { f.urgensi = 'Darurat'; f.status = 'ALL'; f.izinEdit = 'ALL'; }
      else if (q === 'IZIN_PUSAT') { f.izinEdit = 'Menunggu Izin'; f.urgensi = 'ALL'; f.status = 'ALL'; }
      else { f.urgensi = 'ALL'; f.status = q; f.izinEdit = 'ALL'; }
      f.offset = 0;
      self.renderKasus(false);
    });

    var searchTimer = null;
    document.getElementById('case-search').addEventListener('input', function(e) {
      f.search = e.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function() { reload(true); }, 300);
    });
    if (isSuper) {
      document.getElementById('case-wilayah').addEventListener('change', function(e) { f.wilayah = e.target.value; reload(true); });
    }
    document.getElementById('case-periode').addEventListener('change', function(e) { f.periode = e.target.value; reload(true); });
    document.getElementById('case-klaster').addEventListener('change', function(e) { f.klaster = e.target.value; reload(true); });
    document.getElementById('case-urgensi').addEventListener('change', function(e) { f.urgensi = e.target.value; reload(true); });
    document.getElementById('case-status').addEventListener('change', function(e) { f.status = e.target.value; reload(true); });

    self.fetchAndRenderCases(forceRefresh);
  },

  fetchAndRenderCases: function(forceRefresh) {
    var self = this;
    var U = window.AppUtils;
    var f = self.caseFilters;
    var cacheKey = 'cases:' + JSON.stringify(f);

    window.AppApi.call('listCases', f, { cacheKey: cacheKey, forceRefresh: Boolean(forceRefresh) })
      .then(function(data) {
        var box = document.getElementById('cases-table-container');
        if (!box) return;
        var boot = window.App.bootstrap;
        var isSuper = boot && boot.user && boot.user.peran === 'SUPER_ADMIN';
        var pendingIzinCount = Number(data.pendingIzinCount || 0);
        var izinPill = document.getElementById('quick-pill-izin');
        if (izinPill) {
          var baseLbl = isSuper ? 'Menunggu Izin Wilayah' : 'Permintaan Izin Pusat';
          izinPill.textContent = pendingIzinCount > 0 ? (baseLbl + ' (' + pendingIzinCount + ')') : baseLbl;
        }
        var alertEl = document.getElementById('cases-izin-alert');
        if (alertEl) {
          if (pendingIzinCount > 0) {
            alertEl.className = 'izin-alert-banner' + (isSuper ? ' is-central' : '');
            alertEl.innerHTML =
              '<div>' +
                (isSuper
                  ? ('Terdapat <strong>' + pendingIzinCount + '</strong> usulan perubahan/hapus kasus yang menunggu persetujuan PPI Wilayah.')
                  : ('Ada <strong>' + pendingIzinCount + '</strong> permintaan izin perubahan/hapus dari PPIT Pusat pada kasus wilayah Anda.')) +
              '</div>' +
              (f.izinEdit === 'Menunggu Izin'
                ? '<button type="button" id="izin-alert-reset-btn" class="btn btn-secondary btn-sm">Tampilkan Semua</button>'
                : '<button type="button" id="izin-alert-filter-btn" class="btn btn-primary btn-sm">' + (isSuper ? 'Lihat Usulan Menunggu' : 'Tinjau Permintaan') + '</button>');
            var goFilterBtn = document.getElementById('izin-alert-filter-btn');
            if (goFilterBtn) {
              goFilterBtn.addEventListener('click', function() {
                f.izinEdit = 'Menunggu Izin';
                f.urgensi = 'ALL';
                f.status = 'ALL';
                f.offset = 0;
                self.renderKasus(false);
              });
            }
            var resetFilterBtn = document.getElementById('izin-alert-reset-btn');
            if (resetFilterBtn) {
              resetFilterBtn.addEventListener('click', function() {
                f.izinEdit = 'ALL';
                f.offset = 0;
                self.renderKasus(false);
              });
            }
          } else {
            alertEl.className = 'hidden';
            alertEl.innerHTML = '';
          }
        }

        if (!data.items || data.items.length === 0) {
          box.innerHTML = '<div class="empty-state">' + U.escapeHtml(U.t('kasus_empty', 'Tidak ada kasus yang cocok.')) + '</div>';
          return;
        }

        var btnLabel = U.t('kasus_btn_manage', 'Kelola');
        var rowsHtml = data.items.map(function(item) {
          var isDaruratAktif = item.tingkatUrgensi === 'Darurat' && String(item.statusKasus).indexOf('Selesai') !== 0;
          var izin = item.izinEditPusat || {};
          var izinBadgeHtml = '';
          if (izin.status === 'Menunggu Izin') {
            izinBadgeHtml = izin.action === 'DELETE'
              ? '<div><span class="izin-mini-badge is-delete">Usulan Hapus Pusat</span></div>'
              : '<div><span class="izin-mini-badge is-pending">Usulan Edit Pusat</span></div>';
          } else if (izin.status === 'Disetujui' && String(item.statusKasus).indexOf('Selesai') !== 0 && item.statusKasus !== 'Diteruskan ke Pusat') {
            izinBadgeHtml = '<div><span class="izin-mini-badge is-approved">Izin Pusat s/d Selesai</span></div>';
          } else if (izin.status === 'Ditolak' && isSuper) {
            izinBadgeHtml = '<div><span class="izin-mini-badge is-rejected">Usulan Ditolak Wilayah</span></div>';
          }
          return (
            '<tr class="row-clickable ' + (isDaruratAktif ? 'row-darurat' : '') + '" data-ticket="' + U.escapeHtml(item.nomorTiket) + '">' +
              '<td><strong class="mono">' + U.escapeHtml(item.nomorTiket) + '</strong><span class="subline">' + U.escapeHtml(item.tanggalLapor.slice(0, 10)) + ' &bull; ' + U.escapeHtml(item.periode) + '</span></td>' +
              '<td><strong>' + U.escapeHtml(item.namaWilayah) + '</strong><span class="subline">' + U.escapeHtml(item.provinsi) + ' &bull; ' + U.escapeHtml(item.inisialPelapor) + ' (' + U.escapeHtml(item.kategoriDiaspora) + ')</span></td>' +
              '<td><strong>' + U.escapeHtml(item.klasterMasalah) + '</strong><span class="subline">' + U.escapeHtml(item.kronologiSingkat) + '</span></td>' +
              '<td>' + U.caseStatusPair(item.tingkatUrgensi, item.statusKasus) + izinBadgeHtml + '</td>' +
              '<td><button type="button" class="btn btn-secondary btn-sm" data-open-ticket="' + U.escapeHtml(item.nomorTiket) + '">' + U.escapeHtml(btnLabel) + '</button></td>' +
            '</tr>'
          );
        }).join('');

        var startNum = data.offset + 1;
        var endNum = Math.min(data.offset + data.items.length, data.total);

        box.innerHTML =
          '<div class="table-wrap">' +
            '<table class="data-table mobile-card-table">' +
              '<thead><tr><th>Laporan &amp; Tanggal</th><th>Wilayah &amp; Pelapor</th><th>Masalah &amp; Cerita</th><th>Status</th><th>Aksi</th></tr></thead>' +
              '<tbody id="cases-tbody">' + rowsHtml + '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="pagination-bar">' +
            '<span>' + startNum + '–' + endNum + ' dari ' + data.total + ' kasus</span>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" id="cases-prev" class="btn btn-secondary btn-sm" ' + (data.offset <= 0 ? 'disabled' : '') + '>Sebelumnya</button>' +
              '<button type="button" id="cases-next" class="btn btn-secondary btn-sm" ' + (endNum >= data.total ? 'disabled' : '') + '>Berikutnya</button>' +
            '</div>' +
          '</div>';

        var itemsById = {};
        data.items.forEach(function(it) { itemsById[it.nomorTiket] = it; });

        document.getElementById('cases-tbody').addEventListener('click', function(e) {
          var rowEl = e.target.closest('[data-ticket]');
          if (!rowEl) return;
          var ticketId = rowEl.getAttribute('data-ticket');
          if (itemsById[ticketId]) self.openCaseModal(itemsById[ticketId]);
        });

        var prevBtn = document.getElementById('cases-prev');
        var nextBtn = document.getElementById('cases-next');
        if (prevBtn) prevBtn.addEventListener('click', function() {
          f.offset = Math.max(0, f.offset - f.limit);
          self.fetchAndRenderCases(false);
        });
        if (nextBtn) nextBtn.addEventListener('click', function() {
          f.offset = f.offset + f.limit;
          self.fetchAndRenderCases(false);
        });
      })
      .catch(function(err) {
        U.showToast(err.message, 'error');
      });
  },

  openCaseModal: function(item) {
    var self = this;
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    var currentStatus = String(item.statusKasus).indexOf('Selesai') === 0 ? 'Selesai' : item.statusKasus;
    var isSuper = String(boot.user.peran || '').toUpperCase() === 'SUPER_ADMIN';
    var isWilayahOwner = String(boot.user.peran || '').toUpperCase() === 'WILAYAH' && item.kodeWilayah === boot.user.kodeWilayah;
    var izin = item.izinEditPusat || {};
    var isPstOrEscalated = item.kodeWilayah === 'PST' || currentStatus === 'Diteruskan ke Pusat';
    var hasActiveApproval = izin.status === 'Disetujui' && currentStatus !== 'Selesai' && !isPstOrEscalated;
    var centralCanDirect = isSuper && (isPstOrEscalated || hasActiveApproval);
    var centralNeedsRequest = isSuper && !centralCanDirect;

    // Jika Pusat punya usulan UPDATE tertunda, pra-isi form sesuai usulan tersebut agar bisa ditinjau/diubah ulang
    var hasPendingUpdate = isSuper && centralNeedsRequest && izin.status === 'Menunggu Izin' && izin.action === 'UPDATE' && izin.changes;
    var initUrgensi = hasPendingUpdate ? izin.changes.tingkatUrgensi : item.tingkatUrgensi;
    var initStatus = hasPendingUpdate ? izin.changes.statusKasus : currentStatus;
    var initLangkah = hasPendingUpdate ? izin.changes.langkahPenyelesaian : item.langkahPenyelesaian;
    var initAjukan = hasPendingUpdate
      ? Boolean(izin.changes.ajukanBankSolusi)
      : (item.statusBankSolusi === 'Menunggu Validasi' || item.statusBankSolusi === 'Menunggu Persetujuan');

    var permissionSectionHtml = '';
    if (isSuper) {
      if (centralNeedsRequest) {
        if (izin.status === 'Menunggu Izin') {
          var pendingDesc = izin.action === 'DELETE'
            ? 'Pengajuan <strong>HAPUS KASUS</strong> sedang menunggu persetujuan <strong>' + U.escapeHtml(item.namaWilayah) + '</strong>.'
            : 'Usulan perubahan sedang menunggu persetujuan <strong>' + U.escapeHtml(item.namaWilayah) + '</strong> (diajukan ' + U.escapeHtml(izin.requestedAt || '') + '). Anda masih dapat memperbarui isi usulan lalu simpan ulang, atau membatalkannya.';
          permissionSectionHtml =
            '<div class="izin-flow-box is-waiting">' +
              '<div>' + pendingDesc + '</div>' +
              (izin.reason ? '<div style="margin-top:4px;"><em>Alasan Anda: ' + U.escapeHtml(izin.reason) + '</em></div>' : '') +
              '<div style="margin-top:8px;"><button type="button" id="modal-cancel-request-btn" class="btn btn-secondary btn-sm">Batalkan Pengajuan</button></div>' +
            '</div>';
        } else if (izin.status === 'Ditolak') {
          permissionSectionHtml =
            '<div class="izin-flow-box is-rejected">' +
              '<strong>Usulan terakhir ditolak</strong> oleh ' + U.escapeHtml(izin.rejectedBy || item.namaWilayah) +
              (izin.reason ? ' dengan alasan: "' + U.escapeHtml(izin.reason) + '"' : '.') +
              ' Anda tetap dapat mengisi perubahan di bawah untuk mengajukan ulang.' +
            '</div>';
        } else {
          permissionSectionHtml =
            '<div class="izin-flow-box">' +
              'Kasus ini milik <strong>' + U.escapeHtml(item.namaWilayah) + '</strong> dan belum berstatus <strong>Diteruskan ke Pusat</strong>. ' +
              'Form edit &amp; tombol Hapus tetap bisa diisi, namun perubahan/penghapusan akan dikirim sebagai <strong>permintaan izin beserta detail perubahan</strong> ke ' + U.escapeHtml(item.namaWilayah) + '. Jika disetujui, izin berlaku hingga kasus berstatus <strong>Selesai</strong>.' +
            '</div>';
        }
      } else if (hasActiveApproval) {
        permissionSectionHtml =
          '<div class="izin-flow-box is-direct">' +
            'Izin edit dari <strong>' + U.escapeHtml(item.namaWilayah) + '</strong> aktif hingga status kasus <strong>Selesai</strong>' +
            (izin.approvedBy ? ' (disetujui ' + U.escapeHtml(izin.approvedBy) + ').' : '.') +
          '</div>';
      } else {
        permissionSectionHtml =
          '<div class="izin-flow-box is-neutral">' +
            (item.kodeWilayah === 'PST'
              ? 'Kasus <strong>Non-PPIT (PST)</strong> — Akun Pusat memiliki akses edit &amp; hapus langsung.'
              : 'Kasus berstatus <strong>Diteruskan ke Pusat</strong> — Akun Pusat memiliki akses edit &amp; hapus langsung tanpa izin wilayah.') +
          '</div>';
      }
    } else if (isWilayahOwner) {
      if (izin.status === 'Menunggu Izin') {
        var reqIsDelete = izin.action === 'DELETE';
        var diffHtml = '';
        if (reqIsDelete) {
          diffHtml =
            '<div class="izin-diff-row" style="border-color:#fca5a5;">' +
              '<div class="izin-diff-label" style="color:#991b1b;">Tindakan yang Diajukan Pusat</div>' +
              '<div style="color:#991b1b;font-weight:700;">HAPUS PERMANEN KASUS ' + U.escapeHtml(item.nomorTiket) + '</div>' +
            '</div>';
        } else {
          var ch = izin.changes || {};
          var pv = izin.prev || {};
          var diffRows = [];
          if (ch.tingkatUrgensi && ch.tingkatUrgensi !== (pv.tingkatUrgensi || item.tingkatUrgensi)) {
            diffRows.push(
              '<div class="izin-diff-row"><div class="izin-diff-label">Tingkat Prioritas</div>' +
              '<div class="izin-diff-vals"><span class="izin-diff-old">' + U.escapeHtml(pv.tingkatUrgensi || item.tingkatUrgensi) + '</span>' +
              '<span class="izin-diff-arrow">&rarr;</span><span class="izin-diff-new">' + U.escapeHtml(ch.tingkatUrgensi) + '</span></div></div>'
            );
          }
          if (ch.statusKasus && ch.statusKasus !== (pv.statusKasus || currentStatus)) {
            diffRows.push(
              '<div class="izin-diff-row"><div class="izin-diff-label">Status Kasus</div>' +
              '<div class="izin-diff-vals"><span class="izin-diff-old">' + U.escapeHtml(pv.statusKasus || currentStatus) + '</span>' +
              '<span class="izin-diff-arrow">&rarr;</span><span class="izin-diff-new">' + U.escapeHtml(ch.statusKasus) + '</span></div></div>'
            );
          }
          if ((ch.langkahPenyelesaian || '') !== (pv.langkahPenyelesaian || item.langkahPenyelesaian || '')) {
            diffRows.push(
              '<div class="izin-diff-row"><div class="izin-diff-label">Cara Penanganan</div>' +
              '<div class="izin-diff-vals"><span class="izin-diff-old">' + U.escapeHtml(pv.langkahPenyelesaian || item.langkahPenyelesaian || '(kosong)') + '</span>' +
              '<span class="izin-diff-arrow">&rarr;</span><span class="izin-diff-new">' + U.escapeHtml(ch.langkahPenyelesaian || '(kosong)') + '</span></div></div>'
            );
          }
          var pvAjukan = (pv.statusBankSolusi === 'Menunggu Validasi' || pv.statusBankSolusi === 'Menunggu Persetujuan');
          if (Boolean(ch.ajukanBankSolusi) !== pvAjukan) {
            diffRows.push(
              '<div class="izin-diff-row"><div class="izin-diff-label">Usulkan ke Bank Solusi</div>' +
              '<div class="izin-diff-vals"><span class="izin-diff-old">' + (pvAjukan ? 'Ya' : 'Tidak') + '</span>' +
              '<span class="izin-diff-arrow">&rarr;</span><span class="izin-diff-new">' + (ch.ajukanBankSolusi ? 'Ya' : 'Tidak') + '</span></div></div>'
            );
          }
          diffHtml = '<div class="izin-diff-list">' + (diffRows.join('') || '<div class="izin-diff-row">Tidak ada perbedaan kolom utama.</div>') + '</div>';
        }
        var expiryExplain = reqIsDelete
          ? 'Jika diizinkan, kasus ini akan langsung dihapus permanen.'
          : ((izin.changes && izin.changes.statusKasus === 'Selesai')
            ? 'Jika diizinkan, perubahan langsung diterapkan dan izin otomatis berakhir karena status kasus menjadi Selesai.'
            : 'Jika diizinkan, perubahan langsung diterapkan dan Pusat memiliki izin edit lanjutan hingga kasus berstatus Selesai.');

        permissionSectionHtml =
          '<div class="izin-review-card ' + (reqIsDelete ? 'is-delete-req' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<strong style="color:var(--ink-strong);font-size:0.9rem;">Permintaan Izin dari PPIT Pusat</strong>' +
              '<span class="mono" style="font-size:0.75rem;color:var(--ink-muted);">' + U.escapeHtml(izin.requestedBy || 'admin_pusat') + ' &bull; ' + U.escapeHtml(izin.requestedAt || '') + '</span>' +
            '</div>' +
            (izin.reason ? '<div style="font-size:0.82rem;"><strong>Catatan Pusat:</strong> ' + U.escapeHtml(izin.reason) + '</div>' : '') +
            diffHtml +
            '<div style="font-size:0.78rem;color:var(--ink-secondary);">' + expiryExplain + '</div>' +
            '<input id="modal-reject-reason" type="text" placeholder="Alasan penolakan (opsional jika ditolak)..." style="padding:7px 10px;border:1px solid var(--border-strong);border-radius:7px;background:#fff;font-size:0.82rem;">' +
            '<div class="izin-review-actions">' +
              '<button type="button" id="modal-approve-req-btn" class="btn ' + (reqIsDelete ? 'btn-danger' : 'btn-primary') + ' btn-sm">' + (reqIsDelete ? 'Izinkan &amp; Hapus Kasus' : 'Izinkan &amp; Terapkan Perubahan') + '</button>' +
              '<button type="button" id="modal-reject-req-btn" class="btn btn-secondary btn-sm">Tolak Permintaan</button>' +
            '</div>' +
          '</div>';
      } else if (hasActiveApproval) {
        permissionSectionHtml =
          '<div class="izin-flow-box is-direct" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">' +
            '<span>PPIT Pusat saat ini memiliki izin edit pada kasus ini sampai status kasus <strong>Selesai</strong>.</span>' +
            '<button type="button" id="modal-revoke-req-btn" class="btn btn-secondary btn-sm">Cabut Izin Pusat</button>' +
          '</div>';
      }
    }

    var bodyHtml =
      '<div class="form-stack">' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
          '<span class="badge badge-navy mono">' + U.escapeHtml(item.nomorTiket) + '</span>' +
          U.urgencyBadge(item.tingkatUrgensi) +
          U.statusBadge(item.statusKasus) +
        '</div>' +
        '<div style="font-size:0.84rem;color:var(--ink-muted);">' +
          '<strong>' + U.escapeHtml(item.namaWilayah) + '</strong> (' + U.escapeHtml(item.provinsi) + ') &bull; ' + U.escapeHtml(item.inisialPelapor) + ' (' + U.escapeHtml(item.kategoriDiaspora) + ') &bull; ' + U.escapeHtml(item.klasterMasalah) +
        '</div>' +
        permissionSectionHtml +
        '<div class="solusi-box"><strong>Cerita Kejadian:</strong><br>' + U.escapeHtml(item.kronologiSingkat) + '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group">' +
            '<label for="modal-case-urgensi">Tingkat Prioritas</label>' +
            '<select id="modal-case-urgensi">' + U.buildOptions(boot.taxonomy.tingkatUrgensi, initUrgensi) + '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="modal-case-status">Status Kasus</label>' +
            '<select id="modal-case-status">' + U.buildOptions(boot.taxonomy.statusKasus, initStatus) + '</select>' +
          '</div>' +
        '</div>' +
        '<div class="field-group">' +
          '<label for="modal-case-langkah">Cara Penanganan</label>' +
          '<textarea id="modal-case-langkah" rows="3" placeholder="Wajib diisi jika status Selesai...">' + U.escapeHtml(initLangkah) + '</textarea>' +
        '</div>' +
        (centralNeedsRequest
          ? '<div class="field-group">' +
              '<label for="modal-case-request-reason">Alasan Perubahan / Penghapusan untuk Wilayah (Opsional)</label>' +
              '<input id="modal-case-request-reason" type="text" placeholder="Contoh: Penyesuaian status setelah koordinasi..." value="' + U.escapeHtml(izin.status === 'Menunggu Izin' ? (izin.reason || '') : '') + '">' +
            '</div>'
          : '') +
        (item.statusBankSolusi !== 'Terbit'
          ? '<label style="display:flex;align-items:center;gap:8px;font-size:0.85rem;"><input id="modal-case-ajukan" type="checkbox" ' + (initAjukan ? 'checked' : '') + '> Usulkan ke Bank Solusi</label>'
          : '<div class="badge badge-selesai">Sudah ada di Bank Solusi</div>') +
      '</div>';

    var canDelete = isSuper || item.kodeWilayah === boot.user.kodeWilayah;
    var saveBtnLabel = centralNeedsRequest ? 'Ajukan Perubahan ke Wilayah' : 'Simpan';
    var deleteBtnLabel = centralNeedsRequest ? 'Ajukan Hapus Kasus' : 'Hapus Kasus';

    var footerHtml =
      (canDelete ? '<button type="button" id="modal-delete-case-btn" class="btn btn-danger" style="margin-right:auto;">' + deleteBtnLabel + '</button>' : '') +
      '<button type="button" id="modal-cancel-btn" class="btn btn-secondary">Tutup</button>' +
      '<button type="button" id="modal-save-case-btn" class="btn btn-primary">' + saveBtnLabel + '</button>';

    U.openModal(item.nomorTiket, bodyHtml, footerHtml);

    var cancelReqBtn = document.getElementById('modal-cancel-request-btn');
    if (cancelReqBtn) {
      cancelReqBtn.addEventListener('click', function() {
        cancelReqBtn.disabled = true;
        cancelReqBtn.textContent = 'Membatalkan...';
        window.AppApi.call('cancelCentralChangeRequest', { nomorTiket: item.nomorTiket })
          .then(function() {
            window.AppApi.invalidateCache(['cases:']);
            U.closeModal();
            U.showToast('Pengajuan perubahan dibatalkan.', 'success');
            self.fetchAndRenderCases(true);
          })
          .catch(function(err) {
            U.showToast(err.message, 'error');
            cancelReqBtn.disabled = false;
            cancelReqBtn.textContent = 'Batalkan Pengajuan';
          });
      });
    }

    var approveReqBtn = document.getElementById('modal-approve-req-btn');
    if (approveReqBtn) {
      approveReqBtn.addEventListener('click', function() {
        approveReqBtn.disabled = true;
        var rejectBtn = document.getElementById('modal-reject-req-btn');
        if (rejectBtn) rejectBtn.disabled = true;
        approveReqBtn.textContent = 'Memproses...';
        window.AppApi.call('respondCentralChangeRequest', { nomorTiket: item.nomorTiket, decision: 'setujui' })
          .then(function(res) {
            window.AppApi.invalidateCache(['dashboard:', 'cases:', 'pending', 'lpj:', 'ticket:']);
            U.closeModal();
            U.showToast((res && res.message) ? res.message : 'Permintaan Pusat disetujui & diterapkan.', 'success');
            self.fetchAndRenderCases(true);
          })
          .catch(function(err) {
            U.showToast(err.message, 'error');
            approveReqBtn.disabled = false;
            if (rejectBtn) rejectBtn.disabled = false;
            approveReqBtn.textContent = (izin.action === 'DELETE') ? 'Izinkan & Hapus Kasus' : 'Izinkan & Terapkan Perubahan';
          });
      });
    }

    var rejectReqBtn = document.getElementById('modal-reject-req-btn');
    if (rejectReqBtn) {
      rejectReqBtn.addEventListener('click', function() {
        var reasonInput = document.getElementById('modal-reject-reason');
        var reasonText = reasonInput ? reasonInput.value.trim() : '';
        rejectReqBtn.disabled = true;
        if (approveReqBtn) approveReqBtn.disabled = true;
        rejectReqBtn.textContent = 'Menolak...';
        window.AppApi.call('respondCentralChangeRequest', { nomorTiket: item.nomorTiket, decision: 'tolak', reason: reasonText })
          .then(function(res) {
            window.AppApi.invalidateCache(['cases:']);
            U.closeModal();
            U.showToast((res && res.message) ? res.message : 'Permintaan Pusat ditolak.', 'success');
            self.fetchAndRenderCases(true);
          })
          .catch(function(err) {
            U.showToast(err.message, 'error');
            rejectReqBtn.disabled = false;
            if (approveReqBtn) approveReqBtn.disabled = false;
            rejectReqBtn.textContent = 'Tolak Permintaan';
          });
      });
    }

    var revokeReqBtn = document.getElementById('modal-revoke-req-btn');
    if (revokeReqBtn) {
      revokeReqBtn.addEventListener('click', function() {
        revokeReqBtn.disabled = true;
        revokeReqBtn.textContent = 'Mencabut...';
        window.AppApi.call('respondCentralChangeRequest', { nomorTiket: item.nomorTiket, decision: 'cabut' })
          .then(function(res) {
            window.AppApi.invalidateCache(['cases:']);
            U.closeModal();
            U.showToast((res && res.message) ? res.message : 'Izin edit Pusat dicabut.', 'success');
            self.fetchAndRenderCases(true);
          })
          .catch(function(err) {
            U.showToast(err.message, 'error');
            revokeReqBtn.disabled = false;
            revokeReqBtn.textContent = 'Cabut Izin Pusat';
          });
      });
    }

    if (canDelete) {
      document.getElementById('modal-delete-case-btn').addEventListener('click', function() {
        var reasonEl = document.getElementById('modal-case-request-reason');
        var reasonVal = reasonEl ? reasonEl.value.trim() : '';
        if (centralNeedsRequest) {
          U.openConfirmModal(
            'Ajukan Hapus Kasus ' + item.nomorTiket,
            'Kasus ini milik ' + item.namaWilayah + ' dan belum diteruskan ke Pusat. Kirim permintaan izin hapus ke ' + item.namaWilayah + '? Kasus baru akan terhapus setelah disetujui.',
            'Ya, Kirim Izin Hapus',
            function(confirmBtn) {
              if (confirmBtn) {
                confirmBtn.disabled = true;
                confirmBtn.textContent = 'Mengirim...';
              }
              window.AppApi.call('submitCentralChangeRequest', {
                nomorTiket: item.nomorTiket,
                actionType: 'DELETE',
                reason: reasonVal
              })
                .then(function() {
                  window.AppApi.invalidateCache(['cases:']);
                  U.closeModal();
                  U.showToast('Permintaan hapus kasus dikirim ke ' + item.namaWilayah + '.', 'success');
                  self.fetchAndRenderCases(true);
                })
                .catch(function(err) {
                  U.showToast(err.message, 'error');
                  if (confirmBtn) {
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = 'Ya, Kirim Izin Hapus';
                  }
                });
            }
          );
          return;
        }

        var extraNote = item.statusBankSolusi === 'Terbit'
          ? ' (Panduan yang sudah terbit di Bank Solusi tetap tersimpan mandiri).'
          : '';
        U.openConfirmModal(
          'Hapus Kasus ' + item.nomorTiket,
          'Yakin ingin menghapus permanen kasus ' + item.nomorTiket + ' di ' + item.namaWilayah + '?' + extraNote,
          'Ya, Hapus Kasus',
          function(confirmBtn) {
            if (confirmBtn) {
              confirmBtn.disabled = true;
              confirmBtn.textContent = 'Menghapus...';
            }
            window.AppApi.call('deleteCase', { nomorTiket: item.nomorTiket })
              .then(function() {
                window.AppApi.invalidateCache(['dashboard:', 'cases:', 'pending', 'lpj:', 'ticket:']);
                U.closeModal();
                U.showToast('Kasus ' + item.nomorTiket + ' berhasil dihapus.', 'success');
                self.fetchAndRenderCases(true);
              })
              .catch(function(err) {
                U.showToast(err.message, 'error');
                if (confirmBtn) {
                  confirmBtn.disabled = false;
                  confirmBtn.textContent = 'Ya, Hapus Kasus';
                }
              });
          }
        );
      });
    }

    document.getElementById('modal-cancel-btn').addEventListener('click', U.closeModal);
    document.getElementById('modal-save-case-btn').addEventListener('click', function() {
      var btn = document.getElementById('modal-save-case-btn');
      btn.disabled = true;
      btn.textContent = centralNeedsRequest ? 'Mengirim Usulan...' : 'Menyimpan...';

      var ajukanEl = document.getElementById('modal-case-ajukan');
      var reasonEl = document.getElementById('modal-case-request-reason');
      var payload = {
        nomorTiket: item.nomorTiket,
        tingkatUrgensi: document.getElementById('modal-case-urgensi').value,
        statusKasus: document.getElementById('modal-case-status').value,
        langkahPenyelesaian: document.getElementById('modal-case-langkah').value.trim(),
        ajukanBankSolusi: ajukanEl ? ajukanEl.checked : false
      };

      if (centralNeedsRequest) {
        payload.actionType = 'UPDATE';
        payload.reason = reasonEl ? reasonEl.value.trim() : '';
        window.AppApi.call('submitCentralChangeRequest', payload)
          .then(function() {
            window.AppApi.invalidateCache(['cases:']);
            U.closeModal();
            U.showToast('Usulan perubahan dikirim ke ' + item.namaWilayah + ' untuk disetujui.', 'success');
            self.fetchAndRenderCases(true);
          })
          .catch(function(err) {
            U.showToast(err.message, 'error');
          })
          .finally(function() {
            if (document.getElementById('modal-save-case-btn')) {
              btn.disabled = false;
              btn.textContent = saveBtnLabel;
            }
          });
        return;
      }

      window.AppApi.call('updateCase', payload)
        .then(function(res) {
          window.AppApi.invalidateCache(['dashboard:', 'cases:', 'pending', 'lpj:']);
          U.closeModal();
          var msg = 'Kasus diperbarui.' + (res && res.message ? (' ' + res.message) : '');
          U.showToast(msg, 'success');
          self.fetchAndRenderCases(true);
        })
        .catch(function(err) {
          U.showToast(err.message, 'error');
        })
        .finally(function() {
          if (document.getElementById('modal-save-case-btn')) {
            btn.disabled = false;
            btn.textContent = saveBtnLabel;
          }
        });
    });
  },

  /* ===================== 4. BANK SOLUSI (TEASER + FULL-SCREEN READER) ===================== */
  renderSolusi: function(forceRefresh) {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;
    var f = self.solusiFilters;

    main.innerHTML =
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('solusi_title', 'Bank Solusi')) + '</h1>' +
      '</div>' +

      '<div class="card">' +
        '<div class="filter-bar" style="grid-template-columns:repeat(2,minmax(0,1fr));">' +
          '<input id="solusi-search" type="search" placeholder="Cari judul atau kata kunci..." value="' + U.escapeHtml(f.search) + '">' +
          '<select id="solusi-klaster">' + U.buildOptions(boot.taxonomy.klasterMasalah, f.klaster, 'Semua Jenis Masalah') + '</select>' +
          '<select id="solusi-kategori">' + U.buildOptions(boot.taxonomy.kategoriDiaspora, f.kategori, 'Semua Status Pelapor') + '</select>' +
        '</div>' +
        '<div id="solusi-list-box"><div class="empty-state">Memuat data...</div></div>' +
      '</div>';

    var timer = null;
    document.getElementById('solusi-search').addEventListener('input', function(e) {
      f.search = e.target.value;
      f.offset = 0;
      clearTimeout(timer);
      timer = setTimeout(function() { self.fetchAndRenderSolusi(false); }, 300);
    });
    document.getElementById('solusi-klaster').addEventListener('change', function(e) {
      f.klaster = e.target.value;
      f.offset = 0;
      self.fetchAndRenderSolusi(false);
    });
    document.getElementById('solusi-kategori').addEventListener('change', function(e) {
      f.kategori = e.target.value;
      f.offset = 0;
      self.fetchAndRenderSolusi(false);
    });

    self.fetchAndRenderSolusi(forceRefresh);
  },

  fetchAndRenderSolusi: function(forceRefresh) {
    var self = this;
    var U = window.AppUtils;
    var f = self.solusiFilters;
    var cacheKey = 'solusi:' + JSON.stringify(f);

    window.AppApi.call('listBankSolusi', f, { cacheKey: cacheKey, forceRefresh: Boolean(forceRefresh) })
      .then(function(data) {
        var box = document.getElementById('solusi-list-box');
        if (!box) return;
        if (!data.items || data.items.length === 0) {
          box.innerHTML = '<div class="empty-state">' + U.escapeHtml(U.t('solusi_empty', 'Belum ada contoh kasus yang diterbitkan.')) + '</div>';
          return;
        }

        var readMoreLabel = U.t('solusi_read_more', 'Baca Detail');
        var cardsById = {};
        var cardsHtml = data.items.map(function(s) {
          cardsById[s.idSolusi] = s;
          return (
            '<article class="solusi-card" data-solusi-id="' + U.escapeHtml(s.idSolusi) + '" tabindex="0">' +
              '<div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
                  '<span class="badge badge-navy mono">' + U.escapeHtml(s.idSolusi) + '</span>' +
                  '<span class="badge badge-rutin">' + U.escapeHtml(s.klasterMasalah) + '</span>' +
                '</div>' +
                '<h3 class="solusi-title" style="margin-top:8px;">' + U.escapeHtml(s.judulPreseden) + '</h3>' +
                '<p class="solusi-teaser" style="margin-top:5px;">' + U.escapeHtml(s.ringkasanKasus) + '</p>' +
              '</div>' +
              '<div class="solusi-card-foot">' +
                '<span>' + U.escapeHtml(s.namaWilayah) + ' &bull; ' + U.escapeHtml(s.tanggalTerbit.slice(0, 10)) + '</span>' +
                '<span class="solusi-read-cta">' + U.escapeHtml(readMoreLabel) + ' &rarr;</span>' +
              '</div>' +
            '</article>'
          );
        }).join('');

        var endNum = Math.min(data.offset + data.items.length, data.total);
        box.innerHTML =
          '<div id="solusi-grid-wrap" class="solusi-grid">' + cardsHtml + '</div>' +
          '<div class="pagination-bar">' +
            '<span>' + (data.offset + 1) + '–' + endNum + ' dari ' + data.total + ' contoh kasus</span>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" id="sol-prev" class="btn btn-secondary btn-sm" ' + (data.offset <= 0 ? 'disabled' : '') + '>Sebelumnya</button>' +
              '<button type="button" id="sol-next" class="btn btn-secondary btn-sm" ' + (endNum >= data.total ? 'disabled' : '') + '>Berikutnya</button>' +
            '</div>' +
          '</div>';

        document.getElementById('solusi-grid-wrap').addEventListener('click', function(e) {
          var card = e.target.closest('[data-solusi-id]');
          if (!card) return;
          var item = cardsById[card.getAttribute('data-solusi-id')];
          if (!item) return;
          var isSuper = String(window.App.bootstrap.user.peran || '').toUpperCase() === 'SUPER_ADMIN';
          var metaHtml =
            '<span class="badge badge-navy mono">' + U.escapeHtml(item.idSolusi) + '</span>' +
            '<span class="badge badge-rutin">' + U.escapeHtml(item.klasterMasalah) + '</span>' +
            '<span class="badge badge-rutin">' + U.escapeHtml(item.kategoriDiaspora) + '</span>' +
            '<span class="badge badge-rutin">' + U.escapeHtml(item.namaWilayah) + '</span>';
          var onDeleteSolusi = isSuper ? function() {
            U.openConfirmModal(
              'Hapus Bank Solusi ' + item.idSolusi,
              'Yakin ingin menghapus panduan "' + item.judulPreseden + '" (' + item.idSolusi + ') dari Bank Solusi?',
              'Ya, Hapus Solusi',
              function(confirmBtn) {
                if (confirmBtn) {
                  confirmBtn.disabled = true;
                  confirmBtn.textContent = 'Menghapus...';
                }
                window.AppApi.call('deleteBankSolusi', { idSolusi: item.idSolusi })
                  .then(function() {
                    window.AppApi.invalidateCache(['solusi:', 'dashboard:', 'cases:']);
                    U.closeModal();
                    U.closeFullscreenReader();
                    U.showToast('Panduan ' + item.idSolusi + ' dihapus dari Bank Solusi.', 'success');
                    self.fetchAndRenderSolusi(true);
                  })
                  .catch(function(err) {
                    U.showToast(err.message, 'error');
                    if (confirmBtn) {
                      confirmBtn.disabled = false;
                      confirmBtn.textContent = 'Ya, Hapus Solusi';
                    }
                  });
              }
            );
          } : null;
          U.openFullscreenReader(
            item.judulPreseden,
            metaHtml,
            item.ringkasanKasus,
            item.panduanPenyelesaian,
            item.nomorTiketAsal + ' • ' + item.tanggalTerbit.slice(0, 10),
            onDeleteSolusi
          );
        });

        document.getElementById('sol-prev').addEventListener('click', function() {
          f.offset = Math.max(0, f.offset - f.limit);
          self.fetchAndRenderSolusi(false);
        });
        document.getElementById('sol-next').addEventListener('click', function() {
          f.offset = f.offset + f.limit;
          self.fetchAndRenderSolusi(false);
        });
      })
      .catch(function(err) {
        U.showToast(err.message, 'error');
      });
  }
};
