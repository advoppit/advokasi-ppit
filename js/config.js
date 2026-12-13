/**
 * js/config.js — Konfigurasi Endpoint Backend & Konstanta Geografis Peta (v2.0)
 */
window.AppConfig = {
  DEFAULT_GAS_API_URL: 'https://script.google.com/macros/s/AKfycbw2a2U2i7d5ScCnvsIDcPlzswY6Y4HXIiBa_2gf5UyhWktfpJxltmGioZjrJeOmm0MEUQ/exec',
  STORAGE_API_KEY: 'ppit_advokasi_gas_url',
  STORAGE_SESSION_KEY: 'ppit_advokasi_session_token',
  STORAGE_DEVICE_ID_KEY: 'ppit_advokasi_device_id',
  STORAGE_EXIT_AT_KEY: 'ppit_advokasi_exit_at',
  STORAGE_ACTIVE_BEAT_KEY: 'ppit_advokasi_active_beat',
  SESSION_GRACE_MS: 600000,
  GEOJSON_PATH: 'data/turkey-atlas.json',
  _memStore: {},
  _cachedDeviceLabel: '',

  WILAYAH_COLORS: {
    SIV: '#0284c7',
    AGR: '#dc2626',
    TRB: '#059669',
    KHM: '#7e22ce',
    COR: '#0d9488',
    KON: '#d97706',
    ANK: '#4338ca',
    ISP: '#6366f1',
    KAS: '#92400e',
    KRB: '#ea580c',
    BRT: '#65a30d',
    KUT: '#b45309',
    IZM: '#c2410c',
    SAK: '#0891b2',
    BUR: '#1d4ed8',
    BND: '#be185d',
    IST: '#0b192c',
    KRK: '#6d28d9',
    AFY: '#047857',
    ESK: '#0369a1',
    GAZ: '#9f1239',
    KAY: '#0f766e',
    PST: '#64748b'
  },

  readStorage: function(key) {
    try {
      var v = localStorage.getItem(key);
      if (v !== null) return v;
    } catch (e) {}
    try {
      var s = sessionStorage.getItem(key);
      if (s !== null) return s;
    } catch (e2) {}
    return this._memStore[key] || '';
  },

  writeStorage: function(key, val) {
    this._memStore[key] = val || '';
    try {
      if (val) localStorage.setItem(key, val);
      else localStorage.removeItem(key);
    } catch (e) {}
    try {
      if (val) sessionStorage.setItem(key, val);
      else sessionStorage.removeItem(key);
    } catch (e2) {}
  },

  getDeviceId: function() {
    var id = this.readStorage(this.STORAGE_DEVICE_ID_KEY);
    if (!id) {
      id = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
      this.writeStorage(this.STORAGE_DEVICE_ID_KEY, id);
    }
    return id;
  },

  mapModelFriendly: function(rawModel) {
    var m = String(rawModel || '').trim();
    if (!m) return '';
    var up = m.toUpperCase();
    var samsungMap = {
      'SM-A546': 'Samsung A54',
      'SM-A556': 'Samsung A55',
      'SM-A536': 'Samsung A53',
      'SM-A346': 'Samsung A34',
      'SM-A356': 'Samsung A35',
      'SM-A155': 'Samsung A15',
      'SM-S928': 'Samsung S24 Ultra',
      'SM-S921': 'Samsung S24',
      'SM-S918': 'Samsung S23 Ultra',
      'SM-S911': 'Samsung S23',
      'SM-S908': 'Samsung S22 Ultra'
    };
    var keys = Object.keys(samsungMap);
    for (var i = 0; i < keys.length; i++) {
      if (up.indexOf(keys[i]) === 0) return samsungMap[keys[i]];
    }
    if (up.indexOf('SM-') === 0) return 'Samsung ' + m;
    return m;
  },

  getFallbackDeviceLabel: function() {
    var ua = navigator.userAgent || '';
    var browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua)) browser = 'Opera';
    else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
    else if (/Chrome|CriOS/i.test(ua)) browser = 'Chrome';
    else if (/Firefox|FxiOS/i.test(ua)) browser = 'Firefox';
    else if (/Safari/i.test(ua)) browser = 'Safari';

    if (/iPhone/i.test(ua)) return 'iPhone (' + browser + ')';
    if (/iPad/i.test(ua)) return 'iPad (' + browser + ')';
    if (/Android/i.test(ua)) {
      var m = ua.match(/Android\s+[^;)]+;\s*([^;)]+)/i);
      if (m && m[1] && m[1].trim() !== 'K' && m[1].trim().length > 1) {
        var cleaned = m[1].replace(/\s*Build\/.*/i, '').trim();
        return this.mapModelFriendly(cleaned) + ' (' + browser + ')';
      }
      return 'HP Android (' + browser + ')';
    }
    if (/Windows/i.test(ua)) return 'Windows PC (' + browser + ')';
    if (/Macintosh|Mac OS/i.test(ua)) return 'Mac (' + browser + ')';
    if (/Linux/i.test(ua)) return 'Linux (' + browser + ')';
    return 'Perangkat (' + browser + ')';
  },

  initDeviceLabel: function() {
    var self = this;
    if (self._cachedDeviceLabel) return Promise.resolve(self._cachedDeviceLabel);
    var fallback = self.getFallbackDeviceLabel();
    if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
      return Promise.race([
        navigator.userAgentData.getHighEntropyValues(['model', 'platform'])
          .then(function(info) {
            var mdl = self.mapModelFriendly(info && info.model ? info.model : '');
            var plat = (info && info.platform) ? info.platform : '';
            if (mdl) {
              self._cachedDeviceLabel = mdl + (plat ? ' (' + plat + ')' : '');
            } else {
              self._cachedDeviceLabel = fallback;
            }
            return self._cachedDeviceLabel;
          })
          .catch(function() {
            self._cachedDeviceLabel = fallback;
            return fallback;
          }),
        new Promise(function(resolve) {
          setTimeout(function() { resolve(self._cachedDeviceLabel || fallback); }, 250);
        })
      ]);
    }
    self._cachedDeviceLabel = fallback;
    return Promise.resolve(fallback);
  },

  getDeviceLabel: function() {
    return this._cachedDeviceLabel || this.getFallbackDeviceLabel();
  },

  getApiUrl: function() {
    var saved = this.readStorage(this.STORAGE_API_KEY);
    var host = (window.location && window.location.hostname) ? window.location.hostname : '';
    var isLocal = host === '127.0.0.1' || host === 'localhost';
    if (isLocal && saved) return saved.trim();
    return (this.DEFAULT_GAS_API_URL || saved || '').trim();
  },

  setApiUrl: function(url) {
    this.writeStorage(this.STORAGE_API_KEY, String(url || '').trim());
  }
};
