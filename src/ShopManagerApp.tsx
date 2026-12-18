import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudOff,
  Coins,
  Compass,
  Download,
  ExternalLink,
  FileJson,
  LayoutGrid,
  Link2,
  LogIn,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Wallet,
  Warehouse,
  X,
} from 'lucide-react';
import {useWorkspace} from './context/WorkspaceContext';
import {SKU_BLUEPRINTS, STARTUP_BUDGET} from './data/dailyMixBlueprint';
import type {
  AuditLogEntry,
  OrderChannel,
  PaymentMethod,
  PaymentStatus,
  PublishStatus,
  ShopOrderStatus,
  StockReservationRecord,
  StoreAnalyticsSummary,
} from './types/system';
import {getJsonSafe} from './utils/apiClient';
import {
  callGas,
  getAiWorkforcePageUrl,
  getGrowthOsPageUrl,
  getStorefrontPageUrl,
  getStudioPageUrl,
  isRunningInGas,
  resolveAssetSrc,
  useGasAssetsReady,
} from './utils/gasBridge';
import {broadcastRealtimeSync, subscribeRealtimeSync} from './utils/realtimeSync';

type PageKey = 'dashboard' | 'products' | 'inventory' | 'orders' | 'finance' | 'audit';
type StickerKey = 'dashboard' | 'products' | 'inventory' | 'orders' | 'finance' | 'loading';
type DatePreset = 'all' | 'today' | '7d' | 'month' | 'custom';
type ChartMode = 'revenue' | 'cashflow';

type OrderStatus = ShopOrderStatus;

interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  cost_price: number;
  selling_price: number;
  min_stock: number;
  stock: number;
  publishStatus?: PublishStatus;
  description?: string;
  image?: string;
  dimensions?: string;
  reserved_stock?: number;
  dropshipMode?: boolean;
}

interface Order {
  id: string;
  order_code: string;
  order_date: string;
  customer: string;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  status: OrderStatus;
  channel?: OrderChannel;
  phone?: string;
  address?: string;
  province?: string;
  ward?: string;
  note?: string;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  carrier?: string;
  tracking_no?: string;
  idempotency_key?: string;
}

interface FinanceRecord {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  transaction_date: string;
  note: string;
}

interface ChartPoint {
  key: string;
  label: string;
  revenue: number;
  income: number;
  expenses: number;
}

const STORAGE_KEYS = {
  PRODUCTS: 'tdm_products_v1',
  ORDERS: 'tdm_orders_v1',
  FINANCE: 'tdm_finance_v1',
  LOGO: 'tdm_logo_v1',
  AVATAR: 'tdm_avatar_v1',
  DROPDOWNS: 'tdm_dropdowns_v1',
  SHEET_SYNC_URL: 'tdm_sheet_sync_url_v1',
  CUSTOM_STICKERS: 'tdm_custom_stickers_v1',
};

interface DropdownPresets {
  names: string[];
  categories: string[];
  suppliers: string[];
  customers: string[];
}

const PAGE_STICKERS: Record<PageKey, {src: string; alt: string}> = {
  dashboard: {
    src: '/src/assets/images/sticker_chicken_dashboard_1795798365664.jpg',
    alt: 'Dậu Dậu xem biểu đồ tổng quan',
  },
  products: {
    src: '/src/assets/images/sticker_chicken_products_1795798364897.jpg',
    alt: 'Dậu Dậu quản lý sản phẩm',
  },
  inventory: {
    src: '/src/assets/images/sticker_chicken_inventory_1795798365359.jpg',
    alt: 'Dậu Dậu kiểm kê kho hàng',
  },
  orders: {
    src: '/src/assets/images/sticker_chicken_orders_1795798367404.jpg',
    alt: 'Dậu Dậu giao đơn hàng',
  },
  finance: {
    src: '/src/assets/images/sticker_chicken_finance_1795798368145.jpg',
    alt: 'Dậu Dậu quản lý tài chính',
  },
  audit: {
    src: '/src/assets/images/sticker_chicken_dashboard_1795798365664.jpg',
    alt: 'Dậu Dậu kiểm tra đồng bộ & nhật ký',
  },
};

const LOADING_STICKER = {
  src: '/src/assets/images/sticker_chicken_loading_1795798368460.jpg',
  alt: 'Dậu Dậu đang tải dữ liệu',
};

const STICKER_SLOTS: Array<{key: StickerKey; label: string; filename: string; src: string}> = [
  {key: 'dashboard', label: 'Tổng quan', filename: 'sticker_dashboard.jpg', src: PAGE_STICKERS.dashboard.src},
  {key: 'products', label: 'Sản phẩm', filename: 'sticker_products.jpg', src: PAGE_STICKERS.products.src},
  {key: 'inventory', label: 'Kho hàng', filename: 'sticker_inventory.jpg', src: PAGE_STICKERS.inventory.src},
  {key: 'orders', label: 'Đơn hàng', filename: 'sticker_orders.jpg', src: PAGE_STICKERS.orders.src},
  {key: 'finance', label: 'Tài chính', filename: 'sticker_finance.jpg', src: PAGE_STICKERS.finance.src},
  {key: 'loading', label: 'Đang tải', filename: 'sticker_loading.jpg', src: LOADING_STICKER.src},
];

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Mới',
  confirmed: 'Đã xác nhận',
  design: 'Thiết kế',
  production: 'Sản xuất',
  processing: 'Đang chuẩn bị',
  received: 'Đã nhập kho',
  packing: 'Đóng gói',
  ready_to_ship: 'Chờ bàn giao ĐVVC',
  shipped: 'Đã bàn giao ship',
  shipping: 'Đang giao hàng',
  delivered: 'Đã giao khách',
  completed: 'Hoàn thành',
  rejected: 'Từ chối',
  delivery_failed: 'Giao thất bại',
  return_requested: 'Yêu cầu trả',
  refund_pending: 'Chờ hoàn tiền',
  refunded: 'Đã hoàn tiền',
  cancelled: 'Đã hủy',
  returned: 'Hoàn trả',
};

const PUBLISH_STATUS_LABELS: Record<PublishStatus, string> = {
  published: 'Mở bán Web',
  draft: 'Bản nháp',
  hidden: 'Đang ẩn',
  out_of_stock: 'Tạm hết hàng',
  discontinued: 'Ngừng kinh doanh',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Chưa thu',
  pending_verification: 'Chờ đối soát CK',
  paid: 'Đã thu tiền',
  refunded: 'Đã hoàn tiền',
};

function toFirestoreOrderStatus(
  status: ShopOrderStatus,
):
  | 'new'
  | 'confirmed'
  | 'design'
  | 'production'
  | 'received'
  | 'packing'
  | 'shipped'
  | 'completed'
  | 'cancelled'
  | 'returned' {
  switch (status) {
    case 'processing':
      return 'production';
    case 'ready_to_ship':
      return 'packing';
    case 'shipping':
      return 'shipped';
    case 'delivered':
      return 'completed';
    case 'rejected':
      return 'cancelled';
    case 'delivery_failed':
    case 'return_requested':
    case 'refund_pending':
    case 'refunded':
      return 'returned';
    default:
      return status;
  }
}

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p-1',
    sku: 'SKU1',
    name: 'Ly giữ nhiệt Matte Navy 500ml',
    category: 'Đồ gia dụng',
    supplier: 'Xưởng Bình Minh',
    cost_price: 115000,
    selling_price: 229000,
    min_stock: 15,
    stock: 42,
  },
  {
    id: 'p-2',
    sku: 'SKU2',
    name: 'Túi Tote Canvas Daiky Mix',
    category: 'Phụ kiện',
    supplier: 'Xưởng May Sài Gòn',
    cost_price: 48000,
    selling_price: 129000,
    min_stock: 20,
    stock: 12,
  },
  {
    id: 'p-3',
    sku: 'SKU3',
    name: 'Sổ tay bìa cứng A5 tối giản',
    category: 'Văn phòng phẩm',
    supplier: 'Công ty Giấy Việt',
    cost_price: 35000,
    selling_price: 89000,
    min_stock: 10,
    stock: 0,
  },
  {
    id: 'p-4',
    sku: 'SKU4',
    name: 'Bộ sticker trang trí Mix Set',
    category: 'Phụ kiện',
    supplier: 'In Ấn Phú Quý',
    cost_price: 12000,
    selling_price: 39000,
    min_stock: 25,
    stock: 68,
  },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: 'o-1',
    order_code: 'DM-261127-01',
    order_date: '2026-11-27',
    customer: 'Nguyễn Minh Anh',
    sku: 'SKU1',
    product_name: 'Ly giữ nhiệt Matte Navy 500ml',
    quantity: 2,
    unit_price: 229000,
    total_amount: 458000,
    status: 'completed',
  },
  {
    id: 'o-2',
    order_code: 'DM-261127-02',
    order_date: '2026-11-27',
    customer: 'Trần Quốc Bảo',
    sku: 'SKU2',
    product_name: 'Túi Tote Canvas Daiky Mix',
    quantity: 3,
    unit_price: 129000,
    total_amount: 387000,
    status: 'packing',
  },
  {
    id: 'o-3',
    order_code: 'DM-261125-08',
    order_date: '2026-11-25',
    customer: 'Lê Thu Hà',
    sku: 'SKU4',
    product_name: 'Bộ sticker trang trí Mix Set',
    quantity: 5,
    unit_price: 39000,
    total_amount: 195000,
    status: 'completed',
  },
  {
    id: 'o-4',
    order_code: 'DM-261121-04',
    order_date: '2026-11-21',
    customer: 'Phạm Hoàng Nam',
    sku: 'SKU1',
    product_name: 'Ly giữ nhiệt Matte Navy 500ml',
    quantity: 4,
    unit_price: 229000,
    total_amount: 916000,
    status: 'completed',
  },
  {
    id: 'o-5',
    order_code: 'DM-261114-11',
    order_date: '2026-11-14',
    customer: 'Vũ Khánh Linh',
    sku: 'SKU2',
    product_name: 'Túi Tote Canvas Daiky Mix',
    quantity: 2,
    unit_price: 129000,
    total_amount: 258000,
    status: 'completed',
  },
  {
    id: 'o-6',
    order_code: 'DM-261028-03',
    order_date: '2026-10-28',
    customer: 'Đỗ Gia Huy',
    sku: 'SKU3',
    product_name: 'Sổ tay bìa cứng A5 tối giản',
    quantity: 6,
    unit_price: 89000,
    total_amount: 534000,
    status: 'completed',
  },
  {
    id: 'o-7',
    order_code: 'DM-260918-09',
    order_date: '2026-09-18',
    customer: 'Bùi Ngọc Mai',
    sku: 'SKU1',
    product_name: 'Ly giữ nhiệt Matte Navy 500ml',
    quantity: 3,
    unit_price: 229000,
    total_amount: 687000,
    status: 'completed',
  },
];

const INITIAL_FINANCE: FinanceRecord[] = [
  {
    id: 'f-1',
    type: 'INCOME',
    category: 'Vốn góp',
    amount: 2000000,
    transaction_date: '2026-09-05',
    note: 'Vốn khởi tạo cửa hàng',
  },
  {
    id: 'f-2',
    type: 'EXPENSE',
    category: 'Nhập hàng',
    amount: 850000,
    transaction_date: '2026-10-12',
    note: 'Nhập lô ly giữ nhiệt đợt 1',
  },
  {
    id: 'f-3',
    type: 'INCOME',
    category: 'Doanh thu',
    amount: 534000,
    transaction_date: '2026-10-28',
    note: 'Doanh thu đơn tháng 10',
  },
  {
    id: 'f-4',
    type: 'EXPENSE',
    category: 'Đóng gói',
    amount: 145000,
    transaction_date: '2026-11-18',
    note: 'Hộp carton và băng keo',
  },
  {
    id: 'f-5',
    type: 'INCOME',
    category: 'Doanh thu',
    amount: 1827000,
    transaction_date: '2026-11-27',
    note: 'Thanh toán đơn hoàn thành tháng 11',
  },
];

const NAV_ITEMS: Array<{key: PageKey; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {key: 'dashboard', label: 'Tổng quan', icon: LayoutGrid},
  {key: 'products', label: 'Sản phẩm', icon: Package},
  {key: 'inventory', label: 'Kho hàng', icon: Warehouse},
  {key: 'orders', label: 'Đơn hàng', icon: ShoppingBag},
  {key: 'finance', label: 'Tài chính', icon: Wallet},
  {key: 'audit', label: 'Nhật ký & Đồng bộ', icon: Activity},
];

const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatCompact = (value: number): string => {
  const num = Number(value || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return String(num);
};

const toIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function getPresetRange(preset: DatePreset): {start: string; end: string} {
  const now = new Date();
  const end = toIsoDate(now);
  if (preset === 'today') return {start: end, end};
  if (preset === '7d') {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return {start: toIsoDate(start), end};
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return {start: toIsoDate(start), end};
  }
  return {start: '', end: ''};
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function readAndResizeImage(file: File, preserveAlpha: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (file.type === 'image/gif') {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxSide = 400;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = preserveAlpha && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.9));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function readAndResizeSticker(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp sticker.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      if (file.type === 'image/gif' && rawUrl.length <= 42000) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const pngCandidate = file.type === 'image/png' ? canvas.toDataURL('image/png') : '';
        if (pngCandidate && pngCandidate.length <= 42000) {
          resolve(pngCandidate);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        let q = 0.82;
        let out = canvas.toDataURL('image/jpeg', q);
        while (out.length > 42000 && q > 0.45) {
          q -= 0.1;
          out = canvas.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function ShopManagerApp() {
  const {
    user: cloudUser,
    syncStatus: cloudSyncStatus,
    lastSyncedAt: cloudLastSyncedAt,
    sheetSyncUrl,
    setSheetSyncUrl,
    refreshSync,
    signIn: cloudSignIn,
    signOut: cloudSignOut,
    products: workspaceProducts,
    shopProducts: cloudShopProducts,
    shopOrders: cloudShopOrders,
    shopFinance: cloudShopFinance,
    shopSettings: cloudShopSettings,
    saveShopProduct,
    deleteShopProduct,
    saveShopOrder,
    deleteShopOrder,
    saveShopFinance,
    deleteShopFinance,
    saveShopSetting,
  } = useWorkspace();

  const [page, setPage] = useState<PageKey>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>(() =>
    loadStored(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS),
  );
  useGasAssetsReady();
  const [orders, setOrders] = useState<Order[]>(() =>
    loadStored(STORAGE_KEYS.ORDERS, INITIAL_ORDERS),
  );
  const [finance, setFinance] = useState<FinanceRecord[]>(() =>
    loadStored(STORAGE_KEYS.FINANCE, INITIAL_FINANCE),
  );

  const [logoUrl, setLogoUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.LOGO) || '';
    } catch {
      return '';
    }
  });
  const [avatarUrl, setAvatarUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.AVATAR) || '';
    } catch {
      return '';
    }
  });

  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [chartMode, setChartMode] = useState<ChartMode>('revenue');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredProductIdx, setHoveredProductIdx] = useState<number | null>(null);
  const [showProductRevPanel, setShowProductRevPanel] = useState<boolean>(true);
  const [showLowStockPanel, setShowLowStockPanel] = useState<boolean>(true);

  const [productQuery, setProductQuery] = useState('');
  const [inventoryFilter, setInventoryFilter] = useState<'all' | 'normal' | 'low' | 'out'>('all');
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [orderChannelFilter, setOrderChannelFilter] = useState<'all' | 'Website' | 'other'>('all');
  const [financeFilter, setFinanceFilter] = useState<'all' | 'INCOME' | 'EXPENSE'>('all');

  const [reservations, setReservations] = useState<StockReservationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [storeAnalytics, setStoreAnalytics] = useState<StoreAnalyticsSummary>({
    pageViews: 0,
    productViews: 0,
    addToCartCount: 0,
    checkoutStartedCount: 0,
    ordersCompletedCount: 0,
    conversionRatePct: 0,
    lastUpdatedAt: '',
  });
  const [bridgeLastSyncedAt, setBridgeLastSyncedAt] = useState('');
  const [gasBridgeConnected, setGasBridgeConnected] = useState(false);

  const [productModal, setProductModal] = useState<{open: boolean; editing: Product | null}>({
    open: false,
    editing: null,
  });
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [stockModalPreset, setStockModalPreset] = useState<{sku: string; type: 'IN' | 'OUT'}>({
    sku: '',
    type: 'IN',
  });
  const openStockModal = (sku?: string, type: 'IN' | 'OUT' = 'IN') => {
    setStockModalPreset({sku: sku || products[0]?.sku || '', type});
    setStockModalOpen(true);
  };
  const [orderModal, setOrderModal] = useState<{open: boolean; editing: Order | null}>({
    open: false,
    editing: null,
  });
  const [financeModal, setFinanceModal] = useState<{
    open: boolean;
    editing: FinanceRecord | null;
  }>({
    open: false,
    editing: null,
  });

  const [toast, setToast] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [backdropError, setBackdropError] = useState<Partial<Record<PageKey, boolean>>>({});
  const [loadingImgError, setLoadingImgError] = useState(false);
  const [dropdownPresets, setDropdownPresets] = useState<DropdownPresets>(() => {
    const stored = loadStored<Partial<DropdownPresets>>(STORAGE_KEYS.DROPDOWNS, {});
    return {
      names: Array.isArray(stored.names) ? stored.names : [],
      categories: Array.isArray(stored.categories) ? stored.categories : [],
      suppliers: Array.isArray(stored.suppliers) ? stored.suppliers : [],
      customers: Array.isArray(stored.customers) ? stored.customers : [],
    };
  });
  const [productFormDraft, setProductFormDraft] = useState<{
    name: string;
    category: string;
    supplier: string;
  }>({name: '', category: '', supplier: ''});
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [customStickers, setCustomStickers] = useState<Partial<Record<StickerKey, string>>>(() =>
    loadStored<Partial<Record<StickerKey, string>>>(STORAGE_KEYS.CUSTOM_STICKERS, {}),
  );

  const toastTimerRef = useRef<number | null>(null);
  const loadingTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<'logo' | 'avatar' | null>(null);
  const stickerInputRef = useRef<HTMLInputElement | null>(null);
  const stickerTargetRef = useRef<StickerKey | 'auto' | null>(null);
  const modalsOpenRef = useRef<boolean>(false);
  const productsRef = useRef<Product[]>(products);

  modalsOpenRef.current =
    productModal.open || stockModalOpen || orderModal.open || financeModal.open || sheetModalOpen;
  productsRef.current = products;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch {
      // Ignore storage errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FINANCE, JSON.stringify(finance));
    } catch {
      // Ignore storage errors
    }
  }, [finance]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DROPDOWNS, JSON.stringify(dropdownPresets));
    } catch {
      // Ignore storage errors
    }
  }, [dropdownPresets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_STICKERS, JSON.stringify(customStickers));
    } catch {
      // Ignore storage errors
    }
  }, [customStickers]);

  const bridgeAutoPushedRef = useRef<Set<string>>(new Set());

  // Real-time Firestore mirror when signed in (preserve publishStatus, image, dimensions, variants from local/workspace)
  useEffect(() => {
    if (!cloudUser) return;
    if (cloudShopProducts.length > 0) {
      const wsBySku = new Map(
        workspaceProducts.map((wp) => [String(wp.sku || '').trim().toUpperCase(), wp]),
      );
      setProducts((prev) => {
        const prevBySku = new Map(
          prev.map((lp) => [String(lp.sku || '').trim().toUpperCase(), lp]),
        );
        return cloudShopProducts.map((p) => {
          const skuKey = String(p.sku || '').trim().toUpperCase();
          const prevItem = prevBySku.get(skuKey);
          const wsItem = wsBySku.get(skuKey);
          const wsPub: PublishStatus | undefined = wsItem
            ? wsItem.status === 'active'
              ? 'published'
              : wsItem.status === 'discontinued'
                ? 'discontinued'
                : 'hidden'
            : undefined;
          return {
            ...(prevItem || {}),
            id: p.id,
            sku: p.sku,
            name: p.name,
            category: p.category,
            supplier: p.supplier,
            cost_price: p.cost_price,
            selling_price: p.selling_price,
            min_stock: p.min_stock,
            stock: p.stock,
            publishStatus: prevItem?.publishStatus || wsPub || 'published',
            image: prevItem?.image || wsItem?.coverImage,
            dimensions: prevItem?.dimensions || wsItem?.dimensions,
            description:
              prevItem?.description ||
              (wsItem?.highlights?.length ? wsItem.highlights.join(' · ') : wsItem?.productDna?.usp),
          };
        });
      });
    }
  }, [cloudUser, cloudShopProducts, workspaceProducts]);

  useEffect(() => {
    if (!cloudUser) return;
    if (cloudShopOrders.length > 0) {
      setOrders(
        cloudShopOrders.map((o) => ({
          id: o.id,
          order_code: o.order_code,
          order_date: o.order_date,
          customer: o.customer,
          sku: o.sku,
          product_name: o.product_name,
          quantity: o.quantity,
          unit_price: o.unit_price,
          total_amount: o.total_amount,
          status: o.status as OrderStatus,
        })),
      );
    }
  }, [cloudUser, cloudShopOrders]);

  useEffect(() => {
    if (!cloudUser) return;
    if (cloudShopFinance.length > 0) {
      setFinance(
        cloudShopFinance.map((f) => ({
          id: f.id,
          type: f.type,
          category: f.category,
          amount: f.amount,
          transaction_date: f.transaction_date,
          note: f.note,
        })),
      );
    }
  }, [cloudUser, cloudShopFinance]);

  useEffect(() => {
    if (!cloudUser || !cloudShopSettings) return;
    const brandMedia = cloudShopSettings.brand_media as {logoUrl?: string; avatarUrl?: string} | undefined;
    if (brandMedia?.logoUrl) {
      setLogoUrl(brandMedia.logoUrl);
      try {
        localStorage.setItem(STORAGE_KEYS.LOGO, brandMedia.logoUrl);
      } catch {}
    }
    if (brandMedia?.avatarUrl) {
      setAvatarUrl(brandMedia.avatarUrl);
      try {
        localStorage.setItem(STORAGE_KEYS.AVATAR, brandMedia.avatarUrl);
      } catch {}
    }
    const cloudStickers = cloudShopSettings.custom_stickers as Partial<Record<StickerKey, string>> | undefined;
    if (cloudStickers && Object.keys(cloudStickers).length > 0) {
      setCustomStickers(cloudStickers);
    }
    const cloudDropdowns = cloudShopSettings.dropdown_presets as Partial<DropdownPresets> | undefined;
    if (cloudDropdowns) {
      setDropdownPresets({
        names: Array.isArray(cloudDropdowns.names) ? cloudDropdowns.names : [],
        categories: Array.isArray(cloudDropdowns.categories) ? cloudDropdowns.categories : [],
        suppliers: Array.isArray(cloudDropdowns.suppliers) ? cloudDropdowns.suppliers : [],
        customers: Array.isArray(cloudDropdowns.customers) ? cloudDropdowns.customers : [],
      });
    }
  }, [cloudUser, cloudShopSettings]);

  const getStickerSrc = (key: PageKey | StickerKey) => {
    const safeKey: StickerKey = key === 'audit' ? 'dashboard' : key;
    const custom = customStickers[safeKey];
    if (custom) return custom;
    return resolveAssetSrc(safeKey === 'loading' ? LOADING_STICKER.src : PAGE_STICKERS[safeKey].src);
  };

  const syncFromGoogleSheet = async (urlOverride?: string, silent = false) => {
    try {
      let state: {
        products?: Product[];
        orders?: Order[];
        finance?: FinanceRecord[];
        customStickers?: Partial<Record<StickerKey, string>>;
      } | null = null;

      if (isRunningInGas()) {
        state = await callGas<{
          products?: Product[];
          orders?: Order[];
          finance?: FinanceRecord[];
          customStickers?: Partial<Record<StickerKey, string>>;
        }>('getFullShopState');
      } else {
        const targetUrl = String(urlOverride ?? sheetSyncUrl).trim();
        if (!targetUrl) {
          if (!silent) showToast('Vui lòng nhập URL Web App Google Apps Script.');
          return;
        }
        const sep = targetUrl.includes('?') ? '&' : '?';
        const json = await getJsonSafe<{
          ok?: boolean;
          data?: {
            products?: Product[];
            orders?: Order[];
            finance?: FinanceRecord[];
            customStickers?: Partial<Record<StickerKey, string>>;
          };
          products?: Product[];
          orders?: Order[];
          finance?: FinanceRecord[];
          customStickers?: Partial<Record<StickerKey, string>>;
        }>(`${targetUrl}${sep}action=getFullState`, 'Google Apps Script');
        state = json.data || json;
      }

      if (!state) return;

      const remoteProducts = Array.isArray(state.products) ? state.products : [];
      const remoteOrders = Array.isArray(state.orders) ? state.orders : [];
      const remoteFinance = Array.isArray(state.finance) ? state.finance : [];

      if (remoteProducts.length > 0) setProducts(remoteProducts);
      if (remoteOrders.length > 0) setOrders(remoteOrders);
      if (remoteFinance.length > 0) setFinance(remoteFinance);
      const extraState = state as {
        reservations?: StockReservationRecord[];
        auditLogs?: AuditLogEntry[];
        storeAnalytics?: Record<string, number>;
      };
      if (Array.isArray(extraState.reservations)) setReservations(extraState.reservations);
      if (Array.isArray(extraState.auditLogs)) setAuditLogs(extraState.auditLogs);
      if (extraState.storeAnalytics && typeof extraState.storeAnalytics === 'object') {
        const pv = Number(extraState.storeAnalytics.page_view || 0);
        const oc = Number(extraState.storeAnalytics.order_completed || 0);
        setStoreAnalytics({
          pageViews: pv,
          productViews: Number(extraState.storeAnalytics.product_view || 0),
          addToCartCount: Number(extraState.storeAnalytics.add_to_cart || 0),
          checkoutStartedCount: Number(extraState.storeAnalytics.checkout_started || 0),
          ordersCompletedCount: oc,
          conversionRatePct: pv > 0 ? Math.round((oc / pv) * 1000) / 10 : 0,
          lastUpdatedAt: new Date().toISOString(),
        });
      }
      if (state.customStickers && typeof state.customStickers === 'object') {
        const remoteStickers = state.customStickers;
        setCustomStickers((prev) => {
          const next = {...prev};
          STICKER_SLOTS.forEach((slot) => {
            const val = remoteStickers[slot.key];
            if (typeof val === 'string' && val.startsWith('data:image/')) {
              next[slot.key] = val;
            }
          });
          return next;
        });
      }

      if (!silent) {
        if (remoteProducts.length === 0 && remoteOrders.length === 0 && remoteFinance.length === 0) {
          showToast('Google Sheet đang trống, giữ nguyên dữ liệu mẫu hiện tại.');
        } else {
          showToast(
            `Đã đồng bộ ${remoteProducts.length} SP, ${remoteOrders.length} đơn & ${remoteFinance.length} thu chi từ Google Sheet.`,
          );
        }
      }
    } catch {
      if (!silent) showToast('Không thể tải dữ liệu từ Google Sheet (kiểm tra lại quyền Deploy).');
    }
  };

  const pullCentralStoreBridge = async (silent = true, preferRemoteFields = false) => {
    if (isRunningInGas()) return;
    try {
      const res = await fetch('/api/shop/bridge-state', {cache: 'no-store'});
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        lastSyncedAt?: string;
        gasBridgeConnected?: boolean;
        products?: Product[];
        orders?: Order[];
        finance?: FinanceRecord[];
        reservations?: StockReservationRecord[];
        auditLogs?: AuditLogEntry[];
        storeAnalytics?: Partial<StoreAnalyticsSummary>;
      };
      if (!json.ok) return;

      setBridgeLastSyncedAt(json.lastSyncedAt || '');
      setGasBridgeConnected(Boolean(json.gasBridgeConnected));

      if (Array.isArray(json.products) && json.products.length > 0) {
        const bridgeMap = new Map(json.products.map((bp) => [bp.sku.toUpperCase(), bp]));
        const missingOnBridge = productsRef.current.filter((localP) => {
          const key = localP.sku.toUpperCase();
          if (bridgeMap.has(key) || bridgeAutoPushedRef.current.has(key)) return false;
          bridgeAutoPushedRef.current.add(key);
          return true;
        });
        setProducts((prev) => {
          const seen = new Set<string>();
          const merged = prev.map((localP) => {
            const key = localP.sku.toUpperCase();
            seen.add(key);
            const remote = bridgeMap.get(key);
            if (!remote) return localP;
            const brokenRemoteImg =
              !localP.image ||
              localP.image.includes('sandflow_lamp_hero_1796274011919') ||
              localP.image.includes('ref_crystal_led_ball_1796273986431');
            return {
              ...localP,
              name: preferRemoteFields ? remote.name || localP.name : localP.name,
              category: preferRemoteFields ? remote.category || localP.category : localP.category,
              cost_price: preferRemoteFields && Number(remote.cost_price) > 0 ? Number(remote.cost_price) : localP.cost_price,
              selling_price:
                preferRemoteFields && Number(remote.selling_price) > 0
                  ? Number(remote.selling_price)
                  : localP.selling_price,
              stock: preferRemoteFields && Number.isFinite(Number(remote.stock)) ? Number(remote.stock) : localP.stock,
              publishStatus: remote.publishStatus || localP.publishStatus || 'published',
              reserved_stock: Number(remote.reserved_stock || 0),
              image: preferRemoteFields || brokenRemoteImg ? remote.image || localP.image : localP.image || remote.image,
              description: preferRemoteFields ? remote.description || localP.description : localP.description || remote.description,
              dimensions: preferRemoteFields ? remote.dimensions || localP.dimensions : localP.dimensions || remote.dimensions,
              dropshipMode: remote.dropshipMode ?? localP.dropshipMode,
            };
          });
          json.products!.forEach((remote) => {
            const key = remote.sku.toUpperCase();
            if (!seen.has(key)) merged.push(remote);
          });
          return merged;
        });
        if (missingOnBridge.length > 0) {
          fetch('/api/shop/sync-products', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              mode: 'upsert',
              products: missingOnBridge,
              gasBridgeUrl: sheetSyncUrl.trim(),
              actor: cloudUser?.email || 'ShopManagerAutoReconcile',
            }),
          }).catch(() => {});
        }
      }

      if (Array.isArray(json.orders) && json.orders.length > 0) {
        setOrders((prev) => {
          const prevByCode = new Map(prev.map((o) => [o.order_code, o]));
          const next = [...prev];
          let added = 0;
          json.orders!.forEach((webOrd) => {
            const existing = prevByCode.get(webOrd.order_code);
            if (!existing) {
              next.unshift(webOrd);
              added += 1;
            } else {
              const idx = next.findIndex((x) => x.order_code === webOrd.order_code);
              if (idx >= 0) {
                next[idx] = {...existing, ...webOrd};
              }
            }
          });
          if (added > 0 && !silent) {
            showToast(`Đã nhận ${added} đơn hàng mới từ Website Storefront.`);
          }
          return next;
        });
      }

      if (Array.isArray(json.finance) && json.finance.length > 0) {
        setFinance((prev) => {
          const prevIds = new Set(prev.map((f) => f.id));
          const added = json.finance!.filter((rf) => !prevIds.has(rf.id));
          return added.length > 0 ? [...added, ...prev] : prev;
        });
      }

      if (Array.isArray(json.reservations)) setReservations(json.reservations);
      if (Array.isArray(json.auditLogs)) setAuditLogs(json.auditLogs);
      if (json.storeAnalytics) {
        const pv = Number(json.storeAnalytics.pageViews || 0);
        const oc = Number(json.storeAnalytics.ordersCompletedCount || 0);
        setStoreAnalytics({
          pageViews: pv,
          productViews: Number(json.storeAnalytics.productViews || 0),
          addToCartCount: Number(json.storeAnalytics.addToCartCount || 0),
          checkoutStartedCount: Number(json.storeAnalytics.checkoutStartedCount || 0),
          ordersCompletedCount: oc,
          conversionRatePct: pv > 0 ? Math.round((oc / pv) * 1000) / 10 : 0,
          lastUpdatedAt: json.storeAnalytics.lastUpdatedAt || '',
        });
      }
      if (!silent) showToast('Đã đồng bộ trạng thái Storefront mới nhất.');
    } catch {
      if (!silent) showToast('Không thể kết nối cầu nối Storefront.');
    }
  };

  const pushCatalogToCentralStore = async (
    nextProducts: Product[],
    silent = true,
    mode: 'replace' | 'upsert' = 'replace',
  ) => {
    if (isRunningInGas()) {
      try {
        await callGas('handleApiAction', {
          action: 'syncProductsUpsert',
          payload: {
            products: nextProducts.map((p) => ({
              ...p,
              opening_stock: p.stock,
              publishStatus: p.publishStatus || 'published',
            })),
          },
        });
        broadcastRealtimeSync('shop_manager', `${nextProducts.length}-skus`);
        if (!silent) showToast(`Đã đồng bộ ${nextProducts.length} SKU lên Google Sheet & Storefront!`);
      } catch {
        if (!silent) showToast('Chưa thể đồng bộ danh mục lên Google Sheet.');
      }
      return;
    }
    try {
      const res = await fetch('/api/shop/sync-products', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode,
          products: nextProducts,
          gasBridgeUrl: sheetSyncUrl.trim(),
          actor: cloudUser?.email || 'ShopManager',
        }),
      });
      if (!res.ok) return;
      if (sheetSyncUrl.trim()) {
        pushToSheetSync('syncProductsUpsert', {
          products: nextProducts.map((p) => ({
            ...p,
            opening_stock: p.stock,
            publishStatus: p.publishStatus || 'published',
          })),
        });
      }
      const json = (await res.json()) as {
        lastSyncedAt?: string;
        auditLogs?: AuditLogEntry[];
        reservations?: StockReservationRecord[];
      };
      if (json.lastSyncedAt) setBridgeLastSyncedAt(json.lastSyncedAt);
      if (Array.isArray(json.auditLogs)) setAuditLogs(json.auditLogs);
      if (Array.isArray(json.reservations)) setReservations(json.reservations);
      broadcastRealtimeSync('shop_manager', `${nextProducts.length}-skus`);
      if (!silent) showToast(`Đã đẩy ${nextProducts.length} SKU & trạng thái mở bán lên Storefront!`);
    } catch {
      if (!silent) showToast('Chưa thể đồng bộ danh mục lên Storefront.');
    }
  };

  useEffect(() => {
    const inGasEnv = isRunningInGas();
    const shouldAutoPullSheet = inGasEnv || (Boolean(sheetSyncUrl.trim()) && !cloudUser);

    if (shouldAutoPullSheet) {
      syncFromGoogleSheet(undefined, true).finally(() => {
        pullCentralStoreBridge(true).finally(() => setIsLoadingData(false));
      });
    } else {
      pullCentralStoreBridge(true).finally(() => {
        loadingTimerRef.current = window.setTimeout(() => setIsLoadingData(false), 320);
      });
    }

    const pullLatestOnWake = () => {
      if (document.visibilityState === 'hidden' || modalsOpenRef.current) return;
      if (isRunningInGas() || (Boolean(sheetSyncUrl.trim()) && !cloudUser)) {
        syncFromGoogleSheet(undefined, true);
      } else if (cloudUser) {
        refreshSync();
      }
      pullCentralStoreBridge(true);
    };

    const pollTimer = window.setInterval(() => {
      if (modalsOpenRef.current) return;
      if (isRunningInGas() || (Boolean(sheetSyncUrl.trim()) && !cloudUser)) {
        syncFromGoogleSheet(undefined, true);
      }
      pullCentralStoreBridge(true);
    }, 15000);

    const unsubSync = subscribeRealtimeSync((msg) => {
      if (msg.source !== 'shop_manager' && !modalsOpenRef.current) {
        if (isRunningInGas()) {
          syncFromGoogleSheet(undefined, true);
        } else {
          pullCentralStoreBridge(true, true);
        }
      }
    });

    window.addEventListener('focus', pullLatestOnWake);
    document.addEventListener('visibilitychange', pullLatestOnWake);

    return () => {
      if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
      window.clearInterval(pollTimer);
      unsubSync();
      window.removeEventListener('focus', pullLatestOnWake);
      document.removeEventListener('visibilitychange', pullLatestOnWake);
    };
  }, [sheetSyncUrl, cloudUser]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProductModal({open: false, editing: null});
        setStockModalOpen(false);
        setOrderModal({open: false, editing: null});
        setFinanceModal({open: false, editing: null});
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  };

  const triggerUpload = (target: 'logo' | 'avatar') => {
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = uploadTargetRef.current;
    e.target.value = '';
    uploadTargetRef.current = null;
    if (!file || !target) return;

    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      showToast('Vui lòng chọn ảnh PNG, JPG, WEBP hoặc GIF.');
      return;
    }

    try {
      const dataUrl = await readAndResizeImage(file, target === 'logo');
      if (target === 'logo') {
        setLogoUrl(dataUrl);
        localStorage.setItem(STORAGE_KEYS.LOGO, dataUrl);
        saveShopSetting('brand_media', {logoUrl: dataUrl, avatarUrl}).catch(() => {});
        showToast('Đã cập nhật logo.');
      } else {
        setAvatarUrl(dataUrl);
        localStorage.setItem(STORAGE_KEYS.AVATAR, dataUrl);
        saveShopSetting('brand_media', {logoUrl, avatarUrl: dataUrl}).catch(() => {});
        showToast('Đã cập nhật ảnh đại diện.');
      }
    } catch {
      showToast('Không thể tải ảnh lên.');
    }
  };

  const triggerStickerUpload = (target: StickerKey | 'auto') => {
    stickerTargetRef.current = target;
    if (stickerInputRef.current) {
      stickerInputRef.current.multiple = target === 'auto';
      stickerInputRef.current.click();
    }
  };

  const handleStickerFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    const target = stickerTargetRef.current || 'auto';
    e.target.value = '';
    stickerTargetRef.current = null;
    if (fileList.length === 0) return;

    const validFiles = fileList.filter((f) => /^image\/(png|jpeg|webp|gif)$/.test(f.type));
    if (validFiles.length === 0) {
      showToast('Vui lòng chọn ảnh PNG, JPG, WEBP hoặc GIF.');
      return;
    }

    try {
      const updates: Partial<Record<StickerKey, string>> = {};
      if (target !== 'auto') {
        updates[target] = await readAndResizeSticker(validFiles[0]);
      } else {
        const orderKeys: StickerKey[] = STICKER_SLOTS.map((s) => s.key);
        const usedKeys = new Set<StickerKey>();
        const unmatched: File[] = [];

        const matchSlotByName = (name: string): StickerKey | null => {
          const n = name.toLowerCase();
          if (/dashboard|tongquan|tong-quan|overview/.test(n)) return 'dashboard';
          if (/product|sanpham|san-pham/.test(n)) return 'products';
          if (/inventory|kho|tonkho/.test(n)) return 'inventory';
          if (/order|donhang|don-hang/.test(n)) return 'orders';
          if (/finance|taichinh|tai-chinh|thuchi/.test(n)) return 'finance';
          if (/load|dangtai|wait/.test(n)) return 'loading';
          return null;
        };

        for (const f of validFiles.slice(0, 6)) {
          const matched = matchSlotByName(f.name);
          if (matched && !usedKeys.has(matched)) {
            usedKeys.add(matched);
            updates[matched] = await readAndResizeSticker(f);
          } else {
            unmatched.push(f);
          }
        }

        const remainingSlots = orderKeys.filter((k) => !usedKeys.has(k));
        for (let i = 0; i < unmatched.length && i < remainingSlots.length; i++) {
          const slotKey = remainingSlots[i];
          updates[slotKey] = await readAndResizeSticker(unmatched[i]);
        }
      }

      const keys = Object.keys(updates) as StickerKey[];
      if (keys.length === 0) return;

      const mergedStickers = {...customStickers, ...updates};
      setCustomStickers(mergedStickers);
      saveShopSetting('custom_stickers', mergedStickers as Record<string, unknown>).catch(() => {});
      setBackdropError((prev) => {
        const next = {...prev};
        keys.forEach((k) => {
          if (k !== 'loading') delete next[k];
        });
        return next;
      });
      if (keys.includes('loading')) setLoadingImgError(false);

      keys.forEach((k) => {
        const val = updates[k];
        if (val) {
          pushToSheetSync('saveSetting', {key: `custom_sticker_${k}`, value: val});
        }
      });

      showToast(
        keys.length === 1
          ? 'Đã nạp Sticker mới vào web.'
          : `Đã nạp ${keys.length} ảnh Sticker mới vào web.`,
      );
    } catch {
      showToast('Không thể đọc ảnh Sticker vừa chọn.');
    }
  };

  const resetCustomStickers = () => {
    setCustomStickers({});
    saveShopSetting('custom_stickers', {}).catch(() => {});
    setBackdropError({});
    setLoadingImgError(false);
    STICKER_SLOTS.forEach((slot) => {
      pushToSheetSync('saveSetting', {key: `custom_sticker_${slot.key}`, value: ''});
    });
    showToast('Đã khôi phục 6 Sticker Dậu Dậu mặc định.');
  };

  const downloadAllStickers = () => {
    STICKER_SLOTS.forEach((slot, idx) => {
      window.setTimeout(async () => {
        try {
          const src = getStickerSrc(slot.key);
          if (src.startsWith('data:')) {
            const a = document.createElement('a');
            a.href = src;
            a.download = slot.filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            return;
          }
          const res = await fetch(src);
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = slot.filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        } catch {
          const a = document.createElement('a');
          a.href = getStickerSrc(slot.key);
          a.download = slot.filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      }, idx * 220);
    });
    showToast('Đang tải 6 ảnh Sticker Dậu Dậu về máy...');
  };

  const handlePresetClick = (preset: DatePreset) => {
    setDatePreset(preset);
    const range = getPresetRange(preset);
    setStartDate(range.start);
    setEndDate(range.end);
    setHoveredIdx(null);
  };

  const handleCustomDateChange = (type: 'start' | 'end', value: string) => {
    setDatePreset('custom');
    if (type === 'start') setStartDate(value);
    else setEndDate(value);
    setHoveredIdx(null);
  };

  const dashboard = useMemo(() => {
    const inRange = (rawDate: string) => {
      const day = String(rawDate || '').slice(0, 10);
      if (!day) return !startDate && !endDate;
      if (startDate && day < startDate) return false;
      if (endDate && day > endDate) return false;
      return true;
    };

    const filteredOrdersRange = orders.filter((o) => inRange(o.order_date));
    const filteredFinanceRange = finance.filter((f) => inRange(f.transaction_date));

    const completed = filteredOrdersRange.filter(
      (o) => o.status === 'completed' || o.status === 'delivered',
    );
    const grossOrdersValue = filteredOrdersRange
      .filter((o) => !['cancelled', 'rejected', 'returned', 'refunded'].includes(o.status))
      .reduce((s, o) => s + o.total_amount, 0);
    const revenue = completed.reduce((s, o) => s + o.total_amount, 0);
    const stockValue = products.reduce((s, p) => s + p.stock * p.cost_price, 0);
    const totalReservedUnits = products.reduce((s, p) => s + Number(p.reserved_stock || 0), 0);
    const websiteOrdersCount = filteredOrdersRange.filter((o) => o.channel === 'Website').length;
    const income = filteredFinanceRange
      .filter((f) => f.type === 'INCOME')
      .reduce((s, f) => s + f.amount, 0);
    const expenses = filteredFinanceRange
      .filter((f) => f.type === 'EXPENSE')
      .reduce((s, f) => s + f.amount, 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.min_stock).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    const pendingOrders = filteredOrdersRange.filter(
      (o) => !['completed', 'delivered', 'cancelled', 'rejected', 'returned', 'refunded'].includes(o.status),
    ).length;

    const recentOrders = [...filteredOrdersRange]
      .sort((a, b) => b.order_date.localeCompare(a.order_date))
      .slice(0, 5);

    const series: ChartPoint[] = [];
    const startObj = startDate ? new Date(`${startDate}T00:00:00`) : null;
    const endObj = endDate ? new Date(`${endDate}T00:00:00`) : new Date();
    const diffDays =
      startObj && endObj
        ? Math.round((endObj.getTime() - startObj.getTime()) / (1000 * 60 * 60 * 24)) + 1
        : 999;

    if (startObj && diffDays > 0 && diffDays <= 31) {
      for (let i = 0; i < diffDays; i++) {
        const d = new Date(startObj);
        d.setDate(startObj.getDate() + i);
        const key = toIsoDate(d);
        const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        series.push({
          key,
          label,
          revenue: completed
            .filter((o) => o.order_date.slice(0, 10) === key)
            .reduce((s, o) => s + o.total_amount, 0),
          income: filteredFinanceRange
            .filter((f) => f.type === 'INCOME' && f.transaction_date.slice(0, 10) === key)
            .reduce((s, f) => s + f.amount, 0),
          expenses: filteredFinanceRange
            .filter((f) => f.type === 'EXPENSE' && f.transaction_date.slice(0, 10) === key)
            .reduce((s, f) => s + f.amount, 0),
        });
      }
    } else {
      const anchor = endObj || new Date();
      for (let i = 5; i >= 0; i--) {
        const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        series.push({
          key,
          label,
          revenue: completed
            .filter((o) => o.order_date.slice(0, 7) === key)
            .reduce((s, o) => s + o.total_amount, 0),
          income: filteredFinanceRange
            .filter((f) => f.type === 'INCOME' && f.transaction_date.slice(0, 7) === key)
            .reduce((s, f) => s + f.amount, 0),
          expenses: filteredFinanceRange
            .filter((f) => f.type === 'EXPENSE' && f.transaction_date.slice(0, 7) === key)
            .reduce((s, f) => s + f.amount, 0),
        });
      }
    }

    const prodRevMap = new Map<
      string,
      {sku: string; name: string; revenue: number; quantity: number; orderCount: number}
    >();
    products.forEach((p) => {
      prodRevMap.set(p.sku, {
        sku: p.sku,
        name: p.name,
        revenue: 0,
        quantity: 0,
        orderCount: 0,
      });
    });
    completed.forEach((o) => {
      const existing = prodRevMap.get(o.sku);
      const matchedProduct = products.find((p) => p.sku === o.sku);
      if (existing) {
        existing.revenue += Number(o.total_amount || 0);
        existing.quantity += Number(o.quantity || 0);
        existing.orderCount += 1;
      } else {
        prodRevMap.set(o.sku, {
          sku: o.sku,
          name: matchedProduct?.name || o.sku,
          revenue: Number(o.total_amount || 0),
          quantity: Number(o.quantity || 0),
          orderCount: 1,
        });
      }
    });
    const productRevenueStats = Array.from(prodRevMap.values()).sort(
      (a, b) => b.revenue - a.revenue || b.quantity - a.quantity || a.name.localeCompare(b.name),
    );
    const maxProductRevenue = Math.max(
      1,
      ...productRevenueStats.map((item) => item.revenue),
    );

    const lowStockTop5 = [...products]
      .sort(
        (a, b) =>
          a.stock - b.stock || a.stock - a.min_stock - (b.stock - b.min_stock),
      )
      .slice(0, 5);

    return {
      productCount: products.length,
      orderCount: filteredOrdersRange.length,
      grossOrdersValue,
      revenue,
      stockValue,
      totalReservedUnits,
      websiteOrdersCount,
      income,
      expenses,
      cashNet: income - expenses,
      lowStock,
      outOfStock,
      stockAlerts: lowStock + outOfStock,
      pendingOrders,
      recentOrders,
      series,
      productRevenueStats,
      maxProductRevenue,
      lowStockTop5,
    };
  }, [products, orders, finance, startDate, endDate]);

  const financeTotals = useMemo(() => {
    const income = finance.filter((f) => f.type === 'INCOME').reduce((s, f) => s + f.amount, 0);
    const expenses = finance.filter((f) => f.type === 'EXPENSE').reduce((s, f) => s + f.amount, 0);
    return {income, expenses, cashNet: income - expenses};
  }, [finance]);

  const pageTitle = NAV_ITEMS.find((item) => item.key === page)?.label ?? 'Tổng quan';

  const triggerLoading = (durationMs = 380) => {
    if (loadingTimerRef.current) window.clearTimeout(loadingTimerRef.current);
    setIsLoadingData(true);
    loadingTimerRef.current = window.setTimeout(() => setIsLoadingData(false), durationMs);
  };

  const handleNavigate = (target: PageKey) => {
    setMobileNavOpen(false);
    if (target === page) return;
    setPage(target);
    triggerLoading(340);
  };

  const productDropdownOptions = useMemo(() => {
    const mergeUnique = (saved: string[], extracted: string[]) => {
      const seen = new Set<string>();
      const out: string[] = [];
      [...saved, ...extracted].forEach((raw) => {
        const val = String(raw || '').trim();
        if (!val) return;
        const key = val.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(val);
        }
      });
      return out;
    };
    return {
      names: mergeUnique(dropdownPresets.names, products.map((p) => p.name)),
      categories: mergeUnique(dropdownPresets.categories, products.map((p) => p.category)),
      suppliers: mergeUnique(dropdownPresets.suppliers, products.map((p) => p.supplier)),
      customers: mergeUnique(
        dropdownPresets.customers,
        orders.map((o) => o.customer).filter((c) => c && c !== 'Khách lẻ'),
      ),
    };
  }, [dropdownPresets, products, orders]);

  const addDropdownOption = (field: keyof DropdownPresets, value: string, silent = false) => {
    const clean = value.trim();
    if (!clean) return;
    setDropdownPresets((prev) => {
      if (prev[field].some((v) => v.toLowerCase() === clean.toLowerCase())) return prev;
      const next = {...prev, [field]: [clean, ...prev[field]]};
      saveShopSetting('dropdown_presets', next as unknown as Record<string, unknown>).catch(() => {});
      return next;
    });
    if (!silent) showToast(`Đã lưu "${clean}" vào danh sách chọn nhanh.`);
  };

  const removeDropdownOption = (field: keyof DropdownPresets, value: string) => {
    setDropdownPresets((prev) => {
      const next = {
        ...prev,
        [field]: prev[field].filter((v) => v.toLowerCase() !== value.toLowerCase()),
      };
      saveShopSetting('dropdown_presets', next as unknown as Record<string, unknown>).catch(() => {});
      return next;
    });
  };

  const openProductModal = (editing: Product | null) => {
    setProductFormDraft({
      name: editing?.name || '',
      category: editing?.category || '',
      supplier: editing?.supplier || '',
    });
    setProductModal({open: true, editing});
  };

  const pushToSheetSync = (action: string, payload: unknown) => {
    if (isRunningInGas()) {
      callGas('handleApiAction', {action, payload}).catch(() => {});
      return;
    }
    const url = sheetSyncUrl.trim();
    if (!url) return;
    fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({action, payload}),
    }).catch(() => {});
  };

  const handleImportBlueprintToApp = () => {
    const existingBySku = new Map(products.map((p) => [p.sku.toUpperCase(), p]));
    const upsertedList: Product[] = [];

    SKU_BLUEPRINTS.forEach((bp, idx) => {
      addDropdownOption('names', bp.name, true);
      addDropdownOption('categories', bp.category, true);
      addDropdownOption('suppliers', bp.supplier, true);

      const prev = existingBySku.get(bp.sku.toUpperCase());
      const upserted: Product = {
        id: prev?.id || `p-bp-${bp.sku.toLowerCase()}-${idx}`,
        sku: bp.sku,
        name: bp.name,
        category: bp.category,
        supplier: bp.supplier,
        cost_price: bp.cost_price,
        selling_price: bp.selling_price,
        min_stock: bp.min_stock,
        stock: typeof prev?.stock === 'number' ? prev.stock : bp.initial_stock,
        publishStatus: prev?.publishStatus || 'published',
        image: bp.image,
        dimensions: bp.dimensions,
        description: bp.highlights.join(' · '),
        reserved_stock: prev?.reserved_stock,
        dropshipMode: prev?.dropshipMode ?? bp.sku === 'TDM-DIY-KIT',
      };
      upsertedList.push(upserted);
      saveShopProduct(upserted).catch(() => {});
    });

    const canonicalSkuSet = new Set(SKU_BLUEPRINTS.map((b) => b.sku.toUpperCase()));
    const extraExisting = products.filter((p) => !canonicalSkuSet.has(p.sku.toUpperCase()));
    const mergedProducts = [...upsertedList, ...extraExisting];
    setProducts(mergedProducts);

    const mergedForSync = mergedProducts.map((p) => ({
      ...p,
      opening_stock: p.stock,
      highlights: SKU_BLUEPRINTS.find((b) => b.sku === p.sku)?.highlights || [],
    }));

    pushToSheetSync('syncProductsUpsert', {
      products: mergedForSync,
    });
    pushCatalogToCentralStore(mergedForSync as Product[], true, 'upsert');

    const todayStr = toIsoDate(new Date());
    const existingFinIds = new Set(finance.map((f) => f.id));
    const totalStartupCapital = STARTUP_BUDGET.reduce((s, b) => s + b.amount, 0);
    const blueprintFinance: FinanceRecord[] = [
      {
        id: 'f-bp-capital',
        type: 'INCOME',
        category: 'Vốn góp',
        amount: totalStartupCapital,
        transaction_date: todayStr,
        note: 'Vốn khởi tạo dự án THE DAIKY MIX (16–20 triệu)',
      },
      {
        id: 'f-bp-batch1',
        type: 'EXPENSE',
        category: 'Nhập hàng',
        amount: STARTUP_BUDGET[0].amount,
        transaction_date: todayStr,
        note: STARTUP_BUDGET[0].item,
      },
    ];

    const newFinance = blueprintFinance.filter((rec) => !existingFinIds.has(rec.id));
    if (newFinance.length > 0) {
      setFinance((prev) => [...newFinance, ...prev]);
      newFinance.forEach((rec) => {
        saveShopFinance(rec).catch(() => {});
        pushToSheetSync('saveFinance', rec);
      });
    }

    showToast(
      `Đã đồng bộ đủ ${upsertedList.length} SKU chuẩn THE DAIKY MIX lên Shop Manager & Storefront!`,
    );
  };

  const handleSaveProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = productFormDraft.name.trim();
    if (!name) {
      showToast('Tên sản phẩm là bắt buộc.');
      return;
    }

    const costPrice = Math.max(0, Number(form.get('cost_price') || 0));
    const sellingPrice = Math.max(0, Number(form.get('selling_price') || 0));
    const minStock = Math.max(0, Number(form.get('min_stock') || 0));
    const category = productFormDraft.category.trim();
    const supplier = productFormDraft.supplier.trim();

    addDropdownOption('names', name, true);
    if (category) addDropdownOption('categories', category, true);
    if (supplier) addDropdownOption('suppliers', supplier, true);

    const publishStatus = String(form.get('publishStatus') || productModal.editing?.publishStatus || 'published') as PublishStatus;
    const publicImage = String(form.get('image') || productModal.editing?.image || '').trim();
    const publicDescription = String(form.get('description') || productModal.editing?.description || '').trim();

    if (productModal.editing) {
      const targetId = productModal.editing.id;
      const updatedPayload = {
        id: targetId,
        sku: productModal.editing.sku,
        name,
        category,
        supplier,
        cost_price: costPrice,
        selling_price: sellingPrice,
        min_stock: minStock,
        publishStatus,
        image: publicImage,
        description: publicDescription,
      };
      const mergedProd: Product = {...productModal.editing, ...updatedPayload};
      const nextProducts = products.map((p) => (p.id === targetId ? mergedProd : p));
      setProducts(nextProducts);
      saveShopProduct(mergedProd).catch(() => {});
      pushToSheetSync('saveProduct', updatedPayload);
      pushCatalogToCentralStore([mergedProd], true, 'upsert');
      setProductModal({open: false, editing: null});
      showToast('Đã cập nhật sản phẩm & đồng bộ Storefront.');
      return;
    }

    let sku = String(form.get('sku') || '').trim().toUpperCase();
    if (!sku) {
      const maxNum = products.reduce((max, item) => {
        const m = item.sku.match(/^SKU(\d+)$/i);
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0);
      sku = `SKU${maxNum + 1}`;
    }

    if (products.some((p) => p.sku.toUpperCase() === sku)) {
      showToast(`Mã ${sku} đã tồn tại.`);
      return;
    }

    const openingStock = Math.max(0, Number(form.get('opening_stock') || 0));
    const created: Product = {
      id: `p-${Date.now()}`,
      sku,
      name,
      category,
      supplier,
      cost_price: costPrice,
      selling_price: sellingPrice,
      min_stock: minStock,
      stock: openingStock,
      publishStatus,
      image: publicImage,
      description: publicDescription,
    };

    const nextProducts = [created, ...products];
    setProducts(nextProducts);
    saveShopProduct(created).catch(() => {});
    pushToSheetSync('saveProduct', {...created, opening_stock: openingStock});
    pushCatalogToCentralStore([created], true, 'upsert');
    setProductModal({open: false, editing: null});
    showToast(`Đã tạo sản phẩm ${sku}.`);
  };

  const handleToggleProductPublish = (prod: Product) => {
    const nextPub: PublishStatus =
      (prod.publishStatus || 'published') === 'published' ? 'hidden' : 'published';
    const nextProd: Product = {...prod, publishStatus: nextPub};
    const nextList = products.map((p) => (p.id === prod.id ? nextProd : p));
    setProducts(nextList);
    saveShopProduct(nextProd).catch(() => {});
    pushToSheetSync('saveProduct', nextProd);
    pushCatalogToCentralStore([nextProd], true, 'upsert');
    showToast(
      nextPub === 'published'
        ? `Đã mở bán ${prod.sku} trên Website Storefront.`
        : `Đã ẩn ${prod.sku} khỏi Website Storefront.`,
    );
  };

  const handleDeleteProduct = (id: string) => {
    const nextList = products.filter((p) => p.id !== id);
    setProducts(nextList);
    deleteShopProduct(id).catch(() => {});
    pushToSheetSync('deleteProduct', {id});
    pushCatalogToCentralStore(nextList, true, 'replace');
    showToast('Đã xóa sản phẩm.');
  };

  const handleStockTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const sku = String(form.get('sku') || '');
    const type = String(form.get('type') || 'IN') as 'IN' | 'OUT';
    const quantity = Math.max(0, Number(form.get('quantity') || 0));

    if (!sku || quantity <= 0) {
      showToast('Số lượng phải lớn hơn 0.');
      return;
    }

    const target = products.find((p) => p.sku === sku);
    if (!target) return;

    if (type === 'OUT' && quantity > target.stock) {
      showToast('Tồn kho không đủ để xuất.');
      return;
    }

    const updatedTarget: Product = {
      ...target,
      stock: type === 'IN' ? target.stock + quantity : target.stock - quantity,
    };
    const nextList = products.map((p) => (p.sku === sku ? updatedTarget : p));
    setProducts(nextList);
    saveShopProduct(updatedTarget).catch(() => {});
    pushToSheetSync('createStockTransaction', {
      sku,
      type,
      quantity,
      reference: String(form.get('reference') || ''),
      note: String(form.get('note') || ''),
    });
    pushCatalogToCentralStore([updatedTarget], true, 'upsert');
    setStockModalOpen(false);
    showToast('Đã ghi nhận giao dịch kho.');
  };

  const handleSaveOrder = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const orderCode = String(form.get('order_code') || '').trim();
    const customer = String(form.get('customer') || '').trim();
    const sku = String(form.get('sku') || '');
    const quantity = Math.max(1, Math.floor(Number(form.get('quantity') || 1)));
    const unitPrice = Math.max(0, Number(form.get('unit_price') || 0));
    const orderDate = String(form.get('order_date') || new Date().toISOString().slice(0, 10));
    const channel = (String(form.get('channel') || orderModal.editing?.channel || 'Direct') as OrderChannel);
    const carrier = String(form.get('carrier') || orderModal.editing?.carrier || '').trim();
    const trackingNo = String(form.get('tracking_no') || orderModal.editing?.tracking_no || '').trim();

    if (!orderCode) {
      showToast('Vui lòng nhập mã đơn hàng.');
      return;
    }

    const editingId = orderModal.editing?.id;
    if (orders.some((o) => o.order_code === orderCode && o.id !== editingId)) {
      showToast('Mã đơn hàng đã tồn tại.');
      return;
    }

    const product = products.find((p) => p.sku === sku);
    if (!product) {
      showToast('Không tìm thấy sản phẩm.');
      return;
    }

    const finalCustomer = customer || 'Khách lẻ';
    if (customer) addDropdownOption('customers', customer, true);

    if (orderModal.editing) {
      const updated: Order = {
        ...orderModal.editing,
        order_code: orderCode,
        order_date: orderDate,
        customer: finalCustomer,
        sku: product.sku,
        product_name: product.name,
        quantity,
        unit_price: unitPrice,
        total_amount: quantity * unitPrice,
        channel,
        carrier,
        tracking_no: trackingNo,
      };
      setOrders((prev) => prev.map((o) => (o.id === editingId ? updated : o)));
      saveShopOrder({...updated, status: toFirestoreOrderStatus(updated.status)}).catch(() => {});
      pushToSheetSync('saveOrder', {
        id: updated.id,
        order_code: updated.order_code,
        customer: updated.customer,
        order_date: updated.order_date,
        status: updated.status,
        channel: updated.channel,
        carrier: updated.carrier,
        tracking_no: updated.tracking_no,
        items: [{sku: updated.sku, quantity: updated.quantity, unit_price: updated.unit_price}],
      });
      if (!isRunningInGas() && updated.channel === 'Website') {
        fetch('/api/shop/orders/action', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            orderCode: updated.order_code,
            carrier: updated.carrier,
            trackingNo: updated.tracking_no,
            actor: cloudUser?.email || 'ShopManager',
          }),
        }).catch(() => {});
      }
      setOrderModal({open: false, editing: null});
      showToast('Đã cập nhật đơn hàng.');
      return;
    }

    const created: Order = {
      id: `o-${Date.now()}`,
      order_code: orderCode,
      order_date: orderDate,
      customer: finalCustomer,
      sku: product.sku,
      product_name: product.name,
      quantity,
      unit_price: unitPrice,
      total_amount: quantity * unitPrice,
      status: 'new',
      channel,
      payment_method: 'COD',
      payment_status: 'unpaid',
      carrier,
      tracking_no: trackingNo,
    };

    setOrders((prev) => [created, ...prev]);
    saveShopOrder({...created, status: toFirestoreOrderStatus(created.status)}).catch(() => {});
    pushToSheetSync('saveOrder', {
      order_code: created.order_code,
      customer: created.customer,
      order_date: created.order_date,
      channel: created.channel,
      carrier: created.carrier,
      tracking_no: created.tracking_no,
      items: [{sku: created.sku, quantity: created.quantity, unit_price: created.unit_price}],
    });
    setOrderModal({open: false, editing: null});
    showToast('Đã tạo đơn hàng.');
  };

  const handleDeleteOrder = (id: string) => {
    setOrders((prev) => prev.filter((o) => o.id !== id));
    deleteShopOrder(id).catch(() => {});
    pushToSheetSync('deleteOrder', {id});
    showToast('Đã xóa đơn hàng.');
  };

  const handleStatusChange = (id: string, status: OrderStatus) => {
    const target = orders.find((o) => o.id === id);
    setOrders((prev) => prev.map((o) => (o.id === id ? {...o, status} : o)));
    if (target) {
      saveShopOrder({...target, status: toFirestoreOrderStatus(status)}).catch(() => {});
    }
    pushToSheetSync('updateOrderStatus', {id, status});
    if (!isRunningInGas() && target) {
      fetch('/api/shop/orders/action', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          orderCode: target.order_code,
          status,
          actor: cloudUser?.email || 'ShopManager',
        }),
      })
        .then(() => pullCentralStoreBridge(true))
        .catch(() => {});
    }
    showToast('Đã cập nhật trạng thái đơn.');
  };

  const handleReconcileOrderPayment = (ord: Order) => {
    const updatedOrder: Order = {...ord, payment_status: 'paid'};
    setOrders((prev) => prev.map((o) => (o.id === ord.id ? updatedOrder : o)));
    pushToSheetSync('reconcileOrderPayment', {
      id: ord.id,
      orderCode: ord.order_code,
      paymentStatus: 'paid',
      actor: cloudUser?.email || 'ShopManager',
    });

    if (!isRunningInGas()) {
      fetch('/api/shop/orders/action', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          orderCode: ord.order_code,
          paymentStatus: 'paid',
          actor: cloudUser?.email || 'ShopManager',
        }),
      })
        .then(() => pullCentralStoreBridge(true))
        .catch(() => {});
    }

    // Only create Finance INCOME if not already logged for this order_code
    const alreadyLogged = finance.some(
      (f) => f.type === 'INCOME' && (f.note || '').includes(ord.order_code),
    );
    if (!alreadyLogged) {
      const finRec: FinanceRecord = {
        id: `f-ord-${ord.order_code}`,
        type: 'INCOME',
        category: ord.channel === 'Website' ? 'Doanh thu Website' : 'Doanh thu',
        amount: ord.total_amount,
        transaction_date: toIsoDate(new Date()),
        note: `Thu tiền đơn ${ord.order_code} (${ord.payment_method || 'COD'})`,
      };
      setFinance((prev) => [finRec, ...prev]);
      saveShopFinance(finRec).catch(() => {});
      pushToSheetSync('saveFinance', finRec);
    }

    showToast(`Đã đối soát thu tiền & ghi Sổ Thu cho đơn ${ord.order_code}.`);
  };

  const handleDownloadBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      brand: 'THE DAIKY MIX SMART SHOP',
      products,
      orders,
      finance,
      reservations,
      auditLogs,
      storeAnalytics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-daiky-mix-backup-${toIsoDate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Đã xuất file sao lưu dữ liệu JSON.');
  };

  const handleSaveFinance = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const type = String(form.get('type') || 'INCOME') as 'INCOME' | 'EXPENSE';
    const category = String(form.get('category') || 'Khác');
    const amount = Math.max(0, Number(form.get('amount') || 0));
    const transactionDate = String(
      form.get('transaction_date') || new Date().toISOString().slice(0, 10),
    );
    const note = String(form.get('note') || '').trim();

    if (amount <= 0) {
      showToast('Số tiền phải lớn hơn 0.');
      return;
    }

    if (financeModal.editing) {
      const targetId = financeModal.editing.id;
      const updated: FinanceRecord = {
        id: targetId,
        type,
        category,
        amount,
        transaction_date: transactionDate,
        note,
      };
      setFinance((prev) => prev.map((f) => (f.id === targetId ? updated : f)));
      saveShopFinance(updated).catch(() => {});
      pushToSheetSync('saveFinance', updated);
      setFinanceModal({open: false, editing: null});
      showToast('Đã cập nhật giao dịch.');
      return;
    }

    const created: FinanceRecord = {
      id: `f-${Date.now()}`,
      type,
      category,
      amount,
      transaction_date: transactionDate,
      note,
    };

    setFinance((prev) => [created, ...prev]);
    saveShopFinance(created).catch(() => {});
    pushToSheetSync('saveFinance', created);
    setFinanceModal({open: false, editing: null});
    showToast('Đã lưu giao dịch.');
  };

  const handleDeleteFinance = (id: string) => {
    setFinance((prev) => prev.filter((f) => f.id !== id));
    deleteShopFinance(id).catch(() => {});
    pushToSheetSync('deleteFinance', {id});
    showToast('Đã xóa giao dịch.');
  };

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [products, productQuery]);

  const filteredInventory = useMemo(() => {
    return products.filter((p) => {
      if (inventoryFilter === 'out') return p.stock <= 0;
      if (inventoryFilter === 'low') return p.stock > 0 && p.stock <= p.min_stock;
      if (inventoryFilter === 'normal') return p.stock > p.min_stock;
      return true;
    });
  }, [products, inventoryFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderChannelFilter === 'Website' && o.channel !== 'Website') return false;
      if (orderChannelFilter === 'other' && o.channel === 'Website') return false;
      if (orderFilter === 'completed') return o.status === 'completed' || o.status === 'delivered';
      if (orderFilter === 'pending') {
        return !['completed', 'delivered', 'cancelled', 'rejected', 'returned', 'refunded'].includes(
          o.status,
        );
      }
      return true;
    });
  }, [orders, orderFilter, orderChannelFilter]);

  const filteredFinance = useMemo(() => {
    if (financeFilter === 'all') return finance;
    return finance.filter((f) => f.type === financeFilter);
  }, [finance, financeFilter]);

  const maxChartValue = useMemo(() => {
    const peak = dashboard.series.reduce((max, pt) => {
      const val = chartMode === 'revenue' ? pt.revenue : Math.max(pt.income, pt.expenses);
      return Math.max(max, val);
    }, 0);
    return peak > 0 ? peak : 1000000;
  }, [dashboard.series, chartMode]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] grid grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)]">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0F172A]/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Standalone Shop Manager Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] overflow-hidden bg-[#FFFFFF] border-r border-[#0F172A]/12 flex flex-col px-3.5 py-5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5 pb-4 mb-4 border-b border-[#0F172A]/12 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => triggerUpload('logo')}
              title="Tải lên logo cửa hàng"
              aria-label="Tải lên logo cửa hàng"
              className={`shrink-0 w-9 h-9 rounded-lg grid place-items-center transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                logoUrl
                  ? 'border border-[#0F172A]/15 bg-[#FFFFFF] overflow-hidden'
                  : 'border border-dashed border-[#0F172A]/35 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A] hover:bg-[#0F172A]/[0.03]'
              }`}
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo THE DAIKY MIX SMART SHOP"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Plus className="w-4 h-4" strokeWidth={2.25} />
              )}
            </button>

            <div title="THE DAIKY MIX SMART SHOP" className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-extrabold tracking-tight leading-tight text-[#0F172A]">
                THE DAIKY MIX
              </div>
              <div className="truncate text-[10.5px] font-bold tracking-[0.12em] leading-tight text-[#0F172A]/65 mt-0.5">
                SMART SHOP MANAGER
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Đóng menu"
            className="lg:hidden shrink-0 w-8 h-8 grid place-items-center rounded-lg text-[#0F172A] hover:bg-[#0F172A]/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto flex flex-col gap-1" aria-label="Điều hướng quản lý bán hàng">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'text-[#0F172A]/70 hover:bg-[#0F172A]/5 hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-[#0F172A]/10 space-y-2">
          <a
            href={getStorefrontPageUrl()}
            target={isRunningInGas() ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Store className="w-3.5 h-3.5 shrink-0 text-[#C8A24A]" />
              <span className="truncate">Website Storefront (Khách)</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#FFFFFF]/70" />
          </a>

          <a
            href={getStudioPageUrl()}
            target={isRunningInGas() ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#0F172A]/[0.03] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Rocket className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Web Dự án & Studio Viral</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/60" />
          </a>

          <a
            href={getGrowthOsPageUrl()}
            target={isRunningInGas() ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#0F172A]/[0.03] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Compass className="w-3.5 h-3.5 shrink-0 text-teal-700" />
              <span className="truncate">Brand & Growth OS</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/60" />
          </a>

          <a
            href={getAiWorkforcePageUrl()}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#0F172A]/[0.03] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Bot className="w-3.5 h-3.5 shrink-0 text-[#C8A24A]" />
              <span className="truncate">AI Workforce (Điều phối AI)</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/60" />
          </a>

          {!isRunningInGas() && (
            <button
              type="button"
              onClick={async () => {
                try {
                  if (cloudUser) {
                    await cloudSignOut();
                    showToast('Đã đăng xuất đồng bộ Cloud.');
                  } else {
                    await cloudSignIn();
                    showToast('Đã đăng nhập Google — Shop đang đồng bộ Real-time.');
                  }
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Lỗi đăng nhập Google.');
                }
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/16 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                {cloudUser ? (
                  <Cloud className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                )}
                <span className="truncate">
                  {cloudUser ? cloudUser.email || 'Cloud Sync Bật' : 'Đăng nhập Google Sync'}
                </span>
              </span>
              {cloudUser ? (
                <LogOut className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/50" />
              ) : (
                <LogIn className="w-3.5 h-3.5 shrink-0 text-[#0F172A]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setSheetModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/14 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {isRunningInGas()
                  ? 'Google Sheet (Real-time)'
                  : sheetSyncUrl
                    ? 'Đã gắn link Google Sheet'
                    : 'Liên kết Google Sheet'}
              </span>
            </span>
            <ExternalLink className="w-3 h-3 shrink-0 text-[#0F172A]/50" />
          </button>

          <div className="rounded-lg bg-[#0F172A] text-[#FFFFFF] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#FFFFFF]/70">
              <span>Giá trị tồn kho</span>
              <span className="font-mono font-semibold text-[#FFFFFF] tabular-nums">
                {dashboard.productCount} SKU
              </span>
            </div>
            <div className="text-sm font-extrabold tabular-nums">
              {formatCurrency(dashboard.stockValue)}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex flex-col bg-[#FFFFFF]">
        <header className="sticky top-0 z-20 bg-[#FFFFFF]/95 backdrop-blur-xs border-b border-[#0F172A]/12 px-4 sm:px-6 lg:px-7 h-14 flex items-center justify-between gap-4 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu"
              className="lg:hidden shrink-0 w-9 h-9 grid place-items-center rounded-lg border border-[#0F172A]/15 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <h1 className="min-w-0 truncate text-base sm:text-lg font-extrabold tracking-tight text-[#0F172A]">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 min-w-0">
            {isRunningInGas() ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#16A34A]/35 text-[#16A34A] bg-[#16A34A]/5 text-xs font-semibold whitespace-nowrap">
                <Cloud className="w-3.5 h-3.5" />
                <span>{cloudLastSyncedAt ? `Sheet ${cloudLastSyncedAt}` : 'Google Sheet Real-time'}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  if (cloudUser) {
                    await refreshSync();
                    showToast('Đã kéo dữ liệu Cloud mới nhất!');
                    return;
                  }
                  try {
                    await cloudSignIn();
                    showToast('Đã đồng bộ Cloud Real-time!');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Lỗi đăng nhập.');
                  }
                }}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                  cloudSyncStatus === 'synced' || sheetSyncUrl
                    ? 'border-[#16A34A]/35 text-[#16A34A] bg-[#16A34A]/5'
                    : 'border-[#0F172A]/20 text-[#0F172A] bg-[#FFFFFF]'
                }`}
              >
                {cloudUser || sheetSyncUrl ? <Cloud className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
                <span>
                  {cloudUser
                    ? cloudLastSyncedAt
                      ? `Cloud ${cloudLastSyncedAt}`
                      : 'Cloud Real-time'
                    : sheetSyncUrl
                      ? 'Google Sheet Sync'
                      : 'Đăng nhập Sync'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                triggerLoading(450);
                if (isRunningInGas() || sheetSyncUrl.trim()) {
                  await syncFromGoogleSheet(undefined, false);
                }
                if (cloudUser) {
                  await refreshSync();
                  if (!sheetSyncUrl.trim() && !isRunningInGas()) {
                    showToast('Đã cập nhật dữ liệu Cloud mới nhất!');
                  }
                }
              }}
              title="Làm mới & kéo dữ liệu mới nhất"
              aria-label="Làm mới dữ liệu"
              className="shrink-0 w-8 h-8 rounded-lg border border-[#0F172A]/15 bg-[#FFFFFF] text-[#0F172A]/75 hover:border-[#0F172A] hover:text-[#0F172A] grid place-items-center transition-colors"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
            </button>
            <span className="hidden sm:block text-xs font-bold tracking-tight text-[#0F172A]/80 truncate max-w-[200px]">
              THE DAIKY MIX SMART SHOP
            </span>
            <button
              type="button"
              onClick={() => triggerUpload('avatar')}
              title="Thay đổi ảnh đại diện"
              aria-label="Thay đổi ảnh đại diện"
              className={`shrink-0 w-9 h-9 rounded-full grid place-items-center transition-colors ${
                avatarUrl
                  ? 'border border-[#0F172A]/15 bg-[#FFFFFF] overflow-hidden'
                  : 'border border-dashed border-[#0F172A]/35 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A] hover:bg-[#0F172A]/[0.03]'
              }`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt="Ảnh đại diện"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Plus className="w-4 h-4" strokeWidth={2.25} />
              )}
            </button>
          </div>
        </header>

        <main className="relative flex-1 px-4 sm:px-6 lg:px-7 py-5 max-w-[1440px] w-full">
          <div
            className="pointer-events-none fixed inset-x-0 top-14 bottom-0 lg:left-[264px] z-0 flex items-center justify-center overflow-hidden"
            aria-hidden="true"
          >
            {!backdropError[page] ? (
              <img
                key={page}
                src={getStickerSrc(page)}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setBackdropError((prev) => ({...prev, [page]: true}))}
                className={`w-[260px] sm:w-[340px] lg:w-[400px] aspect-square object-contain mix-blend-multiply select-none transition-opacity duration-300 ${
                  isLoadingData ? 'opacity-0' : 'opacity-[0.18]'
                }`}
              />
            ) : (
              <DauDauFallbackSvg className="w-[240px] h-[240px] opacity-[0.12] text-[#0F172A]" />
            )}
          </div>

          <div className="relative z-10">
            {isLoadingData ? (
              <div
                role="status"
                aria-live="polite"
                className="min-h-[calc(100vh-9rem)] flex flex-col items-center justify-center gap-3 py-12"
              >
                <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
                  {!loadingImgError ? (
                    <img
                      src={getStickerSrc('loading')}
                      alt={LOADING_STICKER.alt}
                      referrerPolicy="no-referrer"
                      onError={() => setLoadingImgError(true)}
                      className="w-full h-full object-contain mix-blend-multiply animate-bounce"
                    />
                  ) : (
                    <DauDauFallbackSvg className="w-36 h-36 text-[#0F172A] animate-bounce" />
                  )}
                </div>
                <p className="text-sm font-bold text-[#0F172A] tracking-tight">
                  Dậu Dậu Đang Tải Dữ Liệu Cho Bạn nè!
                </p>
              </div>
            ) : (
              <>
                {page === 'dashboard' && (
                  <div className="space-y-4">
                    <section
                      aria-label="Lọc theo khoảng thời gian"
                      className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/12 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] mr-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Thời gian</span>
                        </span>
                        {(
                          [
                            {key: 'all', label: 'Tất cả'},
                            {key: 'today', label: 'Hôm nay'},
                            {key: '7d', label: '7 ngày'},
                            {key: 'month', label: 'Tháng này'},
                          ] as Array<{key: DatePreset; label: string}>
                        ).map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => handlePresetClick(item.key)}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                              datePreset === item.key
                                ? 'bg-[#0F172A] text-[#FFFFFF]'
                                : 'bg-[#FFFFFF] text-[#0F172A]/70 border border-[#0F172A]/15 hover:border-[#0F172A] hover:text-[#0F172A]'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#0F172A]/70">
                          <span>Từ</span>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => handleCustomDateChange('start', e.target.value)}
                            className="px-2 py-1 text-xs font-medium bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#0F172A]/70">
                          <span>Đến</span>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => handleCustomDateChange('end', e.target.value)}
                            className="px-2 py-1 text-xs font-medium bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                          />
                        </label>
                        {(startDate || endDate) && (
                          <button
                            type="button"
                            onClick={() => handlePresetClick('all')}
                            title="Đặt lại bộ lọc"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-[#0F172A] border border-[#0F172A]/20 hover:bg-[#0F172A]/5"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Đặt lại</span>
                          </button>
                        )}
                      </div>
                    </section>

                    <section aria-label="Chỉ số tổng quan" className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      {[
                        {
                          label: 'Doanh thu hoàn thành',
                          value: formatCurrency(dashboard.revenue),
                          icon: TrendingUp,
                          featured: true,
                        },
                        {
                          label: 'Tổng đơn hàng',
                          value: String(dashboard.orderCount),
                          icon: ShoppingBag,
                          featured: false,
                        },
                        {
                          label: 'Sản phẩm',
                          value: String(dashboard.productCount),
                          icon: Package,
                          featured: false,
                        },
                        {
                          label: 'Giá trị tồn kho',
                          value: formatCurrency(dashboard.stockValue),
                          icon: Warehouse,
                          featured: false,
                        },
                        {
                          label: 'Tổng thu',
                          value: formatCurrency(dashboard.income),
                          icon: Coins,
                          featured: false,
                        },
                        {
                          label: 'Tổng chi',
                          value: formatCurrency(dashboard.expenses),
                          icon: TrendingDown,
                          featured: false,
                        },
                        {
                          label: 'Chênh lệch thu chi',
                          value: formatCurrency(dashboard.cashNet),
                          icon: Wallet,
                          featured: true,
                        },
                        {
                          label: 'Cảnh báo kho',
                          value: String(dashboard.stockAlerts),
                          icon: AlertTriangle,
                          featured: false,
                        },
                      ].map((kpi) => {
                        const Icon = kpi.icon;
                        return (
                          <div
                            key={kpi.label}
                            className={`rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-h-[72px] border transition-colors ${
                              kpi.featured
                                ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                                : 'bg-[#FFFFFF]/88 backdrop-blur-[1px] text-[#0F172A] border-[#0F172A]/14 hover:border-[#0F172A]/35'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-[11px] font-semibold truncate ${
                                  kpi.featured ? 'text-[#FFFFFF]/75' : 'text-[#0F172A]/60'
                                }`}
                              >
                                {kpi.label}
                              </span>
                              <Icon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  kpi.featured ? 'text-[#FFFFFF]/80' : 'text-[#0F172A]/45'
                                }`}
                              />
                            </div>
                            <span className="mt-1.5 text-base sm:text-lg font-extrabold tabular-nums tracking-tight truncate">
                              {kpi.value}
                            </span>
                          </div>
                        );
                      })}
                    </section>

                    <section
                      aria-label="Chỉ số Storefront & Đối soát"
                      className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/12 rounded-lg px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
                    >
                      <div>
                        <span className="text-[#0F172A]/55 block">Tổng giá trị đơn (Chưa trừ hủy)</span>
                        <strong className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {formatCurrency(dashboard.grossOrdersValue)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#0F172A]/55 block">Đơn từ Website Storefront</span>
                        <strong className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {dashboard.websiteOrdersCount} đơn · Giữ chỗ {dashboard.totalReservedUnits} sp
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#0F172A]/55 block">Phễu Store (Xem / Thêm giỏ)</span>
                        <strong className="font-mono font-bold text-[#0F172A] tabular-nums">
                          {storeAnalytics.pageViews} xem · {storeAnalytics.addToCartCount} giỏ
                        </strong>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[#0F172A]/55 block">Tỉ lệ chuyển đổi Web</span>
                          <strong className="font-mono font-bold text-[#16A34A] tabular-nums">
                            {storeAnalytics.conversionRatePct}%
                          </strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => pullCentralStoreBridge(false)}
                          className="px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[11px] font-semibold hover:border-[#0F172A] whitespace-nowrap"
                        >
                          Kéo đơn Web
                        </button>
                      </div>
                    </section>

                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
                      <div className="lg:col-span-8 bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg p-4 flex flex-col justify-between">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0F172A]/10">
                          <div className="flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-[#0F172A]" />
                            <h2 className="text-sm font-bold text-[#0F172A]">Báo cáo biểu đồ</h2>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="inline-flex items-center gap-1 p-0.5 bg-[#0F172A]/5 rounded-md">
                              <button
                                type="button"
                                onClick={() => setChartMode('revenue')}
                                className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs whitespace-nowrap transition-colors ${
                                  chartMode === 'revenue'
                                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                                    : 'text-[#0F172A]/70 hover:text-[#0F172A]'
                                }`}
                              >
                                Doanh thu
                              </button>
                              <button
                                type="button"
                                onClick={() => setChartMode('cashflow')}
                                className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs whitespace-nowrap transition-colors ${
                                  chartMode === 'cashflow'
                                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                                    : 'text-[#0F172A]/70 hover:text-[#0F172A]'
                                }`}
                              >
                                Thu / Chi
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="relative pt-4 pb-1">
                          {hoveredIdx !== null && dashboard.series[hoveredIdx] && (
                            <div className="mb-2 flex items-center justify-between text-xs px-2.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF]">
                              <span className="font-semibold">Mốc: {dashboard.series[hoveredIdx].label}</span>
                              {chartMode === 'revenue' ? (
                                <span className="font-mono font-bold tabular-nums">
                                  Doanh thu: {formatCurrency(dashboard.series[hoveredIdx].revenue)}
                                </span>
                              ) : (
                                <span className="font-mono font-semibold tabular-nums">
                                  Thu: {formatCurrency(dashboard.series[hoveredIdx].income)} · Chi:{' '}
                                  {formatCurrency(dashboard.series[hoveredIdx].expenses)}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="h-[176px] flex items-end gap-2 pt-3 border-b border-[#0F172A]/15 relative">
                            <div
                              className="absolute inset-x-0 top-3 bottom-0 pointer-events-none flex flex-col justify-between"
                              aria-hidden="true"
                            >
                              {[1, 0.5, 0].map((ratio) => (
                                <div
                                  key={ratio}
                                  className="w-full border-t border-dashed border-[#0F172A]/10 flex items-center"
                                >
                                  <span className="-mt-3.5 text-[10px] font-mono text-[#0F172A]/45 bg-[#FFFFFF] pr-1">
                                    {formatCompact(Math.round(maxChartValue * ratio))}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="relative z-10 flex-1 h-full pl-9 flex items-end justify-between gap-1.5 sm:gap-2.5">
                              {dashboard.series.map((pt, idx) => {
                                const revHeight = Math.max(
                                  pt.revenue > 0 ? 6 : 2,
                                  Math.round((pt.revenue / maxChartValue) * 142),
                                );
                                const incHeight = Math.max(
                                  pt.income > 0 ? 6 : 2,
                                  Math.round((pt.income / maxChartValue) * 142),
                                );
                                const expHeight = Math.max(
                                  pt.expenses > 0 ? 6 : 2,
                                  Math.round((pt.expenses / maxChartValue) * 142),
                                );

                                return (
                                  <div
                                    key={pt.key}
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                    className="flex-1 min-w-0 h-full flex flex-col justify-end items-center group cursor-pointer"
                                  >
                                    {chartMode === 'revenue' ? (
                                      <div
                                        style={{height: `${revHeight}px`}}
                                        className={`w-full max-w-[34px] rounded-t-sm transition-opacity ${
                                          pt.revenue > 0
                                            ? 'bg-[#0F172A] group-hover:opacity-80'
                                            : 'bg-[#0F172A]/10'
                                        }`}
                                      />
                                    ) : (
                                      <div className="w-full max-w-[40px] flex items-end justify-center gap-1">
                                        <div
                                          style={{height: `${incHeight}px`}}
                                          className={`flex-1 rounded-t-sm ${
                                            pt.income > 0 ? 'bg-[#0F172A]' : 'bg-[#0F172A]/10'
                                          }`}
                                        />
                                        <div
                                          style={{height: `${expHeight}px`}}
                                          className={`flex-1 rounded-t-sm ${
                                            pt.expenses > 0 ? 'bg-[#0F172A]/35' : 'bg-[#0F172A]/10'
                                          }`}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="pl-9 pt-1.5 flex items-center justify-between gap-1.5 sm:gap-2.5">
                            {dashboard.series.map((pt) => (
                              <span
                                key={pt.key}
                                className="flex-1 text-center text-[10px] font-mono text-[#0F172A]/60 truncate"
                              >
                                {pt.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-4 bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#0F172A]/10">
                            <h2 className="text-sm font-bold text-[#0F172A]">Việc cần xử lý</h2>
                          </div>

                          <div className="divide-y divide-[#0F172A]/10">
                            <button
                              type="button"
                              onClick={() => {
                                setInventoryFilter('low');
                                handleNavigate('inventory');
                              }}
                              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#0F172A]/[0.03] transition-colors"
                            >
                              <span className="text-xs sm:text-[13px] font-medium text-[#0F172A]">
                                Sản phẩm sắp hết hàng
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-bold tabular-nums">
                                {dashboard.lowStock}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setInventoryFilter('out');
                                handleNavigate('inventory');
                              }}
                              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#0F172A]/[0.03] transition-colors"
                            >
                              <span className="text-xs sm:text-[13px] font-medium text-[#0F172A]">
                                Sản phẩm đã hết hàng
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-bold tabular-nums">
                                {dashboard.outOfStock}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOrderFilter('pending');
                                handleNavigate('orders');
                              }}
                              className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#0F172A]/[0.03] transition-colors"
                            >
                              <span className="text-xs sm:text-[13px] font-medium text-[#0F172A]">
                                Đơn hàng đang xử lý
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-bold tabular-nums">
                                {dashboard.pendingOrders}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div className="pt-3 mt-2 border-t border-[#0F172A]/10 grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => openStockModal()}
                            className="px-3 py-1.5 rounded-md border border-[#0F172A]/25 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap transition-colors"
                          >
                            Nhập / Xuất kho
                          </button>
                          <button
                            type="button"
                            onClick={() => setOrderModal({open: true, editing: null})}
                            className="px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap transition-colors"
                          >
                            + Tạo đơn
                          </button>
                        </div>
                      </div>
                    </section>

                    {/* Collapsible: Product Revenue Comparison Bar Chart & Top 5 Lowest Stock */}
                    <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                      <div className="lg:col-span-7 bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                        <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#0F172A]/10">
                          <div className="flex items-center gap-2 min-w-0">
                            <BarChart3 className="w-4 h-4 text-[#0F172A] shrink-0" />
                            <div className="min-w-0">
                              <h2 className="text-sm font-bold text-[#0F172A] truncate">
                                So sánh doanh thu theo từng sản phẩm
                              </h2>
                              <p className="text-[11px] text-[#0F172A]/60 truncate">
                                Tính trên đơn hàng hoàn thành trong kỳ đang lọc · Xếp hạng cao đến thấp
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowProductRevPanel((v) => !v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#0F172A]/15 bg-[#FFFFFF] text-[11px] font-semibold text-[#0F172A]/75 hover:border-[#0F172A] hover:text-[#0F172A] whitespace-nowrap shrink-0"
                          >
                            <span>{showProductRevPanel ? 'Thu gọn' : 'Mở rộng'}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                showProductRevPanel ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {showProductRevPanel && (
                          <div className="p-4">
                            {dashboard.productRevenueStats.length === 0 || dashboard.revenue <= 0 ? (
                              <div className="py-10 text-center text-xs text-[#0F172A]/60">
                                Chưa có doanh thu từ đơn hàng hoàn thành trong khoảng thời gian này.
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {hoveredProductIdx !== null &&
                                  dashboard.productRevenueStats[hoveredProductIdx] && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF]">
                                      <span className="font-semibold truncate max-w-[65%]">
                                        {dashboard.productRevenueStats[hoveredProductIdx].sku} —{' '}
                                        {dashboard.productRevenueStats[hoveredProductIdx].name}
                                      </span>
                                      <span className="font-mono font-bold tabular-nums">
                                        {formatCurrency(
                                          dashboard.productRevenueStats[hoveredProductIdx].revenue,
                                        )}{' '}
                                        ({dashboard.productRevenueStats[hoveredProductIdx].quantity} sp)
                                      </span>
                                    </div>
                                  )}

                                <div className="h-[196px] flex items-end gap-2 sm:gap-3 pt-6 border-b border-[#0F172A]/15 relative">
                                  <div
                                    className="absolute inset-x-0 top-6 bottom-0 pointer-events-none flex flex-col justify-between"
                                    aria-hidden="true"
                                  >
                                    {[1, 0.5, 0].map((ratio) => (
                                      <div
                                        key={ratio}
                                        className="w-full border-t border-dashed border-[#0F172A]/10 flex items-center"
                                      >
                                        <span className="-mt-3.5 text-[10px] font-mono text-[#0F172A]/45 bg-[#FFFFFF] pr-1">
                                          {formatCompact(
                                            Math.round(dashboard.maxProductRevenue * ratio),
                                          )}
                                        </span>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="relative z-10 flex-1 h-full pl-10 flex items-end justify-around gap-2 sm:gap-3 overflow-x-auto">
                                    {dashboard.productRevenueStats.map((item, idx) => {
                                      const barH = Math.max(
                                        item.revenue > 0 ? 10 : 3,
                                        Math.round(
                                          (item.revenue / dashboard.maxProductRevenue) * 138,
                                        ),
                                      );
                                      const isTop = idx === 0 && item.revenue > 0;
                                      return (
                                        <div
                                          key={item.sku}
                                          onMouseEnter={() => setHoveredProductIdx(idx)}
                                          onMouseLeave={() => setHoveredProductIdx(null)}
                                          className="flex-1 min-w-[64px] max-w-[116px] h-full flex flex-col justify-end items-center group cursor-pointer"
                                        >
                                          <span className="mb-1 text-[10px] font-mono font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                                            {formatCompact(item.revenue)}
                                          </span>
                                          <div
                                            style={{height: `${barH}px`}}
                                            className={`w-full max-w-[46px] rounded-t-sm transition-opacity ${
                                              isTop
                                                ? 'bg-[#0F172A] group-hover:opacity-85'
                                                : item.revenue > 0
                                                  ? 'bg-[#0F172A]/65 group-hover:bg-[#0F172A]'
                                                  : 'bg-[#0F172A]/12'
                                            }`}
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="pl-10 flex items-start justify-around gap-2 sm:gap-3 overflow-x-auto">
                                  {dashboard.productRevenueStats.map((item, idx) => {
                                    const sharePct =
                                      dashboard.revenue > 0
                                        ? Math.round((item.revenue / dashboard.revenue) * 100)
                                        : 0;
                                    const isTop = idx === 0 && item.revenue > 0;
                                    return (
                                      <div
                                        key={item.sku}
                                        className="flex-1 min-w-[64px] max-w-[116px] text-center space-y-0.5"
                                      >
                                        <div className="text-[10px] font-mono font-bold text-[#0F172A] truncate">
                                          {item.sku}
                                        </div>
                                        <div
                                          className="text-[10px] text-[#0F172A]/65 truncate"
                                          title={item.name}
                                        >
                                          {item.name}
                                        </div>
                                        <div className="text-[10px] font-semibold text-[#0F172A]/75 tabular-nums">
                                          {isTop ? (
                                            <span className="inline-block px-1.5 py-0.5 rounded bg-[#0F172A] text-[#FFFFFF] text-[9px] font-bold">
                                              Bán chạy #{idx + 1} · {sharePct}%
                                            </span>
                                          ) : (
                                            <span>
                                              {item.quantity} sp · {sharePct}%
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-5 bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                        <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[#0F172A]/10">
                          <div className="flex items-center gap-2 min-w-0">
                            <AlertTriangle className="w-4 h-4 text-[#0F172A] shrink-0" />
                            <div className="min-w-0">
                              <h2 className="text-sm font-bold text-[#0F172A] truncate">
                                Top 5 sản phẩm tồn kho thấp nhất
                              </h2>
                              <p className="text-[11px] text-[#0F172A]/60 truncate">
                                Ưu tiên nhập hàng kịp thời tránh đứt đơn
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowLowStockPanel((v) => !v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#0F172A]/15 bg-[#FFFFFF] text-[11px] font-semibold text-[#0F172A]/75 hover:border-[#0F172A] hover:text-[#0F172A] whitespace-nowrap shrink-0"
                          >
                            <span>{showLowStockPanel ? 'Thu gọn' : 'Mở rộng'}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                showLowStockPanel ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {showLowStockPanel && (
                          <div className="divide-y divide-[#0F172A]/10">
                            {dashboard.lowStockTop5.length === 0 ? (
                              <div className="p-6 text-center text-xs text-[#0F172A]/60">
                                Chưa có sản phẩm nào trong kho.
                              </div>
                            ) : (
                              dashboard.lowStockTop5.map((item) => {
                                const isOut = item.stock <= 0;
                                const isLow = item.stock > 0 && item.stock <= item.min_stock;
                                return (
                                  <div
                                    key={item.id}
                                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#0F172A]/[0.02]"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-[11px] font-bold text-[#0F172A]">
                                          {item.sku}
                                        </span>
                                        <span
                                          className={`text-[10px] font-bold ${
                                            isOut
                                              ? 'text-[#DC2626]'
                                              : isLow
                                                ? 'text-[#D97706]'
                                                : 'text-[#16A34A]'
                                          }`}
                                        >
                                          {isOut ? 'Hết hàng' : isLow ? 'Sắp hết' : 'An toàn'}
                                        </span>
                                      </div>
                                      <div className="text-xs font-medium text-[#0F172A]/85 truncate">
                                        {item.name}
                                      </div>
                                      <div className="text-[11px] text-[#0F172A]/60 tabular-nums">
                                        Tồn: <strong className="text-[#0F172A]">{item.stock}</strong> / Định mức:{' '}
                                        {item.min_stock}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openStockModal(item.sku, 'IN')}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span>Nhập kho</span>
                                    </button>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-[#0F172A]/10">
                        <h2 className="text-sm font-bold text-[#0F172A]">Đơn hàng gần đây</h2>
                        <button
                          type="button"
                          onClick={() => handleNavigate('orders')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] hover:underline whitespace-nowrap"
                        >
                          <span>Xem tất cả</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[560px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2.5 px-4">Mã đơn</th>
                              <th className="py-2.5 px-4">Ngày đặt</th>
                              <th className="py-2.5 px-4">Khách hàng</th>
                              <th className="py-2.5 px-4">Trạng thái</th>
                              <th className="py-2.5 px-4 text-right">Giá trị</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                            {dashboard.recentOrders.map((order) => (
                              <tr key={order.id} className="hover:bg-[#0F172A]/[0.02]">
                                <td className="py-2.5 px-4 font-mono text-xs font-semibold text-[#0F172A]">
                                  {order.order_code}
                                </td>
                                <td className="py-2.5 px-4 tabular-nums text-[#0F172A]/65 text-xs">
                                  {order.order_date}
                                </td>
                                <td className="py-2.5 px-4 text-[#0F172A] font-medium">
                                  {order.customer}
                                </td>
                                <td className="py-2.5 px-4">
                                  <span
                                    className={`text-xs font-semibold ${
                                      order.status === 'completed'
                                        ? 'text-[#16A34A]'
                                        : order.status === 'cancelled' || order.status === 'returned'
                                          ? 'text-[#DC2626]'
                                          : 'text-[#0F172A]/75'
                                    }`}
                                  >
                                    {ORDER_STATUS_LABELS[order.status]}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 text-right font-bold tabular-nums text-[#0F172A]">
                                  {formatCurrency(order.total_amount)}
                                </td>
                              </tr>
                            ))}
                            {dashboard.recentOrders.length === 0 && (
                              <tr>
                                <td colSpan={5} className="py-7 text-center text-xs text-[#0F172A]/55">
                                  Không có đơn hàng trong khoảng thời gian đã chọn.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>
                )}

                {page === 'products' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-[#0F172A]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={productQuery}
                          onChange={(e) => setProductQuery(e.target.value)}
                          placeholder="Tìm theo SKU, tên hoặc danh mục..."
                          className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#0F172A]/20 rounded-lg text-[#0F172A] placeholder:text-[#0F172A]/40 focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => pushCatalogToCentralStore(products, false)}
                          className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                        >
                          Đồng bộ Storefront
                        </button>
                        <button
                          type="button"
                          onClick={handleImportBlueprintToApp}
                          className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                        >
                          Nạp 6 SKU Chuẩn
                        </button>
                        <button
                          type="button"
                          onClick={() => openProductModal(null)}
                          className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                        >
                          + Thêm sản phẩm
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[820px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2.5 px-4">SKU</th>
                              <th className="py-2.5 px-4">Tên sản phẩm</th>
                              <th className="py-2.5 px-4">Danh mục</th>
                              <th className="py-2.5 px-4 text-right">Giá vốn</th>
                              <th className="py-2.5 px-4 text-right">Giá bán</th>
                              <th className="py-2.5 px-4 text-right">Khả dụng</th>
                              <th className="py-2.5 px-4">Storefront</th>
                              <th className="py-2.5 px-4 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                            {filteredProducts.map((p) => {
                              const pubStatus: PublishStatus = p.publishStatus || 'published';
                              const reserved = Number(p.reserved_stock || 0);
                              const available = Math.max(0, p.stock - reserved);
                              return (
                                <tr key={p.id} className="hover:bg-[#0F172A]/[0.02]">
                                  <td className="py-2.5 px-4 font-mono text-xs font-semibold">{p.sku}</td>
                                  <td className="py-2.5 px-4 font-medium">{p.name}</td>
                                  <td className="py-2.5 px-4 text-[#0F172A]/65">{p.category || '—'}</td>
                                  <td className="py-2.5 px-4 text-right tabular-nums">
                                    {formatCurrency(p.cost_price)}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                                    {formatCurrency(p.selling_price)}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                                    {available}
                                    {reserved > 0 && (
                                      <span className="ml-1 text-[10px] font-normal text-[#D97706]">
                                        (giữ {reserved})
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <button
                                      type="button"
                                      onClick={() => handleToggleProductPublish(p)}
                                      className={`px-2 py-1 rounded text-[11px] font-semibold border whitespace-nowrap ${
                                        pubStatus === 'published'
                                          ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#15803D]'
                                          : 'border-[#0F172A]/20 bg-[#0F172A]/5 text-[#0F172A]/70'
                                      }`}
                                    >
                                      {PUBLISH_STATUS_LABELS[pubStatus] || pubStatus}
                                    </button>
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => openProductModal(p)}
                                        aria-label={`Sửa ${p.name}`}
                                        className="p-1.5 rounded-md text-[#0F172A]/70 hover:text-[#0F172A] hover:bg-[#0F172A]/5"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProduct(p.id)}
                                        aria-label={`Xóa ${p.name}`}
                                        className="p-1.5 rounded-md text-[#0F172A]/50 hover:text-[#DC2626] hover:bg-[#DC2626]/5"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredProducts.length === 0 && (
                              <tr>
                                <td colSpan={8} className="py-10 text-center text-sm text-[#0F172A]/55">
                                  Không tìm thấy sản phẩm phù hợp.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {page === 'inventory' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg self-start">
                        {[
                          {key: 'all', label: 'Tất cả'},
                          {key: 'normal', label: 'Bình thường'},
                          {key: 'low', label: 'Sắp hết'},
                          {key: 'out', label: 'Hết hàng'},
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() =>
                              setInventoryFilter(tab.key as 'all' | 'normal' | 'low' | 'out')
                            }
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                              inventoryFilter === tab.key
                                ? 'bg-[#0F172A] text-[#FFFFFF]'
                                : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setStockModalOpen(true)}
                        className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                      >
                        + Nhập / Xuất kho
                      </button>
                    </div>

                    <div className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[760px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2.5 px-4">SKU</th>
                              <th className="py-2.5 px-4">Sản phẩm</th>
                              <th className="py-2.5 px-4 text-right">Tồn vật lý</th>
                              <th className="py-2.5 px-4 text-right">Giữ chỗ (Web)</th>
                              <th className="py-2.5 px-4 text-right">Khả dụng bán</th>
                              <th className="py-2.5 px-4 text-right">Định mức</th>
                              <th className="py-2.5 px-4 text-right">Giá trị tồn</th>
                              <th className="py-2.5 px-4">Trạng thái</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                            {filteredInventory.map((p) => {
                              const reserved = Number(p.reserved_stock || 0);
                              const available = Math.max(0, p.stock - reserved);
                              return (
                                <tr key={p.id} className="hover:bg-[#0F172A]/[0.02]">
                                  <td className="py-2.5 px-4 font-mono text-xs font-semibold">{p.sku}</td>
                                  <td className="py-2.5 px-4 font-medium">{p.name}</td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">{p.stock}</td>
                                  <td className="py-2.5 px-4 text-right tabular-nums text-[#D97706] font-semibold">
                                    {reserved}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-bold tabular-nums">{available}</td>
                                  <td className="py-2.5 px-4 text-right tabular-nums text-[#0F172A]/65">
                                    {p.min_stock}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                                    {formatCurrency(p.stock * p.cost_price)}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <span
                                      className={`text-xs font-semibold ${
                                        available <= 0
                                          ? 'text-[#DC2626]'
                                          : available <= p.min_stock
                                            ? 'text-[#D97706]'
                                            : 'text-[#16A34A]'
                                      }`}
                                    >
                                      {available <= 0
                                        ? 'Hết hàng'
                                        : available <= p.min_stock
                                          ? 'Sắp hết'
                                          : 'Bình thường'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredInventory.length === 0 && (
                              <tr>
                                <td colSpan={8} className="py-10 text-center text-sm text-[#0F172A]/55">
                                  Không có sản phẩm nào trong nhóm này.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {page === 'orders' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
                          {[
                            {key: 'all', label: 'Tất cả'},
                            {key: 'pending', label: 'Đang xử lý'},
                            {key: 'completed', label: 'Hoàn thành'},
                          ].map((tab) => (
                            <button
                              key={tab.key}
                              type="button"
                              onClick={() => setOrderFilter(tab.key as 'all' | 'pending' | 'completed')}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                                orderFilter === tab.key
                                  ? 'bg-[#0F172A] text-[#FFFFFF]'
                                  : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        <div className="inline-flex items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
                          {[
                            {key: 'all', label: 'Mọi kênh'},
                            {key: 'Website', label: 'Website'},
                            {key: 'other', label: 'Nội bộ / Sàn'},
                          ].map((ch) => (
                            <button
                              key={ch.key}
                              type="button"
                              onClick={() =>
                                setOrderChannelFilter(ch.key as 'all' | 'Website' | 'other')
                              }
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                                orderChannelFilter === ch.key
                                  ? 'bg-[#0F172A] text-[#FFFFFF]'
                                  : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                              }`}
                            >
                              {ch.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => pullCentralStoreBridge(false)}
                          className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                        >
                          Kéo đơn Website
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderModal({open: true, editing: null})}
                          className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                        >
                          + Tạo đơn hàng
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[940px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2.5 px-4">Mã đơn</th>
                              <th className="py-2.5 px-4">Kênh</th>
                              <th className="py-2.5 px-4">Khách hàng</th>
                              <th className="py-2.5 px-4 text-right">Giá trị</th>
                              <th className="py-2.5 px-4">Thanh toán &amp; Đối soát</th>
                              <th className="py-2.5 px-4">Trạng thái</th>
                              <th className="py-2.5 px-4">Cập nhật</th>
                              <th className="py-2.5 px-4 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                            {filteredOrders.map((o) => {
                              const payStatus: PaymentStatus = o.payment_status || 'unpaid';
                              return (
                                <tr key={o.id} className="hover:bg-[#0F172A]/[0.02]">
                                  <td className="py-2.5 px-4">
                                    <div className="font-mono text-xs font-semibold">{o.order_code}</div>
                                    <div className="text-[11px] text-[#0F172A]/55 tabular-nums">
                                      {o.order_date}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-4 text-xs font-semibold">
                                    {o.channel || 'Direct'}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <div className="font-medium">{o.customer}</div>
                                    {o.phone && (
                                      <div className="text-[11px] font-mono text-[#0F172A]/55">
                                        {o.phone}
                                        {o.tracking_no ? ` · ${o.carrier || ''} ${o.tracking_no}` : ''}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                                    {formatCurrency(o.total_amount)}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`text-xs font-semibold ${
                                          payStatus === 'paid'
                                            ? 'text-[#16A34A]'
                                            : payStatus === 'pending_verification'
                                              ? 'text-[#D97706]'
                                              : 'text-[#0F172A]/65'
                                        }`}
                                      >
                                        {o.payment_method === 'BANK_TRANSFER' ? 'CK' : 'COD'} ·{' '}
                                        {PAYMENT_STATUS_LABELS[payStatus]}
                                      </span>
                                      {payStatus !== 'paid' &&
                                        !['cancelled', 'rejected', 'refunded'].includes(o.status) && (
                                          <button
                                            type="button"
                                            onClick={() => handleReconcileOrderPayment(o)}
                                            className="px-2 py-0.5 rounded border border-[#0F172A]/20 bg-[#FFFFFF] text-[10.5px] font-semibold text-[#0F172A] hover:bg-[#0F172A] hover:text-[#FFFFFF] whitespace-nowrap"
                                          >
                                            Thu tiền
                                          </button>
                                        )}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <span
                                      className={`text-xs font-semibold ${
                                        o.status === 'completed' || o.status === 'delivered'
                                          ? 'text-[#16A34A]'
                                          : ['cancelled', 'rejected', 'returned', 'refunded'].includes(
                                                o.status,
                                              )
                                            ? 'text-[#DC2626]'
                                            : 'text-[#0F172A]/75'
                                      }`}
                                    >
                                      {ORDER_STATUS_LABELS[o.status] || o.status}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <select
                                      value={o.status}
                                      onChange={(e) =>
                                        handleStatusChange(o.id, e.target.value as OrderStatus)
                                      }
                                      className="px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] border border-[#0F172A]/20 rounded-md text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                                    >
                                      {Object.entries(ORDER_STATUS_LABELS).map(([key, label]) => (
                                        <option key={key} value={key}>
                                          {label}
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="py-2.5 px-4 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setOrderModal({open: true, editing: o})}
                                        aria-label={`Sửa ${o.order_code}`}
                                        className="p-1.5 rounded-md text-[#0F172A]/70 hover:text-[#0F172A] hover:bg-[#0F172A]/5"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteOrder(o.id)}
                                        aria-label={`Xóa ${o.order_code}`}
                                        className="p-1.5 rounded-md text-[#0F172A]/50 hover:text-[#DC2626] hover:bg-[#DC2626]/5"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredOrders.length === 0 && (
                              <tr>
                                <td colSpan={8} className="py-10 text-center text-sm text-[#0F172A]/55">
                                  Chưa có đơn hàng nào.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {page === 'finance' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
                      {[
                        {label: 'Tổng thu', value: formatCurrency(financeTotals.income), featured: false},
                        {label: 'Tổng chi', value: formatCurrency(financeTotals.expenses), featured: false},
                        {label: 'Chênh lệch', value: formatCurrency(financeTotals.cashNet), featured: true},
                        {label: 'Số giao dịch', value: String(finance.length), featured: false},
                      ].map((item) => (
                        <div
                          key={item.label}
                          className={`rounded-lg px-3.5 py-2.5 flex flex-col justify-between min-h-[72px] border ${
                            item.featured
                              ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                              : 'bg-[#FFFFFF]/88 backdrop-blur-[1px] text-[#0F172A] border-[#0F172A]/14'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-semibold ${
                              item.featured ? 'text-[#FFFFFF]/75' : 'text-[#0F172A]/60'
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="mt-1.5 text-lg font-extrabold tabular-nums">
                            {item.value}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg self-start">
                        {[
                          {key: 'all', label: 'Tất cả'},
                          {key: 'INCOME', label: 'Thu'},
                          {key: 'EXPENSE', label: 'Chi'},
                        ].map((tab) => (
                          <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFinanceFilter(tab.key as 'all' | 'INCOME' | 'EXPENSE')}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors ${
                              financeFilter === tab.key
                                ? 'bg-[#0F172A] text-[#FFFFFF]'
                                : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setFinanceModal({open: true, editing: null})}
                        className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                      >
                        + Ghi giao dịch
                      </button>
                    </div>

                    <div className="bg-[#FFFFFF]/88 backdrop-blur-[1px] border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[660px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2.5 px-4">Ngày</th>
                              <th className="py-2.5 px-4">Loại</th>
                              <th className="py-2.5 px-4">Danh mục</th>
                              <th className="py-2.5 px-4 text-right">Số tiền</th>
                              <th className="py-2.5 px-4">Ghi chú</th>
                              <th className="py-2.5 px-4 text-right">Thao tác</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                            {filteredFinance.map((item) => (
                              <tr key={item.id} className="hover:bg-[#0F172A]/[0.02]">
                                <td className="py-2.5 px-4 tabular-nums text-[#0F172A]/70">
                                  {item.transaction_date}
                                </td>
                                <td className="py-2.5 px-4">
                                  <span
                                    className={`text-xs font-semibold ${
                                      item.type === 'INCOME' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                                    }`}
                                  >
                                    {item.type === 'INCOME' ? 'Thu' : 'Chi'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 font-medium">{item.category}</td>
                                <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                                  {formatCurrency(item.amount)}
                                </td>
                                <td className="py-2.5 px-4 text-[#0F172A]/70">{item.note || '—'}</td>
                                <td className="py-2.5 px-4 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setFinanceModal({open: true, editing: item})}
                                      aria-label={`Sửa giao dịch ${item.category}`}
                                      className="p-1.5 rounded-md text-[#0F172A]/70 hover:text-[#0F172A] hover:bg-[#0F172A]/5"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFinance(item.id)}
                                      aria-label={`Xóa giao dịch ${item.category}`}
                                      className="p-1.5 rounded-md text-[#0F172A]/50 hover:text-[#DC2626] hover:bg-[#DC2626]/5"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {filteredFinance.length === 0 && (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-sm text-[#0F172A]/55">
                                  Chưa có giao dịch nào.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
                {page === 'audit' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
                      {[
                        {
                          label: 'Đồng bộ Storefront',
                          value: bridgeLastSyncedAt
                            ? bridgeLastSyncedAt.slice(11, 19)
                            : isRunningInGas()
                              ? 'GAS Trực tiếp'
                              : 'Sẵn sàng',
                        },
                        {
                          label: 'Đang giữ chỗ (Active)',
                          value: String(reservations.filter((r) => r.status === 'active').length),
                        },
                        {
                          label: 'Tỉ lệ chuyển đổi Web',
                          value: `${storeAnalytics.conversionRatePct}%`,
                        },
                        {
                          label: 'Sự kiện Audit Log',
                          value: String(auditLogs.length),
                        },
                      ].map((card) => (
                        <div
                          key={card.label}
                          className="rounded-lg px-3.5 py-2.5 bg-[#FFFFFF]/88 border border-[#0F172A]/14"
                        >
                          <div className="text-[11px] font-semibold text-[#0F172A]/60">
                            {card.label}
                          </div>
                          <div className="mt-1 text-base font-extrabold font-mono text-[#0F172A] tabular-nums">
                            {card.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF]/88 border border-[#0F172A]/14 rounded-lg px-4 py-3">
                      <div className="text-xs text-[#0F172A]/75">
                        Cầu nối Apps Script: <strong>{gasBridgeConnected || isRunningInGas() ? 'Đã kết nối' : 'Lưu cục bộ trên Server'}</strong>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => pushCatalogToCentralStore(products, false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold hover:border-[#0F172A]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đẩy danh mục lên Web</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => pullCentralStoreBridge(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold hover:border-[#0F172A]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Kéo đơn &amp; log mới</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadBackupJson}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
                        >
                          <FileJson className="w-3.5 h-3.5" />
                          <span>Tải Backup JSON</span>
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#FFFFFF]/88 border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#0F172A]/10 flex items-center justify-between">
                        <h2 className="text-sm font-bold text-[#0F172A]">
                          Giữ chỗ tồn kho (Stock Reservations · TTL 30 phút)
                        </h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[600px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2 px-4">Mã đơn</th>
                              <th className="py-2 px-4">SKU</th>
                              <th className="py-2 px-4 text-right">Số lượng</th>
                              <th className="py-2 px-4">Trạng thái</th>
                              <th className="py-2 px-4">Hết hạn</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-xs">
                            {reservations.slice(0, 20).map((r) => (
                              <tr key={r.id}>
                                <td className="py-2 px-4 font-mono font-semibold">{r.order_code}</td>
                                <td className="py-2 px-4 font-mono">{r.sku}</td>
                                <td className="py-2 px-4 text-right font-mono tabular-nums">{r.quantity}</td>
                                <td className="py-2 px-4 font-semibold">{r.status}</td>
                                <td className="py-2 px-4 font-mono text-[#0F172A]/65">
                                  {String(r.expires_at || '').slice(0, 16).replace('T', ' ')}
                                </td>
                              </tr>
                            ))}
                            {reservations.length === 0 && (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-xs text-[#0F172A]/55">
                                  Chưa có giữ chỗ tồn kho từ Storefront.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="bg-[#FFFFFF]/88 border border-[#0F172A]/14 rounded-lg overflow-hidden">
                      <div className="px-4 py-3 border-b border-[#0F172A]/10">
                        <h2 className="text-sm font-bold text-[#0F172A]">Nhật ký hệ thống (Audit Logs)</h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[680px]">
                          <thead>
                            <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                              <th className="py-2 px-4">Thời gian</th>
                              <th className="py-2 px-4">Tác nhân</th>
                              <th className="py-2 px-4">Hành động</th>
                              <th className="py-2 px-4">Đối tượng</th>
                              <th className="py-2 px-4">Chi tiết</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#0F172A]/10 text-xs">
                            {auditLogs.slice(0, 40).map((log) => (
                              <tr key={log.id}>
                                <td className="py-2 px-4 font-mono text-[#0F172A]/65">
                                  {String(log.timestamp || '').slice(0, 19).replace('T', ' ')}
                                </td>
                                <td className="py-2 px-4 font-medium">{log.actor}</td>
                                <td className="py-2 px-4 font-mono font-semibold">{log.action}</td>
                                <td className="py-2 px-4 font-mono">{log.entity}</td>
                                <td className="py-2 px-4 text-[#0F172A]/75">{log.detail || '—'}</td>
                              </tr>
                            ))}
                            {auditLogs.length === 0 && (
                              <tr>
                                <td colSpan={5} className="py-8 text-center text-xs text-[#0F172A]/55">
                                  Chưa có sự kiện nhật ký nào.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleImageSelected}
      />
      <input
        ref={stickerInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        className="hidden"
        onChange={handleStickerFilesSelected}
      />

      {productModal.open && (
        <Modal
          title={productModal.editing ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm'}
          onClose={() => setProductModal({open: false, editing: null})}
        >
          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Mã SKU</span>
                <input
                  name="sku"
                  type="text"
                  defaultValue={productModal.editing?.sku || ''}
                  readOnly={Boolean(productModal.editing)}
                  placeholder="Để trống để tự động tạo"
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] read-only:bg-[#0F172A]/5 read-only:text-[#0F172A]/60 focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <SmartCombobox
                label="Tên sản phẩm *"
                value={productFormDraft.name}
                placeholder="Chọn hoặc nhập tên sản phẩm..."
                required
                options={productDropdownOptions.names}
                savedOptions={dropdownPresets.names}
                onChange={(val) => {
                  const matched = !productModal.editing
                    ? products.find((p) => p.name.toLowerCase() === val.trim().toLowerCase())
                    : undefined;
                  setProductFormDraft((prev) => ({
                    name: val,
                    category: matched && !prev.category ? matched.category : prev.category,
                    supplier: matched && !prev.supplier ? matched.supplier : prev.supplier,
                  }));
                }}
                onSaveOption={(val) => addDropdownOption('names', val)}
                onRemoveOption={(val) => removeDropdownOption('names', val)}
              />

              <SmartCombobox
                label="Danh mục"
                value={productFormDraft.category}
                placeholder="Chọn hoặc thêm danh mục..."
                options={productDropdownOptions.categories}
                savedOptions={dropdownPresets.categories}
                onChange={(val) => setProductFormDraft((prev) => ({...prev, category: val}))}
                onSaveOption={(val) => addDropdownOption('categories', val)}
                onRemoveOption={(val) => removeDropdownOption('categories', val)}
              />

              <SmartCombobox
                label="Nhà cung cấp"
                value={productFormDraft.supplier}
                placeholder="Chọn hoặc thêm nhà cung cấp..."
                options={productDropdownOptions.suppliers}
                savedOptions={dropdownPresets.suppliers}
                onChange={(val) => setProductFormDraft((prev) => ({...prev, supplier: val}))}
                onSaveOption={(val) => addDropdownOption('suppliers', val)}
                onRemoveOption={(val) => removeDropdownOption('suppliers', val)}
              />

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Giá vốn</span>
                <input
                  name="cost_price"
                  type="number"
                  min={0}
                  defaultValue={productModal.editing?.cost_price ?? 0}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Giá bán</span>
                <input
                  name="selling_price"
                  type="number"
                  min={0}
                  defaultValue={productModal.editing?.selling_price ?? 0}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Tồn tối thiểu</span>
                <input
                  name="min_stock"
                  type="number"
                  min={0}
                  defaultValue={productModal.editing?.min_stock ?? 0}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              {!productModal.editing && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-[#0F172A]">Tồn đầu kỳ</span>
                  <input
                    name="opening_stock"
                    type="number"
                    min={0}
                    defaultValue={0}
                    className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Hiển thị Storefront</span>
                <select
                  name="publishStatus"
                  defaultValue={productModal.editing?.publishStatus || 'published'}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                >
                  <option value="published">Mở bán công khai (Published)</option>
                  <option value="draft">Bản nháp (Draft)</option>
                  <option value="hidden">Tạm ẩn (Hidden)</option>
                  <option value="out_of_stock">Tạm hết hàng</option>
                  <option value="discontinued">Ngừng kinh doanh</option>
                </select>
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F172A]">Ảnh công khai (URL / đường dẫn)</span>
                <input
                  name="image"
                  type="text"
                  defaultValue={productModal.editing?.image || ''}
                  placeholder="/src/assets/images/daiky_moss_cube_design_1795877900668.jpg"
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F172A]">Mô tả công khai cho khách</span>
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={productModal.editing?.description || ''}
                  placeholder="Mô tả vật liệu, kích thước, bảo hành hiển thị trên Website Storefront..."
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => setProductModal({open: false, editing: null})}
                className="px-4 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
              >
                {productModal.editing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {sheetModalOpen && (
        <Modal title="Liên kết Google Sheet / Apps Script" onClose={() => setSheetModalOpen(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const url = String(form.get('sync_url') || '').trim();
              setSheetSyncUrl(url);
              setSheetModalOpen(false);
              if (url) {
                syncFromGoogleSheet(url, false);
                showToast('Đã lưu link & đồng bộ dữ liệu Google Sheet.');
              } else {
                showToast('Đã gỡ liên kết đồng bộ.');
              }
            }}
            className="space-y-4"
          >
            <p className="text-xs text-[#0F172A]/70 leading-relaxed">
              Dán đường dẫn Web App Google Apps Script (<code className="font-mono">.../exec</code>) để mọi thao tác thêm sản phẩm, kho, đơn hàng và thu chi tự động đẩy về Google Sheet của bạn.
            </p>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A]">URL Web App Google Apps Script</span>
              <input
                name="sync_url"
                type="url"
                defaultValue={sheetSyncUrl}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
              />
            </label>
            <div className="pt-2.5 border-t border-[#0F172A]/10 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-[#0F172A]/70">
                  Sticker Dậu Dậu (đã đóng gói sẵn trên Apps Script, hoặc tự tải ảnh lên):
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => triggerStickerUpload('auto')}
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold hover:bg-[#1E293B]"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải Sticker vô</span>
                  </button>
                  <button
                    type="button"
                    onClick={downloadAllStickers}
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-[11px] font-semibold hover:border-[#0F172A]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải 6 Sticker</span>
                  </button>
                  {Object.keys(customStickers).length > 0 && (
                    <button
                      type="button"
                      onClick={resetCustomStickers}
                      title="Khôi phục 6 sticker mặc định"
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-[#0F172A]/15 bg-[#FFFFFF] text-[#0F172A]/70 text-[11px] font-semibold hover:text-[#0F172A] hover:border-[#0F172A]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Mặc định</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {STICKER_SLOTS.map((slot) => (
                  <button
                    key={slot.key}
                    type="button"
                    onClick={() => triggerStickerUpload(slot.key)}
                    title={`Bấm để đổi sticker: ${slot.label}`}
                    className={`group flex flex-col items-center gap-1 p-1.5 rounded-md border text-center transition-colors ${
                      customStickers[slot.key]
                        ? 'border-[#0F172A] bg-[#0F172A]/[0.04]'
                        : 'border-[#0F172A]/12 bg-[#FFFFFF] hover:border-[#0F172A]/40'
                    }`}
                  >
                    <img
                      src={getStickerSrc(slot.key)}
                      alt={slot.label}
                      className="w-9 h-9 object-contain mix-blend-multiply"
                    />
                    <span className="text-[10px] font-medium text-[#0F172A]/75 leading-tight truncate w-full">
                      {slot.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => {
                  const inputEl = document.querySelector<HTMLInputElement>('input[name="sync_url"]');
                  syncFromGoogleSheet(inputEl?.value, false);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#0F172A]/[0.04] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
              >
                Kéo dữ liệu từ Sheet
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSheetModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
                >
                  Lưu liên kết
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {stockModalOpen && (
        <Modal title="Ghi nhận nhập / xuất kho" onClose={() => setStockModalOpen(false)}>
          <form
            key={`${stockModalPreset.sku}-${stockModalPreset.type}`}
            onSubmit={handleStockTransaction}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F172A]">Sản phẩm *</span>
                <select
                  name="sku"
                  required
                  defaultValue={stockModalPreset.sku || products[0]?.sku || ''}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.sku}>
                      {p.sku} — {p.name} (Tồn: {p.stock})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Loại giao dịch</span>
                <select
                  name="type"
                  defaultValue={stockModalPreset.type || 'IN'}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                >
                  <option value="IN">Nhập kho</option>
                  <option value="OUT">Xuất kho</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Số lượng *</span>
                <input
                  name="quantity"
                  type="number"
                  min={1}
                  required
                  defaultValue={1}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => setStockModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
              >
                Lưu giao dịch
              </button>
            </div>
          </form>
        </Modal>
      )}

      {orderModal.open && (
        <Modal
          title={orderModal.editing ? 'Chỉnh sửa đơn hàng' : 'Tạo đơn hàng'}
          onClose={() => setOrderModal({open: false, editing: null})}
        >
          <OrderForm
            products={products}
            editing={orderModal.editing}
            customerOptions={productDropdownOptions.customers}
            savedCustomers={dropdownPresets.customers}
            onSaveCustomer={(val) => addDropdownOption('customers', val)}
            onRemoveCustomer={(val) => removeDropdownOption('customers', val)}
            onSubmit={handleSaveOrder}
            onCancel={() => setOrderModal({open: false, editing: null})}
          />
        </Modal>
      )}

      {financeModal.open && (
        <Modal
          title={financeModal.editing ? 'Chỉnh sửa giao dịch' : 'Ghi nhận thu / chi'}
          onClose={() => setFinanceModal({open: false, editing: null})}
        >
          <form onSubmit={handleSaveFinance} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Loại</span>
                <select
                  name="type"
                  defaultValue={financeModal.editing?.type || 'INCOME'}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                >
                  <option value="INCOME">Thu nhập</option>
                  <option value="EXPENSE">Chi phí</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Danh mục</span>
                <select
                  name="category"
                  defaultValue={financeModal.editing?.category || 'Vốn góp'}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                >
                  <option>Vốn góp</option>
                  <option>Doanh thu</option>
                  <option>Nhập hàng</option>
                  <option>Sản xuất</option>
                  <option>Đóng gói</option>
                  <option>Phí sàn</option>
                  <option>Quảng cáo</option>
                  <option>Khác</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Số tiền *</span>
                <input
                  name="amount"
                  type="number"
                  min={1}
                  required
                  defaultValue={financeModal.editing?.amount ?? ''}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Ngày giao dịch</span>
                <input
                  name="transaction_date"
                  type="date"
                  defaultValue={
                    financeModal.editing?.transaction_date || new Date().toISOString().slice(0, 10)
                  }
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>

              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-semibold text-[#0F172A]">Ghi chú</span>
                <input
                  name="note"
                  type="text"
                  defaultValue={financeModal.editing?.note || ''}
                  className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => setFinanceModal({open: false, editing: null})}
                className="px-4 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
              >
                {financeModal.editing ? 'Lưu thay đổi' : 'Lưu giao dịch'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/45 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] border border-[#0F172A]/15 rounded-xl p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#0F172A]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-8 h-8 grid place-items-center rounded-lg text-[#0F172A]/60 hover:text-[#0F172A] hover:bg-[#0F172A]/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function OrderForm({
  products,
  editing,
  customerOptions,
  savedCustomers,
  onSaveCustomer,
  onRemoveCustomer,
  onSubmit,
  onCancel,
}: {
  products: Product[];
  editing: Order | null;
  customerOptions: string[];
  savedCustomers: string[];
  onSaveCustomer: (val: string) => void;
  onRemoveCustomer: (val: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const [selectedSku, setSelectedSku] = useState(editing?.sku || products[0]?.sku || '');
  const [unitPrice, setUnitPrice] = useState(editing?.unit_price ?? products[0]?.selling_price ?? 0);
  const [customer, setCustomer] = useState(editing?.customer || '');

  const handleSkuChange = (sku: string) => {
    setSelectedSku(sku);
    const found = products.find((p) => p.sku === sku);
    if (found) setUnitPrice(found.selling_price);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Mã đơn hàng *</span>
          <input
            name="order_code"
            type="text"
            required
            defaultValue={editing?.order_code || ''}
            placeholder="VD: DM-261127-03"
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>

        <div>
          <input type="hidden" name="customer" value={customer} />
          <SmartCombobox
            label="Khách hàng"
            value={customer}
            placeholder="Chọn hoặc nhập tên khách hàng..."
            options={customerOptions}
            savedOptions={savedCustomers}
            onChange={setCustomer}
            onSaveOption={onSaveCustomer}
            onRemoveOption={onRemoveCustomer}
          />
        </div>

        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-xs font-semibold text-[#0F172A]">Sản phẩm *</span>
          <select
            name="sku"
            value={selectedSku}
            onChange={(e) => handleSkuChange(e.target.value)}
            required
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.sku}>
                {p.sku} — {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Số lượng *</span>
          <input
            name="quantity"
            type="number"
            min={1}
            required
            defaultValue={editing?.quantity ?? 1}
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Giá bán / sản phẩm</span>
          <input
            name="unit_price"
            type="number"
            min={0}
            value={unitPrice}
            onChange={(e) => setUnitPrice(Number(e.target.value || 0))}
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Ngày đặt</span>
          <input
            name="order_date"
            type="date"
            defaultValue={editing?.order_date || new Date().toISOString().slice(0, 10)}
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Kênh bán</span>
          <select
            name="channel"
            defaultValue={editing?.channel || 'Direct'}
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          >
            <option value="Direct">Trực tiếp / Nội bộ</option>
            <option value="Website">Website Storefront</option>
            <option value="Shopee">Shopee</option>
            <option value="TikTok">TikTok Shop</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Đơn vị vận chuyển</span>
          <input
            name="carrier"
            type="text"
            defaultValue={editing?.carrier || ''}
            placeholder="VD: GHTK / GHN / SPX"
            className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#0F172A]">Mã vận đơn</span>
          <input
            name="tracking_no"
            type="text"
            defaultValue={editing?.tracking_no || ''}
            placeholder="VD: GHTK8932011"
            className="w-full px-3 py-2 text-sm font-mono border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
          />
        </label>
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#0F172A]/10">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A]"
        >
          Hủy
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
        >
          {editing ? 'Lưu thay đổi' : 'Tạo đơn'}
        </button>
      </div>
    </form>
  );
}

function DauDauFallbackSvg({className = 'w-24 h-24'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M48 22c3-8 11-10 15-4 4-6 13-3 12 6 5 1 6 8 1 11"
        fill="#F06449"
        stroke="#0F172A"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="54" r="26" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3.5" />
      <path d="M45 50l7 3-7 3M75 50l-7 3 7 3" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="44" cy="60" rx="5" ry="3" fill="#F79D8E" />
      <ellipse cx="76" cy="60" rx="5" ry="3" fill="#F79D8E" />
      <path d="M55 56l5 6 5-6-5-3z" fill="#F5B731" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="38" y="76" width="44" height="28" rx="12" fill="#0F172A" />
      <circle cx="60" cy="90" r="4" fill="#FFFFFF" />
    </svg>
  );
}

interface SmartComboboxProps {
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  options: string[];
  savedOptions: string[];
  onChange: (value: string) => void;
  onSaveOption: (value: string) => void;
  onRemoveOption: (value: string) => void;
}

function SmartCombobox({
  label,
  value,
  placeholder,
  required,
  options,
  savedOptions,
  onChange,
  onSaveOption,
  onRemoveOption,
}: SmartComboboxProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const query = value.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!query) return options;
    return options.filter((item) => item.toLowerCase().includes(query));
  }, [options, query]);

  const exactSaved = savedOptions.some((item) => item.toLowerCase() === query);
  const exactInOptions = options.some((item) => item.toLowerCase() === query);

  return (
    <div ref={wrapperRef} className="relative space-y-1.5">
      <span className="block text-xs font-semibold text-[#0F172A]">{label}</span>
      <div className="relative">
        <input
          type="text"
          value={value}
          required={required}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          className="w-full pl-3 pr-8 py-2 text-sm border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Mở danh sách ${label}`}
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 grid place-items-center rounded-md text-[#0F172A]/55 hover:text-[#0F172A] hover:bg-[#0F172A]/5"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#FFFFFF] border border-[#0F172A]/20 rounded-lg shadow-lg max-h-48 overflow-y-auto py-1">
          {filtered.map((item) => {
            const isSaved = savedOptions.some((s) => s.toLowerCase() === item.toLowerCase());
            return (
              <div key={item} className="flex items-center justify-between gap-1 px-2.5 py-1.5 hover:bg-[#0F172A]/5">
                <button
                  type="button"
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  className="flex-1 text-left text-xs font-medium text-[#0F172A] truncate"
                >
                  {item}
                </button>
                {isSaved && (
                  <button
                    type="button"
                    title="Xóa khỏi danh sách"
                    aria-label={`Xóa ${item}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveOption(item);
                    }}
                    className="shrink-0 w-5 h-5 grid place-items-center rounded text-[#0F172A]/40 hover:text-[#DC2626] hover:bg-[#DC2626]/5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && !query && (
            <div className="px-3 py-2 text-xs text-[#0F172A]/50">Chưa có mục nào. Nhập để tạo mới.</div>
          )}

          {query && (!exactInOptions || !exactSaved) && (
            <button
              type="button"
              onClick={() => {
                onSaveOption(value.trim());
                setOpen(false);
              }}
              className="w-full px-2.5 py-1.5 text-left text-xs font-semibold text-[#0F172A] border-t border-[#0F172A]/10 hover:bg-[#0F172A] hover:text-[#FFFFFF] flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Lưu &ldquo;{value.trim()}&rdquo; vào dropdown</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
