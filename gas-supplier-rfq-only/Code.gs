/* =====================================================
   THE DAIKY MIX — ĐẶT HÀNG NCC CHUẨN EXCEL SONG NGỮ (ĐỘC LẬP)
   Google Apps Script Web App (Chạy tách riêng, 3 file)
   Gồm 3 file trong dự án GAS:
     1. Code.gs
     2. Shell.html
     3. SupplierRfqApp.html
   Database: Tự tạo 1 Google Sheet riêng "THE DAIKY MIX — ĐẶT HÀNG NCC (RFQ SONG NGỮ)"
   ===================================================== */

const SUPPLIER_RFQ_APP = {
  TITLE: "THE DAIKY MIX · Đặt Hàng NCC Chuẩn Excel Song Ngữ",
  SHEET_TITLE: "THE DAIKY MIX — ĐẶT HÀNG NCC (RFQ SONG NGỮ)",
  TAB_NAME: "RfqWorkspace",
  PROP_KEY: "SUPPLIER_RFQ_DB_ID"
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
  tpl.page = "supplier-rfq";
  tpl.appUrl = getAppUrl_();
  tpl.targetAppFile = "SupplierRfqApp";
  tpl.pageTitle = SUPPLIER_RFQ_APP.TITLE;

  return tpl
    .evaluate()
    .setTitle(SUPPLIER_RFQ_APP.TITLE)
    .addMetaTag("viewport", "width=device-width, initial-scale=1")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* =====================================================
   1. TỰ KHỞI TẠO GOOGLE SHEET RIÊNG CHO WEB ĐẶT HÀNG NCC
   ===================================================== */

function setupSupplierRfqDatabase() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Google Sheet đang bận, vui lòng thử lại sau giây lát.");
  }

  try {
    const ss = openOrCreateRfqSpreadsheet_();
    ensureRfqTab_(ss);
    SpreadsheetApp.flush();
    Logger.log("Supplier RFQ Google Sheet URL: " + ss.getUrl());
    return ss.getUrl();
  } finally {
    lock.releaseLock();
  }
}

function openOrCreateRfqSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(SUPPLIER_RFQ_APP.PROP_KEY);
  let ss = null;

  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(SUPPLIER_RFQ_APP.SHEET_TITLE);
    props.setProperty(SUPPLIER_RFQ_APP.PROP_KEY, ss.getId());
  }
  return ss;
}

function ensureRfqTab_(ss) {
  let sheet = ss.getSheetByName(SUPPLIER_RFQ_APP.TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SUPPLIER_RFQ_APP.TAB_NAME);
  }

  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, 2).setValues([["Khóa đồng bộ", "Dữ liệu Phiếu RFQ & Ảnh mẫu"]]);
  }

  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 34);
  sheet.setTabColor("#0D192B");
  sheet
    .getRange(1, 1, 1, 2)
    .setBackground("#0D192B")
    .setFontColor("#D6B779")
    .setFontWeight("bold")
    .setFontSize(10)
    .setHorizontalAlignment("center")
    .setVerticalAlignment("middle");

  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 640);

  const defaultSheet = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1");
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
    try {
      ss.deleteSheet(defaultSheet);
    } catch (e) {}
  }

  return sheet;
}

function getRfqSheet_() {
  const ss = openOrCreateRfqSpreadsheet_();
  return ensureRfqTab_(ss);
}

/* =====================================================
   2. ĐỒNG BỘ PHIẾU RFQ & ẢNH MẪU (CHUNK <= 38KB / Ô)
   ===================================================== */

function getSupplierRfqState() {
  const sheet = getRfqSheet_();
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

function saveSupplierRfqState(payload) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Dữ liệu Đặt hàng NCC đang được lưu từ cửa sổ khác. Vui lòng thử lại sau giây lát.");
  }

  try {
    const req = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    const stateObj = req.state !== undefined ? req.state : req;
    const nextUpdatedAt = Date.now();
    const jsonStr = typeof stateObj === "string" ? stateObj : JSON.stringify(stateObj || {});

    const sheet = getRfqSheet_();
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
