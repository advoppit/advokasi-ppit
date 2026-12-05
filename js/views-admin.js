/**
 * js/views-admin.js — Unduh Laporan (LPJ) & Panel Super Admin (Persetujuan Solusi & Akun Wilayah)
 */
window.ViewsAdmin = {
  adminTab: 'validasi',

  /* ===================== 1. UNDUH LAPORAN LPJ (CSV / PDF) ===================== */
  renderLpj: function(forceRefresh) {
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;

    var isSuper = String(boot.user.peran || '').toUpperCase() === 'SUPER_ADMIN';
    var defaultPeriode = (boot.periods.find(function(p) { return p.statusAktif === 'Aktif'; }) || { namaPeriode: 'ALL' }).namaPeriode;
    var defaultWilayah = isSuper ? 'ALL' : boot.user.kodeWilayah;

    var periodeOpts = [{ value: 'ALL', label: 'Semua Periode' }].concat(
      (boot.periods || []).map(function(p) { return { value: p.namaPeriode, label: p.namaPeriode }; })
    );
    var wilayahOpts = [{ value: 'ALL', label: 'Seluruh Turki' }].concat(
      (boot.wilayahList || []).map(function(w) { return { value: w.kodeWilayah, label: w.namaWilayah }; })
    );

    main.innerHTML =
      '<div class="page-header no-print">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('lpj_title', 'Unduh Laporan (LPJ)')) + '</h1>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" id="lpj-download-csv" class="btn btn-secondary btn-sm">' + U.escapeHtml(U.t('lpj_btn_csv', 'Unduh File Excel (CSV)')) + '</button>' +
          '<button type="button" id="lpj-print-pdf" class="btn btn-primary btn-sm">' + U.escapeHtml(U.t('lpj_btn_pdf', 'Cetak / Simpan PDF')) + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="card no-print" style="margin-bottom:14px;">' +
        '<div class="form-grid-2">' +
          '<div class="field-group">' +
            '<label for="lpj-periode">Periode Kepengurusan</label>' +
            '<select id="lpj-periode">' + U.buildOptions(periodeOpts, defaultPeriode) + '</select>' +
          '</div>' +
          '<div class="field-group">' +
            '<label for="lpj-wilayah">Wilayah</label>' +
            '<select id="lpj-wilayah" ' + (isSuper ? '' : 'disabled') + '>' + U.buildOptions(wilayahOpts, defaultWilayah) + '</select>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="lpj-preview-area" class="card"><div class="empty-state">Memuat laporan...</div></div>';

    var latestData = null;
    var loadLpj = function(force) {
      var p = document.getElementById('lpj-periode').value;
      var w = document.getElementById('lpj-wilayah').value;
      var cacheKey = 'lpj:' + p + ':' + w;

      window.AppApi.call('exportLpjData', { periode: p, wilayah: w }, { cacheKey: cacheKey, forceRefresh: Boolean(force) })
        .then(function(data) {
          latestData = data;
          var s = data.summary || {};
          var shortWords = function(txt, maxWords) {
            var str = String(txt || '').trim();
            if (!str) return '';
            var parts = str.split(/\s+/);
            if (parts.length <= maxWords) return str;
            return parts.slice(0, maxWords).join(' ') + '...';
          };
          var rowsHtml = (data.items || []).map(function(it, idx) {
            var fullDetail =
              U.escapeHtml(it.kronologiSingkat) +
              (it.langkahPenyelesaian ? '<span class="subline"><strong>Penanganan:</strong> ' + U.escapeHtml(it.langkahPenyelesaian) + '</span>' : '');
            var printDetail =
              U.escapeHtml(shortWords(it.kronologiSingkat, 4)) +
              (it.langkahPenyelesaian ? '<span class="subline"><strong>Penanganan:</strong> ' + U.escapeHtml(shortWords(it.langkahPenyelesaian, 4)) + '</span>' : '');
            return (
              '<tr>' +
                '<td class="mono">' + (idx + 1) + '</td>' +
                '<td class="mono">' + U.escapeHtml(it.nomorTiket) + '<span class="subline">' + U.escapeHtml(it.tanggalLapor.slice(0, 10)) + '</span></td>' +
                '<td>' + U.escapeHtml(it.namaWilayah) + '<span class="subline">' + U.escapeHtml(it.provinsi) + '</span></td>' +
                '<td>' + U.escapeHtml(it.klasterMasalah) + '<span class="subline">' + U.escapeHtml(it.kategoriDiaspora) + ' &bull; ' + U.escapeHtml(it.inisialPelapor) + '</span></td>' +
                '<td>' + U.caseStatusPair(it.tingkatUrgensi, it.statusKasus) + '</td>' +
                '<td><span class="lpj-screen-only">' + fullDetail + '</span><span class="lpj-print-only">' + printDetail + '</span></td>' +
              '</tr>'
            );
          }).join('');

          var pctSelesai = (s.total || 0) > 0 ? Math.round(((s.selesai || 0) / s.total) * 100) : 0;

          document.getElementById('lpj-preview-area').innerHTML =
            '<div style="border-bottom:1px solid var(--border-strong);padding-bottom:10px;margin-bottom:14px;">' +
              '<div style="font-size:0.76rem;font-weight:700;color:var(--ink-muted);">Laporan Pertanggungjawaban Advokasi PPIT</div>' +
              '<h2 style="font-family:var(--font-serif);margin-top:3px;">Periode ' + U.escapeHtml(data.periode) + ' (' + U.escapeHtml(data.wilayah === 'ALL' ? 'Nasional' : data.wilayah) + ')</h2>' +
              '<div class="helper-text">' + U.escapeHtml(data.generatedAt) + '</div>' +
            '</div>' +
            '<div class="ledger-strip" style="margin-bottom:16px;">' +
              '<div class="ledger-cell ledger-cell-primary">' +
                '<div class="metric-label">Total Kasus</div>' +
                '<div class="metric-value">' + (s.total || 0) + '</div>' +
                '<div class="metric-foot">' + pctSelesai + '% tuntas</div>' +
              '</div>' +
              '<div class="ledger-cell">' +
                '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-navy"></span><span class="metric-label">Selesai</span></div>' +
                '<div class="metric-value">' + (s.selesai || 0) + '</div>' +
              '</div>' +
              '<div class="ledger-cell">' +
                '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-gold"></span><span class="metric-label">Masih Aktif</span></div>' +
                '<div class="metric-value">' + (s.aktif || 0) + '</div>' +
              '</div>' +
              '<div class="ledger-cell ' + ((s.darurat || 0) > 0 ? 'ledger-cell-urgent' : '') + '">' +
                '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-crimson"></span><span class="metric-label">Darurat</span></div>' +
                '<div class="metric-value">' + (s.darurat || 0) + '</div>' +
              '</div>' +
              '<div class="ledger-cell">' +
                '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-gold"></span><span class="metric-label">Diteruskan Pusat</span></div>' +
                '<div class="metric-value">' + (s.eskalasi || 0) + '</div>' +
              '</div>' +
            '</div>' +
            (rowsHtml
              ? '<div class="table-wrap"><table class="data-table mobile-card-table lpj-table"><thead><tr><th>#</th><th>Nomor Laporan</th><th>Wilayah</th><th>Masalah &amp; Pelapor</th><th>Status</th><th>Cerita &amp; Penanganan</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>'
              : '<div class="empty-state">Tidak ada kasus pada pilihan filter ini.</div>');
        })
        .catch(function(err) {
          U.showToast(err.message, 'error');
        });
    };

    document.getElementById('lpj-periode').addEventListener('change', function() { loadLpj(false); });
    document.getElementById('lpj-wilayah').addEventListener('change', function() { loadLpj(false); });
    document.getElementById('lpj-print-pdf').addEventListener('click', function() { window.print(); });
    document.getElementById('lpj-download-csv').addEventListener('click', function() {
      if (!latestData || !latestData.items || latestData.items.length === 0) {
        U.showToast('Belum ada data.', 'error');
        return;
      }
      var headers = [
        'NomorTiket', 'TanggalLapor', 'Periode', 'KodeWilayah', 'NamaWilayah', 'Provinsi',
        'InisialPelapor', 'KategoriDiaspora', 'KlasterMasalah', 'TingkatUrgensi',
        'StatusKasus', 'KronologiSingkat', 'LangkahPenyelesaian', 'StatusBankSolusi'
      ];
      var rows = latestData.items.map(function(it) {
        return [
          it.nomorTiket, it.tanggalLapor, it.periode, it.kodeWilayah, it.namaWilayah, it.provinsi,
          it.inisialPelapor, it.kategoriDiaspora, it.klasterMasalah, it.tingkatUrgensi,
          it.statusKasus, it.kronologiSingkat, it.langkahPenyelesaian, it.statusBankSolusi
        ];
      });
      U.downloadCsv('LPJ-Advokasi-PPIT-' + latestData.wilayah + '.csv', headers, rows);
    });

    loadLpj(forceRefresh);
  },

  /* ===================== 2. PANEL SUPER ADMIN PUSAT ===================== */
  renderAdmin: function(forceRefresh) {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    var U = window.AppUtils;
    if (!main || !boot) return;
    if (String(boot.user.peran || '').toUpperCase() !== 'SUPER_ADMIN') {
      main.innerHTML = '<div class="empty-state">Khusus Super Admin PPIT Pusat.</div>';
      return;
    }

    if (self.adminTab !== 'validasi' && self.adminTab !== 'akun') {
      self.adminTab = 'validasi';
    }

    main.innerHTML =
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('admin_title', 'Panel Super Admin')) + '</h1>' +
        '<div class="segmented">' +
          '<button type="button" data-atab="validasi" class="' + (self.adminTab === 'validasi' ? 'active' : '') + '">' + U.escapeHtml(U.t('admin_tab_validasi', 'Persetujuan Solusi')) + '</button>' +
          '<button type="button" data-atab="akun" class="' + (self.adminTab === 'akun' ? 'active' : '') + '">' + U.escapeHtml(U.t('admin_tab_akun', 'Akun Wilayah')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div id="admin-tab-body" class="card"></div>';

    main.querySelectorAll('[data-atab]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        self.adminTab = btn.getAttribute('data-atab');
        self.renderAdmin(false);
      });
    });

    if (self.adminTab === 'validasi') self.renderValidasiTab(forceRefresh);
    else self.renderAkunTab(forceRefresh);
  },

  renderValidasiTab: function(forceRefresh) {
    var self = this;
    var U = window.AppUtils;
    var box = document.getElementById('admin-tab-body');
    box.innerHTML = '<div class="empty-state">Memuat antrean...</div>';

    window.AppApi.call('listPendingSolutions', {}, { cacheKey: 'pending', forceRefresh: Boolean(forceRefresh) })
      .then(function(data) {
        var items = data.items || [];
        if (items.length === 0) {
          box.innerHTML = '<div class="empty-state">Tidak ada usulan contoh kasus yang menunggu persetujuan.</div>';
          return;
        }
        var itemsById = {};
        items.forEach(function(it) { itemsById[it.nomorTiket] = it; });

        box.innerHTML =
          '<div class="card-header-row"><div class="card-title">Antrean Persetujuan Solusi (' + items.length + ')</div></div>' +
          '<div class="table-wrap"><table class="data-table mobile-card-table"><thead><tr><th>Nomor Laporan</th><th>Wilayah &amp; Masalah</th><th>Cerita &amp; Penanganan</th><th>Aksi</th></tr></thead><tbody id="pending-sol-tbody">' +
          items.map(function(it) {
            return (
              '<tr>' +
                '<td class="mono"><strong>' + U.escapeHtml(it.nomorTiket) + '</strong></td>' +
                '<td><strong>' + U.escapeHtml(it.namaWilayah) + '</strong><span class="subline">' + U.escapeHtml(it.klasterMasalah) + ' (' + U.escapeHtml(it.kategoriDiaspora) + ')</span></td>' +
                '<td>' + U.escapeHtml(it.kronologiSingkat) + '<span class="subline"><strong>Penanganan:</strong> ' + U.escapeHtml(it.langkahPenyelesaian) + '</span></td>' +
                '<td><button type="button" class="btn btn-primary btn-sm" data-review-ticket="' + U.escapeHtml(it.nomorTiket) + '">Periksa</button></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table></div>';

        document.getElementById('pending-sol-tbody').addEventListener('click', function(e) {
          var btn = e.target.closest('[data-review-ticket]');
          if (!btn) return;
          var item = itemsById[btn.getAttribute('data-review-ticket')];
          if (item) self.openReviewSolutionModal(item);
        });
      })
      .catch(function(err) { U.showToast(err.message, 'error'); });
  },

  openReviewSolutionModal: function(item) {
    var self = this;
    var U = window.AppUtils;
    var bodyHtml =
      '<div class="form-stack">' +
        '<div class="field-group"><label for="pub-judul">Judul Contoh Kasus</label><input id="pub-judul" type="text" value="' + U.escapeHtml(item.klasterMasalah + ' — ' + item.provinsi) + '"></div>' +
        '<div class="field-group"><label for="pub-ringkasan">Ringkasan Kejadian (Tanpa Nama Pelapor)</label><textarea id="pub-ringkasan" rows="3">' + U.escapeHtml(item.kronologiSingkat) + '</textarea></div>' +
        '<div class="field-group"><label for="pub-panduan">Panduan Penanganan</label><textarea id="pub-panduan" rows="4">' + U.escapeHtml(item.langkahPenyelesaian) + '</textarea></div>' +
      '</div>';
    var footerHtml =
      '<button type="button" id="pub-reject-btn" class="btn btn-danger btn-sm">Tolak</button>' +
      '<button type="button" id="pub-publish-btn" class="btn btn-primary">Setujui &amp; Terbitkan</button>';

    U.openModal('Persetujuan Solusi — ' + item.nomorTiket, bodyHtml, footerHtml);

    document.getElementById('pub-reject-btn').addEventListener('click', function() {
      var btn = document.getElementById('pub-reject-btn');
      btn.disabled = true;
      window.AppApi.call('rejectBankSolusi', { nomorTiket: item.nomorTiket })
        .then(function() {
          window.AppApi.invalidateCache(['pending', 'cases:']);
          U.closeModal();
          U.showToast('Usulan dikembalikan.', 'success');
          self.renderValidasiTab(true);
        })
        .catch(function(err) { U.showToast(err.message, 'error'); })
        .finally(function() { btn.disabled = false; });
    });

    document.getElementById('pub-publish-btn').addEventListener('click', function() {
      var btn = document.getElementById('pub-publish-btn');
      btn.disabled = true;
      btn.textContent = 'Menerbitkan...';
      window.AppApi.call('publishToBankSolusi', {
        nomorTiket: item.nomorTiket,
        judulPreseden: document.getElementById('pub-judul').value.trim(),
        ringkasanKasus: document.getElementById('pub-ringkasan').value.trim(),
        panduanPenyelesaian: document.getElementById('pub-panduan').value.trim()
      })
        .then(function() {
          window.AppApi.invalidateCache(['pending', 'solusi:', 'dashboard:', 'cases:']);
          U.closeModal();
          U.showToast('Berhasil diterbitkan ke Bank Solusi.', 'success');
          self.renderValidasiTab(true);
        })
        .catch(function(err) { U.showToast(err.message, 'error'); })
        .finally(function() { btn.disabled = false; btn.textContent = 'Setujui & Terbitkan'; });
    });
  },

  renderAkunTab: function(forceRefresh) {
    var self = this;
    var U = window.AppUtils;
    var boot = window.App.bootstrap;
    var box = document.getElementById('admin-tab-body');
    box.innerHTML = '<div class="empty-state">Memuat daftar akun...</div>';

    window.AppApi.call('adminListUsers', {}, { cacheKey: 'admin:users', forceRefresh: Boolean(forceRefresh) })
      .then(function(data) {
        var users = data.users || [];
        var usersById = {};
        users.forEach(function(u) { usersById[u.username] = u; });

        box.innerHTML =
          '<div class="card-header-row">' +
            '<div class="card-title">Daftar Akun (' + users.length + ')</div>' +
            '<button type="button" id="btn-add-user" class="btn btn-primary btn-sm">+ Tambah Akun</button>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table mobile-card-table"><thead><tr><th>Username</th><th>Nama &amp; Gmail PIC</th><th>Peran &amp; Wilayah</th><th>Status &amp; Login</th><th>Aksi</th></tr></thead><tbody id="admin-users-tbody">' +
          users.map(function(u) {
            return (
              '<tr>' +
                '<td class="mono"><strong>' + U.escapeHtml(u.username) + '</strong></td>' +
                '<td>' + U.escapeHtml(u.namaTampilan) + '<span class="subline">' + U.escapeHtml(u.emailPic || 'Email PIC belum diatur') + '</span></td>' +
                '<td><span class="badge badge-navy">' + U.escapeHtml(u.peran) + '</span> <span class="mono">' + U.escapeHtml(u.kodeWilayah) + '</span></td>' +
                '<td>' + U.escapeHtml(u.statusAkun) + '<span class="subline">' + U.escapeHtml(u.terakhirLogin || '-') + '</span></td>' +
                '<td style="display:flex;gap:6px;flex-wrap:wrap;">' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-edit-user="' + U.escapeHtml(u.username) + '">Edit</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-reset-user="' + U.escapeHtml(u.username) + '">Reset Sandi</button>' +
                '</td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table></div>';

        document.getElementById('admin-users-tbody').addEventListener('click', function(e) {
          var resetBtn = e.target.closest('[data-reset-user]');
          if (resetBtn) {
            self.openResetPasswordModal(resetBtn.getAttribute('data-reset-user'));
            return;
          }
          var editBtn = e.target.closest('[data-edit-user]');
          if (editBtn) {
            self.openAddUserModal(boot, usersById[editBtn.getAttribute('data-edit-user')]);
          }
        });

        document.getElementById('btn-add-user').addEventListener('click', function() {
          self.openAddUserModal(boot, null);
        });
      })
      .catch(function(err) { U.showToast(err.message, 'error'); });
  },

  openResetPasswordModal: function(username) {
    var self = this;
    var U = window.AppUtils;
    U.openModal(
      'Reset Sandi: ' + username,
      '<div class="field-group"><label for="reset-pass-input">Kata Sandi Baru (Min. 6 karakter)</label><input id="reset-pass-input" type="text" minlength="6"></div>',
      '<button type="button" id="reset-cancel" class="btn btn-secondary">Batal</button><button type="button" id="reset-save" class="btn btn-primary">Simpan</button>'
    );
    document.getElementById('reset-cancel').addEventListener('click', U.closeModal);
    document.getElementById('reset-save').addEventListener('click', function() {
      var btn = document.getElementById('reset-save');
      btn.disabled = true;
      window.AppApi.call('adminResetPassword', {
        username: username,
        newPassword: document.getElementById('reset-pass-input').value
      })
        .then(function() {
          U.closeModal();
          U.showToast('Sandi diperbarui.', 'success');
          self.renderAkunTab(true);
        })
        .catch(function(err) { U.showToast(err.message, 'error'); })
        .finally(function() { btn.disabled = false; });
    });
  },

  openAddUserModal: function(boot, existingUser) {
    var self = this;
    var U = window.AppUtils;
    var isEdit = Boolean(existingUser);
    var wilayahOpts = [{ value: 'ALL', label: 'ALL (Pusat)' }].concat(
      boot.wilayahList.map(function(w) { return { value: w.kodeWilayah, label: w.kodeWilayah + ' - ' + w.namaWilayah }; })
    );
    U.openModal(
      isEdit ? ('Edit Akun: ' + existingUser.username) : 'Tambah Akun',
      '<div class="form-stack">' +
        '<div class="field-group"><label for="nu-user">Username</label><input id="nu-user" type="text" value="' + U.escapeHtml(isEdit ? existingUser.username : '') + '" ' + (isEdit ? 'readonly' : '') + '></div>' +
        '<div class="field-group"><label for="nu-nama">Nama Tampilan</label><input id="nu-nama" type="text" value="' + U.escapeHtml(isEdit ? existingUser.namaTampilan : '') + '"></div>' +
        '<div class="field-group"><label for="nu-email">Email PIC (Gmail)</label><input id="nu-email" type="email" value="' + U.escapeHtml(isEdit ? (existingUser.emailPic || '') : '') + '"></div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label for="nu-peran">Peran</label><select id="nu-peran">' + U.buildOptions(['WILAYAH', 'SUPER_ADMIN'], isEdit ? existingUser.peran : 'WILAYAH') + '</select></div>' +
          '<div class="field-group"><label for="nu-wil">Kode Wilayah</label><select id="nu-wil">' + U.buildOptions(wilayahOpts, isEdit ? existingUser.kodeWilayah : 'IST') + '</select></div>' +
        '</div>' +
        '<div class="field-group"><label for="nu-pass">' + (isEdit ? 'Sandi Baru (Opsional)' : 'Sandi Awal (Min. 6 karakter)') + '</label><input id="nu-pass" type="text"></div>' +
      '</div>',
      '<button type="button" id="nu-cancel" class="btn btn-secondary">Batal</button><button type="button" id="nu-save" class="btn btn-primary">Simpan</button>'
    );
    document.getElementById('nu-cancel').addEventListener('click', U.closeModal);
    document.getElementById('nu-save').addEventListener('click', function() {
      var btn = document.getElementById('nu-save');
      btn.disabled = true;
      window.AppApi.call('adminUpsertUser', {
        username: document.getElementById('nu-user').value.trim(),
        namaTampilan: document.getElementById('nu-nama').value.trim(),
        emailPic: document.getElementById('nu-email').value.trim(),
        peran: document.getElementById('nu-peran').value,
        kodeWilayah: document.getElementById('nu-wil').value,
        password: document.getElementById('nu-pass').value,
        statusAkun: isEdit ? existingUser.statusAkun : 'Aktif'
      })
        .then(function() {
          window.AppApi.invalidateCache(['admin:users']);
          U.closeModal();
          U.showToast('Akun disimpan.', 'success');
          self.renderAkunTab(true);
        })
        .catch(function(err) { U.showToast(err.message, 'error'); })
        .finally(function() { btn.disabled = false; });
    });
  }
};
