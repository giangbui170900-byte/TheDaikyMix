/* =====================================================
   THE DAIKY MIX — UNIFIED GOOGLE APPS SCRIPT BACKEND
   Phục vụ đồng thời 4 Web:
     - ?page=studio : Trung tâm Dự án & Studio Viral
     - ?page=shop   : The Daiky Mix SMART SHOP
     - ?page=store  : Website Cửa hàng Chính hãng (Storefront)
     - ?page=growth : Brand & Growth OS
   Database: Google Sheets (11 Sheets tự khởi tạo trong Google Drive)
   AI & TTS: Gemini API (dùng GEMINI_API_KEY trong Script Properties)
===================================================== */

const APP = {
  NAME: "The Daiky Mix SMART SHOP",
  VERSION: "3.0",
  TIMEZONE: "Asia/Ho_Chi_Minh",

  SHEETS: {
    Products: [
      "id", "sku", "name", "category", "supplier",
      "cost_price", "selling_price", "min_stock",
      "status", "created_at", "updated_at", "is_deleted",
      "publish_status", "description", "image", "dimensions",
      "highlights_json", "variants_json", "dropship_mode"
    ],
    Orders: [
      "id", "order_code", "order_date", "customer",
      "status", "total_amount", "note", "created_at",
      "channel", "phone", "address", "province", "ward",
      "payment_method", "payment_status", "fulfillment_status",
      "carrier", "tracking_no", "idempotency_key",
      "subtotal", "shipping_fee", "status_history_json", "updated_at"
    ],
    OrderItems: [
      "id", "order_id", "sku", "product_name",
      "quantity", "unit_price", "unit_cost", "line_total"
    ],
    Inventory: [
      "id", "sku", "type", "quantity", "reference",
      "note", "created_at"
    ],
    Finance: [
      "id", "type", "category", "amount",
      "transaction_date", "reference", "note", "created_at"
    ],
    Reservations: [
      "id", "order_code", "sku", "quantity", "status", "expires_at", "created_at"
    ],
    AuditLogs: [
      "id", "actor", "action", "entity", "timestamp", "result", "detail"
    ],
    StoreAnalytics: [
      "metric", "count", "updated_at"
    ],
    Settings: ["key", "value"],
    WorkspaceSync: ["key", "value"],
    GrowthOs: ["key", "value"]
  },

  LABELS: {
    Products: {
      id: "ID", sku: "Mã SKU", name: "Tên sản phẩm",
      category: "Danh mục", supplier: "Nhà cung cấp",
      cost_price: "Giá vốn", selling_price: "Giá bán",
      min_stock: "Tồn kho tối thiểu", status: "Trạng thái",
      created_at: "Ngày tạo", updated_at: "Ngày cập nhật",
      is_deleted: "Đã xóa",
      publish_status: "Hiển thị Store",
      description: "Mô tả công khai",
      image: "Ảnh đại diện",
      dimensions: "Kích thước",
      highlights_json: "Điểm nổi bật",
      variants_json: "Phân loại",
      dropship_mode: "Nhận đơn đặt trước"
    },
    Orders: {
      id: "ID", order_code: "Mã đơn hàng",
      order_date: "Ngày đặt", customer: "Khách hàng",
      status: "Trạng thái", total_amount: "Tổng giá trị",
      note: "Ghi chú", created_at: "Ngày tạo",
      channel: "Kênh bán", phone: "SĐT", address: "Địa chỉ",
      province: "Tỉnh/TP", ward: "Phường/Xã",
      payment_method: "Thanh toán", payment_status: "Trạng thái thu tiền",
      fulfillment_status: "Vận hành", carrier: "ĐVVC",
      tracking_no: "Mã vận đơn", idempotency_key: "Idempotency Key",
      subtotal: "Tạm tính", shipping_fee: "Phí ship",
      status_history_json: "Lịch sử trạng thái", updated_at: "Cập nhật"
    },
    OrderItems: {
      id: "ID", order_id: "Mã đơn nội bộ",
      sku: "Mã SKU", product_name: "Tên sản phẩm",
      quantity: "Số lượng", unit_price: "Đơn giá bán",
      unit_cost: "Giá vốn", line_total: "Thành tiền"
    },
    Inventory: {
      id: "ID", sku: "Mã SKU", type: "Loại giao dịch",
      quantity: "Số lượng", reference: "Mã tham chiếu",
      note: "Ghi chú", created_at: "Ngày tạo"
    },
    Finance: {
      id: "ID", type: "Loại giao dịch",
      category: "Danh mục", amount: "Số tiền",
      transaction_date: "Ngày giao dịch",
      reference: "Mã tham chiếu", note: "Ghi chú",
      created_at: "Ngày tạo"
    },
    Reservations: {
      id: "ID", order_code: "Mã đơn", sku: "SKU",
      quantity: "SL giữ chỗ", status: "Trạng thái",
      expires_at: "Hết hạn", created_at: "Ngày tạo"
    },
    AuditLogs: {
      id: "ID", actor: "Người thực hiện", action: "Hành động",
      entity: "Đối tượng", timestamp: "Thời gian",
      result: "Kết quả", detail: "Chi tiết"
    },
    StoreAnalytics: {
      metric: "Chỉ số", count: "Số lượng", updated_at: "Cập nhật"
    },
    Settings: {
      key: "Tên cấu hình", value: "Giá trị"
    },
    WorkspaceSync: {
      key: "Khóa đồng bộ", value: "Dữ liệu"
    },
    GrowthOs: {
      key: "Khóa đồng bộ Growth OS", value: "Dữ liệu"
    }
  }
};

/* =====================================================
   1. DATABASE INITIALIZATION & MIGRATION
===================================================== */

function setupDatabase() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error("Database đang được xử lý. Vui lòng thử lại sau.");
  }

  try {
    const props = PropertiesService.getScriptProperties();
    let id = props.getProperty("DATABASE_ID");
    let ss;

    if (id) {
      try {
        ss = SpreadsheetApp.openById(id);
      } catch (e) {
        ss = null;
      }
    }

    if (!ss) {
      ss = SpreadsheetApp.create("The Daiky Mix SMART SHOP MANAGER DATABASE");
      props.setProperty("DATABASE_ID", ss.getId());
    }

    Object.entries(APP.SHEETS).forEach(([name, headers]) => {
      let sheet = ss.getSheetByName(name);
      const isNew = !sheet;

      if (!sheet) {
        sheet = ss.insertSheet(name);
      }

      const lastCol = sheet.getLastColumn();
      const labels = APP.LABELS[name] || {};

      if (sheet.getLastRow() === 0 || lastCol === 0) {
        const displayHeaders = headers.map(h => labels[h] || h);
        sheet.getRange(1, 1, 1, headers.length).setValues([displayHeaders]);
      } else {
        const current = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(String);
        headers.forEach((header, index) => {
          const displayHeader = labels[header] || header;
          const existing = current[index];
          if (existing === header || existing === displayHeader) return;
          if (index >= current.length) {
            sheet.getRange(1, index + 1).setValue(displayHeader);
          }
        });
      }

      sheet.setFrozenRows(1);
      sheet.setRowHeight(1, 36);
      sheet.setTabColor("#0F172A");

      sheet.getRange(1, 1, 1, headers.length)
        .setBackground("#0F172A")
        .setFontColor("#FFFFFF")
        .setFontWeight("bold")
        .setFontSize(10)
        .setWrap(true)
        .setHorizontalAlignment("center")
        .setVerticalAlignment("middle");

      if (isNew) {
        formatSheet_(sheet, name, headers);
      }
    });

    // Xóa Sheet1 mặc định rỗng nếu vẫn còn
    const defaultSheet = ss.getSheetByName("Sheet1") || ss.getSheetByName("Trang tính1");
    if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() === 0) {
      try {
        ss.deleteSheet(defaultSheet);
      } catch (e) {}
    }

    const settings = ss.getSheetByName("Settings");
    const defaults = {
      shop_name: "The Daiky Mix SMART SHOP",
      initial_capital: 16000000,
      currency: "VND"
    };

    const settingData = settings.getLastRow() > 1
      ? settings.getRange(2, 1, settings.getLastRow() - 1, 2).getValues()
      : [];
    const existingKeys = new Set(settingData.map(r => String(r[0])));
    const missing = Object.entries(defaults).filter(([key]) => !existingKeys.has(key));
    if (missing.length) {
      settings.getRange(settings.getLastRow() + 1, 1, missing.length, 2).setValues(missing);
    }

    SpreadsheetApp.flush();
    try {
      seedCanonicalCatalog_();
    } catch (seedErr) {
      Logger.log("Seed canonical catalog warning: " + seedErr);
    }
    Logger.log("Database Google Sheet URL: " + ss.getUrl());
    return ss.getUrl();
  } finally {
    lock.releaseLock();
  }
}

function formatSheet_(sheet, name, headers) {
  const lastRow = Math.max(sheet.getLastRow(), 1);
  const lastCol = headers.length;

  if (lastRow > 1 && sheet.getBandings().length === 0) {
    sheet.getRange(1, 1, lastRow, lastCol).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY);
  }

  const moneyFields = ["cost_price", "selling_price", "total_amount", "unit_price", "unit_cost", "line_total", "amount"];
  moneyFields.forEach(field => {
    const col = headers.indexOf(field);
    if (col >= 0 && lastRow > 1) {
      sheet.getRange(2, col + 1, lastRow - 1, 1).setNumberFormat('#,##0 "₫"');
    }
  });

  const quantityFields = ["quantity", "min_stock"];
  quantityFields.forEach(field => {
    const col = headers.indexOf(field);
    if (col >= 0 && lastRow > 1) {
      sheet.getRange(2, col + 1, lastRow - 1, 1).setNumberFormat("#,##0.##");
    }
  });

  sheet.setColumnWidth(1, 145);
  for (let i = 2; i <= lastCol; i++) {
    sheet.setColumnWidth(i, 150);
  }
  if (name === "Products") sheet.setColumnWidth(3, 240);
  if (name === "Orders") sheet.setColumnWidth(4, 200);
}

/* =====================================================
   2. WEB APP ROUTING & HTTP API (doGet / doPost)
===================================================== */

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = String(params.action || "").trim();

  if (action === "ping") {
    return jsonResponse_({
      ok: true,
      app: APP.NAME,
      version: APP.VERSION,
      timestamp: now_()
    });
  }

  if (action === "getFullState") {
    try {
      return jsonResponse_({
        ok: true,
        data: getFullShopState()
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  if (action === "getWorkspaceSnapshot") {
    try {
      return jsonResponse_({
        ok: true,
        data: getWorkspaceSnapshot()
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  if (action === "getGrowthOsSnapshot") {
    try {
      return jsonResponse_({
        ok: true,
        data: getGrowthOsSnapshot()
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  if (action === "getStorefrontCatalog") {
    try {
      return jsonResponse_({
        ok: true,
        data: getStorefrontCatalog_()
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  if (action === "lookupStoreOrder") {
    try {
      return jsonResponse_({
        ok: true,
        data: lookupStoreOrder_(params.orderCode, params.phone)
      });
    } catch (err) {
      return jsonResponse_({
        ok: false,
        error: err && err.message ? err.message : String(err)
      });
    }
  }

  const pageParam = String(params.page || "studio").toLowerCase();
  const page =
    pageParam === "shop"
      ? "shop"
      : pageParam === "store"
        ? "store"
        : pageParam === "growth"
          ? "growth"
          : "studio";
  const tpl = HtmlService.createTemplateFromFile("Shell");
  tpl.appUrl = ScriptApp.getService().getUrl() || "";
  tpl.page = page;
  tpl.targetAppFile =
    page === "shop"
      ? "ShopApp"
      : page === "store"
        ? "StoreApp"
        : page === "growth"
          ? "GrowthApp"
          : "StudioApp";
  tpl.pageTitle =
    page === "shop"
      ? "The Daiky Mix SMART SHOP"
      : page === "store"
        ? "THE DAIKY MIX — Cửa hàng Chính hãng"
        : page === "growth"
          ? "THE DAIKY MIX — Brand & Growth OS"
          : "The Daiky Mix — Trung tâm Dự án & Studio Viral";

  return tpl
    .evaluate()
    .setTitle(tpl.pageTitle)
    .addMetaTag("viewport", "width=device-width, initial-scale=1")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const req = JSON.parse(raw);
    const result = handleApiAction(req);
    return jsonResponse_({ ok: true, data: result });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getAssetsChunkJson(partIndex) {
  try {
    const raw = HtmlService.createHtmlOutputFromFile("Assets" + Number(partIndex || 1)).getContent();
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return raw.slice(start, end + 1);
    }
    return "{}";
  } catch (e) {
    return "{}";
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* =====================================================
   3. UNIFIED API DISPATCHER (Dùng chung cho google.script.run & doPost)
===================================================== */

function handleApiAction(req) {
  const action = String((req && req.action) || "").trim();
  const payload = (req && req.payload) || {};

  switch (action) {
    case "getStorefrontCatalog":
      return getStorefrontCatalog_();
    case "createStoreOrder":
      return createStoreOrder_(payload);
    case "lookupStoreOrder":
      return lookupStoreOrder_(payload.orderCode, payload.phone);
    case "trackStoreEvent":
      return trackStoreEvent_(payload);
    case "reconcileOrderPayment":
      return reconcileOrderPayment_(payload);
    case "getFullShopState":
      return getFullShopState();
    case "saveProduct":
      return saveProduct(payload);
    case "deleteProduct":
      return deleteProduct(payload.id || payload);
    case "createStockTransaction":
      return createStockTransaction(payload);
    case "saveOrder":
      return saveOrder(payload);
    case "updateOrderStatus":
      return updateOrderStatus(payload.id, payload.status, payload);
    case "deleteOrder":
      return deleteOrder(payload.id || payload);
    case "saveFinance":
      return saveFinance(payload);
    case "deleteFinance":
      return deleteFinance(payload.id || payload);
    case "importBlueprint":
      return importBlueprint_(payload);
    case "syncProductsUpsert":
      return syncProductsUpsert_(payload);
    case "saveRoadmap":
      return saveRoadmapState(payload);
    case "saveSetting":
      return saveSetting(payload.key, payload.value);
    case "getWorkspaceSnapshot":
      return getWorkspaceSnapshot();
    case "saveWorkspaceSnapshot":
      return saveWorkspaceSnapshot(payload);
    case "getGrowthOsSnapshot":
      return getGrowthOsSnapshot();
    case "saveGrowthOsSnapshot":
      return saveGrowthOsSnapshot(payload);
    case "aiSuggestGrowthIce":
    case "suggest_ice":
      return aiSuggestGrowthIce(payload);
    case "aiGenerateBottleneckPlaybook":
    case "action_playbook":
      return aiGenerateBottleneckPlaybook(payload);
    default:
      throw new Error("Không hỗ trợ action: " + action);
  }
}

/* =====================================================
   4. DATABASE HELPERS
===================================================== */

function db_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty("DATABASE_ID");
  if (!id) {
    setupDatabase();
    id = props.getProperty("DATABASE_ID");
  }
  try {
    return SpreadsheetApp.openById(id);
  } catch (e) {
    setupDatabase();
    return SpreadsheetApp.openById(props.getProperty("DATABASE_ID"));
  }
}

function sheet_(name) {
  let sheet = db_().getSheetByName(name);
  if (!sheet) {
    setupDatabase();
    sheet = db_().getSheetByName(name);
  }
  if (!sheet) throw new Error("Không tìm thấy sheet: " + name);
  return sheet;
}

function id_() {
  return Utilities.getUuid();
}

function now_() {
  return Utilities.formatDate(new Date(), APP.TIMEZONE, "yyyy-MM-dd HH:mm:ss");
}

function rows_(name) {
  const headers = APP.SHEETS[name];
  const sheet = sheet_(name);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values
    .filter(row => row.some(v => v !== "" && v !== null))
    .map(row => {
      const obj = {};
      headers.forEach((header, i) => {
        const value = row[i];
        obj[header] = value instanceof Date
          ? Utilities.formatDate(value, APP.TIMEZONE, "yyyy-MM-dd HH:mm:ss")
          : value;
      });
      return obj;
    });
}

function insert_(name, record) {
  const headers = APP.SHEETS[name];
  const sheet = sheet_(name);
  const row = headers.map(header => (record[header] !== undefined ? record[header] : ""));
  sheet.appendRow(row);

  const rowIndex = sheet.getLastRow();
  const range = sheet.getRange(rowIndex, 1, 1, headers.length);
  range
    .setFontSize(10)
    .setVerticalAlignment("middle")
    .setBackground(rowIndex % 2 === 0 ? "#F8FAFC" : "#FFFFFF");

  const moneyFields = ["cost_price", "selling_price", "total_amount", "unit_price", "unit_cost", "line_total", "amount"];
  const quantityFields = ["quantity", "min_stock"];

  headers.forEach((header, index) => {
    if (moneyFields.includes(header)) {
      sheet.getRange(rowIndex, index + 1).setNumberFormat('#,##0 "₫"');
    }
    if (quantityFields.includes(header)) {
      sheet.getRange(rowIndex, index + 1).setNumberFormat("#,##0.##");
    }
  });

  return record;
}

function updateCell_(sheetName, recordId, fieldName, value) {
  const headers = APP.SHEETS[sheetName];
  if (!headers) throw new Error("Sheet không được hỗ trợ: " + sheetName);

  const idCol = headers.indexOf("id");
  const fieldCol = headers.indexOf(fieldName);
  if (idCol < 0 || fieldCol < 0) throw new Error("Không tìm thấy cột: " + fieldName);

  const sheet = sheet_(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Không tìm thấy bản ghi cần cập nhật.");

  const ids = sheet.getRange(2, idCol + 1, lastRow - 1, 1).getDisplayValues();
  const offset = ids.findIndex(row => String(row[0]) === String(recordId));
  if (offset < 0) throw new Error("Không tìm thấy bản ghi cần cập nhật.");

  sheet.getRange(offset + 2, fieldCol + 1).setValue(value);
  return true;
}

function deleteRowsWhere_(sheetName, fieldName, matchValue) {
  const headers = APP.SHEETS[sheetName];
  const colIdx = headers.indexOf(fieldName);
  if (colIdx < 0) return 0;

  const sheet = sheet_(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;

  const vals = sheet.getRange(2, colIdx + 1, lastRow - 1, 1).getDisplayValues();
  let deleted = 0;
  for (let i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]) === String(matchValue)) {
      sheet.deleteRow(i + 2);
      deleted++;
    }
  }
  return deleted;
}

function auditSafe_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function isDeleted_(product) {
  return product.is_deleted === true ||
    String(product.is_deleted).toLowerCase() === "true" ||
    product.status === "deleted";
}

function activeProducts_() {
  return rows_("Products").filter(p => !isDeleted_(p));
}

function number_(value, label, allowZero) {
  const zeroOk = allowZero !== false;
  if (value === null || value === undefined || String(value).trim() === "") {
    if (zeroOk) return 0;
    throw new Error(label + " phải lớn hơn 0.");
  }
  const normalized = typeof value === "number"
    ? value
    : Number(String(value).trim().replace(/,/g, ""));
  if (!Number.isFinite(normalized)) throw new Error(label + " phải là số hợp lệ.");
  if (normalized < 0) throw new Error(label + " không được là số âm.");
  if (!zeroOk && normalized <= 0) throw new Error(label + " phải lớn hơn 0.");
  return normalized;
}

/* =====================================================
   5. PRODUCTS & INVENTORY
===================================================== */

function generateNextSku_(products) {
  let max = 0;
  products.forEach(p => {
    const match = String(p.sku || "").trim().match(/^SKU(\d+)$/i);
    if (match) max = Math.max(max, parseInt(match[1], 10));
  });
  return "SKU" + (max + 1);
}

function getStockMap_() {
  const inventory = rows_("Inventory");
  const result = {};
  inventory.forEach(r => {
    const sku = String(r.sku);
    const quantity = Number(r.quantity || 0);
    if (!result[sku]) result[sku] = 0;
    if (r.type === "IN" || r.type === "ADJUST_IN") {
      result[sku] += quantity;
    } else if (r.type === "OUT" || r.type === "ADJUST_OUT") {
      result[sku] -= quantity;
    }
  });
  return result;
}

function parseJsonSafe_(raw, fallback) {
  if (!raw) return fallback;
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

function appendAuditLog_(actor, action, entity, result, detail) {
  try {
    insert_("AuditLogs", {
      id: id_(),
      actor: String(actor || "System").slice(0, 80),
      action: String(action || "ACTION").slice(0, 80),
      entity: String(entity || "").slice(0, 120),
      timestamp: now_(),
      result: result === "error" || result === "warning" ? result : "success",
      detail: String(detail || "").slice(0, 400)
    });
  } catch (e) {
    // Keep primary transaction resilient if audit sheet is unavailable
  }
}

function getReservedQtyMap_() {
  const rows = rows_("Reservations");
  const nowMs = Date.now();
  const map = {};
  rows.forEach(r => {
    if (String(r.status) !== "active") return;
    const expMs = r.expires_at ? Date.parse(String(r.expires_at)) : 0;
    if (expMs && expMs < nowMs) return;
    const sku = String(r.sku || "").trim().toUpperCase();
    if (!sku) return;
    map[sku] = (map[sku] || 0) + Number(r.quantity || 0);
  });
  return map;
}

function getProducts() {
  const products = activeProducts_();
  const stockMap = getStockMap_();
  const reservedMap = getReservedQtyMap_();
  return products.map(p => {
    const sku = String(p.sku);
    const upper = sku.toUpperCase();
    const pub = String(p.publish_status || "").trim();
    const dropship = p.dropship_mode === true || String(p.dropship_mode).toLowerCase() === "true";
    return {
      id: String(p.id),
      sku,
      name: String(p.name || ""),
      category: String(p.category || ""),
      supplier: String(p.supplier || ""),
      cost_price: Number(p.cost_price || 0),
      selling_price: Number(p.selling_price || 0),
      min_stock: Number(p.min_stock || 0),
      stock: Number(stockMap[sku] || 0),
      reserved_stock: Number(reservedMap[upper] || 0),
      publishStatus: pub || "published",
      description: String(p.description || ""),
      image: String(p.image || ""),
      dimensions: String(p.dimensions || ""),
      highlights: parseJsonSafe_(p.highlights_json, []),
      variants: parseJsonSafe_(p.variants_json, []),
      dropshipMode: dropship
    };
  });
}

function saveProduct(data) {
  return auditSafe_(() => {
    if (!data || !String(data.name || "").trim()) {
      throw new Error("Tên sản phẩm là bắt buộc.");
    }

    const products = rows_("Products");
    const name = String(data.name).trim();
    const cost = number_(data.cost_price, "Giá vốn");
    const price = number_(data.selling_price, "Giá bán");
    const minStock = number_(data.min_stock || 0, "Tồn tối thiểu");

    const requestedSku = String(data.sku || "").trim().toUpperCase();
    const existingById = data.id
      ? products.find(p => String(p.id) === String(data.id) && !isDeleted_(p))
      : null;
    const existingBySku = !existingById && requestedSku
      ? products.find(p => String(p.sku || "").trim().toUpperCase() === requestedSku && !isDeleted_(p))
      : null;
    const existing = existingById || existingBySku;

    const pubStatus = String(data.publishStatus || data.publish_status || "").trim();
    const highlightsJson = Array.isArray(data.highlights) ? JSON.stringify(data.highlights) : undefined;
    const variantsJson = Array.isArray(data.variants) ? JSON.stringify(data.variants) : undefined;

    if (existing) {
      updateCell_("Products", existing.id, "name", name);
      updateCell_("Products", existing.id, "category", data.category || "");
      updateCell_("Products", existing.id, "supplier", data.supplier || "");
      updateCell_("Products", existing.id, "cost_price", cost);
      updateCell_("Products", existing.id, "selling_price", price);
      updateCell_("Products", existing.id, "min_stock", minStock);
      if (pubStatus) updateCell_("Products", existing.id, "publish_status", pubStatus);
      if (data.description !== undefined) updateCell_("Products", existing.id, "description", String(data.description || ""));
      if (data.image !== undefined) updateCell_("Products", existing.id, "image", String(data.image || ""));
      if (data.dimensions !== undefined) updateCell_("Products", existing.id, "dimensions", String(data.dimensions || ""));
      if (highlightsJson !== undefined) updateCell_("Products", existing.id, "highlights_json", highlightsJson);
      if (variantsJson !== undefined) updateCell_("Products", existing.id, "variants_json", variantsJson);
      if (data.dropshipMode !== undefined) updateCell_("Products", existing.id, "dropship_mode", Boolean(data.dropshipMode));
      updateCell_("Products", existing.id, "updated_at", now_());
      appendAuditLog_("ShopManager", "UPDATE_PRODUCT", existing.sku, "success", name);
      return { id: existing.id, sku: existing.sku, message: "Đã cập nhật sản phẩm." };
    }

    let sku = requestedSku || generateNextSku_(products);
    if (sku.length > 50 || !/^[A-Z0-9][A-Z0-9._-]{0,49}$/.test(sku)) {
      throw new Error("SKU không hợp lệ.");
    }

    const openingStock = number_(
      data.opening_stock !== undefined ? data.opening_stock : (data.stock || 0),
      "Tồn đầu kỳ"
    );
    const record = {
      id: data.id ? String(data.id) : id_(),
      sku,
      name,
      category: data.category || "",
      supplier: data.supplier || "",
      cost_price: cost,
      selling_price: price,
      min_stock: minStock,
      status: "active",
      created_at: now_(),
      updated_at: now_(),
      is_deleted: false,
      publish_status: pubStatus || "published",
      description: String(data.description || ""),
      image: String(data.image || ""),
      dimensions: String(data.dimensions || ""),
      highlights_json: highlightsJson || "[]",
      variants_json: variantsJson || "[]",
      dropship_mode: Boolean(data.dropshipMode)
    };

    insert_("Products", record);

    if (openingStock > 0) {
      stockTransaction_({
        sku,
        type: "IN",
        quantity: openingStock,
        reference: "OPENING",
        note: "Tồn kho ban đầu"
      });
    }

    appendAuditLog_("ShopManager", "CREATE_PRODUCT", sku, "success", name);
    return { id: record.id, sku, message: "Đã tạo sản phẩm " + sku };
  });
}

function deleteProduct(id) {
  return auditSafe_(() => {
    if (!id) throw new Error("Thiếu mã sản phẩm.");
    const product = rows_("Products").find(p => String(p.id) === String(id));
    if (!product || isDeleted_(product)) {
      return { success: true };
    }
    updateCell_("Products", product.id, "is_deleted", true);
    updateCell_("Products", product.id, "status", "inactive");
    updateCell_("Products", product.id, "updated_at", now_());
    return { success: true };
  });
}

function stockTransaction_(data) {
  const sku = String(data.sku || "").trim();
  const type = String(data.type || "").toUpperCase();
  const quantity = number_(data.quantity, "Số lượng", false);

  if (!["IN", "OUT", "ADJUST_IN", "ADJUST_OUT"].includes(type)) {
    throw new Error("Loại giao dịch kho không hợp lệ.");
  }

  const product = activeProducts_().find(p => String(p.sku) === sku);
  if (!product) throw new Error("Không tìm thấy SKU đang hoạt động: " + sku);

  const inventory = rows_("Inventory");
  let current = 0;
  inventory.forEach(r => {
    if (String(r.sku) === sku) {
      const q = Number(r.quantity || 0);
      if (r.type === "IN" || r.type === "ADJUST_IN") current += q;
      else if (r.type === "OUT" || r.type === "ADJUST_OUT") current -= q;
    }
  });

  const isOut = type === "OUT" || type === "ADJUST_OUT";
  if (isOut && quantity > current) {
    throw new Error("Tồn kho không đủ.");
  }

  const record = {
    id: id_(),
    sku,
    type,
    quantity,
    reference: data.reference || "",
    note: data.note || "",
    created_at: now_()
  };

  insert_("Inventory", record);
  return { ...record, new_stock: current + (isOut ? -quantity : quantity) };
}

function createStockTransaction(data) {
  return auditSafe_(() => stockTransaction_(data));
}

/* =====================================================
   6. ORDERS
===================================================== */

function saveOrder(data) {
  return auditSafe_(() => {
    if (!data || !data.order_code) {
      throw new Error("Mã đơn là bắt buộc.");
    }

    const orderCode = String(data.order_code).trim();
    const orders = rows_("Orders");
    const products = activeProducts_();
    const items = Array.isArray(data.items) && data.items.length > 0
      ? data.items
      : [{ sku: data.sku, quantity: data.quantity || 1, unit_price: data.unit_price || 0 }];

    let total = 0;
    const prepared = items.map(item => {
      const product = products.find(p => String(p.sku) === String(item.sku));
      const qty = number_(item.quantity || 1, "Số lượng", false);
      const price = number_(item.unit_price || (product ? product.selling_price : 0), "Giá bán");
      const cost = product ? Number(product.cost_price || 0) : 0;
      const lineTotal = qty * price;
      total += lineTotal;
      return {
        id: id_(),
        sku: String(item.sku || ""),
        product_name: product ? String(product.name) : String(data.product_name || item.sku || ""),
        quantity: qty,
        unit_price: price,
        unit_cost: cost,
        line_total: lineTotal
      };
    });

    const existing = (data.id && orders.find(o => String(o.id) === String(data.id))) ||
      orders.find(o => String(o.order_code) === orderCode);

    if (existing) {
      updateCell_("Orders", existing.id, "order_code", orderCode);
      updateCell_("Orders", existing.id, "order_date", data.order_date || existing.order_date);
      updateCell_("Orders", existing.id, "customer", data.customer || "");
      if (data.status) updateCell_("Orders", existing.id, "status", data.status);
      updateCell_("Orders", existing.id, "total_amount", total);
      if (data.note !== undefined) updateCell_("Orders", existing.id, "note", data.note || "");
      if (data.channel) updateCell_("Orders", existing.id, "channel", data.channel);
      if (data.payment_status) updateCell_("Orders", existing.id, "payment_status", data.payment_status);
      if (data.carrier !== undefined) updateCell_("Orders", existing.id, "carrier", data.carrier || "");
      if (data.tracking_no !== undefined) updateCell_("Orders", existing.id, "tracking_no", data.tracking_no || "");
      updateCell_("Orders", existing.id, "updated_at", now_());

      deleteRowsWhere_("OrderItems", "order_id", existing.id);
      prepared.forEach(it => {
        it.order_id = existing.id;
        insert_("OrderItems", it);
      });
      return { id: existing.id, order_code: orderCode };
    }

    const orderId = data.id ? String(data.id) : id_();
    const order = {
      id: orderId,
      order_code: orderCode,
      order_date: data.order_date || now_().slice(0, 10),
      customer: data.customer || "",
      status: data.status || "new",
      total_amount: total,
      note: data.note || "",
      created_at: now_(),
      channel: data.channel || "Direct",
      phone: data.phone || "",
      address: data.address || "",
      province: data.province || "",
      ward: data.ward || "",
      payment_method: data.payment_method || "COD",
      payment_status: data.payment_status || "unpaid",
      fulfillment_status: data.fulfillment_status || "pending",
      carrier: data.carrier || "",
      tracking_no: data.tracking_no || "",
      idempotency_key: data.idempotency_key || "",
      subtotal: Number(data.subtotal || total),
      shipping_fee: Number(data.shipping_fee || 0),
      status_history_json: JSON.stringify([{ status: data.status || "new", at: now_(), actor: "ShopManager" }]),
      updated_at: now_()
    };

    insert_("Orders", order);
    prepared.forEach(it => {
      it.order_id = orderId;
      insert_("OrderItems", it);
    });
    return order;
  });
}

function updateOrderStatus(orderId, status, extra) {
  const allowed = [
    "new", "confirmed", "design", "production",
    "received", "packing", "processing", "ready_to_ship",
    "shipped", "shipping", "delivered", "completed",
    "rejected", "delivery_failed", "return_requested",
    "refund_pending", "refunded", "cancelled", "returned"
  ];
  if (!allowed.includes(status)) throw new Error("Trạng thái không hợp lệ.");

  return auditSafe_(() => {
    const orders = rows_("Orders");
    const ord = orders.find(o => String(o.id) === String(orderId) || String(o.order_code) === String(orderId));
    if (!ord) throw new Error("Không tìm thấy đơn hàng.");

    const opt = extra || {};
    updateCell_("Orders", ord.id, "status", status);
    updateCell_("Orders", ord.id, "updated_at", now_());
    if (opt.carrier !== undefined) updateCell_("Orders", ord.id, "carrier", String(opt.carrier || ""));
    if (opt.tracking_no !== undefined) updateCell_("Orders", ord.id, "tracking_no", String(opt.tracking_no || ""));
    if (opt.payment_status) updateCell_("Orders", ord.id, "payment_status", String(opt.payment_status));

    const history = parseJsonSafe_(ord.status_history_json, []);
    history.push({ status: status, at: now_(), actor: String(opt.actor || "ShopManager"), note: String(opt.note || "") });
    updateCell_("Orders", ord.id, "status_history_json", JSON.stringify(history));

    // Handle reservation release/commit & physical stock movement cleanly
    const resRows = rows_("Reservations").filter(r => String(r.order_code) === String(ord.order_code) && String(r.status) === "active");
    if (["cancelled", "rejected", "returned", "refunded"].includes(status)) {
      resRows.forEach(r => updateCell_("Reservations", r.id, "status", "released"));
    } else if (["shipped", "shipping", "delivered", "completed"].includes(status) && resRows.length > 0) {
      resRows.forEach(r => {
        updateCell_("Reservations", r.id, "status", "committed");
        try {
          stockTransaction_({
            sku: r.sku,
            type: "OUT",
            quantity: r.quantity,
            reference: ord.order_code,
            note: "Xuất kho tự động khi giao đơn " + ord.order_code
          });
        } catch (e) {
          // Physical stock may already be deducted manually
        }
      });
    }

    appendAuditLog_(opt.actor || "ShopManager", "ORDER_STATUS_CHANGE", ord.order_code, "success", status);
    return { success: true };
  });
}

function deleteOrder(orderId) {
  return auditSafe_(() => {
    if (!orderId) return { success: true };
    deleteRowsWhere_("OrderItems", "order_id", orderId);
    deleteRowsWhere_("Orders", "id", orderId);
    return { success: true };
  });
}

/* =====================================================
   7. FINANCE
===================================================== */

function saveFinance(data) {
  return auditSafe_(() => {
    const type = String(data.type || "").toUpperCase();
    if (!["INCOME", "EXPENSE"].includes(type)) {
      throw new Error("Loại giao dịch không hợp lệ.");
    }

    const amount = number_(data.amount, "Số tiền", false);
    const finance = rows_("Finance");
    const existing = data.id ? finance.find(f => String(f.id) === String(data.id)) : null;

    if (existing) {
      updateCell_("Finance", existing.id, "type", type);
      updateCell_("Finance", existing.id, "category", data.category || "Khác");
      updateCell_("Finance", existing.id, "amount", amount);
      updateCell_("Finance", existing.id, "transaction_date", data.transaction_date || now_().slice(0, 10));
      updateCell_("Finance", existing.id, "note", data.note || "");
      return { id: existing.id };
    }

    const record = {
      id: data.id ? String(data.id) : id_(),
      type,
      category: data.category || "Khác",
      amount,
      transaction_date: data.transaction_date || now_().slice(0, 10),
      reference: data.reference || "",
      note: data.note || "",
      created_at: now_()
    };

    insert_("Finance", record);
    return record;
  });
}

function deleteFinance(id) {
  return auditSafe_(() => {
    if (!id) return { success: true };
    deleteRowsWhere_("Finance", "id", id);
    return { success: true };
  });
}

/* =====================================================
   8. BLUEPRINT IMPORT & FULL STATE HYDRATION
===================================================== */

function importBlueprint_(payload) {
  const products = Array.isArray(payload.products) ? payload.products : [];
  const financeList = Array.isArray(payload.finance) ? payload.finance : [];

  const existingSkus = new Set(
    activeProducts_().map(p => String(p.sku || "").trim().toUpperCase())
  );
  const existingFinIds = new Set(rows_("Finance").map(f => String(f.id)));

  let addedProducts = 0;
  products.forEach(p => {
    const sku = String(p.sku || "").trim().toUpperCase();
    if (sku && !existingSkus.has(sku)) {
      saveProduct(p);
      existingSkus.add(sku);
      addedProducts++;
    }
  });

  let addedFinance = 0;
  financeList.forEach(f => {
    if (f.id && !existingFinIds.has(String(f.id))) {
      saveFinance(f);
      existingFinIds.add(String(f.id));
      addedFinance++;
    }
  });

  return { addedProducts, addedFinance };
}

function getCanonicalCatalogSeed_() {
  return [
    {
      sku: "TDM-CUBE-12-PRO",
      name: "Đèn Ngủ Tiểu Cảnh Rêu LumiCube Pro 12cm (Full Giftbox)",
      category: "Đèn tiểu cảnh cao cấp",
      supplier: "1688 + Xưởng Mộc CNC VN",
      cost_price: 230000,
      selling_price: 449000,
      min_stock: 5,
      opening_stock: 15,
      publishStatus: "published",
      dimensions: "12×12×12cm",
      image: "/src/assets/images/daiky_moss_cube_design_1795877900668.jpg",
      description: "Phiên bản LumiCube Pro 12cm nắp gỗ óc chó LED âm 3000K + dimmer chỉnh sáng, bảng đồng khắc tên & hộp cứng Midnight Navy.",
      highlights: [
        "Nắp gỗ óc chó LED âm 3000K + dimmer chỉnh sáng qua cổng USB.",
        "Tặng kèm khắc tên laser miễn phí trên thẻ đồng vàng.",
        "Hộp cứng Midnight Navy + khay xốp EPE CNC + túi kem quai dệt + 2 thiệp."
      ],
      variants: [
        { id: "v-bday", label: "Option A · Hộp Navy · Chủ đề Sinh nhật", priceDelta: 0 },
        { id: "v-healing", label: "Option A · Hộp Navy · Chủ đề Desk Healing", priceDelta: 0 },
        { id: "v-couple", label: "Option A · Hộp Navy · Couple Kỷ niệm (2 Gấu)", priceDelta: 20000 }
      ],
      dropshipMode: false
    },
    {
      sku: "TDM-CUBE-10",
      name: "Đèn Ngủ Tiểu Cảnh Rêu LumiCube Standard 10cm",
      category: "Đèn tiểu cảnh lắp sẵn",
      supplier: "1688 + Xưởng Mộc VN",
      cost_price: 165000,
      selling_price: 339000,
      min_stock: 8,
      opening_stock: 20,
      publishStatus: "published",
      dimensions: "10×10×10cm",
      image: "/src/assets/images/daiky_closeup_details_1795877900827.jpg",
      description: "Mẫu LumiCube Standard 10cm nhỏ gọn đặt bàn làm việc, rêu bảo tồn thật xanh 3-5 năm kèm ánh sáng vàng 3000K.",
      highlights: [
        "Rêu bảo tồn tự nhiên không cần ánh nắng hay tưới nước.",
        "Đóng gói chống sốc 2 lớp (Hộp Navy EPE CNC hoặc Kraft Window).",
        "Sẵn sàng đi tặng với bộ thiệp & túi quà chuẩn THE DAIKY MIX."
      ],
      variants: [
        { id: "v-std-bday", label: "Option A · Hộp Navy (Gấu Sinh nhật)", priceDelta: 0 },
        { id: "v-std-astro", label: "Option A · Hộp Navy (Phi hành gia)", priceDelta: 10000 },
        { id: "v-std-kraft", label: "Option B · Hộp Kraft Window + Nơ Navy", priceDelta: -15000 }
      ],
      dropshipMode: false
    },
    {
      sku: "TDM-DIY-KIT",
      name: "Bộ Kit Tự Làm Tiểu Cảnh Rêu LumiCube DIY 10cm",
      category: "Bộ Kit DIY Quà tặng",
      supplier: "1688 + Xưởng Mộc VN",
      cost_price: 135000,
      selling_price: 269000,
      min_stock: 10,
      opening_stock: 15,
      publishStatus: "published",
      dimensions: "10×10×10cm",
      image: "/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg",
      description: "Trọn bộ tự tay decor món quà ý nghĩa trong 15 phút: bể kính 10cm, nắp gỗ LED USB, rêu bảo tồn, sỏi, lũa & nhíp gắp.",
      highlights: [
        "Đầy đủ phụ kiện, keo trung tính an toàn không làm mờ kính.",
        "Kèm video QR hướng dẫn bố cục từng bước cực dễ làm.",
        "Hỗ trợ đóng gói Option A Hộp Navy hoặc Option B Kraft Window."
      ],
      variants: [
        { id: "v-diy-bear", label: "Option A · Bộ Kit + Charm Gấu Resin", priceDelta: 0 },
        { id: "v-diy-cat", label: "Option A · Bộ Kit + Charm Mèo Đọc Sách", priceDelta: 0 },
        { id: "v-diy-kraft", label: "Option B · Kraft Window + Nơ Navy (Workshop)", priceDelta: -10000 }
      ],
      dropshipMode: true
    },
    {
      sku: "TDM-AROMA-CRYSTAL",
      name: "Đèn Khuếch Tán Tinh Dầu Đá Thạch Anh & Muối Hồng LumiAroma",
      category: "Đèn Tinh Dầu & Pha Lê",
      supplier: "1688 Turnkey + NCC Tinh dầu & Bao bì VN",
      cost_price: 168000,
      selling_price: 399000,
      min_stock: 8,
      opening_stock: 20,
      publishStatus: "published",
      dimensions: "11×11×13.5cm",
      image: "/src/assets/images/aroma_crystal_hero_1796274013009.jpg",
      description: "Cốc thủy tinh borosilicate chứa đá thạch anh & muối hồng tự nhiên trên đế gỗ LED 3000K, kèm chai tinh dầu 30ml MSDS.",
      highlights: [
        "Chai tinh dầu thiên nhiên 30ml (Trà Trắng / Tuyết Tùng) có kiểm định MSDS.",
        "Không khói, không lửa, an toàn đặt đầu giường & cạnh laptop làm việc.",
        "Hộp Navy khay EPE CNC tách khoang đá & chai 30ml hoặc Option B Kraft Window."
      ],
      variants: [
        { id: "v-aroma-whitetea", label: "Option A · Hộp Navy · Tinh dầu Trà Trắng 30ml", priceDelta: 0 },
        { id: "v-aroma-cedar", label: "Option A · Hộp Navy · Tinh dầu Gỗ Tuyết Tùng 30ml", priceDelta: 0 },
        { id: "v-aroma-kraft", label: "Option B · Kraft Window + Nơ Navy", priceDelta: -15000 }
      ],
      dropshipMode: false
    },
    {
      sku: "TDM-SANDFLOW-LAMP",
      name: "Đèn Tranh Cát Thủy Tinh Chuyển Động 3D LumiSand Zen",
      category: "Đèn Decor Chuyển Động",
      supplier: "1688 Turnkey + Xưởng Bao bì VN",
      cost_price: 195000,
      selling_price: 429000,
      min_stock: 6,
      opening_stock: 15,
      publishStatus: "published",
      dimensions: "Ø 18cm · Đế 19×5.5×4.5cm",
      image: "/src/assets/images/sandflow_daiky_hero_1796403489059.jpg",
      description: "Tranh cát 3D borosilicate Ø18cm xoay 360° tạo dòng chảy núi cát Navy–Gold trên đế gỗ óc chó LED 3000K.",
      highlights: [
        "Kính cường lực 2 lớp trong suốt kèm ống chỉnh bọt khí chuẩn xưởng.",
        "Chân đế gỗ óc chó LED 3000K dịu mắt, gắn bảng đồng khắc tên THE DAIKY MIX.",
        "Hộp Navy khay xốp CNC phẳng 25mm chống vỡ tuyệt đối."
      ],
      variants: [
        { id: "v-sand-navy-gold", label: "Option A · Hộp Navy · Cát Navy & Vàng Champagne", priceDelta: 0 },
        { id: "v-sand-gold", label: "Option A · Hộp Navy · Cát Sa Mạc Vàng Ấm", priceDelta: 0 },
        { id: "v-sand-kraft", label: "Option B · Kraft Window + Nơ Navy", priceDelta: -15000 }
      ],
      dropshipMode: false
    },
    {
      sku: "REF-CRYSTAL-B2B",
      name: "Đèn Khối Pha Lê Khắc Laser 3D Kèm Ống Cắm Bút Gỗ B2B",
      category: "Quà Tặng K9 & B2B",
      supplier: "Xưởng 1688 Phố Giang + Laser & Bao bì VN",
      cost_price: 245000,
      selling_price: 489000,
      min_stock: 10,
      opening_stock: 20,
      publishStatus: "published",
      dimensions: "Đế 21×7×11cm · Khối K9 10×6×6cm",
      image: "/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg",
      description: "Khối pha lê K9 10×6×6cm khắc laser 3D nội khối đặt trên đế gỗ óc chó 21×7×11cm tích hợp ống cắm bút cảm ứng chạm.",
      highlights: [
        "Khắc laser 3D vĩnh viễn bên trong lòng khối pha lê K9 siêu trong.",
        "Đế gỗ liền ống cắm bút + nút chạm cảm ứng, hỗ trợ khắc logo doanh nghiệp từ 10 bộ.",
        "Hộp cứng Navy khay EPE CNC 25mm tách riêng 2 khoang pha lê & đế gỗ."
      ],
      variants: [
        { id: "v-k9-galaxy", label: "Option A · Hộp Navy · Khối K9 Dải Ngân Hà", priceDelta: 0 },
        { id: "v-k9-lotus", label: "Option A · Hộp Navy · Khối K9 Hoa Sen Phong Thủy", priceDelta: 0 },
        { id: "v-k9-b2b", label: "Option A · Khắc Logo Doanh Nghiệp Riêng (B2B)", priceDelta: 30000 }
      ],
      dropshipMode: false
    }
  ];
}

function seedCanonicalCatalog_() {
  const existing = activeProducts_();
  const bySku = {};
  existing.forEach(function (p) {
    bySku[String(p.sku || "").trim().toUpperCase()] = p;
  });
  const brokenTokens = [
    "sandflow_lamp_hero_1796274011919",
    "sandflow_lamp_hero_1796274013819",
    "ref_crystal_led_ball_1796273986431",
    "IMG_5286_883dc7d8",
    "crystal_b2b_hero.jpg"
  ];
  const canonical = getCanonicalCatalogSeed_();
  let updatedCount = 0;
  canonical.forEach(function (item) {
    const cur = bySku[item.sku.toUpperCase()];
    if (!cur) {
      saveProduct(item);
      updatedCount++;
      return;
    }
    const imgStr = String(cur.image || "");
    const brokenImg = !imgStr || brokenTokens.some(function (t) { return imgStr.indexOf(t) >= 0; });
    const legacyCrystal = item.sku === "REF-CRYSTAL-B2B" && (String(cur.name || "").indexOf("Quả Cầu") >= 0 || Number(cur.cost_price) === 148000);
    if (brokenImg || legacyCrystal) {
      saveProduct({
        id: cur.id,
        sku: item.sku,
        name: legacyCrystal ? item.name : cur.name,
        category: legacyCrystal ? item.category : cur.category,
        supplier: legacyCrystal ? item.supplier : cur.supplier,
        cost_price: legacyCrystal ? item.cost_price : cur.cost_price,
        selling_price: legacyCrystal ? item.selling_price : cur.selling_price,
        min_stock: cur.min_stock || item.min_stock,
        publishStatus: String(cur.publish_status || item.publishStatus),
        dimensions: item.dimensions,
        image: brokenImg ? item.image : cur.image,
        description: legacyCrystal ? item.description : (cur.description || item.description),
        highlights: item.highlights,
        variants: item.variants,
        dropshipMode: item.dropshipMode
      });
      updatedCount++;
    }
  });
  return { seededOrRepaired: updatedCount };
}

function syncProductsUpsert_(payload) {
  const list = Array.isArray(payload) ? payload : (Array.isArray(payload && payload.products) ? payload.products : []);
  let synced = 0;
  list.forEach(function (item) {
    if (!item || !String(item.sku || "").trim() || !String(item.name || "").trim()) return;
    saveProduct(item);
    synced++;
  });
  appendAuditLog_("SystemSync", "SYNC_PRODUCTS_UPSERT", synced + " SKUs", "success", "Upsert danh mục đồng bộ đa Web");
  return { ok: true, synced: synced };
}

function syncWorkspaceProductsToShopSheet_(snapshotObj) {
  if (!snapshotObj || !Array.isArray(snapshotObj.products)) return 0;
  let synced = 0;
  snapshotObj.products.forEach(function (p) {
    if (!p || !String(p.sku || "").trim() || !String(p.name || "").trim()) return;
    const bomItems = Array.isArray(p.bomItems) ? p.bomItems : [];
    const fc = p.financeConfig || {};
    const bomSum = bomItems.reduce(function (s, b) { return s + Number((b && b.cost) || 0); }, 0);
    const laborDeduct = fc.selfAssemble && bomItems.length > 0 ? Number((bomItems[bomItems.length - 1] && bomItems[bomItems.length - 1].cost) || 0) : 0;
    const effectiveBom = bomItems.length > 0 ? Math.max(0, bomSum - laborDeduct) : Number(p.costPrice || 0);
    const totalCogs = effectiveBom + Number(fc.packagingExtraVnd || 0) + Number(fc.shippingSubsidyVnd || 0);
    const pubStatus = p.status === "active" ? "published" : (p.status === "discontinued" ? "discontinued" : "hidden");
    const desc = (Array.isArray(p.highlights) && p.highlights.length > 0)
      ? p.highlights.join(" · ")
      : ((p.productDna && p.productDna.usp) || "");

    saveProduct({
      sku: String(p.sku).trim().toUpperCase(),
      name: String(p.name).trim(),
      category: String(p.category || "Đèn tiểu cảnh"),
      supplier: String(p.supplierSummary || "1688 + VN"),
      cost_price: totalCogs,
      selling_price: Number(p.sellingPrice || 0),
      min_stock: Number(p.minStock || 5),
      opening_stock: Number(p.initialStock || 10),
      publishStatus: pubStatus,
      dimensions: String(p.dimensions || ""),
      image: String(p.coverImage || ""),
      description: String(desc),
      highlights: Array.isArray(p.highlights) ? p.highlights : []
    });
    synced++;
  });
  return synced;
}

function getFullShopState() {
  const products = getProducts();
  const ordersRaw = rows_("Orders");
  const orderItems = rows_("OrderItems");
  const itemsByOrder = {};

  orderItems.forEach(it => {
    const oid = String(it.order_id);
    if (!itemsByOrder[oid]) itemsByOrder[oid] = [];
    itemsByOrder[oid].push({
      sku: String(it.sku || ""),
      product_name: String(it.product_name || ""),
      quantity: Number(it.quantity || 1),
      unit_price: Number(it.unit_price || 0),
      line_total: Number(it.line_total || 0)
    });
  });

  const orders = ordersRaw
    .map(o => {
      const list = itemsByOrder[String(o.id)] || [];
      const firstItem = list[0] || {};
      return {
        id: String(o.id),
        order_code: String(o.order_code || ""),
        order_date: String(o.order_date || "").slice(0, 10),
        customer: String(o.customer || "Khách lẻ"),
        sku: String(firstItem.sku || ""),
        product_name: list.length > 1 ? firstItem.product_name + " (+" + (list.length - 1) + ")" : String(firstItem.product_name || ""),
        quantity: list.reduce((s, it) => s + Number(it.quantity || 0), 0) || 1,
        unit_price: Number(firstItem.unit_price || 0),
        total_amount: Number(o.total_amount || 0),
        status: String(o.status || "new"),
        channel: String(o.channel || "Direct"),
        phone: String(o.phone || ""),
        address: String(o.address || ""),
        province: String(o.province || ""),
        ward: String(o.ward || ""),
        note: String(o.note || ""),
        payment_method: String(o.payment_method || "COD"),
        payment_status: String(o.payment_status || "unpaid"),
        fulfillment_status: String(o.fulfillment_status || ""),
        carrier: String(o.carrier || ""),
        tracking_no: String(o.tracking_no || ""),
        subtotal: Number(o.subtotal || o.total_amount || 0),
        shipping_fee: Number(o.shipping_fee || 0),
        items: list,
        status_history: parseJsonSafe_(o.status_history_json, []),
        updated_at: String(o.updated_at || o.created_at || "")
      };
    })
    .sort((a, b) => b.order_date.localeCompare(a.order_date));

  const finance = rows_("Finance")
    .map(f => ({
      id: String(f.id),
      type: String(f.type || "INCOME").toUpperCase() === "EXPENSE" ? "EXPENSE" : "INCOME",
      category: String(f.category || "Khác"),
      amount: Number(f.amount || 0),
      transaction_date: String(f.transaction_date || "").slice(0, 10),
      note: String(f.note || "")
    }))
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  const customStickers = {};
  rows_("Settings").forEach(s => {
    const k = String(s.key || "");
    if (k.indexOf("custom_sticker_") === 0 && s.value) {
      const slot = k.slice("custom_sticker_".length);
      if (slot) customStickers[slot] = String(s.value);
    }
  });

  const reservations = rows_("Reservations").slice(-100);
  const auditLogs = rows_("AuditLogs").slice(-150).reverse();
  const analyticsRows = rows_("StoreAnalytics");
  const analyticsMap = {};
  analyticsRows.forEach(r => {
    analyticsMap[String(r.metric)] = Number(r.count || 0);
  });

  return {
    products,
    orders,
    finance,
    customStickers,
    reservations,
    auditLogs,
    storeAnalytics: analyticsMap
  };
}

/* =====================================================
   8B. CUSTOMER STOREFRONT PUBLIC & CHECKOUT SERVICES
   ===================================================== */

function getStorefrontCatalog_() {
  const products = getProducts();
  return products
    .filter(p => String(p.publishStatus || "published") === "published")
    .map(p => {
      const availableQty = Math.max(0, Number(p.stock || 0) - Number(p.reserved_stock || 0));
      const stockStatus = availableQty > Number(p.min_stock || 5)
        ? "in_stock"
        : availableQty > 0
          ? "low_stock"
          : p.dropshipMode
            ? "backorder"
            : "out_of_stock";
      const stockLabel = stockStatus === "in_stock"
        ? "Còn hàng sẵn kho"
        : stockStatus === "low_stock"
          ? "Còn ít hàng tại xưởng"
          : stockStatus === "backorder"
            ? "Còn nhận đơn – xác nhận nguồn hàng"
            : "Tạm hết hàng";
      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category || "Đèn tiểu cảnh & Quà tặng",
        selling_price: Number(p.selling_price || 0),
        publishStatus: "published",
        stockStatus,
        stockLabel,
        availableQty,
        description: p.description || "",
        image: p.image || "",
        gallery: p.image ? [p.image] : [],
        dimensions: p.dimensions || "",
        highlights: Array.isArray(p.highlights) ? p.highlights : [],
        variants: Array.isArray(p.variants) ? p.variants : [],
        dropshipMode: Boolean(p.dropshipMode)
      };
    });
}

function createStoreOrder_(payload) {
  return auditSafe_(() => {
    const req = payload || {};
    const idempotencyKey = String(req.idempotencyKey || "").trim();
    if (!idempotencyKey) throw new Error("Thiếu mã chống trùng đơn (idempotencyKey).");

    const orders = rows_("Orders");
    const duplicate = orders.find(o => String(o.idempotency_key || "") === idempotencyKey);
    if (duplicate) {
      const dupItems = rows_("OrderItems").filter(it => String(it.order_id) === String(duplicate.id));
      return {
        orderCode: duplicate.order_code,
        orderDate: duplicate.order_date,
        status: duplicate.status,
        paymentMethod: duplicate.payment_method || "COD",
        paymentStatus: duplicate.payment_status || "unpaid",
        subtotal: Number(duplicate.subtotal || duplicate.total_amount),
        shippingFee: Number(duplicate.shipping_fee || 0),
        totalAmount: Number(duplicate.total_amount),
        items: dupItems,
        createdAt: duplicate.created_at,
        deduplicated: true
      };
    }

    const customerName = String(req.customerName || "").trim();
    const phoneRaw = String(req.phone || "").replace(/\s+/g, "");
    const address = String(req.address || "").trim();
    const province = String(req.province || "").trim();
    const ward = String(req.ward || "").trim();
    const note = String(req.note || "").trim();
    const paymentMethod = req.paymentMethod === "BANK_TRANSFER" ? "BANK_TRANSFER" : "COD";
    const reqItems = Array.isArray(req.items) ? req.items : [];

    if (customerName.length < 2) throw new Error("Vui lòng nhập họ tên người nhận.");
    if (!/^0\d{8,10}$/.test(phoneRaw)) throw new Error("Số điện thoại không hợp lệ (9–11 chữ số, bắt đầu bằng 0).");
    if (address.length < 5 || !province) throw new Error("Vui lòng nhập đầy đủ địa chỉ và Tỉnh/Thành.");
    if (reqItems.length === 0) throw new Error("Giỏ hàng đang trống.");

    const products = getProducts();
    const prepared = [];
    let subtotal = 0;

    reqItems.forEach(item => {
      const sku = String(item.sku || "").trim().toUpperCase();
      const qty = Math.min(50, Math.max(1, Math.floor(Number(item.quantity || 1))));
      const prod = products.find(p => String(p.sku).toUpperCase() === sku);
      if (!prod) throw new Error("Sản phẩm " + sku + " không tồn tại.");
      if (String(prod.publishStatus || "published") !== "published") {
        throw new Error("Sản phẩm " + prod.name + " hiện không mở bán công khai.");
      }
      const avail = Math.max(0, Number(prod.stock || 0) - Number(prod.reserved_stock || 0));
      if (!prod.dropshipMode && avail < qty) {
        throw new Error("Sản phẩm " + prod.name + " chỉ còn " + avail + " sản phẩm khả dụng.");
      }

      let unitPrice = Number(prod.selling_price || 0);
      if (item.variant && Array.isArray(prod.variants)) {
        const matchedVar = prod.variants.find(v => v.label === item.variant || v.id === item.variant);
        if (matchedVar && Number.isFinite(Number(matchedVar.priceDelta))) {
          unitPrice = Math.max(0, unitPrice + Number(matchedVar.priceDelta));
        }
      }

      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      prepared.push({
        id: id_(),
        sku: prod.sku,
        product_name: item.variant ? prod.name + " (" + item.variant + ")" : prod.name,
        quantity: qty,
        unit_price: unitPrice,
        unit_cost: Number(prod.cost_price || 0),
        line_total: lineTotal
      });
    });

    const shippingFee = subtotal >= 500000 ? 0 : 30000;
    const totalAmount = subtotal + shippingFee;
    const orderId = id_();
    const codeStamp = Utilities.formatDate(new Date(), APP.TIMEZONE, "yyMMdd-HHmmss");
    const orderCode = "TDM-" + codeStamp;
    const orderDate = now_().slice(0, 10);
    const paymentStatus = paymentMethod === "BANK_TRANSFER" ? "pending_verification" : "unpaid";

    const orderRecord = {
      id: orderId,
      order_code: orderCode,
      order_date: orderDate,
      customer: customerName,
      status: "new",
      total_amount: totalAmount,
      note: note,
      created_at: now_(),
      channel: "Website",
      phone: phoneRaw,
      address: address,
      province: province,
      ward: ward,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      fulfillment_status: "pending",
      carrier: "",
      tracking_no: "",
      idempotency_key: idempotencyKey,
      subtotal: subtotal,
      shipping_fee: shippingFee,
      status_history_json: JSON.stringify([
        { status: "new", at: now_(), actor: "WebsiteStorefront", note: "Đơn mới từ Website" }
      ]),
      updated_at: now_()
    };

    insert_("Orders", orderRecord);
    const expDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    prepared.forEach(it => {
      it.order_id = orderId;
      insert_("OrderItems", it);
      insert_("Reservations", {
        id: id_(),
        order_code: orderCode,
        sku: it.sku,
        quantity: it.quantity,
        status: "active",
        expires_at: expDate,
        created_at: now_()
      });
    });

    trackStoreEvent_({ event: "order_completed" });
    appendAuditLog_("WebsiteCustomer", "CREATE_STORE_ORDER", orderCode, "success", totalAmount + " VND");

    return {
      orderCode,
      orderDate,
      status: "new",
      paymentMethod,
      paymentStatus,
      subtotal,
      shippingFee,
      totalAmount,
      items: prepared,
      createdAt: orderRecord.created_at
    };
  });
}

function maskText_(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (s.length <= 4) return s[0] + "***";
  return s.slice(0, 2) + "***" + s.slice(-2);
}

function lookupStoreOrder_(orderCodeRaw, phoneRaw) {
  const code = String(orderCodeRaw || "").trim().toUpperCase();
  const phone = String(phoneRaw || "").replace(/\s+/g, "");
  if (!code || phone.length < 4) {
    throw new Error("Vui lòng nhập Mã đơn và Số điện thoại.");
  }

  const ord = rows_("Orders").find(o => String(o.order_code || "").toUpperCase() === code);
  if (!ord) throw new Error("Không tìm thấy đơn hàng khớp với thông tin đã nhập.");

  const storedPhone = String(ord.phone || "").replace(/\s+/g, "");
  const phoneMatches = storedPhone === phone || (phone.length === 4 && storedPhone.slice(-4) === phone);
  if (!storedPhone || !phoneMatches) {
    throw new Error("Thông tin xác thực số điện thoại không khớp.");
  }

  const items = rows_("OrderItems").filter(it => String(it.order_id) === String(ord.id));
  return {
    orderCode: String(ord.order_code),
    orderDate: String(ord.order_date || "").slice(0, 10),
    status: String(ord.status || "new"),
    paymentMethod: String(ord.payment_method || "COD"),
    paymentStatus: String(ord.payment_status || "unpaid"),
    maskedCustomer: maskText_(ord.customer),
    maskedPhone: storedPhone.slice(0, 3) + "****" + storedPhone.slice(-3),
    maskedAddress: (ord.ward ? "***, " + ord.ward + ", " : "***, ") + String(ord.province || ""),
    subtotal: Number(ord.subtotal || ord.total_amount || 0),
    shippingFee: Number(ord.shipping_fee || 0),
    totalAmount: Number(ord.total_amount || 0),
    carrier: String(ord.carrier || ""),
    trackingNo: String(ord.tracking_no || ""),
    items: items.map(it => ({
      sku: String(it.sku),
      product_name: String(it.product_name),
      quantity: Number(it.quantity),
      unit_price: Number(it.unit_price),
      line_total: Number(it.line_total)
    })),
    statusHistory: parseJsonSafe_(ord.status_history_json, []),
    updatedAt: String(ord.updated_at || ord.created_at || "")
  };
}

function trackStoreEvent_(payload) {
  const metric = String((payload && payload.event) || "page_view").trim();
  const sheet = sheet_("StoreAnalytics");
  const rows = rows_("StoreAnalytics");
  const idx = rows.findIndex(r => String(r.metric) === metric);
  if (idx >= 0) {
    const nextVal = Number(rows[idx].count || 0) + 1;
    sheet.getRange(idx + 2, 2).setValue(nextVal);
    sheet.getRange(idx + 2, 3).setValue(now_());
  } else {
    insert_("StoreAnalytics", { metric, count: 1, updated_at: now_() });
  }
  return { ok: true };
}

function reconcileOrderPayment_(payload) {
  return auditSafe_(() => {
    const req = payload || {};
    const orderId = String(req.id || req.orderCode || "").trim();
    const nextPaymentStatus = String(req.paymentStatus || "paid");
    const ord = rows_("Orders").find(o => String(o.id) === orderId || String(o.order_code) === orderId);
    if (!ord) throw new Error("Không tìm thấy đơn hàng để đối soát.");

    updateCell_("Orders", ord.id, "payment_status", nextPaymentStatus);
    updateCell_("Orders", ord.id, "updated_at", now_());

    if (nextPaymentStatus === "paid") {
      const existingIncome = rows_("Finance").find(f => String(f.reference) === String(ord.order_code) && String(f.type) === "INCOME");
      if (!existingIncome) {
        saveFinance({
          type: "INCOME",
          category: "Doanh thu Website",
          amount: Number(ord.total_amount || 0),
          transaction_date: now_().slice(0, 10),
          reference: ord.order_code,
          note: "Đối soát thanh toán đơn " + ord.order_code + " (" + (ord.payment_method || "COD") + ")"
        });
      }
    }

    appendAuditLog_(req.actor || "ShopManager", "RECONCILE_PAYMENT", ord.order_code, "success", nextPaymentStatus);
    return { success: true, orderCode: ord.order_code, paymentStatus: nextPaymentStatus };
  });
}

/* =====================================================
   9. SETTINGS & ROADMAP STATE
===================================================== */

function saveSetting(key, value) {
  return auditSafe_(() => {
    const sheet = sheet_("Settings");
    const values = sheet.getDataRange().getValues();
    const index = values.findIndex((r, i) => i > 0 && String(r[0]) === String(key));
    if (index > 0) {
      sheet.getRange(index + 1, 2).setValue(value);
    } else {
      sheet.appendRow([key, value]);
    }
    return true;
  });
}

function getRoadmapState() {
  const rows = rows_("Settings");
  const found = rows.find(r => String(r.key) === "roadmap_state");
  if (!found || !found.value) return null;
  try {
    return JSON.parse(String(found.value));
  } catch (e) {
    return null;
  }
}

function saveRoadmapState(payload) {
  return saveSetting("roadmap_state", JSON.stringify(payload || {}));
}

/* =====================================================
   10. GEMINI TTS VOICEOVER (Chạy an toàn trong Apps Script)
===================================================== */

function generateVoiceoverTts(text, voiceName) {
  const cleanText = String(text || "").trim();
  if (!cleanText) {
    throw new Error("Vui lòng nhập lời thoại cần đọc.");
  }
  if (cleanText.length > 2000) {
    throw new Error("Lời thoại quá dài (tối đa 2000 ký tự).");
  }

  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error("Chưa cài đặt GEMINI_API_KEY trong Project Settings > Script Properties.");
  }

  const allowedVoices = ["Zephyr", "Kore", "Puck", "Charon", "Fenrir"];
  const chosenVoice = allowedVoices.includes(String(voiceName || "")) ? String(voiceName) : "Zephyr";

  const endpoints = [
    {
      url: "https://generativelanguage.googleapis.com/v1alpha/models/gemini-3.8-flash-lite-tts:generateContent?key=" + encodeURIComponent(apiKey.trim()),
      payload: {
        contents: [{
          role: "user",
          parts: [{
            text: cleanText,
            speechMetadata: {
              style: "Natural, warm, engaging Vietnamese product reviewer for TikTok Shop and Reels, clear pronunciation"
            }
          }]
        }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice }
            }
          }
        }
      }
    },
    {
      url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite-tts:generateContent?key=" + encodeURIComponent(apiKey.trim()),
      payload: {
        contents: [{ role: "user", parts: [{ text: cleanText }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice }
            }
          }
        }
      }
    }
  ];

  let lastError = "Không kết nối được Gemini TTS.";
  for (let i = 0; i < endpoints.length; i++) {
    const ep = endpoints[i];
    try {
      const res = UrlFetchApp.fetch(ep.url, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(ep.payload),
        muteHttpExceptions: true
      });
      const code = res.getResponseCode();
      const json = JSON.parse(res.getContentText() || "{}");
      if (code >= 200 && code < 300) {
        const part = json && json.candidates && json.candidates[0] &&
          json.candidates[0].content && json.candidates[0].content.parts &&
          json.candidates[0].content.parts[0];
        const inlineData = part && part.inlineData;
        if (inlineData && inlineData.data) {
          const finalBase64 = ensureWavBase64_(inlineData.data, inlineData.mimeType || "");
          return {
            audioBase64: finalBase64,
            mimeType: "audio/wav",
            voiceName: chosenVoice
          };
        }
      }
      if (json && json.error && json.error.message) {
        lastError = json.error.message;
      }
    } catch (err) {
      lastError = err && err.message ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

/** Nếu Gemini trả PCM thô (audio/L16) chưa có header RIFF WAV thì tự bọc header 44-byte */
function ensureWavBase64_(base64Data, mimeType) {
  const bytes = Utilities.base64Decode(base64Data);
  const isRiff = bytes.length >= 4 &&
    bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70;
  if (isRiff) {
    return base64Data;
  }

  let sampleRate = 24000;
  const rateMatch = String(mimeType || "").match(/rate=(\d+)/i);
  if (rateMatch) {
    sampleRate = parseInt(rateMatch[1], 10) || 24000;
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = bytes.length;
  const chunkSize = 36 + dataSize;

  const header = [
    82, 73, 70, 70, // "RIFF"
    chunkSize & 0xff, (chunkSize >> 8) & 0xff, (chunkSize >> 16) & 0xff, (chunkSize >> 24) & 0xff,
    87, 65, 86, 69, // "WAVE"
    102, 109, 116, 32, // "fmt "
    16, 0, 0, 0, // Subchunk1Size = 16
    1, 0, // AudioFormat = 1 (PCM)
    numChannels, 0,
    sampleRate & 0xff, (sampleRate >> 8) & 0xff, (sampleRate >> 16) & 0xff, (sampleRate >> 24) & 0xff,
    byteRate & 0xff, (byteRate >> 8) & 0xff, (byteRate >> 16) & 0xff, (byteRate >> 24) & 0xff,
    blockAlign, 0,
    bitsPerSample, 0,
    100, 97, 116, 97, // "data"
    dataSize & 0xff, (dataSize >> 8) & 0xff, (dataSize >> 16) & 0xff, (dataSize >> 24) & 0xff
  ].map(b => (b > 127 ? b - 256 : b));

  const wavBytes = header.concat(bytes);
  return Utilities.base64Encode(wavBytes);
}

/* =====================================================
   11. GEMINI AI HELPERS (Chạy trực tiếp trên Google Apps Script)
===================================================== */

function getGeminiApiKey_() {
  const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
  if (!apiKey || !String(apiKey).trim()) {
    throw new Error("Chưa cài đặt GEMINI_API_KEY trong Project Settings > Script Properties.");
  }
  return String(apiKey).trim();
}

function parseGeminiJsonSafe_(rawText) {
  const cleaned = String(rawText || "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    return null;
  }
}

function callGeminiTextJson_(promptText) {
  const apiKey = getGeminiApiKey_();
  const models = ["gemini-4-hydrogen", "gemini-2.5-flash"];
  let lastErrMsg = "";
  for (let m = 0; m < models.length; m++) {
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + models[m] + ":generateContent?key=" + encodeURIComponent(apiKey);
    const res = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      }),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    const json = JSON.parse(res.getContentText() || "{}");
    if (code >= 200 && code < 300) {
      const text = json && json.candidates && json.candidates[0] &&
        json.candidates[0].content && json.candidates[0].content.parts &&
        json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].text;
      const parsed = parseGeminiJsonSafe_(text || "");
      if (!parsed) {
        throw new Error("AI trả về định dạng chưa hợp lệ, vui lòng thử lại.");
      }
      return parsed;
    }
    lastErrMsg = (json && json.error && json.error.message) || ("Gemini HTTP " + code);
    if (code !== 404 && code !== 400) break;
  }
  throw new Error(lastErrMsg || "Không thể kết nối Gemini API.");
}

function aiResearchProduct(payload) {
  const req = payload || {};
  const mode = String(req.mode || "init_product");
  const promptInput = String(req.prompt || "").trim();
  const contextData = req.context || {};

  let prompt = "";
  if (mode === "diagnostics") {
    prompt = "Bạn là Giám đốc Vận hành TMĐT tại Việt Nam cho thương hiệu THE DAIKY MIX. Phân tích số liệu sau và trả JSON {summary, proposals:[{issue,rootCause,proposal,actions,kpiTarget}]}: " + JSON.stringify(contextData);
  } else if (mode === "seasonal_concepts") {
    prompt = "Bạn là chuyên gia phát triển sản phẩm quà tặng decor TMĐT (Shopee, TikTok Shop Việt Nam) cho THE DAIKY MIX. Chủ đề: " + promptInput + ". Ngữ cảnh: " + JSON.stringify(contextData) + ". Trả JSON {ideas:[{title,niche,seasonTag,targetPriceVnd,estimatedCostVnd,demandScore,summary,suggestedMaterials}]}.";
  } else {
    prompt = "Bạn là Giám đốc Sản phẩm & Chuỗi cung ứng TMĐT cho THE DAIKY MIX (Việt Nam). Khởi tạo dữ liệu hoàn chỉnh cho sản phẩm: " + promptInput + ". Brand DNA: " + JSON.stringify(contextData) + ". Trả JSON {sku,name,category,dimensions,supplierSummary,costPrice,sellingPrice,competitorPriceRange,minStock,initialStock,highlights,productDna:{positioning,targetAudience,usp,materials,colorPalette,packagingSpecs,toneOfVoice,lightingAndDetail},bomItems:[{part,source,cost}],budgetLines:[{category,item,amount,note}],competitors:[{criterion,competitorPrimary,competitorGeneric,theDaikyMix}],riskSuggestions:[{title,description,category,probability,impact,mitigation}]}.";
  }

  return {
    data: callGeminiTextJson_(prompt),
    model: "gemini-2.5-flash",
    estimatedCostVnd: 150
  };
}

function aiContentPlan(payload) {
  const req = payload || {};
  const product = req.product || {};
  const brandDna = req.brandDna || {};
  const imageCount = Math.min(5, Math.max(1, Number(req.imageCount || 3)));
  const videoCount = Math.min(5, Math.max(1, Number(req.videoCount || 3)));
  const existingHooks = Array.isArray(req.existingHooks) ? req.existingHooks.slice(0, 20) : [];

  const prompt = "Bạn là Giám đốc Sáng tạo Content TMĐT cho " + (brandDna.brandName || "THE DAIKY MIX") +
    ". Tạo " + imageCount + " ảnh marketing và " + videoCount + " video marketing cho sản phẩm: " + JSON.stringify(product) +
    ". Không trùng hook cũ: " + JSON.stringify(existingHooks) +
    ". Trả về JSON đúng cấu trúc: {\"researchInsight\":\"...\",\"images\":[{\"title\":\"\",\"topic\":\"\",\"channel\":\"Shopee | TikTok | Facebook\",\"hook\":\"\",\"caption\":\"\",\"cta\":\"\",\"hashtags\":\"\",\"visualPrompt\":\"English commercial photography prompt\"}],\"videos\":[{\"title\":\"\",\"topic\":\"\",\"channel\":\"TikTok | Reels | Shopee Video\",\"hook\":\"\",\"scenes\":[{\"stage\":\"Hook 0-3s\",\"durationSec\":4,\"visualDirection\":\"\",\"subtitle\":\"\"}],\"voiceScript\":\"Lời thoại tiếng Việt tự nhiên\",\"caption\":\"\",\"cta\":\"\",\"hashtags\":\"\"}]}.";

  const parsed = callGeminiTextJson_(prompt);
  const rawImages = Array.isArray(parsed.images) ? parsed.images : (Array.isArray(parsed.imageConcepts) ? parsed.imageConcepts : []);
  const rawVideos = Array.isArray(parsed.videos) ? parsed.videos : (Array.isArray(parsed.videoConcepts) ? parsed.videoConcepts : []);

  return {
    researchInsight: String(parsed.researchInsight || ""),
    images: rawImages,
    videos: rawVideos,
    data: parsed,
    model: "gemini-2.5-flash",
    estimatedCostVnd: 220
  };
}

function aiGenerateImage(payload) {
  const req = payload || {};
  const prompt = String(req.prompt || "").trim();
  if (!prompt) {
    throw new Error("Thiếu mô tả ảnh cần tạo.");
  }
  const apiKey = getGeminiApiKey_();
  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=" + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ["IMAGE"] }
    }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const json = JSON.parse(res.getContentText() || "{}");
  if (code < 200 || code >= 300) {
    throw new Error((json && json.error && json.error.message) || ("Gemini Image HTTP " + code));
  }
  const parts = (json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts) || [];
  let imgPart = null;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] && parts[i].inlineData && parts[i].inlineData.data) {
      imgPart = parts[i].inlineData;
      break;
    }
  }
  if (!imgPart) {
    throw new Error("Model tạo ảnh không trả về dữ liệu hình ảnh.");
  }
  const mime = imgPart.mimeType || "image/png";
  return {
    imageDataUrl: "data:" + mime + ";base64," + imgPart.data,
    imageBase64: imgPart.data,
    mimeType: mime,
    estimatedCostVnd: 950
  };
}

function aiSuggestGrowthIce(payload) {
  const body = payload || {};
  const profile = body.profile || {};
  const weakestPillar = body.weakestPillar || {};
  const pillars = body.pillars || {};
  const economics = body.economics || {};
  const computedEcon = body.computedEcon || {};
  const experiments = Array.isArray(body.experiments) ? body.experiments : [];

  const prompt = [
    "Bạn là Chuyên gia Tăng trưởng & Chiến lược Thương hiệu D2C/E-commerce.",
    "Phân tích dữ liệu Brand & Growth OS dưới đây và đề xuất CHÍNH XÁC MỘT (1) thử nghiệm ICE cụ thể cần chạy tuần này để gỡ điểm nghẽn yếu nhất.",
    "Thương hiệu: " + String(profile.brandName || "The Daiky Mix"),
    "Sản phẩm chủ lực: " + String(profile.flagshipOffer || ""),
    "Điểm nghẽn yếu nhất: " + String(weakestPillar.label || "") + " (" + Number(weakestPillar.score || 0) + "/10)",
    "Điểm 4 trụ cột: Thu hút=" + pillars.acquisitionScore + "/10, Chuyển đổi=" + pillars.conversionScore + "/10, Biên lãi=" + pillars.marginScore + "/10, Giữ chân=" + pillars.retentionScore + "/10",
    "Unit Economics: AOV=" + economics.aov + "đ, COGS=" + economics.cogs + "đ, Phí sàn=" + economics.platformFeePct + "%, Đóng gói/Ship=" + economics.fulfillmentCost + "đ, CAC=" + economics.cac + "đ, CM2=" + Math.round(Number(computedEcon.cm2 || 0)) + "đ, CM3=" + Math.round(Number(computedEcon.cm3 || 0)) + "đ, ROAS hòa vốn=" + Number(computedEcon.breakEvenRoas || 0).toFixed(2) + "x, LTV:CAC=" + Number(computedEcon.ltvCacRatio || 0).toFixed(2) + "x.",
    "Thử nghiệm đã có (không trùng): " + JSON.stringify(experiments.slice(0, 10)),
    "Trả JSON đúng mẫu: {\"title\":\"\",\"stage\":\"Acquisition|Activation|Revenue|Retention|Referral\",\"hypothesis\":\"\",\"metricTarget\":\"\",\"impact\":8,\"confidence\":7,\"ease\":8,\"rationale\":\"\",\"actionSteps\":[\"Bước 1\",\"Bước 2\",\"Bước 3\"]}"
  ].join("\n");

  const parsed = callGeminiTextJson_(prompt);
  if (!parsed || !parsed.title) {
    throw new Error("AI không trả về đề xuất thử nghiệm ICE hợp lệ.");
  }

  const validStages = { Acquisition: 1, Activation: 1, Revenue: 1, Retention: 1, Referral: 1 };
  const stage = validStages[String(parsed.stage)] ? String(parsed.stage) : "Revenue";
  const clamp = function (v) { return Math.min(10, Math.max(1, Math.round(Number(v || 7)))); };

  return {
    ok: true,
    suggestion: {
      title: String(parsed.title),
      stage: stage,
      hypothesis: String(parsed.hypothesis || ""),
      metricTarget: String(parsed.metricTarget || ""),
      impact: clamp(parsed.impact),
      confidence: clamp(parsed.confidence),
      ease: clamp(parsed.ease),
      rationale: String(parsed.rationale || ""),
      actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps.slice(0, 3).map(String) : []
    }
  };
}

function aiGenerateBottleneckPlaybook(payload) {
  const body = payload || {};
  const profile = body.profile || {};
  const weakestPillar = body.weakestPillar || {};
  const economics = body.economics || {};
  const computedEcon = body.computedEcon || {};

  const prompt = [
    "Bạn là Giám đốc Tăng trưởng TMĐT tại Việt Nam cho thương hiệu THE DAIKY MIX.",
    "Lập kế hoạch xử lý chuyên sâu cho điểm nghẽn yếu nhất: " + String(weakestPillar.label || "") + " (" + Number(weakestPillar.score || 0) + "/10).",
    "Module đích: " + String(weakestPillar.targetModule || "retention"),
    "Thương hiệu: " + String(profile.brandName || "The Daiky Mix") + " — " + String(profile.flagshipOffer || ""),
    "Unit Economics: AOV=" + economics.aov + "đ, COGS=" + economics.cogs + "đ, CAC=" + economics.cac + "đ, CM2=" + Math.round(Number(computedEcon.cm2 || 0)) + "đ, CM3=" + Math.round(Number(computedEcon.cm3 || 0)) + "đ.",
    "Trả JSON đúng mẫu: {\"title\":\"\",\"rootDiagnosis\":\"\",\"executionChecklist\":[\"Việc 1\",\"Việc 2\",\"Việc 3\",\"Việc 4\"],\"quickWinScript\":\"\",\"kpiWatch\":\"\"}"
  ].join("\n");

  const parsed = callGeminiTextJson_(prompt);
  if (!parsed || !parsed.title) {
    throw new Error("AI chưa trả về kế hoạch xử lý hợp lệ, vui lòng thử lại.");
  }

  return {
    ok: true,
    playbook: {
      title: String(parsed.title),
      targetModule: String(weakestPillar.targetModule || "retention"),
      bottleneckLabel: String(weakestPillar.label || "Điểm nghẽn chính"),
      rootDiagnosis: String(parsed.rootDiagnosis || ""),
      executionChecklist: Array.isArray(parsed.executionChecklist) ? parsed.executionChecklist.slice(0, 5).map(String) : [],
      quickWinScript: String(parsed.quickWinScript || ""),
      kpiWatch: String(parsed.kpiWatch || ""),
      generatedAt: new Date().toISOString(),
      sourceMode: "gas_dopost"
    }
  };
}

/* =====================================================
   12. FULL WORKSPACE & GROWTH OS CLOUD SYNC VIA GOOGLE SHEET (Chunked <= 38KB/cell)
===================================================== */

function readChunkedSheetSnapshot_(sheetName) {
  const sheet = sheet_(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return { updatedAt: 0, snapshot: null };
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
    return { updatedAt: metaUpdatedAt, snapshot: null };
  }

  try {
    return {
      updatedAt: metaUpdatedAt,
      snapshot: JSON.parse(joined)
    };
  } catch (e) {
    return { updatedAt: 0, snapshot: null };
  }
}

function writeChunkedSheetSnapshot_(sheetName, payload, lockErrMsg) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    throw new Error(lockErrMsg || "Dữ liệu đang được đồng bộ từ thiết bị khác. Thử lại sau giây lát.");
  }

  try {
    const req = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    const snapshotObj = req.snapshot !== undefined ? req.snapshot : req;
    const nextUpdatedAt = Number(req.updatedAt || (snapshotObj && snapshotObj.updatedAt) || Date.now());
    const jsonStr = typeof snapshotObj === "string" ? snapshotObj : JSON.stringify(snapshotObj || {});

    const sheet = sheet_(sheetName);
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

function getWorkspaceSnapshot() {
  return readChunkedSheetSnapshot_("WorkspaceSync");
}

function saveWorkspaceSnapshot(payload) {
  const res = writeChunkedSheetSnapshot_(
    "WorkspaceSync",
    payload,
    "Workspace đang được đồng bộ từ thiết bị khác. Thử lại sau giây lát."
  );
  try {
    const req = typeof payload === "string" ? JSON.parse(payload) : (payload || {});
    const snapshotObj = req.snapshot !== undefined ? req.snapshot : req;
    const syncedProducts = syncWorkspaceProductsToShopSheet_(snapshotObj);
    res.syncedProducts = syncedProducts;
  } catch (syncErr) {
    Logger.log("Sync workspace products to Shop sheet warning: " + syncErr);
  }
  return res;
}

function getGrowthOsSnapshot() {
  return readChunkedSheetSnapshot_("GrowthOs");
}

function saveGrowthOsSnapshot(payload) {
  return writeChunkedSheetSnapshot_(
    "GrowthOs",
    payload,
    "Growth OS đang được đồng bộ từ thiết bị khác. Thử lại sau giây lát."
  );
}



