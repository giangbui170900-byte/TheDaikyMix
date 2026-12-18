import type {RoadmapTask} from '../data/dailyMixBlueprint';

export type ProductStatus = 'research' | 'active' | 'paused' | 'archived' | 'discontinued';

export interface BrandDna {
  brandName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typography: string;
  logoText: string;
  logoDataUrl?: string;
  visualGuidelines: string;
  voiceTone: string;
  packagingStandard: string;
}

export interface ProductDna {
  positioning: string;
  targetAudience: string;
  usp: string;
  materials: string;
  colorPalette: string;
  packagingSpecs: string;
  toneOfVoice: string;
  lightingAndDetail: string;
}

export interface BomItem {
  id: string;
  part: string;
  source: string;
  cost: number;
}

export interface BudgetLineItem {
  id: string;
  category: string;
  item: string;
  amount: number;
  note: string;
}

export interface CompetitorRow {
  criterion: string;
  competitorPrimary: string;
  competitorGeneric: string;
  theDaikyMix: string;
}

export interface FinanceConfig {
  fixedFeePct: number;
  paymentFeePct: number;
  voucherXtra: boolean;
  voucherXtraPct: number;
  infraFeeVnd: number;
  reserveTaxPct: number;
  packagingExtraVnd: number;
  shippingSubsidyVnd: number;
  adsPct: number;
  selfAssemble: boolean;
}

export interface ProductWorkspace {
  id: string;
  ownerId: string;
  workspaceId: string;
  sku: string;
  name: string;
  category: string;
  status: ProductStatus;
  dimensions: string;
  supplierSummary: string;
  costPrice: number;
  sellingPrice: number;
  competitorPriceRange: string;
  minStock: number;
  initialStock: number;
  productDna: ProductDna;
  financeConfig: FinanceConfig;
  bomItems: BomItem[];
  budgetLines: BudgetLineItem[];
  competitors: CompetitorRow[];
  highlights: string[];
  qcState: Record<string, boolean>;
  roadmapDone: Record<string, boolean>;
  roadmapNotes: Record<string, string>;
  roadmapCustomTasks: RoadmapTask[];
  coverImage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupplierVariantSpec {
  id: string;
  name: string;
  sku: string;
  dimensions: string;
  targetImageUrl: string;
  techSpecs: string;
  moq: string;
  leadTime: string;
  unitPriceRange: string;
}

export interface SupplierEntry {
  id: string;
  ownerId: string;
  workspaceId: string;
  name: string;
  material: string;
  channelType: '1688' | 'vn' | 'hybrid';
  channelDetail: string;
  region: string;
  category: string;
  keywordOrContact: string;
  moq: string;
  unitPriceRange: string;
  shippingMethod: string;
  leadTime: string;
  oemSupport: boolean;
  qualityRating: string;
  verificationStatus: 'verified_quote' | 'estimated' | 'sample_ordered';
  riskNote: string;
  productSkus?: string[];
  targetImageUrl?: string;
  techSpecs?: string;
  variants?: SupplierVariantSpec[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DiscoveryIdea {
  id: string;
  ownerId: string;
  workspaceId: string;
  title: string;
  niche: string;
  seasonTag: string;
  targetPriceVnd: number;
  estimatedCostVnd: number;
  demandScore: number;
  summary: string;
  suggestedMaterials: string[];
  status: 'idea' | 'validated' | 'converted' | 'archived';
  linkedProductId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SeasonalEvent {
  id: string;
  name: string;
  timing: string;
  peakLeadDays: number;
  targetAngles: string[];
  suggestedConcepts: string[];
}

export interface ContentLibraryItem {
  id: string;
  ownerId: string;
  workspaceId: string;
  productId: string;
  campaignId?: string;
  sourceModule: 'design_studio' | 'auto_engine';
  mediaType: 'image' | 'video' | 'packaging_concept';
  title: string;
  topic?: string;
  hook?: string;
  script?: string;
  caption?: string;
  cta?: string;
  hashtags?: string;
  channel?: string;
  conceptHash?: string;
  feasibilityNote?: string;
  previewDataUrl?: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'published_queued' | 'rejected';
  scheduledDate?: string;
  metrics?: {
    views?: number;
    clicks?: number;
    orders?: number;
    estimatedCostVnd?: number;
  };
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreMockup {
  id: string;
  ownerId: string;
  workspaceId: string;
  productId: string;
  platform: 'shopee' | 'tiktok_shop';
  conceptName: string;
  shopName: string;
  tagline: string;
  palette: {
    primary: string;
    surface: string;
    accent: string;
  };
  categories: string[];
  pdpTitle: string;
  pdpHighlights: string[];
  variants: Array<{label: string; price: number; badge: string}>;
  specRows: Array<{label: string; value: string}>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RiskItem {
  id: string;
  ownerId: string;
  workspaceId: string;
  productId?: string;
  title: string;
  description: string;
  category: 'sourcing' | 'finance' | 'logistics' | 'quality' | 'marketing' | 'schedule';
  probability: number;
  impact: number;
  priorityScore: number;
  mitigation: string;
  ownerName: string;
  status: 'open' | 'mitigating' | 'resolved' | 'escalated';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ImprovementItem {
  id: string;
  ownerId: string;
  workspaceId: string;
  productId?: string;
  issue: string;
  rootCause: string;
  proposal: string;
  actions: string;
  kpiTarget: string;
  outcome: string;
  status: 'identified' | 'in_progress' | 'verified' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RedThresholdConfig {
  maxBudgetOverrunPct: number;
  minGrossMarginPct: number;
  minNetMarginAfterAdsPct: number;
  maxDelayWarningTasks: number;
  minStockCoverageRatio: number;
  minDailyContentImages: number;
  minDailyContentVideos: number;
  maxHighRiskScore: number;
}

export interface AutoEngineConfig {
  enabled: boolean;
  mode: 'approval' | 'auto_publish';
  dailyImageTarget: number;
  dailyVideoTarget: number;
  scheduleSlots: string[];
  lastRunDate: string;
  voicePersona: 'Zephyr' | 'Kore' | 'Puck' | 'Charon';
}

export type AlertSeverity = 'green' | 'yellow' | 'red';

export interface RedThresholdEvaluation {
  id: string;
  scope: string;
  metricLabel: string;
  currentValue: string;
  thresholdRule: string;
  severity: AlertSeverity;
  cause: string;
  impact: string;
  recommendedAction: string;
}

export interface WorkspaceDoc {
  ownerId: string;
  name: string;
  activeProductId: string;
  brandDna: BrandDna;
  redThresholds: RedThresholdConfig;
  autoEngineConfig: AutoEngineConfig;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SystemLogItem {
  id: string;
  ownerId: string;
  workspaceId: string;
  level: 'info' | 'warn' | 'error';
  module: string;
  message: string;
  estimatedCostVnd?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PublishStatus = 'draft' | 'published' | 'hidden' | 'out_of_stock' | 'discontinued';
export type PaymentMethod = 'COD' | 'BANK_TRANSFER';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';
export type OrderChannel = 'Website' | 'Shopee' | 'TikTok' | 'Direct';

export interface ProductVariantSpec {
  id: string;
  label: string;
  skuSuffix?: string;
  priceDelta?: number;
  dimensions?: string;
}

export interface ShopProductRecord {
  id: string;
  ownerId?: string;
  workspaceId?: string;
  productId?: string;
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
  gallery?: string[];
  dimensions?: string;
  highlights?: string[];
  variants?: ProductVariantSpec[];
  dropshipMode?: boolean;
  reserved_stock?: number;
  committed_stock?: number;
  updatedAt?: string;
}

export type ShopOrderStatus =
  | 'new'
  | 'confirmed'
  | 'design'
  | 'production'
  | 'received'
  | 'packing'
  | 'processing'
  | 'ready_to_ship'
  | 'shipped'
  | 'shipping'
  | 'delivered'
  | 'completed'
  | 'rejected'
  | 'delivery_failed'
  | 'return_requested'
  | 'refund_pending'
  | 'refunded'
  | 'cancelled'
  | 'returned';

export interface ShopOrderLineItem {
  sku: string;
  product_name: string;
  variant?: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  engraving_note?: string;
}

export interface OrderStatusHistoryEntry {
  status: ShopOrderStatus;
  at: string;
  actor: string;
  note?: string;
}

export interface ShopOrderRecord {
  id: string;
  ownerId?: string;
  workspaceId?: string;
  order_code: string;
  order_date: string;
  customer: string;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  status: ShopOrderStatus;
  channel?: OrderChannel;
  phone?: string;
  address?: string;
  province?: string;
  ward?: string;
  note?: string;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  fulfillment_status?: string;
  carrier?: string;
  tracking_no?: string;
  idempotency_key?: string;
  subtotal?: number;
  shipping_fee?: number;
  discount_amount?: number;
  items?: ShopOrderLineItem[];
  status_history?: OrderStatusHistoryEntry[];
  updated_at?: string;
}

export interface ShopFinanceRecord {
  id: string;
  ownerId?: string;
  workspaceId?: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  transaction_date: string;
  note: string;
}

export interface PublicStoreProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  selling_price: number;
  publishStatus: PublishStatus;
  stockStatus: 'in_stock' | 'low_stock' | 'backorder' | 'out_of_stock';
  stockLabel: string;
  availableQty: number;
  description: string;
  image: string;
  gallery: string[];
  dimensions: string;
  highlights: string[];
  variants: ProductVariantSpec[];
  dropshipMode: boolean;
}

export interface StoreCartItem {
  sku: string;
  name: string;
  variant?: string;
  quantity: number;
  unit_price: number;
  image: string;
  engraving_note?: string;
}

export interface StoreOrderCreatePayload {
  idempotencyKey: string;
  customerName: string;
  phone: string;
  address: string;
  province: string;
  ward?: string;
  note?: string;
  paymentMethod: PaymentMethod;
  items: Array<{
    sku: string;
    variant?: string;
    quantity: number;
    engraving_note?: string;
  }>;
}

export interface StoreOrderReceipt {
  orderCode: string;
  orderDate: string;
  status: ShopOrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  items: ShopOrderLineItem[];
  createdAt: string;
  bankTransferInfo?: {
    bankName: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
  };
}

export interface MaskedOrderLookupResult {
  orderCode: string;
  orderDate: string;
  status: ShopOrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  maskedCustomer: string;
  maskedPhone: string;
  maskedAddress: string;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  carrier?: string;
  trackingNo?: string;
  items: ShopOrderLineItem[];
  statusHistory: OrderStatusHistoryEntry[];
  updatedAt: string;
}

export interface StockReservationRecord {
  id: string;
  order_code: string;
  sku: string;
  quantity: number;
  status: 'active' | 'committed' | 'released' | 'expired';
  expires_at: string;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  entity: string;
  timestamp: string;
  result: 'success' | 'warning' | 'error';
  detail?: string;
}

export interface StoreAnalyticsSummary {
  pageViews: number;
  productViews: number;
  addToCartCount: number;
  checkoutStartedCount: number;
  ordersCompletedCount: number;
  conversionRatePct: number;
  lastUpdatedAt: string;
}

