(function (global) {
  'use strict';

  const S = () => global.DocTrackWebSheets;
  const B = () => global.DocTrackWebBackend;
  const C = () => global.DocTrackWebConfig.load();

  const MODELS = [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-flash-lite-latest'
  ];

  const keyCooldownUntil = new Map();

  async function callGemini(payload, options = {}) {
    const cfg = C();
    const keys = Array.isArray(cfg.geminiApiKeys) ? cfg.geminiApiKeys.filter(Boolean) : [];
    if (keys.length === 0) {
      return {
        success: false,
        error: { code: 401, message: 'Chưa cấu hình Gemini API Key. Vui lòng vào Cài Đặt Kết Nối để nhập API Key.' }
      };
    }

    const bodyPayload = JSON.parse(JSON.stringify(payload || {}));
    if (!bodyPayload.generationConfig) bodyPayload.generationConfig = {};
    if (options.temperature !== undefined) {
      bodyPayload.generationConfig.temperature = options.temperature;
    }
    if (options.json) {
      bodyPayload.generationConfig.responseMimeType = 'application/json';
    }

    const now = Date.now();
    let lastErr = null;

    for (const model of MODELS) {
      for (const apiKey of keys) {
        const cooldown = keyCooldownUntil.get(apiKey) || 0;
        if (cooldown > now) continue;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload)
          });
          const text = await res.text();
          let data = {};
          try { data = JSON.parse(text); } catch (_e) {}

          if (res.ok) {
            const candidates = data.candidates || [];
            const parts = (candidates[0] && candidates[0].content && candidates[0].content.parts) || [];
            const outText = parts.map(p => p.text || '').join('\n').trim();
            return { success: true, text: outText, model, raw: data };
          }

          const msg = (data.error && data.error.message) ? data.error.message : `HTTP ${res.status}`;
          lastErr = { code: res.status, message: msg };

          if (res.status === 429) {
            keyCooldownUntil.set(apiKey, Date.now() + 30000);
            continue;
          }
          if (res.status === 401 || res.status === 403) {
            continue;
          }
          if (res.status === 404) {
            break;
          }
        } catch (err) {
          lastErr = { code: 500, message: err.message };
        }
      }
    }

    return {
      success: false,
      error: lastErr || { code: 429, message: 'Tất cả API Key hoặc model Gemini đang bận (Rate limit). Vui lòng thử lại sau ít giây.' }
    };
  }

  function stripMarkdownFormatting(text) {
    return String(text || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim();
  }

  async function extractDataWithAI(fileData, mimeType, googleDriveUrl, fileName, candidateSummary) {
    let base64 = fileData;
    let mime = mimeType || 'application/pdf';
    if (!base64 && googleDriveUrl) {
      const fileId = B().extractDriveFileId(googleDriveUrl);
      if (!fileId) throw new Error('Link Google Drive không hợp lệ.');
      const dl = await S().downloadDriveFileBase64(fileId);
      base64 = dl.base64;
      mime = dl.mimeType;
    }
    if (!base64) throw new Error('Không có dữ liệu file để AI đọc.');

    const prompt = [
      'Bạn là chuyên gia văn thư & hợp đồng doanh nghiệp.',
      `Hãy đọc kỹ tài liệu đính kèm${fileName ? ` (Tên file: "${fileName}")` : ''} và trả về JSON chuẩn với các trường:`,
      'loaiCongVan, soCongVan, tenCongVan, noiDungCongVan, tomTatChiTiet, coQuanBanHanh, ngayBanHanh (yyyy-mm-dd), capBaoMat, tinhTrangChuKy, giaTriTaiChinh, dieuKhoanThanhToan, thoiHanVaTienDo, cacMocThoiGianVaSuKien, bangHangMucKhoiLuongDonGia, noiDungSuaDoiBoSung, coCauVonVaCoDong (nếu là Điều lệ/ĐKKD), phanCapThamQuyenVaBieuQuyet (nếu là Điều lệ/Quy chế/Nghị quyết), quyDinhDinhMucVaChuongDieu (nếu là Quy chế tài chính/Định mức), bangChamCongVaTinhLuong (nếu là Bảng chấm công/Bảng lương), maSKUHopDongLienQuan, soHopDongLienQuan, lyDoLienQuan.',
      candidateSummary ? `\nDANH MỤC HỢP ĐỒNG CHÍNH HIỆN CÓ:\n${candidateSummary}` : '',
      '\nYÊU CẦU: Chỉ trả về 1 object JSON hợp lệ, không dùng ** trong nội dung văn bản.'
    ].join('\n');

    const res = await callGemini({
      contents: [{
        role: 'user',
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mime, data: base64 } }
        ]
      }]
    }, { temperature: 0.1, json: true });

    if (!res.success) {
      throw new Error((res.error && res.error.message) || 'Lỗi gọi Gemini AI');
    }
    let parsed = {};
    try {
      parsed = JSON.parse(res.text);
    } catch (_e) {
      const m = res.text.match(/\{[\s\S]*\}/);
      if (m) parsed = JSON.parse(m[0]);
    }
    parsed.aiJsonData = JSON.stringify(parsed).slice(0, 360000);
    return JSON.stringify(parsed);
  }

  async function extractAndSaveSingleDocJson(sku, forceRefresh) {
    const targetSku = String(sku || '').trim();
    if (!targetSku) throw new Error('Thiếu mã SKU!');

    const docMeta = await S().ensureSheet('Documents', B().DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    let targetRowIndex = -1;
    let rowData = null;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0] || '').trim().toLowerCase() === targetSku.toLowerCase()) {
        targetRowIndex = i + 1;
        rowData = data[i];
        break;
      }
    }
    if (targetRowIndex === -1) throw new Error('Không tìm thấy SKU: ' + targetSku);

    const existingJson = B().readAiJsonFromRow(rowData);
    if (existingJson && !forceRefresh) {
      return { success: true, sku: String(rowData[0]), hasAiJson: true, skipped: true };
    }

    let finalJsonStr = '';
    let extractedFromDrive = false;
    const fileId = B().extractDriveFileId(rowData[14]);
    if (fileId) {
      try {
        const dl = await S().downloadDriveFileBase64(fileId);
        const res = await callGemini({
          contents: [{
            role: 'user',
            parts: [
              { text: 'Trích xuất chi tiết toàn bộ tài liệu thành JSON gồm: loaiCongVan, soCongVan, tenCongVan, coQuanBanHanh, ngayBanHanh, tomTatChiTiet, giaTriTaiChinh, dieuKhoanThanhToan, thoiHanVaTienDo, cacMocThoiGianVaSuKien, bangHangMucKhoiLuongDonGia, noiDungSuaDoiBoSung, nghiaVuVaDieuKhoanKhac, tinhTrangChuKy.' },
              { inline_data: { mime_type: dl.mimeType, data: dl.base64 } }
            ]
          }]
        }, { temperature: 0.1, json: true });
        if (res.success && res.text) {
          finalJsonStr = res.text.slice(0, 360000);
          extractedFromDrive = true;
        }
      } catch (_e) {}
    }

    if (!finalJsonStr) {
      finalJsonStr = JSON.stringify({
        sku: String(rowData[0]),
        loaiCongVan: rowData[1] || '',
        soCongVan: rowData[2] || '',
        tenCongVan: rowData[3] || '',
        coQuanBanHanh: rowData[5] || '',
        ngayBanHanh: rowData[6] || '',
        tomTatChiTiet: rowData[4] || '',
        tinhTrangChuKy: rowData[19] || ''
      }).slice(0, 360000);
    }

    const [p1, p2, p3, p4] = B().splitAiJsonChunks(finalJsonStr);
    const updates = [{ sheetTitle: docMeta.title, row1Based: targetRowIndex, col1Based: 23, value: p1 }];
    if (p2) updates.push({ sheetTitle: docMeta.title, row1Based: targetRowIndex, col1Based: 25, value: p2 });
    if (p3) updates.push({ sheetTitle: docMeta.title, row1Based: targetRowIndex, col1Based: 26, value: p3 });
    if (p4) updates.push({ sheetTitle: docMeta.title, row1Based: targetRowIndex, col1Based: 27, value: p4 });
    await S().batchUpdateCells(updates);

    return { success: true, sku: String(rowData[0]), hasAiJson: true, skipped: false, extractedFromDrive };
  }

  async function collectDossierContext(sku) {
    const allDocs = await B().getDocuments();
    const aiJsonBySku = {};
    const docMeta = await S().ensureSheet('Documents', B().DOC_HEADERS);
    const rawRows = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < rawRows.length; i++) {
      const s = String(rawRows[i][0] || '').trim().toLowerCase();
      const j = B().readAiJsonFromRow(rawRows[i]);
      if (s && j) aiJsonBySku[s] = j;
    }

    const bySkuLower = new Map(allDocs.map(d => [String(d.sku).trim().toLowerCase(), d]));
    let curr = bySkuLower.get(String(sku || '').trim().toLowerCase());
    if (!curr) throw new Error('Không tìm thấy tài liệu SKU: ' + sku);

    const visited = new Set();
    while (curr && curr.parentSku && !visited.has(String(curr.sku).toLowerCase())) {
      visited.add(String(curr.sku).toLowerCase());
      const p = bySkuLower.get(String(curr.parentSku).trim().toLowerCase());
      if (!p) break;
      curr = p;
    }
    const rootDoc = curr;

    const dossierDocs = [rootDoc];
    const added = new Set([String(rootDoc.sku).toLowerCase()]);
    const queue = [String(rootDoc.sku).toLowerCase()];
    while (queue.length > 0) {
      const pLower = queue.shift();
      for (const d of allDocs) {
        const dLower = String(d.sku).toLowerCase();
        if (!added.has(dLower) && String(d.parentSku || '').trim().toLowerCase() === pLower) {
          added.add(dLower);
          dossierDocs.push(d);
          queue.push(dLower);
        }
      }
    }

    let docsDescription = '';
    for (const d of dossierDocs) {
      const j = aiJsonBySku[String(d.sku).toLowerCase()] || '';
      docsDescription += `\n=== [${d.sku}] ${d.loaiCongVan} | Số: ${d.soCongVan || '---'} ===\n` +
        `Tên: ${d.tenCongVan}\nCQBH: ${d.coQuanBanHanh} | Ngày BH: ${d.ngayBanHanh}\n` +
        `Offline: ${d.offlineLoc || 'Chưa có'} | Bản: Gốc ${d.soBanGiayGoc}, CC ${d.soBanCongChung}, Photo ${d.soBanPhoto}, ĐT ${d.soBanDienTu}\n` +
        `Nội dung: ${d.noiDungCongVan}\n` +
        (j ? `Chi tiết JSON: ${j}\n` : '');
    }
    return { rootDoc, dossierDocs, docsDescription, aiJsonBySku };
  }

  async function collectWarehouseContext() {
    const docMeta = await S().ensureSheet('Documents', B().DOC_HEADERS);
    const data = await S().getSheetValues(docMeta.title);
    const totalDocs = Math.max(0, data.length - 1);
    let sumGoc = 0, sumCC = 0, sumPhoto = 0, sumDT = 0;
    const lines = [];
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (!r[0]) continue;
      const dt = Number(r[16]) || 0, goc = Number(r[17]) || 0, cc = Number(r[18]) || 0, photo = Number(r[23]) || 0;
      sumDT += dt; sumGoc += goc; sumCC += cc; sumPhoto += photo;
      let giaTri = '';
      const j = B().readAiJsonFromRow(r);
      if (j) {
        try {
          const p = JSON.parse(j);
          giaTri = String(p.giaTriTaiChinh || p.gia_tri_tai_chinh || p.giaTriHopDong || '').trim();
        } catch (_e) {}
      }
      lines.push(`[${r[0]}] ${r[1] || '---'} | Số: ${r[2] || '---'} | Tên: ${r[3] || '---'} | CQBH: ${r[5] || '---'} | NgàyBH: ${r[6] || ''} | Offline: ${r[13] || 'Chưa có'} | Bản(Gốc:${goc},CC:${cc},Photo:${photo},ĐT:${dt})${giaTri ? ` | Giá trị: ${giaTri}` : ''}${r[19] ? ` | Ký: ${String(r[19]).slice(0, 80)}` : ''}`);
    }
    const header = `=== TỔNG QUAN KHO TÀI LIỆU ===\nTổng hồ sơ: ${totalDocs} | Gốc: ${sumGoc} | CC: ${sumCC} | Photo: ${sumPhoto} | ĐT: ${sumDT}\n\n`;
    return { totalDocs, docsDescription: (header + lines.join('\n')).slice(0, 120000) };
  }

  async function getDossierContextInfo(sku) {
    const ctx = await collectDossierContext(sku);
    return {
      success: true,
      rootSku: ctx.rootDoc.sku,
      rootSoCongVan: ctx.rootDoc.soCongVan || '',
      rootTenCongVan: ctx.rootDoc.tenCongVan || '',
      totalDocs: ctx.dossierDocs.length,
      docsList: ctx.dossierDocs.map(d => ({
        sku: d.sku,
        loaiCongVan: d.loaiCongVan || '',
        soCongVan: d.soCongVan || '',
        tenCongVan: d.tenCongVan || '',
        ngayBanHanh: d.ngayBanHanh || '',
        isRoot: String(d.sku).toLowerCase() === String(ctx.rootDoc.sku).toLowerCase(),
        fileUrl: d.fileUrl || '',
        hasAiJson: !!ctx.aiJsonBySku[String(d.sku).toLowerCase()]
      }))
    };
  }

  async function synthesizeDossierWithAI(sku) {
    const info = await getDossierContextInfo(sku);
    return { ...info, synthesis: '' };
  }

  async function askDossierWithAI(payload) {
    payload = payload || {};
    const sku = String(payload.sku || '').trim();
    const question = String(payload.question || '').trim();
    const history = Array.isArray(payload.history) ? payload.history : [];
    const attachment = payload.attachment || null;
    if (!sku) throw new Error('Thiếu mã SKU bộ hồ sơ.');
    if (!question && !attachment) throw new Error('Vui lòng nhập câu hỏi hoặc đính kèm file.');

    const isWarehouse = sku === '__ALL_WAREHOUSE__';
    const ctx = isWarehouse ? await collectWarehouseContext() : await collectDossierContext(sku);
    const sysText = `${ctx.docsDescription}\n\nNGUYÊN TẮC: Trả lời trực tiếp bằng tiếng Việt văn bản thuần (KHÔNG dùng ** hoặc *), trích dẫn rõ mã [SKU], Số CV, vị trí và giá trị.`;

    const contents = [
      { role: 'user', parts: [{ text: sysText }] },
      { role: 'model', parts: [{ text: isWarehouse ? `Đã nắm dữ liệu ${ctx.totalDocs} tài liệu toàn kho.` : `Đã nắm dữ liệu bộ hồ sơ [${ctx.rootDoc.sku}].` }] }
    ];

    for (const m of history.slice(-8)) {
      if (m && m.text) {
        contents.push({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: String(m.text) }] });
      }
    }

    const curParts = [{ text: question + (attachment && attachment.textContent ? `\n\n${attachment.textContent}` : '') }];
    if (attachment && attachment.base64Data && attachment.mimeType) {
      curParts.push({ inline_data: { mime_type: attachment.mimeType, data: attachment.base64Data } });
    }
    contents.push({ role: 'user', parts: curParts });

    const res = await callGemini({ contents }, { temperature: 0.15, json: false });
    if (!res.success) throw new Error((res.error && res.error.message) || 'Lỗi AI Hỏi Đáp');
    return { success: true, answer: stripMarkdownFormatting(res.text) };
  }

  async function verifyDocumentSignatureBySku(sku, autoSave) {
    const docMeta = await S().ensureSheet('Documents', B().DOC_HEADERS);
    const rows = await S().getSheetValues(docMeta.title);
    let targetRowIndex = -1;
    let rowData = null;
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === String(sku || '').trim().toLowerCase()) {
        targetRowIndex = i + 1;
        rowData = rows[i];
        break;
      }
    }
    if (targetRowIndex === -1) throw new Error('Không tìm thấy SKU: ' + sku);
    const fileId = B().extractDriveFileId(rowData[14]);
    if (!fileId) return { success: true, skipped: true, sku: rowData[0], oldStatus: rowData[19] || '', newStatus: rowData[19] || '' };

    const dl = await S().downloadDriveFileBase64(fileId);
    const res = await callGemini({
      contents: [{
        role: 'user',
        parts: [
          { text: 'Kiểm tra chữ ký và con dấu trong tài liệu này. Trả về JSON: { "tinhTrangChuKy": "Đã đủ chữ ký (...) hoặc Chưa đủ chữ ký (...)", "chiTietKyBenA": "...", "chiTietKyBenB": "..." }' },
          { inline_data: { mime_type: dl.mimeType, data: dl.base64 } }
        ]
      }]
    }, { temperature: 0.1, json: true });

    let parsed = {};
    try { parsed = JSON.parse(res.text || '{}'); } catch (_e) {}
    const finalStatus = stripMarkdownFormatting(parsed.tinhTrangChuKy || 'Chưa rõ tình trạng chữ ký');
    const oldKy = String(rowData[19] || '').trim();
    if (autoSave) {
      await S().setSheetCell(docMeta.title, targetRowIndex, 20, finalStatus);
    }
    return {
      success: true,
      skipped: false,
      sku: String(rowData[0]),
      tenCongVan: rowData[3] || '',
      loaiCongVan: rowData[1] || '',
      oldStatus: oldKy,
      newStatus: finalStatus,
      updatedKyXacNhan: finalStatus,
      isMissing: /chưa đủ|thiếu|chưa ký/i.test(finalStatus)
    };
  }

  async function appendDocumentSignatureNote(sku, signatureStatus) {
    const docMeta = await S().ensureSheet('Documents', B().DOC_HEADERS);
    const rows = await S().getSheetValues(docMeta.title);
    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][0] || '').trim().toLowerCase() === String(sku || '').trim().toLowerCase()) {
        const rowIndex = i + 1;
        const cur = String(rows[i][19] || '').trim();
        const updatedNote = cur ? `${cur}\n${signatureStatus}` : signatureStatus;
        await S().setSheetCell(docMeta.title, rowIndex, 20, updatedNote);
        return { success: true, sku: rows[i][0], updatedNote };
      }
    }
    throw new Error('Không tìm thấy SKU: ' + sku);
  }

  async function analyzeWorkflowMissingDocs(payload) {
    payload = payload || {};
    const rootSku = String(payload.rootSku || '').trim();
    const workflowName = String(payload.workflowName || '').trim();
    const peerSummary = String(payload.peerSummary || '').trim();
    const templateStepsText = String(payload.templateStepsText || '').trim();
    if (!rootSku) throw new Error('Vui lòng chọn một Bộ Hồ Sơ để AI phân tích.');

    const ctx = await collectDossierContext(rootSku);
    const promptText = `Bạn là Chuyên gia Kiểm soát Quy trình Hồ sơ & Văn thư Xây dựng/Doanh nghiệp.\n\n` +
      `DƯỚI ĐÂY LÀ TOÀN BỘ DỮ LIỆU CỦA BỘ HỒ SƠ ĐANG KIỂM TRA:\n${ctx.docsDescription}\n\n` +
      (templateStepsText ? `QUY TRÌNH MẪU ĐANG ÁP DỤNG (${workflowName || 'Chuẩn'}):\n${templateStepsText}\n\n` : '') +
      (peerSummary ? `THAM KHẢO CÁC BỘ HỒ SƠ TƯƠNG TỰ ĐÃ CÓ TRONG KHO:\n${peerSummary}\n\n` : '') +
      `NHIỆM VỤ: Dựa vào điều khoản thanh toán, nghiệm thu, bảo lãnh trong Hợp đồng gốc (nếu có), các file đã nộp trong bộ hồ sơ này và dữ liệu các bộ hồ sơ tương tự trong kho, hãy:\n` +
      `1. Xác định bộ hồ sơ này thuộc quy trình gì (VD: Quy trình Hồ sơ Xây dựng, Thanh toán, Pháp lý...).\n` +
      `2. Liệt kê đầy đủ các đầu mục tài liệu/công văn CẦN PHẢI CÓ theo đúng trình tự quy trình.\n` +
      `3. Đối chiếu từng đầu mục xem trong bộ hồ sơ này ĐÃ CÓ (ghi rõ mã SKU đã khớp) hay CÒN THIẾU (nêu rõ lý do vì sao cần có, dựa theo điều khoản nào hoặc tiền lệ nào).\n\n` +
      `Trả về JSON chuẩn với cấu trúc:\n` +
      `{\n` +
      `  "workflowName": "Tên quy trình đề xuất",\n` +
      `  "summary": "Nhận xét tổng quan ngắn gọn về mức độ hoàn thiện của bộ hồ sơ",\n` +
      `  "steps": [\n` +
      `    { "name": "Tên loại tài liệu / bước", "status": "co" | "thieu", "matchedSkus": ["HĐ100"], "reason": "Giải thích ngắn gọn" }\n` +
      `  ]\n` +
      `}`;

    const res = await callGemini(
      { contents: [{ role: 'user', parts: [{ text: promptText }] }] },
      { temperature: 0.15, json: true }
    );
    if (!res.success) throw new Error((res.error && res.error.message) || 'Lỗi AI phân tích quy trình hồ sơ');
    let parsed = null;
    try {
      parsed = JSON.parse(String(res.text || '').replace(/```json|```/gi, '').trim());
    } catch (_e) {
      throw new Error('AI trả về định dạng chưa chuẩn JSON, vui lòng thử lại.');
    }
    return { success: true, result: parsed };
  }

  async function generateMindMapFromText(sourceText, title) {
    const raw = String(sourceText || '').trim();
    if (!raw) throw new Error('Không có nội dung để tạo sơ đồ tư duy.');
    const hintTitle = String(title || '').trim();
    const prompt = [
      'Bạn là Chuyên gia Tư duy Sơ đồ (Mind Mapping Architect).',
      'Hãy chuyển hóa nội dung dưới đây thành một sơ đồ tư duy (Mind Map) có cấu trúc phân nhánh logic, rõ ràng, giữ đầy đủ các số liệu, mốc thời gian, mã [SKU] và ý trọng tâm.',
      hintTitle ? `TIÊU ĐỀ GỢI Ý: "${hintTitle}"` : '',
      '',
      'NỘI DUNG NGUỒN:',
      raw.slice(0, 80000),
      '',
      'YÊU CẦU:',
      '- Cấp 0 (root): Tiêu đề trung tâm ngắn gọn, viết hoa.',
      '- Cấp 1 (children của root): 3 đến 7 nhánh trụ cột chính.',
      '- Cấp 2-4: Mỗi nhánh chia 2-5 ý con cụ thể, thể hiện ĐẦY ĐỦ các số liệu, số tiền, tỷ lệ %, ngày tháng, mã [SKU].',
      '- TUYỆT ĐỐI KHÔNG dùng trường "note" để giấu nội dung (luôn để "note": "").',
      '- TUYỆT ĐỐI KHÔNG dùng emoji hay markdown ** trong text.',
      '- Trả về DUY NHẤT 1 JSON object: { "title": "...", "root": { "text": "...", "note": "", "children": [...] } }'
    ].filter(Boolean).join('\n');

    const res = await callGemini({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }, { temperature: 0.25, json: true });
    if (!res.success) throw new Error((res.error && res.error.message) || 'Lỗi Gemini AI tạo sơ đồ tư duy.');

    let aiData = null;
    try {
      aiData = JSON.parse(String(res.text || '').replace(/```json|```/gi, '').trim());
    } catch (_e) {
      throw new Error('AI trả về định dạng chưa chuẩn JSON.');
    }
    if (!aiData || !aiData.root) throw new Error('AI không trả về cấu trúc sơ đồ hợp lệ.');

    const colorPalette = [
      { bg: '#EFF6FF', text: '#1E40AF', border: '#3B82F6' },
      { bg: '#ECFDF5', text: '#065F46', border: '#10B981' },
      { bg: '#FFFBEB', text: '#92400E', border: '#F59E0B' },
      { bg: '#FDF2F8', text: '#9D174D', border: '#EC4899' },
      { bg: '#F5F3FF', text: '#5B21B6', border: '#8B5CF6' },
      { bg: '#ECFEFF', text: '#155E75', border: '#06B6D4' }
    ];
    let nodeSeq = 0;
    const assignStyles = (node, isRoot, branchIndex) => {
      nodeSeq++;
      node.id = isRoot ? 'root' : `node_${Date.now()}_${nodeSeq}`;
      node.text = stripMarkdownFormatting(node.text || 'Ý chính');
      const rawNote = stripMarkdownFormatting(node.note || '');
      node.note = '';
      node.connectionLabel = '';
      node.hyperlink = '';
      node.collapsed = false;
      if (isRoot) {
        node.style = { backgroundColor: '#2563EB', textColor: '#FFFFFF', borderColor: '#1D4ED8', borderWidth: 2, fontSize: 18, fontWeight: 'bold' };
      } else if (branchIndex !== undefined) {
        const theme = colorPalette[branchIndex % colorPalette.length];
        node.style = { backgroundColor: theme.bg, textColor: theme.text, borderColor: theme.border, borderWidth: 1.5, fontSize: 14, fontWeight: '600' };
      } else {
        node.style = { backgroundColor: '#FFFFFF', textColor: '#1E293B', borderColor: '#CBD5E1', borderWidth: 1, fontSize: 13, fontWeight: 'normal' };
      }
      const rawChildren = Array.isArray(node.children) ? [...node.children] : [];
      if (rawNote && !isRoot) rawChildren.unshift({ text: rawNote, note: '', children: [] });
      node.children = rawChildren.map((ch, idx) => assignStyles(ch, false, isRoot ? idx : branchIndex));
      return node;
    };

    const mapData = {
      mapId: `map_${Date.now()}`,
      title: aiData.title || hintTitle || 'Sơ đồ tư duy AI',
      layout: 'radial',
      root: assignStyles(aiData.root, true)
    };
    return { success: true, mapData };
  }

  global.DocTrackWebAI = {
    extractDataWithAI,
    extractAndSaveSingleDocJson,
    getDossierContextInfo,
    synthesizeDossierWithAI,
    askDossierWithAI,
    verifyDocumentSignatureBySku,
    appendDocumentSignatureNote,
    analyzeWorkflowMissingDocs,
    generateMindMapFromText
  };
})(window);
