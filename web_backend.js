(function (global) {
  'use strict';

  const S = () => global.DocTrackWebSheets;
  const C = () => global.DocTrackWebConfig.load();

  const DOC_HEADERS = [
    'Mã SKU', 'Loại công văn', 'Số công văn', 'Tên công văn', 'Nội dung',
    'Cơ quan ban hành', 'Ngày ban hành', 'Người giao nhận', 'Ngày tiếp nhận',
    'Phương thức', 'Ngày giờ giao nhận', 'Lưu ý', 'Mã thư mục Online', 'Vị trí Offline',
    'Link File', 'Thời gian tạo', 'Số Bản Điện Tử', 'Số Bản Gốc', 'Số Bản Công Chứng', 'Ký Xác Nhận',
    'Tên File Gốc', 'Mã Hồ Sơ Gốc', 'Dữ Liệu JSON AI', 'Số Bản Photo',
    'Dữ Liệu JSON AI (Phần 2)', 'Dữ Liệu JSON AI (Phần 3)', 'Dữ Liệu JSON AI (Phần 4)',
    'Dữ Liệu JSON AI (Phần 5)', 'Dữ Liệu JSON AI (Phần 6)', 'Dữ Liệu JSON AI (Phần 7)', 'Dữ Liệu JSON AI (Phần 8)'
  ];

  const WORKFLOW_HEADERS = ['ID', 'Tên Quy Trình', 'Nhóm / Lĩnh Vực', 'Danh Sách Bước (JSON)', 'Mô Tả', 'Cập Nhật'];

  function extractDriveFileId(url) {
    if (!url) return '';
    const s = String(url).trim();
    let m = s.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];
    m = s.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (m) return m[1];
    m = s.match(/^[a-zA-Z0-9_-]{20,}$/);
    return m ? m[0] : '';
  }

  function readAiJsonFromRow(row) {
    if (!row) return '';
    return (
      String(row[22] || '') +
      String(row[24] || '') +
      String(row[25] || '') +
      String(row[26] || '') +
      String(row[27] || '') +
      String(row[28] || '') +
      String(row[29] || '') +
      String(row[30] || '')
    ).trim();
  }

  function splitAiJsonChunks(jsonStr) {
    const s = String(jsonStr || '').trim().slice(0, 360000);
    return [
      s.slice(0, 45000),
      s.slice(45000, 90000),
      s.slice(90000, 135000),
      s.slice(135000, 180000),
      s.slice(180000, 225000),
      s.slice(225000, 270000),
      s.slice(270000, 315000),
      s.slice(315000, 360000)
    ];
  }

  function getPrefixFromCategory(text) {
    if (!text) return 'VB';
    const clean = String(text).toLowerCase().trim()
      .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
      .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
      .replace(/[ìíịỉĩ]/g, 'i')
      .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
      .replace(/[ùúụủũưừứựửữ]/g, 'u')
      .replace(/[ỳýỵỷỹ]/g, 'y')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ');

    if (clean.includes('dang ky kinh doanh') || clean.includes('dang ky doanh nghiep') || clean.includes('dkkd') || clean.includes('dkdn') || clean.includes('gcndkkd') || clean.includes('gcndkdn') || clean.includes('chung nhan dang ky')) return 'ĐKKD';
    if (clean.includes('hoa don') || clean.includes('hoadon') || clean.includes('invoice') || clean === 'hdon') return 'HDON';
    if (clean.includes('hop dong') || clean.includes('hopdong')) return 'HĐ';
    if (clean.includes('quyet dinh') || clean.includes('quyetdinh')) return 'QĐ';
    if (clean.includes('thong bao') || clean.includes('thongbao')) return 'TB';
    if (clean.includes('cong van') || clean.includes('congvan')) return 'CV';
    if (clean.includes('bien ban') || clean.includes('bienban')) return 'BB';
    if (clean.includes('to trinh') || clean.includes('totrinh')) return 'TTr';
    if (clean.includes('bao cao') || clean.includes('baocao')) return 'BC';
    if (clean.includes('ke hoach') || clean.includes('kehoach')) return 'KH';
    if (clean.includes('phieu')) return 'PH';
    if (clean.includes('giay phep') || clean.includes('giayphep')) return 'GP';
    if (clean.includes('nghi quyet') || clean.includes('nghiquyet')) return 'NQ';
    if (clean.includes('chi thi') || clean.includes('chithi')) return 'CT';
    if (clean.includes('thong tu') || clean.includes('thongtu')) return 'TT';
    if (clean.includes('nghi dinh') || clean.includes('nghidinh')) return 'NĐ';
    if (clean.includes('huong dan') || clean.includes('huongdan')) return 'HDAN';
    if (clean.includes('ban ve') || clean.includes('banve')) return 'BVKT';
    if (clean.includes('bao lanh') || clean.includes('baolanh')) return 'BL';
    if (clean.includes('chung tu') || clean.includes('chungtu')) return 'CTU';
    if (clean.includes('xac nhan') || clean.includes('xacnhan')) return 'GXN';

    const words = String(text).trim().split(/\s+/);
    let abbr = words.map(w => w.charAt(0).toUpperCase()).join('');
    abbr = abbr
      .replace(/[ÀÁÂÃĂẠẢẤẦẨẪẬẮẰẲẴẶ]/g, 'A')
      .replace(/[ÈÉÊẸẺẼẾỀỂỄỆ]/g, 'E')
      .replace(/[ÌÍĨỈỊ]/g, 'I')
      .replace(/[ÒÓÔÕƠỌỎỐỒỔỖỘỚỜỞỠỢ]/g, 'O')
      .replace(/[ÙÚŨƯỤỦỨỪỬỮỰ]/g, 'U')
      .replace(/[ỲÝỸỶỴ]/g, 'Y')
      .replace(/Đ/g, 'D');
    return abbr || 'VB';
  }

  function getAliasPrefixes(abbr) {
    const upper = String(abbr || '').trim().toUpperCase();
    if (['ĐKKD', 'DKKD', 'GCNDKKD', 'GCNDKDN', 'ĐKDN', 'DKDN'].includes(upper)) {
      return ['ĐKKD', 'DKKD', 'GCNDKKD', 'GCNDKDN', 'ĐKDN', 'DKDN'];
    }
    if (['HDON', 'HDDT', 'HDĐT', 'HĐĐT'].includes(upper)) {
      return ['HDON', 'HDDT', 'HDĐT', 'HĐĐT'];
    }
    if (upper === 'HDAN') return ['HDAN'];
    if (['HĐ', 'HD', 'HĐKT', 'HDKT', 'HĐDV', 'HDDV', 'HĐMB', 'HDMB', 'HĐTN', 'HDTN', 'HĐLD', 'HDLD', 'HĐXD', 'HDXD'].includes(upper)) {
      return ['HĐ', 'HD', 'HĐKT', 'HDKT', 'HĐDV', 'HDDV', 'HĐMB', 'HDMB', 'HĐTN', 'HDTN', 'HĐLD', 'HDLD', 'HĐXD', 'HDXD'];
    }
    if (['BB', 'BBBG', 'BBNT', 'BBTL', 'BBCH', 'BBDC'].includes(upper)) {
      return ['BB', 'BBBG', 'BBNT', 'BBTL', 'BBCH', 'BBDC'];
    }
    if (upper === 'QĐ' || upper === 'QD') return ['QĐ', 'QD'];
    if (upper === 'TB' || upper === 'TBT') return ['TB', 'TBT'];
    if (upper === 'CV') return ['CV'];
    return [abbr];
  }

  async function generateSKU(category) {
    const prefix = getPrefixFromCategory(category);
    const aliasList = getAliasPrefixes(prefix);
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const rows = await S().getSheetValues(docMeta.title);
    const used = new Set();
    let maxNum = 0;

    const checkRowSku = (rawSku) => {
      const s = String(rawSku || '').trim();
      if (!s) return;
      const sUpper = s.toUpperCase();
      used.add(sUpper);
      for (const a of aliasList) {
        const regex = new RegExp(`^${a.toUpperCase()}\\s*-?\\s*(\\d+)$`, 'i');
        const m = sUpper.match(regex);
        if (m) {
          const n = parseInt(m[1], 10);
          if (!isNaN(n) && n > maxNum) maxNum = n;
        }
      }
    };

    for (let i = 1; i < rows.length; i++) checkRowSku(rows[i][0]);

    const delMeta = await S().findSheetTitle('Đã Xóa');
    if (delMeta) {
      const delRows = await S().getSheetValues(delMeta.title);
      for (let i = 1; i < delRows.length; i++) checkRowSku(delRows[i][0]);
    }

    let nextNum = maxNum + 1;
    while (used.has((prefix + nextNum).toUpperCase())) {
      nextNum++;
    }
    return prefix + nextNum;
  }

  async function getOrCreateRootDriveFolderId() {
    const cfg = C();
    const rootName = cfg.rootDriveFolderName || 'TaiLieuCongTy';
    const q = `name='${rootName.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const listRes = await S().driveListFiles(q, 'files(id, name)');
    if (listRes.files && listRes.files.length > 0) {
      return listRes.files[0].id;
    }
    const created = await S().driveCreateFolder(rootName, null);
    await S().enforceViewOnlyDrive(created.id);
    return created.id;
  }

  async function getOrCreateDriveFolderId(folderCode) {
    if (!folderCode) return await getOrCreateRootDriveFolderId();
    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);
    let targetRow = -1;
    let name = '';
    let parentCode = '';
    let driveId = '';

    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === String(folderCode).trim()) {
        targetRow = i + 1;
        name = String(rows[i][1] || '').trim();
        parentCode = String(rows[i][2] || '').trim();
        driveId = String(rows[i][3] || '').trim();
        break;
      }
    }

    if (driveId) {
      try {
        const check = await S().driveGetFile(driveId, 'id, trashed');
        if (!check.trashed) return driveId;
      } catch (_e) {}
    }

    const parentDriveId = parentCode
      ? await getOrCreateDriveFolderId(parentCode)
      : await getOrCreateRootDriveFolderId();

    const folderName = name ? `${folderCode} - ${name}` : String(folderCode);
    const created = await S().driveCreateFolder(folderName, parentDriveId);
    await S().enforceViewOnlyDrive(created.id);

    if (targetRow !== -1) {
      await S().setSheetCell(fMeta.title, targetRow, 4, created.id);
    }
    return created.id;
  }

  async function verifyAdminPassword(password) {
    const cfg = C();
    const expected = cfg.adminPassword || '678';
    return { success: String(password || '') === String(expected) };
  }

  const ATTACHMENT_HEADERS = ['ID', 'SKU', 'Tên File', 'Link File', 'Loại File', 'Thời Gian'];

  async function getAttachmentsMap() {
    const map = new Map();
    try {
      const aMeta = await S().ensureSheet('Attachments', ATTACHMENT_HEADERS);
      const rows = await S().getSheetValues(aMeta.title);
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const id = String(r[0] || '').trim();
        const sku = String(r[1] || '').trim();
        const name = String(r[2] || '').trim();
        const url = String(r[3] || '').trim();
        const mimeType = String(r[4] || '').trim();
        const uploadedAt = String(r[5] || '').trim();
        if (!sku || !url) continue;
        const key = sku.toLowerCase();
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ id, name, url, mimeType, uploadedAt });
      }
    } catch (_e) {}
    return map;
  }

  async function getOrCreateTrashDriveFolderId() {
    const rootId = await getOrCreateRootDriveFolderId();
    const q = `'${rootId}' in parents and name = 'Thùng Rác' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const listRes = await S().driveListFiles(q, 'files(id, name)');
    if (listRes.files && listRes.files.length > 0) return listRes.files[0].id;
    const created = await S().driveCreateFolder('Thùng Rác', rootId);
    return created.id;
  }

  async function getDocuments() {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const [data, attMap] = await Promise.all([
      S().getSheetValues(docMeta.title),
      getAttachmentsMap()
    ]);
    const docs = [];
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (!r || !r[0]) continue;
      const rawJson = readAiJsonFromRow(r);
      let giaTriTaiChinh = '';
      if (rawJson) {
        try {
          const p = JSON.parse(rawJson);
          giaTriTaiChinh = String(p.giaTriTaiChinh || p.gia_tri_tai_chinh || p.giaTriHopDong || '').trim();
        } catch (_e) {}
      }
      docs.push({
        _order: i,
        sku: String(r[0] || ''),
        loaiCongVan: r[1] || '',
        soCongVan: r[2] || '',
        tenCongVan: r[3] || '',
        noiDungCongVan: r[4] || '',
        coQuanBanHanh: r[5] || '',
        ngayBanHanh: r[6] || '',
        nguoiBanGiao: r[7] || '',
        ngayTiepNhan: r[8] || '',
        phuongThuc: r[9] || '',
        ngayGioGiaoNhan: r[10] || r[6] || r[8] || '',
        luuY: r[11] || '',
        folderCode: r[12] ? String(r[12]) : '',
        offlineLoc: r[13] || '',
        fileUrl: r[14] || '',
        thoiGianTao: r[15] || '',
        soBanDienTu: Number(r[16]) || 0,
        soBanGiayGoc: Number(r[17]) || 0,
        soBanCongChung: Number(r[18]) || 0,
        kyXacNhan: r[19] || '',
        fileName: r[20] || '',
        parentSku: r[21] ? String(r[21]).trim() : '',
        hasAiJson: !!rawJson,
        giaTriTaiChinh,
        soBanPhoto: Number(r[23]) || 0,
        attachments: attMap.get(String(r[0] || '').trim().toLowerCase()) || []
      });
    }
    return docs.reverse();
  }

  async function addDocumentAttachment(payload) {
    const p = payload && typeof payload === 'object' ? payload : {};
    const sku = String(p.sku || '').trim();
    if (!sku) throw new Error('Thiếu mã SKU.');
    const fileName = String(p.fileName || 'file_dinh_kem').trim();
    const mimeType = String(p.mimeType || 'application/octet-stream').trim();
    const fileData = String(p.fileData || '').trim();
    if (!fileData) throw new Error('Không có dữ liệu file đính kèm.');

    const folderId = await getOrCreateDriveFolderId(p.folderCode || '');
    const uploaded = await S().uploadBase64ToDrive(fileData, fileName, mimeType, folderId);

    const id = `ATT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const uploadedAt = new Date().toISOString();
    const aMeta = await S().ensureSheet('Attachments', ATTACHMENT_HEADERS);
    await S().appendSheetRow(aMeta.title, [id, sku, fileName, uploaded.url, mimeType, uploadedAt]);

    const attMap = await getAttachmentsMap();
    return {
      success: true,
      attachment: { id, name: fileName, url: uploaded.url, mimeType, uploadedAt },
      attachments: attMap.get(sku.toLowerCase()) || []
    };
  }

  async function deleteDocumentAttachment(payload) {
    const p = payload && typeof payload === 'object' ? payload : {};
    const sku = String(p.sku || '').trim();
    const attachmentId = String(p.attachmentId || '').trim();
    const aMeta = await S().ensureSheet('Attachments', ATTACHMENT_HEADERS);
    const rows = await S().getSheetValues(aMeta.title);
    for (let i = rows.length - 1; i >= 1; i--) {
      const rowId = String(rows[i][0] || '').trim();
      const rowSku = String(rows[i][1] || '').trim();
      if ((attachmentId && rowId === attachmentId) || (!attachmentId && rowSku.toLowerCase() === sku.toLowerCase())) {
        const fileId = extractDriveFileId(rows[i][3]);
        if (fileId) {
          try {
            const trashId = await getOrCreateTrashDriveFolderId();
            const meta = await S().driveGetFile(fileId, 'parents');
            const qs = `addParents=${encodeURIComponent(trashId)}&removeParents=${encodeURIComponent((meta.parents || []).join(','))}`;
            await S().driveUpdateFile(fileId, {}, qs);
          } catch (_e) {}
        }
        await S().deleteSheetRow(aMeta.sheetId, i + 1);
        if (attachmentId) break;
      }
    }
    const attMap = await getAttachmentsMap();
    return {
      success: true,
      attachments: sku ? (attMap.get(sku.toLowerCase()) || []) : []
    };
  }

  async function addDocument(docData) {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    if (docData.soBanCongChung === '' || docData.soBanCongChung == null || isNaN(docData.soBanCongChung)) docData.soBanCongChung = 0;
    if (docData.soBanPhoto === '' || docData.soBanPhoto == null || isNaN(docData.soBanPhoto)) docData.soBanPhoto = 0;
    if (docData.soBanDienTu === '' || docData.soBanDienTu == null || isNaN(docData.soBanDienTu) ||
        docData.soBanGiayGoc === '' || docData.soBanGiayGoc == null || isNaN(docData.soBanGiayGoc)) {
      throw new Error('Không được để trống: Số Bản Điện Tử và Số Bản Giấy Gốc (nếu không có hãy nhập số 0)!');
    }
    const hasPaper = Number(docData.soBanGiayGoc) > 0 || Number(docData.soBanCongChung) > 0 || Number(docData.soBanPhoto) > 0;
    const offlineLocStr = String(docData.offlineLoc || '').trim();
    if (hasPaper && (!offlineLocStr || offlineLocStr === '-- Trống --')) {
      throw new Error('Tài liệu có bản giấy (Giấy gốc / Công chứng / Photo > 0) nhưng chưa chọn Vị Trí (Offline)!');
    }

    const sku = await generateSKU(docData.loaiCongVan);
    const timestamp = new Date().toISOString();
    let fileUrl = '';

    if (docData.fileData && docData.fileName) {
      const folderId = await getOrCreateDriveFolderId(docData.folderCode);
      const uploaded = await S().uploadBase64ToDrive(docData.fileData, docData.fileName, docData.mimeType || 'application/octet-stream', folderId);
      fileUrl = uploaded.url;
    } else if (docData.googleDriveUrl && String(docData.googleDriveUrl).trim()) {
      const gUrl = String(docData.googleDriveUrl).trim();
      const fileId = extractDriveFileId(gUrl);
      if (fileId) {
        try {
          const targetFolderId = await getOrCreateDriveFolderId(docData.folderCode);
          const meta = await S().driveGetFile(fileId, 'id, name, parents, webViewLink');
          const parents = meta.parents || [];
          if (!parents.includes(targetFolderId)) {
            try {
              const qs = `addParents=${encodeURIComponent(targetFolderId)}&removeParents=${encodeURIComponent(parents.join(','))}`;
              await S().driveUpdateFile(fileId, {}, qs);
            } catch (_moveErr) {
              // fallback keep original link
            }
          }
          await S().enforceViewOnlyDrive(fileId);
          fileUrl = meta.webViewLink || gUrl;
          if (!docData.fileName && meta.name) docData.fileName = meta.name;
        } catch (_e) {
          fileUrl = gUrl;
        }
      } else {
        fileUrl = gUrl;
      }
    }

    let aiJsonFull = '';
    if (docData.aiJsonData && String(docData.aiJsonData).trim()) {
      aiJsonFull = String(docData.aiJsonData).trim().slice(0, 360000);
    } else {
      aiJsonFull = JSON.stringify({
        loaiCongVan: docData.loaiCongVan || '',
        soCongVan: docData.soCongVan || '',
        tenCongVan: docData.tenCongVan || '',
        coQuanBanHanh: docData.coQuanBanHanh || '',
        ngayBanHanh: docData.ngayBanHanh || '',
        tomTatNoiDung: docData.noiDungCongVan || '',
        tinhTrangChuKy: docData.kyXacNhan || ''
      });
    }
    const [p1, p2, p3, p4, p5, p6, p7, p8] = splitAiJsonChunks(aiJsonFull);

    await S().appendSheetRow(docMeta.title, [
      sku,
      docData.loaiCongVan || '',
      docData.soCongVan || '',
      docData.tenCongVan || '',
      docData.noiDungCongVan || '',
      docData.coQuanBanHanh || '',
      docData.ngayBanHanh || '',
      docData.nguoiBanGiao || '',
      docData.ngayTiepNhan || '',
      docData.phuongThuc || '',
      docData.ngayGioGiaoNhan || '',
      docData.luuY || '',
      docData.folderCode || '',
      offlineLocStr,
      fileUrl,
      timestamp,
      Number(docData.soBanDienTu) || 0,
      Number(docData.soBanGiayGoc) || 0,
      Number(docData.soBanCongChung) || 0,
      docData.kyXacNhan || '',
      docData.fileName || '',
      docData.parentSku || '',
      p1,
      Number(docData.soBanPhoto) || 0,
      p2, p3, p4, p5, p6, p7, p8
    ]);

    const nguoiNhanTiepNhan = String(docData.luuY || '').trim();
    if (nguoiNhanTiepNhan && docData.phuongThuc === 'Mượn - Trả') {
      const bMeta = await S().ensureSheet('BorrowLog', ['ID', 'Mã SKU', 'Tên Công Văn', 'Người Mượn', 'Ngày Mượn', 'Bản ĐT', 'Bản Gốc', 'Bản CC', 'Còn ĐT', 'Còn Gốc', 'Còn CC', 'Ghi Chú', 'Trạng Thái', 'Ngày Trả']);
      const dtVal = Number(docData.soBanDienTu) || 0;
      const gocVal = Number(docData.soBanGiayGoc) || 0;
      const ccVal = Number(docData.soBanCongChung) || 0;
      await S().appendSheetRow(bMeta.title, [
        'BL-' + Date.now(), sku, docData.tenCongVan || '', nguoiNhanTiepNhan,
        docData.ngayGioGiaoNhan || docData.ngayTiepNhan || '',
        dtVal, gocVal, ccVal, dtVal, gocVal, ccVal, docData.kyXacNhan || '', 'Đang mượn', ''
      ]);
    }

    return { success: true, sku, fileUrl };
  }

  async function updateDocument(updatedDoc) {
    if (updatedDoc.soBanCongChung === '' || updatedDoc.soBanCongChung == null || isNaN(updatedDoc.soBanCongChung)) updatedDoc.soBanCongChung = 0;
    if (updatedDoc.soBanPhoto === '' || updatedDoc.soBanPhoto == null || isNaN(updatedDoc.soBanPhoto)) updatedDoc.soBanPhoto = 0;
    if (updatedDoc.soBanDienTu === '' || updatedDoc.soBanDienTu == null || isNaN(updatedDoc.soBanDienTu) ||
        updatedDoc.soBanGiayGoc === '' || updatedDoc.soBanGiayGoc == null || isNaN(updatedDoc.soBanGiayGoc)) {
      throw new Error('Không được để trống: Số Bản Điện Tử và Số Bản Giấy Gốc (nếu không có hãy nhập số 0)!');
    }
    const hasPaper = Number(updatedDoc.soBanGiayGoc) > 0 || Number(updatedDoc.soBanCongChung) > 0 || Number(updatedDoc.soBanPhoto) > 0;
    const offlineLocStr = String(updatedDoc.offlineLoc || '').trim();
    if (hasPaper && (!offlineLocStr || offlineLocStr === '-- Trống --')) {
      throw new Error('Tài liệu có bản giấy (Giấy gốc / Công chứng / Photo > 0) nhưng chưa chọn Vị Trí (Offline)!');
    }

    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '') === String(updatedDoc.sku || '')) {
        const rowIndex = i + 1;
        const r = data[i];
        const existingChunks = [r[22] || '', r[24] || '', r[25] || '', r[26] || '', r[27] || '', r[28] || '', r[29] || '', r[30] || ''];
        const [p1, p2, p3, p4, p5, p6, p7, p8] = (updatedDoc.aiJsonData !== undefined && updatedDoc.aiJsonData !== null)
          ? splitAiJsonChunks(updatedDoc.aiJsonData)
          : existingChunks;

        const updatedRow = [
          r[0],
          updatedDoc.loaiCongVan || '',
          updatedDoc.soCongVan || '',
          updatedDoc.tenCongVan || '',
          updatedDoc.noiDungCongVan || '',
          updatedDoc.coQuanBanHanh || '',
          updatedDoc.ngayBanHanh || '',
          updatedDoc.nguoiBanGiao || '',
          updatedDoc.ngayTiepNhan || r[8] || '',
          updatedDoc.phuongThuc || '',
          updatedDoc.ngayGioGiaoNhan || '',
          updatedDoc.luuY || '',
          updatedDoc.folderCode !== undefined ? (updatedDoc.folderCode || '') : (r[12] || ''),
          offlineLocStr,
          r[14] || '',
          r[15] || '',
          Number(updatedDoc.soBanDienTu) || 0,
          Number(updatedDoc.soBanGiayGoc) || 0,
          Number(updatedDoc.soBanCongChung) || 0,
          updatedDoc.kyXacNhan || '',
          updatedDoc.fileName || r[20] || '',
          updatedDoc.parentSku || '',
          p1,
          Number(updatedDoc.soBanPhoto) || 0,
          p2, p3, p4, p5, p6, p7, p8
        ];
        await S().updateSheetRowRange(docMeta.title, rowIndex, 1, updatedRow);
        return true;
      }
    }
    throw new Error('Không tìm thấy tài liệu có mã SKU: ' + updatedDoc.sku);
  }

  async function deleteDocument(sku) {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === String(sku || '').trim()) {
        const delMeta = await S().ensureSheet('Đã Xóa', [...DOC_HEADERS, 'Thời Gian Xóa']);
        await S().appendSheetRow(delMeta.title, [...data[i], new Date().toISOString()]);
        await S().deleteSheetRow(docMeta.sheetId, i + 1);
        return await getDocuments();
      }
    }
    throw new Error('Không tìm thấy mã SKU cần xóa: ' + sku);
  }

  async function moveDocument(sku, newFolderCode) {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === String(sku || '').trim()) {
        await S().setSheetCell(docMeta.title, i + 1, 13, newFolderCode || '');
        const fileId = extractDriveFileId(data[i][14]);
        if (fileId) {
          try {
            const targetFolderId = await getOrCreateDriveFolderId(newFolderCode);
            const meta = await S().driveGetFile(fileId, 'parents');
            const qs = `addParents=${encodeURIComponent(targetFolderId)}&removeParents=${encodeURIComponent((meta.parents || []).join(','))}`;
            await S().driveUpdateFile(fileId, {}, qs);
          } catch (_e) {}
        }
        return await getDocuments();
      }
    }
    throw new Error('Không tìm thấy SKU: ' + sku);
  }

  async function getFolders() {
    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      if (!rows[i][0]) continue;
      out.push({
        code: String(rows[i][0] || '').trim(),
        name: String(rows[i][1] || '').trim(),
        parentCode: String(rows[i][2] || '').trim(),
        driveId: String(rows[i][3] || '').trim()
      });
    }
    return out;
  }

  async function addFolder(name, parentCode) {
    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);
    const siblings = rows.slice(1).filter(r => String(r[2] || '').trim() === String(parentCode || '').trim());
    let maxNum = 0;
    for (const s of siblings) {
      const parts = String(s[0] || '').split('.');
      const n = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
    const numStr = String(maxNum + 1).padStart(2, '0');
    const newCode = parentCode ? `${parentCode}.${numStr}` : `V.${numStr}`;
    await S().appendSheetRow(fMeta.title, [newCode, String(name || '').trim(), parentCode || '', '']);
    await getOrCreateDriveFolderId(newCode);
    return await getFolders();
  }

  async function renameFolder(code, newName) {
    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === String(code || '').trim()) {
        await S().setSheetCell(fMeta.title, i + 1, 2, String(newName || '').trim());
        if (rows[i][3]) {
          try {
            await S().driveUpdateFile(rows[i][3], { name: `${code} - ${String(newName || '').trim()}` });
          } catch (_e) {}
        }
        break;
      }
    }
    return await getFolders();
  }

  async function deleteFolder(code) {
    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);
    for (let i = rows.length - 1; i >= 1; i--) {
      const rCode = String(rows[i][0] || '').trim();
      if (rCode === code || rCode.startsWith(code + '.')) {
        await S().deleteSheetRow(fMeta.sheetId, i + 1);
      }
    }
    return await getFolders();
  }

  async function moveFolder(code, newParentCode) {
    const oldCode = String(code || '').trim();
    const newParent = String(newParentCode || '').trim();
    if (!oldCode) throw new Error('Thiếu mã thư mục cần di chuyển.');
    if (newParent === oldCode || (newParent && newParent.startsWith(oldCode + '.'))) {
      throw new Error('Không thể di chuyển thư mục vào chính nó hoặc thư mục con của nó!');
    }

    const fMeta = await S().ensureSheet('Folders', ['Mã Thư Mục', 'Tên Thư Mục', 'Mã Thư Mục Cha', 'Drive Folder ID']);
    const rows = await S().getSheetValues(fMeta.title);

    const usedNums = new Set();
    for (let i = 1; i < rows.length; i++) {
      const fCode = String(rows[i][0] || '').trim();
      const fParent = String(rows[i][2] || '').trim();
      if (!fCode || fCode === oldCode) continue;
      if (fParent === newParent) {
        const m = fCode.match(/(\d+)$/);
        if (m) usedNums.add(parseInt(m[1], 10));
      }
    }
    let nextNum = 1;
    while (usedNums.has(nextNum)) nextNum++;
    const numStr = String(nextNum).padStart(2, '0');
    const newCode = newParent ? `${newParent}.${numStr}` : `V.${numStr}`;

    let newParentDriveId = '';
    try {
      newParentDriveId = newParent ? await getOrCreateDriveFolderId(newParent) : await getOrCreateRootDriveFolderId();
    } catch (_e) {}

    const folderCellUpdates = [];
    for (let i = 1; i < rows.length; i++) {
      const fCode = String(rows[i][0] || '').trim();
      const fName = String(rows[i][1] || '').trim();
      const fParent = String(rows[i][2] || '').trim();
      const driveId = String(rows[i][3] || '').trim();

      if (fCode === oldCode) {
        folderCellUpdates.push({ sheetTitle: fMeta.title, row1Based: i + 1, col1Based: 1, value: newCode });
        folderCellUpdates.push({ sheetTitle: fMeta.title, row1Based: i + 1, col1Based: 3, value: newParent });
        if (driveId) {
          try {
            const meta = await S().driveGetFile(driveId, 'parents');
            const prevParents = (meta.parents || []).join(',');
            const qsParts = [];
            if (newParentDriveId) {
              qsParts.push(`addParents=${encodeURIComponent(newParentDriveId)}`);
              if (prevParents) qsParts.push(`removeParents=${encodeURIComponent(prevParents)}`);
            }
            await S().driveUpdateFile(driveId, { name: fName ? `${newCode} - ${fName}` : newCode }, qsParts.join('&'));
          } catch (_e) {}
        }
      } else if (fCode.startsWith(oldCode + '.') || fParent === oldCode || fParent.startsWith(oldCode + '.')) {
        const updatedCode = fCode.startsWith(oldCode + '.') ? (newCode + fCode.slice(oldCode.length)) : fCode;
        const updatedParent = (fParent === oldCode || fParent.startsWith(oldCode + '.'))
          ? (newCode + fParent.slice(oldCode.length))
          : fParent;
        if (updatedCode !== fCode) {
          folderCellUpdates.push({ sheetTitle: fMeta.title, row1Based: i + 1, col1Based: 1, value: updatedCode });
          if (driveId) {
            try {
              await S().driveUpdateFile(driveId, { name: fName ? `${updatedCode} - ${fName}` : updatedCode });
            } catch (_e) {}
          }
        }
        if (updatedParent !== fParent) {
          folderCellUpdates.push({ sheetTitle: fMeta.title, row1Based: i + 1, col1Based: 3, value: updatedParent });
        }
      }
    }
    if (folderCellUpdates.length > 0) {
      await S().batchUpdateCells(folderCellUpdates);
    }

    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const docRows = await S().getSheetValues(docMeta.title);
    const docCellUpdates = [];
    for (let i = 1; i < docRows.length; i++) {
      const dFolder = String(docRows[i][12] || '').trim();
      if (dFolder === oldCode) {
        docCellUpdates.push({ sheetTitle: docMeta.title, row1Based: i + 1, col1Based: 13, value: newCode });
      } else if (dFolder.startsWith(oldCode + '.')) {
        docCellUpdates.push({ sheetTitle: docMeta.title, row1Based: i + 1, col1Based: 13, value: newCode + dFolder.slice(oldCode.length) });
      }
    }
    if (docCellUpdates.length > 0) {
      await S().batchUpdateCells(docCellUpdates);
    }

    return await getFolders();
  }

  async function getDriveFolderUrl(folderCode) {
    const id = await getOrCreateDriveFolderId(folderCode);
    return `https://drive.google.com/drive/folders/${id}`;
  }

  async function uploadScannedFileToDrive(payload) {
    const fileData = payload.base64Data || payload.fileData || '';
    const fileName = payload.fileName || payload.filename || `Scan_${Date.now()}.pdf`;
    const folderCode = payload.folderCode || '';
    const folderId = await getOrCreateDriveFolderId(folderCode);
    const uploaded = await S().uploadBase64ToDrive(fileData, fileName, 'application/pdf', folderId);
    return { id: uploaded.id, name: uploaded.name, url: uploaded.url, timestamp: new Date().toISOString() };
  }

  async function initLargeDriveUpload(fileName, mimeType, folderCode) {
    const folderId = await getOrCreateDriveFolderId(folderCode);
    const uploadUrl = await S().initResumableDriveUpload(fileName || `TaiLieu_${Date.now()}`, mimeType || 'application/octet-stream', folderId);
    return { uploadUrl, folderId };
  }

  async function uploadLargeDriveChunk(uploadUrl, chunkBase64, offset, totalSize) {
    const bytes = S().base64ToUint8Array(chunkBase64);
    const startByte = Number(offset) || 0;
    const endByte = startByte + bytes.length - 1;
    const res = await S().uploadResumableDriveChunk(uploadUrl, bytes, startByte, endByte, totalSize);
    if (!res.done) return { done: false, nextOffset: endByte + 1 };
    return {
      done: true,
      fileId: res.id || '',
      fileName: '',
      fileUrl: res.url || ''
    };
  }

  async function getSettingsData() {
    const sMeta = await S().ensureSheet('Settings', ['Vị Trí Lưu Offline', 'Nhân Viên', 'SĐT', 'Phòng Ban', 'Chức Vụ', 'Tên Công Ty']);
    const rows = await S().getSheetValues(sMeta.title);
    const offlineLocs = [];
    const employees = [];
    const employeesFull = [];
    const companyName = (rows.length > 1 && rows[1][5]) ? String(rows[1][5]).trim() : '';
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (r[0]) offlineLocs.push(String(r[0]).trim());
      if (r[1]) {
        const name = String(r[1]).trim();
        employees.push(name);
        employeesFull.push({
          name,
          phone: String(r[2] || '').trim(),
          department: String(r[3] || '').trim(),
          role: String(r[4] || '').trim()
        });
      }
    }
    return { offlineLocs: [...new Set(offlineLocs)], employees: [...new Set(employees)], departments: [], roles: [], employeesFull, companyName };
  }

  async function saveSettingsData(settings) {
    const sMeta = await S().ensureSheet('Settings', ['Vị Trí Lưu Offline', 'Nhân Viên', 'SĐT', 'Phòng Ban', 'Chức Vụ', 'Tên Công Ty']);
    const existingRows = await S().getSheetValues(sMeta.title);
    const clearLen = Math.max(existingRows.length, 200);
    const emptyRows = Array.from({ length: clearLen }, () => ['', '', '', '', '']);
    const locs = settings.offlineLocs || [];
    const emps = settings.employeesFull || (settings.employees || []).map(e => (typeof e === 'string' ? { name: e } : e));
    const maxLen = Math.max(locs.length, emps.length);
    for (let i = 0; i < maxLen; i++) {
      const loc = locs[i] ? (typeof locs[i] === 'string' ? locs[i] : locs[i].name || '') : '';
      const emp = emps[i] || {};
      emptyRows[i] = [loc, emp.name || '', emp.phone || '', emp.department || '', emp.role || ''];
    }
    const updates = [];
    for (let i = 0; i < Math.max(maxLen, existingRows.length - 1); i++) {
      const r = emptyRows[i] || ['', '', '', '', ''];
      for (let col = 1; col <= 5; col++) {
        updates.push({ sheetTitle: sMeta.title, row1Based: i + 2, col1Based: col, value: r[col - 1] });
      }
    }
    if (settings.companyName !== undefined) {
      updates.push({ sheetTitle: sMeta.title, row1Based: 1, col1Based: 6, value: 'Tên Công Ty' });
      updates.push({ sheetTitle: sMeta.title, row1Based: 2, col1Based: 6, value: String(settings.companyName || '').trim() });
    }
    if (updates.length > 0) await S().batchUpdateCells(updates);
    return await getSettingsData();
  }

  async function renameOfflineLocInDocs(oldName, newName) {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    const oldTrim = String(oldName || '').trim();
    const newTrim = String(newName || '').trim();
    const updates = [];
    for (let i = 1; i < data.length; i++) {
      const raw = String(data[i][13] || '').trim();
      if (!raw) continue;
      if (raw === oldTrim) {
        updates.push({ sheetTitle: docMeta.title, row1Based: i + 1, col1Based: 14, value: newTrim });
      } else if (raw.includes('|') || raw.includes('[')) {
        const parts = raw.split('|').map(s => s.trim()).filter(Boolean);
        let changed = false;
        const updatedParts = parts.map(seg => {
          const m = seg.match(/^(.+?)\s*(\[[^\]]+\])$/);
          const locPart = m ? m[1].trim() : seg;
          if (locPart === oldTrim) {
            changed = true;
            return m ? `${newTrim} ${m[2]}` : newTrim;
          }
          return seg;
        });
        if (changed) {
          updates.push({ sheetTitle: docMeta.title, row1Based: i + 1, col1Based: 14, value: updatedParts.join(' | ') });
        }
      }
    }
    if (updates.length > 0) await S().batchUpdateCells(updates);
    return true;
  }

  async function getHandoverLogs() {
    const hMeta = await S().ensureSheet('HandoverLog', ['ID', 'SKU', 'Số CV', 'Tên CV', 'Người Nhận', 'Người Giao', 'Ngày Giao', 'ĐT', 'Gốc', 'CC', 'Ghi Chú', 'Timestamp', 'Loại', 'Vị Trí Offline', 'Photo']);
    const rows = await S().getSheetValues(hMeta.title);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      out.push({
        id: r[0], sku: r[1], soCongVan: r[2], tenCongVan: r[3],
        nguoiNhan: r[4], nguoiGiao: r[5], ngayGiao: r[6],
        soBanDT: Number(r[7]) || 0, soBanGoc: Number(r[8]) || 0, soBanCC: Number(r[9]) || 0,
        ghiChu: r[10] || '', timestamp: r[11] || '', loai: r[12] || 'Chuyển Giao',
        offlineLoc: r[13] || '', soBanPhoto: Number(r[14]) || 0
      });
    }
    return out.reverse();
  }

  async function getBorrowLogs() {
    const bMeta = await S().ensureSheet('BorrowLog', ['ID', 'Mã SKU', 'Tên Công Văn', 'Người Mượn', 'Ngày Mượn', 'Bản ĐT', 'Bản Gốc', 'Bản CC', 'Còn ĐT', 'Còn Gốc', 'Còn CC', 'Ghi Chú', 'Trạng Thái', 'Ngày Trả']);
    const rows = await S().getSheetValues(bMeta.title);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      out.push({
        id: r[0], sku: r[1], tenCongVan: r[2], nguoiMuon: r[3], ngayMuon: r[4],
        soBanDT: Number(r[5]) || 0, soBanGoc: Number(r[6]) || 0, soBanCC: Number(r[7]) || 0,
        conDT: Number(r[8]) || 0, conGoc: Number(r[9]) || 0, conCC: Number(r[10]) || 0,
        ghiChu: r[11] || '', trangThai: r[12] || '', ngayTra: r[13] || ''
      });
    }
    return out.reverse();
  }

  async function adjustDocumentCopies(sku, deltaDT, deltaGoc, deltaCC, phuongThuc, deltaPhoto) {
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim() === String(sku || '').trim()) {
        const rowIndex = i + 1;
        const newGoc = Math.max(0, (Number(data[i][17]) || 0) + (Number(deltaGoc) || 0));
        const newCC = Math.max(0, (Number(data[i][18]) || 0) + (Number(deltaCC) || 0));
        const newPhoto = Math.max(0, (Number(data[i][23]) || 0) + (Number(deltaPhoto) || 0));
        const updates = [
          { sheetTitle: docMeta.title, row1Based: rowIndex, col1Based: 18, value: newGoc },
          { sheetTitle: docMeta.title, row1Based: rowIndex, col1Based: 19, value: newCC },
          { sheetTitle: docMeta.title, row1Based: rowIndex, col1Based: 24, value: newPhoto }
        ];
        if (phuongThuc === 'Bàn Giao' && newGoc === 0 && newCC === 0 && newPhoto === 0) {
          updates.push({ sheetTitle: docMeta.title, row1Based: rowIndex, col1Based: 14, value: '' });
        }
        await S().batchUpdateCells(updates);
        break;
      }
    }
  }

  async function batchTransferDocuments(transferData) {
    const { phuongThuc, nguoiNhan, ngayGiao, ghiChu: ghiChuChung = '', items = [] } = transferData || {};
    if (!phuongThuc) throw new Error('Vui lòng chọn Phương thức chuyển giao!');
    if (!items.length) throw new Error('Không có công văn nào được chọn!');

    const hMeta = phuongThuc === 'Bàn Giao' ? await S().ensureSheet('HandoverLog', ['ID', 'SKU', 'Số CV', 'Tên CV', 'Người Nhận', 'Người Giao', 'Ngày Giao', 'ĐT', 'Gốc', 'CC', 'Ghi Chú', 'Timestamp', 'Loại', 'Vị Trí Offline', 'Photo']) : null;
    const bMeta = phuongThuc === 'Mượn - Trả' ? await S().ensureSheet('BorrowLog', ['ID', 'Mã SKU', 'Tên Công Văn', 'Người Mượn', 'Ngày Mượn', 'Bản ĐT', 'Bản Gốc', 'Bản CC', 'Còn ĐT', 'Còn Gốc', 'Còn CC', 'Ghi Chú', 'Trạng Thái', 'Ngày Trả']) : null;
    const nowTime = Date.now();

    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const dt = Number(it.soBanDT) || 0;
      const goc = Number(it.soBanGoc) || 0;
      const cc = Number(it.soBanCC) || 0;
      const photo = Number(it.soBanPhoto) || 0;
      await adjustDocumentCopies(it.sku, -dt, -goc, -cc, phuongThuc, -photo);

      let ghiChuItem = it.ghiChu ? (ghiChuChung ? `${ghiChuChung} | ${it.ghiChu}` : it.ghiChu) : ghiChuChung;
      if (photo > 0) ghiChuItem = ghiChuItem ? `${ghiChuItem} | Photo: ${photo}` : `Photo: ${photo}`;

      if (bMeta) {
        await S().appendSheetRow(bMeta.title, [
          `BL-${nowTime}-${k + 1}`, it.sku, it.tenCongVan, nguoiNhan, ngayGiao,
          dt, goc, cc, dt, goc, cc, ghiChuItem, 'Đang mượn', ''
        ]);
      } else if (hMeta) {
        await S().appendSheetRow(hMeta.title, [
          `CG-${nowTime}-${k + 1}`, it.sku, it.soCongVan || '', it.tenCongVan, nguoiNhan,
          it.nguoiGiao || '', ngayGiao, dt, goc, cc, ghiChuItem, new Date().toISOString(),
          'Chuyển Giao', it.offlineLoc || '', photo
        ]);
      }
    }
    return { success: true, count: items.length };
  }

  async function returnBorrowLog(logId, returnGoc, returnCC, returnDT, returnNote) {
    const bMeta = await S().ensureSheet('BorrowLog', []);
    const rows = await S().getSheetValues(bMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(logId)) {
        const r = rows[i];
        const rowIndex = i + 1;
        const rGoc = Number(returnGoc) || 0;
        const rCC = Number(returnCC) || 0;
        const rDT = Number(returnDT) || 0;
        const remDT = Math.max(0, (Number(r[8]) || 0) - rDT);
        const remGoc = Math.max(0, (Number(r[9]) || 0) - rGoc);
        const remCC = Math.max(0, (Number(r[10]) || 0) - rCC);
        await adjustDocumentCopies(r[1], rDT, rGoc, rCC, 'Trả', 0);
        const updates = [
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 9, value: remDT },
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 10, value: remGoc },
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 11, value: remCC }
        ];
        if (returnNote) updates.push({ sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 12, value: `${r[11] || ''} | Trả: ${returnNote}`.trim() });
        if (remDT === 0 && remGoc === 0 && remCC === 0) {
          updates.push({ sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 13, value: 'Đã trả đủ' });
          updates.push({ sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 14, value: new Date().toISOString().split('T')[0] });
        }
        await S().batchUpdateCells(updates);
        return { success: true, borrowLogs: await getBorrowLogs(), handoverLogs: await getHandoverLogs() };
      }
    }
    throw new Error('Không tìm thấy phiếu mượn: ' + logId);
  }

  async function convertBorrowToHandover(logId) {
    const bMeta = await S().ensureSheet('BorrowLog', []);
    const hMeta = await S().ensureSheet('HandoverLog', []);
    const rows = await S().getSheetValues(bMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(logId)) {
        const r = rows[i];
        const rowIndex = i + 1;
        await S().appendSheetRow(hMeta.title, [
          `CG-${Date.now()}`, r[1], '', r[2], r[3], '', r[4],
          Number(r[8]) || 0, Number(r[9]) || 0, Number(r[10]) || 0,
          r[11] || '', new Date().toISOString(), 'Chuyển Giao', '', 0
        ]);
        await S().batchUpdateCells([
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 13, value: 'Đã chuyển bàn giao' },
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 9, value: 0 },
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 10, value: 0 },
          { sheetTitle: bMeta.title, row1Based: rowIndex, col1Based: 11, value: 0 }
        ]);
        return { success: true, borrowLogs: await getBorrowLogs(), handoverLogs: await getHandoverLogs() };
      }
    }
    throw new Error('Không tìm thấy phiếu mượn: ' + logId);
  }

  async function restockHandedOverDocument(payload) {
    const sku = String((payload && payload.sku) || '').trim();
    const addGoc = Math.max(0, Number(payload.soBanGoc) || 0);
    const addCC = Math.max(0, Number(payload.soBanCC) || 0);
    const addPhoto = Math.max(0, Number(payload.soBanPhoto) || 0);
    const offlineLoc = String(payload.offlineLoc || '').trim();
    if ((addGoc > 0 || addCC > 0 || addPhoto > 0) && !offlineLoc) {
      throw new Error('Vui lòng chọn Vị Trí Lưu (Offline) khi nhập lại bản giấy vào kho!');
    }
    await adjustDocumentCopies(sku, 0, addGoc, addCC, 'Nhập Lại Kho', addPhoto);
    const docMeta = await S().ensureSheet('Documents', DOC_HEADERS);
    const rows = await S().getSheetValues(docMeta.title);
    let tenCV = '';
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === sku) {
        tenCV = rows[i][3] || '';
        if (offlineLoc) await S().setSheetCell(docMeta.title, i + 1, 14, offlineLoc);
        break;
      }
    }
    const hMeta = await S().ensureSheet('HandoverLog', []);
    await S().appendSheetRow(hMeta.title, [
      `NK-${Date.now()}`, sku, '', tenCV, payload.nguoiNhan || 'Kho VGG',
      payload.nguoiGiao || '', payload.ngayGiao || new Date().toISOString().split('T')[0],
      0, addGoc, addCC, `Nhập lại kho (${offlineLoc}) ${payload.ghiChu || ''}`.trim(),
      new Date().toISOString(), 'Nhập Lại Kho', offlineLoc, addPhoto
    ]);
    return { success: true, sku };
  }

  async function getWorkflowTemplates() {
    const wMeta = await S().ensureSheet('WorkflowTemplates', WORKFLOW_HEADERS);
    const rows = await S().getSheetValues(wMeta.title);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      let steps = [];
      try {
        const parsed = JSON.parse(String(r[3] || '[]'));
        if (Array.isArray(parsed)) steps = parsed;
      } catch (_e) {}
      out.push({
        id: String(r[0]).trim(),
        name: String(r[1] || '').trim(),
        category: String(r[2] || '').trim(),
        steps,
        description: String(r[4] || '').trim(),
        updatedAt: String(r[5] || '').trim()
      });
    }
    return out;
  }

  async function saveWorkflowTemplate(tpl) {
    const t = tpl && typeof tpl === 'object' ? tpl : {};
    const name = String(t.name || '').trim();
    if (!name) throw new Error('Vui lòng nhập Tên Quy Trình Hồ Sơ.');
    const id = String(t.id || '').trim() || `WF-${Date.now()}`;
    const category = String(t.category || '').trim();
    const steps = Array.isArray(t.steps) ? t.steps : [];
    const description = String(t.description || '').trim();
    const updatedAt = new Date().toISOString();
    const rowVals = [id, name, category, JSON.stringify(steps), description, updatedAt];

    const wMeta = await S().ensureSheet('WorkflowTemplates', WORKFLOW_HEADERS);
    const rows = await S().getSheetValues(wMeta.title);
    let foundRow = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === id) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow > 0) {
      await S().updateSheetRowRange(wMeta.title, foundRow, 1, rowVals);
    } else {
      await S().appendSheetRow(wMeta.title, rowVals);
    }
    return await getWorkflowTemplates();
  }

  async function deleteWorkflowTemplate(id) {
    const target = String(id || '').trim();
    if (!target) return await getWorkflowTemplates();
    const wMeta = await S().ensureSheet('WorkflowTemplates', WORKFLOW_HEADERS);
    const rows = await S().getSheetValues(wMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === target) {
        await S().deleteSheetRow(wMeta.sheetId, i + 1);
        break;
      }
    }
    return await getWorkflowTemplates();
  }

  const MINDMAP_HEADERS = ['ID', 'Tiêu Đề', 'Bố Cục', 'Dữ Liệu JSON', 'Nguồn / Ghi Chú', 'Cập Nhật'];

  async function getMindMaps() {
    const mMeta = await S().ensureSheet('MindMaps', MINDMAP_HEADERS);
    const rows = await S().getSheetValues(mMeta.title);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r[0]) continue;
      let mapData = null;
      try {
        mapData = JSON.parse(String(r[3] || 'null'));
      } catch (_e) {}
      if (!mapData || typeof mapData !== 'object') continue;
      out.push({
        id: String(r[0]).trim(),
        title: String(r[1] || mapData.title || 'MindMap').trim(),
        layout: String(r[2] || 'radial').trim() === 'tree' ? 'tree' : 'radial',
        mapData,
        sourceNote: String(r[4] || '').trim(),
        updatedAt: String(r[5] || '').trim()
      });
    }
    return out;
  }

  async function saveMindMap(item) {
    const m = item && typeof item === 'object' ? item : {};
    const mapData = m.mapData && typeof m.mapData === 'object' ? m.mapData : null;
    if (!mapData) throw new Error('Dữ liệu MindMap không hợp lệ.');
    const title = String(m.title || mapData.title || '').trim() || 'MindMap chưa đặt tên';
    const id = String(m.id || '').trim() || `MM-${Date.now()}`;
    const layout = String(m.layout || 'radial').trim() === 'tree' ? 'tree' : 'radial';
    const sourceNote = String(m.sourceNote || '').trim();
    const updatedAt = new Date().toISOString();
    const rowVals = [id, title, layout, JSON.stringify({ ...mapData, title }), sourceNote, updatedAt];

    const mMeta = await S().ensureSheet('MindMaps', MINDMAP_HEADERS);
    const rows = await S().getSheetValues(mMeta.title);
    let foundRow = -1;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === id) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow > 0) {
      await S().updateSheetRowRange(mMeta.title, foundRow, 1, rowVals);
    } else {
      await S().appendSheetRow(mMeta.title, rowVals);
    }
    return await getMindMaps();
  }

  async function deleteMindMap(id) {
    const target = String(id || '').trim();
    if (!target) return await getMindMaps();
    const mMeta = await S().ensureSheet('MindMaps', MINDMAP_HEADERS);
    const rows = await S().getSheetValues(mMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim() === target) {
        await S().deleteSheetRow(mMeta.sheetId, i + 1);
        break;
      }
    }
    return await getMindMaps();
  }

  global.DocTrackWebBackend = {
    DOC_HEADERS,
    extractDriveFileId,
    readAiJsonFromRow,
    splitAiJsonChunks,
    getPrefixFromCategory,
    verifyAdminPassword,
    getDocuments,
    addDocument,
    updateDocument,
    deleteDocument,
    moveDocument,
    addDocumentAttachment,
    deleteDocumentAttachment,
    getFolders,
    addFolder,
    renameFolder,
    deleteFolder,
    moveFolder,
    getDriveFolderUrl,
    uploadScannedFileToDrive,
    initLargeDriveUpload,
    uploadLargeDriveChunk,
    getSettingsData,
    saveSettingsData,
    renameOfflineLocInDocs,
    getHandoverLogs,
    getBorrowLogs,
    batchTransferDocuments,
    returnBorrowLog,
    convertBorrowToHandover,
    restockHandedOverDocument,
    adjustDocumentCopies,
    getWorkflowTemplates,
    saveWorkflowTemplate,
    deleteWorkflowTemplate,
    getMindMaps,
    saveMindMap,
    deleteMindMap
  };
})(window);
