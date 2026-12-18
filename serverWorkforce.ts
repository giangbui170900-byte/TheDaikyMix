import fs from 'fs';
import path from 'path';
import type {GenerateContentResponse, GoogleGenAI} from '@google/genai';
import {
  createCoreAgents,
  createInitialWorkforceState,
} from './src/data/workforceDefaults';
import type {
  AiAgentNode,
  CustomerTicketInput,
  ExecutiveBriefing,
  ProposalActionType,
  ProposalMutationPayload,
  ShopLiveSnapshot,
  WorkforceDepartmentKey,
  WorkforceEventLog,
  WorkforceProposal,
  WorkforceState,
} from './src/types/workforce';

const VALID_DEPARTMENTS = new Set<WorkforceDepartmentKey>([
  'chief_orchestrator',
  'orders_inventory',
  'cskh_returns',
  'content_pricing_ads',
  'finance_reporting',
]);

const VALID_ACTION_TYPES = new Set<ProposalActionType>([
  'UPDATE_PRODUCT_PRICE',
  'RESTOCK_PURCHASE_EXPENSE',
  'UPDATE_ORDER_STATUS',
  'CUSTOMER_CARE_RESOLUTION',
  'MARKETING_CAMPAIGN_ACTION',
]);

export function readWorkforceStateFile(filePath: string): WorkforceState {
  try {
    if (!fs.existsSync(filePath)) {
      const init = createInitialWorkforceState();
      writeWorkforceStateFile(filePath, init);
      return init;
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<WorkforceState>;
    const seed = createInitialWorkforceState();
    const coreById = new Map(createCoreAgents().map((a) => [a.id, a]));
    const parsedAgents = Array.isArray(parsed.agents) && parsed.agents.length > 0 ? parsed.agents : seed.agents;
    const mergedAgents: AiAgentNode[] = [];
    const seenIds = new Set<string>();

    for (const a of parsedAgents) {
      if (!a?.id || seenIds.has(a.id)) continue;
      seenIds.add(a.id);
      const coreFallback = coreById.get(a.id);
      mergedAgents.push({
        ...(coreFallback || {}),
        ...a,
        department: VALID_DEPARTMENTS.has(a.department as WorkforceDepartmentKey)
          ? (a.department as WorkforceDepartmentKey)
          : coreFallback?.department || 'chief_orchestrator',
      });
    }
    for (const [id, core] of coreById.entries()) {
      if (!seenIds.has(id)) {
        mergedAgents.unshift(core);
      }
    }

    return {
      version: Number(parsed.version || 1),
      lastCycleAt: String(parsed.lastCycleAt || ''),
      lastCycleId: String(parsed.lastCycleId || ''),
      lastDirective: String(parsed.lastDirective || seed.lastDirective),
      agents: mergedAgents,
      eventLogs: Array.isArray(parsed.eventLogs) ? parsed.eventLogs : seed.eventLogs,
      proposals: Array.isArray(parsed.proposals) ? parsed.proposals : [],
      executiveBriefing: parsed.executiveBriefing || null,
      agentChats: Array.isArray(parsed.agentChats) ? parsed.agentChats : [],
      customerInbox:
        Array.isArray(parsed.customerInbox) && parsed.customerInbox.length > 0
          ? parsed.customerInbox
          : seed.customerInbox,
    };
  } catch {
    const init = createInitialWorkforceState();
    writeWorkforceStateFile(filePath, init);
    return init;
  }
}

export function writeWorkforceStateFile(filePath: string, state: WorkforceState): void {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function safeParseJsonText<T>(rawText: string): T | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function normalizeDepartment(raw: unknown): WorkforceDepartmentKey {
  const s = String(raw || '').trim() as WorkforceDepartmentKey;
  return VALID_DEPARTMENTS.has(s) ? s : 'chief_orchestrator';
}

function normalizeActionType(raw: unknown): ProposalActionType {
  const s = String(raw || '').trim() as ProposalActionType;
  return VALID_ACTION_TYPES.has(s) ? s : 'MARKETING_CAMPAIGN_ACTION';
}

export function summarizeShopSnapshotForPrompt(
  snapshot: ShopLiveSnapshot,
  customerInbox: CustomerTicketInput[],
): string {
  const products = snapshot.products || [];
  const orders = snapshot.orders || [];
  const finance = snapshot.finance || [];

  const totalIncome = finance
    .filter((f) => f.type === 'INCOME')
    .reduce((s, f) => s + Number(f.amount || 0), 0);
  const totalExpense = finance
    .filter((f) => f.type === 'EXPENSE')
    .reduce((s, f) => s + Number(f.amount || 0), 0);
  const pendingOrders = orders.filter((o) =>
    ['new', 'confirmed', 'processing', 'packing', 'return_requested', 'refund_pending'].includes(
      String(o.status || '').toLowerCase(),
    ),
  );
  const completedRevenue = orders
    .filter((o) => !['cancelled', 'rejected', 'returned', 'refunded'].includes(String(o.status || '').toLowerCase()))
    .reduce((s, o) => s + Number(o.total_amount || 0), 0);

  return JSON.stringify(
    {
      brand: 'THE DAIKY MIX — Smart Desk & Gift Lighting',
      syncedAt: snapshot.syncedAt,
      kpiSummary: {
        skuCount: products.length,
        lowStockCount: products.filter((p) => Number(p.stock || 0) <= Number(p.min_stock || 0)).length,
        totalOrders: orders.length,
        pendingOrdersCount: pendingOrders.length,
        grossOrderValueVnd: completedRevenue,
        recordedIncomeVnd: totalIncome,
        recordedExpenseVnd: totalExpense,
        netCashflowVnd: totalIncome - totalExpense,
        storefrontAnalytics: snapshot.analytics,
      },
      products: products.map((p) => {
        const marginPct =
          p.selling_price > 0
            ? Math.round(((p.selling_price - p.cost_price) / p.selling_price) * 1000) / 10
            : 0;
        return {
          sku: p.sku,
          name: p.name,
          category: p.category,
          supplier: p.supplier,
          cost_price: p.cost_price,
          selling_price: p.selling_price,
          grossMarginPct: marginPct,
          stock: p.stock,
          reserved_stock: p.reserved_stock || 0,
          availableQty: Math.max(0, Number(p.stock || 0) - Number(p.reserved_stock || 0)),
          min_stock: p.min_stock,
          publishStatus: p.publishStatus,
        };
      }),
      recentOrders: orders.slice(0, 20).map((o) => ({
        order_code: o.order_code,
        order_date: o.order_date,
        customer: o.customer,
        sku: o.sku,
        product_name: o.product_name,
        quantity: o.quantity,
        total_amount: o.total_amount,
        status: o.status,
        payment_method: o.payment_method,
        payment_status: o.payment_status,
        channel: o.channel,
        note: o.note,
      })),
      recentFinance: finance.slice(0, 20),
      customerInbox: customerInbox.slice(0, 10),
    },
    null,
    2,
  );
}

interface RawGeminiCycleOutput {
  departmentUpdates?: Array<{
    department?: string;
    currentTask?: string;
    status?: string;
  }>;
  spawnedAgents?: Array<{
    name?: string;
    roleTitle?: string;
    department?: string;
    mission?: string;
    spawnReason?: string;
    currentTask?: string;
    kpiFocus?: string;
  }>;
  dialogueLogs?: Array<{
    eventType?: string;
    fromAgentName?: string;
    toAgentName?: string;
    department?: string;
    summary?: string;
    detail?: string;
  }>;
  proposals?: Array<{
    department?: string;
    createdByAgentName?: string;
    actionType?: string;
    title?: string;
    rationale?: string;
    impactEstimate?: string;
    riskLevel?: string;
    mutationPayload?: ProposalMutationPayload;
  }>;
  executiveBriefing?: Partial<ExecutiveBriefing>;
}

export async function runAiWorkforceCycle(params: {
  ai: GoogleGenAI;
  generateJsonWithFallback: (ai: GoogleGenAI, prompt: string) => Promise<GenerateContentResponse>;
  directive: string;
  snapshot: ShopLiveSnapshot;
  currentState: WorkforceState;
}): Promise<{
  nextState: WorkforceState;
  cycleId: string;
}> {
  const {ai, generateJsonWithFallback, directive, snapshot, currentState} = params;
  const nowIso = new Date().toISOString();
  const cycleId = `cyc_${Date.now()}`;
  const contextJson = summarizeShopSnapshotForPrompt(snapshot, currentState.customerInbox);

  const prompt = `Bạn là HỆ THỐNG AI WORKFORCE VẬN HÀNH TOÀN DIỆN của thương hiệu THE DAIKY MIX.
Nguyên tắc cốt lõi:
1. Gồm 5 phòng ban cốt lõi:
   - chief_orchestrator (Chief Orchestrator AI — Giám đốc AI Điều phối & Phân công việc)
   - orders_inventory (Ops & Inventory AI — AI Đơn hàng, Tồn kho & Nhắc nhập hàng)
   - cskh_returns (Care & Returns AI — AI CSKH, Tin nhắn & Xử lý đổi trả)
   - content_pricing_ads (Growth & Pricing AI — AI Content, Định giá & Quảng cáo)
   - finance_reporting (Finance & P&L AI — AI Tài chính, Lợi nhuận & Báo cáo tự động)
2. Phân công, phối hợp đa phòng ban và TẠO SUB-AGENT CHUYÊN BIỆT KHI CẦN (ví dụ khi có SKU chạm ngưỡng min_stock, có đơn chờ xử lý/đối soát, có tin nhắn CSKH gấp, hoặc tỷ lệ chuyển đổi Storefront thấp — tạo 1 hoặc tối đa 2 Sub-Agent thực sự có ích).
3. TẤT CẢ đề xuất thay đổi dữ liệu thật (giá bán, nhập kho, đổi trạng thái đơn, chi phí CSKH/Ads) đều phải đi qua hàng đợi CHỜ CHỦ SHOP PHÊ DUYỆT — KHÔNG tự ý giả định đã thực thi.
4. CHỈ SỬ DỤNG ĐÚNG mã SKU, order_code, tên sản phẩm, con số và khách hàng có thật trong DỮ LIỆU SHOP THỰC TẾ bên dưới. Tuyệt đối KHÔNG bịa SKU hoặc mã đơn không tồn tại.

CHỈ THỊ ĐIỀU HÀNH TỪ CHỦ SHOP:
"${directive}"

DỮ LIỆU SHOP THỰC TẾ (LIVE SNAPSHOT TỪ SHOP MANAGER & STOREFRONT):
${contextJson}

HÃY TRẢ VỀ DUY NHẤT JSON HỢP LỆ THEO SCHEMA SAU:
{
  "departmentUpdates": [
    {
      "department": "chief_orchestrator | orders_inventory | cskh_returns | content_pricing_ads | finance_reporting",
      "currentTask": "Mô tả ngắn việc phòng ban vừa xử lý trong chu kỳ này (tiếng Việt)",
      "status": "idle | waiting_approval"
    }
  ],
  "spawnedAgents": [
    {
      "name": "Tên ngắn Sub-Agent (VD: Sub-Agent Xử lý Đèn LumiCube Pro)",
      "roleTitle": "Vai trò chuyên biệt",
      "department": "orders_inventory | cskh_returns | content_pricing_ads | finance_reporting",
      "mission": "Nhiệm vụ cụ thể gắn với SKU/đơn hàng thật",
      "spawnReason": "Lý do Chief Orchestrator khởi tạo Sub-Agent này từ dữ liệu shop",
      "currentTask": "Đầu việc đang theo dõi",
      "kpiFocus": "Mục tiêu đo lường ngắn gọn"
    }
  ],
  "dialogueLogs": [
    {
      "eventType": "TASK_ASSIGNED | AGENT_SPAWNED | CROSS_DEPT_REVIEW | PROPOSAL_CREATED",
      "fromAgentName": "Tên Agent gửi",
      "toAgentName": "Tên Agent nhận (hoặc Chủ shop)",
      "department": "chief_orchestrator | orders_inventory | cskh_returns | content_pricing_ads | finance_reporting",
      "summary": "Tiêu đề ngắn gọn (tối đa 14 từ)",
      "detail": "Nội dung phối hợp chuyên môn cụ thể có dẫn số liệu thực từ snapshot"
    }
  ],
  "proposals": [
    {
      "department": "orders_inventory | cskh_returns | content_pricing_ads | finance_reporting",
      "createdByAgentName": "Tên Agent đề xuất",
      "actionType": "UPDATE_PRODUCT_PRICE | RESTOCK_PURCHASE_EXPENSE | UPDATE_ORDER_STATUS | CUSTOMER_CARE_RESOLUTION | MARKETING_CAMPAIGN_ACTION",
      "title": "Tên hành động đề xuất rõ ràng để chủ shop duyệt",
      "rationale": "Lý do dựa trên số liệu thực (tồn kho, biên gộp, đơn hàng, tin nhắn)",
      "impactEstimate": "Tác động dự kiến bằng số (VND hoặc %)",
      "riskLevel": "low | medium | high",
      "mutationPayload": {
        "sku": "Mã SKU thật nếu liên quan sản phẩm",
        "productName": "Tên SP thật",
        "oldSellingPrice": 0,
        "newSellingPrice": 0,
        "addQty": 0,
        "unitCostVnd": 0,
        "totalExpenseVnd": 0,
        "supplier": "Tên NCC thật nếu nhập hàng",
        "orderCode": "Mã đơn thật nếu UPDATE_ORDER_STATUS (bỏ trống nếu không có đơn phù hợp)",
        "currentStatus": "",
        "nextStatus": "confirmed | packing | shipped | completed",
        "nextPaymentStatus": "paid | pending_verification | unpaid",
        "trackingNote": "",
        "customerLabel": "Tên khách từ inbox/đơn",
        "issueSummary": "Tóm tắt vấn đề khách hỏi",
        "replyDraft": "Mẫu tin nhắn phản hồi chuẩn THE DAIKY MIX",
        "compensationVnd": 0,
        "campaignTitle": "",
        "channel": "TikTok | Shopee | Website",
        "budgetVnd": 0,
        "adCopy": "",
        "cta": ""
      }
    }
  ],
  "executiveBriefing": {
    "headline": "1 câu kết luận tình trạng vận hành shop hiện tại",
    "revenueSummary": "Tóm tắt đơn hàng, doanh thu và phễu Storefront thực tế",
    "inventoryAlerts": "Đánh giá tồn kho vs min_stock các SKU",
    "profitHealth": "Đánh giá thu chi thực tế và biên lợi nhuận các SKU",
    "cskhSummary": "Tình hình tin nhắn khách hàng / đơn lưu ý đặc biệt",
    "marketingAngle": "Góc nội dung / ưu đãi đề xuất ưu tiên trong 24h",
    "next24hActions": [
      "Hành động ưu tiên 1",
      "Hành động ưu tiên 2",
      "Hành động ưu tiên 3"
    ]
  }
}

Yêu cầu số lượng:
- Tạo 5 đến 7 mục dialogueLogs theo đúng trình tự điều phối (TASK_ASSIGNED -> AGENT_SPAWNED -> CROSS_DEPT_REVIEW -> PROPOSAL_CREATED).
- Tạo 2 đến 4 proposals khả thi nhất: CHỈ tạo UPDATE_ORDER_STATUS nếu trong recentOrders có đơn hàng thật; nếu recentOrders trống, ưu tiên RESTOCK_PURCHASE_EXPENSE / UPDATE_PRODUCT_PRICE / CUSTOMER_CARE_RESOLUTION / MARKETING_CAMPAIGN_ACTION gắn với SKU thật và customerInbox thật.`;

  const response = await generateJsonWithFallback(ai, prompt);
  const rawText = response.text || '';
  const parsed = safeParseJsonText<RawGeminiCycleOutput>(rawText);
  if (!parsed) {
    throw new Error('AI Orchestrator trả về dữ liệu không đúng định dạng JSON. Vui lòng thử chạy lại chu kỳ.');
  }

  const productBySku = new Map(snapshot.products.map((p) => [p.sku.toUpperCase(), p]));
  const orderByCode = new Map(snapshot.orders.map((o) => [o.order_code.toUpperCase(), o]));

  // Keep core agents + max 4 latest active sub-agents (replace older spawned ones softly or keep recent)
  const coreAgents = currentState.agents.filter((a) => a.isCore);
  const existingSpawned = currentState.agents.filter((a) => !a.isCore).slice(0, 2);

  const deptUpdateMap = new Map(
    (Array.isArray(parsed.departmentUpdates) ? parsed.departmentUpdates : []).map((d) => [
      normalizeDepartment(d.department),
      d,
    ]),
  );

  const newSpawnedAgents: AiAgentNode[] = (Array.isArray(parsed.spawnedAgents) ? parsed.spawnedAgents : [])
    .slice(0, 2)
    .map((sa, idx) => {
      const dept = normalizeDepartment(sa.department);
      const parentCore = coreAgents.find((c) => c.department === dept);
      return {
        id: `sub_${cycleId}_${idx}`,
        department: dept,
        name: String(sa.name || `Sub-Agent ${dept}`).slice(0, 90),
        roleTitle: String(sa.roleTitle || 'Chuyên viên AI tăng cường').slice(0, 110),
        mission: String(sa.mission || '').slice(0, 280),
        isCore: false,
        isSpawned: true,
        parentAgentId: parentCore?.id || 'agent-chief-orchestrator',
        spawnReason: String(sa.spawnReason || 'Phát hiện điểm cần xử lý chuyên sâu').slice(0, 220),
        status: 'active_subagent',
        currentTask: String(sa.currentTask || sa.mission || 'Đang xử lý tác vụ chuyên biệt').slice(0, 200),
        kpiFocus: String(sa.kpiFocus || 'Hoàn tất đề xuất trong chu kỳ').slice(0, 120),
        lastActiveAt: nowIso,
        completedTasksCount: 1,
      };
    });

  // Build validated proposals
  const newProposals: WorkforceProposal[] = [];
  const rawProposals = Array.isArray(parsed.proposals) ? parsed.proposals : [];

  for (let i = 0; i < rawProposals.length; i++) {
    const rp = rawProposals[i];
    const actionType = normalizeActionType(rp.actionType);
    const dept = normalizeDepartment(rp.department);
    const mp: ProposalMutationPayload = {...(rp.mutationPayload || {})};

    // Ground proposal strictly against real shop products / orders
    if (actionType === 'UPDATE_PRODUCT_PRICE' || actionType === 'RESTOCK_PURCHASE_EXPENSE') {
      const matchedSku = mp.sku ? productBySku.get(String(mp.sku).trim().toUpperCase()) : snapshot.products[0];
      if (!matchedSku) continue;
      mp.sku = matchedSku.sku;
      mp.productName = matchedSku.name;
      if (actionType === 'UPDATE_PRODUCT_PRICE') {
        mp.oldSellingPrice = matchedSku.selling_price;
        const proposedPrice = Number(mp.newSellingPrice || matchedSku.selling_price);
        mp.newSellingPrice = proposedPrice > 0 ? Math.round(proposedPrice / 1000) * 1000 : matchedSku.selling_price;
      } else {
        const qty = Math.max(1, Math.round(Number(mp.addQty || 10)));
        const unitCost = Math.max(0, Number(mp.unitCostVnd || matchedSku.cost_price));
        mp.addQty = qty;
        mp.unitCostVnd = unitCost;
        mp.totalExpenseVnd = qty * unitCost;
        mp.supplier = String(mp.supplier || matchedSku.supplier || 'Nhà cung cấp chính');
      }
    } else if (actionType === 'UPDATE_ORDER_STATUS') {
      const matchedOrd = mp.orderCode ? orderByCode.get(String(mp.orderCode).trim().toUpperCase()) : undefined;
      if (!matchedOrd) {
        // Skip hallucinated order updates if no real order matches
        continue;
      }
      mp.orderCode = matchedOrd.order_code;
      mp.currentStatus = matchedOrd.status;
      mp.nextStatus = String(mp.nextStatus || 'confirmed');
    } else if (actionType === 'CUSTOMER_CARE_RESOLUTION') {
      mp.customerLabel = String(mp.customerLabel || currentState.customerInbox[0]?.customerName || 'Khách hàng Storefront');
      mp.issueSummary = String(mp.issueSummary || rp.title || 'Yêu cầu tư vấn sản phẩm / đơn hàng');
      mp.replyDraft = String(mp.replyDraft || 'Dạ THE DAIKY MIX cảm ơn bạn đã quan tâm, shop xin hỗ trợ ngay thông tin chi tiết ạ.');
      mp.compensationVnd = Math.max(0, Number(mp.compensationVnd || 0));
    } else if (actionType === 'MARKETING_CAMPAIGN_ACTION') {
      const matchedSku = mp.sku ? productBySku.get(String(mp.sku).trim().toUpperCase()) : undefined;
      if (matchedSku) {
        mp.sku = matchedSku.sku;
        mp.productName = matchedSku.name;
      }
      mp.campaignTitle = String(mp.campaignTitle || rp.title || 'Chiến dịch nội dung 24h');
      mp.channel = String(mp.channel || 'TikTok');
      mp.budgetVnd = Math.max(0, Number(mp.budgetVnd || 0));
    }

    const creatorAgent =
      newSpawnedAgents.find((a) => a.department === dept) ||
      coreAgents.find((a) => a.department === dept) ||
      coreAgents[0];

    newProposals.push({
      id: `prop_${cycleId}_${i}`,
      cycleId,
      department: dept,
      createdByAgentId: creatorAgent?.id || 'agent-chief-orchestrator',
      createdByAgentName: String(rp.createdByAgentName || creatorAgent?.name || 'AI Department Agent'),
      actionType,
      title: String(rp.title || 'Đề xuất vận hành mới').slice(0, 140),
      rationale: String(rp.rationale || '').slice(0, 400),
      impactEstimate: String(rp.impactEstimate || 'Cải thiện hiệu quả vận hành').slice(0, 140),
      riskLevel: rp.riskLevel === 'high' || rp.riskLevel === 'medium' ? rp.riskLevel : 'low',
      status: 'pending',
      mutationPayload: mp,
      createdAt: nowIso,
    });
  }

  const updatedCoreAgents: AiAgentNode[] = coreAgents.map((agent) => {
    const upd = deptUpdateMap.get(agent.department);
    const hasPendingForDept = newProposals.some((p) => p.department === agent.department);
    return {
      ...agent,
      status: hasPendingForDept
        ? 'waiting_approval'
        : upd?.status === 'waiting_approval'
          ? 'waiting_approval'
          : 'idle',
      currentTask: upd?.currentTask ? String(upd.currentTask).slice(0, 220) : agent.currentTask,
      lastActiveAt: nowIso,
      completedTasksCount: agent.completedTasksCount + 1,
    };
  });

  const newLogs: WorkforceEventLog[] = (Array.isArray(parsed.dialogueLogs) ? parsed.dialogueLogs : [])
    .slice(0, 10)
    .map((log, idx) => {
      const evRaw = String(log.eventType || 'CROSS_DEPT_REVIEW');
      const eventType: WorkforceEventLog['eventType'] =
        evRaw === 'TASK_ASSIGNED' ||
        evRaw === 'AGENT_SPAWNED' ||
        evRaw === 'CROSS_DEPT_REVIEW' ||
        evRaw === 'PROPOSAL_CREATED'
          ? evRaw
          : 'CROSS_DEPT_REVIEW';
      const dept = normalizeDepartment(log.department);
      return {
        id: `evt_${cycleId}_${idx}`,
        cycleId,
        eventType,
        fromAgentId: coreAgents.find((a) => a.department === dept)?.id || 'agent-chief-orchestrator',
        fromAgentName: String(log.fromAgentName || 'Chief Orchestrator AI').slice(0, 90),
        toAgentName: log.toAgentName ? String(log.toAgentName).slice(0, 90) : undefined,
        department: dept,
        summary: String(log.summary || 'Phối hợp xử lý tác vụ').slice(0, 140),
        detail: String(log.detail || '').slice(0, 480),
        timestamp: new Date(Date.now() + idx * 1000).toISOString(),
      };
    });

  const eb = parsed.executiveBriefing || {};
  const executiveBriefing: ExecutiveBriefing = {
    cycleId,
    generatedAt: nowIso,
    directiveUsed: directive,
    headline: String(eb.headline || 'Hoàn tất phân tích vận hành THE DAIKY MIX.'),
    revenueSummary: String(eb.revenueSummary || 'Đã rà soát đơn hàng và phễu chuyển đổi Storefront.'),
    inventoryAlerts: String(eb.inventoryAlerts || 'Đã đối chiếu tồn kho khả dụng vs ngưỡng tối thiểu.'),
    profitHealth: String(eb.profitHealth || 'Đã tổng hợp biên lợi nhuận và dòng tiền thu chi.'),
    cskhSummary: String(eb.cskhSummary || 'Đã kiểm tra hộp thư khách hàng và ghi chú đơn.'),
    marketingAngle: String(eb.marketingAngle || 'Ưu tiên nội dung chân thực quay cận cảnh sản phẩm chủ lực.'),
    next24hActions:
      Array.isArray(eb.next24hActions) && eb.next24hActions.length > 0
        ? eb.next24hActions.slice(0, 5).map((x) => String(x))
        : ['Xem và phê duyệt các đề xuất đang chờ trong hàng đợi Chủ shop.'],
  };

  // Preserve historical reviewed proposals + newly generated pending proposals (keep latest 40)
  const keptOldProposals = currentState.proposals
    .filter((p) => p.status !== 'pending' || currentState.proposals.indexOf(p) < 6)
    .slice(0, 30);

  const nextState: WorkforceState = {
    ...currentState,
    lastCycleAt: nowIso,
    lastCycleId: cycleId,
    lastDirective: directive,
    agents: [...updatedCoreAgents, ...newSpawnedAgents, ...existingSpawned].slice(0, 9),
    eventLogs: [...newLogs.reverse(), ...currentState.eventLogs].slice(0, 120),
    proposals: [...newProposals, ...keptOldProposals].slice(0, 40),
    executiveBriefing,
  };

  return {nextState, cycleId};
}

export async function askWorkforceAgent(params: {
  ai: GoogleGenAI;
  generateJsonWithFallback: (ai: GoogleGenAI, prompt: string) => Promise<GenerateContentResponse>;
  agent: AiAgentNode;
  question: string;
  snapshot: ShopLiveSnapshot;
  currentState: WorkforceState;
}): Promise<{
  replyText: string;
  suggestedFollowUp?: string;
  optionalProposal?: WorkforceProposal | null;
}> {
  const {ai, generateJsonWithFallback, agent, question, snapshot, currentState} = params;
  const contextJson = summarizeShopSnapshotForPrompt(snapshot, currentState.customerInbox);
  const nowIso = new Date().toISOString();

  const prompt = `Bạn đang nhập vai trực tiếp là "${agent.name}" (${agent.roleTitle}) thuộc hệ thống AI Workforce của THE DAIKY MIX.
Sứ mệnh của bạn: ${agent.mission}
KPI trọng tâm: ${agent.kpiFocus}

Chủ shop vừa giao việc / hỏi trực tiếp bạn:
"${question}"

DỮ LIỆU SHOP THỰC TẾ:
${contextJson}

Trả về DUY NHẤT JSON hợp lệ:
{
  "replyText": "Câu trả lời chuyên sâu, ngắn gọn, có số liệu thật từ shop (tiếng Việt)",
  "suggestedFollowUp": "1 gợi ý việc tiếp theo chủ shop có thể giao nếu cần",
  "createProposal": false,
  "proposal": null
}
Nếu chủ shop yêu cầu rõ ràng tạo phương án đề xuất (ví dụ chỉnh giá, nhập kho, phản hồi khách, làm chiến dịch), có thể đặt "createProposal": true và điền object "proposal" đúng chuẩn:
{
  "actionType": "UPDATE_PRODUCT_PRICE | RESTOCK_PURCHASE_EXPENSE | UPDATE_ORDER_STATUS | CUSTOMER_CARE_RESOLUTION | MARKETING_CAMPAIGN_ACTION",
  "title": "...",
  "rationale": "...",
  "impactEstimate": "...",
  "riskLevel": "low | medium | high",
  "mutationPayload": { ... }
}`;

  const response = await generateJsonWithFallback(ai, prompt);
  const parsed = safeParseJsonText<{
    replyText?: string;
    suggestedFollowUp?: string;
    createProposal?: boolean;
    proposal?: {
      actionType?: string;
      title?: string;
      rationale?: string;
      impactEstimate?: string;
      riskLevel?: string;
      mutationPayload?: ProposalMutationPayload;
    } | null;
  }>(response.text || '');

  if (!parsed || !parsed.replyText) {
    throw new Error('Agent không thể phản hồi định dạng hợp lệ lúc này.');
  }

  let optionalProposal: WorkforceProposal | null = null;
  if (parsed.createProposal && parsed.proposal) {
    const rp = parsed.proposal;
    const actionType = normalizeActionType(rp.actionType);
    const mp: ProposalMutationPayload = {...(rp.mutationPayload || {})};
    const productBySku = new Map(snapshot.products.map((p) => [p.sku.toUpperCase(), p]));
    const orderByCode = new Map(snapshot.orders.map((o) => [o.order_code.toUpperCase(), o]));

    let valid = true;
    if (actionType === 'UPDATE_PRODUCT_PRICE' || actionType === 'RESTOCK_PURCHASE_EXPENSE') {
      const matched = mp.sku ? productBySku.get(String(mp.sku).trim().toUpperCase()) : snapshot.products[0];
      if (!matched) valid = false;
      else {
        mp.sku = matched.sku;
        mp.productName = matched.name;
        if (actionType === 'UPDATE_PRODUCT_PRICE') {
          mp.oldSellingPrice = matched.selling_price;
          mp.newSellingPrice = Math.max(1000, Number(mp.newSellingPrice || matched.selling_price));
        } else {
          const qty = Math.max(1, Math.round(Number(mp.addQty || 10)));
          const unitCost = Math.max(0, Number(mp.unitCostVnd || matched.cost_price));
          mp.addQty = qty;
          mp.unitCostVnd = unitCost;
          mp.totalExpenseVnd = qty * unitCost;
          mp.supplier = String(mp.supplier || matched.supplier || '');
        }
      }
    } else if (actionType === 'UPDATE_ORDER_STATUS') {
      const matched = mp.orderCode ? orderByCode.get(String(mp.orderCode).trim().toUpperCase()) : undefined;
      if (!matched) valid = false;
      else {
        mp.orderCode = matched.order_code;
        mp.currentStatus = matched.status;
        mp.nextStatus = String(mp.nextStatus || 'confirmed');
      }
    }

    if (valid) {
      optionalProposal = {
        id: `prop_ask_${Date.now()}`,
        cycleId: `ask_${Date.now()}`,
        department: agent.department,
        createdByAgentId: agent.id,
        createdByAgentName: agent.name,
        actionType,
        title: String(rp.title || 'Đề xuất từ trao đổi trực tiếp').slice(0, 140),
        rationale: String(rp.rationale || parsed.replyText).slice(0, 380),
        impactEstimate: String(rp.impactEstimate || 'Theo chỉ thị trực tiếp').slice(0, 140),
        riskLevel: rp.riskLevel === 'high' || rp.riskLevel === 'medium' ? rp.riskLevel : 'low',
        status: 'pending',
        mutationPayload: mp,
        createdAt: nowIso,
      };
    }
  }

  return {
    replyText: String(parsed.replyText),
    suggestedFollowUp: parsed.suggestedFollowUp ? String(parsed.suggestedFollowUp) : undefined,
    optionalProposal,
  };
}
