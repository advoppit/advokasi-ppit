/**
 * js/api.js — Klien API Dual-Mode + Cache Memori + Indikator Progres Atas
 */
window.AppApi = {
  cache: {},
  _activeRequests: 0,

  isGasNative: function() {
    return typeof google !== 'undefined' && google.script && google.script.run;
  },

  setLoading: function(delta) {
    this._activeRequests = Math.max(0, this._activeRequests + delta);
    var bar = document.getElementById('top-loading-bar');
    if (!bar) return;
    if (this._activeRequests > 0) bar.classList.remove('hidden');
    else bar.classList.add('hidden');
  },

  getToken: function() {
    return window.AppConfig.readStorage(window.AppConfig.STORAGE_SESSION_KEY);
  },

  setToken: function(token) {
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_SESSION_KEY, token || '');
  },

  invalidateCache: function(prefixes) {
    if (!prefixes || prefixes.length === 0) {
      this.cache = {};
      return;
    }
    var keys = Object.keys(this.cache);
    for (var i = 0; i < keys.length; i++) {
      for (var j = 0; j < prefixes.length; j++) {
        if (keys[i].indexOf(prefixes[j]) === 0) {
          delete this.cache[keys[i]];
          break;
        }
      }
    }
  },

  call: function(action, payload, options) {
    var self = this;
    var opts = options || {};

    if (opts.cacheKey && !opts.forceRefresh && self.cache[opts.cacheKey]) {
      return Promise.resolve(self.cache[opts.cacheKey]);
    }

    var bodyObj = {
      action: action,
      token: self.getToken(),
      payload: payload || {}
    };

    var processJson = function(json) {
      if (json && json.securityAlert && window.App && typeof window.App.handleSecurityAlert === 'function') {
        window.App.handleSecurityAlert(json.securityAlert);
      }
      if (!json || json.ok === false) {
        var err = new Error((json && json.error) ? json.error : 'Terjadi kesalahan pada server.');
        err.code = json && json.code ? json.code : 'API_ERROR';
        if (err.code === 'UNAUTHORIZED' && window.App && typeof window.App.forceLogout === 'function') {
          window.App.forceLogout(err.message);
        }
        throw err;
      }
      if (opts.cacheKey) {
        self.cache[opts.cacheKey] = json.data;
      }
      return json.data;
    };

    if (!opts.silent) self.setLoading(1);

    if (self.isGasNative()) {
      return new Promise(function(resolve, reject) {
        google.script.run
          .withSuccessHandler(function(res) {
            if (!opts.silent) self.setLoading(-1);
            try {
              resolve(processJson(res));
            } catch (e) {
              reject(e);
            }
          })
          .withFailureHandler(function(err) {
            if (!opts.silent) self.setLoading(-1);
            reject(new Error(err && err.message ? err.message : String(err)));
          })
          .handleApiRequest(JSON.stringify(bodyObj));
      });
    }

    var apiUrl = window.AppConfig.getApiUrl();
    if (!apiUrl) {
      if (!opts.silent) self.setLoading(-1);
      return Promise.reject(new Error('URL Backend Google Apps Script belum diatur.'));
    }

    return fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyObj)
    })
      .then(function(res) {
        if (!res.ok) {
          throw new Error('Server mengembalikan status HTTP ' + res.status);
        }
        return res.json();
      })
      .then(function(json) {
        if (!opts.silent) self.setLoading(-1);
        return processJson(json);
      })
      .catch(function(err) {
        if (!opts.silent) self.setLoading(-1);
        throw err;
      });
  }
};
