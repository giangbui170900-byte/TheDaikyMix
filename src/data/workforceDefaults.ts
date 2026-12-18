import type {
  AiAgentNode,
  CustomerTicketInput,
  WorkforceDepartmentKey,
  WorkforceState,
} from '../types/workforce';

export const DEPARTMENT_LABELS: Record<WorkforceDepartmentKey, string> = {
  chief_orchestrator: 'Giám đốc AI Điều phối',
  orders_inventory: 'Đơn hàng & Kho vận',
  cskh_returns: 'CSKH & Đổi trả',
  content_pricing_ads: 'Content, Giá & Ads',
  finance_reporting: 'Tài chính & Báo cáo',
};

export const PROPOSAL_TYPE_LABELS: Record<string, string> = {
  UPDATE_PRODUCT_PRICE: 'Điều chỉnh giá bán SKU',
  RESTOCK_PURCHASE_EXPENSE: 'Nhập bổ sung kho & Ghi chi',
  UPDATE_ORDER_STATUS: 'Xử lý trạng thái đơn hàng',
  CUSTOMER_CARE_RESOLUTION: 'Phương án CSKH & Đổi trả',
  MARKETING_CAMPAIGN_ACTION: 'Chiến dịch Content & Quảng cáo',
};

export const EXECUTIVE_DIRECTIVE_PRESETS: Array<{
  id: string;
  label: string;
  directive: string;
}> = [
  {
    id: 'daily_audit',
    label: 'Rà soát toàn shop hôm nay',
    directive:
      'Quét toàn bộ tồn kho, đơn hàng chờ xử lý, phễu chuyển đổi Storefront và dòng tiền thực tế. Đề xuất phương án xử lý ưu tiên trong 24h tới.',
  },
  {
    id: 'margin_stock',
    label: 'Tối ưu tồn kho & biên lãi',
    directive:
      'Kiểm tra các SKU có tồn kho thấp hoặc gần min_stock và đối chiếu biên lợi nhuận gộp từng SKU để đề xuất nhập hàng hoặc tinh chỉnh giá bán hợp lý.',
  },
  {
    id: 'cskh_conversion',
    label: 'Xử lý CSKH & kéo tỷ lệ chốt đơn',
    directive:
      'Xử lý các tin nhắn khách hàng đang chờ, đơn chưa đối soát chuyển khoản và đề xuất kịch bản nội dung chuyển đổi ngắn cho sản phẩm chủ lực.',
  },
  {
    id: 'finance_close',
    label: 'Tổng kết lợi nhuận & kiểm soát chi',
    directive:
      'Đối soát toàn bộ thu chi thực tế, đơn hàng hoàn thành/hoàn trả và lập báo cáo điều hành P&L tóm tắt kèm cảnh báo rủi ro chi phí.',
  },
];

export function createCoreAgents(): AiAgentNode[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'agent-chief-orchestrator',
      department: 'chief_orchestrator',
      name: 'Chief Orchestrator AI',
      roleTitle: 'Giám đốc AI Điều phối & Phân công việc',
      mission:
        'Tiếp nhận chỉ thị chủ shop, phân rã nhiệm vụ cho 4 phòng ban AI, điều phối phối hợp chéo và quyết định tạo Sub-Agent chuyên biệt khi có biến động.',
      isCore: true,
      isSpawned: false,
      status: 'idle',
      currentTask: 'Sẵn sàng tiếp nhận chỉ thị vận hành toàn shop.',
      kpiFocus: 'Tốc độ điều phối · Không bỏ sót đơn/kho/rủi ro',
      lastActiveAt: nowIso,
      completedTasksCount: 0,
    },
    {
      id: 'agent-orders-inventory',
      department: 'orders_inventory',
      name: 'Ops & Inventory AI',
      roleTitle: 'AI Đơn hàng, Tồn kho & Nhắc nhập hàng',
      mission:
        'Giám sát đơn hàng mới từ Website/sàn, theo dõi mức giữ chỗ tồn kho (reserved), phát hiện SKU chạm ngưỡng min_stock và lập đề xuất nhập hàng.',
      isCore: true,
      isSpawned: false,
      status: 'idle',
      currentTask: 'Theo dõi tồn kho khả dụng và đơn hàng chờ xác nhận.',
      kpiFocus: '0 SKU đứt hàng · Xử lý đơn mới < 2h',
      lastActiveAt: nowIso,
      completedTasksCount: 0,
    },
    {
      id: 'agent-cskh-returns',
      department: 'cskh_returns',
      name: 'Care & Returns AI',
      roleTitle: 'AI CSKH, Tin nhắn & Xử lý đổi trả',
      mission:
        'Phân loại tin nhắn khách hàng, soạn phản hồi chuẩn giọng điệu THE DAIKY MIX, kiểm tra ca vỡ kính/bảo hành 24h hoặc khắc tên laser và đề xuất hướng xử lý.',
      isCore: true,
      isSpawned: false,
      status: 'idle',
      currentTask: 'Chờ tiếp nhận yêu cầu hỗ trợ hoặc rà soát đơn có ghi chú đặc biệt.',
      kpiFocus: 'Tỷ lệ hài lòng cao · Hạn chế hoàn hàng',
      lastActiveAt: nowIso,
      completedTasksCount: 0,
    },
    {
      id: 'agent-content-pricing-ads',
      department: 'content_pricing_ads',
      name: 'Growth & Pricing AI',
      roleTitle: 'AI Content, Định giá & Quảng cáo',
      mission:
        'Đánh giá hiệu suất Storefront (lượt xem, thêm giỏ, tỷ lệ chốt đơn), đề xuất điều chỉnh giá bán bảo vệ biên lãi và tạo hook/angle video TikTok/Reels.',
      isCore: true,
      isSpawned: false,
      status: 'idle',
      currentTask: 'Theo dõi tỷ lệ chuyển đổi Storefront và biên giá bán.',
      kpiFocus: 'Biên gộp >= 42% · Tối ưu chuyển đổi Storefront',
      lastActiveAt: nowIso,
      completedTasksCount: 0,
    },
    {
      id: 'agent-finance-reporting',
      department: 'finance_reporting',
      name: 'Finance & P&L AI',
      roleTitle: 'AI Tài chính, Lợi nhuận & Báo cáo tự động',
      mission:
        'Tổng hợp doanh thu thực thu, chi phí vốn/nhập hàng/ads, kiểm tra chênh lệch đối soát chuyển khoản và xuất báo cáo điều hành cho chủ shop.',
      isCore: true,
      isSpawned: false,
      status: 'idle',
      currentTask: 'Sẵn sàng đối soát thu chi và xuất báo cáo P&L.',
      kpiFocus: 'Dòng tiền dương · Đối soát minh bạch 100%',
      lastActiveAt: nowIso,
      completedTasksCount: 0,
    },
  ];
}

export const INITIAL_CUSTOMER_INBOX: CustomerTicketInput[] = [
  {
    id: 'ticket-sample-1',
    customerName: 'Minh Anh (TikTok)',
    channel: 'TikTok',
    message:
      'Shop ơi mẫu đèn LumiCube Pro 12cm có khắc tên lên bảng đồng kịp gửi trước thứ 6 tuần này ở Hà Nội không ạ?',
    receivedAt: new Date().toISOString(),
  },
];

export function createInitialWorkforceState(): WorkforceState {
  const nowIso = new Date().toISOString();
  return {
    version: 1,
    lastCycleAt: '',
    lastCycleId: '',
    lastDirective: EXECUTIVE_DIRECTIVE_PRESETS[0].directive,
    agents: createCoreAgents(),
    eventLogs: [
      {
        id: 'evt-workforce-boot',
        cycleId: 'boot',
        eventType: 'TASK_ASSIGNED',
        fromAgentId: 'agent-chief-orchestrator',
        fromAgentName: 'Chief Orchestrator AI',
        department: 'chief_orchestrator',
        summary: 'Khởi tạo Bộ máy 5 Phòng ban AI THE DAIKY MIX',
        detail:
          'Hệ thống đang ở chế độ AI tự phân tích & đề xuất — Chủ shop duyệt lệnh trước khi cập nhật dữ liệu thật vào SMART SHOP và Storefront.',
        timestamp: nowIso,
      },
    ],
    proposals: [],
    executiveBriefing: null,
    agentChats: [],
    customerInbox: INITIAL_CUSTOMER_INBOX,
  };
}
