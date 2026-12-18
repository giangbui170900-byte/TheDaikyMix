
/* =====================================================
   The Daily MIX SMART SHOP
   Backend: Google Apps Script
   Database: Google Sheets
   Architecture: Legacy-compatible upgrade
===================================================== */

const APP = {
  NAME: "The Daily MIX SMART SHOP",
  VERSION: "2.0",
  TIMEZONE: "Asia/Ho_Chi_Minh",

  SHEETS: {
    Products: [
      "id", "sku", "name", "category", "supplier",
      "cost_price", "selling_price", "min_stock",
      "status", "created_at", "updated_at", "is_deleted"
    ],
    Orders: [
      "id", "order_code", "order_date", "customer",
      "status", "total_amount", "note", "created_at"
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
    Settings: ["key", "value"]
  },

  LABELS: {
    Products: {
      id: "ID", sku: "Mã SKU", name: "Tên sản phẩm",
      category: "Danh mục", supplier: "Nhà cung cấp",
      cost_price: "Giá vốn", selling_price: "Giá bán",
      min_stock: "Tồn kho tối thiểu", status: "Trạng thái",
      created_at: "Ngày tạo", updated_at: "Ngày cập nhật",
      is_deleted: "Đã xóa"
    },
    Orders: {
      id: "ID", order_code: "Mã đơn hàng",
      order_date: "Ngày đặt", customer: "Khách hàng",
      status: "Trạng thái", total_amount: "Tổng giá trị",
      note: "Ghi chú", created_at: "Ngày tạo"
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
    Settings: {
      key: "Tên cấu hình", value: "Giá trị"
    }
  }
};

/* =====================================================
   1. DATABASE INITIALIZATION & MIGRATION
===================================================== */


function setupDatabase() {
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(10000)) {
    throw new Error("Database đang được xử lý. Vui lòng thử lại sau.");
  }

  try {
    const props = PropertiesService.getScriptProperties();
    let id = props.getProperty("DATABASE_ID");
    let ss;

    if (id) {
      ss = SpreadsheetApp.openById(id);
    } else {
      ss = SpreadsheetApp.create(
        "The Daily MIX SMART SHOP MANAGER DATABASE"
      );
      props.setProperty("DATABASE_ID", ss.getId());
    }

    Object.entries(APP.SHEETS).forEach(([name, headers]) => {
      let sheet = ss.getSheetByName(name);
      const isNew = !sheet;

      if (!sheet) {
        sheet = ss.insertSheet(name);
      }

      const lastCol = sheet.getLastColumn();

      if (sheet.getLastRow() === 0 || lastCol === 0) {
        sheet.getRange(1, 1, 1, headers.length)
          .setValues([headers]);
      } else {
        const current = sheet.getRange(
          1, 1, 1, lastCol
        ).getDisplayValues()[0].map(String);

        const labels = APP.LABELS[name] || {};

        headers.forEach((header, index) => {
          const displayHeader = labels[header] || header;
          const existing = current[index];

          if (
            existing === header ||
            existing === displayHeader
          ) {
            return;
          }

          if (index >= current.length) {
            sheet.getRange(1, index + 1)
              .setValue(displayHeader);
            return;
          }

          throw new Error(
            "Cấu trúc sheet không tương thích: " +
            name + " / " + header +
            ". Không tự ý thay đổi dữ liệu."
          );
        });
      }

      // Cập nhật tên hiển thị ở hàng tiêu đề.
      const labels = APP.LABELS[name] || {};
      const displayHeaders = headers.map(
        h => labels[h] || h
      );

      sheet.getRange(1, 1, 1, headers.length)
        .setValues([displayHeaders]);

      // Chỉ thiết lập định dạng cơ bản.
      sheet.setFrozenRows(1);
      sheet.setRowHeight(1, 38);
      sheet.setTabColor("#142238");

      sheet.getRange(1, 1, 1, headers.length)
        .setBackground("#142238")
        .setFontColor("#D6B779")
        .setFontWeight("bold")
        .setFontSize(10)
        .setWrap(true)
        .setHorizontalAlignment("center")
        .setVerticalAlignment("middle");

      // Chỉ tạo filter khi cần.
      if (
        !sheet.getFilter() &&
        sheet.getLastRow() > 1
      ) {
        sheet.getRange(
          1, 1, sheet.getLastRow(), headers.length
        ).createFilter();
      }

      // Chỉ định dạng chi tiết khi tạo sheet mới.
      // Không định dạng lại toàn bộ dữ liệu mỗi lần chạy.
      if (isNew) {
        formatSheet_(sheet, name, headers);
      }
    });

    // Thiết lập mặc định cho Settings.
    const settings = ss.getSheetByName("Settings");

    const defaults = {
      shop_name: "The Daily MIX SMART SHOP",
      initial_capital: 2000000,
      currency: "VND",
      logo_file_id: "",
      avatar_file_id: ""
    };

    const settingData = settings.getLastRow() > 1
      ? settings.getRange(
          2, 1, settings.getLastRow() - 1, 2
        ).getValues()
      : [];

    const existingKeys = new Set(
      settingData.map(r => String(r[0]))
    );

    const missing = Object.entries(defaults)
      .filter(([key]) => !existingKeys.has(key));

    if (missing.length) {
      settings.getRange(
        settings.getLastRow() + 1,
        1,
        missing.length,
        2
      ).setValues(missing);
    }

    SpreadsheetApp.flush();

    return ss.getUrl();

  } finally {
    lock.releaseLock();
  }
}


function formatSheet_(sheet, name, headers) {
  const lastRow = Math.max(sheet.getLastRow(), 1);
  const lastCol = headers.length;

  // Màu xen kẽ.
  if (lastRow > 1 && sheet.getBandings().length === 0) {
    sheet.getRange(1, 1, lastRow, lastCol)
      .applyRowBanding(
        SpreadsheetApp.BandingTheme.LIGHT_GREY
      );
  }

  // Định dạng tiền tệ.
  const moneyFields = [
    "cost_price", "selling_price",
    "total_amount", "unit_price",
    "unit_cost", "line_total", "amount"
  ];

  moneyFields.forEach(field => {
    const col = headers.indexOf(field);

    if (col >= 0 && lastRow > 1) {
      sheet.getRange(2, col + 1, lastRow - 1, 1)
        .setNumberFormat('#,##0 "₫"');
    }
  });

  // Định dạng số lượng.
  const quantityFields = ["quantity", "min_stock"];

  quantityFields.forEach(field => {
    const col = headers.indexOf(field);

    if (col >= 0 && lastRow > 1) {
      sheet.getRange(2, col + 1, lastRow - 1, 1)
        .setNumberFormat("#,##0.##");
    }
  });

  // Độ rộng cột.
  sheet.setColumnWidth(1, 145);

  for (let i = 2; i <= lastCol; i++) {
    sheet.setColumnWidth(i, 150);
  }

  if (name === "Products") {
    sheet.setColumnWidth(3, 230);
    sheet.setColumnWidth(4, 150);
  }

  if (name === "Orders") {
    sheet.setColumnWidth(3, 130);
    sheet.setColumnWidth(4, 200);
  }

  if (name === "Settings") {
    sheet.setColumnWidth(1, 180);
    sheet.setColumnWidth(2, 260);
  }
}

/* =====================================================
   2. WEB APP
===================================================== */

function doGet() {
  return HtmlService.createTemplateFromFile("Index")
    .evaluate()
    .setTitle(APP.NAME + " " + APP.VERSION)
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/* =====================================================
   3. DATABASE HELPERS
===================================================== */

function db_() {
  const id = PropertiesService.getScriptProperties()
    .getProperty("DATABASE_ID");

  if (!id) {
    throw new Error("Chưa khởi tạo database. Hãy chạy setupDatabase().");
  }

  return SpreadsheetApp.openById(id);
}

function sheet_(name) {
  const sheet = db_().getSheetByName(name);
  if (!sheet) throw new Error("Không tìm thấy sheet: " + name);
  return sheet;
}

function id_() {
  return Utilities.getUuid();
}

function now_() {
  return Utilities.formatDate(
    new Date(), APP.TIMEZONE, "yyyy-MM-dd HH:mm:ss"
  );
}

function rows_(name) {
  const headers = APP.SHEETS[name];
  const sheet = sheet_(name);
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) return [];

  const values = sheet.getRange(
    2, 1, lastRow - 1, headers.length
  ).getValues();

  return values
    .filter(row => row.some(v => v !== "" && v !== null))
    .map(row => {
      const obj = {};

      headers.forEach((header, i) => {
        const value = row[i];

        obj[header] = value instanceof Date
          ? Utilities.formatDate(
              value, APP.TIMEZONE, "yyyy-MM-dd HH:mm:ss"
            )
          : value;
      });

      return obj;
    });
}


function insert_(name, record) {
  const headers = APP.SHEETS[name];
  const sheet = sheet_(name);

  const row = headers.map(header =>
    record[header] !== undefined ? record[header] : ""
  );

  sheet.appendRow(row);

  const rowIndex = sheet.getLastRow();
  const range = sheet.getRange(rowIndex, 1, 1, headers.length);

  range
    .setFontSize(10)
    .setVerticalAlignment("middle")
    .setBackground(rowIndex % 2 === 0 ? "#F7F9FC" : "#FFFFFF");

  const moneyFields = [
    "cost_price", "selling_price", "total_amount",
    "unit_price", "unit_cost", "line_total", "amount"
  ];

  const quantityFields = [
    "quantity", "min_stock"
  ];

  headers.forEach((header, index) => {
    if (moneyFields.includes(header)) {
      sheet.getRange(rowIndex, index + 1)
        .setNumberFormat('#,##0 "₫"');
    }

    if (quantityFields.includes(header)) {
      sheet.getRange(rowIndex, index + 1)
        .setNumberFormat("#,##0.##");
    }
  });

  return record;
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

/* =====================================================
   4. PRODUCTS
===================================================== */

function generateNextSku_(products) {
  let max = 0;

  products.forEach(p => {
    const match = String(p.sku || "")
      .trim()
      .match(/^SKU(\d+)$/i);

    if (match) {
      max = Math.max(max, parseInt(match[1], 10));
    }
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

function getProducts() {
  const products = activeProducts_();
  const stockMap = getStockMap_();

  return products.map(p => ({
    ...p,
    stock: stockMap[String(p.sku)] || 0
  }));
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

    // Cập nhật: SKU được giữ nguyên ở Backend, kể cả khi client gửi dữ liệu khác.
    if (data.id) {
      const existing = products.find(
        p => String(p.id) === String(data.id)
      );

      if (!existing || isDeleted_(existing)) {
        throw new Error("Sản phẩm không tồn tại hoặc đã bị xóa.");
      }

      updateCell_("Products", data.id, "name", name);
      updateCell_("Products", data.id, "category", data.category || "");
      updateCell_("Products", data.id, "supplier", data.supplier || "");
      updateCell_("Products", data.id, "cost_price", cost);
      updateCell_("Products", data.id, "selling_price", price);
      updateCell_("Products", data.id, "min_stock", minStock);
      updateCell_("Products", data.id, "updated_at", now_());

      return {
        id: data.id,
        sku: existing.sku,
        message: "Đã cập nhật sản phẩm."
      };
    }

    // Tạo mới: cho phép nhập SKU thủ công; bỏ trống thì tự sinh mã.
    let sku = String(data.sku || "").trim().toUpperCase();
    if (!sku) sku = generateNextSku_(products);

    if (sku.length > 50 || !/^[A-Z0-9][A-Z0-9._-]{0,49}$/.test(sku)) {
      throw new Error("SKU chỉ được gồm chữ không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang (tối đa 50 ký tự). ");
    }

    // Không tái sử dụng SKU kể cả khi sản phẩm cũ đã bị xóa mềm.
    const duplicated = products.some(
      p => String(p.sku || "").trim().toUpperCase() === sku
    );
    if (duplicated) {
      throw new Error("Mã SKU '" + sku + "' đã tồn tại. Vui lòng nhập mã khác.");
    }

    const openingStock = number_(data.opening_stock || 0, "Tồn đầu kỳ");
    const record = {
      id: id_(),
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
      is_deleted: false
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

    return {
      id: record.id,
      sku,
      message: "Đã tạo sản phẩm " + sku
    };
  });
}

/**
 * Xóa mềm sản phẩm.
 * Không xóa đơn hàng hoặc lịch sử giao dịch kho.
 */
function deleteProduct(id) {
  return auditSafe_(() => {
    if (!id) throw new Error("Thiếu mã sản phẩm.");

    const product = rows_("Products").find(
      p => String(p.id) === String(id)
    );

    if (!product || isDeleted_(product)) {
      throw new Error("Sản phẩm không tồn tại hoặc đã bị xóa.");
    }

    updateCell_("Products", id, "is_deleted", true);
    updateCell_("Products", id, "status", "inactive");
    updateCell_("Products", id, "updated_at", now_());

    return {
      success: true,
      message: "Đã xóa SKU " + product.sku +
        ". Lịch sử đơn hàng và kho vẫn được bảo toàn."
    };
  });
}

/* =====================================================
   5. INVENTORY
===================================================== */

function getStock_(sku) {
  return getStockMap_()[String(sku)] || 0;
}

function getInventory() {
  const products = activeProducts_();
  const stockMap = getStockMap_();

  return products.map(p => {
    const stock = stockMap[String(p.sku)] || 0;
    const minStock = Number(p.min_stock || 0);
    const cost = Number(p.cost_price || 0);

    return {
      sku: p.sku,
      name: p.name,
      stock,
      min_stock: minStock,
      cost_price: cost,
      stock_value: stock * cost,
      status: stock <= 0
        ? "out_of_stock"
        : stock <= minStock
          ? "low_stock"
          : "normal"
    };
  });
}

function stockTransaction_(data) {
  const sku = String(data.sku || "").trim();
  const type = String(data.type || "").toUpperCase();
  const quantity = number_(data.quantity, "Số lượng", false);

  if (!["IN", "OUT", "ADJUST_IN", "ADJUST_OUT"].includes(type)) {
    throw new Error("Loại giao dịch kho không hợp lệ.");
  }

  const product = activeProducts_().find(
    p => String(p.sku) === sku
  );

  if (!product) throw new Error("Không tìm thấy SKU đang hoạt động.");

  const current = getStock_(sku);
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

  return {
    ...record,
    new_stock: current + (isOut ? -quantity : quantity)
  };
}

function createStockTransaction(data) {
  return auditSafe_(() => stockTransaction_(data));
}

/* =====================================================
   6. ORDERS
===================================================== */

function getOrders() {
  return rows_("Orders").sort(
    (a, b) => String(b.created_at).localeCompare(String(a.created_at))
  );
}

function getOrderItems(orderId) {
  return rows_("OrderItems").filter(
    x => String(x.order_id) === String(orderId)
  );
}

function saveOrder(data) {
  return auditSafe_(() => {
    if (!data.order_code) {
      throw new Error("Mã đơn là bắt buộc.");
    }

    const orderCode = String(data.order_code).trim();

    if (rows_("Orders").some(
      o => String(o.order_code) === orderCode
    )) {
      throw new Error("Mã đơn đã tồn tại.");
    }

    if (!Array.isArray(data.items) || data.items.length === 0) {
      throw new Error("Đơn hàng cần ít nhất một sản phẩm.");
    }

    const products = activeProducts_();
    let total = 0;

    const prepared = data.items.map(item => {
      const product = products.find(
        p => String(p.sku) === String(item.sku)
      );

      if (!product) {
        throw new Error("Không tìm thấy SKU: " + item.sku);
      }

      const qty = number_(item.quantity, "Số lượng", false);

      if (!Number.isInteger(qty)) {
        throw new Error("Số lượng phải là số nguyên.");
      }

      const price = number_(item.unit_price, "Giá bán");
      const cost = Number(product.cost_price || 0);
      const lineTotal = qty * price;

      total += lineTotal;

      return {
        id: id_(),
        sku: product.sku,
        product_name: product.name,
        quantity: qty,
        unit_price: price,
        unit_cost: cost,
        line_total: lineTotal
      };
    });

    const orderId = id_();

    const order = {
      id: orderId,
      order_code: orderCode,
      order_date: data.order_date || now_(),
      customer: data.customer || "",
      status: "new",
      total_amount: total,
      note: data.note || "",
      created_at: now_()
    };

    insert_("Orders", order);

    prepared.forEach(item => {
      item.order_id = orderId;
      insert_("OrderItems", item);
    });

    return order;
  });
}

function updateOrderStatus(orderId, status) {
  const allowed = [
    "new", "confirmed", "design",
    "production", "received", "packing",
    "shipped", "completed", "cancelled", "returned"
  ];

  if (!allowed.includes(status)) {
    throw new Error("Trạng thái không hợp lệ.");
  }

  return auditSafe_(() => {
    updateCell_("Orders", orderId, "status", status);
    return { success: true };
  });
}

/* =====================================================
   7. FINANCE
===================================================== */

function getFinance() {
  return rows_("Finance").sort(
    (a, b) => String(b.transaction_date).localeCompare(
      String(a.transaction_date)
    )
  );
}

function saveFinance(data) {
  return auditSafe_(() => {
    const type = String(data.type || "").toUpperCase();

    if (!["INCOME", "EXPENSE"].includes(type)) {
      throw new Error("Loại giao dịch không hợp lệ.");
    }

    const record = {
      id: id_(),
      type,
      category: data.category || "Khác",
      amount: number_(data.amount, "Số tiền", false),
      transaction_date: data.transaction_date || now_(),
      reference: data.reference || "",
      note: data.note || "",
      created_at: now_()
    };

    insert_("Finance", record);
    return record;
  });
}

/* =====================================================
   8. DASHBOARD – EXECUTIVE ANALYTICS
===================================================== */

function getDashboard() {
  const products = activeProducts_();
  const orders = rows_("Orders");
  const finance = rows_("Finance");
  const inventory = getInventory();

  const completed = orders.filter(
    o => o.status === "completed"
  );

  const income = finance
    .filter(x => x.type === "INCOME")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const expenses = finance
    .filter(x => x.type === "EXPENSE")
    .reduce((s, x) => s + Number(x.amount || 0), 0);

  const revenue = completed.reduce(
    (s, x) => s + Number(x.total_amount || 0), 0
  );

  const stockValue = inventory.reduce(
    (s, x) => s + Number(x.stock_value || 0), 0
  );

  const now = new Date();
  const monthKey = Utilities.formatDate(
    now, APP.TIMEZONE, "yyyy-MM"
  );

  const monthlyRevenue = completed
    .filter(o => String(o.order_date).slice(0, 7) === monthKey)
    .reduce((s, o) => s + Number(o.total_amount || 0), 0);

  const monthlyOrders = orders.filter(
    o => String(o.order_date).slice(0, 7) === monthKey
  ).length;

  const trend = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

    const key = Utilities.formatDate(
      date, APP.TIMEZONE, "yyyy-MM"
    );

    const revenueValue = completed
      .filter(o => String(o.order_date).slice(0, 7) === key)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);

    trend.push({
      month: Utilities.formatDate(date, APP.TIMEZONE, "MM/yyyy"),
      revenue: revenueValue
    });
  }

  const recentOrders = orders.slice(0, 5).map(o => ({
    order_code: o.order_code,
    customer: o.customer,
    order_date: o.order_date,
    status: o.status,
    total_amount: Number(o.total_amount || 0)
  }));

  return {
    product_count: products.length,
    order_count: orders.length,
    completed_orders: completed.length,
    revenue,
    monthly_revenue: monthlyRevenue,
    monthly_orders: monthlyOrders,
    income,
    expenses,
    recorded_cash_net: income - expenses,
    stock_value: stockValue,
    low_stock: inventory.filter(
      x => x.status === "low_stock"
    ).length,
    out_of_stock: inventory.filter(
      x => x.status === "out_of_stock"
    ).length,
    pending_orders: orders.filter(
      x => !["completed", "cancelled", "returned"].includes(x.status)
    ).length,
    trend,
    recent_orders: recentOrders
  };
}

/* =====================================================
   9. SETTINGS
===================================================== */

function getSettings() {
  const result = {};

  rows_("Settings").forEach(x => {
    result[x.key] = x.value;
  });

  return result;
}

function saveSetting(key, value) {
  return auditSafe_(() => {
    const allowed = [
      "shop_name", "initial_capital", "currency"
    ];

    if (!allowed.includes(key)) {
      throw new Error("Tên cấu hình không hợp lệ.");
    }

    const sheet = sheet_("Settings");
    const values = sheet.getDataRange().getValues();

    const index = values.findIndex(
      (r, i) => i > 0 && String(r[0]) === String(key)
    );

    if (index > 0) {
      sheet.getRange(index + 1, 2).setValue(value);
    } else {
      sheet.appendRow([key, value]);
    }

    return true;
  });
}

/* =====================================================
   10. LOGO & AVATAR – PRIVATE GOOGLE DRIVE STORAGE
===================================================== */

function getBrandFolder_() {
  const props = PropertiesService.getScriptProperties();
  let folderId = props.getProperty("BRAND_FOLDER_ID");

  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch (e) {
      folderId = "";
    }
  }

  const folder = DriveApp.createFolder(
    "The Daily MIX SMART SHOP MANAGER - BRAND ASSETS"
  );

  props.setProperty("BRAND_FOLDER_ID", folder.getId());

  return folder;
}

function saveBrandImage(type, dataUrl, fileName) {
  return auditSafe_(() => {
    if (!["logo", "avatar"].includes(type)) {
      throw new Error("Loại ảnh không hợp lệ.");
    }

    const match = String(dataUrl || "").match(
      /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/
    );

    if (!match) {
      throw new Error("Ảnh không hợp lệ. Hỗ trợ PNG, JPG, WEBP, GIF.");
    }

    const mimeType = match[1];
    const bytes = Utilities.base64Decode(match[2]);

    if (bytes.length > 3 * 1024 * 1024) {
      throw new Error("Ảnh tối đa 3MB.");
    }

    const folder = getBrandFolder_();

    const settings = getSettings();
    const settingKey = type + "_file_id";
    const oldId = settings[settingKey];

    if (oldId) {
      try {
        DriveApp.getFileById(String(oldId)).setTrashed(true);
      } catch (e) {
        // Tiếp tục lưu ảnh mới nếu ảnh cũ không còn tồn tại.
      }
    }

    const safeName = String(fileName || type)
      .replace(/[^\w.-]/g, "_")
      .slice(0, 80);

    const blob = Utilities.newBlob(
      bytes,
      mimeType,
      type + "_" + Date.now() + "_" + safeName
    );

    const file = folder.createFile(blob);

    saveSettingInternal_(settingKey, file.getId());

    return {
      success: true,
      message: "Đã cập nhật " + (type === "logo" ? "logo" : "avatar") + "."
    };
  });
}

function saveSettingInternal_(key, value) {
  const sheet = sheet_("Settings");
  const values = sheet.getDataRange().getValues();

  const index = values.findIndex(
    (r, i) => i > 0 && String(r[0]) === String(key)
  );

  if (index > 0) {
    sheet.getRange(index + 1, 2).setValue(value);
  } else {
    sheet.appendRow([key, value]);
  }
}

function getBrandAssets() {
  const settings = getSettings();

  function readImage(fileId) {
    if (!fileId) return "";

    try {
      const blob = DriveApp.getFileById(String(fileId)).getBlob();
      const mime = blob.getContentType();

      if (!/^image\/(png|jpeg|webp|gif)$/.test(mime)) return "";

      return "data:" + mime + ";base64," +
        Utilities.base64Encode(blob.getBytes());
    } catch (e) {
      return "";
    }
  }

  return {
    shop_name: settings.shop_name || "The Daily MIX SMART SHOP",
    logo: readImage(settings.logo_file_id),
    avatar: readImage(settings.avatar_file_id)
  };
}

/* =====================================================
   11. CONNECTION TEST
===================================================== */

function testConnection() {
  const ss = db_();

  return {
    success: true,
    app: APP.NAME,
    version: APP.VERSION,
    database: ss.getName(),
    timestamp: now_()
  };
}

/* =====================================================
   12. VALIDATION & ROW UPDATE HELPERS
===================================================== */

/**
 * Parse a numeric input safely.
 * allowZero=true: accepts zero and positive values.
 * allowZero=false: requires a strictly positive value.
 */
function number_(value, label, allowZero = true) {
  if (value === null || value === undefined || String(value).trim() === "") {
    if (allowZero) return 0;
    throw new Error(label + " phải lớn hơn 0.");
  }

  const normalized = typeof value === "number"
    ? value
    : Number(String(value).trim().replace(/,/g, ""));

  if (!Number.isFinite(normalized)) {
    throw new Error(label + " phải là số hợp lệ.");
  }
  if (normalized < 0) {
    throw new Error(label + " không được là số âm.");
  }
  if (!allowZero && normalized <= 0) {
    throw new Error(label + " phải lớn hơn 0.");
  }

  return normalized;
}

/** Update one field of a record by its internal UUID. */
function updateCell_(sheetName, recordId, fieldName, value) {
  const headers = APP.SHEETS[sheetName];
  if (!headers) throw new Error("Sheet không được hỗ trợ: " + sheetName);

  const idCol = headers.indexOf("id");
  const fieldCol = headers.indexOf(fieldName);
  if (idCol < 0 || fieldCol < 0) {
    throw new Error("Không tìm thấy cột cần cập nhật: " + fieldName);
  }

  const sheet = sheet_(sheetName);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error("Không tìm thấy bản ghi cần cập nhật.");

  const ids = sheet.getRange(2, idCol + 1, lastRow - 1, 1).getDisplayValues();
  const offset = ids.findIndex(row => String(row[0]) === String(recordId));
  if (offset < 0) throw new Error("Không tìm thấy bản ghi cần cập nhật.");

  sheet.getRange(offset + 2, fieldCol + 1).setValue(value);
  return true;
}
