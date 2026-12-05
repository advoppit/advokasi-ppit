/**
 * js/map.js — Atlas Interaktif Turki: Batas Per PPI Wilayah (Mode Kepadatan) & 81 Provinsi (Mode Wilayah)
 */
window.AppMap = {
  atlasCache: null,
  mapInstance: null,
  mainLayer: null,
  borderOverlay: null,

  loadAtlas: function() {
    var self = this;
    if (self.atlasCache) {
      return Promise.resolve(self.atlasCache);
    }
    if (window.TURKEY_ATLAS_GEOJSON) {
      self.atlasCache = window.TURKEY_ATLAS_GEOJSON;
      return Promise.resolve(self.atlasCache);
    }
    return fetch(window.AppConfig.GEOJSON_PATH)
      .then(function(res) {
        if (!res.ok) throw new Error('Gagal memuat atlas peta Turki.');
        return res.json();
      })
      .then(function(data) {
        self.atlasCache = data;
        return data;
      });
  },

  buildProvinceToWilayahMap: function(wilayahList) {
    var map = {};
    for (var i = 0; i < (wilayahList || []).length; i++) {
      var w = wilayahList[i];
      for (var j = 0; j < (w.daftarProvinsi || []).length; j++) {
        var key = window.AppUtils.normalizeProvinceKey(w.daftarProvinsi[j]);
        map[key] = {
          kodeWilayah: w.kodeWilayah,
          namaWilayah: w.namaWilayah,
          daftarProvinsi: w.daftarProvinsi
        };
      }
    }
    return map;
  },

  getDensityColor: function(count) {
    if (!count || count <= 0) return '#e2e8f0';
    if (count >= 15) return '#7a0610';
    if (count >= 8) return '#d90c12';
    if (count >= 4) return '#f59e0b';
    return '#fde68a';
  },

  destroy: function() {
    if (this.mapInstance) {
      this.mapInstance.remove();
      this.mapInstance = null;
      this.mainLayer = null;
      this.borderOverlay = null;
    }
  },

  render: function(containerId, dashboardData, wilayahList, mode, onSelectRegion) {
    var self = this;
    var container = document.getElementById(containerId);
    if (!container) return;

    self.destroy();

    if (typeof L === 'undefined') {
      container.innerHTML = '<div class="empty-state">Pustaka peta gagal dimuat.</div>';
      return;
    }

    var provLookup = self.buildProvinceToWilayahMap(wilayahList);
    var provStats = (dashboardData && dashboardData.provStats) ? dashboardData.provStats : {};
    var wilayahStats = (dashboardData && dashboardData.wilayahStats) ? dashboardData.wilayahStats : {};
    var wilayahByCode = {};
    (wilayahList || []).forEach(function(w) { wilayahByCode[w.kodeWilayah] = w; });

    self.loadAtlas()
      .then(function(atlas) {
        var targetEl = document.getElementById(containerId);
        if (!targetEl) return;

        self.mapInstance = L.map(containerId, {
          zoomControl: true,
          attributionControl: false,
          scrollWheelZoom: false,
          tapTolerance: 18
        });

        if (mode === 'density' && atlas.ppiRegions) {
          self.mainLayer = L.geoJSON(atlas.ppiRegions, {
            style: function(feature) {
              var p = feature.properties || {};
              var kode = p.kodeWilayah || 'PST';
              var wStat = wilayahStats[kode] || { total: 0 };
              return {
                fillColor: self.getDensityColor(wStat.total),
                weight: 1.5,
                opacity: 1,
                color: '#ffffff',
                fillOpacity: 0.94
              };
            },
            onEachFeature: function(feature, layer) {
              var p = feature.properties || {};
              var kode = p.kodeWilayah || 'PST';
              var wObj = wilayahByCode[kode] || p;
              var namaWil = wObj.namaWilayah || p.namaWilayah || 'Non-PPIT';
              var provsText = (wObj.daftarProvinsi || p.daftarProvinsi || []).join(', ');
              var wStat = wilayahStats[kode] || { total: 0, aktif: 0, selesai: 0, dominanKlaster: '-' };

              var tooltipHtml =
                '<div style="font-family:Plus Jakarta Sans,sans-serif;font-size:12px;line-height:1.45;min-width:185px;max-width:250px;white-space:normal;">' +
                  '<div style="font-weight:700;color:#001535;">' + window.AppUtils.escapeHtml(namaWil) + ' (' + window.AppUtils.escapeHtml(kode) + ')</div>' +
                  '<div style="font-size:11px;color:#5d708a;margin-bottom:4px;">' + window.AppUtils.escapeHtml(provsText) + '</div>' +
                  '<div>Total Kasus: <strong>' + wStat.total + '</strong> (' + wStat.aktif + ' aktif / ' + wStat.selesai + ' selesai)</div>' +
                  '<div>Masalah terbanyak: <strong>' + window.AppUtils.escapeHtml(wStat.dominanKlaster || '-') + '</strong></div>' +
                '</div>';

              layer.bindTooltip(tooltipHtml, { sticky: true });
              layer.on({
                mouseover: function(e) {
                  e.target.setStyle({ weight: 2.5, color: '#001535' });
                  if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) e.target.bringToFront();
                },
                mouseout: function(e) {
                  if (self.mainLayer) self.mainLayer.resetStyle(e.target);
                },
                click: function() {
                  if (typeof onSelectRegion === 'function') {
                    onSelectRegion({
                      isPpiLevel: true,
                      provinsi: provsText,
                      kodeWilayah: kode,
                      namaWilayah: namaWil,
                      provStat: wStat,
                      wilayahStat: wStat
                    });
                  }
                }
              });
            }
          }).addTo(self.mapInstance);
        } else {
          var provGeo = atlas.provinces || atlas;
          self.mainLayer = L.geoJSON(provGeo, {
            style: function(feature) {
              var rawName = feature.properties && feature.properties.name ? feature.properties.name : '';
              var key = window.AppUtils.normalizeProvinceKey(rawName);
              var wInfo = provLookup[key] || { kodeWilayah: 'PST', namaWilayah: 'Non-PPIT' };
              return {
                fillColor: window.AppConfig.WILAYAH_COLORS[wInfo.kodeWilayah] || '#64748b',
                weight: 0.7,
                opacity: 1,
                color: 'rgba(255,255,255,0.65)',
                fillOpacity: 0.84
              };
            },
            onEachFeature: function(feature, layer) {
              var rawName = feature.properties && feature.properties.name ? feature.properties.name : 'Provinsi';
              var key = window.AppUtils.normalizeProvinceKey(rawName);
              var wInfo = provLookup[key] || { kodeWilayah: 'PST', namaWilayah: 'Non-PPIT' };
              var pStat = provStats[key] || { total: 0, aktif: 0, selesai: 0, dominanKlaster: '-' };
              var wStat = wilayahStats[wInfo.kodeWilayah] || { total: 0, aktif: 0, selesai: 0, dominanKlaster: '-' };

              var tooltipHtml =
                '<div style="font-family:Plus Jakarta Sans,sans-serif;font-size:12px;line-height:1.45;min-width:165px;">' +
                  '<div style="font-weight:700;color:#001535;">' + window.AppUtils.escapeHtml(rawName) + '</div>' +
                  '<div style="color:#d90c12;font-weight:700;margin-bottom:4px;">' + window.AppUtils.escapeHtml(wInfo.namaWilayah) + '</div>' +
                  '<div>Di provinsi ini: <strong>' + pStat.total + '</strong> (' + pStat.aktif + ' aktif / ' + pStat.selesai + ' selesai)</div>' +
                  '<div>Total wilayah ini: <strong>' + wStat.total + '</strong> kasus</div>' +
                '</div>';

              layer.bindTooltip(tooltipHtml, { sticky: true });
              layer.on({
                mouseover: function(e) {
                  e.target.setStyle({ weight: 2, color: '#001535' });
                  if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) e.target.bringToFront();
                },
                mouseout: function(e) {
                  if (self.mainLayer) self.mainLayer.resetStyle(e.target);
                },
                click: function() {
                  if (typeof onSelectRegion === 'function') {
                    onSelectRegion({
                      isPpiLevel: false,
                      provinsi: rawName,
                      kodeWilayah: wInfo.kodeWilayah,
                      namaWilayah: wInfo.namaWilayah,
                      provStat: pStat,
                      wilayahStat: wStat
                    });
                  }
                }
              });
            }
          }).addTo(self.mapInstance);

          if (atlas.ppiRegions) {
            self.borderOverlay = L.geoJSON(atlas.ppiRegions, {
              interactive: false,
              style: { fill: false, weight: 1.7, color: '#001535', opacity: 0.78 }
            }).addTo(self.mapInstance);
          }
        }

        var isMobile = window.innerWidth < 680;
        self.mapInstance.fitBounds(self.mainLayer.getBounds(), { padding: isMobile ? [2, 2] : [8, 8] });
        setTimeout(function() {
          if (self.mapInstance) self.mapInstance.invalidateSize();
        }, 120);
      })
      .catch(function(err) {
        var targetEl = document.getElementById(containerId);
        if (targetEl) {
          targetEl.innerHTML = '<div class="empty-state">' + window.AppUtils.escapeHtml(err.message) + '</div>';
        }
      });
  }
};
