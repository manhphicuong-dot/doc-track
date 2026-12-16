(function (global) {
  'use strict';

  const STORAGE_KEY = 'doctrack_web_config_v1';
  const TOKEN_KEY = 'doctrack_web_token_v1';
  const SCOPES = 'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive';

  function extractSpreadsheetId(input) {
    const s = String(input || '').trim();
    if (!s) return '';
    const m = s.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (m) return m[1];
    return s;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return Object.assign({
        storageMode: 'cloud',
        googleClientId: '',
        spreadsheetId: '',
        geminiApiKeys: [],
        rootDriveFolderName: 'TaiLieuCongTy',
        unlockLicense: null
      }, parsed);
    } catch (_e) {
      return { storageMode: 'cloud', googleClientId: '', spreadsheetId: '', geminiApiKeys: [], rootDriveFolderName: 'TaiLieuCongTy', unlockLicense: null };
    }
  }

  function saveConfig(patch) {
    const cur = loadConfig();
    const next = Object.assign({}, cur, patch || {});
    if (next.spreadsheetId) next.spreadsheetId = extractSpreadsheetId(next.spreadsheetId);
    if (typeof next.geminiApiKeys === 'string') {
      next.geminiApiKeys = next.geminiApiKeys.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  // Support importing config from URL hash: #cfg=base64(...)
  (function importFromHash() {
    try {
      const hash = global.location && global.location.hash ? global.location.hash : '';
      const m = hash.match(/cfg=([^&]+)/);
      if (m && m[1]) {
        const json = decodeURIComponent(escape(atob(decodeURIComponent(m[1]))));
        const imported = JSON.parse(json);
        if (imported && typeof imported === 'object') {
          saveConfig(imported);
          history.replaceState(null, '', global.location.pathname + global.location.search);
        }
      }
    } catch (_e) {}
  })();

  global.DocTrackWebConfig = {
    load: loadConfig,
    save: saveConfig,
    extractSpreadsheetId
  };

  // ==================== GOOGLE IDENTITY SERVICES (GIS) AUTH ====================
  let tokenClient = null;
  let cachedToken = null;
  let pendingAuthResolve = null;
  let pendingAuthReject = null;

  function loadStoredToken() {
    try {
      const raw = sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.access_token && parsed.expires_at && Date.now() < parsed.expires_at - 30000) {
        return parsed;
      }
    } catch (_e) {}
    return null;
  }

  function saveStoredToken(tokenResp) {
    if (!tokenResp || !tokenResp.access_token) return;
    const expiresIn = Number(tokenResp.expires_in) || 3500;
    const data = {
      access_token: tokenResp.access_token,
      expires_at: Date.now() + expiresIn * 1000
    };
    cachedToken = data;
    try {
      localStorage.setItem(TOKEN_KEY, JSON.stringify(data));
    } catch (_e) {}
  }

  function clearToken() {
    cachedToken = null;
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    } catch (_e) {}
  }

  function isSignedIn() {
    if (cachedToken && Date.now() < cachedToken.expires_at - 30000) return true;
    const stored = loadStoredToken();
    if (stored) {
      cachedToken = stored;
      return true;
    }
    return false;
  }

  function initTokenClient() {
    const cfg = loadConfig();
    if (!cfg.googleClientId) {
      throw new Error('Chưa nhập Google OAuth Client ID (Web). Vui lòng mở Cài Đặt Kết Nối.');
    }
    if (!global.google || !global.google.accounts || !global.google.accounts.oauth2) {
      throw new Error('Thư viện Google Identity Services chưa tải xong. Vui lòng kiểm tra kết nối mạng và thử lại.');
    }
    tokenClient = global.google.accounts.oauth2.initTokenClient({
      client_id: cfg.googleClientId.trim(),
      scope: SCOPES,
      callback: (resp) => {
        if (resp && resp.access_token) {
          saveStoredToken(resp);
          if (pendingAuthResolve) {
            const r = pendingAuthResolve;
            pendingAuthResolve = null;
            pendingAuthReject = null;
            r(resp.access_token);
          }
        } else {
          const err = new Error((resp && (resp.error_description || resp.error)) || 'Đăng nhập Google thất bại hoặc bị hủy.');
          if (pendingAuthReject) {
            const rj = pendingAuthReject;
            pendingAuthResolve = null;
            pendingAuthReject = null;
            rj(err);
          }
        }
      },
      error_callback: (err) => {
        const msg = (err && (err.message || err.type)) || 'Popup đăng nhập Google bị chặn hoặc lỗi.';
        if (pendingAuthReject) {
          const rj = pendingAuthReject;
          pendingAuthResolve = null;
          pendingAuthReject = null;
          rj(new Error(msg));
        }
      }
    });
    return tokenClient;
  }

  function requestToken(promptMode) {
    return new Promise((resolve, reject) => {
      try {
        const client = initTokenClient();
        pendingAuthResolve = resolve;
        pendingAuthReject = reject;
        client.requestAccessToken({ prompt: promptMode || '' });
      } catch (e) {
        reject(e);
      }
    });
  }

  async function ensureToken() {
    if (isSignedIn()) return cachedToken.access_token;
    throw new Error('Phiên đăng nhập Google chưa kích hoạt hoặc đã hết hạn. Vui lòng bấm "Đăng Nhập Google" trong Cài Đặt Kết Nối.');
  }

  async function refreshToken() {
    clearToken();
    return await requestToken('');
  }

  global.DocTrackWebAuth = {
    isSignedIn,
    ensureToken,
    refreshToken,
    login: () => requestToken('consent'),
    logout: () => {
      const tok = cachedToken && cachedToken.access_token;
      clearToken();
      if (tok && global.google && global.google.accounts && global.google.accounts.oauth2) {
        try { global.google.accounts.oauth2.revoke(tok); } catch (_e) {}
      }
    }
  };

  // ==================== RPC PROXY (google.script.run) ====================
  const WRITE_RPC_METHODS = new Set([
    'addDocument',
    'updateDocument',
    'deleteDocument',
    'moveDocument',
    'addFolder',
    'renameFolder',
    'deleteFolder',
    'moveFolder',
    'saveSettingsData',
    'renameOfflineLocInDocs',
    'batchTransferDocuments',
    'returnBorrowLog',
    'convertBorrowToHandover',
    'restockHandedOverDocument',
    'adjustDocumentCopies',
    'saveBorrowLog',
    'saveWorkflowTemplate',
    'deleteWorkflowTemplate'
  ]);

  async function dispatchRpc(method, args) {
    if (WRITE_RPC_METHODS.has(method)) {
      await global.DocTrackWebLicense.requireActiveUnlock();
    }
    const registry = Object.assign(
      {},
      global.DocTrackWebBackend || {},
      global.DocTrackWebAI || {},
      global.DocTrackWebLicense || {}
    );
    const fn = registry[method];
    if (typeof fn !== 'function') {
      throw new Error(`Hàm "${method}" chưa được hỗ trợ trên bản Web GitHub.`);
    }
    return await fn.apply(null, args || []);
  }

  function makeRunner(okCb, errCb) {
    const base = {
      withSuccessHandler: function (fn) { return makeRunner(fn, errCb); },
      withFailureHandler: function (fn) { return makeRunner(okCb, fn); }
    };
    return new Proxy(base, {
      get: function (target, prop) {
        if (prop in target) return target[prop];
        return function () {
          const args = Array.prototype.slice.call(arguments);
          dispatchRpc(String(prop), args)
            .then(function (res) { if (typeof okCb === 'function') okCb(res); })
            .catch(function (err) {
              if (typeof errCb === 'function') errCb(err);
              else console.error('Web RPC Error:', prop, err);
            });
        };
      }
    });
  }

  function ensureGoogleScriptShim() {
    global.google = global.google || {};
    if (!global.google.script || !global.google.script.run) {
      global.google.script = {
        get run() { return makeRunner(null, null); }
      };
    }
  }
  ensureGoogleScriptShim();
  const _gisGuard = setInterval(ensureGoogleScriptShim, 100);
  global.addEventListener('load', function () {
    ensureGoogleScriptShim();
    setTimeout(function () { clearInterval(_gisGuard); }, 5000);
  });

  // Compatibility bridge for UI controls in Index.html
  global.vggDesktopBridge = {
    isWebMobileMode: true,
    getStatus: async () => {
      const cfg = loadConfig();
      const signedIn = isSignedIn();
      return {
        storageMode: 'cloud',
        hasClientSecret: !!cfg.googleClientId,
        googleClientId: cfg.googleClientId || '',
        hasSpreadsheetId: !!cfg.spreadsheetId,
        geminiKeyCount: Array.isArray(cfg.geminiApiKeys) ? cfg.geminiApiKeys.length : 0,
        hasGoogleToken: signedIn,
        configured: !!(cfg.googleClientId && cfg.spreadsheetId && signedIn),
        localDataDir: '',
        appVersion: '3.3.25-web'
      };
    },
    saveConfig: async (patch) => {
      const next = saveConfig(patch);
      return {
        storageMode: 'cloud',
        hasClientSecret: !!next.googleClientId,
        hasSpreadsheetId: !!next.spreadsheetId,
        geminiKeyCount: Array.isArray(next.geminiApiKeys) ? next.geminiApiKeys.length : 0,
        hasGoogleToken: isSignedIn(),
        configured: !!(next.googleClientId && next.spreadsheetId && isSignedIn())
      };
    },
    loginGoogle: async () => {
      await global.DocTrackWebAuth.login();
      return { success: true };
    },
    logoutGoogle: async () => {
      global.DocTrackWebAuth.logout();
      return { success: true };
    },
    reloadApp: () => global.location.reload(),
    openExternalUrl: (url) => {
      if (url) global.open(url, '_blank', 'noopener');
    },
    callRpc: (method, args) => dispatchRpc(method, args)
  };
})(window);
