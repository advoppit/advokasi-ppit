/**
 * js/app.js — Pengendali Utama, Kamus Teks Dinamis, Transisi Halaman, & Full-Screen Reader
 */
window.App = {
  bootstrap: null,
  currentRoute: 'dashboard',
  _heartbeatTimer: null,
  _shownAlertIds: {},

  init: function() {
    var self = this;
    if (window.applyAppLogos) window.applyAppLogos();
    window.AppConfig.initDeviceLabel();
    window.AppUtils.loadCachedTeksMap();
    self.bindGlobalEvents();

    var apiInput = document.getElementById('api-url-input');
    if (apiInput) apiInput.value = window.AppConfig.getApiUrl();

    var isNativeGas = window.AppApi.isGasNative();
    var host = (window.location && window.location.hostname) ? window.location.hostname : '';
    var isLocal = host === '127.0.0.1' || host === 'localhost';
    var apiConfigBox = document.getElementById('api-config-box');
    if ((isNativeGas || (!isLocal && window.AppConfig.DEFAULT_GAS_API_URL)) && apiConfigBox) {
      apiConfigBox.classList.add('hidden');
    }

    var token = window.AppApi.getToken();
    var exitAt = parseInt(window.AppConfig.readStorage(window.AppConfig.STORAGE_EXIT_AT_KEY) || '0', 10);
    var activeBeat = parseInt(window.AppConfig.readStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY) || '0', 10);
    var lastSeen = Math.max(exitAt || 0, activeBeat || 0);
    var withinGrace = Boolean(token) && lastSeen > 0 && (Date.now() - lastSeen) <= window.AppConfig.SESSION_GRACE_MS;

    if (!withinGrace) {
      token = '';
      window.AppApi.setToken('');
      window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
      window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, '');
    } else {
      window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
    }

    var urlToken = '';
    try {
      urlToken = new URLSearchParams(window.location.search).get('resetToken') || '';
    } catch (e) {}
    var initialReset = window.INITIAL_RESET_TOKEN || urlToken;

    if (initialReset) {
      self.showLogin();
      self.openForgotPasswordModal(initialReset);
      return;
    }

    if (token && (isNativeGas || window.AppConfig.getApiUrl())) {
      window.AppApi.call('getBootstrap', {})
        .then(function(data) {
          self.enterApp(data);
        })
        .catch(function() {
          window.AppApi.setToken('');
          self.showLogin();
        });
    } else {
      if (isNativeGas || window.AppConfig.getApiUrl()) {
        window.AppApi.call('getPublicConfig', {}, { silent: true })
          .then(function(cfg) {
            if (cfg && cfg.teksMap) window.AppUtils.setTeksMap(cfg.teksMap);
          })
          .catch(function() {});
      }
      self.showLogin();
    }
  },

  bindGlobalEvents: function() {
    var self = this;

    document.getElementById('modal-close-btn').addEventListener('click', window.AppUtils.closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', function(e) {
      if (e.target === e.currentTarget) window.AppUtils.closeModal();
    });

    var readerClose = document.getElementById('reader-close-btn');
    if (readerClose) {
      readerClose.addEventListener('click', window.AppUtils.closeFullscreenReader);
    }
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        window.AppUtils.closeModal();
        window.AppUtils.closeFullscreenReader();
      }
    });

    window.AppUtils.bindPasswordToggle('login-password', 'login-password-toggle');

    // Catat waktu keluar halaman untuk grace period 10 menit; auto-logout jika > 10 menit
    window.addEventListener('pagehide', function() {
      self.stopSessionHeartbeat();
      if (window.AppApi.getToken()) {
        window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, String(Date.now()));
      }
    });
    window.addEventListener('pageshow', function(e) {
      if (e && e.persisted && window.AppApi.getToken()) {
        var exitAt = parseInt(window.AppConfig.readStorage(window.AppConfig.STORAGE_EXIT_AT_KEY) || '0', 10);
        if (exitAt > 0 && (Date.now() - exitAt) > window.AppConfig.SESSION_GRACE_MS) {
          self.forceLogout('Waktu tunggu 10 menit habis. Silakan login kembali.');
        } else {
          window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
          self.startSessionHeartbeat();
        }
      }
    });
    document.addEventListener('visibilitychange', function() {
      if (!self.bootstrap || !window.AppApi.getToken()) return;
      if (document.visibilityState === 'hidden') {
        window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, String(Date.now()));
      } else if (document.visibilityState === 'visible') {
        var exitAt = parseInt(window.AppConfig.readStorage(window.AppConfig.STORAGE_EXIT_AT_KEY) || '0', 10);
        window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
        if (exitAt > 0 && (Date.now() - exitAt) > window.AppConfig.SESSION_GRACE_MS) {
          self.forceLogout('Sesi berakhir karena keluar lebih dari 10 menit. Silakan login kembali.');
        } else {
          window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, String(Date.now()));
          window.AppApi.call('pingSession', {}, { silent: true }).catch(function() {});
        }
      }
    });

    document.getElementById('toggle-api-config').addEventListener('click', function() {
      document.getElementById('api-config-panel').classList.toggle('hidden');
    });

    document.getElementById('save-api-url-btn').addEventListener('click', function() {
      var val = document.getElementById('api-url-input').value.trim();
      window.AppConfig.setApiUrl(val);
      window.AppUtils.showToast('URL Backend tersimpan.', 'success');
    });

    var forgotBtn = document.getElementById('forgot-password-btn');
    if (forgotBtn) {
      forgotBtn.addEventListener('click', function() {
        self.openForgotPasswordModal('');
      });
    }

    document.getElementById('login-form').addEventListener('submit', function(e) {
      e.preventDefault();
      e.stopPropagation();
      self.handleLoginSubmit();
      return false;
    });

    document.getElementById('login-submit-btn').addEventListener('click', function(e) {
      e.preventDefault();
      self.handleLoginSubmit();
    });

    document.querySelectorAll('[data-route]').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var route = btn.getAttribute('data-route');
        self.closeDrawer();
        self.navigate(route, false);
      });
    });

    document.getElementById('more-menu-trigger').addEventListener('click', function() {
      document.getElementById('more-drawer-backdrop').classList.remove('hidden');
    });
    document.getElementById('more-drawer-close').addEventListener('click', function() {
      self.closeDrawer();
    });
    document.getElementById('more-drawer-backdrop').addEventListener('click', function(e) {
      if (e.target === e.currentTarget) self.closeDrawer();
    });

    var triggerRefresh = function() {
      window.AppApi.invalidateCache();
      window.AppApi.call('getBootstrap', {})
        .then(function(data) {
          if (data) {
            self.bootstrap = data;
            if (data.teksMap) window.AppUtils.setTeksMap(data.teksMap);
          }
          self.navigate(self.currentRoute, true);
          window.AppUtils.showToast('Data diperbarui.', '');
        })
        .catch(function() {
          self.navigate(self.currentRoute, true);
        });
    };

    var mobRef = document.getElementById('global-refresh-btn');
    var deskRef = document.getElementById('desktop-refresh-btn');
    if (mobRef) mobRef.addEventListener('click', triggerRefresh);
    if (deskRef) deskRef.addEventListener('click', triggerRefresh);

    document.getElementById('desktop-logout-btn').addEventListener('click', function() { self.logout(); });
    document.getElementById('mobile-logout-btn').addEventListener('click', function() { self.logout(); });
  },

  closeDrawer: function() {
    document.getElementById('more-drawer-backdrop').classList.add('hidden');
  },

  showLogin: function() {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
  },

  handleLoginSubmit: function() {
    var self = this;
    var btn = document.getElementById('login-submit-btn');
    if (btn.disabled) return;
    var username = document.getElementById('login-username').value.trim();
    var password = document.getElementById('login-password').value;
    if (!username || !password) {
      window.AppUtils.showToast('Username dan kata sandi wajib diisi.', 'error');
      return;
    }

    btn.disabled = true;
    var oldLabel = window.AppUtils.t('login_submit_btn', 'Masuk');
    btn.textContent = 'Memeriksa...';

    window.AppConfig.initDeviceLabel().then(function(deviceLabel) {
      return window.AppApi.call('login', {
        username: username,
        password: password,
        deviceId: window.AppConfig.getDeviceId(),
        deviceLabel: deviceLabel
      });
    })
      .then(function(res) {
        if (!res || !res.token || !res.user) {
          throw new Error('Respons login tidak valid.');
        }
        window.AppApi.setToken(res.token);
        window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
        window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, String(Date.now()));
        self.enterApp(res);
      })
      .catch(function(err) {
        window.AppUtils.showToast(err.message, 'error', 5200);
      })
      .finally(function() {
        btn.disabled = false;
        btn.textContent = oldLabel;
      });
  },

  openForgotPasswordModal: function(prefillToken) {
    var U = window.AppUtils;
    var step = prefillToken ? 2 : 1;

    var renderStep = function(activeStep, tokenVal, infoBanner) {
      var bodyHtml =
        '<div class="form-stack">' +
          '<div class="segmented" style="align-self:flex-start;">' +
            '<button type="button" id="fp-tab-1" class="' + (activeStep === 1 ? 'active' : '') + '">1. Kirim ke Gmail</button>' +
            '<button type="button" id="fp-tab-2" class="' + (activeStep === 2 ? 'active' : '') + '">2. Kode 6 Digit</button>' +
          '</div>' +
          (infoBanner ? '<div class="notice-banner"><div>' + infoBanner + '</div></div>' : '') +
          (activeStep === 1
            ? '<div class="field-group">' +
                '<label for="fp-identifier">Username atau Gmail PIC</label>' +
                '<input id="fp-identifier" type="text" placeholder="wilayah_ist / email@gmail.com">' +
              '</div>'
            : '<div class="field-group">' +
                '<label for="fp-token">Kode Reset (6 Digit Angka)</label>' +
                '<input id="fp-token" class="mono" type="text" inputmode="numeric" maxlength="6" placeholder="Contoh: 482910" value="' + U.escapeHtml(tokenVal || '') + '">' +
              '</div>' +
              '<div class="field-group">' +
                '<label for="fp-new-pass">Kata Sandi Baru (Min. 6 karakter)</label>' +
                '<div class="password-field-wrap">' +
                  '<input id="fp-new-pass" type="password" minlength="6">' +
                  '<button type="button" id="fp-new-pass-toggle" class="pw-eye-btn" aria-label="Tampilkan atau sembunyikan kata sandi"></button>' +
                '</div>' +
              '</div>') +
        '</div>';

      var footerHtml =
        '<button type="button" id="fp-close" class="btn btn-secondary">Batal</button>' +
        (activeStep === 1
          ? '<button type="button" id="fp-send-btn" class="btn btn-primary">Kirim ke Gmail</button>'
          : '<button type="button" id="fp-confirm-btn" class="btn btn-primary">Simpan Sandi</button>');

      U.openModal('Reset Kata Sandi', bodyHtml, footerHtml);

      document.getElementById('fp-close').addEventListener('click', U.closeModal);
      if (activeStep === 2) {
        U.bindPasswordToggle('fp-new-pass', 'fp-new-pass-toggle');
      }
      document.getElementById('fp-tab-1').addEventListener('click', function() { renderStep(1, '', ''); });
      document.getElementById('fp-tab-2').addEventListener('click', function() { renderStep(2, tokenVal, ''); });

      if (activeStep === 1) {
        document.getElementById('fp-send-btn').addEventListener('click', function() {
          var btn = document.getElementById('fp-send-btn');
          var identifier = document.getElementById('fp-identifier').value.trim();
          if (!identifier) { U.showToast('Isi username atau email.', 'error'); return; }
          btn.disabled = true;
          btn.textContent = 'Mengirim...';
          var clientBaseUrl = window.AppApi.isGasNative() ? '' : (window.location.origin + window.location.pathname);

          window.AppApi.call('requestPasswordReset', { identifier: identifier, clientBaseUrl: clientBaseUrl })
            .then(function(res) {
              U.showToast('Email terkirim ke ' + res.maskedEmail, 'success');
              renderStep(2, '', 'Tautan &amp; kode dikirim ke <strong>' + U.escapeHtml(res.maskedEmail) + '</strong>.');
            })
            .catch(function(err) { U.showToast(err.message, 'error'); })
            .finally(function() {
              if (document.getElementById('fp-send-btn')) { btn.disabled = false; btn.textContent = 'Kirim ke Gmail'; }
            });
        });
      } else {
        document.getElementById('fp-confirm-btn').addEventListener('click', function() {
          var btn = document.getElementById('fp-confirm-btn');
          var tVal = document.getElementById('fp-token').value.trim();
          var pVal = document.getElementById('fp-new-pass').value;
          if (!tVal || pVal.length < 6) { U.showToast('Lengkapi kode dan sandi baru.', 'error'); return; }
          btn.disabled = true;
          btn.textContent = 'Menyimpan...';

          window.AppApi.call('confirmPasswordReset', { tokenReset: tVal, newPassword: pVal })
            .then(function(res) {
              U.closeModal();
              U.showToast('Sandi diperbarui. Silakan masuk.', 'success');
              var uInput = document.getElementById('login-username');
              if (uInput && res.username) uInput.value = res.username;
              var pInput = document.getElementById('login-password');
              if (pInput) { pInput.value = ''; pInput.focus(); }
            })
            .catch(function(err) { U.showToast(err.message, 'error'); })
            .finally(function() {
              if (document.getElementById('fp-confirm-btn')) { btn.disabled = false; btn.textContent = 'Simpan Sandi'; }
            });
        });
      }
    };

    renderStep(step, prefillToken || '', prefillToken ? 'Kode reset terdeteksi dari tautan.' : '');
  },

  enterApp: function(bootstrapData) {
    this.bootstrap = bootstrapData;
    if (bootstrapData.teksMap) {
      window.AppUtils.setTeksMap(bootstrapData.teksMap);
    }
    var user = bootstrapData.user;
    var isSuper = String(user.peran || '').toUpperCase() === 'SUPER_ADMIN';
    var badgeText = 'PPI Turki';
    if (!isSuper) {
      var wObj = (bootstrapData.wilayahList || []).find(function(w) {
        return w.kodeWilayah === user.kodeWilayah;
      });
      badgeText = (wObj && wObj.namaWilayah) ? wObj.namaWilayah : ('PPI ' + (user.kodeWilayah || 'Wilayah'));
    }
    var mobSub = document.getElementById('user-badge-subtitle');
    var deskSub = document.getElementById('user-badge-subtitle-desktop');
    if (mobSub) mobSub.textContent = badgeText;
    if (deskSub) deskSub.textContent = badgeText;

    document.getElementById('nav-admin-desktop').classList.toggle('hidden', !isSuper);
    document.getElementById('nav-admin-drawer').classList.toggle('hidden', !isSuper);

    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    this.navigate('dashboard', false);
    this.startSessionHeartbeat();
    this.prefetchCommonViews();
  },

  startSessionHeartbeat: function() {
    var self = this;
    self.stopSessionHeartbeat();
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, String(Date.now()));
    self._heartbeatTimer = setInterval(function() {
      if (!self.bootstrap || !window.AppApi.getToken()) return;
      if (document.visibilityState !== 'visible') return;
      window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, String(Date.now()));
      window.AppApi.call('pingSession', {}, { silent: true }).catch(function() {});
    }, 12000);
  },

  stopSessionHeartbeat: function() {
    if (this._heartbeatTimer) {
      clearInterval(this._heartbeatTimer);
      this._heartbeatTimer = null;
    }
  },

  handleSecurityAlert: function(alertObj) {
    if (!alertObj || !alertObj.deviceLabel) return;
    var key = alertObj.id || (alertObj.deviceLabel + ':' + alertObj.time);
    if (this._shownAlertIds[key]) return;
    this._shownAlertIds[key] = true;
    var hhmm = alertObj.time ? (' pukul ' + String(alertObj.time).slice(11, 16)) : '';
    window.AppUtils.showToast(
      'Peringatan: Perangkat ' + alertObj.deviceLabel + ' mencoba login ke akun ini' + hhmm + ' dan telah ditolak.',
      'error',
      7500
    );
  },

  prefetchCommonViews: function() {
    var self = this;
    setTimeout(function() {
      if (!self.bootstrap || !window.AppApi.getToken()) return;
      var boot = self.bootstrap;
      var isSuper = String(boot.user.peran || '').toUpperCase() === 'SUPER_ADMIN';
      var defaultKode = boot.user.peran === 'WILAYAH'
        ? boot.user.kodeWilayah
        : (boot.wilayahList && boot.wilayahList[0] ? boot.wilayahList[0].kodeWilayah : 'IST');
      if (window.ViewsCases) {
        var cf = Object.assign({}, window.ViewsCases.caseFilters);
        if (!isSuper) cf.wilayah = boot.user.kodeWilayah;
        window.AppApi.call('listCases', cf, {
          cacheKey: 'cases:' + JSON.stringify(cf),
          silent: true
        }).catch(function() {});
        window.AppApi.call('listBankSolusi', window.ViewsCases.solusiFilters, {
          cacheKey: 'solusi:' + JSON.stringify(window.ViewsCases.solusiFilters),
          silent: true
        }).catch(function() {});
      }
      var today = window.AppUtils.nowDateInput();
      window.AppApi.call('getNextTicketPreview', { kodeWilayah: defaultKode, tanggalLapor: today }, {
        cacheKey: 'ticket:' + defaultKode + ':' + today,
        silent: true
      }).catch(function() {});
    }, 350);
  },

  navigate: function(route, forceRefresh) {
    this.currentRoute = route;
    document.querySelectorAll('[data-route]').forEach(function(el) {
      el.classList.toggle('active', el.getAttribute('data-route') === route);
    });

    window.AppMap.destroy();
    window.AppCharts.destroyAll();
    window.AppUtils.closeFullscreenReader();

    var mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.classList.remove('page-anim');
      void mainEl.offsetWidth;
      mainEl.classList.add('page-anim');
    }

    switch (route) {
      case 'dashboard':
        window.ViewsDashboard.render(forceRefresh);
        break;
      case 'lapor':
        window.ViewsCases.renderLapor();
        break;
      case 'kolektif':
        window.ViewsCases.renderKolektif();
        break;
      case 'kasus':
        window.ViewsCases.renderKasus(forceRefresh);
        break;
      case 'solusi':
        window.ViewsCases.renderSolusi(forceRefresh);
        break;
      case 'lpj':
        window.ViewsAdmin.renderLpj(forceRefresh);
        break;
      case 'admin':
        window.ViewsAdmin.renderAdmin(forceRefresh);
        break;
      default:
        window.ViewsDashboard.render(forceRefresh);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  logout: function() {
    var self = this;
    self.stopSessionHeartbeat();
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, '');
    window.AppApi.call('logout', {}, { silent: true }).catch(function() {});
    self.forceLogout('Anda telah keluar.');
  },

  forceLogout: function(msg) {
    this.stopSessionHeartbeat();
    window.AppApi.setToken('');
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_EXIT_AT_KEY, '');
    window.AppConfig.writeStorage(window.AppConfig.STORAGE_ACTIVE_BEAT_KEY, '');
    window.AppApi.invalidateCache();
    if (window.ViewsCases && window.ViewsCases.caseFilters) {
      window.ViewsCases.caseFilters.wilayah = 'ALL';
      window.ViewsCases.caseFilters.izinEdit = 'ALL';
      window.ViewsCases.caseFilters.offset = 0;
    }
    this.bootstrap = null;
    this.closeDrawer();
    this.showLogin();
    if (msg) window.AppUtils.showToast(msg, '');
  }
};

(function bootstrapApp() {
  var start = function() {
    try {
      window.App.init();
    } catch (err) {
      if (window.AppUtils && window.AppUtils.showToast) {
        window.AppUtils.showToast('Gagal memuat aplikasi: ' + err.message, 'error');
      }
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
