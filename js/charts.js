/**
 * js/charts.js — Grafik Analitik Presisi (Skala Monokrom Tinta & Aksen Vermilion)
 */
window.AppCharts = {
  instances: {},

  destroyAll: function() {
    var self = this;
    Object.keys(self.instances).forEach(function(k) {
      if (self.instances[k]) {
        self.instances[k].destroy();
        delete self.instances[k];
      }
    });
  },

  renderAll: function(chartsData) {
    this.destroyAll();
    if (typeof Chart === 'undefined' || !chartsData) return;

    Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
    Chart.defaults.color = '#334663';

    this.renderClusterChart('chart-clusters', chartsData.byCluster || {});
    this.renderRatioChart('chart-ratio', chartsData.resolutionRatio || { selesai: 0, aktif: 0 });
    this.renderTrendChart('chart-trend', chartsData.monthlyTrend || []);
  },

  renderClusterChart: function(canvasId, byCluster) {
    var el = document.getElementById(canvasId);
    if (!el) return;
    var entries = Object.keys(byCluster).map(function(k) {
      return { label: k, val: byCluster[k] || 0 };
    }).sort(function(a, b) { return b.val - a.val; });

    var wrapLabel = function(lbl) {
      if (lbl.indexOf(' & ') !== -1) {
        var parts = lbl.split(' & ');
        return [parts[0], '& ' + parts[1]];
      }
      if (lbl.indexOf('/') !== -1) {
        var p2 = lbl.split('/');
        return [p2[0] + '/', p2[1]];
      }
      if (lbl.indexOf(' ') !== -1 && lbl.length > 14) {
        var idx = lbl.indexOf(' ');
        return [lbl.slice(0, idx), lbl.slice(idx + 1)];
      }
      return lbl;
    };

    var navyScale = ['#001535', '#0a2b5c', '#18437f', '#35609e', '#5d81b5', '#8faad0', '#b4c6df'];

    this.instances[canvasId] = new Chart(el, {
      type: 'bar',
      data: {
        labels: entries.map(function(e) { return wrapLabel(e.label); }),
        datasets: [{
          label: 'Kasus',
          data: entries.map(function(e) { return e.val; }),
          backgroundColor: entries.map(function(_, idx) { return navyScale[idx % navyScale.length]; }),
          borderRadius: 5
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e6ecf5' } },
          y: { ticks: { font: { size: 10.5 }, autoSkip: false }, grid: { display: false } }
        }
      }
    });
  },

  renderRatioChart: function(canvasId, ratio) {
    var el = document.getElementById(canvasId);
    if (!el) return;
    var selesai = ratio.selesai || 0;
    var aktif = ratio.aktif || 0;

    this.instances[canvasId] = new Chart(el, {
      type: 'doughnut',
      data: {
        labels: ['Selesai', 'Masih Ditangani'],
        datasets: [{
          data: [selesai, aktif],
          backgroundColor: ['#001535', '#faca2a'],
          borderColor: '#ffffff',
          borderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11.5, weight: '600' } } }
        }
      }
    });
  },

  renderTrendChart: function(canvasId, trend) {
    var el = document.getElementById(canvasId);
    if (!el) return;
    var labels = trend.length ? trend.map(function(t) { return t.bulan; }) : ['Belum ada data'];
    var values = trend.length ? trend.map(function(t) { return t.jumlah; }) : [0];

    this.instances[canvasId] = new Chart(el, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Kasus',
          data: values,
          borderColor: '#001535',
          borderWidth: 2.5,
          backgroundColor: 'rgba(0, 21, 53, 0.10)',
          fill: true,
          tension: 0.34,
          pointRadius: 4.5,
          pointHoverRadius: 6.5,
          pointBackgroundColor: '#d90c12',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#e6ecf5' } },
          x: { ticks: { font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }
};
