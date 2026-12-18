/* =====================================================
   THE DAIKY MIX — BÁO CÁO CHIẾN LƯỢC SẢN PHẨM MỚI (ĐỘC LẬP)
   Google Apps Script Web App (Chạy tách rời hoàn toàn khỏi 4 Web bán hàng & Web Timeline)
   Gồm 3 file trong dự án GAS:
     1. Code.gs
     2. Shell.html
     3. ReportApp.html
   Database: Tự tạo 1 Google Sheet riêng "THE DAIKY MIX — BÁO CÁO SẢN PHẨM MỚI"
   ===================================================== */

const REPORT_APP = {
  TITLE: "THE DAIKY MIX · Báo cáo Chiến lược Sản phẩm Mới & Win-to-Win",
  SHEET_TITLE: "THE DAIKY MIX — BÁO CÁO SẢN PHẨM MỚI",
  TAB_NAME: "BaoCaoSanPhamMoi",
  PROP_KEY: "PRODUCT_REPORT_DB_ID"
};

function getAppUrl_() {
  try {
    return ScriptApp.getService().getUrl() || "";
  } catch (e) {
    return "";
  }
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function doGet() {
  const tpl = HtmlService.createTemplateFromFile("Shell");
  tpl.page = "product-report";
  tpl.appUrl = getAppUrl_();
  tpl.targetAppFile = "ReportApp";
  tpl.pageTitle = REPORT_APP.TITLE;

  return tpl
    .evaluate()
    .setTitle(REPORT_APP.TITLE)
    .addMetaTag("viewport", "width=device-width, initial-scale=1")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* =====================================================
   1. TỰ KHỞI TẠO GOOGLE SHEET RIÊNG CHO BÁO CÁO
   ===================================================== */

function setupProductReportDatabase() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Google Sheet đang bận, vui lòng thử lại sau giây lát.");
  }

  try {
    const ss = openOrCreateReportSpreadsheet_();
    ensureReportTab_(ss);
    SpreadsheetApp.flush();
    Logger.log("Product Report Google Sheet URL: " + ss.getUrl());
    return ss.getUrl();
  } finally {
    lock.releaseLock();
  }
}

function openOrCreateReportSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(REPORT_APP.PROP_KEY);
  let ss = null;

  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(REPORT_APP.SHEET_TITLE);
    props.setProperty(REPORT_APP.PROP_KEY, ss.getId());
  }
  return ss;
}

function ensureReportTab_(ss) {
  let sheet = ss.getSheetByName(REPORT_APP.TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(REPORT_APP.TAB_NAME);
  }

  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, 2).setValues([["Khóa đồng bộ", "Dữ liệu đánh giá & Checklist NCC"]]);
  }

  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 34);
  sheet.setTabColor("#142238");
  sheet
    .getRange(1, 1, 1, 2)
    .setBackground("#142238")
    .setFontColor("#D6B779")
    .setFontWeight("bold")
    .setFontSize(10)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 620);

  const defaultSheet = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1");
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    try {
      ss.deleteSheet(defaultSheet);
    } catch (e) {}
  }

  return sheet;
}

function getReportSheet_() {
  const ss = openOrCreateReportSpreadsheet_();
  return ensureReportTab_(ss);
}

/* =====================================================
   2. ĐỒNG BỘ TRẠNG THÁI ĐÁNH GIÁ & CHECKLIST DUYỆT NCC
   ===================================================== */

function getProductReportState() {
  const sheet = getReportSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { updatedAt: 0, state: null };
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
  let metaUpdatedAt = 0;
  const chunks = [];

  rows.forEach(function (r) {
    const k = String(r[0] || "");
    const v = String(r[1] || "");
    if (k === "meta_updated_at") {
      metaUpdatedAt = Number(v || 0);
    } else if (k.indexOf("chunk_") === 0) {
      const idx = parseInt(k.slice(6), 10);
      if (!isNaN(idx)) {
        chunks[idx] = v;
      }
    }
  });

  const joined = chunks.join("");
  if (!joined) {
    return { updatedAt: metaUpdatedAt, state: null };
  }

  try {
    return {
      updatedAt: metaUpdatedAt,
      state: JSON.parse(joined)
    };
  } catch (e) {
    return { updatedAt: 0, state: null };
  }
}

function saveProductReportState(payload) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Dữ liệu báo cáo đang được lưu từ tab khác. Vui lòng thử lại sau giây lát.");
  }

  try {
    const req = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    const stateObj = req.state !== undefined ? req.state : req;
    const nextUpdatedAt = Date.now();
    const jsonStr = typeof stateObj === "string" ? stateObj : JSON.stringify(stateObj || {});

    const sheet = getReportSheet_();
    const CHUNK_SIZE = 38000;
    const rowsToWrite = [["meta_updated_at", String(nextUpdatedAt)]];
    let chunkIdx = 0;
    for (let i = 0; i < jsonStr.length; i += CHUNK_SIZE) {
      rowsToWrite.push(["chunk_" + chunkIdx, jsonStr.slice(i, i + CHUNK_SIZE)]);
      chunkIdx++;
    }

    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      sheet.getRange(2, 1, lastRow - 1, 2).clearContent();
    }
    if (rowsToWrite.length > 0) {
      sheet.getRange(2, 1, rowsToWrite.length, 2).setValues(rowsToWrite);
    }

    return { ok: true, updatedAt: nextUpdatedAt, chunks: chunkIdx };
  } finally {
    lock.releaseLock();
  }
}

/* =====================================================
   3. HỖ TRỢ ASSETS & XUẤT PDF TRỰC TIẾP TRÊN GAS
   ===================================================== */

function getAssetsChunkJson(partIndex) {
  // Toàn bộ 15 ảnh sản phẩm đã được nhúng trực tiếp trong ReportApp.html (#tdm-assets-gz).
  return "{}";
}

function exportProductReportPdfBase64(html) {
  const blob = Utilities.newBlob(String(html || ""), MimeType.HTML, "product-report.html");
  const pdfBytes = blob.getAs(MimeType.PDF).getBytes();
  return Utilities.base64Encode(pdfBytes);
}
