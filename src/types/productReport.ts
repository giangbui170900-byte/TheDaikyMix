export type ReportProductGroup = 'attached' | 'new_proposal';

export type ReviewDecisionStatus = 'approved_sample' | 'watchlist' | 'rejected';

export type ReportViewMode = 'internal' | 'partner';

export type SourcingBuildMode = 'turnkey' | 'hybrid';

export interface ProductGalleryPhoto {
  src: string;
  caption: string;
  figLabel: string;
}

export interface ProductCostItem {
  item: string;
  source: string;
  rmbRange?: string;
  vndCost: number;
}

export interface SwotStrategySet {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  actions: {
    so: string;
    wo: string;
    st: string;
    wt: string;
  };
}

export interface TurnkeyVsHybridSpec {
  turnkeyRmbMin: number;
  turnkeyRmbMax: number;
  turnkeyCogsVnd: number;
  hybridCogsVnd: number;
  turnkeyLeadDays: number;
  hybridLeadDays: number;
  turnkeyMinutesPerUnit: number;
  hybridMinutesPerUnit: number;
  turnkeyEaseScore: number; // 1-10 (10 = effortless)
  hybridEaseScore: number; // 1-10
  recommendedMode: SourcingBuildMode;
  cheaperAndFasterIsTurnkey: boolean;
  verdictLabel: string;
  actionNote: string;
  turnkeySummary: string;
  hybridSummary: string;
}

export interface ProductScoringBaseline {
  marginScore: number; // 0-100
  copyrightScore: number; // 0-100
  shippingScore: number; // 0-100
  ltvScore: number; // 0-100
  dnaScore: number; // 0-100
}

export interface ScoringWeights {
  margin: number;
  copyright: number;
  shipping: number;
  ltv: number;
  dna: number;
}

export interface ReportProductSpec {
  id: string;
  code: string;
  group: ReportProductGroup;
  groupLabel: string;
  name: string;
  englishRef: string;
  tagline: string;
  dimensions: string;
  packageBoxCm: {l: number; w: number; h: number};
  weightGram: number;
  materials: string;
  coreMechanism: string;
  targetSegment: string;
  differentiationNote: string;
  gallery: ProductGalleryPhoto[];
  highlights: string[];
  riskWarnings: string[];
  rmbWholesaleRange: string;
  rmbMin: number;
  rmbMax: number;
  importShippingVnd: number;
  vnFinishingPackagingVnd: number;
  totalCogsVnd: number;
  retailPriceVnd: number;
  b2bPriceVnd: number;
  platformFeePct: number;
  estimatedCm2Pct: number;
  defectAndReturnPct: number;
  moqTierDiscountPct: {moq10: number; moq50: number; moq200: number};
  repeatOrders12m: number;
  repeatOrderProfitVnd: number;
  repeatPotentialScore: string;
  shippingSafetyScore: string;
  copyrightSafety: 'An toàn 100%' | 'Cần ảnh khách tự gửi' | 'Rủi ro cao nếu bán sẵn hình idol';
  recommendedPriority: 'Ưu tiên Nhập Mẫu Đợt 1' | 'Làm Theo Đơn Cá Nhân Hóa / B2B' | 'Cân nhắc Khâu Đóng Gói';
  costBreakdown: ProductCostItem[];
  keywords1688: string[];
  swot: SwotStrategySet;
  turnkeyVsHybrid: TurnkeyVsHybridSpec;
  scoringBaseline: ProductScoringBaseline;
}

export interface MarketDifferentiationRow {
  criterion: string;
  cheapGeneric: string;
  importedLuxury: string;
  attachedGroupSummary: string;
  newProposalSummary: string;
}

export interface WinWinBusinessModel {
  id: 'd2c_ecom' | 'koc_affiliate' | 'b2b_corporate' | 'supplier_vn';
  title: string;
  subtitle: string;
  theDaikyMixWins: string[];
  partnerWins: string[];
  fairnessGuardrails: string[];
  defaultCommissionOrDiscountPct: number;
  recommendedSkus: string[];
}

export interface SupplierVettingStep {
  stepNo: string;
  title: string;
  checkFocus: string;
  passCriteria: string;
  redFlagToReject: string;
}

export interface AliWangWangScript {
  id: string;
  title: string;
  useCase: string;
  chineseText: string;
  vietnameseMeaning: string;
}

export interface SupplierShopLog {
  id: string;
  shopName: string;
  url1688: string;
  quotedRmb: number;
  moq: number;
  note: string;
}

export interface ReportUserReviewState {
  decisions: Record<string, ReviewDecisionStatus>;
  notes: Record<string, string>;
  vettingChecked: Record<string, boolean>;
  vettingBySku: Record<string, Record<string, boolean>>;
  supplierLogs: Record<string, SupplierShopLog[]>;
  sourcingStrategyBySku: Record<string, SourcingBuildMode>;
  scoringWeights: ScoringWeights;
  compareSkuIds: string[];
  updatedAt: string;
}
