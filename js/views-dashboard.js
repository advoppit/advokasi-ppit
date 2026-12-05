/**
 * js/views-dashboard.js — Dashboard Editorial Data Storytelling & Peta 81 Provinsi
 */
window.ViewsDashboard = {
  state: {
    periode: 'ALL',
    wilayah: 'ALL',
    mapMode: 'density'
  },

  render: function(forceRefresh) {
    var self = this;
    var main = document.getElementById('main-content');
    var boot = window.App.bootstrap;
    if (!main || !boot) return;

    if (self.state.periode === 'ALL' && boot.periods && boot.periods.length > 0) {
      var activeP = boot.periods.find(function(p) { return p.statusAktif === 'Aktif'; });
      if (activeP) self.state.periode = activeP.namaPeriode;
    }

    var cacheKey = 'dashboard:' + self.state.periode + ':' + self.state.wilayah;
    main.innerHTML = self.buildShellHtml(boot);
    self.bindControls();

    window.AppApi.call('getDashboard', {
      periode: self.state.periode,
      wilayah: self.state.wilayah
    }, {
      cacheKey: cacheKey,
      forceRefresh: Boolean(forceRefresh)
    })
      .then(function(data) {
        self.renderData(data, boot);
      })
      .catch(function(err) {
        window.AppUtils.showToast(err.message, 'error');
      });
  },

  buildShellHtml: function(boot) {
    var U = window.AppUtils;
    var periodOpts = [{ value: 'ALL', label: 'Semua Periode' }].concat(
      (boot.periods || []).map(function(p) {
        return { value: p.namaPeriode, label: p.namaPeriode + (p.statusAktif === 'Aktif' ? ' (Aktif)' : '') };
      })
    );
    var wilayahOpts = [{ value: 'ALL', label: 'Seluruh Turki' }].concat(
      (boot.wilayahList || []).map(function(w) {
        return { value: w.kodeWilayah, label: w.namaWilayah };
      })
    );

    return (
      '<div class="page-header">' +
        '<h1 class="editorial-heading">' + U.escapeHtml(U.t('dash_title', 'Dashboard Advokasi Turki')) + '</h1>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
          '<select id="dash-filter-periode" aria-label="Periode" style="padding:8px 11px;border:1px solid var(--border-strong);border-radius:8px;background:#fff;color:var(--ink-strong);font-size:0.82rem;font-weight:600;box-shadow:var(--shadow-sm);">' +
            U.buildOptions(periodOpts, this.state.periode) +
          '</select>' +
          '<select id="dash-filter-wilayah" aria-label="Wilayah" style="padding:8px 11px;border:1px solid var(--border-strong);border-radius:8px;background:#fff;color:var(--ink-strong);font-size:0.82rem;font-weight:600;box-shadow:var(--shadow-sm);">' +
            U.buildOptions(wilayahOpts, this.state.wilayah) +
          '</select>' +
        '</div>' +
      '</div>' +

      '<div id="dash-bento-grid" class="bento-metrics"></div>' +

      '<div class="dashboard-split">' +
        '<div class="card">' +
          '<div class="card-header-row">' +
            '<div class="card-title">' + U.escapeHtml(U.t('map_title', 'Peta Sebaran Advokasi Turki')) + '</div>' +
            '<div class="segmented">' +
              '<button type="button" id="map-mode-density" class="' + (this.state.mapMode === 'density' ? 'active' : '') + '">' + U.escapeHtml(U.t('map_mode_density', 'Jumlah Kasus (Per PPI)')) + '</button>' +
              '<button type="button" id="map-mode-wilayah" class="' + (this.state.mapMode === 'wilayah' ? 'active' : '') + '">' + U.escapeHtml(U.t('map_mode_wilayah', '81 Provinsi')) + '</button>' +
            '</div>' +
          '</div>' +
          '<div id="turkey-map" class="turkey-map-box"></div>' +
          '<div id="map-legend" class="map-legend-row"></div>' +
        '</div>' +

        '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
          '<div>' +
            '<div class="card-header-row">' +
              '<div class="card-title">' + U.escapeHtml(U.t('inspector_title', 'Detail Wilayah')) + '</div>' +
              '<span class="badge badge-rutin">22 PPI + Non-PPIT</span>' +
            '</div>' +
            '<div id="province-inspector-box" class="province-inspector">' +
              '<div style="color:var(--ink-muted);font-size:0.83rem;">' + U.escapeHtml(U.t('inspector_empty', 'Ketuk provinsi pada peta untuk melihat info wilayah.')) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="padding-top:12px;border-top:1px solid var(--border);">' +
            '<div class="card-title" style="font-size:0.88rem;margin-bottom:8px;">' + U.escapeHtml(U.t('top_wilayah_title', 'Wilayah Terbanyak Kasusnya')) + '</div>' +
            '<div id="top-wilayah-list" style="display:flex;flex-direction:column;gap:6px;"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="charts-grid">' +
        '<div class="card">' +
          '<div class="card-header-row"><div class="card-title">' + U.escapeHtml(U.t('chart_cluster_title', 'Jenis Masalah')) + '</div></div>' +
          '<div class="chart-wrap"><canvas id="chart-clusters"></canvas></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header-row"><div class="card-title">' + U.escapeHtml(U.t('chart_ratio_title', 'Perbandingan Selesai & Aktif')) + '</div></div>' +
          '<div class="chart-wrap"><canvas id="chart-ratio"></canvas></div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-header-row"><div class="card-title">' + U.escapeHtml(U.t('chart_trend_title', 'Perkembangan Bulanan')) + '</div></div>' +
          '<div class="chart-wrap"><canvas id="chart-trend"></canvas></div>' +
        '</div>' +
      '</div>'
    );
  },

  bindControls: function() {
    var self = this;
    var pSel = document.getElementById('dash-filter-periode');
    var wSel = document.getElementById('dash-filter-wilayah');
    var btnDensity = document.getElementById('map-mode-density');
    var btnWilayah = document.getElementById('map-mode-wilayah');

    if (pSel) pSel.addEventListener('change', function() { self.state.periode = pSel.value; self.render(false); });
    if (wSel) wSel.addEventListener('change', function() { self.state.wilayah = wSel.value; self.render(false); });
    if (btnDensity) btnDensity.addEventListener('click', function() { self.state.mapMode = 'density'; self.render(false); });
    if (btnWilayah) btnWilayah.addEventListener('click', function() { self.state.mapMode = 'wilayah'; self.render(false); });
  },

  renderData: function(data, boot) {
    var self = this;
    var U = window.AppUtils;
    var kpi = data.kpi || {};
    var total = kpi.totalKasus || 0;
    var solved = kpi.kasusSelesai || 0;
    var completionRate = total > 0 ? Math.round((solved / total) * 100) : 0;

    var wArr = Object.keys(data.wilayahStats || {}).map(function(k) {
      return data.wilayahStats[k];
    }).sort(function(a, b) { return b.total - a.total; });

    var bentoGrid = document.getElementById('dash-bento-grid');
    if (bentoGrid) {
      var activeCases = kpi.kasusAktif || 0;
      var daruratAktif = kpi.daruratAktif || 0;
      var eskalasi = kpi.eskalasiPusat || 0;
      var solusiCount = kpi.totalBankSolusi || 0;

      bentoGrid.innerHTML =
        '<div class="bento-hero-card">' +
          '<img class="hero-watermark" data-brand-logo src="data/logo-advokasi.png" alt="" aria-hidden="true">' +
          '<div class="bento-hero-top">' +
            '<div>' +
              '<div class="bento-hero-label">' + U.escapeHtml(U.t('kpi_total', 'Total Kasus')) + '</div>' +
              '<div class="bento-hero-num">' + total + '</div>' +
            '</div>' +
            '<button type="button" id="hero-quick-lapor" class="btn bento-hero-btn btn-sm">+ ' + U.escapeHtml(U.t('nav_lapor', 'Lapor')) + '</button>' +
          '</div>' +
          '<div class="bento-hero-foot">' +
            '<div style="display:flex;justify-content:space-between;font-size:0.78rem;color:#e2ebfb;margin-bottom:6px;">' +
              '<span>' + solved + ' kasus tuntas</span><span style="color:#faca2a;font-weight:700;">' + completionRate + '% selesai</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + completionRate + '%"></div></div>' +
          '</div>' +
        '</div>' +

        '<div class="kpi-matrix-card">' +
          '<div class="kpi-cell">' +
            '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-navy"></span><span class="metric-label">' + U.escapeHtml(U.t('kpi_aktif', 'Kasus Aktif')) + '</span></div>' +
            '<div class="metric-value">' + activeCases + '</div>' +
            '<div class="metric-foot">' + eskalasi + ' diteruskan ke pusat</div>' +
          '</div>' +
          '<div class="kpi-cell ' + (daruratAktif > 0 ? 'kpi-cell-urgent' : '') + '">' +
            '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-crimson"></span><span class="metric-label">' + U.escapeHtml(U.t('kpi_darurat', 'Darurat Aktif')) + '</span></div>' +
            '<div class="metric-value">' + daruratAktif + '</div>' +
            '<div class="metric-foot">' + (daruratAktif > 0 ? 'Butuh penanganan segera' : 'Kondisi terkendali') + '</div>' +
          '</div>' +
          '<div class="kpi-cell">' +
            '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-gold"></span><span class="metric-label">' + U.escapeHtml(U.t('kpi_selesai', 'Tingkat Selesai')) + '</span></div>' +
            '<div class="metric-value">' + completionRate + '%</div>' +
            '<div class="metric-foot">' + solved + ' dari ' + total + ' laporan</div>' +
          '</div>' +
          '<div class="kpi-cell">' +
            '<div class="kpi-cell-head"><span class="kpi-dot kpi-dot-gold"></span><span class="metric-label">' + U.escapeHtml(U.t('kpi_solusi', 'Bank Solusi')) + '</span></div>' +
            '<div class="metric-value">' + solusiCount + '</div>' +
            '<div class="metric-foot">Panduan kasus tersedia</div>' +
          '</div>' +
        '</div>';

      if (window.applyAppLogos) window.applyAppLogos();
      var qLapor = document.getElementById('hero-quick-lapor');
      if (qLapor) qLapor.addEventListener('click', function() { window.App.navigate('lapor', false); });
    }

    var legendEl = document.getElementById('map-legend');
    if (legendEl) {
      if (self.state.mapMode === 'density') {
        legendEl.innerHTML =
          '<div class="legend-scale">' +
            '<span>Jumlah Kasus per PPI:</span>' +
            '<span class="legend-swatch" style="background:#e2e8f0"></span><span>0</span>' +
            '<span class="legend-swatch" style="background:#fde68a"></span><span>1-3</span>' +
            '<span class="legend-swatch" style="background:#f59e0b"></span><span>4-7</span>' +
            '<span class="legend-swatch" style="background:#d90c12"></span><span>8-14</span>' +
            '<span class="legend-swatch" style="background:#7a0610"></span><span>15+</span>' +
          '</div>' +
          '<span>Batas per Wilayah PPI</span>';
      } else {
        legendEl.innerHTML = '<span>81 provinsi dengan garis batas tegas per Wilayah PPI.</span>';
      }
    }

    var topList = document.getElementById('top-wilayah-list');
    if (topList) {
      var top5 = wArr.slice(0, 5);
      var maxCount = top5.length > 0 ? Math.max(top5[0].total, 1) : 1;
      if (top5.length === 0) {
        topList.innerHTML = '<div style="color:var(--ink-muted);font-size:0.82rem;">Belum ada kasus.</div>';
      } else {
        topList.innerHTML = top5.map(function(w) {
          var pct = Math.round((w.total / maxCount) * 100);
          return (
            '<div class="rank-row">' +
              '<div class="rank-bar-bg" style="width:' + pct + '%"></div>' +
              '<span><strong>' + U.escapeHtml(w.namaWilayah) + '</strong></span>' +
              '<span class="mono">' + w.total + ' (' + w.aktif + ' aktif)</span>' +
            '</div>'
          );
        }).join('');
      }
    }

    window.AppMap.render('turkey-map', data, boot.wilayahList, self.state.mapMode, function(info) {
      self.renderInspector(info);
    });

    window.AppCharts.renderAll(data.charts);
  },

  renderInspector: function(info) {
    var box = document.getElementById('province-inspector-box');
    if (!box || !info) return;
    var U = window.AppUtils;
    var canJump = window.App.bootstrap.user.peran === 'SUPER_ADMIN' ||
      window.App.bootstrap.user.kodeWilayah === info.kodeWilayah;

    box.innerHTML =
      '<div>' +
        '<div style="font-size:0.74rem;font-weight:700;color:var(--accent);">' + U.escapeHtml(info.kodeWilayah) + '</div>' +
        '<h3 style="margin-top:2px;font-family:var(--font-serif);font-size:1.15rem;color:var(--ink);">' + U.escapeHtml(info.namaWilayah) + '</h3>' +
        '<div style="font-size:0.78rem;color:var(--ink-muted);margin-top:2px;">' + (info.isPpiLevel ? 'Cakupan: ' : 'Provinsi: ') + U.escapeHtml(info.provinsi) + '</div>' +
        '<div class="inspector-stats">' +
          '<div class="inspector-stat-box"><span>Total</span><strong>' + info.wilayahStat.total + '</strong></div>' +
          '<div class="inspector-stat-box"><span>Aktif</span><strong>' + info.wilayahStat.aktif + '</strong></div>' +
          '<div class="inspector-stat-box"><span>Selesai</span><strong>' + info.wilayahStat.selesai + '</strong></div>' +
        '</div>' +
        '<div style="margin-top:9px;font-size:0.8rem;color:var(--ink-secondary);">' +
          (info.isPpiLevel ? '' : ('<div>Di provinsi ini: <strong>' + info.provStat.total + '</strong> kasus</div>')) +
          '<div>Masalah terbanyak: <strong>' + U.escapeHtml(info.wilayahStat.dominanKlaster || '-') + '</strong></div>' +
        '</div>' +
        (canJump
          ? '<button type="button" id="inspector-jump-btn" class="btn btn-secondary btn-sm" style="margin-top:10px;width:100%;">Lihat Kasus Wilayah Ini &rarr;</button>'
          : '') +
      '</div>';

    var jBtn = document.getElementById('inspector-jump-btn');
    if (jBtn) {
      jBtn.addEventListener('click', function() {
        window.ViewsCases.caseFilters.wilayah = info.kodeWilayah;
        window.ViewsCases.caseFilters.urgensi = 'ALL';
        window.ViewsCases.caseFilters.status = 'ALL';
        window.ViewsCases.caseFilters.offset = 0;
        window.App.navigate('kasus', false);
      });
    }
  }
};
