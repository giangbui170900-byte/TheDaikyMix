import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Compass,
  Copy,
  Download,
  FileText,
  GitBranch,
  Inbox,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {useWorkspace} from './context/WorkspaceContext';
import {
  createInitialWorkforceState,
  DEPARTMENT_LABELS,
  EXECUTIVE_DIRECTIVE_PRESETS,
  PROPOSAL_TYPE_LABELS,
} from './data/workforceDefaults';
import type {
  AiAgentNode,
  CustomerTicketInput,
  ProposalMutationPayload,
  ShopLiveSnapshot,
  WorkforceDepartmentKey,
  WorkforceEventLog,
  WorkforceProposal,
  WorkforceState,
} from './types/workforce';
import {
  getGrowthOsPageUrl,
  getShopPageUrl,
  getStorefrontPageUrl,
  getStudioPageUrl,
  isRunningInGas,
} from './utils/gasBridge';
import {broadcastRealtimeSync, subscribeRealtimeSync} from './utils/realtimeSync';

type ViewKey = 'command' | 'approvals' | 'inbox_chat' | 'briefing';
type ApprovalFilter = 'pending' | 'approved' | 'rejected';

const STORAGE_KEYS = {
  PRODUCTS: 'tdm_products_v1',
  ORDERS: 'tdm_orders_v1',
  FINANCE: 'tdm_finance_v1',
};

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocalArray<T>(key: string, rows: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    // Ignore storage quota errors
  }
}

function formatVnd(amount: number | undefined): string {
  const num = Number(amount || 0);
  return `${Math.round(num).toLocaleString('vi-VN')}đ`;
}

function formatTimeShort(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'});
}

function formatDateTimeShort(iso: string | undefined): string {
  if (!iso) return 'Chưa có';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'})} · ${d.toLocaleDateString('vi-VN')}`;
}

const EVENT_TYPE_LABELS: Record<WorkforceEventLog['eventType'], string> = {
  TASK_ASSIGNED: 'Phân công nhiệm vụ',
  AGENT_SPAWNED: 'Khởi tạo Sub-Agent',
  CROSS_DEPT_REVIEW: 'Phối hợp liên phòng ban',
  PROPOSAL_CREATED: 'Lập đề xuất duyệt',
  HUMAN_APPROVED: 'Chủ shop Đã duyệt',
  HUMAN_REJECTED: 'Chủ shop Từ chối',
  DIRECT_ASK: 'Trao đổi 1-1',
};

const RISK_LABEL: Record<'low' | 'medium' | 'high', {text: string; cls: string}> = {
  low: {text: 'Rủi ro thấp', cls: 'text-[#16A34A]'},
  medium: {text: 'Cần lưu ý', cls: 'text-[#D97706]'},
  high: {text: 'Tác động cao', cls: 'text-[#DC2626]'},
};

const AGENT_STATUS_TEXT: Record<AiAgentNode['status'], {text: string; cls: string}> = {
  idle: {text: 'Sẵn sàng', cls: 'text-[#0F172A]/65'},
  analyzing: {text: 'Đang phân tích', cls: 'text-[#0F172A] font-semibold'},
  waiting_approval: {text: 'Chờ Chủ shop duyệt', cls: 'text-[#D97706] font-semibold'},
  active_subagent: {text: 'Sub-Agent tăng cường', cls: 'text-[#16A34A] font-semibold'},
};

export default function AiWorkforceApp() {
  const {
    user: cloudUser,
    signIn: cloudSignIn,
    signOut: cloudSignOut,
    shopProducts: cloudShopProducts,
    shopOrders: cloudShopOrders,
    shopFinance: cloudShopFinance,
    saveShopProduct,
    saveShopOrder,
    saveShopFinance,
    appendSystemLog,
  } = useWorkspace();

  const inGas = isRunningInGas();
  const [activeView, setActiveView] = useState<ViewKey>('command');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('pending');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [wfState, setWfState] = useState<WorkforceState>(() => createInitialWorkforceState());
  const [serverSnapshot, setServerSnapshot] = useState<ShopLiveSnapshot | null>(null);
  const [directiveInput, setDirectiveInput] = useState<string>(EXECUTIVE_DIRECTIVE_PRESETS[0].directive);

  const [selectedAgentId, setSelectedAgentId] = useState<string>('agent-chief-orchestrator');
  const [askInput, setAskInput] = useState('');
  const [isLoadingState, setIsLoadingState] = useState(true);
  const [isRunningCycle, setIsRunningCycle] = useState(false);
  const [isAskingAgent, setIsAskingAgent] = useState(false);
  const [reviewingProposalId, setReviewingProposalId] = useState<string | null>(null);

  const [proposalDraftEdits, setProposalDraftEdits] = useState<Record<string, ProposalMutationPayload>>({});
  const [proposalHumanNotes, setProposalHumanNotes] = useState<Record<string, string>>({});

  // Customer inbox form
  const [ticketName, setTicketName] = useState('');
  const [ticketOrderCode, setTicketOrderCode] = useState('');
  const [ticketChannel, setTicketChannel] = useState<'TikTok' | 'Shopee' | 'Website' | 'Zalo'>('TikTok');
  const [ticketMessage, setTicketMessage] = useState('');

  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  // Build unified live snapshot merging Central Server + localStorage + Firestore Cloud
  const buildMergedShopSnapshot = useCallback(
    (baseServer: ShopLiveSnapshot | null): ShopLiveSnapshot => {
      const localProducts = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.PRODUCTS);
      const localOrders = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.ORDERS);
      const localFinance = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.FINANCE);

      const prodMap = new Map<string, ShopLiveSnapshot['products'][number]>();
      (baseServer?.products || []).forEach((p) => prodMap.set(p.sku.toUpperCase(), p));
      localProducts.forEach((lp) => {
        const sku = String(lp.sku || '').trim().toUpperCase();
        if (!sku || prodMap.has(sku)) return;
        prodMap.set(sku, {
          id: String(lp.id || `sp_${sku}`),
          sku: String(lp.sku || sku),
          name: String(lp.name || sku),
          category: String(lp.category || 'Decor'),
          supplier: String(lp.supplier || ''),
          cost_price: Number(lp.cost_price || 0),
          selling_price: Number(lp.selling_price || 0),
          min_stock: Number(lp.min_stock || 5),
          stock: Number(lp.stock || 0),
          reserved_stock: Number(lp.reserved_stock || 0),
          publishStatus: String(lp.publishStatus || 'published'),
        });
      });
      cloudShopProducts.forEach((cp) => {
        const sku = String(cp.sku || '').trim().toUpperCase();
        if (!sku || prodMap.has(sku)) return;
        prodMap.set(sku, {
          id: cp.id,
          sku: cp.sku,
          name: cp.name,
          category: cp.category,
          supplier: cp.supplier,
          cost_price: Number(cp.cost_price || 0),
          selling_price: Number(cp.selling_price || 0),
          min_stock: Number(cp.min_stock || 5),
          stock: Number(cp.stock || 0),
          reserved_stock: Number(cp.reserved_stock || 0),
          publishStatus: String(cp.publishStatus || 'published'),
        });
      });

      const ordMap = new Map<string, ShopLiveSnapshot['orders'][number]>();
      (baseServer?.orders || []).forEach((o) => ordMap.set(o.order_code.toUpperCase(), o));
      localOrders.forEach((lo) => {
        const code = String(lo.order_code || '').trim().toUpperCase();
        if (!code || ordMap.has(code)) return;
        ordMap.set(code, {
          id: String(lo.id || `ord_${code}`),
          order_code: String(lo.order_code || code),
          order_date: String(lo.order_date || ''),
          customer: String(lo.customer || 'Khách lẻ'),
          sku: String(lo.sku || ''),
          product_name: String(lo.product_name || ''),
          quantity: Number(lo.quantity || 1),
          total_amount: Number(lo.total_amount || 0),
          status: String(lo.status || 'new'),
          channel: lo.channel ? String(lo.channel) : undefined,
          payment_method: lo.payment_method ? String(lo.payment_method) : undefined,
          payment_status: lo.payment_status ? String(lo.payment_status) : undefined,
          note: lo.note ? String(lo.note) : undefined,
        });
      });
      cloudShopOrders.forEach((co) => {
        const code = String(co.order_code || '').trim().toUpperCase();
        if (!code || ordMap.has(code)) return;
        ordMap.set(code, {
          id: co.id,
          order_code: co.order_code,
          order_date: co.order_date,
          customer: co.customer,
          sku: co.sku,
          product_name: co.product_name,
          quantity: Number(co.quantity || 1),
          total_amount: Number(co.total_amount || 0),
          status: co.status,
          channel: co.channel,
          payment_method: co.payment_method,
          payment_status: co.payment_status,
          note: co.note,
        });
      });

      const finMap = new Map<string, ShopLiveSnapshot['finance'][number]>();
      (baseServer?.finance || []).forEach((f) => finMap.set(f.id, f));
      localFinance.forEach((lf) => {
        const id = String(lf.id || '').trim();
        if (!id || finMap.has(id)) return;
        finMap.set(id, {
          id,
          type: lf.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
          category: String(lf.category || 'Khác'),
          amount: Number(lf.amount || 0),
          transaction_date: String(lf.transaction_date || ''),
          note: String(lf.note || ''),
        });
      });
      cloudShopFinance.forEach((cf) => {
        if (!cf.id || finMap.has(cf.id)) return;
        finMap.set(cf.id, {
          id: cf.id,
          type: cf.type,
          category: cf.category,
          amount: Number(cf.amount || 0),
          transaction_date: cf.transaction_date,
          note: cf.note,
        });
      });

      return {
        syncedAt: baseServer?.syncedAt || new Date().toISOString(),
        products: Array.from(prodMap.values()),
        orders: Array.from(ordMap.values()),
        finance: Array.from(finMap.values()),
        analytics: baseServer?.analytics || {
          pageViews: 0,
          productViews: 0,
          addToCartCount: 0,
          checkoutStartedCount: 0,
          ordersCompletedCount: 0,
          conversionRatePct: 0,
        },
      };
    },
    [cloudShopFinance, cloudShopOrders, cloudShopProducts],
  );

  const liveSnapshot = useMemo(
    () => buildMergedShopSnapshot(serverSnapshot),
    [buildMergedShopSnapshot, serverSnapshot],
  );

  const fetchWorkforceState = useCallback(async (silent = true) => {
    try {
      const res = await fetch('/api/workforce/state', {cache: 'no-store'});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        ok?: boolean;
        state?: WorkforceState;
        liveSnapshot?: ShopLiveSnapshot;
      };
      if (json.state) {
        setWfState(json.state);
        if (json.state.lastDirective) {
          setDirectiveInput((prev) => prev || json.state!.lastDirective);
        }
      }
      if (json.liveSnapshot) {
        setServerSnapshot(json.liveSnapshot);
      }
      setErrorBanner(null);
      if (!silent) showToast('Đã đồng bộ dữ liệu Shop Manager & Storefront mới nhất.');
    } catch (err) {
      if (!silent) {
        setErrorBanner(err instanceof Error ? err.message : 'Không kết nối được server AI Workforce.');
      }
    } finally {
      setIsLoadingState(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchWorkforceState(true);
    const unsub = subscribeRealtimeSync((msg) => {
      if (msg.source !== 'ai_workforce') {
        fetchWorkforceState(true);
      }
    });
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchWorkforceState(true);
      }
    }, 20000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [fetchWorkforceState]);

  const handleRunCycle = async (overrideDirective?: string) => {
    const directive = (overrideDirective ?? directiveInput).trim();
    if (directive.length < 4) {
      setErrorBanner('Vui lòng nhập chỉ thị điều hành cho Giám đốc AI (tối thiểu 4 ký tự).');
      return;
    }
    setErrorBanner(null);
    setIsRunningCycle(true);
    try {
      const res = await fetch('/api/workforce/run-cycle', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          directive,
          shopSnapshot: liveSnapshot,
          customerInbox: wfState.customerInbox,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: WorkforceState;
        liveSnapshot?: ShopLiveSnapshot;
      };
      if (!res.ok || !json.ok || !json.state) {
        throw new Error(json.error || `Không chạy được chu kỳ AI (HTTP ${res.status})`);
      }
      setWfState(json.state);
      if (json.liveSnapshot) setServerSnapshot(json.liveSnapshot);
      const pendingNew = json.state.proposals.filter((p) => p.status === 'pending').length;
      showToast(`Chu kỳ AI hoàn tất · ${pendingNew} đề xuất đang chờ Chủ shop phê duyệt.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Lỗi khi chạy chu kỳ phân tích AI.');
    } finally {
      setIsRunningCycle(false);
    }
  };

  const handleAskAgent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const question = askInput.trim();
    if (!question || !selectedAgentId) return;
    setErrorBanner(null);
    setIsAskingAgent(true);
    try {
      const res = await fetch('/api/workforce/agent-ask', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          agentId: selectedAgentId,
          question,
          shopSnapshot: liveSnapshot,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: WorkforceState;
        createdProposal?: WorkforceProposal | null;
      };
      if (!res.ok || !json.ok || !json.state) {
        throw new Error(json.error || 'Agent không thể phản hồi lúc này.');
      }
      setWfState(json.state);
      setAskInput('');
      if (json.createdProposal) {
        showToast('Agent đã phản hồi và tạo 1 đề xuất mới trong Hàng đợi duyệt lệnh.');
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Lỗi trao đổi với AI Agent.');
    } finally {
      setIsAskingAgent(false);
    }
  };

  const handleReviewProposal = async (proposal: WorkforceProposal, decision: 'approve' | 'reject') => {
    setErrorBanner(null);
    setReviewingProposalId(proposal.id);
    try {
      const editedPayload = proposalDraftEdits[proposal.id] || proposal.mutationPayload;
      const humanNote = proposalHumanNotes[proposal.id] || '';
      const res = await fetch('/api/workforce/review-proposal', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          proposalId: proposal.id,
          decision,
          editedPayload,
          humanNote,
          actor: cloudUser?.email || 'Chủ shop THE DAIKY MIX',
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        state?: WorkforceState;
        liveSnapshot?: ShopLiveSnapshot;
        appliedSummary?: string;
        storeMutation?: {
          updatedProduct?: ShopLiveSnapshot['products'][number] | null;
          updatedOrder?: ShopLiveSnapshot['orders'][number] | null;
          createdFinance?: ShopLiveSnapshot['finance'][number] | null;
        };
      };
      if (!res.ok || !json.ok || !json.state) {
        throw new Error(json.error || 'Không thể xử lý phê duyệt đề xuất.');
      }

      setWfState(json.state);
      if (json.liveSnapshot) setServerSnapshot(json.liveSnapshot);

      // Sync approved mutations to localStorage + Firestore + cross-tab BroadcastChannel
      if (decision === 'approve' && json.storeMutation) {
        const {updatedProduct, updatedOrder, createdFinance} = json.storeMutation;

        if (updatedProduct) {
          const localProds = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.PRODUCTS);
          if (localProds.length > 0) {
            const idx = localProds.findIndex(
              (p) => String(p.sku || '').toUpperCase() === updatedProduct.sku.toUpperCase(),
            );
            if (idx >= 0) {
              localProds[idx] = {
                ...localProds[idx],
                selling_price: updatedProduct.selling_price,
                stock: updatedProduct.stock,
              };
              writeLocalArray(STORAGE_KEYS.PRODUCTS, localProds);
            }
          }
          if (cloudUser) {
            saveShopProduct({
              id: updatedProduct.id,
              sku: updatedProduct.sku,
              name: updatedProduct.name,
              category: updatedProduct.category,
              supplier: updatedProduct.supplier,
              cost_price: updatedProduct.cost_price,
              selling_price: updatedProduct.selling_price,
              min_stock: updatedProduct.min_stock,
              stock: updatedProduct.stock,
              publishStatus: (updatedProduct.publishStatus as 'published') || 'published',
            }).catch(() => {});
          }
        }

        if (updatedOrder) {
          const localOrds = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.ORDERS);
          if (localOrds.length > 0) {
            const idx = localOrds.findIndex(
              (o) => String(o.order_code || '').toUpperCase() === updatedOrder.order_code.toUpperCase(),
            );
            if (idx >= 0) {
              localOrds[idx] = {
                ...localOrds[idx],
                status: updatedOrder.status,
                payment_status: updatedOrder.payment_status,
              };
              writeLocalArray(STORAGE_KEYS.ORDERS, localOrds);
            }
          }
          if (cloudUser) {
            saveShopOrder({
              id: updatedOrder.id,
              order_code: updatedOrder.order_code,
              order_date: updatedOrder.order_date,
              customer: updatedOrder.customer,
              sku: updatedOrder.sku,
              product_name: updatedOrder.product_name,
              quantity: updatedOrder.quantity,
              unit_price: Math.round(updatedOrder.total_amount / Math.max(1, updatedOrder.quantity)),
              total_amount: updatedOrder.total_amount,
              status: updatedOrder.status as 'confirmed',
              payment_status: (updatedOrder.payment_status as 'paid') || 'unpaid',
            }).catch(() => {});
          }
        }

        if (createdFinance) {
          const localFin = readLocalArray<Record<string, unknown>>(STORAGE_KEYS.FINANCE);
          writeLocalArray(STORAGE_KEYS.FINANCE, [createdFinance, ...localFin]);
          if (cloudUser) {
            saveShopFinance(createdFinance).catch(() => {});
          }
        }

        if (cloudUser) {
          appendSystemLog(
            'info',
            'AIWorkforce',
            json.appliedSummary || `Đã duyệt lệnh: ${proposal.title}`,
          ).catch(() => {});
        }
        broadcastRealtimeSync('ai_workforce', proposal.actionType);
        showToast(json.appliedSummary || `Đã duyệt & đồng bộ sang SMART SHOP: ${proposal.title}`);
      } else {
        showToast(`Đã từ chối đề xuất: ${proposal.title}`);
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Lỗi phê duyệt đề xuất.');
    } finally {
      setReviewingProposalId(null);
    }
  };

  const handleAddCustomerTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketName.trim() || !ticketMessage.trim()) return;
    const newTicket: CustomerTicketInput = {
      id: `ticket_${Date.now()}`,
      customerName: ticketName.trim(),
      orderCode: ticketOrderCode.trim() || undefined,
      channel: ticketChannel,
      message: ticketMessage.trim(),
      receivedAt: new Date().toISOString(),
    };
    const nextInbox = [newTicket, ...wfState.customerInbox].slice(0, 30);
    const nextState = {...wfState, customerInbox: nextInbox};
    setWfState(nextState);
    setTicketName('');
    setTicketOrderCode('');
    setTicketMessage('');
    try {
      await fetch('/api/workforce/state', {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({state: nextState}),
      });
      showToast('Đã thêm tin nhắn khách hàng vào hộp thư xử lý của AI CSKH.');
    } catch {
      // Non-fatal local state updated
    }
  };

  const handleRemoveCustomerTicket = async (ticketId: string) => {
    const nextInbox = wfState.customerInbox.filter((t) => t.id !== ticketId);
    const nextState = {...wfState, customerInbox: nextInbox};
    setWfState(nextState);
    try {
      await fetch('/api/workforce/state', {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({state: nextState}),
      });
    } catch {
      // Non-fatal
    }
  };

  const updateProposalDraft = (proposalId: string, patch: Partial<ProposalMutationPayload>) => {
    const original = wfState.proposals.find((p) => p.id === proposalId)?.mutationPayload || {};
    setProposalDraftEdits((prev) => ({
      ...prev,
      [proposalId]: {
        ...original,
        ...(prev[proposalId] || {}),
        ...patch,
      },
    }));
  };

  // Computed live KPIs from merged shop & storefront state
  const metrics = useMemo(() => {
    const products = liveSnapshot.products;
    const orders = liveSnapshot.orders;
    const finance = liveSnapshot.finance;

    const totalStock = products.reduce((s, p) => s + Number(p.stock || 0), 0);
    const lowStockSkus = products.filter((p) => Number(p.stock || 0) <= Number(p.min_stock || 0));
    const pendingOrders = orders.filter((o) =>
      ['new', 'confirmed', 'processing', 'packing', 'return_requested', 'refund_pending'].includes(
        String(o.status || '').toLowerCase(),
      ),
    );
    const grossOrderRevenue = orders
      .filter((o) => !['cancelled', 'rejected', 'returned', 'refunded'].includes(String(o.status || '').toLowerCase()))
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const income = finance.filter((f) => f.type === 'INCOME').reduce((s, f) => s + Number(f.amount || 0), 0);
    const expense = finance.filter((f) => f.type === 'EXPENSE').reduce((s, f) => s + Number(f.amount || 0), 0);

    const pendingProposals = wfState.proposals.filter((p) => p.status === 'pending');
    const approvedProposals = wfState.proposals.filter((p) => p.status === 'approved');
    const spawnedAgents = wfState.agents.filter((a) => a.isSpawned);

    return {
      skuCount: products.length,
      totalStock,
      lowStockCount: lowStockSkus.length,
      totalOrders: orders.length,
      pendingOrdersCount: pendingOrders.length,
      grossOrderRevenue,
      income,
      expense,
      netCashflow: income - expense,
      pendingApprovalCount: pendingProposals.length,
      approvedCount: approvedProposals.length,
      spawnedCount: spawnedAgents.length,
    };
  }, [liveSnapshot, wfState.agents, wfState.proposals]);

  const chiefAgent = useMemo(
    () => wfState.agents.find((a) => a.department === 'chief_orchestrator' && a.isCore) || wfState.agents[0],
    [wfState.agents],
  );
  const coreDepartmentAgents = useMemo(
    () => wfState.agents.filter((a) => a.isCore && a.department !== 'chief_orchestrator'),
    [wfState.agents],
  );
  const spawnedSubAgents = useMemo(
    () => wfState.agents.filter((a) => !a.isCore || a.isSpawned),
    [wfState.agents],
  );
  const selectedAgent = useMemo(
    () => wfState.agents.find((a) => a.id === selectedAgentId) || chiefAgent,
    [wfState.agents, selectedAgentId, chiefAgent],
  );

  const filteredProposals = useMemo(
    () => wfState.proposals.filter((p) => p.status === approvalFilter),
    [wfState.proposals, approvalFilter],
  );

  const filteredAgentChats = useMemo(
    () => wfState.agentChats.filter((m) => m.agentId === selectedAgent?.id),
    [wfState.agentChats, selectedAgent?.id],
  );

  const buildReportMarkdown = () => {
    const eb = wfState.executiveBriefing;
    const lines = [
      `# BÁO CÁO ĐIỀU HÀNH AI WORKFORCE — THE DAIKY MIX`,
      `Cập nhật: ${formatDateTimeShort(eb?.generatedAt || liveSnapshot.syncedAt)}`,
      '',
      `## 1. Tóm tắt điều hành`,
      eb ? eb.headline : 'Chưa chạy chu kỳ phân tích AI. Bấm "Chạy Chu kỳ AI" để tạo báo cáo mới nhất.',
      '',
      `- Doanh thu & Storefront: ${eb?.revenueSummary || formatVnd(metrics.grossOrderRevenue)}`,
      `- Kho & Tồn cảnh báo: ${eb?.inventoryAlerts || `${metrics.lowStockCount} SKU dưới min_stock`}`,
      `- Tài chính & Biên lãi: ${eb?.profitHealth || `Thu ${formatVnd(metrics.income)} / Chi ${formatVnd(metrics.expense)}`}`,
      `- CSKH & Đổi trả: ${eb?.cskhSummary || `${wfState.customerInbox.length} tin nhắn trong hộp thư`}`,
      `- Góc Content & Marketing: ${eb?.marketingAngle || '—'}`,
      '',
      `## 2. Hành động ưu tiên 24h`,
      ...(eb?.next24hActions || []).map((act, i) => `${i + 1}. ${act}`),
      '',
      `## 3. Bảng SKU thực tế`,
      `| SKU | Tồn | Min | Giá vốn | Giá bán | Biên gộp |`,
      `|---|---:|---:|---:|---:|---:|`,
      ...liveSnapshot.products.map((p) => {
        const margin = p.selling_price > 0 ? Math.round(((p.selling_price - p.cost_price) / p.selling_price) * 1000) / 10 : 0;
        return `| ${p.sku} | ${p.stock} | ${p.min_stock} | ${formatVnd(p.cost_price)} | ${formatVnd(p.selling_price)} | ${margin}% |`;
      }),
    ];
    return lines.join('\n');
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildReportMarkdown());
      showToast('Đã sao chép Báo cáo Điều hành (Markdown).');
    } catch {
      setErrorBanner('Không sao chép được vào clipboard trình duyệt.');
    }
  };

  const handleDownloadReport = () => {
    const content = buildReportMarkdown();
    const blob = new Blob([content], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `THE_DAIKY_MIX_AI_Workforce_Report_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{key: ViewKey; label: string; icon: React.ComponentType<{className?: string}>; count?: number}> = [
    {key: 'command', label: 'Điều phối & Sơ đồ AI', icon: GitBranch},
    {key: 'approvals', label: 'Hàng đợi Duyệt lệnh', icon: ClipboardCheck, count: metrics.pendingApprovalCount},
    {key: 'inbox_chat', label: 'Tin nhắn CSKH & Chỉ thị', icon: MessageSquare, count: wfState.customerInbox.length},
    {key: 'briefing', label: 'Báo cáo Điều hành P&L', icon: FileText},
  ];

  const pageTitleMap: Record<ViewKey, string> = {
    command: 'Điều phối Đội ngũ AI & Nhật ký Tương tác',
    approvals: 'Hàng đợi Duyệt lệnh (Human-in-the-Loop)',
    inbox_chat: 'Hộp thư Khách hàng & Giao việc 1-1 cho AI',
    briefing: 'Báo cáo Tài chính, Tồn kho & Kế hoạch 24h',
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex font-sans">
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-[#0F172A]/40 lg:hidden"
        />
      )}

      {/* Left Sidebar (260px desktop, drawer mobile) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[264px] shrink-0 bg-[#FFFFFF] border-r border-[#0F172A]/12 flex flex-col p-4 transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#0F172A]/10">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A24A]">
              THE DAIKY MIX
            </div>
            <div className="text-base font-bold text-[#0F172A] truncate">
              AI Workforce Center
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#0F172A]/70 hover:bg-[#0F172A]/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="mt-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveView(item.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'text-[#0F172A]/75 hover:bg-[#0F172A]/5 hover:text-[#0F172A]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold ${
                      active ? 'text-[#C8A24A]' : 'text-[#D97706]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-5 pt-4 border-t border-[#0F172A]/10 space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A]/50 px-1 pb-1">
            Kết nối hệ thống thật
          </div>
          <a
            href={getShopPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A]/[0.04] hover:bg-[#0F172A]/[0.08] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-[#0F172A]" />
              <span className="truncate">SMART SHOP (Quản lý)</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href={getStorefrontPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A]/[0.04] hover:bg-[#0F172A]/[0.08] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Store className="w-3.5 h-3.5 shrink-0 text-[#C8A24A]" />
              <span className="truncate">Website Storefront</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href={getStudioPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A]/[0.04] hover:bg-[#0F172A]/[0.08] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Rocket className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/75" />
              <span className="truncate">Web Dự án & Video SKU</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>

          <a
            href={getGrowthOsPageUrl()}
            target={inGas ? '_top' : undefined}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#0F172A]/[0.04] hover:bg-[#0F172A]/[0.08] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Compass className="w-3.5 h-3.5 shrink-0 text-teal-700" />
              <span className="truncate">Brand & Growth OS</span>
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[#0F172A]/55" />
          </a>
        </div>

        <div className="mt-auto pt-4 border-t border-[#0F172A]/10 space-y-2">
          <div className="text-[11px] text-[#0F172A]/65 leading-relaxed">
            Chế độ: <span className="font-semibold text-[#0F172A]">AI tự chạy & đề xuất · Chủ shop duyệt lệnh</span>
          </div>

          {!inGas && (
            <button
              type="button"
              onClick={async () => {
                try {
                  if (cloudUser) {
                    await cloudSignOut();
                    showToast('Đã ngắt đồng bộ tài khoản Google Cloud.');
                  } else {
                    await cloudSignIn();
                    showToast('Đã kết nối đồng bộ Firebase Cloud với Shop Manager.');
                  }
                } catch (err) {
                  setErrorBanner(err instanceof Error ? err.message : 'Lỗi đăng nhập Google.');
                }
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#0F172A]/15 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                {cloudUser ? (
                  <Cloud className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 text-[#0F172A]/55 shrink-0" />
                )}
                <span className="truncate">{cloudUser ? cloudUser.email : 'Kết nối Cloud Sync'}</span>
              </span>
              {cloudUser ? <LogOut className="w-3.5 h-3.5 shrink-0" /> : <LogIn className="w-3.5 h-3.5 shrink-0" />}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Single Row 3-Zone Header */}
        <header className="sticky top-0 z-20 bg-[#FFFFFF]/95 backdrop-blur-xs border-b border-[#0F172A]/12 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-[#0F172A]/15 text-[#0F172A]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-[#0F172A] truncate">
                {pageTitleMap[activeView]}
              </h1>
              <div className="text-[11px] text-[#0F172A]/55 font-mono tabular-nums truncate">
                Đồng bộ dữ liệu thật: {formatDateTimeShort(liveSnapshot.syncedAt)} · Chu kỳ gần nhất: {formatDateTimeShort(wfState.lastCycleAt)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchWorkforceState(false)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/15 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Làm mới Shop
            </button>

            <button
              type="button"
              disabled={isRunningCycle}
              onClick={() => handleRunCycle()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isRunningCycle ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#C8A24A]" />
                  Đang điều phối AI...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#C8A24A]" />
                  Chạy Chu kỳ AI
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 space-y-5 max-w-[1440px] w-full mx-auto">
          {errorBanner && (
            <div className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626]" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-[#991B1B]/70 hover:text-[#991B1B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 4 Live Shop & Workforce KPIs (Tabular Numerals, Zero Decorative Dots) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            <div className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4">
              <div className="text-xs font-medium text-[#0F172A]/60">Tồn kho SMART SHOP</div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                  {metrics.totalStock} <span className="text-sm font-normal text-[#0F172A]/55">bộ</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    metrics.lowStockCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
                  }`}
                >
                  {metrics.lowStockCount > 0
                    ? `${metrics.lowStockCount} SKU dưới min`
                    : `${metrics.skuCount} SKU an toàn`}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#0F172A]/55 font-mono tabular-nums">
                Storefront views: {liveSnapshot.analytics.pageViews} · Giỏ hàng: {liveSnapshot.analytics.addToCartCount}
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4">
              <div className="text-xs font-medium text-[#0F172A]/60">Đơn hàng Live (Web & Shop)</div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                  {metrics.totalOrders} <span className="text-sm font-normal text-[#0F172A]/55">đơn</span>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    metrics.pendingOrdersCount > 0 ? 'text-[#D97706]' : 'text-[#16A34A]'
                  }`}
                >
                  {metrics.pendingOrdersCount} chờ xử lý
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#0F172A]/55 font-mono tabular-nums">
                Giá trị đơn hợp lệ: {formatVnd(metrics.grossOrderRevenue)}
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4">
              <div className="text-xs font-medium text-[#0F172A]/60">Dòng tiền Thu / Chi thực tế</div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div
                  className={`text-2xl font-bold font-mono tabular-nums ${
                    metrics.netCashflow >= 0 ? 'text-[#0F172A]' : 'text-[#DC2626]'
                  }`}
                >
                  {formatVnd(metrics.netCashflow)}
                </div>
                <span className="text-xs font-semibold text-[#0F172A]/65">Ròng ghi nhận</span>
              </div>
              <div className="mt-1 text-[11px] text-[#0F172A]/55 font-mono tabular-nums">
                Thu: {formatVnd(metrics.income)} · Chi: {formatVnd(metrics.expense)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveView('approvals')}
              className="text-left bg-[#FFFFFF] border border-[#0F172A]/12 hover:border-[#0F172A] rounded-xl p-4 transition-colors"
            >
              <div className="text-xs font-medium text-[#0F172A]/60">Hàng đợi Chủ shop Phê duyệt</div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
                  {metrics.pendingApprovalCount} <span className="text-sm font-normal text-[#0F172A]/55">lệnh chờ</span>
                </div>
                <span className="text-xs font-semibold text-[#C8A24A] inline-flex items-center gap-1">
                  Xem & Duyệt <ArrowRight className="w-3 h-3" />
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#0F172A]/55 font-mono tabular-nums">
                Đã duyệt: {metrics.approvedCount} · Sub-Agent kích hoạt: {metrics.spawnedCount}
              </div>
            </button>
          </section>

          {/* ============================================================== */}
          {/* VIEW 1: COMMAND CENTER (ORG GRAPH + SUB-AGENTS + EVENT LOGS)   */}
          {/* ============================================================== */}
          {activeView === 'command' && (
            <div className="space-y-5">
              {/* Executive Directive Console */}
              <section className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Giao chỉ thị cho Giám đốc AI Điều phối
                    </h2>
                    <p className="text-xs text-[#0F172A]/60">
                      Khi bấm chạy chu kỳ, 5 phòng ban AI sẽ đọc dữ liệu thật từ SMART SHOP & Storefront, tự phối hợp, tạo Sub-Agent nếu phát hiện biến động và gửi đề xuất về hàng đợi duyệt.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={directiveInput}
                    onChange={(e) => setDirectiveInput(e.target.value)}
                    placeholder="Nhập chỉ thị điều hành cho Giám đốc AI..."
                    className="flex-1 rounded-lg border border-[#0F172A]/20 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="button"
                    disabled={isRunningCycle}
                    onClick={() => handleRunCycle()}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] text-sm font-semibold text-[#FFFFFF] hover:bg-[#1E293B] disabled:opacity-60 transition-colors whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 text-[#C8A24A]" />
                    {isRunningCycle ? 'AI đang xử lý...' : 'Điều phối ngay'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {EXECUTIVE_DIRECTIVE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setDirectiveInput(preset.directive)}
                      className="px-2.5 py-1.5 rounded-md border border-[#0F172A]/15 bg-[#F8FAFC] hover:border-[#0F172A] text-xs font-medium text-[#0F172A] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Hierarchical AI Organization Structure */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Cấu trúc Đội ngũ AI Vận hành Shop ({wfState.agents.length} Agents hoạt động)
                  </h2>
                  <span className="text-xs text-[#0F172A]/55">
                    Chọn bất kỳ Agent nào để trao đổi trực tiếp 1-1
                  </span>
                </div>

                {/* Tier 1: Chief Orchestrator */}
                {chiefAgent && (
                  <div className="bg-[#0F172A] text-[#FFFFFF] rounded-xl p-4 sm:p-5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A24A]">
                          Tầng 1 · Điều phối Trung tâm · {DEPARTMENT_LABELS[chiefAgent.department]}
                        </div>
                        <div className="text-base font-bold flex items-center gap-2">
                          <Bot className="w-4 h-4 text-[#C8A24A] shrink-0" />
                          <span>{chiefAgent.name}</span>
                        </div>
                        <div className="text-xs text-[#FFFFFF]/75">{chiefAgent.roleTitle}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAgentId(chiefAgent.id);
                            setActiveView('inbox_chat');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
                        >
                          Giao việc 1-1
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#FFFFFF]/12 text-xs text-[#FFFFFF]/85 flex flex-wrap items-center justify-between gap-2">
                      <span>Nhiệm vụ hiện tại: {chiefAgent.currentTask}</span>
                      <span className="font-mono tabular-nums text-[#FFFFFF]/60">
                        KPI: {chiefAgent.kpiFocus} · Chu kỳ đã chạy: {chiefAgent.completedTasksCount}
                      </span>
                    </div>
                  </div>
                )}

                {/* Tier 2: 4 Specialist Departments */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
                  {coreDepartmentAgents.map((agent) => {
                    const st = AGENT_STATUS_TEXT[agent.status];
                    const childSubAgents = spawnedSubAgents.filter((s) => s.department === agent.department);
                    const deptPending = wfState.proposals.filter(
                      (p) => p.department === agent.department && p.status === 'pending',
                    ).length;

                    return (
                      <div
                        key={agent.id}
                        className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#0F172A]/60 truncate">
                              {DEPARTMENT_LABELS[agent.department]}
                            </span>
                            <span className={`shrink-0 ${st.cls}`}>{st.text}</span>
                          </div>

                          <div>
                            <div className="text-sm font-bold text-[#0F172A]">{agent.name}</div>
                            <div className="text-xs text-[#0F172A]/65">{agent.roleTitle}</div>
                          </div>

                          <div className="text-xs text-[#0F172A]/85 leading-relaxed pt-1 border-t border-[#0F172A]/8">
                            {agent.currentTask}
                          </div>

                          {childSubAgents.length > 0 && (
                            <div className="pt-2 space-y-2 border-t border-dashed border-[#0F172A]/15">
                              {childSubAgents.map((sub) => (
                                <div key={sub.id} className="bg-[#F8FAFC] rounded-lg p-2.5 space-y-1">
                                  <div className="flex items-center justify-between gap-1 text-[11px]">
                                    <span className="font-semibold text-[#16A34A] truncate">
                                      Sub-Agent chuyên biệt
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedAgentId(sub.id);
                                        setActiveView('inbox_chat');
                                      }}
                                      className="text-[#0F172A] font-semibold hover:underline shrink-0"
                                    >
                                      Hỏi trực tiếp
                                    </button>
                                  </div>
                                  <div className="text-xs font-bold text-[#0F172A]">{sub.name}</div>
                                  {sub.spawnReason && (
                                    <div className="text-[11px] text-[#0F172A]/65">Lý do tạo: {sub.spawnReason}</div>
                                  )}
                                  <div className="text-[11px] text-[#0F172A]/80">{sub.currentTask}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-[#0F172A]/8 flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAgentId(agent.id);
                              setActiveView('inbox_chat');
                            }}
                            className="font-semibold text-[#0F172A] hover:underline"
                          >
                            Trao đổi 1-1
                          </button>
                          {deptPending > 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setApprovalFilter('pending');
                                setActiveView('approvals');
                              }}
                              className="font-semibold text-[#D97706] hover:underline font-mono tabular-nums"
                            >
                              {deptPending} đề xuất chờ duyệt
                            </button>
                          ) : (
                            <span className="text-[#0F172A]/45 font-mono tabular-nums">
                              {agent.kpiFocus.split('·')[0]}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Inter-Agent Coordination Event Logs + Top Pending Queue Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#0F172A]" />
                      Nhật ký Điều phối & Phối hợp giữa các AI Agent
                    </h2>
                    <span className="text-xs text-[#0F172A]/55 font-mono tabular-nums">
                      {wfState.eventLogs.length} sự kiện
                    </span>
                  </div>

                  {isLoadingState ? (
                    <div className="py-8 text-center text-xs text-[#0F172A]/60">Đang tải nhật ký...</div>
                  ) : wfState.eventLogs.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#0F172A]/60">Chưa có nhật ký điều phối.</div>
                  ) : (
                    <div className="divide-y divide-[#0F172A]/10 max-h-[440px] overflow-y-auto pr-1">
                      {wfState.eventLogs.slice(0, 30).map((log) => (
                        <div key={log.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0F172A]/60">
                            <span className="font-semibold text-[#0F172A]">
                              {EVENT_TYPE_LABELS[log.eventType]} · {log.fromAgentName}
                              {log.toAgentName ? ` → ${log.toAgentName}` : ''}
                            </span>
                            <span className="font-mono tabular-nums">{formatTimeShort(log.timestamp)}</span>
                          </div>
                          <div className="text-xs font-semibold text-[#0F172A]">{log.summary}</div>
                          <div className="text-xs text-[#0F172A]/75 leading-relaxed">{log.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#C8A24A]" />
                      Đề xuất Chờ Chủ shop Duyệt ({metrics.pendingApprovalCount})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalFilter('pending');
                        setActiveView('approvals');
                      }}
                      className="text-xs font-semibold text-[#0F172A] hover:underline"
                    >
                      Mở hàng đợi đầy đủ
                    </button>
                  </div>

                  {metrics.pendingApprovalCount === 0 ? (
                    <div className="py-8 text-center text-xs text-[#0F172A]/60">
                      Hiện chưa có lệnh chờ duyệt. Bấm <span className="font-semibold text-[#0F172A]">Chạy Chu kỳ AI</span> để các phòng ban đề xuất hành động mới.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {wfState.proposals
                        .filter((p) => p.status === 'pending')
                        .slice(0, 4)
                        .map((prop) => (
                          <div
                            key={prop.id}
                            className="rounded-lg border border-[#0F172A]/12 bg-[#F8FAFC] p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-[#0F172A]/60">
                              <span>
                                {DEPARTMENT_LABELS[prop.department]} · {prop.createdByAgentName}
                              </span>
                              <span className={RISK_LABEL[prop.riskLevel].cls}>
                                {RISK_LABEL[prop.riskLevel].text}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-[#0F172A]">{prop.title}</div>
                            <div className="text-xs text-[#0F172A]/75 line-clamp-2">{prop.rationale}</div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-[11px] font-medium text-[#0F172A]/70">{prop.impactEstimate}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={reviewingProposalId === prop.id}
                                  onClick={() => handleReviewProposal(prop, 'reject')}
                                  className="px-2.5 py-1 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[11px] font-semibold text-[#0F172A] hover:border-[#DC2626] hover:text-[#DC2626]"
                                >
                                  Từ chối
                                </button>
                                <button
                                  type="button"
                                  disabled={reviewingProposalId === prop.id}
                                  onClick={() => handleReviewProposal(prop, 'approve')}
                                  className="px-2.5 py-1 rounded-md bg-[#0F172A] text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#16A34A]"
                                >
                                  Duyệt ngay
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: HUMAN APPROVAL QUEUE (EDITABLE PAYLOADS + EXECUTE)     */}
          {/* ============================================================== */}
          {activeView === 'approvals' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2">
                  {(
                    [
                      {key: 'pending', label: `Chờ duyệt (${wfState.proposals.filter((p) => p.status === 'pending').length})`},
                      {key: 'approved', label: `Đã duyệt & Thực thi (${wfState.proposals.filter((p) => p.status === 'approved').length})`},
                      {key: 'rejected', label: `Đã từ chối (${wfState.proposals.filter((p) => p.status === 'rejected').length})`},
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setApprovalFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        approvalFilter === tab.key
                          ? 'bg-[#0F172A] text-[#FFFFFF]'
                          : 'bg-[#F8FAFC] text-[#0F172A]/70 hover:text-[#0F172A]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-[#0F172A]/60">
                  Mọi thay đổi chỉ ghi vào SMART SHOP & Storefront sau khi Chủ shop bấm Duyệt
                </span>
              </div>

              {filteredProposals.length === 0 ? (
                <div className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl py-12 px-6 text-center space-y-2">
                  <div className="text-sm font-semibold text-[#0F172A]">
                    Không có đề xuất nào trong mục này
                  </div>
                  <p className="text-xs text-[#0F172A]/60">
                    Bấm <span className="font-semibold text-[#0F172A]">Chạy Chu kỳ AI</span> để đội ngũ 5 phòng ban phân tích dữ liệu shop và tạo đề xuất mới.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {filteredProposals.map((prop) => {
                    const draft = proposalDraftEdits[prop.id] || prop.mutationPayload;
                    const isPending = prop.status === 'pending';

                    return (
                      <div
                        key={prop.id}
                        className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="text-xs text-[#0F172A]/60">
                              {PROPOSAL_TYPE_LABELS[prop.actionType] || prop.actionType} ·{' '}
                              {DEPARTMENT_LABELS[prop.department]} · {prop.createdByAgentName} ·{' '}
                              <span className={RISK_LABEL[prop.riskLevel].cls}>
                                {RISK_LABEL[prop.riskLevel].text}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-[#0F172A]">{prop.title}</h3>
                          </div>

                          <div className="text-xs font-mono tabular-nums text-[#0F172A]/55 shrink-0">
                            {formatDateTimeShort(prop.createdAt)}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                          <div className="lg:col-span-6 space-y-2">
                            <div>
                              <span className="font-semibold text-[#0F172A]">Cơ sở phân tích: </span>
                              <span className="text-[#0F172A]/80 leading-relaxed">{prop.rationale}</span>
                            </div>
                            <div>
                              <span className="font-semibold text-[#0F172A]">Tác động dự kiến: </span>
                              <span className="text-[#16A34A] font-semibold">{prop.impactEstimate}</span>
                            </div>
                          </div>

                          {/* Editable Action Parameters */}
                          <div className="lg:col-span-6 bg-[#F8FAFC] rounded-lg border border-[#0F172A]/10 p-3.5 space-y-2.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F172A]/55">
                              Thông số thực thi {isPending ? '(Chủ shop có thể chỉnh trước khi duyệt)' : '(Đã chốt)'}
                            </div>

                            {prop.actionType === 'UPDATE_PRODUCT_PRICE' && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div>
                                  <div className="text-[11px] text-[#0F172A]/60">Mã SKU</div>
                                  <div className="font-mono font-semibold text-[#0F172A] mt-0.5">{draft.sku}</div>
                                </div>
                                <div>
                                  <div className="text-[11px] text-[#0F172A]/60">Giá hiện tại</div>
                                  <div className="font-mono tabular-nums text-[#0F172A]/75 mt-0.5">
                                    {formatVnd(draft.oldSellingPrice)}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#0F172A]/60">Giá bán mới (VNĐ)</label>
                                  <input
                                    type="number"
                                    disabled={!isPending}
                                    value={Number(draft.newSellingPrice || 0)}
                                    onChange={(e) =>
                                      updateProposalDraft(prop.id, {newSellingPrice: Number(e.target.value)})
                                    }
                                    className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 font-mono tabular-nums text-xs font-semibold text-[#0F172A]"
                                  />
                                </div>
                              </div>
                            )}

                            {prop.actionType === 'RESTOCK_PURCHASE_EXPENSE' && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div>
                                  <div className="text-[11px] text-[#0F172A]/60">SKU · NCC</div>
                                  <div className="font-semibold text-[#0F172A] mt-0.5 truncate">
                                    {draft.sku} · {draft.supplier || 'NCC'}
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#0F172A]/60">Số lượng nhập thêm</label>
                                  <input
                                    type="number"
                                    disabled={!isPending}
                                    value={Number(draft.addQty || 0)}
                                    onChange={(e) => {
                                      const qty = Math.max(1, Number(e.target.value || 1));
                                      const uc = Number(draft.unitCostVnd || 0);
                                      updateProposalDraft(prop.id, {
                                        addQty: qty,
                                        totalExpenseVnd: qty * uc,
                                      });
                                    }}
                                    className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 font-mono tabular-nums text-xs font-semibold text-[#0F172A]"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#0F172A]/60">Tổng tiền chi (VNĐ)</label>
                                  <input
                                    type="number"
                                    disabled={!isPending}
                                    value={Number(draft.totalExpenseVnd || 0)}
                                    onChange={(e) =>
                                      updateProposalDraft(prop.id, {totalExpenseVnd: Number(e.target.value)})
                                    }
                                    className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 font-mono tabular-nums text-xs font-semibold text-[#0F172A]"
                                  />
                                </div>
                              </div>
                            )}

                            {prop.actionType === 'UPDATE_ORDER_STATUS' && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div>
                                  <div className="text-[11px] text-[#0F172A]/60">Mã đơn</div>
                                  <div className="font-mono font-semibold text-[#0F172A] mt-0.5">{draft.orderCode}</div>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#0F172A]/60">Trạng thái mới</label>
                                  <select
                                    disabled={!isPending}
                                    value={String(draft.nextStatus || 'confirmed')}
                                    onChange={(e) => updateProposalDraft(prop.id, {nextStatus: e.target.value})}
                                    className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 text-xs font-semibold text-[#0F172A]"
                                  >
                                    <option value="confirmed">Đã xác nhận</option>
                                    <option value="packing">Đóng gói</option>
                                    <option value="shipped">Đã bàn giao ship</option>
                                    <option value="completed">Hoàn thành</option>
                                    <option value="returned">Hoàn trả</option>
                                    <option value="cancelled">Đã hủy</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="block text-[11px] text-[#0F172A]/60">Thanh toán</label>
                                  <select
                                    disabled={!isPending}
                                    value={String(draft.nextPaymentStatus || '')}
                                    onChange={(e) =>
                                      updateProposalDraft(prop.id, {
                                        nextPaymentStatus: (e.target.value || undefined) as ProposalMutationPayload['nextPaymentStatus'],
                                      })
                                    }
                                    className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 text-xs font-semibold text-[#0F172A]"
                                  >
                                    <option value="">Giữ nguyên</option>
                                    <option value="paid">Đã thu tiền</option>
                                    <option value="pending_verification">Chờ đối soát CK</option>
                                    <option value="unpaid">Chưa thu</option>
                                    <option value="refunded">Đã hoàn tiền</option>
                                  </select>
                                </div>
                              </div>
                            )}

                            {prop.actionType === 'CUSTOMER_CARE_RESOLUTION' && (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-[#0F172A]">
                                    Khách: {draft.customerLabel || 'Khách hàng'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] text-[#0F172A]/60">Hỗ trợ/Bồi hoàn (đ):</span>
                                    <input
                                      type="number"
                                      disabled={!isPending}
                                      value={Number(draft.compensationVnd || 0)}
                                      onChange={(e) =>
                                        updateProposalDraft(prop.id, {compensationVnd: Number(e.target.value)})
                                      }
                                      className="w-28 rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 font-mono tabular-nums text-xs font-semibold text-[#0F172A]"
                                    />
                                  </div>
                                </div>
                                <textarea
                                  rows={2}
                                  disabled={!isPending}
                                  value={String(draft.replyDraft || '')}
                                  onChange={(e) => updateProposalDraft(prop.id, {replyDraft: e.target.value})}
                                  className="w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] p-2 text-xs text-[#0F172A]"
                                />
                              </div>
                            )}

                            {prop.actionType === 'MARKETING_CAMPAIGN_ACTION' && (
                              <div className="space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <div className="text-[11px] text-[#0F172A]/60">Kênh · SKU</div>
                                    <div className="font-semibold text-[#0F172A] mt-0.5">
                                      {draft.channel || 'TikTok'} · {draft.sku || 'Toàn shop'}
                                    </div>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-[#0F172A]/60">Ngân sách dự kiến (VNĐ)</label>
                                    <input
                                      type="number"
                                      disabled={!isPending}
                                      value={Number(draft.budgetVnd || 0)}
                                      onChange={(e) =>
                                        updateProposalDraft(prop.id, {budgetVnd: Number(e.target.value)})
                                      }
                                      className="mt-0.5 w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2 py-1 font-mono tabular-nums text-xs font-semibold text-[#0F172A]"
                                    />
                                  </div>
                                </div>
                                {draft.adCopy && (
                                  <div className="text-xs text-[#0F172A]/80 bg-[#FFFFFF] rounded border border-[#0F172A]/10 p-2">
                                    {draft.adCopy}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {isPending ? (
                          <div className="pt-3 border-t border-[#0F172A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <input
                              type="text"
                              value={proposalHumanNotes[prop.id] || ''}
                              onChange={(e) =>
                                setProposalHumanNotes((prev) => ({...prev, [prop.id]: e.target.value}))
                              }
                              placeholder="Ghi chú phê duyệt của Chủ shop (không bắt buộc)..."
                              className="flex-1 rounded-lg border border-[#0F172A]/15 bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#0F172A]"
                            />
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={reviewingProposalId === prop.id}
                                onClick={() => handleReviewProposal(prop, 'reject')}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Từ chối
                              </button>
                              <button
                                type="button"
                                disabled={reviewingProposalId === prop.id}
                                onClick={() => handleReviewProposal(prop, 'approve')}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#16A34A] transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#C8A24A]" />
                                {reviewingProposalId === prop.id ? 'Đang thực thi...' : 'Duyệt & Thực thi ngay'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="pt-2 border-t border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-semibold inline-flex items-center gap-1.5 ${
                                prop.status === 'approved' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                              }`}
                            >
                              {prop.status === 'approved' ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Đã phê duyệt & áp dụng vào hệ thống
                                </>
                              ) : (
                                <>
                                  <X className="w-3.5 h-3.5" /> Đã từ chối
                                </>
                              )}
                            </span>
                            <span className="text-[#0F172A]/60 font-mono tabular-nums">
                              {prop.reviewedBy || 'Chủ shop'} · {formatDateTimeShort(prop.reviewedAt)}
                              {prop.humanNote ? ` · ${prop.humanNote}` : ''}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: CUSTOMER INBOX + 1-ON-1 DIRECT AGENT DIALOGUE          */}
          {/* ============================================================== */}
          {activeView === 'inbox_chat' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Customer Ticket Intake */}
              <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                    <Inbox className="w-4 h-4 text-[#0F172A]" />
                    Hộp thư Khách hàng cần AI CSKH xử lý
                  </h2>
                  <p className="text-xs text-[#0F172A]/60 mt-0.5">
                    Nhập tin nhắn hoặc khiếu nại từ TikTok/Shopee/Zalo/Website để AI CSKH phân tích & soạn phương án trình duyệt.
                  </p>
                </div>

                <form onSubmit={handleAddCustomerTicket} className="space-y-2.5 bg-[#F8FAFC] p-3.5 rounded-lg border border-[#0F172A]/10">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={ticketName}
                      onChange={(e) => setTicketName(e.target.value)}
                      placeholder="Tên khách hàng *"
                      className="rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F172A]"
                    />
                    <select
                      value={ticketChannel}
                      onChange={(e) =>
                        setTicketChannel(e.target.value as 'TikTok' | 'Shopee' | 'Website' | 'Zalo')
                      }
                      className="rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F172A]"
                    >
                      <option value="TikTok">TikTok</option>
                      <option value="Shopee">Shopee</option>
                      <option value="Website">Website</option>
                      <option value="Zalo">Zalo</option>
                    </select>
                    <input
                      type="text"
                      value={ticketOrderCode}
                      onChange={(e) => setTicketOrderCode(e.target.value)}
                      placeholder="Mã đơn (nếu có)"
                      className="rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-mono text-[#0F172A]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Nội dung khách hỏi / yêu cầu đổi trả / khắc tên..."
                    className="w-full rounded border border-[#0F172A]/20 bg-[#FFFFFF] px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A] bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:bg-[#0F172A] hover:text-[#FFFFFF] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Thêm vào hộp thư
                    </button>
                    <button
                      type="button"
                      disabled={isRunningCycle}
                      onClick={() =>
                        handleRunCycle(
                          'Kiểm tra và xử lý toàn bộ tin nhắn khách hàng trong Hộp thư CSKH, soạn câu trả lời chuẩn THE DAIKY MIX và đề xuất xử lý đơn nếu liên quan.',
                        )
                      }
                      className="text-xs font-semibold text-[#0F172A] hover:underline"
                    >
                      Chạy AI CSKH ngay →
                    </button>
                  </div>
                </form>

                <div className="space-y-2.5 max-h-[360px] overflow-y-auto">
                  {wfState.customerInbox.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-lg border border-[#0F172A]/10 bg-[#FFFFFF] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#0F172A]/60">
                        <span className="font-semibold text-[#0F172A]">
                          {ticket.customerName} · {ticket.channel}
                          {ticket.orderCode ? ` · ${ticket.orderCode}` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomerTicket(ticket.id)}
                          aria-label="Xóa tin nhắn"
                          className="text-[#0F172A]/45 hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-xs text-[#0F172A]/85 leading-relaxed">{ticket.message}</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Direct 1-on-1 Dialogue with Any Agent */}
              <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#0F172A]/10">
                  <div>
                    <h2 className="text-sm font-bold text-[#0F172A]">
                      Trao đổi & Giao việc trực tiếp cho AI Agent
                    </h2>
                    <div className="text-xs text-[#0F172A]/60">
                      Agent đọc trực tiếp số liệu tồn kho, đơn hàng và thu chi mới nhất khi trả lời.
                    </div>
                  </div>
                  <select
                    value={selectedAgent?.id || ''}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="rounded-lg border border-[#0F172A]/20 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                  >
                    {wfState.agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({DEPARTMENT_LABELS[a.department]})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAgent && (
                  <div className="rounded-lg bg-[#F8FAFC] border border-[#0F172A]/10 p-3 text-xs space-y-1">
                    <div className="font-bold text-[#0F172A]">
                      {selectedAgent.name} — {selectedAgent.roleTitle}
                    </div>
                    <div className="text-[#0F172A]/75">{selectedAgent.mission}</div>
                  </div>
                )}

                <div className="flex-1 min-h-[260px] max-h-[380px] overflow-y-auto space-y-3 pr-1">
                  {filteredAgentChats.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#0F172A]/55">
                      Chưa có hội thoại với {selectedAgent?.name}. Hãy hỏi số liệu hoặc yêu cầu Agent lập một đề xuất hành động cụ thể.
                    </div>
                  ) : (
                    filteredAgentChats.map((msg) => (
                      <div
                        key={msg.id}
                        className={`rounded-xl p-3 text-xs space-y-1 ${
                          msg.sender === 'human'
                            ? 'bg-[#0F172A] text-[#FFFFFF] ml-8'
                            : 'bg-[#F8FAFC] border border-[#0F172A]/12 text-[#0F172A] mr-8'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] opacity-70">
                          <span className="font-semibold">
                            {msg.sender === 'human' ? 'Chủ shop' : msg.agentName}
                          </span>
                          <span className="font-mono tabular-nums">{formatTimeShort(msg.timestamp)}</span>
                        </div>
                        <div className="leading-relaxed whitespace-pre-wrap">{msg.text}</div>
                        {msg.suggestedFollowUp && msg.sender === 'agent' && (
                          <button
                            type="button"
                            onClick={() => setAskInput(msg.suggestedFollowUp || '')}
                            className="mt-1 text-[11px] font-semibold text-[#C8A24A] hover:underline text-left"
                          >
                            Gợi ý hỏi tiếp: {msg.suggestedFollowUp}
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAskAgent} className="flex gap-2 pt-2 border-t border-[#0F172A]/10">
                  <input
                    type="text"
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                    placeholder={`Nhắn cho ${selectedAgent?.name || 'AI Agent'} (VD: Lập đề xuất nhập thêm 15 bộ TDM-CUBE-10)...`}
                    className="flex-1 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                  <button
                    type="submit"
                    disabled={isAskingAgent || !askInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5 text-[#C8A24A]" />
                    {isAskingAgent ? 'Đang trả lời...' : 'Gửi lệnh'}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 4: EXECUTIVE BRIEFING + SKU HEALTH TABLE                  */}
          {/* ============================================================== */}
          {activeView === 'briefing' && (
            <div className="space-y-5">
              <section className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#0F172A]/10">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">
                      Báo cáo Điều hành Tự động — THE DAIKY MIX
                    </h2>
                    <div className="text-xs text-[#0F172A]/60 font-mono tabular-nums">
                      Tổng hợp từ chu kỳ: {formatDateTimeShort(wfState.executiveBriefing?.generatedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyReport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Sao chép Báo cáo
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF] hover:bg-[#1E293B]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#C8A24A]" />
                      Tải file .MD
                    </button>
                  </div>
                </div>

                {!wfState.executiveBriefing ? (
                  <div className="py-8 text-center text-xs text-[#0F172A]/60 space-y-2">
                    <div>Chưa có Báo cáo Điều hành từ AI Tài chính & Giám đốc Điều phối.</div>
                    <button
                      type="button"
                      onClick={() => handleRunCycle()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-xs font-semibold text-[#FFFFFF]"
                    >
                      <Play className="w-3.5 h-3.5 text-[#C8A24A]" /> Chạy Chu kỳ AI đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-lg bg-[#0F172A] text-[#FFFFFF] p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#C8A24A]">
                        Kết luận Điều hành
                      </div>
                      <div className="mt-1 text-sm font-semibold leading-relaxed">
                        {wfState.executiveBriefing.headline}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                      <div className="rounded-lg border border-[#0F172A]/10 bg-[#F8FAFC] p-3.5 space-y-1">
                        <div className="font-bold text-[#0F172A]">Doanh thu & Storefront</div>
                        <div className="text-[#0F172A]/80 leading-relaxed">
                          {wfState.executiveBriefing.revenueSummary}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#0F172A]/10 bg-[#F8FAFC] p-3.5 space-y-1">
                        <div className="font-bold text-[#0F172A]">Tồn kho & Cảnh báo nhập hàng</div>
                        <div className="text-[#0F172A]/80 leading-relaxed">
                          {wfState.executiveBriefing.inventoryAlerts}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#0F172A]/10 bg-[#F8FAFC] p-3.5 space-y-1">
                        <div className="font-bold text-[#0F172A]">Tài chính & Biên lợi nhuận</div>
                        <div className="text-[#0F172A]/80 leading-relaxed">
                          {wfState.executiveBriefing.profitHealth}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#0F172A]/10 bg-[#F8FAFC] p-3.5 space-y-1">
                        <div className="font-bold text-[#0F172A]">CSKH & Góc Content 24h</div>
                        <div className="text-[#0F172A]/80 leading-relaxed">
                          {wfState.executiveBriefing.cskhSummary} · {wfState.executiveBriefing.marketingAngle}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#0F172A]/10 p-3.5 space-y-2">
                      <div className="text-xs font-bold text-[#0F172A]">Kế hoạch hành động ưu tiên 24 giờ tới</div>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-[#0F172A]/85">
                        {wfState.executiveBriefing.next24hActions.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </section>

              {/* Real-time SKU Margin & Stock Health Table */}
              <section className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-xl overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-[#0F172A]/10 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Bảng Sức khỏe SKU & Biên lợi nhuận (Live từ SMART SHOP)
                  </h2>
                  <span className="text-xs text-[#0F172A]/55 font-mono tabular-nums">
                    {liveSnapshot.products.length} SKU
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#0F172A]/10 text-[#0F172A]/65">
                        <th className="py-2.5 px-4 font-semibold">SKU</th>
                        <th className="py-2.5 px-4 font-semibold">Sản phẩm</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Tồn khả dụng</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Min stock</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Giá vốn</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Giá bán</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Biên gộp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0F172A]/8">
                      {liveSnapshot.products.map((p) => {
                        const avail = Math.max(0, Number(p.stock || 0) - Number(p.reserved_stock || 0));
                        const low = avail <= Number(p.min_stock || 0);
                        const margin =
                          p.selling_price > 0
                            ? Math.round(((p.selling_price - p.cost_price) / p.selling_price) * 1000) / 10
                            : 0;
                        return (
                          <tr key={p.sku} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 px-4 font-mono font-semibold text-[#0F172A]">{p.sku}</td>
                            <td className="py-2.5 px-4 text-[#0F172A]">{p.name}</td>
                            <td
                              className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                                low ? 'text-[#D97706]' : 'text-[#0F172A]'
                              }`}
                            >
                              {avail}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#0F172A]/65">
                              {p.min_stock}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#0F172A]/75">
                              {formatVnd(p.cost_price)}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F172A]">
                              {formatVnd(p.selling_price)}
                            </td>
                            <td
                              className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                                margin >= 42 ? 'text-[#16A34A]' : 'text-[#D97706]'
                              }`}
                            >
                              {margin}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Bottom Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl bg-[#0F172A] text-[#FFFFFF] px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs font-medium max-w-md">
          <CheckCircle2 className="w-4 h-4 text-[#C8A24A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
