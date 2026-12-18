export type WorkforceDepartmentKey =
  | 'chief_orchestrator'
  | 'orders_inventory'
  | 'cskh_returns'
  | 'content_pricing_ads'
  | 'finance_reporting';

export type AgentStatus = 'idle' | 'analyzing' | 'waiting_approval' | 'active_subagent';

export interface AiAgentNode {
  id: string;
  department: WorkforceDepartmentKey;
  name: string;
  roleTitle: string;
  mission: string;
  isCore: boolean;
  isSpawned: boolean;
  parentAgentId?: string;
  spawnReason?: string;
  status: AgentStatus;
  currentTask: string;
  kpiFocus: string;
  lastActiveAt: string;
  completedTasksCount: number;
}

export type WorkforceEventType =
  | 'TASK_ASSIGNED'
  | 'AGENT_SPAWNED'
  | 'CROSS_DEPT_REVIEW'
  | 'PROPOSAL_CREATED'
  | 'HUMAN_APPROVED'
  | 'HUMAN_REJECTED'
  | 'DIRECT_ASK';

export interface WorkforceEventLog {
  id: string;
  cycleId: string;
  eventType: WorkforceEventType;
  fromAgentId: string;
  fromAgentName: string;
  toAgentId?: string;
  toAgentName?: string;
  department: WorkforceDepartmentKey;
  summary: string;
  detail: string;
  timestamp: string;
}

export type ProposalActionType =
  | 'UPDATE_PRODUCT_PRICE'
  | 'RESTOCK_PURCHASE_EXPENSE'
  | 'UPDATE_ORDER_STATUS'
  | 'CUSTOMER_CARE_RESOLUTION'
  | 'MARKETING_CAMPAIGN_ACTION';

export type ProposalStatus = 'pending' | 'approved' | 'rejected';

export interface ProposalMutationPayload {
  sku?: string;
  productName?: string;
  oldSellingPrice?: number;
  newSellingPrice?: number;
  addQty?: number;
  unitCostVnd?: number;
  totalExpenseVnd?: number;
  supplier?: string;
  orderCode?: string;
  currentStatus?: string;
  nextStatus?: string;
  nextPaymentStatus?: 'unpaid' | 'pending_verification' | 'paid' | 'refunded';
  trackingNote?: string;
  customerLabel?: string;
  issueSummary?: string;
  replyDraft?: string;
  compensationVnd?: number;
  campaignTitle?: string;
  channel?: string;
  budgetVnd?: number;
  adCopy?: string;
  cta?: string;
}

export interface WorkforceProposal {
  id: string;
  cycleId: string;
  department: WorkforceDepartmentKey;
  createdByAgentId: string;
  createdByAgentName: string;
  actionType: ProposalActionType;
  title: string;
  rationale: string;
  impactEstimate: string;
  riskLevel: 'low' | 'medium' | 'high';
  status: ProposalStatus;
  mutationPayload: ProposalMutationPayload;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  humanNote?: string;
}

export interface ExecutiveBriefing {
  cycleId: string;
  generatedAt: string;
  directiveUsed: string;
  headline: string;
  revenueSummary: string;
  inventoryAlerts: string;
  profitHealth: string;
  cskhSummary: string;
  marketingAngle: string;
  next24hActions: string[];
}

export interface AgentChatMessage {
  id: string;
  agentId: string;
  agentName: string;
  department: WorkforceDepartmentKey;
  sender: 'human' | 'agent';
  text: string;
  suggestedFollowUp?: string;
  timestamp: string;
}

export interface CustomerTicketInput {
  id: string;
  orderCode?: string;
  customerName: string;
  channel: 'Website' | 'TikTok' | 'Shopee' | 'Zalo';
  message: string;
  receivedAt: string;
}

export interface WorkforceState {
  version: number;
  lastCycleAt: string;
  lastCycleId: string;
  lastDirective: string;
  agents: AiAgentNode[];
  eventLogs: WorkforceEventLog[];
  proposals: WorkforceProposal[];
  executiveBriefing: ExecutiveBriefing | null;
  agentChats: AgentChatMessage[];
  customerInbox: CustomerTicketInput[];
}

export interface ShopSnapshotProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  cost_price: number;
  selling_price: number;
  min_stock: number;
  stock: number;
  reserved_stock: number;
  publishStatus: string;
}

export interface ShopSnapshotOrder {
  id: string;
  order_code: string;
  order_date: string;
  customer: string;
  sku: string;
  product_name: string;
  quantity: number;
  total_amount: number;
  status: string;
  channel?: string;
  payment_method?: string;
  payment_status?: string;
  note?: string;
}

export interface ShopSnapshotFinance {
  id: string;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  amount: number;
  transaction_date: string;
  note: string;
}

export interface ShopLiveSnapshot {
  syncedAt: string;
  products: ShopSnapshotProduct[];
  orders: ShopSnapshotOrder[];
  finance: ShopSnapshotFinance[];
  analytics: {
    pageViews: number;
    productViews: number;
    addToCartCount: number;
    checkoutStartedCount: number;
    ordersCompletedCount: number;
    conversionRatePct: number;
  };
}
