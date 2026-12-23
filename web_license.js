(function (global) {
  'use strict';

  const S = () => global.DocTrackWebSheets;
  const C = () => global.DocTrackWebConfig;

  const LICENSE_SECURITY_SHEET_NAME = 'BaoMat';
  const LICENSE_SECURITY_HEADERS = [
    'User ID',
    'License KEY',
    'Ngày Kích Hoạt',
    'Ngày Hết Hạn',
    'Trạng Thái',
    'Ghi Chú'
  ];

  function isPrime(n) {
    const num = Number(n);
    if (!Number.isInteger(num) || num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;
    const limit = Math.floor(Math.sqrt(num));
    for (let i = 3; i <= limit; i += 2) {
      if (num % i === 0) return false;
    }
    return true;
  }

  function getNearestPrime(n) {
    const num = Math.floor(Number(n));
    if (!Number.isFinite(num) || num < 2) return 2;
    if (isPrime(num)) return num;
    let offset = 1;
    while (true) {
      const lower = num - offset;
      const upper = num + offset;
      if (lower >= 2 && isPrime(lower)) return lower;
      if (isPrime(upper)) return upper;
      offset++;
    }
  }

  function extractIdPairs(id) {
    const cleanId = String(id || '').replace(/\s+/g, '');
    if (cleanId.length < 7) {
      throw new Error('User ID phải có tối thiểu 7 ký tự.');
    }
    const first3 = cleanId.slice(0, 3);
    const last3 = cleanId.slice(-3);
    if (!/^\d{3}$/.test(first3) || !/^\d{3}$/.test(last3)) {
      throw new Error('3 ký tự đầu và 3 ký tự cuối của User ID phải là chữ số.');
    }
    return [
      parseInt(first3.slice(0, 2), 10),
      parseInt(first3.slice(1, 3), 10),
      parseInt(last3.slice(0, 2), 10),
      parseInt(last3.slice(1, 3), 10)
    ];
  }

  function calculatePrimeProduct(id) {
    const pairs = extractIdPairs(id);
    let product = 1n;
    for (const p of pairs) {
      product *= BigInt(getNearestPrime(p));
    }
    return product;
  }

  function splitProduct(product) {
    const str = String(product);
    const mid = Math.floor(str.length / 2);
    return { partA: str.slice(0, mid), partB: str.slice(mid) };
  }

  function buildIntermediateString(partA, expiryCode, partB) {
    return String(partA) + String(expiryCode) + String(partB);
  }

  function decimalToHexKey(value) {
    let str = String(value || '');
    if (!/^\d+$/.test(str)) throw new Error('Chuỗi trung gian không hợp lệ.');
    if (str.length % 2 !== 0) str = '0' + str;
    let hex = '';
    for (let i = 0; i < str.length; i += 2) {
      const dec = parseInt(str.slice(i, i + 2), 10);
      hex += dec.toString(16).toUpperCase().padStart(2, '0');
    }
    return hex;
  }

  function getTodayIsoVN() {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return `${map.year}-${map.month}-${map.day}`;
  }

  function getNowDisplayVN() {
    return new Date().toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false
    });
  }

  function expirySerialToIsoAndDisplay(expirySerialDate) {
    const baseUtc = Date.UTC(1899, 11, 30);
    const dt = new Date(baseUtc + expirySerialDate * 86400000);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    return { iso: `${yyyy}-${mm}-${dd}`, display: `${dd}/${mm}/${yyyy}` };
  }

  function decodeAndVerifyLicenseKey(userId, licenseKey) {
    const cleanId = String(userId || '').replace(/\s+/g, '');
    const cleanKey = String(licenseKey || '').replace(/[\s-]+/g, '').toUpperCase();

    let partA = '';
    let partB = '';
    try {
      const product = calculatePrimeProduct(cleanId);
      const parts = splitProduct(product);
      partA = parts.partA;
      partB = parts.partB;
    } catch (e) {
      return { valid: false, code: 'INVALID_FORMAT', message: e.message || 'User ID không hợp lệ.' };
    }

    if (!cleanKey || !/^[0-9A-F]+$/.test(cleanKey) || cleanKey.length % 2 !== 0) {
      return { valid: false, code: 'INVALID_FORMAT', message: 'Định dạng License KEY không hợp lệ (chỉ gồm các ký tự HEX chẵn cặp).' };
    }

    const expectedIntermediateLen = partA.length + 5 + partB.length;
    const expectedPaddedLen = expectedIntermediateLen % 2 === 0 ? expectedIntermediateLen : expectedIntermediateLen + 1;

    if (cleanKey.length !== expectedPaddedLen) {
      return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ hoặc sai độ dài.' };
    }

    let paddedDigits = '';
    for (let i = 0; i < cleanKey.length; i += 2) {
      const dec = parseInt(cleanKey.slice(i, i + 2), 16);
      if (Number.isNaN(dec) || dec < 0 || dec > 99) {
        return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ.' };
      }
      paddedDigits += String(dec).padStart(2, '0');
    }

    let intermediate = paddedDigits;
    if (expectedIntermediateLen % 2 !== 0) {
      if (paddedDigits[0] !== '0') {
        return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ.' };
      }
      intermediate = paddedDigits.slice(1);
    }

    if (!intermediate.startsWith(partA) || !intermediate.endsWith(partB)) {
      return { valid: false, code: 'ID_MISMATCH', message: 'User ID không khớp với License KEY.' };
    }

    const expiryCode = intermediate.slice(partA.length, intermediate.length - partB.length);
    if (!/^\d{5}$/.test(expiryCode)) {
      return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ.' };
    }

    const recomputedKey = decimalToHexKey(buildIntermediateString(partA, expiryCode, partB));
    if (recomputedKey !== cleanKey) {
      return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ.' };
    }

    const expirySerialDate = Number(expiryCode) + 1;
    if (!Number.isFinite(expirySerialDate) || expirySerialDate < 40000 || expirySerialDate > 80000) {
      return { valid: false, code: 'INVALID_KEY', message: 'License KEY không hợp lệ (ngày hết hạn không hợp lệ).' };
    }

    const expiry = expirySerialToIsoAndDisplay(expirySerialDate);
    const todayIso = getTodayIsoVN();
    if (todayIso > expiry.iso) {
      return { valid: false, code: 'EXPIRED', message: `Bản quyền đã hết hạn vào ngày ${expiry.display}.` };
    }

    return {
      valid: true,
      userId: cleanId,
      licenseKey: cleanKey,
      activatedAt: getNowDisplayVN(),
      activatedIso: todayIso,
      expiryIso: expiry.iso,
      expiryDisplay: expiry.display
    };
  }

  async function getLicenseUnlockStatus() {
    const cfg = C().load();
    const saved = cfg.unlockLicense || null;
    if (!saved || saved.unlocked !== true || !saved.userId || !saved.licenseKey) {
      return { unlocked: false, reason: 'LOCKED' };
    }
    const check = decodeAndVerifyLicenseKey(saved.userId, saved.licenseKey);
    if (!check.valid) {
      C().save({ unlockLicense: Object.assign({}, saved, { unlocked: false, status: check.code || 'EXPIRED' }) });
      return { unlocked: false, reason: check.code || 'EXPIRED', message: check.message };
    }

    const cfg2 = C().load();
    const hasSheet = Boolean(cfg2.spreadsheetId && String(cfg2.spreadsheetId).trim());
    const signedIn = global.DocTrackWebAuth && global.DocTrackWebAuth.isSignedIn();
    if (saved.pendingSheetSync && hasSheet && signedIn) {
      try {
        const meta = await S().ensureSheet(LICENSE_SECURITY_SHEET_NAME, LICENSE_SECURITY_HEADERS);
        const rows = await S().getSheetValues(meta.title);
        for (let i = 1; i < rows.length; i++) {
          const rowId = String(rows[i][0] || '').trim();
          const rowKey = String(rows[i][1] || '').trim().toUpperCase();
          if ((rowKey && rowKey === check.licenseKey) || (rowId && rowId === check.userId)) {
            C().save({ unlockLicense: Object.assign({}, saved, { unlocked: false, status: 'DUPLICATE_REVOKED', pendingSheetSync: false }) });
            return { unlocked: false, reason: 'KEY_USED', message: 'License KEY hoặc User ID này đã được sử dụng trên thiết bị khác.' };
          }
        }
        await S().appendSheetRow(meta.title, [
          check.userId,
          check.licenseKey,
          saved.activatedAt || check.activatedAt,
          check.expiryDisplay,
          'ACTIVE',
          'Kích hoạt mở khóa hệ thống V2 (Web Mobile - Đồng bộ sau)'
        ]);
        C().save({ unlockLicense: Object.assign({}, saved, { pendingSheetSync: false }) });
      } catch (_e) {}
    }

    return {
      unlocked: true,
      userId: saved.userId,
      activatedAt: saved.activatedAt || '',
      expiryIso: check.expiryIso,
      expiryDisplay: check.expiryDisplay
    };
  }

  function loadWebSecurityRecords() {
    try {
      const raw = localStorage.getItem('doctrack_web_security_records_v1');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_e) { return []; }
  }

  function saveWebSecurityRecord(rec) {
    try {
      const arr = loadWebSecurityRecords();
      arr.push(rec);
      localStorage.setItem('doctrack_web_security_records_v1', JSON.stringify(arr));
    } catch (_e) {}
  }

  async function unlockSystemWithLicense(userId, licenseKey) {
    const check = decodeAndVerifyLicenseKey(userId, licenseKey);
    if (!check.valid) {
      return { success: false, code: check.code, message: check.message };
    }

    const localRecs = loadWebSecurityRecords();
    for (const r of localRecs) {
      if (String(r.licenseKey || '').trim().toUpperCase() === check.licenseKey) {
        return { success: false, code: 'KEY_USED', message: 'License KEY này đã được sử dụng trước đó. Vui lòng dùng KEY mới.' };
      }
      if (String(r.userId || '').trim() === check.userId) {
        return { success: false, code: 'ID_USED', message: 'User ID này đã được sử dụng trước đó. Mỗi ID chỉ được kích hoạt 1 lần duy nhất.' };
      }
    }

    const cfg = C().load();
    const hasSheet = Boolean(cfg.spreadsheetId && String(cfg.spreadsheetId).trim());
    const signedIn = global.DocTrackWebAuth && global.DocTrackWebAuth.isSignedIn();
    let pendingSheetSync = false;

    if (hasSheet && signedIn) {
      try {
        const meta = await S().ensureSheet(LICENSE_SECURITY_SHEET_NAME, LICENSE_SECURITY_HEADERS);
        const rows = await S().getSheetValues(meta.title);
        for (let i = 1; i < rows.length; i++) {
          const rowId = String(rows[i][0] || '').trim();
          const rowKey = String(rows[i][1] || '').trim().toUpperCase();
          if (rowKey && rowKey === check.licenseKey) {
            return { success: false, code: 'KEY_USED', message: 'License KEY này đã được sử dụng trước đó. Vui lòng dùng KEY mới.' };
          }
          if (rowId && rowId === check.userId) {
            return { success: false, code: 'ID_USED', message: 'User ID này đã được sử dụng trước đó. Mỗi ID chỉ được kích hoạt 1 lần duy nhất.' };
          }
        }

        await S().appendSheetRow(meta.title, [
          check.userId,
          check.licenseKey,
          check.activatedAt,
          check.expiryDisplay,
          'ACTIVE',
          'Kích hoạt mở khóa hệ thống V2 (Web Mobile)'
        ]);
      } catch (sheetErr) {
        return {
          success: false,
          code: 'SHEET_ERROR',
          message: 'Không ghi được vào sheet BaoMat: ' + (sheetErr && sheetErr.message ? sheetErr.message : 'Lỗi kết nối Google Sheet.')
        };
      }
    } else {
      pendingSheetSync = true;
    }

    saveWebSecurityRecord({ userId: check.userId, licenseKey: check.licenseKey, activatedAt: check.activatedAt });

    C().save({
      unlockLicense: {
        unlocked: true,
        userId: check.userId,
        licenseKey: check.licenseKey,
        activatedAt: check.activatedAt,
        expiryIso: check.expiryIso,
        expiryDisplay: check.expiryDisplay,
        status: 'ACTIVE',
        pendingSheetSync
      }
    });

    return {
      success: true,
      unlocked: true,
      userId: check.userId,
      activatedAt: check.activatedAt,
      expiryIso: check.expiryIso,
      expiryDisplay: check.expiryDisplay,
      message: `Kích hoạt thành công! Hạn sử dụng đến ${check.expiryDisplay}.`
    };
  }

  async function lockSystemByUser() {
    const cfg = C().load();
    const saved = cfg.unlockLicense || {};
    C().save({ unlockLicense: Object.assign({}, saved, { unlocked: false, status: 'LOCKED' }) });
    return { success: true, unlocked: false };
  }

  async function requireActiveUnlock() {
    const st = await getLicenseUnlockStatus();
    if (!st.unlocked) {
      throw new Error(st.message || 'Hệ thống đang khóa hoặc bản quyền đã hết hạn. Vui lòng kích hoạt lại để thao tác.');
    }
  }

  global.DocTrackWebLicense = {
    getLicenseUnlockStatus,
    unlockSystemWithLicense,
    activateUnlockLicense: unlockSystemWithLicense,
    lockSystemByUser,
    lockUnlockSystem: lockSystemByUser,
    requireActiveUnlock
  };
})(window);
