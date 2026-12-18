import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Bot,
  Calculator,
  Cloud,
  CloudOff,
  Compass,
  ExternalLink,
  FileSpreadsheet,
  Film,
  FlaskConical,
  LayoutDashboard,
  Link2,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Rocket,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import {useWorkspace} from './context/WorkspaceContext';
import GlobalDashboardView from './components/GlobalDashboardView';
import ResearchSourcingView from './components/ResearchSourcingView';
import RdLabView from './components/RdLabView';
import PricingBudgetView from './components/PricingBudgetView';
import ProductContentStudio from './components/ProductContentStudio';
import MultiSkuVideoStudio from './components/MultiSkuVideoStudio';
import LaunchRoadmapView from './components/LaunchRoadmapView';
import RiskImprovementView from './components/RiskImprovementView';
import {SKU_BLUEPRINTS, STARTUP_BUDGET} from './data/dailyMixBlueprint';
import {
  callGas,
  getAiWorkforcePageUrl,
  getGrowthOsPageUrl,
  getShopPageUrl,
  getStorefrontPageUrl,
  isRunningInGas,
  resolveAssetSrc,
  useGasAssetsReady,
} from './utils/gasBridge';
import {broadcastRealtimeSync} from './utils/realtimeSync';

type CommandPageKey =
  | 'global'
  | 'research'
  | 'rd_lab'
  | 'pricing'
  | 'studio'
  | 'video_studio'
  | 'roadmap'
  | 'governance';

const STORAGE_KEYS = {
  PRODUCTS: 'tdm_products_v1',
  FINANCE: 'tdm_finance_v1',
  SHEET_SYNC_URL: 'tdm_sheet_sync_url_v1',
};

const PAGE_STICKERS: Record<CommandPageKey, {src: string; alt: string}> = {
  global: {
    src: '/src/assets/images/sticker_chicken_dashboard_1795798365664.jpg',
    alt: 'Dậu Dậu tổng quan đa sản phẩm',
  },
  research: {
    src: '/src/assets/images/sticker_chicken_inventory_1795798365359.jpg',
    alt: 'Dậu Dậu nghiên cứu nguồn hàng',
  },
  rd_lab: {
    src: '/src/assets/images/sticker_chicken_products_1795798364897.jpg',
    alt: 'Dậu Dậu phòng R&D sản phẩm mới',
  },
  pricing: {
    src: '/src/assets/images/sticker_chicken_finance_1795798368145.jpg',
    alt: 'Dậu Dậu tính giá vốn và lợi nhuận',
  },
  studio: {
    src: '/src/assets/images/sticker_chicken_products_1795798364897.jpg',
    alt: 'Dậu Dậu thiết kế sản phẩm và bao bì',
  },
  video_studio: {
    src: '/src/assets/images/sticker_chicken_products_1795798364897.jpg',
    alt: 'Dậu Dậu sản xuất video thành phẩm theo từng SKU',
  },
  roadmap: {
    src: '/src/assets/images/sticker_chicken_dashboard_1795798365664.jpg',
    alt: 'Dậu Dậu theo dõi lộ trình mở bán',
  },
  governance: {
    src: '/src/assets/images/sticker_chicken_finance_1795798368145.jpg',
    alt: 'Dậu Dậu quản trị rủi ro và ngưỡng đỏ',
  },
};

const NAV_ITEMS: Array<{
  key: CommandPageKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {
    key: 'global',
    label: 'Global Dashboard & DNA',
    subtitle: 'Đa sản phẩm, Brand DNA & KPI',
    icon: LayoutDashboard,
  },
  {
    key: 'research',
    label: 'Nghiên cứu, NCC & Khám phá',
    subtitle: 'Đối thủ, 1688/VN, QC & Mùa vụ',
    icon: Compass,
  },
  {
    key: 'rd_lab',
    label: 'Phòng R&D Sản phẩm Mới',
    subtitle: 'Nghiên cứu dòng mới ngoài 6 SKU',
    icon: FlaskConical,
  },
  {
    key: 'pricing',
    label: 'Giá vốn & Ngân sách',
    subtitle: 'BOM, phí sàn & ngân sách mở khóa',
    icon: Calculator,
  },
  {
    key: 'studio',
    label: 'Mockup Studio 3D – Sản phẩm & Cửa hàng',
    subtitle: 'Mô phỏng 3D Sản phẩm, Bao bì & Cửa hàng',
    icon: Palette,
  },
  {
    key: 'video_studio',
    label: 'Video Sản Phẩm (Bỏ Riêng SKU)',
    subtitle: 'Xuất Video Thành Phẩm Có Logo theo từng SKU',
    icon: Film,
  },
  {
    key: 'roadmap',
    label: 'Lộ trình Mở bán 30 ngày',
    subtitle: 'Triển khai theo từng sản phẩm',
    icon: Rocket,
  },
  {
    key: 'governance',
    label: 'Ngưỡng Đỏ & Rủi ro',
    subtitle: 'Red Threshold, Rủi ro & PDCA',
    icon: ShieldAlert,
  },
];

function loadStoredArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  useGasAssetsReady();
  const inGas = isRunningInGas();
  const {
    user,
    authReady,
    syncStatus,
    syncBackend,
    syncError,
    lastSyncedAt,
    sheetSyncUrl,
    setSheetSyncUrl,
    refreshSync,
    signIn,
    signOut,
    products,
    activeProduct,
    activeProductScope,
    setActiveProductScope,
    redEvaluations,
    brandDna,
    syncProductFinanceToShop,
    syncAllWorkspaceProductsToShop,
  } = useWorkspace();

  const [page, setPage] = useState<CommandPageKey>('global');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [backdropError, setBackdropError] = useState<Partial<Record<CommandPageKey, boolean>>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncUrlDraft, setSyncUrlDraft] = useState(sheetSyncUrl);
  const [refreshing, setRefreshing] = useState(false);
  const toastTimerRef = useRef<number | null>(null);
  const lastPushedCatalogSigRef = useRef<string>('');

  const catalogSyncSignature = useMemo(
    () =>
      products
        .map(
          (p) =>
            `${p.id}|${p.sku}|${p.status}|${p.sellingPrice}|${p.costPrice}|${p.name}|${p.dimensions}|${p.coverImage || ''}|${p.minStock}|${p.initialStock}`,
        )
        .join(';;'),
    [products],
  );

  useEffect(() => {
    if (!products.length || !catalogSyncSignature) return;
    if (lastPushedCatalogSigRef.current === catalogSyncSignature) return;
    const timer = window.setTimeout(() => {
      lastPushedCatalogSigRef.current = catalogSyncSignature;
      syncAllWorkspaceProductsToShop(products).catch(() => {});
    }, 450);
    return () => window.clearTimeout(timer);
  }, [products, catalogSyncSignature, syncAllWorkspaceProductsToShop]);

  useEffect(() => {
    setSyncUrlDraft(sheetSyncUrl);
  }, [sheetSyncUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
        setSyncModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshSync();
      showToast('Đã kéo và đồng bộ bản dữ liệu mới nhất!');
    } catch {
      showToast('Không thể làm mới đồng bộ lúc này.');
    } finally {
      setRefreshing(false);
    }
  };

  const redAlertCount = useMemo(
    () => redEvaluations.filter((r) => r.severity === 'red').length,
    [redEvaluations],
  );

  const handleImportBlueprintToShopWeb = async () => {
    try {
      await syncProductFinanceToShop(activeProduct);

      const existingProducts = loadStoredArray<{id: string; sku: string; [k: string]: unknown}>(
        STORAGE_KEYS.PRODUCTS,
      );
      const existingBySku = new Map(
        existingProducts.map((p) => [String(p.sku || '').toUpperCase(), p]),
      );
      const blueprintBySku = new Map(
        SKU_BLUEPRINTS.map((bp) => [bp.sku.toUpperCase(), bp]),
      );
      const workspaceBySku = new Map(
        products.map((wp) => [String(wp.sku || '').trim().toUpperCase(), wp]),
      );

      const mergedBySku = new Map<string, Record<string, unknown>>();

      // 1. Sync ALL Workspace Studio products first (6 canonical + R&D / custom active SKUs)
      products.forEach((wp, idx) => {
        const skuUpper = String(wp.sku || '').trim().toUpperCase();
        if (!skuUpper || !String(wp.name || '').trim()) return;
        const prev = existingBySku.get(skuUpper);
        const bp = blueprintBySku.get(skuUpper);
        const pubStatus =
          wp.status === 'active'
            ? 'published'
            : wp.status === 'discontinued'
              ? 'discontinued'
              : 'hidden';
        const highlights =
          Array.isArray(wp.highlights) && wp.highlights.length > 0
            ? wp.highlights
            : bp?.highlights || [];
        mergedBySku.set(skuUpper, {
          ...(prev || {}),
          id: (prev?.id as string) || bp?.id || `p-ws-${skuUpper.toLowerCase()}-${idx + 1}`,
          sku: skuUpper,
          name: wp.name,
          category: wp.category || bp?.category || 'Đèn tiểu cảnh',
          supplier: wp.supplierSummary || bp?.supplier || '1688 + VN',
          cost_price: wp.costPrice || bp?.cost_price || 0,
          selling_price: wp.sellingPrice || bp?.selling_price || 0,
          min_stock: wp.minStock ?? bp?.min_stock ?? 5,
          stock: typeof prev?.stock === 'number' ? prev.stock : wp.initialStock ?? bp?.initial_stock ?? 15,
          publishStatus: pubStatus,
          image: wp.coverImage || bp?.image || '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
          dimensions: wp.dimensions || bp?.dimensions || '',
          highlights,
          description: highlights.length > 0 ? highlights.join(' · ') : wp.productDna?.usp || '',
          preserveExistingStock: typeof prev?.stock !== 'number',
        });
      });

      // 2. Ensure any canonical blueprint missing from workspace is also included
      SKU_BLUEPRINTS.forEach((bp, idx) => {
        const skuUpper = bp.sku.toUpperCase();
        if (mergedBySku.has(skuUpper)) return;
        const prev = existingBySku.get(skuUpper);
        const wp = workspaceBySku.get(skuUpper);
        mergedBySku.set(skuUpper, {
          ...(prev || {}),
          id: (prev?.id as string) || bp.id || `p-bp-${idx + 1}`,
          sku: bp.sku,
          name: bp.name,
          category: bp.category,
          supplier: bp.supplier,
          cost_price: bp.cost_price,
          selling_price: bp.selling_price,
          min_stock: bp.min_stock,
          stock: typeof prev?.stock === 'number' ? prev.stock : bp.initial_stock,
          publishStatus: wp ? (wp.status === 'active' ? 'published' : 'hidden') : prev?.publishStatus || 'published',
          image: bp.image,
          dimensions: bp.dimensions,
          highlights: bp.highlights,
          description: bp.highlights.join(' · '),
        });
      });

      // 3. Preserve any Shop-only extra products not in Studio workspace
      existingProducts.forEach((p) => {
        const skuUpper = String(p.sku || '').trim().toUpperCase();
        if (skuUpper && !mergedBySku.has(skuUpper)) {
          mergedBySku.set(skuUpper, p);
        }
      });

      const mergedShopList = Array.from(mergedBySku.values());
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(mergedShopList));

      const existingFinance = loadStoredArray<{id: string; [k: string]: unknown}>(
        STORAGE_KEYS.FINANCE,
      );
      const existingFinIds = new Set(existingFinance.map((f) => String(f.id || '')));
      const todayStr = new Date().toISOString().slice(0, 10);
      const totalStartupCapital = STARTUP_BUDGET.reduce((s, b) => s + b.amount, 0);

      const candidateFinance = [
        {
          id: 'f-bp-capital',
          type: 'INCOME',
          category: 'Vốn góp',
          amount: totalStartupCapital,
          transaction_date: todayStr,
          note: 'Vốn khởi tạo dự án THE DAIKY MIX LumiCube (16–20 triệu)',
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

      const newFinance = candidateFinance.filter((rec) => !existingFinIds.has(rec.id));
      if (newFinance.length > 0) {
        localStorage.setItem(
          STORAGE_KEYS.FINANCE,
          JSON.stringify([...newFinance, ...existingFinance]),
        );
      }

      if (isRunningInGas()) {
        await callGas('handleApiAction', {
          action: 'syncProductsUpsert',
          payload: {products: mergedShopList},
        }).catch(() => {});
        if (newFinance.length > 0) {
          await callGas('handleApiAction', {
            action: 'importBlueprint',
            payload: {
              products: mergedShopList.map((p) => ({...p, opening_stock: p.stock})),
              finance: newFinance,
            },
          }).catch(() => {});
        }
      } else {
        await fetch('/api/shop/sync-products', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({mode: 'upsert', products: mergedShopList}),
        }).catch(() => {});

        const sheetUrl = (localStorage.getItem(STORAGE_KEYS.SHEET_SYNC_URL) || '').trim();
        if (sheetUrl) {
          fetch(sheetUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: {'Content-Type': 'text/plain;charset=utf-8'},
            body: JSON.stringify({
              action: 'syncProductsUpsert',
              payload: {products: mergedShopList},
            }),
          }).catch(() => {});
          newFinance.forEach((f) => {
            fetch(sheetUrl, {
              method: 'POST',
              mode: 'no-cors',
              headers: {'Content-Type': 'text/plain;charset=utf-8'},
              body: JSON.stringify({action: 'saveFinance', payload: f}),
            }).catch(() => {});
          });
        }
      }

      const publishedCount = mergedShopList.filter(
        (item) => String(item.publishStatus || 'published') === 'published',
      ).length;
      broadcastRealtimeSync('studio', `${mergedShopList.length}-skus`);
      showToast(
        `Đã đồng bộ đủ ${mergedShopList.length} SKU (${publishedCount} đang mở bán Store) sang Shop Manager + Storefront!`,
      );
    } catch {
      showToast('Không thể đồng bộ dữ liệu sang trình duyệt.');
    }
  };

  const handleAuthAction = async () => {
    try {
      if (user) {
        await signOut();
        showToast('Đã đăng xuất khỏi tài khoản đồng bộ Cloud.');
      } else {
        await signIn();
        showToast('Đăng nhập Google thành công — Dữ liệu đang đồng bộ Real-time.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi đăng nhập Google.');
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.key === page) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0F172A] grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)]">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#0F172A]/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Command Center Dedicated Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[276px] overflow-hidden bg-[#FFFFFF] border-r border-[#0F172A]/12 flex flex-col px-3.5 py-5 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5 pb-4 mb-3 border-b border-[#0F172A]/12 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-extrabold tracking-tight text-[#0F172A]">
              {brandDna.brandName || 'THE DAIKY MIX'}
            </div>
            <div className="truncate text-[10.5px] font-bold tracking-[0.12em] text-[#0F172A]/60 mt-0.5">
              HỆ THỐNG QUẢN TRỊ &amp; AI STUDIO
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

        <nav className="flex-1 overflow-y-auto flex flex-col gap-1" aria-label="Điều hướng dự án">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setPage(item.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#0F172A] ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'text-[#0F172A]/75 hover:bg-[#0F172A]/5 hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[12.5px] font-bold leading-tight truncate">{item.label}</span>
                    {item.key === 'governance' && redAlertCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-[#FFFFFF] text-[10px] font-mono font-bold shrink-0">
                        {redAlertCount}
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10.5px] truncate mt-0.5 ${
                      active ? 'text-[#FFFFFF]/70' : 'text-[#0F172A]/50'
                    }`}
                  >
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-3 border-t border-[#0F172A]/10 space-y-2">
          <div className="rounded-lg bg-[#0F172A] text-[#FFFFFF] p-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#FFFFFF]/70">
              <span className="truncate">Đang thao tác</span>
              <span className="font-mono font-semibold text-[#FFFFFF]">{activeProduct.sku}</span>
            </div>
            <div className="text-xs font-extrabold truncate">{activeProduct.name}</div>
            <div className="text-[11px] font-mono text-[#FFFFFF]/80 tabular-nums">
              {products.length} sản phẩm · Giá {activeProduct.sellingPrice.toLocaleString('vi-VN')}đ
            </div>
          </div>

          {inGas ? (
            <button
              type="button"
              onClick={handleManualRefresh}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#16A34A]/35 bg-[#16A34A]/5 text-xs font-semibold text-[#0F172A] hover:border-[#16A34A]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Cloud className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                <span className="truncate">
                  {lastSyncedAt ? `Sheet Sync (${lastSyncedAt})` : 'Google Sheet Real-time'}
                </span>
              </span>
              <RotateCcw className={`w-3.5 h-3.5 shrink-0 text-[#0F172A]/60 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleAuthAction}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/18 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  {user ? (
                    <Cloud className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  ) : syncBackend === 'gas_sheet' ? (
                    <Cloud className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  ) : (
                    <CloudOff className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  )}
                  <span className="truncate">
                    {!authReady
                      ? 'Đang kiểm tra đồng bộ...'
                      : user
                        ? user.email || 'Đã đồng bộ Cloud'
                        : syncBackend === 'gas_sheet'
                          ? 'Đang đồng bộ qua Sheet'
                          : 'Đăng nhập Google (Cloud)'}
                  </span>
                </span>
                {user ? (
                  <LogOut className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
                ) : (
                  <LogIn className="w-3.5 h-3.5 shrink-0 text-[#0F172A]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/14 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {sheetSyncUrl ? 'Đã gắn link Google Sheet' : 'Gắn link Google Sheet Sync'}
                  </span>
                </span>
              </button>
            </>
          )}

          <a
            href={getStorefrontPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A] text-xs font-bold text-[#FFFFFF] hover:bg-[#1E293B] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Store className="w-3.5 h-3.5 shrink-0 text-[#C8A24A]" />
              <span className="truncate">Website Storefront (Khách)</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#FFFFFF]/70" />
          </a>

          <a
            href={getShopPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-bold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Web Quản lý Bán hàng (riêng)</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href={getGrowthOsPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-bold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Compass className="w-3.5 h-3.5 shrink-0 text-teal-600" />
              <span className="truncate">Brand & Growth OS</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href="./supplier-rfq.html"
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-bold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
              <span className="truncate">Đặt hàng NCC (Excel)</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href={getAiWorkforcePageUrl()}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-bold text-[#0F172A] hover:border-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Bot className="w-3.5 h-3.5 shrink-0 text-[#C8A24A]" />
              <span className="truncate">AI Workforce (Vận hành AI)</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex flex-col bg-[#FFFFFF]">
        <header className="sticky top-0 z-20 bg-[#FFFFFF]/95 backdrop-blur-xs border-b border-[#0F172A]/12 px-4 sm:px-6 lg:px-7 h-14 flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Mở menu"
              className="lg:hidden shrink-0 w-9 h-9 grid place-items-center rounded-lg border border-[#0F172A]/15 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex items-baseline gap-2.5">
              <h1 className="truncate text-sm sm:text-base font-extrabold tracking-tight text-[#0F172A]">
                {activeNav.label}
              </h1>
              <span className="hidden xl:inline text-xs text-[#0F172A]/55 truncate">
                {activeNav.subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Persistent Product Switcher */}
            <select
              aria-label="Chuyển đổi không gian sản phẩm"
              value={activeProductScope}
              onChange={(e) => setActiveProductScope(e.target.value)}
              className="max-w-[180px] sm:max-w-[230px] px-2.5 py-1.5 text-xs font-bold border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] truncate"
            >
              <option value="global">Global (Toàn dự án)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name}
                </option>
              ))}
            </select>

            {redAlertCount > 0 && (
              <button
                type="button"
                onClick={() => setPage('governance')}
                className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DC2626] text-[#FFFFFF] text-xs font-bold whitespace-nowrap shrink-0"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{redAlertCount} Cảnh báo Đỏ</span>
              </button>
            )}

            <button
              type="button"
              onClick={inGas ? handleManualRefresh : user ? handleManualRefresh : handleAuthAction}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${
                syncStatus === 'synced'
                  ? 'border-[#16A34A]/35 text-[#16A34A] bg-[#16A34A]/5'
                  : syncStatus === 'error'
                    ? 'border-[#DC2626]/35 text-[#DC2626] bg-[#DC2626]/5'
                    : 'border-[#0F172A]/20 text-[#0F172A] bg-[#FFFFFF]'
              }`}
              title={
                syncError ||
                (lastSyncedAt ? `Đồng bộ lần cuối lúc ${lastSyncedAt}` : 'Trạng thái đồng bộ dữ liệu tập trung')
              }
            >
              {inGas || user || syncBackend === 'gas_sheet' ? (
                <Cloud className="w-3.5 h-3.5" />
              ) : (
                <LogIn className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {inGas
                  ? syncStatus === 'connecting'
                    ? 'Đang kéo Sheet...'
                    : syncStatus === 'error'
                      ? 'Lỗi Sheet'
                      : lastSyncedAt
                        ? `Đồng bộ ${lastSyncedAt}`
                        : 'Đã đồng bộ Sheet'
                  : user
                    ? syncStatus === 'synced'
                      ? lastSyncedAt
                        ? `Cloud ${lastSyncedAt}`
                        : 'Đã đồng bộ Cloud'
                      : syncStatus === 'connecting'
                        ? 'Đang kết nối...'
                        : syncStatus === 'error'
                          ? 'Lỗi Cloud'
                          : 'Offline'
                    : syncBackend === 'gas_sheet'
                      ? lastSyncedAt
                        ? `Sheet ${lastSyncedAt}`
                        : 'Sheet Sync'
                      : 'Đăng nhập đồng bộ'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleManualRefresh}
              title="Làm mới & kéo bản dữ liệu mới nhất"
              aria-label="Làm mới dữ liệu đồng bộ"
              className="w-8 h-8 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A]/75 hover:border-[#0F172A] hover:text-[#0F172A] grid place-items-center shrink-0"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${refreshing || syncStatus === 'connecting' ? 'animate-spin' : ''}`} />
            </button>

            <a
              href={getStorefrontPageUrl()}
              target={inGas ? '_top' : undefined}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B] whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-[#C8A24A]" />
              <span>Storefront</span>
            </a>

            <a
              href={getShopPageUrl()}
              target={inGas ? '_top' : undefined}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Shop Manager</span>
            </a>
          </div>
        </header>

        {/* Prompt sync setup ONLY on Web when neither Firebase Auth nor Google Sheet Sync URL is configured */}
        {authReady && !inGas && !user && !sheetSyncUrl && (
          <div className="bg-[#0F172A]/[0.04] border-b border-[#0F172A]/12 px-4 sm:px-6 lg:px-7 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#0F172A]/80">
              Để tự động cập nhật dữ liệu mới nhất giữa Desktop &amp; Mobile khi mở link, hãy đăng nhập Google hoặc gắn link Google Apps Script.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-[#0F172A]/25 bg-[#FFFFFF] text-[#0F172A] font-semibold text-xs whitespace-nowrap"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Gắn link Sheet</span>
              </button>
              <button
                type="button"
                onClick={handleAuthAction}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#0F172A] text-[#FFFFFF] font-semibold text-xs whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập Google</span>
              </button>
            </div>
          </div>
        )}

        <main className="relative flex-1 px-4 sm:px-6 lg:px-7 py-5 max-w-[1440px] w-full">
          <div
            className="pointer-events-none fixed inset-x-0 top-14 bottom-0 lg:left-[276px] z-0 flex items-center justify-center overflow-hidden"
            aria-hidden="true"
          >
            {!backdropError[page] && (
              <img
                key={page}
                src={resolveAssetSrc(PAGE_STICKERS[page].src)}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setBackdropError((prev) => ({...prev, [page]: true}))}
                className="w-[260px] sm:w-[340px] lg:w-[380px] aspect-square object-contain mix-blend-multiply select-none opacity-[0.12]"
              />
            )}
          </div>

          <div className="relative z-10">
            {page === 'global' && (
              <GlobalDashboardView onNavigate={setPage} onToast={showToast} />
            )}

            {page === 'research' && <ResearchSourcingView onToast={showToast} />}

            {page === 'rd_lab' && <RdLabView onNavigate={setPage} onToast={showToast} />}

            {page === 'pricing' && (
              <PricingBudgetView
                onImportBlueprintToApp={handleImportBlueprintToShopWeb}
                onToast={showToast}
              />
            )}

            {page === 'studio' && <ProductContentStudio onToast={showToast} />}

            {page === 'video_studio' && <MultiSkuVideoStudio onToast={showToast} />}

            {page === 'roadmap' && <LaunchRoadmapView onToast={showToast} />}

            {page === 'governance' && <RiskImprovementView onToast={showToast} />}
          </div>
        </main>
      </div>

      {syncModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/45 p-4 flex items-center justify-center">
          <div className="bg-[#FFFFFF] border border-[#0F172A]/15 rounded-xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#0F172A]/10 pb-3">
              <h2 className="text-sm font-bold text-[#0F172A]">Đồng bộ Toàn diện qua Google Sheet (Apps Script)</h2>
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="w-7 h-7 rounded-md grid place-items-center text-[#0F172A]/60 hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#0F172A]/75 leading-relaxed">
              Dán URL Web App Google Apps Script (<code className="font-mono">.../exec</code>) để toàn bộ Sản phẩm, Product DNA, Nhà cung cấp, Mockup Studio 3D, Lộ trình &amp; Shop Manager đồng bộ chung 1 database trên mọi thiết bị ngay khi mở link.
            </p>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#0F172A]">URL Web App Apps Script</span>
              <input
                type="url"
                value={syncUrlDraft}
                onChange={(e) => setSyncUrlDraft(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 text-xs font-semibold"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={async () => {
                  const clean = syncUrlDraft.trim();
                  setSheetSyncUrl(clean);
                  setSyncModalOpen(false);
                  if (clean) {
                    await refreshSync();
                    showToast('Đã lưu link Google Sheet & đồng bộ dữ liệu mới nhất!');
                  } else {
                    showToast('Đã gỡ link Google Sheet.');
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B]"
              >
                Lưu &amp; Đồng bộ ngay
              </button>
            </div>
          </div>
        </div>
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
