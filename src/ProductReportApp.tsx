import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  RotateCcw,
  Share2,
  Sliders,
  X,
  ZoomIn,
} from 'lucide-react';
import {DecisionRoomSection} from './components/productReport/DecisionRoomSection';
import {SupplierSourcingSection} from './components/productReport/SupplierSourcingSection';
import {TurnkeyVsHybridSection} from './components/productReport/TurnkeyVsHybridSection';
import {
  DEFAULT_REPORT_REVIEW_STATE,
  DEFAULT_RMB_TO_VND,
  MARKET_DIFFERENTIATION_ROWS,
  PRODUCT_REPORT_STORAGE_KEY,
  REPORT_PRODUCTS,
  SUPPLIER_VETTING_STEPS,
  WIN_WIN_MODELS,
} from './data/productReportData';
import type {
  ReportProductGroup,
  ReportUserReviewState,
  ReportViewMode,
  ReviewDecisionStatus,
  ScoringWeights,
  SourcingBuildMode,
  SupplierShopLog,
  WinWinBusinessModel,
} from './types/productReport';
import {callGas, isRunningInGas, resolveAssetSrc, useGasAssetsReady} from './utils/gasBridge';
import {
  buildStudioSpecPayload,
  exportProductReportCsv,
  exportProductReportDocx,
  exportProductReportPdf,
} from './utils/productReportExporters';
import {
  formatVnd,
  getMoqDiscountForQty,
  getProductModeCogsVnd,
} from './utils/productReportFinance';

const DECISION_META: Record<ReviewDecisionStatus, {label: string; textColor: string}> = {
  approved_sample: {label: 'Duyệt nhập mẫu', textColor: 'text-[#15803D]'},
  watchlist: {label: 'Theo dõi thêm', textColor: 'text-[#9A6B16]'},
  rejected: {label: 'Tạm loại', textColor: 'text-[#B91C1C]'},
};

function normalizeReviewState(raw: Partial<ReportUserReviewState> | null | undefined): ReportUserReviewState {
  return {
    decisions: {...DEFAULT_REPORT_REVIEW_STATE.decisions, ...(raw?.decisions || {})},
    notes: {...DEFAULT_REPORT_REVIEW_STATE.notes, ...(raw?.notes || {})},
    vettingChecked: {...DEFAULT_REPORT_REVIEW_STATE.vettingChecked, ...(raw?.vettingChecked || {})},
    vettingBySku: {
      ...DEFAULT_REPORT_REVIEW_STATE.vettingBySku,
      ...(raw?.vettingBySku || {}),
    },
    supplierLogs: {
      ...DEFAULT_REPORT_REVIEW_STATE.supplierLogs,
      ...(raw?.supplierLogs || {}),
    },
    sourcingStrategyBySku: {
      ...DEFAULT_REPORT_REVIEW_STATE.sourcingStrategyBySku,
      ...(raw?.sourcingStrategyBySku || {}),
    },
    scoringWeights: {
      ...DEFAULT_REPORT_REVIEW_STATE.scoringWeights,
      ...(raw?.scoringWeights || {}),
    },
    compareSkuIds:
      Array.isArray(raw?.compareSkuIds) && raw.compareSkuIds.length >= 2
        ? raw.compareSkuIds
        : DEFAULT_REPORT_REVIEW_STATE.compareSkuIds,
    updatedAt: raw?.updatedAt || DEFAULT_REPORT_REVIEW_STATE.updatedAt,
  };
}

export default function ProductReportApp() {
  useGasAssetsReady();
  const inGas = isRunningInGas();

  const [viewMode, setViewMode] = useState<ReportViewMode>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('view') === 'partner' ? 'partner' : 'internal';
    } catch {
      return 'internal';
    }
  });
  const isPartner = viewMode === 'partner';

  const [reviewState, setReviewState] = useState<ReportUserReviewState>(() => {
    try {
      const saved = localStorage.getItem(PRODUCT_REPORT_STORAGE_KEY);
      if (saved) {
        return normalizeReviewState(JSON.parse(saved) as Partial<ReportUserReviewState>);
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_REPORT_REVIEW_STATE;
  });

  const [groupFilter, setGroupFilter] = useState<'all' | ReportProductGroup>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>('new-aroma-crystal');
  const [galleryIndex, setGalleryIndex] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [lightboxIdx, setLightboxIdx] = useState<number>(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // SWOT selector
  const [swotProductId, setSwotProductId] = useState<string>('new-aroma-crystal');

  // Win-to-Win + FX/LTV simulator state
  const [simModelId, setSimModelId] = useState<WinWinBusinessModel['id']>('b2b_corporate');
  const [simProductId, setSimProductId] = useState<string>('new-aroma-crystal');
  const [simQty, setSimQty] = useState<number>(50);
  const [simPartnerPct, setSimPartnerPct] = useState<number>(18);
  const [rmbRate, setRmbRate] = useState<number>(DEFAULT_RMB_TO_VND);
  const [taxReservePct, setTaxReservePct] = useState<number>(3.5);
  const [adsPct, setAdsPct] = useState<number>(4);

  // UI feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [syncText, setSyncText] = useState<string>('Sẵn sàng · Tự động lưu cấu hình đánh giá');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gasGuideOpen, setGasGuideOpen] = useState<boolean>(false);

  // Hydrate review state from GAS or Express server
  useEffect(() => {
    let cancelled = false;
    const loader = inGas
      ? callGas<{state?: Partial<ReportUserReviewState> | null}>('getProductReportState')
      : fetch('/api/report/review-state').then((r) => (r.ok ? r.json() : null));

    loader
      .then((res) => {
        if (cancelled || !res?.state?.decisions) return;
        const normalized = normalizeReviewState(res.state);
        const localRaw = localStorage.getItem(PRODUCT_REPORT_STORAGE_KEY);
        if (!localRaw) {
          setReviewState(normalized);
          return;
        }
        const localParsed = JSON.parse(localRaw) as Partial<ReportUserReviewState>;
        if (
          normalized.updatedAt &&
          localParsed.updatedAt &&
          new Date(normalized.updatedAt).getTime() > new Date(localParsed.updatedAt).getTime()
        ) {
          setReviewState(normalized);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inGas]);

  // Persist review state (debounced)
  useEffect(() => {
    try {
      localStorage.setItem(PRODUCT_REPORT_STORAGE_KEY, JSON.stringify(reviewState));
    } catch {
      // ignore
    }
    const timer = window.setTimeout(() => {
      if (inGas) {
        callGas('saveProductReportState', {state: reviewState})
          .then(() => setSyncText('Đã đồng bộ bảng duyệt mẫu & NCC lên Google Sheet (GAS)'))
          .catch(() => setSyncText('Đã lưu cục bộ trên trình duyệt'));
        return;
      }
      fetch('/api/report/review-state', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({state: reviewState}),
      })
        .then((r) => {
          if (r.ok) setSyncText('Đã đồng bộ ghi chú & checklist theo SKU lên máy chủ');
        })
        .catch(() => setSyncText('Đã lưu cục bộ trên trình duyệt'));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [reviewState, inGas]);

  const visibleProducts = useMemo(() => {
    if (groupFilter === 'all') return REPORT_PRODUCTS;
    return REPORT_PRODUCTS.filter((p) => p.group === groupFilter);
  }, [groupFilter]);

  const activeProduct = useMemo(() => {
    return (
      visibleProducts.find((p) => p.id === selectedProductId) ||
      REPORT_PRODUCTS.find((p) => p.id === selectedProductId) ||
      visibleProducts[0] ||
      REPORT_PRODUCTS[0]
    );
  }, [visibleProducts, selectedProductId]);

  const activePhoto = activeProduct.gallery[galleryIndex] || activeProduct.gallery[0];
  const lightboxPhoto = activeProduct.gallery[lightboxIdx] || activePhoto;

  // Escape & ArrowLeft/ArrowRight keyboard support for Lightbox / GAS modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setGasGuideOpen(false);
      } else if (lightboxOpen && activeProduct.gallery.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxIdx((i) => (i + 1) % activeProduct.gallery.length);
        } else if (e.key === 'ArrowLeft') {
          setLightboxIdx((i) => (i - 1 + activeProduct.gallery.length) % activeProduct.gallery.length);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, activeProduct.gallery.length]);

  const swotProduct = useMemo(
    () => REPORT_PRODUCTS.find((p) => p.id === swotProductId) || REPORT_PRODUCTS[0],
    [swotProductId]
  );

  const activeModel = useMemo(
    () => WIN_WIN_MODELS.find((m) => m.id === simModelId) || WIN_WIN_MODELS[0],
    [simModelId]
  );

  const simProduct = useMemo(
    () => REPORT_PRODUCTS.find((p) => p.id === simProductId) || REPORT_PRODUCTS[0],
    [simProductId]
  );

  const handleSelectWinWinModel = (model: WinWinBusinessModel) => {
    setSimModelId(model.id);
    setSimPartnerPct(model.defaultCommissionOrDiscountPct);
    const matchedSku = REPORT_PRODUCTS.find((p) => model.recommendedSkus.includes(p.code));
    if (matchedSku) setSimProductId(matchedSku.id);
    if (model.id === 'b2b_corporate') {
      setSimQty(50);
      setAdsPct(4);
    } else if (model.id === 'koc_affiliate') {
      setSimQty(30);
      setAdsPct(8);
    } else if (model.id === 'supplier_vn') {
      setSimQty(200);
      setAdsPct(12);
    } else {
      setSimQty(40);
      setAdsPct(12);
    }
  };

  // Upgraded Win-to-Win Simulator with FX rate, Turnkey vs Hybrid COGS, MOQ discount, Ads %, Defect & Tax, Break-even, and 12m LTV
  const simulation = useMemo(() => {
    const qty = Math.max(1, simQty);
    const retailUnit = simProduct.retailPriceVnd;
    const strategy =
      reviewState.sourcingStrategyBySku[simProduct.id] ||
      simProduct.turnkeyVsHybrid.recommendedMode;
    const fxCogsUnit = getProductModeCogsVnd(simProduct, strategy, rmbRate);
    const moqDiscPct = getMoqDiscountForQty(simProduct, qty);
    const unitAfterMoqCogs = Math.round(fxCogsUnit * (1 - moqDiscPct / 100));
    const defectRate = simProduct.defectAndReturnPct / 100;
    const taxRate = taxReservePct / 100;
    const adsRate = adsPct / 100;

    // 12-month repeat profit across active customers
    const ltvBonusTotal = Math.round(qty * simProduct.repeatOrders12m * simProduct.repeatOrderProfitVnd);

    if (simModelId === 'b2b_corporate') {
      const unitAfterDiscount = Math.round(retailUnit * (1 - simPartnerPct / 100));
      const revenue = unitAfterDiscount * qty;
      const partnerSaved = (retailUnit - unitAfterDiscount) * qty;
      const totalCogs = unitAfterMoqCogs * qty;
      const logoSetupOps = qty * 12000;
      const adsCost = Math.round(revenue * adsRate);
      const defectAndTax = Math.round(revenue * (defectRate + taxRate));
      const shopNetProfit = revenue - totalCogs - logoSetupOps - adsCost - defectAndTax;
      const marginPct = revenue > 0 ? Math.round((shopNetProfit / revenue) * 1000) / 10 : 0;
      const unitContribution = Math.max(
        1,
        unitAfterDiscount -
          unitAfterMoqCogs -
          12000 -
          Math.round(unitAfterDiscount * (defectRate + taxRate + adsRate))
      );
      const breakEvenUnits = Math.ceil((unitAfterMoqCogs * qty * 0.5) / unitContribution);
      return {
        primaryLabel: 'Doanh thu hợp đồng B2B',
        revenue,
        partnerBenefitLabel: 'Doanh nghiệp tiết kiệm + khắc logo 0đ',
        partnerBenefitValue: partnerSaved + qty * 15000,
        shopCogsAndOps: totalCogs + logoSetupOps + adsCost + defectAndTax,
        shopNetProfit,
        marginPct,
        moqDiscPct,
        adsCost,
        defectAndTax,
        breakEvenUnits,
        ltv12mProfit: shopNetProfit + ltvBonusTotal,
      };
    }

    if (simModelId === 'koc_affiliate') {
      const revenue = retailUnit * qty;
      const kocEarnings = Math.round(revenue * (simPartnerPct / 100));
      const sampleGiftCost = unitAfterMoqCogs;
      const platformFee = Math.round(revenue * 0.14);
      const adsCost = Math.round(revenue * adsRate);
      const defectAndTax = Math.round(revenue * (defectRate + taxRate));
      const totalCogs = unitAfterMoqCogs * qty + sampleGiftCost;
      const shopNetProfit = revenue - kocEarnings - platformFee - adsCost - defectAndTax - totalCogs;
      const marginPct = revenue > 0 ? Math.round((shopNetProfit / revenue) * 1000) / 10 : 0;
      const unitContrib = Math.max(
        1,
        retailUnit * (1 - simPartnerPct / 100 - 0.14 - adsRate - defectRate - taxRate) -
          unitAfterMoqCogs
      );
      const breakEvenUnits = Math.ceil(totalCogs / unitContrib);
      return {
        primaryLabel: 'Tổng GMV qua kênh KOC',
        revenue,
        partnerBenefitLabel: 'Thu nhập KOC (+1 mẫu tặng 0đ)',
        partnerBenefitValue: kocEarnings + retailUnit,
        shopCogsAndOps: totalCogs + platformFee + kocEarnings + adsCost + defectAndTax,
        shopNetProfit,
        marginPct,
        moqDiscPct,
        adsCost,
        defectAndTax,
        breakEvenUnits,
        ltv12mProfit: shopNetProfit + ltvBonusTotal,
      };
    }

    if (simModelId === 'supplier_vn') {
      const retailTotal = retailUnit * qty;
      const turnkeyCogs = getProductModeCogsVnd(simProduct, 'turnkey', rmbRate);
      const cogsSavedPerUnit = Math.round(turnkeyCogs * (simPartnerPct / 100));
      const newCogsTotal = Math.max(10000, turnkeyCogs - cogsSavedPerUnit) * qty;
      const estimatedVnFactoryRevenue = Math.round(simProduct.vnFinishingPackagingVnd * qty);
      const adsCost = Math.round(retailTotal * adsRate);
      const platformAndTax = Math.round(retailTotal * (0.2 + defectRate + taxRate));
      const shopNetProfit = retailTotal - newCogsTotal - adsCost - platformAndTax;
      const marginPct = retailTotal > 0 ? Math.round((shopNetProfit / retailTotal) * 1000) / 10 : 0;
      const breakEvenUnits = Math.ceil(
        newCogsTotal / Math.max(1, retailUnit * (1 - 0.2 - adsRate - defectRate - taxRate))
      );
      return {
        primaryLabel: 'Doanh thu dự kiến lô hàng',
        revenue: retailTotal,
        partnerBenefitLabel: 'Doanh số xưởng VN & Tiết kiệm COGS',
        partnerBenefitValue: estimatedVnFactoryRevenue + cogsSavedPerUnit * qty,
        shopCogsAndOps: newCogsTotal + adsCost + platformAndTax,
        shopNetProfit,
        marginPct,
        moqDiscPct,
        adsCost,
        defectAndTax: Math.round(retailTotal * (defectRate + taxRate)),
        breakEvenUnits,
        ltv12mProfit: shopNetProfit + ltvBonusTotal,
      };
    }

    // D2C & E-com
    const revenue = retailUnit * qty;
    const platformFeeCost = Math.round(revenue * (simPartnerPct / 100));
    const adsCost = Math.round(revenue * adsRate);
    const defectAndTax = Math.round(revenue * (defectRate + taxRate));
    const totalCogs = unitAfterMoqCogs * qty;
    const customerValueGift = qty * 45000;
    const shopNetProfit = revenue - platformFeeCost - adsCost - defectAndTax - totalCogs;
    const marginPct = revenue > 0 ? Math.round((shopNetProfit / revenue) * 1000) / 10 : 0;
    const unitContrib = Math.max(
      1,
      retailUnit * (1 - simPartnerPct / 100 - adsRate - defectRate - taxRate) - unitAfterMoqCogs
    );
    const breakEvenUnits = Math.ceil(totalCogs / unitContrib);
    return {
      primaryLabel: 'Doanh thu bán lẻ D2C / Sàn',
      revenue,
      partnerBenefitLabel: 'Giá trị quà tặng gói sẵn miễn phí cho Khách',
      partnerBenefitValue: customerValueGift,
      shopCogsAndOps: totalCogs + platformFeeCost + adsCost + defectAndTax,
      shopNetProfit,
      marginPct,
      moqDiscPct,
      adsCost,
      defectAndTax,
      breakEvenUnits,
      ltv12mProfit: shopNetProfit + ltvBonusTotal,
    };
  }, [
    simModelId,
    simProduct,
    simQty,
    simPartnerPct,
    rmbRate,
    taxReservePct,
    adsPct,
    reviewState.sourcingStrategyBySku,
  ]);

  const approvedCount = useMemo(
    () => Object.values(reviewState.decisions).filter((v) => v === 'approved_sample').length,
    [reviewState.decisions]
  );

  const selectProduct = (id: string) => {
    setSelectedProductId(id);
    setGalleryIndex(0);
    setLightboxIdx(0);
    setSwotProductId(id);
    setSimProductId(id);
  };

  const handleCopyText = async (text: string, keyId: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    setCopiedKey(keyId);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCopyPartnerLink = () => {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('view', 'partner');
      handleCopyText(u.toString(), 'partner_link');
      setSyncText('Đã sao chép đường link Chế độ Đối tác (đã ẩn toàn bộ giá vốn 1688 & COGS)');
    } catch {
      handleCopyText('?view=partner', 'partner_link');
    }
  };

  const handleExport = async (fmt: 'pdf' | 'docx') => {
    setErrorMsg(null);
    setExporting(fmt);
    try {
      if (fmt === 'pdf') {
        await exportProductReportPdf(
          REPORT_PRODUCTS,
          MARKET_DIFFERENTIATION_ROWS,
          WIN_WIN_MODELS,
          SUPPLIER_VETTING_STEPS,
          reviewState,
          viewMode,
          rmbRate
        );
        setSyncText(
          isPartner
            ? 'Đã xuất file PDF Trình bày Đối tác (đã ẩn giá nhập & COGS)'
            : 'Đã xuất file PDF Báo cáo Chiến lược Nội bộ'
        );
      } else {
        await exportProductReportDocx(
          REPORT_PRODUCTS,
          MARKET_DIFFERENTIATION_ROWS,
          WIN_WIN_MODELS,
          SUPPLIER_VETTING_STEPS,
          reviewState,
          viewMode,
          rmbRate
        );
        setSyncText('Đã xuất file Word (.docx) chỉnh sửa Báo cáo Sản phẩm Mới');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi khi tạo file tải xuống.');
    } finally {
      setExporting(null);
    }
  };

  const updateDecision = (id: string, status: ReviewDecisionStatus) => {
    setReviewState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      decisions: {...prev.decisions, [id]: status},
    }));
  };

  const updateNote = (id: string, note: string) => {
    setReviewState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      notes: {...prev.notes, [id]: note},
    }));
  };

  const updateStrategy = (id: string, mode: SourcingBuildMode) => {
    setReviewState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      sourcingStrategyBySku: {...prev.sourcingStrategyBySku, [id]: mode},
    }));
  };

  const applyAllCheaperAndFaster = () => {
    const nextStrategies: Record<string, SourcingBuildMode> = {};
    REPORT_PRODUCTS.forEach((p) => {
      nextStrategies[p.id] = p.turnkeyVsHybrid.recommendedMode;
    });
    setReviewState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      sourcingStrategyBySku: nextStrategies,
    }));
    setSyncText('Đã chốt toàn bộ 6 dòng sang phương án Rẻ & Nhanh nhất');
  };

  const updateWeights = (weights: ScoringWeights) => {
    setReviewState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      scoringWeights: weights,
    }));
  };

  const toggleCompareSku = (productId: string) => {
    setReviewState((prev) => {
      const exists = prev.compareSkuIds.includes(productId);
      let next = exists
        ? prev.compareSkuIds.filter((id) => id !== productId)
        : [...prev.compareSkuIds, productId];
      if (next.length > 3) next = next.slice(next.length - 3);
      if (next.length < 2) return prev;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        compareSkuIds: next,
      };
    });
  };

  const toggleSkuVetting = (productId: string, stepNo: string) => {
    setReviewState((prev) => {
      const cur = prev.vettingBySku[productId] || {};
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        vettingBySku: {
          ...prev.vettingBySku,
          [productId]: {...cur, [stepNo]: !cur[stepNo]},
        },
      };
    });
  };

  const addSupplierLog = (productId: string, entry: Omit<SupplierShopLog, 'id'>) => {
    setReviewState((prev) => {
      const existing = prev.supplierLogs[productId] || [];
      if (existing.length >= 3) return prev;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        supplierLogs: {
          ...prev.supplierLogs,
          [productId]: [...existing, {...entry, id: `log-${Date.now()}`}],
        },
      };
    });
  };

  const removeSupplierLog = (productId: string, logId: string) => {
    setReviewState((prev) => {
      const existing = prev.supplierLogs[productId] || [];
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        supplierLogs: {
          ...prev.supplierLogs,
          [productId]: existing.filter((l) => l.id !== logId),
        },
      };
    });
  };

  const resetReview = () => {
    setReviewState({...DEFAULT_REPORT_REVIEW_STATE, updatedAt: new Date().toISOString()});
    setSyncText('Đã đặt lại toàn bộ đánh giá & checklist mặc định');
  };

  const activeStrategy =
    reviewState.sourcingStrategyBySku[activeProduct.id] ||
    activeProduct.turnkeyVsHybrid.recommendedMode;
  const activeModeCogsVnd = getProductModeCogsVnd(activeProduct, activeStrategy, rmbRate);
  const swotStrategy =
    reviewState.sourcingStrategyBySku[swotProduct.id] ||
    swotProduct.turnkeyVsHybrid.recommendedMode;
  const swotCogsVnd = getProductModeCogsVnd(swotProduct, swotStrategy, rmbRate);

  const navItems = isPartner
    ? [
        {href: '#overview', label: 'Danh mục'},
        {href: '#products', label: 'Sản phẩm & Ảnh'},
        {href: '#decision', label: 'So sánh'},
        {href: '#market', label: 'Thị trường'},
        {href: '#winwin', label: 'Win-to-Win'},
      ]
    : [
        {href: '#overview', label: 'Tổng quan'},
        {href: '#products', label: 'Sản phẩm'},
        {href: '#decision', label: 'Dự trù vốn'},
        {href: '#winwin', label: 'Win-to-Win'},
        {href: '#build-vs-buy', label: 'Mua sẵn & NCC'},
      ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1E33] flex flex-col">
      {/* TOP BAR CONTRACT: STRICT 1 ROW, 3 ZONES ONLY */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 lg:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <a
            href="/product-report.html"
            className="text-base sm:text-[17px] font-bold tracking-tight text-[#142238] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX · Báo cáo Sản phẩm
          </a>

          {/* Zone 2: 5 concise single-line anchor links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="Điều hướng báo cáo">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-[#64748B] hover:text-[#142238] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Zone 3: 1 primary CTA button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={exporting !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#D6B779]" />
              ) : (
                <Download className="w-4 h-4 text-[#D6B779]" />
              )}
              <span>{isPartner ? 'Tải PDF Đối tác' : 'Tải Báo cáo PDF'}</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Quick Sub-Nav (capped at h-10 so total sticky <= 96px / <15% viewport) */}
        <nav
          aria-label="Điều hướng nhanh di động"
          className="lg:hidden border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 h-10 flex items-center gap-5 overflow-x-auto"
        >
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-xs font-semibold text-[#475569] hover:text-[#142238] whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* HERO EXECUTIVE HEADER + VIEW MODE & ACTION BAR */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#64748B]">
                <span className="font-semibold text-[#9A6B16]">
                  {isPartner
                    ? 'THE DAIKY MIX · Hồ sơ Hợp tác B2B & Creator (Đã ẩn dữ liệu nội bộ)'
                    : 'THE DAIKY MIX · Trung Tâm Thẩm Định & Sourcing Nguồn Hàng'}
                </span>
                <span aria-hidden="true">·</span>
                <span>4 Dòng Đính Kèm (11 ảnh)</span>
                <span aria-hidden="true">·</span>
                <span>2 Sản Phẩm Mới (Non-LumiCube)</span>
              </div>
              <h1
                className="text-3xl sm:text-4xl font-bold text-[#142238] tracking-tight leading-tight"
                style={{fontFamily: "'Cormorant Garamond', Georgia, serif", textWrap: 'balance'}}
              >
                {isPartner
                  ? 'Hồ Sơ Sản Phẩm Quà Tặng Cá Nhân Hóa & Chương Trình Hợp Tác Win-to-Win'
                  : 'Báo cáo Thẩm định Sản phẩm Mới, So sánh Đặt làm sẵn vs Tự ghép & Mô hình Win-to-Win'}
              </h1>
              <p className="text-sm sm:text-[15px] text-[#475569] leading-relaxed">
                {isPartner
                  ? 'Danh mục quà tặng bàn làm việc thiết kế sẵn hộp cứng Midnight Navy + khắc bảng đồng cá nhân hóa miễn phí, chính sách chiết khấu B2B và hoa hồng KOC minh bạch.'
                  : 'Tách biệt 2 nhóm: Nhóm A (4 mẫu từ 11 ảnh gửi kèm) & Nhóm B (2 đề xuất mới hoàn toàn, không phải LumiCube). Đã tích hợp so sánh Đặt làm sẵn (1688) vs Tự ghép tại VN, dự trù vốn đợt 1 và bảo mật giá vốn khi gửi đối tác.'}
              </p>
            </div>

            {/* Mode Switcher + Secondary Actions */}
            <div className="flex flex-col sm:items-end gap-3 shrink-0">
              {/* View Mode Switch */}
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('internal')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    !isPartner
                      ? 'bg-[#142238] text-[#FFFFFF]'
                      : 'text-[#475569] hover:text-[#142238]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 text-[#D6B779]" />
                  <span>Nội bộ (Đầy đủ COGS)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('partner')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isPartner
                      ? 'bg-[#142238] text-[#FFFFFF]'
                      : 'text-[#475569] hover:text-[#142238]'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5 text-[#D6B779]" />
                  <span>Gửi Đối tác (Ẩn giá vốn)</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPartnerLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'partner_link' ? (
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-[#1D4E89]" />
                  )}
                  <span>Chép Link Đối tác</span>
                </button>

                {!isPartner && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleExport('docx')}
                      disabled={exporting !== null}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {exporting === 'docx' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4E89]" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-[#1D4E89]" />
                      )}
                      <span>Word (.docx)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => exportProductReportCsv(REPORT_PRODUCTS, reviewState, rmbRate)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>Excel (.csv)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setGasGuideOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D6B779] bg-[#FBF8F1] text-xs font-semibold text-[#142238] hover:bg-[#F5EEDB] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-[#9A6B16]" />
                      <span>Deploy GAS</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {!isPartner && (
            <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
              <div className="flex flex-wrap items-center gap-2">
                <span>{syncText}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#15803D] font-semibold">
                  {approvedCount}/6 mã duyệt nhập mẫu
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#1D4E89] font-semibold">
                  Tỷ giá đang tính: {rmbRate.toLocaleString('vi-VN')}đ/RMB
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="hero-rmb-rate" className="font-semibold text-[#475569]">
                  Chỉnh nhanh Tỷ giá RMB:
                </label>
                <input
                  id="hero-rmb-rate"
                  type="range"
                  min={3550}
                  max={3900}
                  step={50}
                  value={rmbRate}
                  onChange={(e) => setRmbRate(Number(e.target.value))}
                  className="w-28 accent-[#142238] cursor-pointer"
                />
                <span className="font-mono tabular-nums font-bold text-[#142238]">
                  {rmbRate.toLocaleString('vi-VN')}đ
                </span>
              </div>
            </div>
          )}
        </section>

        {errorMsg && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-4">
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)} className="font-semibold underline cursor-pointer">
              Đóng
            </button>
          </div>
        )}

        {/* MODULE 01: EXECUTIVE RANKING OVERVIEW */}
        <section id="overview" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#9A6B16]">
                {isPartner ? '01. Danh Mục Sản Phẩm Hợp Tác' : '01. Tổng quan Điều hành & So Sánh Nhanh'}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
                {isPartner
                  ? '6 Dòng Sản Phẩm Quà Tặng Bàn Làm Việc & Cá Nhân Hóa'
                  : 'So Sánh 6 Dòng Sản Phẩm: Đặt Làm Sẵn vs Tự Ghép & Biên Lãi CM2'}
              </h2>
            </div>
            <p className="text-xs text-[#64748B]">Bấm vào từng dòng để mở bộ ảnh và thông số chi tiết bên dưới.</p>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-[#142238] text-[#FFFFFF]">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Phân nhóm &amp; Mã</th>
                  <th className="py-3 px-4 font-semibold">Tên dòng sản phẩm</th>
                  {!isPartner && (
                    <>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Giá 1688</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">COGS Đặt sẵn</th>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">COGS Tự ghép</th>
                    </>
                  )}
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Giá bán lẻ</th>
                  <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">Giá B2B (≥50)</th>
                  {!isPartner && (
                    <>
                      <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">CM2</th>
                      <th className="py-3 px-4 font-semibold whitespace-nowrap">Khuyến nghị Nguồn &amp; Duyệt</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {REPORT_PRODUCTS.map((p) => {
                  const decision = reviewState.decisions[p.id] || 'watchlist';
                  const meta = DECISION_META[decision];
                  const isActive = activeProduct.id === p.id;
                  const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
                  const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => {
                        selectProduct(p.id);
                        document.getElementById('products')?.scrollIntoView({behavior: 'smooth'});
                      }}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#FBF8F1]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-[#142238]">{p.code}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {p.group === 'new_proposal' ? 'Đề xuất mới' : 'Ảnh gửi kèm'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-semibold text-[#142238]">{p.name}</div>
                        <div className="text-[11px] text-[#64748B] truncate">{p.dimensions}</div>
                      </td>
                      {!isPartner && (
                        <>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#334155] whitespace-nowrap">
                            {p.rmbMin}–{p.rmbMax} ¥
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D] whitespace-nowrap">
                            {formatVnd(turnkeyVnd)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                            {formatVnd(hybridVnd)}
                          </td>
                        </>
                      )}
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#142238] whitespace-nowrap">
                        {formatVnd(p.retailPriceVnd)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#9A6B16] whitespace-nowrap">
                        {formatVnd(p.b2bPriceVnd)}
                      </td>
                      {!isPartner && (
                        <>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D] whitespace-nowrap">
                            {p.estimatedCm2Pct.toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className={`font-semibold ${meta.textColor}`}>{meta.label}</div>
                            <div className="text-[11px] text-[#1D4E89] font-medium">
                              {p.turnkeyVsHybrid.verdictLabel}
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!isPartner && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-[#15803D]">
                  CHỐT 3 MÃ XƯƠNG SỐNG Q1/2027
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  <strong>Thạch Anh Tinh Dầu</strong> (tái mua Refill) + <strong>Tranh Cát</strong> (viral TikTok) + <strong>Pha Lê 3D B2B</strong> (thu cọc 50%). Đặt làm sẵn Turnkey — hoàn thiện tại kho 3–5 phút/đơn.
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-[#1D4E89]">
                  KHẮC BẢNG ĐỒNG 2 NẤC &amp; HỘP CHUNG
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Hỏa tốc 2h dùng 5 câu chúc khắc sẵn; Khắc tên riêng gom đơn 15h00 (gửi xưởng laser). Thiết kế <strong>1 cỡ hộp cứng Navy dùng chung</strong> cho Thạch Anh &amp; Tranh Cát để giảm MOQ bao bì.
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-[#9A6B16]">
                  LỘ TRÌNH T12/2026 → TẾT &amp; VALENTINE
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">
                  Tháng 12 nhập 3 mẫu/mã từ 3 xưởng + Stress-test 7 ngày + chuẩn bị chứng từ VAT/MSDS &amp; Golden Sample gỗ. Dồn lực mở bán Lô 1 từ <strong>Tết Đinh Mùi &amp; Valentine 2027</strong>.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* MODULE 02: DETAILED PRODUCT PROFILES & IMAGE GALLERY */}
        <section id="products" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#9A6B16]">
                02. Hồ sơ Chi tiết Sản phẩm &amp; Bộ Ảnh Thực tế
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
                Phân tích Từng Dòng: Nhóm A (11 ảnh gửi kèm) vs Nhóm B (Sản phẩm Mới Không phải LumiCube)
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg w-fit shrink-0">
              {(
                [
                  {key: 'all', label: `Tất cả (${REPORT_PRODUCTS.length})`},
                  {key: 'attached', label: 'Nhóm A · 4 SP Gửi kèm'},
                  {key: 'new_proposal', label: 'Nhóm B · 2 SP Mới'},
                ] as {key: 'all' | ReportProductGroup; label: string}[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setGroupFilter(tab.key);
                    const firstInGroup =
                      tab.key === 'all'
                        ? REPORT_PRODUCTS[0]
                        : REPORT_PRODUCTS.find((p) => p.group === tab.key);
                    if (firstInGroup) selectProduct(firstInGroup.id);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    groupFilter === tab.key
                      ? 'bg-[#FFFFFF] text-[#142238] font-semibold shadow-xs'
                      : 'text-[#475569] hover:text-[#142238]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Selector Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleProducts.map((p) => {
              const selected = activeProduct.id === p.id;
              const dec = DECISION_META[reviewState.decisions[p.id] || 'watchlist'];
              const mode = reviewState.sourcingStrategyBySku[p.id] || p.turnkeyVsHybrid.recommendedMode;
              const cogsVnd = getProductModeCogsVnd(p, mode, rmbRate);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectProduct(p.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                    selected
                      ? 'bg-[#FFFFFF] border-[#142238] ring-1 ring-[#142238]'
                      : 'bg-[#FFFFFF] border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F1F5F9] shrink-0 border border-[#E2E8F0]">
                    {!brokenImages[p.gallery[0].src] ? (
                      <img
                        src={resolveAssetSrc(p.gallery[0].src)}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        onError={() => setBrokenImages((prev) => ({...prev, [p.gallery[0].src]: true}))}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#142238] text-[#D6B779]">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-bold text-[#9A6B16]">{p.code}</span>
                      {!isPartner && (
                        <span className={`font-sans font-semibold ${dec.textColor}`}>{dec.label}</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#142238] line-clamp-2">{p.name}</div>
                    <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                      {!isPartner
                        ? `COGS ${formatVnd(cogsVnd)} · Bán ${formatVnd(p.retailPriceVnd)}`
                        : `Bán lẻ ${formatVnd(p.retailPriceVnd)} · B2B ${formatVnd(p.b2bPriceVnd)}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Product Detail Panel */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Main Photo + Gallery Thumbnails (5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="relative rounded-xl overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0] aspect-[4/3] group">
                {!brokenImages[activePhoto.src] ? (
                  <img
                    src={resolveAssetSrc(activePhoto.src)}
                    alt={`${activeProduct.name} - ${activePhoto.caption}`}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({...prev, [activePhoto.src]: true}))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#142238] to-[#1D4E89] text-[#FFFFFF]">
                    <ImageIcon className="w-10 h-10 text-[#D6B779] mb-2" />
                    <div className="text-sm font-semibold">{activeProduct.name}</div>
                    <div className="text-xs text-[#CBD5E1] mt-1">{activePhoto.caption}</div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setLightboxIdx(galleryIndex);
                    setLightboxOpen(true);
                  }}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142238]/90 text-[#FFFFFF] text-xs font-semibold hover:bg-[#142238] transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5 text-[#D6B779]" />
                  <span>Phóng to ({galleryIndex + 1}/{activeProduct.gallery.length})</span>
                </button>
              </div>

              <div className="text-xs text-[#475569] leading-relaxed">
                <span className="font-mono font-bold text-[#142238]">{activePhoto.figLabel}</span>
                <span aria-hidden="true"> — </span>
                <span>{activePhoto.caption}</span>
              </div>

              {activeProduct.gallery.length > 1 && (
                <div className="grid grid-cols-5 gap-2 pt-1">
                  {activeProduct.gallery.map((photo, idx) => (
                    <button
                      key={photo.src}
                      type="button"
                      onClick={() => setGalleryIndex(idx)}
                      className={`aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        idx === galleryIndex
                          ? 'border-[#142238] ring-2 ring-[#D6B779]'
                          : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                      }`}
                    >
                      {!brokenImages[photo.src] ? (
                        <img
                          src={resolveAssetSrc(photo.src)}
                          alt={photo.figLabel}
                          referrerPolicy="no-referrer"
                          onError={() => setBrokenImages((prev) => ({...prev, [photo.src]: true}))}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#142238] text-[10px] text-[#D6B779] font-mono">
                          {photo.figLabel}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Inline Review Decision + Note Box + Copy Studio JSON (Internal Mode Only) */}
              {!isPartner && (
                <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="decision-select" className="text-xs font-bold text-[#142238]">
                      Quyết định đánh giá dòng này
                    </label>
                    <select
                      id="decision-select"
                      value={reviewState.decisions[activeProduct.id] || 'watchlist'}
                      onChange={(e) =>
                        updateDecision(activeProduct.id, e.target.value as ReviewDecisionStatus)
                      }
                      className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#142238]"
                    >
                      <option value="approved_sample">Duyệt nhập mẫu</option>
                      <option value="watchlist">Theo dõi thêm</option>
                      <option value="rejected">Tạm loại</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewState.notes[activeProduct.id] || ''}
                    onChange={(e) => updateNote(activeProduct.id, e.target.value)}
                    placeholder="Nhập ghi chú đàm phán xưởng hoặc lưu ý test mẫu..."
                    className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-[#F8FAFC] text-[#142238] focus:outline-none focus:border-[#142238]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        buildStudioSpecPayload(activeProduct, activeStrategy, rmbRate),
                        `studio_${activeProduct.id}`
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#142238] text-xs font-semibold text-[#142238] cursor-pointer"
                  >
                    {copiedKey === `studio_${activeProduct.id}` ? (
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#1D4E89]" />
                    )}
                    <span>
                      {copiedKey === `studio_${activeProduct.id}`
                        ? 'Đã chép thông số JSON để dán sang Web Studio'
                        : 'Chép Thông Số Chuẩn Sang Web Studio'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Specs, Action Note, Cost BOM, Highlights & Risks (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-1.5 border-b border-[#E2E8F0] pb-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span className="font-semibold text-[#9A6B16]">{activeProduct.groupLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#142238]">{activeProduct.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProduct.englishRef}</span>
                </div>
                <h3 className="text-2xl font-bold text-[#142238]">{activeProduct.name}</h3>
                <p className="text-sm text-[#475569]">{activeProduct.tagline}</p>
              </div>

              {/* Action Note Banner (Internal Mode Only) */}
              {!isPartner && (
                <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#E5D3A3] space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#142238]">
                      Khuyến nghị Đặt Làm Sẵn vs Tự Ghép: {activeProduct.turnkeyVsHybrid.verdictLabel}
                    </span>
                    <a href="#build-vs-buy" className="text-[#1D4E89] font-semibold hover:underline">
                      Xem bảng đối chiếu 6 mã →
                    </a>
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    {activeProduct.turnkeyVsHybrid.actionNote}
                  </p>
                </div>
              )}

              {/* Key Metrics */}
              {isPartner ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Giá bán lẻ niêm yết</div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#142238]">
                      {formatVnd(activeProduct.retailPriceVnd)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Giá B2B (≥50 hộp)</div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#1D4E89]">
                      {formatVnd(activeProduct.b2bPriceVnd)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Hoàn thiện cá nhân hóa</div>
                    <div className="mt-1 text-sm font-bold text-[#15803D]">Khắc tên / Logo 0đ</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Giá 1688 tham khảo</div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#142238]">
                      {activeProduct.rmbMin}–{activeProduct.rmbMax} RMB
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">
                      COGS ({activeStrategy === 'turnkey' ? 'Đặt sẵn' : 'Tự ghép'})
                    </div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#142238]">
                      {formatVnd(activeModeCogsVnd)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Giá bán lẻ / B2B</div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#1D4E89]">
                      {formatVnd(activeProduct.retailPriceVnd)} / {formatVnd(activeProduct.b2bPriceVnd)}
                    </div>
                  </div>
                  <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                    <div className="text-[11px] text-[#64748B]">Biên CM2 / Hoàn vỡ</div>
                    <div className="mt-1 text-sm font-bold font-mono tabular-nums text-[#15803D]">
                      {activeProduct.estimatedCm2Pct}% ({activeProduct.defectAndReturnPct}%)
                    </div>
                  </div>
                </div>
              )}

              {/* Technical Specs Definition Grid */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs border-b border-[#E2E8F0] pb-4">
                <div>
                  <dt className="font-semibold text-[#64748B]">Kích thước &amp; Khối lượng</dt>
                  <dd className="mt-0.5 text-[#142238] font-mono tabular-nums">
                    {activeProduct.dimensions} · {activeProduct.weightGram}g
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#64748B]">Đối tượng &amp; Dịp mua</dt>
                  <dd className="mt-0.5 text-[#142238]">{activeProduct.targetSegment}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#64748B]">Vật liệu cấu tạo</dt>
                  <dd className="mt-0.5 text-[#142238]">{activeProduct.materials}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#64748B]">Cơ chế hoạt động</dt>
                  <dd className="mt-0.5 text-[#142238]">{activeProduct.coreMechanism}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-[#64748B]">Điểm khác biệt cốt lõi</dt>
                  <dd className="mt-0.5 text-[#142238] font-medium">{activeProduct.differentiationNote}</dd>
                </div>
              </dl>

              {/* BOM Breakdown Table (Internal Mode Only) */}
              {!isPartner && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#142238]">
                    Cấu trúc Chi phí Tham khảo (1 đơn vị sản phẩm)
                  </div>
                  <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                          <th className="py-2 px-3 font-semibold">Hạng mục chi phí</th>
                          <th className="py-2 px-3 font-semibold">Nguồn</th>
                          <th className="py-2 px-3 font-semibold">Giá RMB</th>
                          <th className="py-2 px-3 font-semibold text-right">Ước tính VNĐ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {activeProduct.costBreakdown.map((c) => (
                          <tr key={c.item}>
                            <td className="py-2 px-3 text-[#142238]">{c.item}</td>
                            <td className="py-2 px-3 text-[#475569]">{c.source}</td>
                            <td className="py-2 px-3 font-mono tabular-nums text-[#475569]">
                              {c.rmbRange || '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-[#142238]">
                              {formatVnd(c.vndCost)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Highlights vs Risk Warnings */}
              <div className={`grid grid-cols-1 ${!isPartner ? 'sm:grid-cols-2' : ''} gap-4 pt-1`}>
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#15803D] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Điểm mạnh nổi bật</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#334155] leading-relaxed list-disc pl-4">
                    {activeProduct.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                </div>
                {!isPartner && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#B91C1C] flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Cảnh báo rủi ro cần kiểm soát</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#334155] leading-relaxed list-disc pl-4">
                      {activeProduct.riskWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 03: DECISION ROOM (Weighted Scoring + Batch 1 Capital Budget + Side-by-Side Comparison) */}
        <DecisionRoomSection
          products={REPORT_PRODUCTS}
          reviewState={reviewState}
          viewMode={viewMode}
          rmbRate={rmbRate}
          onUpdateWeights={updateWeights}
          onToggleCompareSku={toggleCompareSku}
          onSelectProduct={(id) => {
            selectProduct(id);
            document.getElementById('products')?.scrollIntoView({behavior: 'smooth'});
          }}
        />

        {/* MODULE 04: MARKET DIFFERENTIATION */}
        <section id="market" className="space-y-4">
          <div>
            <div className="text-xs font-semibold text-[#9A6B16]">
              {isPartner ? '04. Lợi thế Định vị Quà tặng' : '04. Điểm Khác biệt Thị trường & Định vị Chống Cạnh tranh Giá'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
              So sánh 4 Phân khúc Thị trường Quà tặng Bàn làm việc
            </h2>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="bg-[#142238] text-[#FFFFFF]">
                  <th className="py-3 px-4 font-semibold w-48">Tiêu chí đối chiếu</th>
                  <th className="py-3 px-4 font-semibold">Hàng giá rẻ TMĐT (120k–250k)</th>
                  <th className="py-3 px-4 font-semibold">Thương hiệu Ngoại (550k–900k)</th>
                  <th className="py-3 px-4 font-semibold">Nhóm A · 4 SP Đính kèm</th>
                  <th className="py-3 px-4 font-semibold bg-[#1D4E89]">Nhóm B · 2 SP Mới Đề Xuất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {MARKET_DIFFERENTIATION_ROWS.map((row) => (
                  <tr key={row.criterion} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-4 font-bold text-[#142238]">{row.criterion}</td>
                    <td className="py-3.5 px-4 text-[#475569] leading-relaxed">{row.cheapGeneric}</td>
                    <td className="py-3.5 px-4 text-[#475569] leading-relaxed">{row.importedLuxury}</td>
                    <td className="py-3.5 px-4 text-[#334155] leading-relaxed">{row.attachedGroupSummary}</td>
                    <td className="py-3.5 px-4 text-[#142238] font-medium bg-[#FBF8F1]/60 leading-relaxed">
                      {row.newProposalSummary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* MODULE 05: INTERACTIVE SWOT & ACTION MATRIX (Internal Mode Only) */}
        {!isPartner && (
          <section id="swot" className="space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#9A6B16]">
                  05. Ma trận SWOT Chuyên sâu &amp; Chiến lược Hóa giải (SO · WO · ST · WT)
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
                  Lợi thế Cạnh tranh &amp; Điểm cần Khóa Rủi ro theo Từng Dòng Sản phẩm
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E2E8F0]/70 rounded-lg">
                {REPORT_PRODUCTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSwotProductId(p.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      swotProduct.id === p.id
                        ? 'bg-[#FFFFFF] text-[#142238] shadow-xs'
                        : 'text-[#475569] hover:text-[#142238]'
                    }`}
                  >
                    {p.code}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-6">
              {/* SWOT Context Strip (Thumbnail + Quick Metrics) */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F1F5F9] border border-[#E2E8F0] shrink-0">
                    {!brokenImages[swotProduct.gallery[0].src] ? (
                      <img
                        src={resolveAssetSrc(swotProduct.gallery[0].src)}
                        alt={swotProduct.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({...prev, [swotProduct.gallery[0].src]: true}))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#142238] text-[#D6B779]">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-[#64748B]">{swotProduct.groupLabel}</div>
                    <h3 className="text-lg font-bold text-[#142238] truncate">{swotProduct.name}</h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
                  <span>
                    COGS ({swotStrategy === 'turnkey' ? 'Đặt sẵn' : 'Tự ghép'}):{' '}
                    <strong className="text-[#142238]">{formatVnd(swotCogsVnd)}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Bán lẻ: <strong className="text-[#1D4E89]">{formatVnd(swotProduct.retailPriceVnd)}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    CM2: <strong className="text-[#15803D]">{swotProduct.estimatedCm2Pct}%</strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                  <div className="text-xs font-bold text-[#15803D]">S · Điểm Mạnh (Strengths)</div>
                  <ul className="space-y-1.5 text-xs text-[#1E293B] leading-relaxed list-disc pl-4">
                    {swotProduct.swot.strengths.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                  <div className="text-xs font-bold text-[#B45309]">W · Điểm Yếu (Weaknesses)</div>
                  <ul className="space-y-1.5 text-xs text-[#1E293B] leading-relaxed list-disc pl-4">
                    {swotProduct.swot.weaknesses.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                  <div className="text-xs font-bold text-[#1D4E89]">O · Cơ Hội (Opportunities)</div>
                  <ul className="space-y-1.5 text-xs text-[#1E293B] leading-relaxed list-disc pl-4">
                    {swotProduct.swot.opportunities.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2">
                  <div className="text-xs font-bold text-[#B91C1C]">T · Thách Thức (Threats)</div>
                  <ul className="space-y-1.5 text-xs text-[#1E293B] leading-relaxed list-disc pl-4">
                    {swotProduct.swot.threats.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E2E8F0]">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#142238]">Chiến lược SO (Đánh chiếm cơ hội)</div>
                  <p className="text-xs text-[#475569] leading-relaxed">{swotProduct.swot.actions.so}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#142238]">Chiến lược WO (Khắc phục điểm yếu)</div>
                  <p className="text-xs text-[#475569] leading-relaxed">{swotProduct.swot.actions.wo}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#142238]">Chiến lược ST (Né rủi ro sàn &amp; đối thủ)</div>
                  <p className="text-xs text-[#475569] leading-relaxed">{swotProduct.swot.actions.st}</p>
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#142238]">Chiến lược WT (Khóa lỗ &amp; kiểm tra QC)</div>
                  <p className="text-xs text-[#475569] leading-relaxed">{swotProduct.swot.actions.wt}</p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* MODULE 06 (WIN-TO-WIN + REALISTIC FINANCIAL / LTV SIMULATOR) */}
        <section id="winwin" className="space-y-6">
          <div>
            <div className="text-xs font-semibold text-[#9A6B16]">
              {isPartner
                ? '05. Mô hình Hợp tác Win-to-Win & Quyền lợi Đối tác'
                : '05B. Mô hình Kinh doanh Win-to-Win & Bộ Mô phỏng Tài chính Thực tế (LTV · Hòa vốn · Tỷ giá)'}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
              4 Kênh Tăng trưởng Công bằng: THE DAIKY MIX Thắng — Đối tác &amp; Khách hàng Cùng Thắng
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {WIN_WIN_MODELS.map((model) => {
              const selected = activeModel.id === model.id;
              return (
                <div
                  key={model.id}
                  onClick={() => handleSelectWinWinModel(model)}
                  className={`bg-[#FFFFFF] border rounded-xl p-5 space-y-4 cursor-pointer transition-colors ${
                    selected ? 'border-[#142238] ring-1 ring-[#142238]' : 'border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                    <div>
                      <h3 className="text-base font-bold text-[#142238]">{model.title}</h3>
                      <p className="text-xs text-[#64748B] mt-0.5">{model.subtitle}</p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#1D4E89] whitespace-nowrap">
                      {selected ? 'Đang mô phỏng' : 'Chọn tính thử'}
                    </span>
                  </div>

                  <div className={`grid grid-cols-1 ${!isPartner ? 'sm:grid-cols-2' : ''} gap-4 text-xs`}>
                    {!isPartner && (
                      <div className="space-y-1.5">
                        <div className="font-bold text-[#142238]">THE DAIKY MIX nhận được</div>
                        <ul className="space-y-1 text-[#334155] list-disc pl-4 leading-relaxed">
                          {model.theDaikyMixWins.map((w) => (
                            <li key={w}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <div className="font-bold text-[#15803D]">Đối tác / Khách nhận được</div>
                      <ul className="space-y-1 text-[#334155] list-disc pl-4 leading-relaxed">
                        {model.partnerWins.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] space-y-1">
                    <div className="font-semibold text-[#9A6B16]">Nguyên tắc bảo vệ công bằng hai bên:</div>
                    <div>{model.fairnessGuardrails.join(' · ')}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Upgraded Simulator */}
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#1D4E89]" />
                <h3 className="text-base font-bold text-[#142238]">
                  {isPartner
                    ? 'Bảng Tính Giá Trị & Quyền Lợi Đối Tác Theo Sản Lượng'
                    : 'Bộ Mô Phỏng Lợi Nhuận Thực Tế (Đã Trừ Thuế, Hoàn Vỡ & Cộng LTV 12 Tháng)'}
                </h3>
              </div>
              <span className="text-xs text-[#64748B]">
                Kênh: <strong className="text-[#142238]">{activeModel.title}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="sim-sku" className="text-xs font-semibold text-[#475569]">
                  1. Chọn dòng sản phẩm
                </label>
                <select
                  id="sim-sku"
                  value={simProduct.id}
                  onChange={(e) => setSimProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-semibold border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#142238]"
                >
                  {REPORT_PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.name} ({formatVnd(p.retailPriceVnd)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sim-qty" className="font-semibold text-[#475569]">
                    2. Sản lượng lô / tháng
                  </label>
                  <span className="font-mono tabular-nums font-bold text-[#142238]">{simQty} hộp</span>
                </div>
                <input
                  id="sim-qty"
                  type="range"
                  min={10}
                  max={250}
                  step={5}
                  value={simQty}
                  onChange={(e) => setSimQty(Number(e.target.value))}
                  className="w-full accent-[#142238] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                  <span>10 hộp</span>
                  <span>MOQ giảm: -{simulation.moqDiscPct}%</span>
                  <span>250 hộp</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="sim-pct" className="font-semibold text-[#475569]">
                    3. Chiết khấu / Phí sàn
                  </label>
                  <span className="font-mono tabular-nums font-bold text-[#1D4E89]">{simPartnerPct}%</span>
                </div>
                <input
                  id="sim-pct"
                  type="range"
                  min={8}
                  max={28}
                  step={1}
                  value={simPartnerPct}
                  onChange={(e) => setSimPartnerPct(Number(e.target.value))}
                  className="w-full accent-[#1D4E89] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                  <span>8%</span>
                  <span>18%</span>
                  <span>28%</span>
                </div>
              </div>

              {!isPartner && (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="sim-ads" className="font-semibold text-[#475569]">
                        4. Ngân sách Ads (TACOS)
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#1D4E89]">{adsPct}%</span>
                    </div>
                    <input
                      id="sim-ads"
                      type="range"
                      min={0}
                      max={25}
                      step={1}
                      value={adsPct}
                      onChange={(e) => setAdsPct(Number(e.target.value))}
                      className="w-full accent-[#1D4E89] cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                      <span>0% (Organic)</span>
                      <span>12%</span>
                      <span>25%</span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="sim-tax" className="font-semibold text-[#475569]">
                        5. Thuế &amp; Hoàn vỡ
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[#B45309]">
                        {(taxReservePct + simProduct.defectAndReturnPct).toFixed(1)}%
                      </span>
                    </div>
                    <input
                      id="sim-tax"
                      type="range"
                      min={1.5}
                      max={8}
                      step={0.5}
                      value={taxReservePct}
                      onChange={(e) => setTaxReservePct(Number(e.target.value))}
                      className="w-full accent-[#9A6B16] cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                      <span>Thuế {taxReservePct}%</span>
                      <span>Lỗi SKU {simProduct.defectAndReturnPct}%</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {isPartner ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-xs text-[#64748B]">{simulation.primaryLabel}</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#142238]">
                    {formatVnd(simulation.revenue)}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#D6B779]/60">
                  <div className="text-xs text-[#9A6B16]">{simulation.partnerBenefitLabel}</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#9A6B16]">
                    {formatVnd(simulation.partnerBenefitValue)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-xs text-[#64748B]">{simulation.primaryLabel}</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#142238]">
                    {formatVnd(simulation.revenue)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-[#64748B]">
                    Hòa vốn sau: {simulation.breakEvenUnits} hộp
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#FBF8F1] border border-[#D6B779]/60">
                  <div className="text-xs text-[#9A6B16]">{simulation.partnerBenefitLabel}</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#9A6B16]">
                    {formatVnd(simulation.partnerBenefitValue)}
                  </div>
                  <div className="mt-1 text-[11px] font-mono tabular-nums text-[#64748B]">
                    Ads: {formatVnd(simulation.adsCost)} · Thuế &amp; lỗi: {formatVnd(simulation.defectAndTax)}
                  </div>
                </div>
                <div
                  className={`p-4 rounded-xl border ${
                    simulation.shopNetProfit >= 0
                      ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                      : 'bg-[#FEF2F2] border-[#FECACA]'
                  }`}
                >
                  <div
                    className={`text-xs ${
                      simulation.shopNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    Lãi Ròng Thật Sau Ads &amp; Thuế (Đơn 1)
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span
                      className={`text-xl font-bold font-mono tabular-nums ${
                        simulation.shopNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatVnd(simulation.shopNetProfit)}
                    </span>
                    <span
                      className={`text-xs font-mono tabular-nums font-bold ${
                        simulation.shopNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {simulation.marginPct}%
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-mono tabular-nums ${
                      simulation.shopNetProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    Tổng chi (COGS + Phí + Ads + Thuế): {formatVnd(simulation.shopCogsAndOps)}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1]">
                  <div className="text-xs font-semibold text-[#1D4E89]">Tổng Lãi Tích Lũy 12 Tháng (Kèm LTV)</div>
                  <div className="mt-1 text-xl font-bold font-mono tabular-nums text-[#1D4E89]">
                    {formatVnd(simulation.ltv12mProfit)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#64748B]">
                    Bao gồm refill/đặt lại ({simProduct.repeatOrders12m} lần/năm)
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* INTERNAL-ONLY MODULES: 06A TURNKEY VS HYBRID + 06B SUPPLIER SOURCING & VETTING */}
        {!isPartner && (
          <>
            <TurnkeyVsHybridSection
              products={REPORT_PRODUCTS}
              sourcingStrategyBySku={reviewState.sourcingStrategyBySku}
              rmbRate={rmbRate}
              onChangeStrategy={updateStrategy}
              onApplyAllCheaperAndFaster={applyAllCheaperAndFaster}
            />

            <SupplierSourcingSection
              products={REPORT_PRODUCTS}
              reviewState={reviewState}
              rmbRate={rmbRate}
              copiedKey={copiedKey}
              onCopyText={handleCopyText}
              onToggleSkuVetting={toggleSkuVetting}
              onAddSupplierLog={addSupplierLog}
              onRemoveSupplierLog={removeSupplierLog}
              onExportCsv={() => exportProductReportCsv(REPORT_PRODUCTS, reviewState, rmbRate)}
            />
          </>
        )}

        {/* MODULE 07: ACTION HUB & GAS DEPLOY */}
        <section
          id="deploy"
          className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold text-[#9A6B16]">
              07. Xuất Tài liệu &amp; Triển khai Web Độc lập
            </div>
            <h3 className="text-lg font-bold text-[#142238]">
              {isPartner
                ? 'Tải Hồ Sơ Hợp Tác (Bản PDF Sạch Dành Riêng Cho Đối Tác)'
                : 'Tải trọn bộ PDF / Word / Excel hoặc Deploy thành 1 Web App GAS riêng'}
            </h3>
            <p className="text-xs text-[#475569] leading-relaxed">
              {isPartner
                ? 'Bản xuất ở chế độ này đã tự động loại bỏ toàn bộ đơn giá nhập 1688, COGS và dữ liệu vận hành nội bộ.'
                : 'Toàn bộ thay đổi đánh giá, bảng chọn Đặt làm sẵn vs Tự ghép, Nhật ký 1688 và Checklist 7 bước theo từng SKU đều đồng bộ trực tiếp vào Google Sheet riêng của bạn và xuất đầy đủ trong PDF/Word/CSV.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D6B779]" />
              <span>{isPartner ? 'Xuất PDF Đối tác' : 'Xuất PDF A4'}</span>
            </button>
            {!isPartner && (
              <>
                <button
                  type="button"
                  onClick={() => handleExport('docx')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#1D4E89]" />
                  <span>Xuất Word (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportProductReportCsv(REPORT_PRODUCTS, reviewState, rmbRate)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#15803D]" />
                  <span>Xuất Excel (.csv)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGasGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D6B779] bg-[#FBF8F1] text-xs font-semibold text-[#142238] hover:bg-[#F5EEDB] transition-colors cursor-pointer"
                >
                  <span>Hướng dẫn Deploy GAS</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#9A6B16]" />
                </button>
                <button
                  type="button"
                  onClick={resetReview}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#142238] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục đánh giá</span>
                </button>
              </>
            )}
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-5 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div>THE DAIKY MIX · Báo cáo Chiến lược Sản phẩm Mới &amp; Mô hình Win-to-Win</div>
          {!isPartner && (
            <div className="flex items-center gap-4">
              <a href="/docs/index.html" className="hover:text-[#142238]">
                Thư viện Tài liệu
              </a>
              <a href="/timeline.html" className="hover:text-[#142238]">
                Timeline Phong Thủy
              </a>
              <a href="/storefront.html" className="hover:text-[#142238]">
                Storefront
              </a>
            </div>
          )}
        </div>
      </footer>

      {/* UPGRADED PHOTO LIGHTBOX WITH PREV / NEXT */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E33]/85 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl max-w-3xl w-full overflow-hidden border border-[#E2E8F0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
              <div className="text-xs font-bold text-[#142238]">
                {lightboxPhoto.figLabel} ({lightboxIdx + 1}/{activeProduct.gallery.length}) · {activeProduct.name}
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Đóng ảnh phóng to"
                className="p-1 rounded-md text-[#64748B] hover:text-[#142238] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative bg-[#F8FAFC] flex items-center justify-center max-h-[72vh] overflow-hidden">
              <img
                src={resolveAssetSrc(lightboxPhoto.src)}
                alt={lightboxPhoto.caption}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
              {activeProduct.gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Ảnh trước"
                    onClick={() =>
                      setLightboxIdx(
                        (i) => (i - 1 + activeProduct.gallery.length) % activeProduct.gallery.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#142238]/85 text-[#FFFFFF] flex items-center justify-center hover:bg-[#142238] cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Ảnh tiếp theo"
                    onClick={() => setLightboxIdx((i) => (i + 1) % activeProduct.gallery.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#142238]/85 text-[#FFFFFF] flex items-center justify-center hover:bg-[#142238] cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
            <div className="px-4 py-3 text-xs text-[#475569] border-t border-[#E2E8F0] flex items-center justify-between gap-4">
              <span>{lightboxPhoto.caption}</span>
              {activeProduct.gallery.length > 1 && (
                <span className="text-[11px] font-mono text-[#64748B] shrink-0">Phím ← / →</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GAS DEPLOY GUIDE MODAL */}
      {gasGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1E33]/75 flex items-center justify-center p-4"
          onClick={() => setGasGuideOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto border border-[#E2E8F0] p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="text-xs font-semibold text-[#9A6B16]">GOOGLE APPS SCRIPT · STANDALONE DEPLOY</div>
                <h3 className="text-lg font-bold text-[#142238]">
                  Hướng dẫn Deploy Riêng Web Báo cáo Sản phẩm Mới (1 Link /exec)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGasGuideOpen(false)}
                aria-label="Đóng hướng dẫn"
                className="p-1.5 rounded-md text-[#64748B] hover:text-[#142238] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-xs text-[#334155] leading-relaxed list-decimal pl-5">
              <li>
                Truy cập <code className="font-mono text-[#142238]">https://script.google.com</code> → Bấm{' '}
                <strong>New project</strong> → Đặt tên: <em>THE DAIKY MIX - Bao Cao San Pham Moi</em>.
              </li>
              <li>
                Dán đúng <strong>3 file</strong> trong thư mục{' '}
                <code className="font-mono text-[#142238]">gas-product-report-only/</code>:{' '}
                <code className="font-mono">Code.gs</code>, <code className="font-mono">Shell</code> (HTML) và{' '}
                <code className="font-mono">ReportApp</code> (HTML).
              </li>
              <li>
                Chạy hàm <code className="font-mono">setupProductReportDatabase</code> 1 lần để tạo Google Sheet riêng,
                sau đó bấm <strong>Deploy → New deployment → Web app</strong>.
              </li>
              <li>
                Mẹo bảo mật khi gửi cho Đối tác B2B / KOC: thêm{' '}
                <code className="font-mono font-bold text-[#142238]">?view=partner</code> vào cuối đường link{' '}
                <code className="font-mono">/exec</code> để đối tác tự động mở thẳng Chế độ Đối tác đã ẩn toàn bộ giá vốn 1688 &amp; COGS.
              </li>
            </ol>

            <div className="pt-3 border-t border-[#E2E8F0] flex justify-end">
              <button
                type="button"
                onClick={() => setGasGuideOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
