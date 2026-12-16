(function (global) {
  'use strict';

  const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
  const DRIVE_BASE = 'https://www.googleapis.com/drive/v3';
  const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

  const _metaCache = { spreadsheetId: '', data: null, expiresAt: 0, inflight: null };

  function getSpreadsheetId() {
    const cfg = global.DocTrackWebConfig ? global.DocTrackWebConfig.load() : {};
    if (!cfg.spreadsheetId) {
      throw new Error('Chưa nhập ID/Link Google Sheet. Vui lòng mở Cài Đặt Kết Nối để cấu hình.');
    }
    return cfg.spreadsheetId;
  }

  async function getAccessToken() {
    if (!global.DocTrackWebAuth || !global.DocTrackWebAuth.ensureToken) {
      throw new Error('Chưa khởi tạo module đăng nhập Google.');
    }
    return await global.DocTrackWebAuth.ensureToken();
  }

  async function apiFetch(url, options = {}, isRetry = false) {
    const token = await getAccessToken();
    const headers = Object.assign({}, options.headers || {}, {
      Authorization: 'Bearer ' + token
    });
    const res = await fetch(url, Object.assign({}, options, { headers }));
    if (res.status === 401 && !isRetry && global.DocTrackWebAuth && global.DocTrackWebAuth.refreshToken) {
      await global.DocTrackWebAuth.refreshToken();
      return apiFetch(url, options, true);
    }
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let msg = `Google API Error (${res.status})`;
      try {
        const parsed = JSON.parse(errText);
        if (parsed && parsed.error && parsed.error.message) msg = parsed.error.message;
      } catch (_e) {
        if (errText) msg += ': ' + errText.slice(0, 200);
      }
      throw new Error(msg);
    }
    if (res.status === 204) return null;
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) return await res.json();
    return res;
  }

  function invalidateMetaCache() {
    _metaCache.data = null;
    _metaCache.expiresAt = 0;
  }

  async function getSpreadsheetMeta() {
    const spreadsheetId = getSpreadsheetId();
    const now = Date.now();
    if (_metaCache.data && _metaCache.spreadsheetId === spreadsheetId && now < _metaCache.expiresAt) {
      return _metaCache.data;
    }
    if (_metaCache.inflight && _metaCache.spreadsheetId === spreadsheetId) {
      return await _metaCache.inflight;
    }
    _metaCache.spreadsheetId = spreadsheetId;
    const url = `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=${encodeURIComponent('properties.title,sheets.properties(sheetId,title)')}`;
    _metaCache.inflight = apiFetch(url)
      .then((data) => {
        _metaCache.data = data;
        _metaCache.expiresAt = Date.now() + 60000;
        _metaCache.inflight = null;
        return data;
      })
      .catch((err) => {
        _metaCache.inflight = null;
        throw err;
      });
    return await _metaCache.inflight;
  }

  async function findSheetTitle(targetName) {
    const meta = await getSpreadsheetMeta();
    const targetLower = String(targetName || '').trim().toLowerCase();
    const found = (meta.sheets || []).find(
      (s) => s.properties && String(s.properties.title || '').trim().toLowerCase() === targetLower
    );
    return found ? { title: found.properties.title, sheetId: found.properties.sheetId } : null;
  }

  async function ensureSheet(name, headers) {
    const spreadsheetId = getSpreadsheetId();
    let found = await findSheetTitle(name);
    if (!found) {
      const addRes = await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: name } } }]
        })
      });
      const addedProps = addRes.replies[0].addSheet.properties;
      found = { title: addedProps.title, sheetId: addedProps.sheetId };
      invalidateMetaCache();
      if (headers && headers.length) {
        const range = encodeURIComponent(`'${found.title}'!A1`);
        await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: [headers] })
        });
      }
    }
    return found;
  }

  async function getSheetValues(sheetTitle) {
    const spreadsheetId = getSpreadsheetId();
    const range = encodeURIComponent(`'${sheetTitle}'`);
    const data = await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`);
    return data.values || [];
  }

  async function appendSheetRow(sheetTitle, row) {
    const spreadsheetId = getSpreadsheetId();
    const range = encodeURIComponent(`'${sheetTitle}'!A1`);
    await apiFetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ values: [row] })
      }
    );
  }

  function colIndexToLetter(col1Based) {
    let n = col1Based;
    let s = '';
    while (n > 0) {
      const mod = (n - 1) % 26;
      s = String.fromCharCode(65 + mod) + s;
      n = Math.floor((n - mod) / 26);
    }
    return s;
  }

  async function setSheetCell(sheetTitle, row1Based, col1Based, value) {
    const spreadsheetId = getSpreadsheetId();
    const colLetter = colIndexToLetter(col1Based);
    const range = encodeURIComponent(`'${sheetTitle}'!${colLetter}${row1Based}`);
    await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [[value]] })
    });
  }

  async function batchUpdateCells(updates) {
    if (!Array.isArray(updates) || updates.length === 0) return;
    const spreadsheetId = getSpreadsheetId();
    const data = updates.map((u) => ({
      range: `'${u.sheetTitle}'!${colIndexToLetter(u.col1Based)}${u.row1Based}`,
      values: [[u.value]]
    }));
    await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data
      })
    });
  }

  async function updateSheetRowRange(sheetTitle, row1Based, startCol1Based, valuesArray) {
    const spreadsheetId = getSpreadsheetId();
    const startLetter = colIndexToLetter(startCol1Based);
    const endLetter = colIndexToLetter(startCol1Based + valuesArray.length - 1);
    const range = encodeURIComponent(`'${sheetTitle}'!${startLetter}${row1Based}:${endLetter}${row1Based}`);
    await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}?valueInputOption=RAW`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [valuesArray] })
    });
  }

  async function deleteSheetRow(sheetId, row1Based) {
    const spreadsheetId = getSpreadsheetId();
    await apiFetch(`${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: row1Based - 1,
                endIndex: row1Based
              }
            }
          }
        ]
      })
    });
  }

  async function enforceViewOnlyDrive(fileId) {
    if (!fileId) return;
    try {
      await apiFetch(`${DRIVE_BASE}/files/${encodeURIComponent(fileId)}/permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'reader', type: 'anyone' })
      });
    } catch (_e) {
      // Ignore if domain policy restricts anyone-with-link
    }
  }

  function base64ToUint8Array(base64) {
    const clean = String(base64 || '').replace(/^data:[^;]+;base64,/, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  async function uploadBase64ToDrive(base64, fileName, mimeType, parentFolderId) {
    const metadata = { name: fileName };
    if (parentFolderId) metadata.parents = [parentFolderId];

    const boundary = '-------DocTrackWebBoundary' + Date.now().toString(16);
    const metaPart =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n`;
    const fileHeader =
      `--${boundary}\r\n` +
      `Content-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`;
    const footer = `\r\n--${boundary}--`;

    const enc = new TextEncoder();
    const metaBytes = enc.encode(metaPart + fileHeader);
    const fileBytes = base64ToUint8Array(base64);
    const footBytes = enc.encode(footer);

    const body = new Uint8Array(metaBytes.length + fileBytes.length + footBytes.length);
    body.set(metaBytes, 0);
    body.set(fileBytes, metaBytes.length);
    body.set(footBytes, metaBytes.length + fileBytes.length);

    const data = await apiFetch(
      `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=${encodeURIComponent('id,name,webViewLink')}`,
      {
        method: 'POST',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body
      }
    );
    await enforceViewOnlyDrive(data.id);
    return {
      id: data.id,
      name: data.name,
      url: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`
    };
  }

  async function downloadDriveFileBase64(fileId) {
    const meta = await apiFetch(
      `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?fields=${encodeURIComponent('id,name,mimeType,size')}`
    );
    const mime = meta.mimeType || 'application/pdf';
    if (mime === 'application/vnd.google-apps.document' || mime === 'application/vnd.google-apps.spreadsheet') {
      const expRes = await apiFetch(
        `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}/export?mimeType=application/pdf`
      );
      const buf = await expRes.arrayBuffer();
      return { mimeType: 'application/pdf', base64: arrayBufferToBase64(buf), name: meta.name };
    }
    const mediaRes = await apiFetch(`${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?alt=media`);
    const buf = await mediaRes.arrayBuffer();
    return { mimeType: mime, base64: arrayBufferToBase64(buf), name: meta.name };
  }

  async function initResumableDriveUpload(fileName, mimeType, parentFolderId) {
    const token = await getAccessToken();
    const metadata = { name: fileName, mimeType: mimeType || 'application/octet-stream' };
    if (parentFolderId) metadata.parents = [parentFolderId];
    const res = await fetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=resumable`, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType || 'application/octet-stream'
      },
      body: JSON.stringify(metadata)
    });
    if (!res.ok) {
      throw new Error(`Không thể khởi tạo phiên tải lên Drive (${res.status})`);
    }
    const uploadUrl = res.headers.get('location');
    if (!uploadUrl) throw new Error('Không nhận được uploadUrl từ Google Drive');
    return uploadUrl;
  }

  async function uploadResumableDriveChunk(uploadUrl, chunkBytes, start, end, totalSize) {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Range': `bytes ${start}-${end}/${totalSize}`
      },
      body: chunkBytes
    });
    if (res.status === 308) {
      return { done: false };
    }
    if (res.ok) {
      const data = await res.json();
      await enforceViewOnlyDrive(data.id);
      return {
        done: true,
        id: data.id,
        url: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`
      };
    }
    const txt = await res.text().catch(() => '');
    throw new Error(`Lỗi upload chunk (${res.status}): ${txt.slice(0, 200)}`);
  }

  async function driveListFiles(q, fields) {
    const url = `${DRIVE_BASE}/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields || 'files(id,name,mimeType,parents,webViewLink)')}`;
    return await apiFetch(url);
  }

  async function driveGetFile(fileId, fields) {
    const url = `${DRIVE_BASE}/files/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields || 'id,name,mimeType,parents,webViewLink')}`;
    return await apiFetch(url);
  }

  async function driveCreateFolder(name, parentId) {
    const body = { name, mimeType: 'application/vnd.google-apps.folder' };
    if (parentId) body.parents = [parentId];
    return await apiFetch(`${DRIVE_BASE}/files?fields=${encodeURIComponent('id,name,webViewLink')}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async function driveUpdateFile(fileId, body, queryParams) {
    const qs = queryParams ? '?' + queryParams : '';
    return await apiFetch(`${DRIVE_BASE}/files/${encodeURIComponent(fileId)}${qs}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async function driveTrashFile(fileId) {
    return await driveUpdateFile(fileId, { trashed: true });
  }

  global.DocTrackWebSheets = {
    getSpreadsheetId,
    invalidateMetaCache,
    getSpreadsheetMeta,
    findSheetTitle,
    ensureSheet,
    getSheetValues,
    appendSheetRow,
    setSheetCell,
    batchUpdateCells,
    updateSheetRowRange,
    deleteSheetRow,
    enforceViewOnlyDrive,
    base64ToUint8Array,
    uploadBase64ToDrive,
    downloadDriveFileBase64,
    initResumableDriveUpload,
    uploadResumableDriveChunk,
    driveListFiles,
    driveGetFile,
    driveCreateFolder,
    driveUpdateFile,
    driveTrashFile
  };
})(window);
