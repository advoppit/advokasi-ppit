/**
 * js/utils.js — Utilitas Normalisasi Turki, Kamus Teks Dinamis, Full-Screen Reader, & CSV
 */
window.AppUtils = {
  teksMap: {},

  setTeksMap: function(map) {
    this.teksMap = map || {};
    try {
      window.AppConfig.writeStorage('ppit_advokasi_teks_map', JSON.stringify(this.teksMap));
    } catch (e) {}
    this.applyStaticTexts();
  },

  loadCachedTeksMap: function() {
    try {
      var raw = window.AppConfig.readStorage('ppit_advokasi_teks_map');
      if (raw) {
        this.teksMap = JSON.parse(raw) || {};
        this.applyStaticTexts();
      }
    } catch (e) {}
  },

  t: function(key, fallback) {
    if (this.teksMap && Object.prototype.hasOwnProperty.call(this.teksMap, key)) {
      var val = this.teksMap[key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return String(val);
      }
    }
    return fallback !== undefined ? String(fallback) : String(key);
  },

  applyStaticTexts: function() {
    var self = this;
    document.querySelectorAll('[data-t]').forEach(function(el) {
      var key = el.getAttribute('data-t');
      var def = el.getAttribute('data-t-default') || el.textContent;
      if (!el.getAttribute('data-t-default')) {
        el.setAttribute('data-t-default', def);
      }
      el.textContent = self.t(key, def);
    });
  },

  normalizeTurkish: function(str) {
    return String(str || '')
      .replace(/\u0130/g, 'i')
      .replace(/I/g, 'i')
      .replace(/\u0131/g, 'i')
      .replace(/[\u015e\u015f]/g, 's')
      .replace(/[\u011e\u011f]/g, 'g')
      .replace(/[\u00dc\u00fc]/g, 'u')
      .replace(/[\u00d6\u00f6]/g, 'o')
      .replace(/[\u00c7\u00e7]/g, 'c')
      .replace(/[\u00c2\u00e2]/g, 'a')
      .replace(/[\u00ce\u00ee]/g, 'i')
      .replace(/[\u00db\u00fb]/g, 'u')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  },

  normalizeProvinceKey: function(str) {
    var norm = this.normalizeTurkish(str);
    var aliases = {
      'afyon': 'afyonkarahisar',
      'icel': 'mersin',
      'k. maras': 'kahramanmaras',
      'k.maras': 'kahramanmaras'
    };
    return aliases[norm] || norm;
  },

  escapeHtml: function(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  showToast: function(message, type, durationMs) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function() {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durationMs || 3600);
  },

  bindPasswordToggle: function(inputId, btnId) {
    var input = document.getElementById(inputId);
    var btn = document.getElementById(btnId);
    if (!input || !btn) return;
    var eyeOpenSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    var eyeClosedSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    var syncIcon = function() {
      var shown = input.type === 'text';
      btn.innerHTML = shown ? eyeClosedSvg : eyeOpenSvg;
      btn.setAttribute('aria-label', shown ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      btn.setAttribute('title', shown ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
    };
    syncIcon();
    btn.addEventListener('click', function() {
      input.type = input.type === 'password' ? 'text' : 'password';
      syncIcon();
    });
  },

  openConfirmModal: function(title, message, confirmLabel, onConfirm) {
    var self = this;
    var bodyHtml = '<p style="font-size:0.92rem;line-height:1.55;color:var(--ink-primary);">' + self.escapeHtml(message) + '</p>';
    var footerHtml =
      '<button type="button" id="confirm-cancel-btn" class="btn btn-secondary">Batal</button>' +
      '<button type="button" id="confirm-ok-btn" class="btn btn-danger">' + self.escapeHtml(confirmLabel || 'Hapus') + '</button>';
    self.openModal(title || 'Konfirmasi', bodyHtml, footerHtml);
    document.getElementById('confirm-cancel-btn').addEventListener('click', self.closeModal);
    document.getElementById('confirm-ok-btn').addEventListener('click', function() {
      var okBtn = document.getElementById('confirm-ok-btn');
      if (typeof onConfirm === 'function') onConfirm(okBtn);
    });
  },

  openModal: function(title, bodyHtml, footerHtml) {
    var backdrop = document.getElementById('modal-backdrop');
    var titleEl = document.getElementById('modal-title');
    var bodyEl = document.getElementById('modal-body');
    var footerEl = document.getElementById('modal-footer');
    if (!backdrop) return;
    titleEl.textContent = title || 'Detail';
    bodyEl.innerHTML = bodyHtml || '';
    footerEl.innerHTML = footerHtml || '';
    backdrop.classList.remove('hidden');
  },

  closeModal: function() {
    var backdrop = document.getElementById('modal-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
  },

  openFullscreenReader: function(title, metaHtml, summaryText, guideText, footerNote, onDeleteClick) {
    var reader = document.getElementById('fullscreen-reader');
    if (!reader) return;
    document.getElementById('reader-title').textContent = title || '';
    document.getElementById('reader-meta').innerHTML = metaHtml || '';
    document.getElementById('reader-summary').textContent = summaryText || '';
    document.getElementById('reader-guide').textContent = guideText || '';
    document.getElementById('reader-footer-note').textContent = footerNote || '';
    var delBtn = document.getElementById('reader-delete-btn');
    if (delBtn) {
      if (typeof onDeleteClick === 'function') {
        delBtn.classList.remove('hidden');
        delBtn.onclick = onDeleteClick;
      } else {
        delBtn.classList.add('hidden');
        delBtn.onclick = null;
      }
    }
    reader.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  },

  closeFullscreenReader: function() {
    var reader = document.getElementById('fullscreen-reader');
    if (reader) reader.classList.add('hidden');
    document.body.style.overflow = '';
  },

  urgencyBadge: function(urgensi) {
    var u = String(urgensi || '').trim() === 'Rutin' ? 'Biasa' : String(urgensi || '').trim();
    var cls = 'prio-biasa';
    if (u === 'Darurat') cls = 'prio-darurat';
    else if (u === 'Mendesak') cls = 'prio-mendesak';
    return '<span class="prio-tag ' + cls + '"><span class="prio-bar" aria-hidden="true"></span><span>' + this.escapeHtml(u) + '</span></span>';
  },

  statusBadge: function(status) {
    var s = String(status || '').trim();
    var cls = 'is-berjalan';
    var label = s;
    if (s.indexOf('Selesai') === 0) {
      cls = 'is-selesai';
      label = 'Selesai';
    } else if (s === 'Eskalasi Pusat' || s === 'Diteruskan ke Pusat') {
      cls = 'is-pusat';
      label = 'Diteruskan ke Pusat';
    } else if (s === 'Baru Masuk') {
      cls = 'is-baru';
    }
    return '<span class="status-chip ' + cls + '"><span class="status-pip" aria-hidden="true"></span><span>' + this.escapeHtml(label) + '</span></span>';
  },

  caseStatusPair: function(urgensi, status) {
    return (
      '<div class="status-pair">' +
        this.statusBadge(status) +
        this.urgencyBadge(urgensi) +
      '</div>'
    );
  },

  buildOptions: function(items, selectedVal, includeAllLabel) {
    var html = '';
    if (includeAllLabel) {
      html += '<option value="ALL">' + this.escapeHtml(includeAllLabel) + '</option>';
    }
    for (var i = 0; i < items.length; i++) {
      var val = typeof items[i] === 'object' ? items[i].value : items[i];
      var lbl = typeof items[i] === 'object' ? items[i].label : items[i];
      var sel = val === selectedVal ? ' selected' : '';
      html += '<option value="' + this.escapeHtml(val) + '"' + sel + '>' + this.escapeHtml(lbl) + '</option>';
    }
    return html;
  },

  nowDateInput: function() {
    var d = new Date();
    var pad = function(n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  },

  nowLocalDatetimeInput: function() {
    var d = new Date();
    var pad = function(n) { return n < 10 ? '0' + n : String(n); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  },

  parseCsvText: function(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;
    var clean = String(text || '').replace(/^\uFEFF/, '');
    for (var i = 0; i < clean.length; i++) {
      var ch = clean[i];
      var next = clean[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cell.trim());
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell.trim());
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell.trim());
      rows.push(row);
    }
    return rows.filter(function(r) {
      return r.some(function(c) { return c !== ''; });
    });
  },

  downloadCsv: function(filename, headers, rows) {
    var escapeCell = function(val) {
      var s = String(val === undefined || val === null ? '' : val);
      if (/[",\r\n]/.test(s)) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };
    var lines = [headers.map(escapeCell).join(',')];
    for (var i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(escapeCell).join(','));
    }
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
