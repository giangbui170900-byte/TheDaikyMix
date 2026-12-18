export interface StatusMappingRule {
  id: string;
  studioStatus: 'active' | 'research' | 'paused' | 'archived' | 'discontinued';
  studioLabel: string;
  shopPublishStatus: 'published' | 'hidden';
  shopLabel: string;
  storefrontBehavior: string;
  dataPreserved: string;
}

export interface SyncLayerSpec {
  id: string;
  layerOrder: string;
  title: string;
  latency: string;
  transport: string;
  entryFile: string;
  entryFunction: string;
  payloadFields: string[];
  description: string;
}

export interface CodeSnippetSpec {
  id: string;
  chapter: 'sync' | 'gas' | 'troubleshoot' | 'report';
  title: string;
  filePath: string;
  lineRef: string;
  summary: string;
  language: 'typescript' | 'javascript' | 'bash';
  code: string;
}

export interface TroubleshootingCase {
  id: string;
  code: string;
  branchId: 'branch-sync' | 'branch-orders' | 'branch-ai' | 'branch-chunk';
  branchLabel: string;
  symptom: string;
  rootCause: string;
  fileLocation: string;
  devtoolsCheck: string;
  sheetOrServerCheck: string;
  fixAction: string;
  severity: 'high' | 'medium';
}

export interface DiagnosticCheckItem {
  id: string;
  group: string;
  title: string;
  verificationTarget: string;
  expectedResult: string;
}

export interface ProductReportModuleDoc {
  id: string;
  order: string;
  title: string;
  audienceMode: 'Cả 2 chế độ' | 'Chỉ Nội bộ' | 'B2B / KOC Public';
  sourceFile: string;
  keyCapabilities: string;
}

export interface GasCrossSyncColumn {
  columnName: string;
  sourceStudioField: string;
  transformationRule: string;
  consumerUsage: string;
}

export interface EcosystemWebEntry {
  id: string;
  index: string;
  name: string;
  webRoute: string;
  gasPageParam: string;
  deployGroup: 'Viết chung (Shared GAS)' | 'Tách riêng (Standalone 3 file)';
  audience: string;
  uxHighlights: string;
  coreModules: string;
}

export interface GoogleSheetTableSpec {
  id: string;
  tabName: string;
  scope: 'Hệ lõi Shared (11 Bảng)' | 'DB Tách riêng (Standalone)';
  primaryKey: string;
  keyColumns: string;
  purpose: string;
  writerWebs: string;
}

export interface RuntimeComparisonRow {
  criterion: string;
  nodeExpressRuntime: string;
  gasRuntime: string;
}

export interface SystemEvaluationItem {
  id: string;
  area: string;
  strengths: string;
  currentLimits: string;
  recommendedUpgrade: string;
  priority: 'Ưu tiên Ngay' | 'Ngắn hạn (30N)' | 'Mở rộng';
}

export interface ScreenshotChecklistItem {
  id: string;
  code: string;
  targetWeb: string;
  screenTitle: string;
  captureInstruction: string;
  purposeInManual: string;
}

export interface DataWorkflowBranch {
  id: 'branch-sync' | 'branch-orders' | 'branch-ai' | 'branch-chunk';
  code: string;
  title: string;
  trigger: string;
  pipelineSteps: string[];
  targetStorage: string;
  failureImpact: string;
  quickRecovery: string;
}

export interface CodeBeforeAfterDiff {
  id: string;
  title: string;
  filePath: string;
  problemSolved: string;
  beforeCode: string;
  afterCode: string;
}

export interface DeployComparisonEntry {
  id: string;
  projectName: string;
  deployType: 'DEPLOY CHUNG (Shared Multi-Web)' | 'DEPLOY RIÊNG (Standalone 3-File)';
  folderPath: string;
  includedWebs: string;
  databaseModel: string;
  buildCommand: string;
  whenToRedeploy: string;
  deploySteps: string;
}

export interface TechnicalManualState {
  checkedIds: Record<string, boolean>;
  notesById: Record<string, string>;
  screenshotUploads: Record<string, string>;
  screenshotCheckedIds: Record<string, boolean>;
  updatedAt: string;
}

export const DEFAULT_TECHNICAL_MANUAL_STATE: TechnicalManualState = {
  checkedIds: {},
  notesById: {},
  screenshotUploads: {},
  screenshotCheckedIds: {},
  updatedAt: '',
};

export const MANUAL_TOC_STRUCTURE = [
  {
    module: 'MODULE 1',
    title: 'Hồ sơ Tổng quan Hệ thống V2.0',
    sections: [
      '1.1. Tổng quan Hệ sinh thái V2.0 (Các Giao diện Web)',
      '1.2. Giao diện & Trải nghiệm 5+ Website Thực tế',
      '1.3. Kiến trúc Hệ thống Thực tế (Dual-Runtime)',
      '1.4. Dữ liệu & Cấu trúc Google Sheets (11 Bảng Lõi + 3 DB Riêng)',
      '1.5. Chức năng Module & Đồng bộ Real-time các Web Liên quan',
      '1.6. Đánh giá, Giới hạn & Đề xuất Nâng cấp',
      '1.7. Danh mục Ảnh chụp Màn hình Cần Bổ sung (Interactive Upload)',
      '1.8. (Đề xuất) Bảo mật API Key, Phân quyền & Quy trình Sao lưu',
    ],
  },
  {
    module: 'MODULE 2',
    title: 'Sổ tay Kỹ thuật & Tự Sửa Code Google Apps Script (Details)',
    sections: [
      '2.1. Workflow 4 Nhánh Luồng Data Xử lý',
      '2.2. Playbook Xử lý Sự cố Chi tiết Theo Từng Nhánh',
      '2.3. Đối chiếu Code Ban đầu & Code Đã Chỉnh sửa (Before / After)',
      '2.4. (Đề xuất) Quy tắc Vàng Tự Sửa Code GAS & Checklist Nghiệm thu',
    ],
  },
  {
    module: 'PHỤ LỤC DEPLOY',
    title: 'Bảng Phân biệt Deploy Chung vs Deploy Riêng',
    sections: [
      '3.1. Bảng So sánh Web Deploy Chung (gas-deploy) vs Web Tách riêng',
      '3.2. Hướng dẫn Chạy Build CLI & Cập nhật Version Giữ Link /exec',
    ],
  },
];

export const ECOSYSTEM_WEBS_V2: EcosystemWebEntry[] = [
  {
    id: 'web-studio',
    index: 'WEB 01',
    name: 'Trung tâm Dự án & R&D Studio',
    webRoute: '/ (index.html)',
    gasPageParam: '?page=studio (mặc định)',
    deployGroup: 'Viết chung (Shared GAS)',
    audience: 'Founder & Điều hành Sản phẩm',
    uxHighlights: 'Quản trị 6 SKU chuẩn thống nhất, Phòng R&D Sản phẩm Mới, Studio Mockup 3D đa khối (LumiCube/LumiAroma/LumiSand/Pha lê B2B), 2 quy cách bao bì (Option A Navy & Option B Kraft), Danh bạ NCC VN/1688 & Công cụ chốt giá tối ưu.',
    coreModules: 'GlobalDashboard, RdLabView, ResearchSourcing, PricingBudget, ProductContentStudio + Mockup3DViewport, LaunchRoadmap, RiskImprovement',
  },
  {
    id: 'web-shop',
    index: 'WEB 02',
    name: 'SMART SHOP — Quản lý Bán hàng & Kho',
    webRoute: '/shop-manager.html',
    gasPageParam: '?page=shop',
    deployGroup: 'Viết chung (Shared GAS)',
    audience: 'Vận hành Đơn hàng & Kế toán',
    uxHighlights: 'Tự đồng bộ giá & trạng thái từ Studio, kiểm soát tồn kho giữ chỗ & hạch toán thu chi thực tế.',
    coreModules: 'Orders POS, Inventory Ledger, Reservations, Finance Cashflow, Shop Products',
  },
  {
    id: 'web-store',
    index: 'WEB 03',
    name: 'Website Storefront Khách hàng',
    webRoute: '/storefront.html',
    gasPageParam: '?page=store',
    deployGroup: 'Viết chung (Shared GAS)',
    audience: 'Khách mua lẻ & Khách tặng quà',
    uxHighlights: 'Mobile-first tối giản, lọc tự động chỉ hiển thị SKU "Đang kinh doanh", đặt đơn & tra cứu mã vận đơn.',
    coreModules: 'Catalog Published, Product Detail & Cá nhân hóa, Cart & Order Tracking',
  },
  {
    id: 'web-growth',
    index: 'WEB 04',
    name: 'Brand & Growth OS',
    webRoute: '/growth-os.html',
    gasPageParam: '?page=growth',
    deployGroup: 'Viết chung (Shared GAS)',
    audience: 'Marketing & Growth Lead',
    uxHighlights: 'AI gợi ý thử nghiệm ICE & công cụ xử lý điểm nghẽn qua GAS doPost, Ma trận 44 góc nội dung ảnh độc bản.',
    coreModules: 'La bàn WIN + AI doPost, Unit Economics 70-20-10, ICE Backlog, 44 Content Angles, CRM 90N',
  },
  {
    id: 'web-report',
    index: 'WEB 05',
    name: 'Báo cáo Sản phẩm Mới & Nguồn hàng',
    webRoute: '/product-report.html',
    gasPageParam: 'Web App độc lập (3 file)',
    deployGroup: 'Tách riêng (Standalone 3 file)',
    audience: 'Nội bộ & Đối tác B2B/KOC',
    uxHighlights: 'Có nút gạt "Chế độ Đối tác B2B/KOC" ẩn ngay giá nhập 1688, COGS và lãi ròng trước khi xuất PDF/Word.',
    coreModules: 'Nhóm A & Nhóm B, Turnkey vs Hybrid, SWOT, 4 Mô hình Win-to-Win, Xuất Word/PDF',
  },
  {
    id: 'web-timeline',
    index: 'WEB 06',
    name: 'Timeline Triển khai 60 Ngày Tinh gọn',
    webRoute: '/timeline.html',
    gasPageParam: 'Web App độc lập (3 file)',
    deployGroup: 'Tách riêng (Standalone 3 file)',
    audience: 'Founder (1–2 người thực chiến)',
    uxHighlights: 'Khóa vốn trần 16–20 triệu, theo dõi tiến độ từng tuần chuẩn bị Noel test mẫu → Tết & Valentine 2027.',
    coreModules: 'Milestone Gantt, Ngưỡng cảnh báo vốn, Lưu tiến độ vào TDM_TimelineDB',
  },
  {
    id: 'web-manual',
    index: 'WEB 07',
    name: 'Sổ tay Kỹ thuật & Tự sửa Code V2.0',
    webRoute: '/technical-manual.html',
    gasPageParam: 'Web App độc lập (3 file)',
    deployGroup: 'Tách riêng (Standalone 3 file)',
    audience: 'Founder & Kỹ thuật Bảo trì',
    uxHighlights: 'Chia 2 Module (Tổng quan V2.0 + Chi tiết tự sửa GAS), Before/After Diff, Upload Checklist ảnh & Bảng Deploy.',
    coreModules: 'Module 1 Tổng quan, Module 2 GAS Details, Bảng Deploy Chung vs Riêng, Xuất MD/Word/PDF',
  },
];

export const DUAL_RUNTIME_COMPARISON: RuntimeComparisonRow[] = [
  {
    criterion: 'Động cơ Backend xử lý API',
    nodeExpressRuntime: 'Express 5 (`server.ts`) chạy trên cổng 3000, phục vụ API REST `/api/*` & Vite SPA.',
    gasRuntime: 'Google Apps Script (`Code.gs`) nhận `doGet(e)` trả `Shell.html` + `google.script.run` / `doPost(e)`.',
  },
  {
    criterion: 'Cơ sở dữ liệu lưu trữ',
    nodeExpressRuntime: 'Tệp JSON cục bộ (`.data/store-state.json`) kết hợp đồng bộ Cloud Firestore khi bật.',
    gasRuntime: 'Google Sheets làm CSDL trực tiếp: 11 bảng tại hệ lõi (`gas-deploy`) + 3 file Sheet riêng cho web độc lập.',
  },
  {
    criterion: 'Quản lý Hình ảnh Studio (Assets)',
    nodeExpressRuntime: 'Vite serve trực tiếp từ `/src/assets/images/*` siêu nhanh.',
    gasRuntime: 'Script `build-gas.mjs` nén Base64 toàn bộ ảnh vào `Assets1.html` & `Assets2.html` và giải mã tại `resolveAssetSrc()`.',
  },
  {
    criterion: 'Đồng bộ Trạng thái Giữa các Tab',
    nodeExpressRuntime: '3 lớp: `BroadcastChannel` (<50ms) + `POST /api/shop/sync-products` (`upsert`) + Silent Polling.',
    gasRuntime: 'Lưu `WorkspaceSync` dạng chunk 38KB -> tự gọi `syncWorkspaceProductsToShopSheet_()` cập nhật sang sheet `Products`.',
  },
  {
    criterion: 'Gọi Gemini AI An toàn API Key',
    nodeExpressRuntime: 'Key đặt trong `process.env.GEMINI_API_KEY` tại server (`server.ts`).',
    gasRuntime: 'Key đặt trong `PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY")`, gọi qua `doPost(e)`.',
  },
];

export const GOOGLE_SHEETS_SCHEMA_11: GoogleSheetTableSpec[] = [
  {
    id: 'tbl-1',
    tabName: 'Products',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'sku (VIẾT HOA)',
    keyColumns: 'id, sku, name, category, supplier, cost_price, selling_price, min_stock, status, created_at, updated_at, is_deleted, publish_status, description, image, dimensions, highlights_json, variants_json, dropship_mode',
    purpose: 'Nguồn chân lý duy nhất cho giá bán, giá vốn và cờ mở bán (`published` / `hidden`) lên Storefront cho đủ 6 SKU chuẩn.',
    writerWebs: 'Studio (cross-sync) · SMART SHOP',
  },
  {
    id: 'tbl-2',
    tabName: 'Orders',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'order_code (TDM-YYYY-XXXX)',
    keyColumns: 'id, order_code, order_date, customer, status, total_amount, note, created_at, channel, phone, address, province, ward, payment_method, payment_status, fulfillment_status, carrier, tracking_no, idempotency_key, subtotal, shipping_fee, status_history_json, updated_at',
    purpose: 'Lưu đơn hàng tạo từ Storefront hoặc nhập tay tại SMART SHOP POS kèm lịch sử trạng thái.',
    writerWebs: 'Storefront · SMART SHOP',
  },
  {
    id: 'tbl-3',
    tabName: 'OrderItems',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'id + order_id',
    keyColumns: 'id, order_id, sku, product_name, quantity, unit_price, unit_cost, line_total',
    purpose: 'Chi tiết từng sản phẩm, số lượng và giá vốn chốt tại thời điểm bán.',
    writerWebs: 'Storefront · SMART SHOP',
  },
  {
    id: 'tbl-4',
    tabName: 'Inventory',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'sku',
    keyColumns: 'id, sku, type, quantity, reference, note, created_at',
    purpose: 'Sổ cái nhập/xuất/điều chỉnh tồn kho theo từng mã SKU để tính tồn khả dụng (`on_hand - reserved`).',
    writerWebs: 'SMART SHOP · Storefront',
  },
  {
    id: 'tbl-5',
    tabName: 'Finance',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'id (TXN-...)',
    keyColumns: 'id, type (income|expense), category, amount, transaction_date, reference, note, created_at',
    purpose: 'Sổ cái thu chi thực tế (tiền đơn về, nhập phôi 1688/VN, chi Ads, bao bì).',
    writerWebs: 'SMART SHOP',
  },
  {
    id: 'tbl-6',
    tabName: 'Reservations',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'id (RSV-...)',
    keyColumns: 'id, order_code, sku, quantity, status (active|released|committed), expires_at, created_at',
    purpose: 'Giữ chỗ phôi tạm thời khi đơn đang chờ xác nhận thanh toán / hỏa tốc.',
    writerWebs: 'Storefront · SMART SHOP',
  },
  {
    id: 'tbl-7',
    tabName: 'AuditLogs',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'timestamp + action',
    keyColumns: 'id, actor, action, entity, timestamp, result, detail',
    purpose: 'Nhật ký truy vết kỹ thuật (UPSERT_STUDIO_PRODUCT, SYNC_PRODUCTS_CATALOG, STOCK_ADJUST) phục vụ debug.',
    writerWebs: 'Tất cả Web Shared',
  },
  {
    id: 'tbl-8',
    tabName: 'StoreAnalytics',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'metric',
    keyColumns: 'metric, count, updated_at',
    purpose: 'Đếm lượt xem trang, xem sản phẩm, thêm giỏ hàng, bắt đầu checkout phục vụ phễu AARRR.',
    writerWebs: 'Storefront · Brand-Growth OS',
  },
  {
    id: 'tbl-9',
    tabName: 'Settings',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'key',
    keyColumns: 'key, value',
    purpose: 'Cấu hình chung toàn shop (Hotline, địa chỉ kho, phí ship mặc định, ngưỡng báo tồn).',
    writerWebs: 'SMART SHOP',
  },
  {
    id: 'tbl-10',
    tabName: 'WorkspaceSync',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'chunk_0..N + meta_updated_at',
    keyColumns: 'key, value (json_chunk_38kb)',
    purpose: 'Lưu toàn bộ dữ liệu 6 SKU, BOM, R&D Lab, NCC VN/1688, QC Studio dạng chia khúc chống tràn ô 50K và tự kích hoạt syncWorkspaceProductsToShopSheet_().',
    writerWebs: 'Studio',
  },
  {
    id: 'tbl-11',
    tabName: 'GrowthOs',
    scope: 'Hệ lõi Shared (11 Bảng)',
    primaryKey: 'chunk_0..N + meta_updated_at',
    keyColumns: 'key, value (json_chunk_38kb)',
    purpose: 'Lưu trạng thái La bàn WIN, 44 góc nội dung (32 cốt lõi + 12 dòng mới), kết quả AI `doPost` gần nhất & Lộ trình 90N.',
    writerWebs: 'Brand & Growth OS',
  },
  {
    id: 'tbl-12',
    tabName: 'TimelinePhongThuy / BaoCaoSanPhamMoi / SoTayKyThuatV2',
    scope: 'DB Tách riêng (Standalone)',
    primaryKey: 'meta_updated_at + chunk_0..N',
    keyColumns: 'Khóa đồng bộ, Dữ liệu JSON chia khúc 38.000 ký tự/ô',
    purpose: '3 Google Sheet độc lập hoàn toàn do 3 dự án Apps Script tách riêng tự tạo (`SpreadsheetApp.create`).',
    writerWebs: 'Timeline · Product Report · Sổ tay Kỹ thuật',
  },
];

export const SYSTEM_EVALUATION_AND_UPGRADES: SystemEvaluationItem[] = [
  {
    id: 'eval-1',
    area: 'Hiệu năng Tải Bundle GAS (Assets1/2)',
    strengths: 'Không phụ thuộc hosting ngoài, ảnh được nhúng sẵn ngoại tuyến ngay trong Google Apps Script.',
    currentLimits: 'Dung lượng HTML gzip tăng khi thêm nhiều ảnh (đã lên 2 file Assets1/2), lần mở đầu mất 1.5–3 giây giải mã Base64.',
    recommendedUpgrade: 'Nén ảnh JPEG tối đa chiều ngang 900px, chất lượng 78% trước khi chạy `build:gas`; xóa ảnh nháp không dùng.',
    priority: 'Ngắn hạn (30N)',
  },
  {
    id: 'eval-2',
    area: 'Giới hạn Đồng thời Google Sheets',
    strengths: 'Miễn phí 100%, dễ kiểm tra trực tiếp bằng mắt như Excel, xuất CSV nhanh.',
    currentLimits: 'Khi có >10 người truy cập ghi dữ liệu cùng lúc hoặc `Orders` vượt 5.000 dòng, `SpreadsheetApp` sẽ chậm (~1.2s/request).',
    recommendedUpgrade: 'Chốt chuyển lớp đọc công khai của Storefront sang Cloudflare Worker KV hoặc Firestore nếu lượng truy cập vượt 500 phiên/ngày.',
    priority: 'Mở rộng',
  },
  {
    id: 'eval-3',
    area: 'Tích hợp Gemini AI Bảo mật (`doPost`)',
    strengths: 'Không bao giờ lộ `GEMINI_API_KEY` trên mã nguồn Frontend; giữ lịch sử kết quả AI gần nhất qua reload.',
    currentLimits: 'Browser không gửi được `application/json` sang GAS do Google chặn preflight `OPTIONS`.',
    recommendedUpgrade: 'Đã chuẩn hóa `Content-Type: text/plain;charset=utf-8` trên Client và `JSON.parse(e.postData.contents)` trên GAS.',
    priority: 'Ưu tiên Ngay',
  },
  {
    id: 'eval-4',
    area: 'Độ lệch Cache Trình duyệt (LocalStorage)',
    strengths: 'Mở web cực nhanh ngay cả khi mất mạng.',
    currentLimits: 'Nếu trình duyệt từng lưu phiên bản SKU/Ảnh cũ, cần hàm `normalizeAndMerge` thông minh để tự làm mới cấu trúc mà không mất số liệu người dùng.',
    recommendedUpgrade: 'Đã bổ sung migration chuẩn hóa `audit-seed-unify-6skus-v3` trên `server.ts`, hàm `mergeCanonicalProducts()` trong `WorkspaceContext` và chuẩn hóa đường dẫn ảnh sạch trong `GrowthOsApp`.',
    priority: 'Ưu tiên Ngay',
  },
];

export const DEFAULT_SCREENSHOT_ITEMS: ScreenshotChecklistItem[] = [
  {
    id: 'scr-1',
    code: 'IMG-01',
    targetWeb: 'Web 01 · Studio (/)',
    screenTitle: 'Quản trị 6 SKU Chuẩn, Mockup 3D Đa khối & Phòng R&D Mới',
    captureInstruction: 'Chụp rõ thẻ sản phẩm TDM-AROMA-CRYSTAL đang chọn trạng thái "Đang kinh doanh", tab Phòng R&D Sản phẩm Mới và Mockup 3D + 2 quy cách bao bì Option A/B.',
    purposeInManual: 'Minh họa điểm khởi phát của Nhánh A đồng bộ Real-time và quy chuẩn đóng gói chung 6 SKU.',
  },
  {
    id: 'scr-2',
    code: 'IMG-02',
    targetWeb: 'Web 01 · Tài chính & So sánh Nguồn',
    screenTitle: 'Công cụ Tính giá & Chốt Nguồn Tối ưu (VN vs 1688)',
    captureInstruction: 'Chụp toàn bộ 2 cột nhập liệu VN vs 1688 cùng banner kết luận "TỐI ƯU: CHỐT NGUỒN..." ở đáy.',
    purposeInManual: 'Hướng dẫn thao tác nhập báo giá thực tế trước khi duyệt nhập lô.',
  },
  {
    id: 'scr-3',
    code: 'IMG-03',
    targetWeb: 'Web 02 · SMART SHOP (/shop-manager.html)',
    screenTitle: 'Danh sách Đủ 6 SKU & Kiểm soát Tồn kho thực tế',
    captureInstruction: 'Chụp bảng sản phẩm hiển thị đủ 6 SKU chuẩn (kèm ảnh Tranh cát 3D & Pha lê B2B) với cột Tồn kho, Giá vốn, Giá bán và trạng thái "Mở bán Web".',
    purposeInManual: 'Xác nhận dữ liệu Studio đã chảy đúng vào Sheet Products.',
  },
  {
    id: 'scr-4',
    code: 'IMG-04',
    targetWeb: 'Web 03 · Storefront (/storefront.html)',
    screenTitle: 'Giao diện Cửa hàng Công khai 6 SKU & Trang Đặt hàng',
    captureInstruction: 'Chụp lưới sản phẩm Storefront hiển thị đủ 6 mã chuẩn sạch ảnh thương hiệu THE DAIKY MIX + nút Thêm giỏ hàng.',
    purposeInManual: 'Đối chiếu kết quả cuối cùng mà khách hàng nhìn thấy.',
  },
  {
    id: 'scr-5',
    code: 'IMG-05',
    targetWeb: 'Web 04 · Brand & Growth OS (/growth-os.html)',
    screenTitle: 'Khung AI doPost ("AI Gợi ý hành động" + "Công cụ xử lý") & 44 Góc Nội dung',
    captureInstruction: 'Chụp kết quả AI thử nghiệm ICE đang hiển thị + ô dán URL Web App + lưới thẻ nội dung 44 góc.',
    purposeInManual: 'Minh họa luồng gọi AI thật qua GAS `doPost` và Playbook không trùng ảnh.',
  },
  {
    id: 'scr-6',
    code: 'IMG-06',
    targetWeb: 'Web 05 · Báo cáo SP Mới (/product-report.html)',
    screenTitle: 'Chế độ Đối tác B2B/KOC (ẩn Giá vốn 1688) vs Nội bộ',
    captureInstruction: 'Chụp nút gạt Chế độ Đối tác và bảng xếp hạng Turnkey vs Hybrid.',
    purposeInManual: 'Lưu ý quy chuẩn bảo mật giá nhập trước khi gửi file PDF cho KOC/B2B.',
  },
  {
    id: 'scr-7',
    code: 'IMG-07',
    targetWeb: 'Google Apps Script · Deployment',
    screenTitle: 'Cấu hình Script Properties (`GEMINI_API_KEY`) & Link `/exec`',
    captureInstruction: 'Chụp màn hình Project Settings -> Script Properties (che bớt giá trị key) và hộp thoại Manage deployments.',
    purposeInManual: 'Tài liệu hướng dẫn nhân sự mới Deploy không tạo nhầm link `/dev`.',
  },
  {
    id: 'scr-8',
    code: 'IMG-08',
    targetWeb: 'Google Sheets · Database 11 Bảng',
    screenTitle: 'Thanh Tab 11 Bảng Dữ liệu Lõi & Tab `AuditLogs`',
    captureInstruction: 'Chụp đáy màn hình Google Sheet thấy đủ 11 tab và vài dòng log `UPSERT_STUDIO_PRODUCT`.',
    purposeInManual: 'Làm mẫu đối chiếu khi kiểm tra lỗi đồng bộ CSDL.',
  },
];

export const DATA_WORKFLOW_BRANCHES: DataWorkflowBranch[] = [
  {
    id: 'branch-sync',
    code: 'NHÁNH A',
    title: 'Studio → Shop Manager → Storefront (Đồng bộ Sản phẩm 3 Lớp)',
    trigger: 'Founder đổi Trạng thái (`active`/`paused`), Giá bán, Ảnh bìa hoặc BOM trên Web Studio.',
    pipelineSteps: [
      '1. `WorkspaceContext.updateProductWorkspace()` kiểm tra `syncTriggerFields` khi đổi trạng thái, giá, ảnh, kích thước hoặc BOM.',
      '2. Ánh xạ `status === "active"` -> `publishStatus: "published"`, còn lại -> `"hidden"` (GAS `Code.gs` ghi `"discontinued"` nếu ngừng bán).',
      '3. Lớp 1 gọi `broadcastRealtimeSync()` (`BroadcastChannel("tdm_realtime_sync_v1")` + `localStorage` ping) (<50ms).',
      '4. Lớp 2 gọi `POST /api/shop/sync-products` (`mode: "upsert"`) + Firestore + `tdm_products_v1` + GAS `saveProduct()`.',
      '5. Khi Studio lưu full snapshot lên sheet `WorkspaceSync`, GAS tự chạy `syncWorkspaceProductsToShopSheet_()`.',
    ],
    targetStorage: 'Sheet `Products` + `WorkspaceSync` + `.data/store-state.json` + Firestore',
    failureImpact: 'Bật "Đang kinh doanh" trên Studio nhưng khách vào Storefront không thấy hàng.',
    quickRecovery: 'Kiểm tra tab Network (`sync-products`) -> kiểm tra `publishStatus` -> kiểm tra sheet `AuditLogs`.',
  },
  {
    id: 'branch-orders',
    code: 'NHÁNH B',
    title: 'Storefront Đặt hàng → Giữ kho (`Reservations`) → Sổ cái (`Finance`)',
    trigger: 'Khách đặt đơn trên Storefront hoặc Nhân viên tạo đơn tại SMART SHOP.',
    pipelineSteps: [
      '1. Client gửi danh sách `sku` & `qty` (server/GAS tự tra lại `selling_price` chống sửa giá trình duyệt).',
      '2. `LockService.getScriptLock()` khóa ghi 15s tránh 2 người mua trùng cái cuối cùng.',
      '3. Tạo dòng trong `Orders`, chi tiết `OrderItems`, và phiếu giữ kho `Reservations`.',
      '4. Khi xác nhận đơn/giao hàng, trừ `Inventory.on_hand` và ghi thu nhập vào `Finance`.',
    ],
    targetStorage: 'Sheet `Orders`, `OrderItems`, `Inventory`, `Reservations`, `Finance`',
    failureImpact: 'Bán vượt số lượng phôi đang có hoặc lệch lợi nhuận gộp cuối tháng.',
    quickRecovery: 'Xem khóa lock GAS & đối chiếu mã đơn trong tab `Reservations` vs `Inventory`.',
  },
  {
    id: 'branch-ai',
    code: 'NHÁNH C',
    title: 'Brand & Growth OS → Google Apps Script `doPost(e)` → Gemini API',
    trigger: 'Founder bấm nút "AI Gợi ý hành động" hoặc "Mở công cụ xử lý".',
    pipelineSteps: [
      '1. UI đóng gói JSON gồm `pillars`, `weakestPillar`, `economics` (`cm2`, `cm3`, `breakEvenRoas`) & `experiments`.',
      '2. Gửi `fetch(gasAiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" } })` để né CORS Preflight.',
      '3. GAS `doPost(e)` đọc `e.postData.contents`, lấy `GEMINI_API_KEY` từ `Script Properties`.',
      '4. Gọi Gemini JSON schema -> trả `{ ok: true, suggestion | playbook }`, UI lưu vĩnh viễn vào `latestAiIce` / `latestActionPlaybook`.',
    ],
    targetStorage: 'Script Properties (`GEMINI_API_KEY`) + `localStorage` + Sheet `GrowthOs`',
    failureImpact: 'Lỗi CORS đỏ Console hoặc lộ API key nếu viết thẳng vào file React.',
    quickRecovery: 'Tuyệt đối dùng `text/plain`, kiểm tra link là `/exec` (không phải `/dev`) và đã bật quyền `Anyone`.',
  },
  {
    id: 'branch-chunk',
    code: 'NHÁNH D',
    title: 'Lưu Trữ Phiên Bản Độc Lập Bằng Chunking 38.000 Ký tự',
    trigger: 'Lưu Snapshot dài (Studio 44 ảnh, Checklist Sổ tay kèm ảnh Upload) lên Google Sheets.',
    pipelineSteps: [
      '1. Serialize toàn bộ state JSON cần lưu thành 1 chuỗi văn bản.',
      '2. Google Sheets giới hạn tối đa 50.000 ký tự/ô -> Code chia thành từng khúc `CHUNK_SIZE = 38000`.',
      '3. Ghi `meta_updated_at` ở dòng 2 và lần lượt `chunk_0`, `chunk_1`, ... xuống các dòng kế tiếp.',
      '4. Khi tải trang, GAS đọc toàn bộ `chunk_*` ghép lại (`chunks.join("")`) và `JSON.parse()` trả về UI.',
    ],
    targetStorage: '`WorkspaceSync` · `GrowthOs` · `TDM_TimelineDB` · `TDM_ProductReportDB` · `SoTayKyThuatV2`',
    failureImpact: 'Mất dữ liệu hoặc lỗi `Exceeds max cell length 50000 characters` khi dữ liệu dài ra.',
    quickRecovery: 'Không bao giờ giảm `CHUNK_SIZE` dưới 1000 hoặc vượt 45000; ảnh upload phải nén < 150KB trước khi lưu.',
  },
];

export const CODE_BEFORE_AFTER_DIFFS: CodeBeforeAfterDiff[] = [
  {
    id: 'diff-1',
    title: '1. Server Sync ghi đè mất SKU -> Chuyển sang Upsert giữ nguyên cửa hàng',
    filePath: 'server.ts · /api/shop/sync-products',
    problemSolved: 'Trước đây khi Studio sync 1 SKU, server xóa nhầm toàn bộ danh sách SKU còn lại và làm thiếu mã hàng trên `.data/store-state.json`.',
    beforeCode: `// CODE BAN ĐẦU (GÂY LỖI MẤT SKU CŨ):
state.products = incomingProducts.map(item => ({
  ...item,
  sku: item.sku.toUpperCase()
}));`,
    afterCode: `// CODE ĐÃ CHỈNH SỬA (UPSERT AN TOÀN + GIỮ DỮ LIỆU CŨ):
const isUpsertMode = String(body.mode || 'replace').trim().toLowerCase() === 'upsert';
const existingBySku = new Map(state.products.map((p) => [p.sku.toUpperCase(), p]));
const nextProductsMap = isUpsertMode
  ? new Map<string, CentralProduct>(existingBySku)
  : new Map<string, CentralProduct>();

for (const item of incomingProducts) {
  const sku = String(item?.sku || '').trim().toUpperCase();
  if (!sku) continue;
  const prev = existingBySku.get(sku);
  nextProductsMap.set(sku, {
    ...prev,
    ...item,
    sku,
    publishStatus: validPub,
    updatedAt: nowIso,
  });
}
if (nextProductsMap.size > 0) state.products = Array.from(nextProductsMap.values());`,
  },
  {
    id: 'diff-2',
    title: '2. Shop Manager giữ cache giá cũ -> Bật cờ preferRemoteFields khi Studio vừa đồng bộ',
    filePath: 'src/ShopManagerApp.tsx · pullCentralStoreBridge()',
    problemSolved: 'Trước đây nếu `tdm_products_v1` đã có trong `localStorage`, khi Studio đổi tên, ảnh bìa hoặc giá bán mới thì Shop Manager vẫn ưu tiên cache cũ.',
    beforeCode: `// CODE BAN ĐẦU (CACHE CŨ ĐÈ DỮ LIỆU STUDIO MỚI):
const merged = prev.map((localP) => {
  const remote = bridgeMap.get(localP.sku.toUpperCase());
  return remote ? { ...remote, ...localP } : localP;
});`,
    afterCode: `// CODE ĐÃ CHỈNH SỬA (CẬP NHẬT TÊN/GIÁ/ẢNH/KÍCH THƯỚC KHI NHẬN PING):
const merged = prev.map((localP) => {
  const remote = bridgeMap.get(localP.sku.toUpperCase());
  if (!remote) return localP;
  return {
    ...localP,
    name: preferRemoteFields ? remote.name || localP.name : localP.name,
    cost_price: preferRemoteFields && Number(remote.cost_price) > 0 ? Number(remote.cost_price) : localP.cost_price,
    selling_price: preferRemoteFields && Number(remote.selling_price) > 0 ? Number(remote.selling_price) : localP.selling_price,
    publishStatus: remote.publishStatus || localP.publishStatus || 'published',
    reserved_stock: Number(remote.reserved_stock || 0),
    image: preferRemoteFields || brokenRemoteImg ? remote.image || localP.image : localP.image || remote.image,
    dimensions: preferRemoteFields ? remote.dimensions || localP.dimensions : localP.dimensions || remote.dimensions,
  };
});`,
  },
  {
    id: 'diff-3',
    title: '3. Gọi Google Apps Script `doPost` bị chặn CORS Preflight -> Dùng `text/plain`',
    filePath: 'src/GrowthOsApp.tsx · callGrowthAiEndpoint() & Code.gs doPost(e)',
    problemSolved: 'Trình duyệt tự bắn request `OPTIONS` nếu gửi `application/json` sang `script.google.com`, nhưng GAS không trả header cho `OPTIONS` nên bị lỗi mạng.',
    beforeCode: `// CODE BAN ĐẦU (BỊ CORS CHẶN TRÊN TRÌNH DUYỆT):
fetch(gasWebAppUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ action: 'suggest_ice', payload })
});`,
    afterCode: `// CODE ĐÃ CHỈNH SỬA (CHẠY MƯỢT KHÔNG CẦN PREFLIGHT OPTIONS):
fetch(gasWebAppUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify({ action: 'suggest_ice', payload })
});

// Phía Google Apps Script vẫn parse JSON bình thường:
function doPost(e) {
  var body = JSON.parse(e.postData.contents || '{}');
  var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  ...
}`,
  },
];

export const DEPLOY_COMPARISON_TABLE: DeployComparisonEntry[] = [
  {
    id: 'dep-shared',
    projectName: 'HỆ LÕI CHUNG (4 Web + DB 11 Bảng)',
    deployType: 'DEPLOY CHUNG (Shared Multi-Web)',
    folderPath: 'gas-deploy/',
    includedWebs: 'Studio (/) · SMART SHOP (?page=shop) · Storefront (?page=store) · Brand & Growth OS (?page=growth)',
    databaseModel: 'Dùng chung 1 Google Sheet gồm 11 Tab (`Products`, `Orders`, `WorkspaceSync`, `GrowthOs`, ...)',
    buildCommand: 'npm run build:gas',
    whenToRedeploy: 'Khi sửa giao diện Studio, giá/tồn kho Shop Manager, giỏ hàng Storefront, 44 góc nội dung Growth OS, hoặc hàm `Code.gs` lõi.',
    deploySteps: 'Vào 1 Project GAS chính -> Dán các file trong `gas-deploy/` (Code.gs, Shell.html, StudioApp.html, ShopApp.html, StoreApp.html, GrowthApp.html, Assets1.html, Assets2.html) -> Manage deployments -> Edit -> New version -> giữ nguyên URL `/exec`.',
  },
  {
    id: 'dep-report',
    projectName: 'Web Báo cáo Sản phẩm Mới',
    deployType: 'DEPLOY RIÊNG (Standalone 3-File)',
    folderPath: 'gas-product-report-only/',
    includedWebs: 'Chỉ 1 Web duy nhất: Báo cáo Chiến lược & Nguồn hàng SP Mới (`/product-report.html`)',
    databaseModel: 'Tự tạo 1 Google Sheet độc lập `TDM_ProductReportDB` (không đụng 11 bảng bán hàng).',
    buildCommand: 'node scripts/build-gas-product-report.mjs',
    whenToRedeploy: 'Khi thêm ý tưởng sản phẩm mới hoặc chỉnh chế độ ẩn giá vốn gửi Đối tác B2B/KOC.',
    deploySteps: 'Tạo Project GAS riêng -> Copy đúng 3 file `Code.gs`, `Shell.html`, `ReportApp.html` -> Chạy `setupProductReportDatabase()` 1 lần -> Deploy Web App lấy link riêng gửi Sếp/Đối tác.',
  },
  {
    id: 'dep-timeline',
    projectName: 'Web Timeline 60 Ngày Tinh gọn',
    deployType: 'DEPLOY RIÊNG (Standalone 3-File)',
    folderPath: 'gas-timeline-only/',
    includedWebs: 'Chỉ 1 Web duy nhất: Lộ trình Triển khai & Kiểm soát Vốn 16–20tr (`/timeline.html`)',
    databaseModel: 'Tự tạo 1 Google Sheet độc lập `TDM_TimelineDB` (tách biệt dữ liệu vận hành).',
    buildCommand: 'node scripts/build-gas-timeline.mjs',
    whenToRedeploy: 'Khi điều chỉnh các mốc tuần test mẫu T12/2026 & mở bán Tết/Valentine 2027.',
    deploySteps: 'Tạo Project GAS riêng -> Copy `Code.gs`, `Shell.html`, `TimelineApp.html` -> Chạy hàm khởi tạo Sheet 1 lần -> Deploy Web App độc lập.',
  },
  {
    id: 'dep-manual',
    projectName: 'Web Sổ tay Kỹ thuật V2.0',
    deployType: 'DEPLOY RIÊNG (Standalone 3-File)',
    folderPath: 'gas-technical-manual-only/',
    includedWebs: 'Chỉ 1 Web duy nhất: Sổ tay Kỹ thuật & Tự sửa Code GAS (`/technical-manual.html`)',
    databaseModel: 'Tự tạo 1 Google Sheet độc lập `SoTayKyThuatV2` lưu Checklist nghiệm thu & ảnh chụp đính kèm.',
    buildCommand: 'npm run build:gas-manual',
    whenToRedeploy: 'Khi bổ sung ảnh chụp màn hình mới, cập nhật sơ đồ Workflow hoặc Before/After Code Diff.',
    deploySteps: 'Tạo Project GAS riêng -> Copy 3 file `Code.gs`, `Shell.html`, `TechnicalManualApp.html` -> Chạy `setupTechnicalManualDatabase()` -> Deploy Web App (`Anyone` hoặc `Only myself`).',
  },
];

export const STATUS_MAPPING_RULES: StatusMappingRule[] = [
  {
    id: 'map-active',
    studioStatus: 'active',
    studioLabel: 'Đang kinh doanh',
    shopPublishStatus: 'published',
    shopLabel: 'Mở bán Web',
    storefrontBehavior: 'Hiển thị công khai trên Storefront, cho phép thêm giỏ hàng & tạo đơn giữ kho.',
    dataPreserved: 'Giữ nguyên tồn kho thực tế trong Shop Manager và đồng bộ giá bán / COGS mới nhất.',
  },
  {
    id: 'map-research',
    studioStatus: 'research',
    studioLabel: 'Đang R&D / Thử mẫu',
    shopPublishStatus: 'hidden',
    shopLabel: 'Đang ẩn',
    storefrontBehavior: 'Ẩn khỏi Storefront công khai để tránh khách đặt nhầm khi chưa chốt mẫu.',
    dataPreserved: 'Giữ nguyên BOM, cấu trúc giá, lịch sử nhập xuất và bảng dự toán trong Studio.',
  },
  {
    id: 'map-paused',
    studioStatus: 'paused',
    studioLabel: 'Tạm dừng bán',
    shopPublishStatus: 'hidden',
    shopLabel: 'Đang ẩn',
    storefrontBehavior: 'Gỡ khỏi trang chủ cửa hàng, API chi tiết trả về trạng thái chưa mở bán.',
    dataPreserved: 'Bảo toàn toàn bộ đơn hàng cũ, mã tra cứu khách hàng và dữ liệu tài chính.',
  },
  {
    id: 'map-archived',
    studioStatus: 'archived',
    studioLabel: 'Lưu trữ',
    shopPublishStatus: 'hidden',
    shopLabel: 'Đang ẩn',
    storefrontBehavior: 'Không hiển thị trên danh mục Storefront và bộ lọc công khai.',
    dataPreserved: 'Lưu hồ sơ nghiên cứu & bảng kiểm QC để tra cứu hoặc nhân bản về sau.',
  },
  {
    id: 'map-discontinued',
    studioStatus: 'discontinued',
    studioLabel: 'Ngừng kinh doanh',
    shopPublishStatus: 'hidden',
    shopLabel: 'Đang ẩn',
    storefrontBehavior: 'Ngừng nhận đơn mới qua Web Storefront.',
    dataPreserved: 'Giữ lịch sử đối soát hoàn thành & sổ thu chi phục vụ quyết toán.',
  },
];

export const THREE_SYNC_LAYERS: SyncLayerSpec[] = [
  {
    id: 'layer-1',
    layerOrder: 'Lớp 1',
    title: 'Instant Tab Sync (Đồng bộ tức thì giữa các tab)',
    latency: '< 50ms',
    transport: "BroadcastChannel('tdm_realtime_sync_v1') + window.storage ('tdm_realtime_sync_ping_v1')",
    entryFile: 'src/utils/realtimeSync.ts',
    entryFunction: 'broadcastRealtimeSync()',
    payloadFields: ['source (studio|shop|storefront)', 'sku', 'at'],
    description:
      'Ngay khi Founder đổi trạng thái hoặc giá bán trên Web Studio/Shop Manager, src/utils/realtimeSync.ts phát tín hiệu đồng thời qua BroadcastChannel và localStorage ping để tab đang mở cạnh nhau tự làm mới không cần F5.',
  },
  {
    id: 'layer-2',
    layerOrder: 'Lớp 2',
    title: 'Server & Cloud Upsert Sync (Đồng bộ trung tâm & Cloud)',
    latency: '150–400ms',
    transport: 'POST /api/shop/sync-products (mode: upsert) + Firestore workspaces/{id}/shopProducts + GAS saveProduct',
    entryFile: 'src/context/WorkspaceContext.tsx · server.ts',
    entryFunction: 'syncProductFinanceToShop() -> app.post(/api/shop/sync-products)',
    payloadFields: [
      'sku',
      'name',
      'cost_price',
      'selling_price',
      'publishStatus',
      'image',
      'description',
      'dimensions',
      'highlights',
      'updatedAt',
    ],
    description:
      'Chế độ mode: "upsert" trên Express server ghép bản ghi theo mã SKU viết hoa mà không làm mất các SKU đang bán khác. Đồng thời ghi đủ publishStatus, ảnh bìa và kích thước vào Firestore và localStorage tdm_products_v1.',
  },
  {
    id: 'layer-3',
    layerOrder: 'Lớp 3',
    title: 'Polling & Wake Refresh (Tự phục hồi khi chuyển thiết bị)',
    latency: '15 giây / khi quay lại tab',
    transport: 'window focus + document visibilitychange + Storefront background silent polling (15000ms)',
    entryFile: 'src/ShopManagerApp.tsx · src/StorefrontApp.tsx',
    entryFunction: 'pullCentralStoreBridge(true, true) · fetchCatalog(true)',
    payloadFields: ['GET /api/shop/bridge-state', 'GET /api/store/products', 'GAS getStorefrontCatalog'],
    description:
      'Storefront làm mới im lặng mỗi 15 giây (không bật skeleton nhấp nháy); cả Shop Manager và Storefront đều tự kéo dữ liệu mới ngay khi cửa sổ lấy lại tiêu điểm (focus/visibilitychange) hoặc nhận ping từ BroadcastChannel.',
  },
];

export const GAS_CROSS_SYNC_COLUMNS: GasCrossSyncColumn[] = [
  {
    columnName: 'publish_status',
    sourceStudioField: "p.status === 'active' | 'discontinued'",
    transformationRule: "Ánh xạ thành 'published' khi status là 'active', 'discontinued' khi ngừng bán, còn lại là 'hidden'.",
    consumerUsage: "Hàm getStorefrontCatalog_() chỉ lọc dòng có publish_status === 'published'.",
  },
  {
    columnName: 'selling_price',
    sourceStudioField: 'p.sellingPrice',
    transformationRule: 'Số nguyên dương (VNĐ), làm sạch >= 0.',
    consumerUsage: 'Storefront tính giá hiển thị và server/GAS tính lại tổng tiền khi tạo đơn.',
  },
  {
    columnName: 'cost_price',
    sourceStudioField: 'effectiveBom + packagingExtraVnd + shippingSubsidyVnd',
    transformationRule: 'Tự tính tổng BOM (trừ công tự ráp nếu bật selfAssemble) + phụ phí đóng gói & hỗ trợ ship.',
    consumerUsage: 'Shop Manager tính biên lợi nhuận gộp và cảnh báo giá vốn.',
  },
  {
    columnName: 'image',
    sourceStudioField: 'p.coverImage',
    transformationRule: 'Giữ nguyên đường dẫn /src/assets/images/... hoặc Data URL đã nén.',
    consumerUsage: 'Hiển thị ảnh thẻ sản phẩm & thư viện chi tiết trên Storefront.',
  },
  {
    columnName: 'dimensions',
    sourceStudioField: 'p.dimensions',
    transformationRule: 'Chuỗi kích thước chuẩn của sản phẩm (VD: 12×12×12cm).',
    consumerUsage: 'In lên thẻ thông số kỹ thuật của Storefront và bảng Shop Manager.',
  },
  {
    columnName: 'highlights_json',
    sourceStudioField: 'p.highlights',
    transformationRule: 'Lưu mảng JSON các điểm nổi bật chuẩn sản phẩm.',
    consumerUsage: 'Hiển thị danh sách lợi ích ngắn gọn trên trang chi tiết Storefront.',
  },
];

export const CODE_SNIPPETS: CodeSnippetSpec[] = [
  {
    id: 'snip-update-workspace',
    chapter: 'sync',
    title: 'Tự động kích hoạt đồng bộ khi đổi trạng thái hoặc giá ở Studio',
    filePath: 'src/context/WorkspaceContext.tsx',
    lineRef: 'updateProductWorkspace()',
    summary:
      'Bất cứ khi nào trạng thái (status), giá bán (sellingPrice), tên, kích thước, ảnh bìa hoặc BOM thay đổi, WorkspaceContext tự tính bản ghi mới và gọi syncProductFinanceToShop(nextProd).',
    language: 'typescript',
    code: `const currentTarget = productsRef.current.find((p) => p.id === productId);
const nextProduct: ProductWorkspace | null = currentTarget ? {...currentTarget, ...cleanPatch} : null;

setProducts((prev) => prev.map((p) => (p.id === productId ? {...p, ...cleanPatch} : p)));
scheduleSheetSync();

const syncTriggerFields: Array<keyof ProductWorkspace> = [
  'status', 'sellingPrice', 'costPrice', 'bomItems', 'financeConfig',
  'name', 'category', 'dimensions', 'coverImage', 'highlights', 'initialStock', 'minStock',
];
const shouldPushToShopAndStore = syncTriggerFields.some((k) => cleanPatch[k] !== undefined);
if (nextProduct && shouldPushToShopAndStore) {
  await syncProductFinanceToShop(nextProduct).catch(() => {});
}`,
  },
  {
    id: 'snip-upsert-server',
    chapter: 'sync',
    title: 'Server Upsert SKU không ghi đè mất các mã hàng đang bán',
    filePath: 'server.ts',
    lineRef: "app.post('/api/shop/sync-products')",
    summary:
      "Khi body.mode === 'upsert', Express khởi tạo Map từ state.products hiện tại rồi ghép theo mã SKU viết hoa, giữ nguyên các SKU khác trong cửa hàng.",
    language: 'typescript',
    code: `const isUpsertMode = String(body.mode || 'replace').trim().toLowerCase() === 'upsert';
const existingBySku = new Map(state.products.map((p) => [p.sku.toUpperCase(), p]));
const nextProductsMap = isUpsertMode ? new Map(existingBySku) : new Map();

for (const item of incomingProducts) {
  const sku = String(item?.sku || '').trim().toUpperCase();
  if (!sku) continue;
  const prev = existingBySku.get(sku);
  nextProductsMap.set(sku, {
    ...prev,
    ...item,
    sku,
    publishStatus: validPub,
    updatedAt: nowIso,
  });
}
if (nextProductsMap.size > 0) state.products = Array.from(nextProductsMap.values());`,
  },
  {
    id: 'snip-gas-cross-sync',
    chapter: 'gas',
    title: 'Đồng bộ chéo WorkspaceSync sang bảng Products trên GAS',
    filePath: 'gas-deploy/Code.gs',
    lineRef: 'syncWorkspaceProductsToShopSheet_()',
    summary:
      'Sau khi ghi snapshot chunk vào sheet WorkspaceSync, GAS duyệt toàn bộ danh sách sản phẩm và gọi saveProduct() với publish_status, COGS thực tế, ảnh bìa và kích thước chuẩn.',
    language: 'javascript',
    code: `function syncWorkspaceProductsToShopSheet_(snapshotObj) {
  if (!snapshotObj || !Array.isArray(snapshotObj.products)) return 0;
  let synced = 0;
  snapshotObj.products.forEach(function (p) {
    if (!p || !String(p.sku || "").trim() || !String(p.name || "").trim()) return;
    const bomSum = (Array.isArray(p.bomItems) ? p.bomItems : []).reduce(function (s, b) {
      return s + Number((b && b.cost) || 0);
    }, 0);
    const pubStatus = p.status === "active" ? "published" : (p.status === "discontinued" ? "discontinued" : "hidden");
    saveProduct({
      sku: String(p.sku).trim().toUpperCase(),
      name: String(p.name).trim(),
      cost_price: bomSum || Number(p.costPrice || 0),
      selling_price: Number(p.sellingPrice || 0),
      publishStatus: pubStatus,
      dimensions: String(p.dimensions || ""),
      image: String(p.coverImage || ""),
      highlights: Array.isArray(p.highlights) ? p.highlights : []
    });
    synced++;
  });
  return synced;
}`,
  },
  {
    id: 'snip-gas-deploy-cmd',
    chapter: 'gas',
    title: 'Lệnh đóng gói lại bộ GAS giữ nguyên URL /exec đang chạy',
    filePath: 'package.json',
    lineRef: 'build:gas · build:gas-report · build:gas-manual',
    summary:
      'Chạy lệnh đóng gói sau khi sửa code Frontend, sau đó mở Apps Script -> Deploy -> Manage deployments -> Edit (biểu tượng bút) -> Version: New version để giữ nguyên URL /exec cũ.',
    language: 'bash',
    code: `# 1. Đóng gói hệ sinh thái chung 4 Web (Studio, Shop, Store, Growth OS)
npm run build:gas

# 2. Đóng gói Web Báo cáo Sản phẩm Mới độc lập (3 file)
node scripts/build-gas-product-report.mjs

# 3. Đóng gói Web Sổ tay Kỹ thuật V2.0 độc lập (3 file)
npm run build:gas-manual`,
  },
];

export const TROUBLESHOOTING_CASES: TroubleshootingCase[] = [
  {
    id: 'err-1',
    code: 'LỖI 01',
    branchId: 'branch-sync',
    branchLabel: 'Nhánh A · Đồng bộ Sản phẩm',
    symptom: 'Studio đã đổi sang "Đang kinh doanh" nhưng Storefront vẫn báo hết / không thấy sản phẩm',
    rootCause:
      'Payload gửi sang Shop/Server bị thiếu trường publishStatus hoặc hàm cập nhật Workspace không gọi syncProductFinanceToShop().',
    fileLocation: 'src/context/WorkspaceContext.tsx -> updateProductWorkspace() & syncProductFinanceToShop()',
    devtoolsCheck:
      'Mở Chrome DevTools (F12) -> tab Network -> lọc "sync-products" -> xem Request Payload có trường publishStatus: "published" hay không.',
    sheetOrServerCheck:
      'Kiểm tra tab AuditLogs trong Google Sheet hoặc .data/store-state.json xem có dòng SYNC_PRODUCTS_CATALOG mới nhất.',
    fixAction:
      'Kiểm tra chắc chắn status === "active" ánh xạ đúng thành publishStatus: "published" và response trả HTTP 200.',
    severity: 'high',
  },
  {
    id: 'err-2',
    code: 'LỖI 02',
    branchId: 'branch-sync',
    branchLabel: 'Nhánh A · Đồng bộ Sản phẩm',
    symptom: 'Storefront đã đổi giá nhưng Shop Manager vẫn hiện giá bán & tên sản phẩm cũ',
    rootCause:
      'Hàm pullCentralStoreBridge trong ShopManagerApp giữ localP cũ nếu gọi với preferRemoteFields = false khi localStorage tdm_products_v1 đã có dữ liệu.',
    fileLocation: 'src/ShopManagerApp.tsx -> pullCentralStoreBridge(silent, preferRemoteFields)',
    devtoolsCheck:
      'Mở Network -> xem GET /api/shop/bridge-state đã trả giá selling_price mới chưa; mở Application -> Local Storage kiểm tra key tdm_products_v1.',
    sheetOrServerCheck:
      'Kiểm tra xem ShopManager đã nhận ping realtime để gọi pullCentralStoreBridge(true, true) chưa.',
    fixAction:
      'Gọi pullCentralStoreBridge(true, true) khi nhận subscribeRealtimeSync để ưu tiên cập nhật name, cost_price, selling_price, dimensions và image từ Studio/Bridge.',
    severity: 'high',
  },
  {
    id: 'err-3',
    code: 'LỖI 03',
    branchId: 'branch-sync',
    branchLabel: 'Nhánh A · Đồng bộ Sản phẩm',
    symptom: 'Mở sẵn tab Storefront nhưng đổi trạng thái ở tab Studio thì Storefront đứng im không tự cập nhật',
    rootCause:
      'Storefront chỉ gọi fetchCatalog() 1 lần khi mount trang, chưa gắn subscribeRealtimeSync(), visibilitychange hoặc silent polling 15 giây.',
    fileLocation: 'src/StorefrontApp.tsx -> useEffect() + fetchCatalog(silent) & src/utils/realtimeSync.ts',
    devtoolsCheck:
      'Mở tab Application -> Storage hoặc Console kiểm tra sự kiện storage cho khóa tdm_realtime_sync_ping_v1 khi Studio lưu.',
    sheetOrServerCheck:
      'Theo dõi tab Network mỗi 15 giây xem GET /api/store/products có chạy ngầm khi tab đang visible.',
    fixAction:
      'Đảm bảo Studio, Shop Manager và Storefront cùng dùng broadcastRealtimeSync / subscribeRealtimeSync trong src/utils/realtimeSync.ts và Storefront poll mỗi 15000ms không bật skeleton.',
    severity: 'medium',
  },
  {
    id: 'err-4',
    code: 'LỖI 04',
    branchId: 'branch-ai',
    branchLabel: 'Nhánh C · AI doPost & GAS',
    symptom: 'Bấm "AI Gợi ý hành động" / "Mở công cụ xử lý" báo lỗi CORS hoặc trả về HTML đăng nhập Google',
    rootCause:
      'Dán nhầm URL thử nghiệm kết thúc bằng /dev thay vì /exec, gửi header application/json gây OPTIONS preflight, hoặc khi Deploy quên chọn "Who has access: Anyone".',
    fileLocation: 'src/GrowthOsApp.tsx -> callGrowthAiEndpoint() & gas-deploy/Code.gs -> doPost(e)',
    devtoolsCheck:
      'Kiểm tra Console / Network: đảm bảo request POST dùng Content-Type: text/plain;charset=utf-8 và URL kết thúc bằng /exec.',
    sheetOrServerCheck:
      'Kiểm tra Project Settings -> Script Properties trong Apps Script xem đã có khóa GEMINI_API_KEY hay chưa.',
    fixAction:
      'Vào Apps Script -> Deploy -> Manage deployments -> copy đúng Web app URL đuôi /exec với quyền Anyone và kiểm tra GEMINI_API_KEY.',
    severity: 'high',
  },
  {
    id: 'err-5',
    code: 'LỖI 05',
    branchId: 'branch-orders',
    branchLabel: 'Nhánh B · Đơn hàng & Kho',
    symptom: 'Khách đặt đơn hỏa tốc thành công trên Storefront nhưng tồn kho khả dụng không giảm ngay',
    rootCause:
      'Đơn mới tạo ghi vào `Reservations` (giữ chỗ) và `Orders`, nhưng chưa kích hoạt trừ kho hoặc lock GAS đang bận quá 15 giây.',
    fileLocation: 'gas-deploy/Code.gs -> createStorefrontOrder_() & reserveInventory_()',
    devtoolsCheck:
      'Kiểm tra response JSON của POST /api/store/orders xem có trả `orderCode` và `reserved: true` không.',
    sheetOrServerCheck:
      'Mở Google Sheet kiểm tra đồng thời 3 tab `Orders`, `Reservations` và cột `reserved_qty` trong `Inventory`.',
    fixAction:
      'Đảm bảo `LockService.getScriptLock()` giải phóng trong khối `finally` và nút Hủy/Xác nhận đơn trong SMART SHOP cập nhật lại `reserved_qty`.',
    severity: 'high',
  },
  {
    id: 'err-6',
    code: 'LỖI 06',
    branchId: 'branch-chunk',
    branchLabel: 'Nhánh D · Chunk & Deploy GAS',
    symptom: 'Đã dán code mới vào Google Apps Script nhưng khi mở link cũ vẫn chạy logic cũ (hoặc báo tràn 50.000 ký tự)',
    rootCause:
      'Chỉ bấm Save (chưa chọn New version trong Manage deployments), hoặc lưu chuỗi JSON dài > 50K ký tự vào 1 ô Sheet không qua hàm chunk.',
    fileLocation: 'gas-deploy/Code.gs · gas-product-report-only/ · gas-technical-manual-only/',
    devtoolsCheck:
      'Gọi ?action=ping kiểm tra trường version trong JSON hoặc xem dung lượng ảnh đính kèm trước khi lưu chunk.',
    sheetOrServerCheck:
      'Mở Google Sheet kiểm tra xem các dòng `chunk_0`, `chunk_1` có vượt 45.000 ký tự mỗi dòng không.',
    fixAction:
      'Vào Deploy -> Manage deployments -> biểu tượng Edit -> Version chọn "New version" -> Deploy (tuyệt đối không tạo New deployment mới nếu muốn giữ URL /exec).',
    severity: 'medium',
  },
];

export const DEFAULT_DIAGNOSTIC_CHECKLIST: DiagnosticCheckItem[] = [
  {
    id: 'diag-1',
    group: 'Nhánh A · Studio -> Storefront',
    title: 'Đổi trạng thái sản phẩm sang "Đang kinh doanh" trong Studio',
    verificationTarget: 'POST /api/shop/sync-products (mode: upsert) trả 200 OK',
    expectedResult: 'Sản phẩm xuất hiện trên /storefront.html trong < 1 giây (cùng trình duyệt) hoặc tối đa 15 giây (thiết bị khác).',
  },
  {
    id: 'diag-2',
    group: 'Nhánh A · Studio -> Storefront',
    title: 'Chuyển trạng thái sản phẩm sang "Tạm dừng" hoặc "Đang R&D"',
    verificationTarget: 'GET /api/store/products không còn trả SKU đó',
    expectedResult: 'Sản phẩm biến mất khỏi Storefront công khai nhưng vẫn còn nguyên dữ liệu trong Studio và Shop Manager.',
  },
  {
    id: 'diag-3',
    group: 'Nhánh A · Giá & Ảnh',
    title: 'Sửa giá bán hoặc ảnh bìa ở Studio / Shop Manager',
    verificationTarget: 'pullCentralStoreBridge(true, true) cập nhật giá bán, ảnh và tên mới nhất',
    expectedResult: 'Giá bán mới khớp giữa Studio, Shop Manager, Storefront và cột selling_price trong Google Sheet.',
  },
  {
    id: 'diag-4',
    group: 'Nhánh C · AI doPost Apps Script',
    title: 'Test nút "AI Gợi ý hành động" & "Mở công cụ xử lý" với URL /exec',
    verificationTarget: 'POST text/plain -> GAS doPost -> Gemini JSON',
    expectedResult: 'Hiển thị spinner đang tải, lưu kết quả gần nhất khi tải lại trang và hiện nút "Thử lại" nếu rút mạng.',
  },
  {
    id: 'diag-5',
    group: 'Nhánh B & D · Sheet Database',
    title: 'Kiểm tra đủ 11 Tab hệ lõi & 3 Google Sheet độc lập',
    verificationTarget: 'Mở file Google Sheet Database sau khi bấm đồng bộ',
    expectedResult: 'Đủ 11 bảng tại hệ lõi (`Products`..`GrowthOs`) và Chunking 38KB không lỗi tràn ô.',
  },
  {
    id: 'diag-6',
    group: 'Phân hệ Độc lập',
    title: 'Kiểm tra Web Báo cáo Sản phẩm Mới (/product-report.html)',
    verificationTarget: 'Bật/tắt "Chế độ trình bày Đối tác B2B/KOC"',
    expectedResult: 'Ẩn toàn bộ giá vốn 1688, COGS, lãi ròng, cảnh báo nội bộ và mục Sourcing khi bật chế độ Đối tác.',
  },
];

export const PRODUCT_REPORT_MODULES: ProductReportModuleDoc[] = [
  {
    id: 'mod-1',
    order: 'Module 01',
    title: 'Tổng quan Xếp hạng & Chốt đơn Turnkey/Hybrid',
    audienceMode: 'Cả 2 chế độ',
    sourceFile: 'src/data/productReportData.ts',
    keyCapabilities: 'Xếp hạng ưu tiên đầu tư theo điểm tổng hợp, gắn nhãn chốt đơn rõ ràng cho mặt hàng đặt làm sẵn rẻ hơn tự ghép.',
  },
  {
    id: 'mod-2',
    order: 'Module 02',
    title: 'Hồ sơ 2 Nhóm Sản phẩm Tách biệt (Nhóm A & Nhóm B)',
    audienceMode: 'Cả 2 chế độ',
    sourceFile: 'src/ProductReportApp.tsx',
    keyCapabilities: 'Nhóm A (4 dòng tham chiếu từ ảnh mẫu NCC) tách bạch hoàn toàn với Nhóm B (sản phẩm mới độc lập, không ăn theo LumiCube).',
  },
  {
    id: 'mod-3',
    order: 'Module 03',
    title: 'Khác biệt Thị trường & So sánh Turnkey vs Hybrid',
    audienceMode: 'Cả 2 chế độ',
    sourceFile: 'src/ProductReportApp.tsx',
    keyCapabilities: 'Đối chiếu 2 phương án nhập sẵn (Turnkey) vs tự ghép VN (Hybrid) về chi phí, thời gian và độ dễ triển khai.',
  },
  {
    id: 'mod-4',
    order: 'Module 04',
    title: 'Ma trận SWOT & Chiến lược SO / ST / WO / WT',
    audienceMode: 'Chỉ Nội bộ',
    sourceFile: 'src/ProductReportApp.tsx',
    keyCapabilities: 'Phân tích điểm mạnh, điểm yếu, cơ hội và rủi ro vận hành thực tế cho từng nhóm sản phẩm.',
  },
  {
    id: 'mod-5',
    order: 'Module 05',
    title: '4 Mô hình Win-to-Win & Bộ mô phỏng Tài chính',
    audienceMode: 'Cả 2 chế độ',
    sourceFile: 'src/ProductReportApp.tsx',
    keyCapabilities: 'Mô phỏng doanh thu, chiết khấu đối tác/KOC và biên lợi nhuận chia sẻ theo từng gói hợp tác.',
  },
  {
    id: 'mod-6',
    order: 'Module 06',
    title: 'Sổ tay Nguồn 1688, Checklist 7 bước & Chi phí RMB/VND',
    audienceMode: 'Chỉ Nội bộ',
    sourceFile: 'src/data/productReportData.ts',
    keyCapabilities: 'Từ khóa tìm xưởng, checklist 7 bước nghiệm thu NCC và bảng quy đổi RMB -> VNĐ (tự ẩn khi bật Chế độ Đối tác).',
  },
  {
    id: 'mod-7',
    order: 'Module 07',
    title: 'Xuất Báo cáo PDF / Word (.docx) & Deploy GAS 3 file',
    audienceMode: 'Cả 2 chế độ',
    sourceFile: 'gas-product-report-only/ · scripts/build-gas-product-report.mjs',
    keyCapabilities: 'Xuất file PDF/Word tương thích chế độ Nội bộ hoặc Đối tác B2B, đóng gói tách rời chỉ với 3 file GAS.',
  },
];

export function buildTechnicalManualMarkdown(
  state: TechnicalManualState,
  scope: 'all' | 'doc1' | 'doc2' = 'all'
): string {
  const screenshotUploadedCount = DEFAULT_SCREENSHOT_ITEMS.filter(
    (item) => Boolean(state.screenshotUploads[item.id] || state.screenshotCheckedIds[item.id])
  ).length;

  const includeDoc1 = scope === 'all' || scope === 'doc1';
  const includeDoc2 = scope === 'all' || scope === 'doc2';

  const lines: string[] = [
    scope === 'doc1'
      ? '# TÀI LIỆU 01: HỒ SƠ TỔNG QUAN HỆ THỐNG THE DAIKY MIX — V2.0'
      : scope === 'doc2'
        ? '# TÀI LIỆU 02: SỔ TAY KỸ THUẬT & TỰ SỬA CODE GOOGLE APPS SCRIPT — V2.0'
        : '# SỔ TAY KỸ THUẬT & HỒ SƠ HỆ THỐNG THE DAIKY MIX — V2.0',
    '',
    `- Thời điểm xuất bản: ${new Date().toLocaleString('vi-VN')}`,
    '- Quy chuẩn SOP: Midnight Navy (#142238) & Trắng (#FFFFFF)',
    `- Ảnh chụp màn hình đã đính kèm/xác nhận: ${screenshotUploadedCount}/${DEFAULT_SCREENSHOT_ITEMS.length}`,
    '',
  ];

  if (includeDoc1) {
    lines.push(
      '---',
      '',
      '## TÀI LIỆU 01: HỒ SƠ TỔNG QUAN HỆ THỐNG V2.0',
      '',
      '### 01 & 02. Tổng quan Hệ sinh thái & Trải nghiệm Website Thực tế',
      '| Mã Web | Tên Phân hệ | Route / GAS | Nhóm Deploy | Trải nghiệm & Đối tượng |',
      '| :--- | :--- | :--- | :--- | :--- |',
      ...ECOSYSTEM_WEBS_V2.map(
        (w) =>
          `| ${w.index} | **${w.name}** | \`${w.webRoute}\` (${w.gasPageParam}) | ${w.deployGroup} | ${w.audience} — ${w.uxHighlights} |`
      ),
      '',
      '### 03. Kiến trúc Hệ thống Thực tế (Dual-Runtime)',
      '| Thành phần | Node.js / Express + React SPA | Google Apps Script (GAS Web App) |',
      '| :--- | :--- | :--- |',
      ...DUAL_RUNTIME_COMPARISON.map(
        (r) => `| **${r.criterion}** | ${r.nodeExpressRuntime} | ${r.gasRuntime} |`
      ),
      '',
      '### 04. Dữ liệu & Cấu trúc Google Sheets (11 Bảng Lõi + 3 DB Riêng)',
      '| Tên Tab | Phạm vi | Khóa chính | Cột trọng yếu & Mục đích |',
      '| :--- | :--- | :--- | :--- |',
      ...GOOGLE_SHEETS_SCHEMA_11.map(
        (t) => `| \`${t.tabName}\` | ${t.scope} | \`${t.primaryKey}\` | ${t.purpose} (${t.keyColumns}) |`
      ),
      '',
      '### 05. Chức năng Module & Đồng bộ Real-time 3 Lớp (Studio -> Shop -> Storefront)',
      ...STATUS_MAPPING_RULES.map(
        (r) =>
          `- Studio \`${r.studioStatus}\` (${r.studioLabel}) -> \`${r.shopPublishStatus}\` (${r.shopLabel}): ${r.storefrontBehavior}`
      ),
      '',
      ...THREE_SYNC_LAYERS.map(
        (l) => `- **${l.layerOrder} (${l.latency})**: ${l.title} — \`${l.transport}\``
      ),
      '',
      '### 06. Đánh giá, Giới hạn & Đề xuất Nâng cấp',
      ...SYSTEM_EVALUATION_AND_UPGRADES.map(
        (e) =>
          `- **${e.area} (${e.priority})**: Ưu điểm: ${e.strengths} | Giới hạn: ${e.currentLimits} | Nâng cấp: ${e.recommendedUpgrade}`
      ),
      '',
      '### 07. Danh mục Ảnh chụp Màn hình Cần Bổ sung',
      ...DEFAULT_SCREENSHOT_ITEMS.map((s) => {
        const hasImg = Boolean(state.screenshotUploads[s.id] || state.screenshotCheckedIds[s.id]);
        return `- [${hasImg ? 'x' : ' '}] **${s.code} (${s.targetWeb})**: ${s.screenTitle} — ${s.captureInstruction}`;
      }),
      ''
    );
  }

  if (includeDoc2) {
    lines.push(
      '---',
      '',
      '## TÀI LIỆU 02: SỔ TAY KỸ THUẬT & TỰ SỬA CODE GOOGLE APPS SCRIPT (DETAILS)',
      '',
      '### 01. Workflow 4 Nhánh Luồng Data Xử lý',
      ...DATA_WORKFLOW_BRANCHES.flatMap((b) => [
        `#### ${b.code}: ${b.title}`,
        `- Điểm kích hoạt: ${b.trigger}`,
        ...b.pipelineSteps.map((st) => `  - ${st}`),
        `- Lưu trữ đích: ${b.targetStorage}`,
      ]),
      '',
      '### 02. Playbook Xử lý Sự cố Chi tiết Theo Từng Nhánh',
      ...TROUBLESHOOTING_CASES.map(
        (c) =>
          `- **${c.code} [${c.branchLabel}]**: *${c.symptom}* -> Nguyên nhân: ${c.rootCause} | File: \`${c.fileLocation}\` | Xử lý: ${c.fixAction}`
      ),
      '',
      '### 03. Code Ban Đầu & Code Đã Chỉnh sửa (Before vs After)',
      ...CODE_BEFORE_AFTER_DIFFS.flatMap((d) => [
        `#### ${d.title} (\`${d.filePath}\`)`,
        d.problemSolved,
        '```typescript',
        d.afterCode,
        '```',
      ]),
      '',
      '### 04. Checklist Kiểm thử Nghiệm thu',
      ...DEFAULT_DIAGNOSTIC_CHECKLIST.map((item) => {
        const done = Boolean(state.checkedIds[item.id]);
        const note = state.notesById[item.id] ? ` (Ghi chú: ${state.notesById[item.id]})` : '';
        return `- [${done ? 'x' : ' '}] **${item.group} — ${item.title}**: ${item.expectedResult}${note}`;
      }),
      '',
      '### 05. Bảng Phân biệt Deploy Chung vs Deploy Riêng',
      '| Dự án | Kiểu Deploy | Thư mục & Lệnh Build | Phạm vi Web & Database |',
      '| :--- | :--- | :--- | :--- |',
      ...DEPLOY_COMPARISON_TABLE.map(
        (d) =>
          `| **${d.projectName}** | ${d.deployType} | \`${d.folderPath}\` (\`${d.buildCommand}\`) | ${d.includedWebs} — ${d.databaseModel} |`
      )
    );
  }

  return lines.join('\n');
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildTechnicalManualWordHtml(
  state: TechnicalManualState,
  scope: 'all' | 'doc1' | 'doc2' = 'all'
): string {
  const includeDoc1 = scope === 'all' || scope === 'doc1';
  const includeDoc2 = scope === 'all' || scope === 'doc2';

  const webRows = ECOSYSTEM_WEBS_V2.map(
    (w) => `
      <tr>
        <td><strong>${escapeHtml(w.index)}</strong><br/>${escapeHtml(w.name)}</td>
        <td><code>${escapeHtml(w.webRoute)}</code><br/>${escapeHtml(w.gasPageParam)}</td>
        <td>${escapeHtml(w.deployGroup)}</td>
        <td>${escapeHtml(w.audience)}<br/>${escapeHtml(w.uxHighlights)}</td>
      </tr>`
  ).join('');

  const sheetRows = GOOGLE_SHEETS_SCHEMA_11.map(
    (t) => `
      <tr>
        <td><code>${escapeHtml(t.tabName)}</code></td>
        <td>${escapeHtml(t.scope)}</td>
        <td><code>${escapeHtml(t.primaryKey)}</code></td>
        <td>${escapeHtml(t.purpose)}<br/><code>${escapeHtml(t.keyColumns)}</code></td>
      </tr>`
  ).join('');

  const statusRows = STATUS_MAPPING_RULES.map(
    (r) => `
      <tr>
        <td><code>${escapeHtml(r.studioStatus)}</code> (${escapeHtml(r.studioLabel)})</td>
        <td><code>${escapeHtml(r.shopPublishStatus)}</code> (${escapeHtml(r.shopLabel)})</td>
        <td>${escapeHtml(r.storefrontBehavior)}</td>
        <td>${escapeHtml(r.dataPreserved)}</td>
      </tr>`
  ).join('');

  const evalRows = SYSTEM_EVALUATION_AND_UPGRADES.map(
    (e) => `
      <tr>
        <td><strong>${escapeHtml(e.area)}</strong><br/>[${escapeHtml(e.priority)}]</td>
        <td>${escapeHtml(e.strengths)}</td>
        <td>${escapeHtml(e.currentLimits)}</td>
        <td>${escapeHtml(e.recommendedUpgrade)}</td>
      </tr>`
  ).join('');

  const branchRows = DATA_WORKFLOW_BRANCHES.map(
    (b) => `
      <tr>
        <td><strong>${escapeHtml(b.code)}</strong><br/>${escapeHtml(b.title)}</td>
        <td>${escapeHtml(b.trigger)}</td>
        <td>${b.pipelineSteps.map((s) => escapeHtml(s)).join('<br/>')}</td>
        <td>${escapeHtml(b.quickRecovery)}</td>
      </tr>`
  ).join('');

  const errRows = TROUBLESHOOTING_CASES.map(
    (c) => `
      <tr>
        <td><strong>${escapeHtml(c.code)}</strong><br/>${escapeHtml(c.branchLabel)}</td>
        <td>${escapeHtml(c.symptom)}</td>
        <td>${escapeHtml(c.rootCause)}</td>
        <td><strong>File:</strong> ${escapeHtml(c.fileLocation)}<br/><strong>Xử lý:</strong> ${escapeHtml(c.fixAction)}</td>
      </tr>`
  ).join('');

  const deployRows = DEPLOY_COMPARISON_TABLE.map(
    (d) => `
      <tr>
        <td><strong>${escapeHtml(d.projectName)}</strong><br/>${escapeHtml(d.deployType)}</td>
        <td><code>${escapeHtml(d.folderPath)}</code><br/><code>${escapeHtml(d.buildCommand)}</code></td>
        <td>${escapeHtml(d.includedWebs)}</td>
        <td>${escapeHtml(d.databaseModel)}<br/><em>Deploy:</em> ${escapeHtml(d.deploySteps)}</td>
      </tr>`
  ).join('');

  const diagRows = DEFAULT_DIAGNOSTIC_CHECKLIST.map((item) => {
    const done = Boolean(state.checkedIds[item.id]);
    const note = state.notesById[item.id] || '';
    return `
      <tr>
        <td>${done ? 'ĐÃ ĐẠT' : 'CHỜ KIỂM TRA'}</td>
        <td>${escapeHtml(item.group)}</td>
        <td><strong>${escapeHtml(item.title)}</strong><br/>${escapeHtml(item.expectedResult)}</td>
        <td>${escapeHtml(note || '—')}</td>
      </tr>`;
  }).join('');

  const docTitle =
    scope === 'doc1'
      ? 'Tài liệu 01: Hồ sơ Tổng quan Hệ thống V2.0'
      : scope === 'doc2'
        ? 'Tài liệu 02: Sổ tay Kỹ thuật & Tự sửa Code GAS V2.0'
        : 'Bộ Tài liệu Kỹ thuật Chuẩn SOP V2.0 (Tài liệu 01 & 02)';

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="vi">
<head>
<meta charset="utf-8" />
<title>THE DAIKY MIX — ${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; font-size: 10pt; color: #142238; line-height: 1.55; background: #FFFFFF; }
  .cover { text-align: center; padding: 28px 16px 24px; border-bottom: 1px solid #CBD5E1; margin-bottom: 20px; }
  .cover h1 { font-size: 20pt; color: #142238; margin: 0 0 8px 0; }
  .cover .sub { font-size: 10.5pt; color: #475569; margin: 0 0 14px 0; }
  .cover-rule { width: 90px; height: 2px; background-color: #142238; margin: 0 auto 14px auto; }
  h2 { font-size: 13.5pt; color: #142238; margin-top: 20px; margin-bottom: 8px; border-bottom: 1.5px solid #142238; padding-bottom: 4px; }
  h3 { font-size: 11pt; color: #142238; margin-top: 12px; margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 14px 0; }
  th { background-color: #142238; color: #FFFFFF; font-size: 9pt; text-align: left; padding: 6px 8px; border: 1px solid #142238; }
  td { font-size: 9pt; padding: 6px 8px; border: 1px solid #CBD5E1; vertical-align: top; color: #142238; }
  code { font-family: Consolas, monospace; font-size: 8.5pt; background-color: #F4F6F9; padding: 1px 4px; color: #142238; }
  .toc { background-color: #F4F6F9; border: 1px solid #CBD5E1; padding: 12px 16px; margin-bottom: 18px; }
</style>
</head>
<body>
  <div class="cover">
    <h1>${escapeHtml(docTitle)}</h1>
    <p class="sub">Thương hiệu: THE DAIKY MIX · Quy chuẩn SOP Navy (#142238) &amp; Trắng (#FFFFFF) · Ngày xuất: ${escapeHtml(new Date().toLocaleDateString('vi-VN'))}</p>
    <div class="cover-rule"></div>
  </div>

  <div class="toc">
    <strong>NỘI DUNG TÀI LIỆU</strong>
    <ol>
      ${includeDoc1 ? '<li><strong>Tài liệu 01:</strong> Hồ sơ Tổng quan Hệ thống V2.0 (7 Website, Dual-Runtime, 11 Bảng Google Sheets, Đồng bộ 3 Lớp, Đánh giá &amp; Ảnh chụp)</li>' : ''}
      ${includeDoc2 ? '<li><strong>Tài liệu 02:</strong> Sổ tay Kỹ thuật &amp; Tự Sửa Code Google Apps Script (Workflow 4 Nhánh, Sự cố theo nhánh, Code Before/After, Checklist &amp; Bảng Phân biệt Deploy)</li>' : ''}
    </ol>
  </div>

  ${
    includeDoc1
      ? `
  <h2>TÀI LIỆU 01. HỒ SƠ TỔNG QUAN HỆ THỐNG V2.0</h2>
  <h3>01 &amp; 02. Tổng quan &amp; Trải nghiệm 7 Website Thực tế</h3>
  <table><thead><tr><th>Web</th><th>Route / GAS</th><th>Kiểu Deploy</th><th>Đối tượng &amp; Trải nghiệm UX</th></tr></thead><tbody>${webRows}</tbody></table>

  <h3>04. Cấu trúc Google Sheets (11 Bảng Hệ Lõi + 3 DB Riêng)</h3>
  <table><thead><tr><th>Tab Google Sheet</th><th>Phạm vi</th><th>Khóa chính</th><th>Mục đích &amp; Cột trọng yếu</th></tr></thead><tbody>${sheetRows}</tbody></table>

  <h3>05. Quy tắc Đồng bộ Trạng thái Studio → Shop → Storefront</h3>
  <table><thead><tr><th>Studio Status</th><th>Shop / Storefront</th><th>Hành vi Storefront</th><th>Dữ liệu bảo toàn</th></tr></thead><tbody>${statusRows}</tbody></table>

  <h3>06. Đánh giá, Giới hạn &amp; Đề xuất Nâng cấp</h3>
  <table><thead><tr><th>Hạng mục</th><th>Điểm mạnh</th><th>Giới hạn hiện tại</th><th>Đề xuất nâng cấp</th></tr></thead><tbody>${evalRows}</tbody></table>
  `
      : ''
  }

  ${
    includeDoc2
      ? `
  <h2>TÀI LIỆU 02. SỔ TAY KỸ THUẬT &amp; TỰ SỬA CODE GAS (DETAILS)</h2>
  <h3>01. Workflow 4 Nhánh Luồng Data Xử lý</h3>
  <table><thead><tr><th>Nhánh</th><th>Kích hoạt</th><th>Các bước xử lý tuần tự</th><th>Khắc phục nhanh</th></tr></thead><tbody>${branchRows}</tbody></table>

  <h3>02. Sự cố &amp; Hướng giải quyết theo từng nhánh</h3>
  <table><thead><tr><th>Mã &amp; Nhánh</th><th>Hiện tượng</th><th>Nguyên nhân gốc</th><th>Vị trí file &amp; Cách xử lý</th></tr></thead><tbody>${errRows}</tbody></table>

  <h3>04. Checklist Kiểm thử Hệ thống Hiện tại</h3>
  <table><thead><tr><th>Trạng thái</th><th>Nhóm</th><th>Hạng mục</th><th>Ghi chú</th></tr></thead><tbody>${diagRows}</tbody></table>

  <h3>05. Bảng Phân biệt Deploy Chung vs Deploy Riêng</h3>
  <table><thead><tr><th>Dự án</th><th>Thư mục &amp; Build CLI</th><th>Web bên trong</th><th>Database &amp; Cách Deploy</th></tr></thead><tbody>${deployRows}</tbody></table>
  `
      : ''
  }
</body>
</html>`;
}
