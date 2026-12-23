(function () {
  'use strict';

  function el(tag, attrs, html) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (k === 'className') node.className = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function injectModal() {
    if (document.getElementById('web-setup-modal')) return;
    const modal = el('div', {
      id: 'web-setup-modal',
      className: 'fixed inset-0 z-[9999] hidden items-center justify-center bg-slate-900/70 backdrop-blur-sm p-2 sm:p-4'
    });

    modal.innerHTML = `
      <div id="web-setup-card" class="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto border border-slate-200 flex flex-col">
        <div class="px-5 py-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white flex items-center justify-between sticky top-0 z-10">
          <div class="flex items-center gap-2.5">
            <i class="fas fa-cloud text-lg"></i>
            <div>
              <h3 class="font-bold text-base leading-tight">Cấu Hình Cloud</h3>
            </div>
          </div>
          <button id="web-setup-close" class="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="p-4 sm:p-5 space-y-4 text-sm text-slate-700">
          <div id="web-setup-status-box" class="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs">
            <div class="font-bold text-slate-800">Trạng thái kết nối: <span id="ws-conn-badge" class="text-emerald-600 font-bold">Online</span></div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">1. Google OAuth Client ID (Web Application) <span id="ws-client-badge" class="text-emerald-600 font-semibold"></span></label>
            <input id="ws-client-id" type="text" placeholder="xxxxxx-yyyyyy.apps.googleusercontent.com"
              class="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-xs font-mono">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">2. ID hoặc Link Google Sheet dữ liệu <span id="ws-sheet-badge" class="text-emerald-600 font-semibold"></span></label>
            <input id="ws-sheet-id" type="text" placeholder="Dán link https://docs.google.com/spreadsheets/d/... hoặc ID"
              class="w-full px-3 py-2.5 rounded-xl border border-slate-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-xs">
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">3. Gemini API Key (tùy chọn, dùng cho AI) <span id="ws-gemini-badge" class="text-emerald-600 font-semibold"></span></label>
            <textarea id="ws-gemini-keys" rows="2" placeholder="Mỗi key 1 dòng hoặc cách nhau dấu phẩy (bỏ trống để giữ key cũ)"
              class="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none text-xs font-mono"></textarea>
          </div>

          <div class="flex flex-wrap gap-2 pt-1">
            <button id="ws-save-btn" class="flex-1 min-w-[130px] py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow">
              <i class="fas fa-save mr-1.5"></i> Lưu Cấu Hình
            </button>
            <button id="ws-login-btn" class="flex-1 min-w-[140px] py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow">
              <i class="fab fa-google mr-1.5"></i> Đăng Nhập Google
            </button>
            <button id="ws-logout-btn" class="py-2.5 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs hidden">
              Đăng xuất
            </button>
          </div>

          <div class="border-t border-slate-200 pt-3 flex flex-wrap gap-2 items-center justify-between">
            <span class="text-[11px] text-slate-500">Chuyển cấu hình nhanh sang điện thoại khác:</span>
            <button id="ws-copy-link-btn" class="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold">
              <i class="fas fa-link mr-1"></i> Copy Link Cấu Hình
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const closeBtn = document.getElementById('web-setup-close');
    const saveBtn = document.getElementById('ws-save-btn');
    const loginBtn = document.getElementById('ws-login-btn');
    const logoutBtn = document.getElementById('ws-logout-btn');
    const copyLinkBtn = document.getElementById('ws-copy-link-btn');

    closeBtn.onclick = () => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    };

    saveBtn.onclick = async () => {
      const clientId = document.getElementById('ws-client-id').value.trim();
      const sheetInput = document.getElementById('ws-sheet-id').value.trim();
      const geminiInput = document.getElementById('ws-gemini-keys').value.trim();
      const patch = {};
      if (clientId) patch.googleClientId = clientId;
      if (sheetInput) patch.spreadsheetId = sheetInput;
      if (geminiInput) patch.geminiApiKeys = geminiInput;
      window.DocTrackWebConfig.save(patch);
      await refreshSetupUi();
      if (window.Swal) {
        window.Swal.fire({ icon: 'success', title: 'Đã lưu cấu hình!', timer: 1400, showConfirmButton: false });
      }
    };

    loginBtn.onclick = async () => {
      const clientId = document.getElementById('ws-client-id').value.trim();
      const sheetInput = document.getElementById('ws-sheet-id').value.trim();
      if (clientId || sheetInput) {
        const patch = {};
        if (clientId) patch.googleClientId = clientId;
        if (sheetInput) patch.spreadsheetId = sheetInput;
        window.DocTrackWebConfig.save(patch);
      }
      try {
        await window.DocTrackWebAuth.login();
        await refreshSetupUi();
        if (window.Swal) {
          window.Swal.fire({ icon: 'success', title: 'Đăng nhập Google thành công!', text: 'Đang tải dữ liệu...', timer: 1400, showConfirmButton: false });
        }
        setTimeout(() => window.location.reload(), 600);
      } catch (e) {
        if (window.Swal) {
          window.Swal.fire({ icon: 'error', title: 'Lỗi đăng nhập', text: e.message || String(e) });
        } else {
          alert(e.message || String(e));
        }
      }
    };

    logoutBtn.onclick = () => {
      window.DocTrackWebAuth.logout();
      refreshSetupUi();
    };

    copyLinkBtn.onclick = async () => {
      const cfg = window.DocTrackWebConfig.load();
      const payload = {
        googleClientId: cfg.googleClientId || '',
        spreadsheetId: cfg.spreadsheetId || '',
        geminiApiKeys: cfg.geminiApiKeys || []
      };
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const shareUrl = window.location.origin + window.location.pathname + '#cfg=' + encodeURIComponent(encoded);
      try {
        await navigator.clipboard.writeText(shareUrl);
        if (window.Swal) {
          window.Swal.fire({ icon: 'success', title: 'Đã copy Link Cấu Hình!', text: 'Mở link này trên điện thoại khác để tự động điền cấu hình.', timer: 2000, showConfirmButton: false });
        }
      } catch (_e) {
        prompt('Copy link cấu hình này:', shareUrl);
      }
    };
  }

  async function refreshSetupUi() {
    const cfg = window.DocTrackWebConfig.load();
    const signedIn = window.DocTrackWebAuth.isSignedIn();
    const originEl = document.getElementById('ws-origin-text');
    if (originEl) originEl.textContent = window.location.origin;

    const clientInput = document.getElementById('ws-client-id');
    if (clientInput) {
      clientInput.value = '';
      clientInput.placeholder = cfg.googleClientId
        ? 'Đã lưu (bỏ trống để giữ nguyên, hoặc dán ID mới để đổi)'
        : 'xxxxxx-yyyyyy.apps.googleusercontent.com';
    }
    const clientBadge = document.getElementById('ws-client-badge');
    if (clientBadge) clientBadge.textContent = cfg.googleClientId ? '✔ Đã lưu' : '(Chưa nhập)';
    const sheetEl = document.getElementById('ws-sheet-id');
    if (sheetEl) sheetEl.value = '';
    const geminiEl = document.getElementById('ws-gemini-keys');
    if (geminiEl) geminiEl.value = '';

    const sheetBadge = document.getElementById('ws-sheet-badge');
    if (sheetBadge) sheetBadge.textContent = cfg.spreadsheetId ? '✔ Đã lưu' : '(Chưa nhập)';

    const geminiBadge = document.getElementById('ws-gemini-badge');
    const keyCount = Array.isArray(cfg.geminiApiKeys) ? cfg.geminiApiKeys.length : 0;
    if (geminiBadge) geminiBadge.textContent = keyCount > 0 ? `✔ Đã lưu ${keyCount} key` : '';

    const connBadge = document.getElementById('ws-conn-badge');
    const loginBtn = document.getElementById('ws-login-btn');
    const logoutBtn = document.getElementById('ws-logout-btn');
    if (connBadge) {
      if (cfg.googleClientId && cfg.spreadsheetId && signedIn) {
        connBadge.textContent = 'Online';
        connBadge.className = 'text-emerald-600 font-bold';
      } else {
        connBadge.textContent = 'Chưa kết nối';
        connBadge.className = 'text-amber-600 font-bold';
      }
    }
    if (loginBtn) {
      loginBtn.classList.toggle('hidden', !!signedIn);
    }
    if (logoutBtn) {
      logoutBtn.classList.toggle('hidden', !signedIn);
    }
  }

  window.openDesktopSetupModal = async function () {
    injectModal();
    const modal = document.getElementById('web-setup-modal');
    const card = document.getElementById('web-setup-card');
    const closeBtn = document.getElementById('web-setup-close');
    if (card && card.parentElement !== modal) {
      modal.appendChild(card);
      card.classList.remove('max-w-none', 'shadow-xs');
      card.classList.add('shadow-2xl', 'max-w-lg', 'max-h-[92dvh]', 'overflow-y-auto');
    }
    if (closeBtn) closeBtn.style.display = 'flex';
    await refreshSetupUi();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };
  window.openVggCloudModal = window.openDesktopSetupModal;

  window.mountVggCloudInline = async function (hostEl) {
    if (!hostEl) return;
    injectModal();
    const modal = document.getElementById('web-setup-modal');
    const card = document.getElementById('web-setup-card');
    const closeBtn = document.getElementById('web-setup-close');
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
    if (card) {
      card.classList.remove('shadow-2xl', 'max-w-lg', 'max-h-[92dvh]', 'overflow-y-auto');
      card.classList.add('max-w-none', 'shadow-xs');
      if (card.parentElement !== hostEl) {
        hostEl.innerHTML = '';
        hostEl.appendChild(card);
      }
    }
    if (closeBtn) closeBtn.style.display = 'none';
    await refreshSetupUi();
  };

  function initWebSetup() {
    injectModal();
    const cfg = window.DocTrackWebConfig ? window.DocTrackWebConfig.load() : {};
    const signedIn = window.DocTrackWebAuth ? window.DocTrackWebAuth.isSignedIn() : false;
    if (!cfg.googleClientId || !cfg.spreadsheetId || !signedIn) {
      setTimeout(() => {
        window.openDesktopSetupModal();
      }, 450);
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initWebSetup);
  } else {
    initWebSetup();
  }
})();
