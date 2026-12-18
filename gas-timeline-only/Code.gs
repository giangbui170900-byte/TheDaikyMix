/* =====================================================
   THE DAIKY MIX — TIMELINE PHONG THỦY ĐỘC LẬP (Ất Dậu 2005)
   Google Apps Script Web App (Chạy tách biệt hoàn toàn với 4 Web bán hàng)
   Gồm 3 file trong dự án GAS:
     1. Code.gs
     2. Shell.html
     3. TimelineApp.html
   Database: Tự tạo 1 Google Sheet riêng "THE DAIKY MIX — TIMELINE PHONG THỦY (Ất Dậu 2005)"
   ===================================================== */

const TIMELINE_APP = {
  TITLE: "THE DAIKY MIX · Timeline Phong Thủy (Ất Dậu 2005)",
  SHEET_TITLE: "THE DAIKY MIX — TIMELINE PHONG THỦY (Ất Dậu 2005)",
  TAB_NAME: "TimelinePhongThuy",
  PROP_KEY: "TIMELINE_DB_ID"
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
  tpl.page = "timeline";
  tpl.appUrl = getAppUrl_();
  tpl.targetAppFile = "TimelineApp";
  tpl.pageTitle = TIMELINE_APP.TITLE;

  return tpl
    .evaluate()
    .setTitle(TIMELINE_APP.TITLE)
    .addMetaTag("viewport", "width=device-width, initial-scale=1")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* =====================================================
   1. TỰ KHỞI TẠO GOOGLE SHEET RIÊNG CHO TIMELINE
   ===================================================== */

function setupTimelineDatabase() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Google Sheet đang bận, vui lòng thử lại sau giây lát.");
  }

  try {
    const ss = openOrCreateTimelineSpreadsheet_();
    ensureTimelineTab_(ss);
    SpreadsheetApp.flush();
    Logger.log("Timeline Google Sheet URL: " + ss.getUrl());
    return ss.getUrl();
  } finally {
    lock.releaseLock();
  }
}

function openOrCreateTimelineSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(TIMELINE_APP.PROP_KEY);
  let ss = null;

  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(TIMELINE_APP.SHEET_TITLE);
    props.setProperty(TIMELINE_APP.PROP_KEY, ss.getId());
  }
  return ss;
}

function ensureTimelineTab_(ss) {
  let sheet = ss.getSheetByName(TIMELINE_APP.TAB_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(TIMELINE_APP.TAB_NAME);
  }

  if (sheet.getLastRow() === 0 || sheet.getLastColumn() === 0) {
    sheet.getRange(1, 1, 1, 2).setValues([["Khóa đồng bộ", "Dữ liệu"]]);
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

function getTimelineSheet_() {
  const ss = openOrCreateTimelineSpreadsheet_();
  return ensureTimelineTab_(ss);
}

/* =====================================================
   2. ĐỒNG BỘ TRẠNG THÁI TIMELINE (CHUNK <= 38KB / Ô)
   ===================================================== */

function getTimelineSnapshot() {
  const sheet = getTimelineSheet_();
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

function saveTimelineSnapshot(payload) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Timeline đang được lưu từ cửa sổ khác. Vui lòng thử lại sau giây lát.");
  }

  try {
    const req = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    const stateObj = req.state !== undefined ? req.state : (req.snapshot !== undefined ? req.snapshot : req);
    const nextUpdatedAt = Date.now();
    const jsonStr = typeof stateObj === "string" ? stateObj : JSON.stringify(stateObj || {});

    const sheet = getTimelineSheet_();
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
   3. XUẤT PDF TRỰC TIẾP TỪ APPS SCRIPT (KHÔNG CẦN SERVER NGOÀI)
   ===================================================== */

function exportTimelinePdfBase64(html) {
  const blob = Utilities.newBlob(String(html || ""), MimeType.HTML, "timeline.html");
  const pdfBytes = blob.getAs(MimeType.PDF).getBytes();
  return Utilities.base64Encode(pdfBytes);
}
