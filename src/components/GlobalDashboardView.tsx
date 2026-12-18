import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {DEFAULT_FINANCE_CONFIG} from '../data/systemDefaults';
import type {ProductStatus, ProductWorkspace} from '../types/system';
import {postApiJson} from '../utils/apiClient';
import {calculateProductUnitEconomics, generateSafeId} from '../utils/mediaUtils';

interface GlobalDashboardViewProps {
  onNavigate: (
    tab: 'global' | 'research' | 'rd_lab' | 'pricing' | 'studio' | 'roadmap' | 'governance',
  ) => void;
  onToast: (msg: string) => void;
}

const STATUS_LABELS: Record<ProductStatus, string> = {
  research: 'Đang nghiên cứu',
  active: 'Đang kinh doanh',
  paused: 'Tạm dừng',
  archived: 'Lưu trữ',
  discontinued: 'Ngừng bán',
};

const fmtVnd = (n: number) =>
  new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 0}).format(Math.round(n || 0)) + ' đ';

export default function GlobalDashboardView({onNavigate, onToast}: GlobalDashboardViewProps) {
  const {
    products,
    activeProduct,
    activeProductScope,
    setActiveProductScope,
    brandDna,
    updateWorkspaceConfig,
    createProductWorkspace,
    updateProductWorkspace,
    duplicateProductWorkspace,
    deleteProductWorkspace,
    syncProductFinanceToShop,
    shopOrders,
    shopProducts,
    shopFinance,
    redEvaluations,
    saveRisk,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');
  const [dnaTab, setDnaTab] = useState<'brand' | 'product'>('product');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Product Modal state
  const [aiIdeaInput, setAiIdeaInput] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Đèn tiểu cảnh / Quà tặng');
  const [newDimensions, setNewDimensions] = useState('12×12×12cm');
  const [newCost, setNewCost] = useState(170000);
  const [newPrice, setNewPrice] = useState(359000);
  const [newStock, setNewStock] = useState(20);
  const [newPositioning, setNewPositioning] = useState('');
  const [newMaterials, setNewMaterials] = useState('');
  const [newUsp, setNewUsp] = useState('');
  const [aiDraftExtras, setAiDraftExtras] = useState<{
    bomItems?: Array<{part: string; source: string; cost: number}>;
    budgetLines?: Array<{category: string; item: string; amount: number; note: string}>;
    competitors?: Array<{criterion: string; competitorPrimary: string; competitorGeneric: string; theDaikyMix: string}>;
    highlights?: string[];
    productDna?: Partial<ProductWorkspace['productDna']>;
    riskSuggestions?: Array<{title: string; description: string; category: string; probability: number; impact: number; mitigation: string}>;
  } | null>(null);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, query, statusFilter]);

  const globalMetrics = useMemo(() => {
    const activeCount = products.filter((p) => p.status === 'active').length;
    const completedOrders = shopOrders.filter((o) => o.status === 'completed');
    const shopRevenue = completedOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const totalIncome = shopFinance
      .filter((f) => f.type === 'INCOME')
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    const totalExpense = shopFinance
      .filter((f) => f.type === 'EXPENSE')
      .reduce((s, f) => s + Number(f.amount || 0), 0);
    const redCount = redEvaluations.filter((r) => r.severity === 'red').length;
    const yellowCount = redEvaluations.filter((r) => r.severity === 'yellow').length;
    const greenCount = redEvaluations.filter((r) => r.severity === 'green').length;
    return {
      totalProducts: products.length,
      activeCount,
      shopSkuCount: shopProducts.length,
      shopRevenue,
      netCash: totalIncome - totalExpense,
      redCount,
      yellowCount,
      greenCount,
    };
  }, [products, shopOrders, shopFinance, shopProducts, redEvaluations]);

  const handleAiInitProduct = async () => {
    const idea = aiIdeaInput.trim();
    if (!idea) {
      onToast('Nhập mô tả sản phẩm muốn AI nghiên cứu & khởi tạo.');
      return;
    }
    setAiGenerating(true);
    try {
      const json = await postApiJson<{data?: Record<string, unknown>; error?: string}>(
        '/api/ai/research-product',
        {
          mode: 'init_product',
          prompt: idea,
          context: brandDna,
        },
        {
          gasFn: 'aiResearchProduct',
          label: 'AI Khởi tạo Sản phẩm',
        },
      );
      if (!json.data) {
        onToast(json.error || 'AI không phản hồi hợp lệ.');
        return;
      }
      const d = json.data;
      setNewSku(String(d.sku || `TDM-${Date.now().toString().slice(-4)}`));
      setNewName(String(d.name || idea));
      setNewCategory(String(d.category || 'Đèn tiểu cảnh / Quà tặng'));
      setNewDimensions(String(d.dimensions || '12×12×12cm'));
      setNewCost(Math.max(1000, Number(d.costPrice || 170000)));
      setNewPrice(Math.max(1000, Number(d.sellingPrice || 359000)));
      setNewStock(Math.max(1, Number(d.initialStock || 20)));
      const pdna = (d.productDna || {}) as Record<string, string>;
      setNewPositioning(pdna.positioning || '');
      setNewMaterials(pdna.materials || '');
      setNewUsp(pdna.usp || '');
      setAiDraftExtras({
        bomItems: Array.isArray(d.bomItems) ? (d.bomItems as Array<{part: string; source: string; cost: number}>) : undefined,
        budgetLines: Array.isArray(d.budgetLines) ? (d.budgetLines as Array<{category: string; item: string; amount: number; note: string}>) : undefined,
        competitors: Array.isArray(d.competitors) ? (d.competitors as Array<{criterion: string; competitorPrimary: string; competitorGeneric: string; theDaikyMix: string}>) : undefined,
        highlights: Array.isArray(d.highlights) ? (d.highlights as string[]) : undefined,
        productDna: pdna,
        riskSuggestions: Array.isArray(d.riskSuggestions) ? (d.riskSuggestions as Array<{title: string; description: string; category: string; probability: number; impact: number; mitigation: string}>) : undefined,
      });
      onToast('AI đã nghiên cứu & điền sẵn cấu trúc sản phẩm mới (có thể chỉnh sửa trước khi lưu).');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi kết nối AI.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim()) {
      onToast('Vui lòng nhập Mã SKU và Tên sản phẩm.');
      return;
    }
    const id = generateSafeId('prod');
    const bomItems =
      aiDraftExtras?.bomItems && aiDraftExtras.bomItems.length > 0
        ? aiDraftExtras.bomItems.map((b, i) => ({id: `${id}-bom-${i}`, ...b}))
        : [
            {id: `${id}-bom-0`, part: 'Phôi chính & linh kiện 1688', source: '1688', cost: Math.round(newCost * 0.55)},
            {id: `${id}-bom-1`, part: 'Gia công / Bao bì / Lắp hoàn thiện VN', source: 'Xưởng VN', cost: Math.round(newCost * 0.45)},
          ];
    const budgetLines =
      aiDraftExtras?.budgetLines && aiDraftExtras.budgetLines.length > 0
        ? aiDraftExtras.budgetLines.map((b, i) => ({id: `${id}-bud-${i}`, ...b}))
        : [
            {
              id: `${id}-bud-0`,
              category: 'Nhập hàng',
              item: `Lô khởi tạo ${newSku.trim().toUpperCase()} (${newStock} bộ)`,
              amount: newCost * newStock,
              note: 'Tùy chỉnh trực tiếp trong tab Giá vốn & Ngân sách',
            },
          ];

    await createProductWorkspace({
      id,
      sku: newSku.trim().toUpperCase(),
      name: newName.trim(),
      category: newCategory.trim() || 'Quà tặng Decor',
      status: 'research',
      dimensions: newDimensions.trim() || '12×12×12cm',
      supplierSummary: '1688 + Xưởng gia công VN',
      costPrice: newCost,
      sellingPrice: newPrice,
      competitorPriceRange: `${fmtVnd(Math.round(newPrice * 1.25))} – ${fmtVnd(Math.round(newPrice * 1.5))}`,
      minStock: 5,
      initialStock: newStock,
      productDna: {
        positioning: newPositioning || `Sản phẩm mở rộng của ${brandDna.brandName}`,
        targetAudience: aiDraftExtras?.productDna?.targetAudience || 'Khách mua quà tặng & decor bàn làm việc 20–35 tuổi',
        usp: newUsp || 'Thiết kế tối giản Navy, hoàn thiện chắc chắn, đóng gói quà tặng sẵn sàng',
        materials: newMaterials || 'Vật liệu chọn lọc + đóng hộp cứng Navy',
        colorPalette: aiDraftExtras?.productDna?.colorPalette || `${brandDna.primaryColor}, ${brandDna.accentColor}`,
        packagingSpecs: aiDraftExtras?.productDna?.packagingSpecs || brandDna.packagingStandard,
        toneOfVoice: aiDraftExtras?.productDna?.toneOfVoice || brandDna.voiceTone,
        lightingAndDetail: aiDraftExtras?.productDna?.lightingAndDetail || 'Ánh sáng ấm tự nhiên, chụp chân thực',
      },
      financeConfig: {...DEFAULT_FINANCE_CONFIG},
      bomItems,
      budgetLines,
      competitors: aiDraftExtras?.competitors || [
        {
          criterion: 'Chất lượng hoàn thiện & Bao bì',
          competitorPrimary: 'Đóng gói cơ bản, giá cao',
          competitorGeneric: 'Dễ hư hỏng khi giao xa',
          theDaikyMix: 'Hộp cứng Navy + chống sốc EPE + bảo hành 1-1',
        },
      ],
      highlights: aiDraftExtras?.highlights || [
        newUsp || 'Tối ưu giá vốn trực tiếp từ nguồn sỉ + gia công nội địa',
        'Sẵn sàng đồng bộ sang Shop Manager & Studio Content',
      ],
      qcState: {},
      roadmapDone: {},
      roadmapNotes: {},
      roadmapCustomTasks: [],
    });

    if (aiDraftExtras?.riskSuggestions) {
      for (const rs of aiDraftExtras.riskSuggestions.slice(0, 2)) {
        await saveRisk({
          productId: id,
          title: rs.title,
          description: rs.description,
          category: (['sourcing', 'finance', 'logistics', 'quality', 'marketing', 'schedule'].includes(rs.category)
            ? rs.category
            : 'sourcing') as 'sourcing',
          probability: Math.min(5, Math.max(1, Number(rs.probability || 3))),
          impact: Math.min(5, Math.max(1, Number(rs.impact || 4))),
          priorityScore: Number(rs.probability || 3) * Number(rs.impact || 4),
          mitigation: rs.mitigation,
          ownerName: 'Founder',
          status: 'open',
        });
      }
    }

    setActiveProductScope(id);
    setShowAddModal(false);
    setAiIdeaInput('');
    setNewSku('');
    setNewName('');
    setAiDraftExtras(null);
    onToast(`Đã khởi tạo Product Workspace mới: ${newSku.toUpperCase()}.`);
  };

  return (
    <div className="space-y-6">
      {/* Global KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#0F172A] text-[#FFFFFF] rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#FFFFFF]/70">Tổng danh mục Sản phẩm</div>
          <div className="text-2xl font-extrabold tabular-nums">
            {globalMetrics.totalProducts} <span className="text-xs font-medium text-[#FFFFFF]/70">({globalMetrics.activeCount} đang bán)</span>
          </div>
          <div className="text-[11px] text-[#FFFFFF]/65 tabular-nums">{globalMetrics.shopSkuCount} SKU đang đồng bộ Shop</div>
        </div>

        <div className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#0F172A]/65">Doanh thu đơn hoàn thành (Shop)</div>
          <div className="text-xl font-extrabold font-mono tabular-nums text-[#0F172A]">
            {fmtVnd(globalMetrics.shopRevenue)}
          </div>
          <div className="text-[11px] text-[#0F172A]/60 tabular-nums">
            Quỹ tiền ròng: {fmtVnd(globalMetrics.netCash)}
          </div>
        </div>

        <div className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#0F172A]/65">Sản phẩm đang chọn (Workspace)</div>
          <div className="text-sm font-extrabold text-[#0F172A] truncate">{activeProduct.sku}</div>
          <div className="text-xs text-[#0F172A]/70 truncate">{activeProduct.name}</div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('governance')}
          className="text-left bg-[#FFFFFF]/95 border border-[#0F172A]/14 hover:border-[#0F172A] rounded-lg p-4 space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#0F172A]/65">
            <span>Project Red Threshold</span>
            {globalMetrics.redCount > 0 ? (
              <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626]" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
            )}
          </div>
          <div className="flex items-center gap-3 text-sm font-extrabold tabular-nums">
            <span className="text-[#DC2626]">{globalMetrics.redCount} Đỏ</span>
            <span className="text-[#D97706]">{globalMetrics.yellowCount} Vàng</span>
            <span className="text-[#16A34A]">{globalMetrics.greenCount} Xanh</span>
          </div>
          <div className="text-[11px] text-[#0F172A]/60">Nhấn để xem nguyên nhân & hành động</div>
        </button>
      </section>

      {/* Multi-Product Management Table */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Quản trị Đa sản phẩm (Multi-Product Workspaces)
            </h2>
            <p className="text-xs text-[#0F172A]/65 mt-0.5">
              Mỗi sản phẩm sở hữu Product DNA, BOM/Giá vốn, Nhà cung cấp, Mockup Studio 3D &amp; Lộ trình riêng — đồng bộ Real-time giữa các thiết bị.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#0F172A]/45 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm SKU, tên sản phẩm..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] w-48 focus:outline-none focus:border-[#0F172A]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductStatus)}
              className="px-2.5 py-1.5 text-xs font-semibold border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
            >
              <option value="all">Tất cả trạng thái</option>
              {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm sản phẩm mới</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                <th className="py-2.5 px-4">SKU & Tên sản phẩm</th>
                <th className="py-2.5 px-4">Trạng thái</th>
                <th className="py-2.5 px-4 text-right">Giá vốn BOM</th>
                <th className="py-2.5 px-4 text-right">Giá bán</th>
                <th className="py-2.5 px-4 text-right">Biên gộp / Lãi ròng</th>
                <th className="py-2.5 px-4 text-right">Thao tác Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
              {filteredProducts.map((prod) => {
                const econ = calculateProductUnitEconomics(prod);
                const isSelected = activeProductScope === prod.id || (activeProductScope === 'global' && activeProduct.id === prod.id);
                return (
                  <tr
                    key={prod.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#0F172A]/[0.04]' : 'hover:bg-[#0F172A]/[0.02]'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F172A]">{prod.sku}</span>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#16A34A]">
                            Đang mở
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-[#0F172A] mt-0.5">{prod.name}</div>
                      <div className="text-[11px] text-[#0F172A]/55">
                        {prod.category} · {prod.dimensions}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={prod.status}
                        onChange={(e) => {
                          updateProductWorkspace(prod.id, {status: e.target.value as ProductStatus});
                          onToast(`Đã đổi trạng thái ${prod.sku} -> ${STATUS_LABELS[e.target.value as ProductStatus]}`);
                        }}
                        className="px-2 py-1 text-xs font-semibold border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                      >
                        {Object.entries(STATUS_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A]">
                      {fmtVnd(econ.totalCogs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0F172A]">
                      {fmtVnd(prod.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <div className="font-bold text-[#0F172A]">{econ.grossMarginPct.toFixed(1)}%</div>
                      <div
                        className={`text-[11px] font-semibold ${
                          econ.netAfterAds >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {fmtVnd(econ.netAfterAds)} ({econ.netAfterAdsPct.toFixed(1)}%)
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveProductScope(prod.id);
                            onToast(`Đã chuyển Workspace sang ${prod.sku}`);
                          }}
                          className="px-2.5 py-1 rounded-md bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold hover:bg-[#1E293B] whitespace-nowrap"
                        >
                          Mở Workspace
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await syncProductFinanceToShop(prod);
                            onToast(`Đã đồng bộ ${prod.sku} sang Web Shop Manager.`);
                          }}
                          title="Đồng bộ SKU & giá sang Shop Manager"
                          className="p-1.5 rounded-md border border-[#0F172A]/20 hover:border-[#0F172A] text-[#0F172A]"
                        >
                          <Database className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const copyId = await duplicateProductWorkspace(prod.id);
                            setActiveProductScope(copyId);
                            onToast(`Đã nhân bản ${prod.sku}.`);
                          }}
                          title="Nhân bản sản phẩm"
                          className="p-1.5 rounded-md border border-[#0F172A]/20 hover:border-[#0F172A] text-[#0F172A]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {products.length > 1 && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteProductWorkspace(prod.id);
                              onToast(`Đã xóa sản phẩm ${prod.sku}.`);
                            }}
                            title="Xóa sản phẩm"
                            className="p-1.5 rounded-md border border-[#0F172A]/20 hover:border-[#DC2626] text-[#0F172A]/60 hover:text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Brand DNA & Active Product DNA Studio Reference */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#0F172A]/10">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0F172A]" />
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Hệ thống Brand DNA &amp; Product DNA (Tự động nạp vào Mockup Studio 3D &amp; Nghiên cứu)
              </h2>
              <p className="text-xs text-[#0F172A]/65 mt-0.5">
                Tách bạch DNA thương hiệu chung ({brandDna.brandName}) và DNA chi tiết của từng sản phẩm ({activeProduct.sku}) để tránh lẫn asset giữa các sản phẩm.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
            <button
              type="button"
              onClick={() => setDnaTab('product')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                dnaTab === 'product' ? 'bg-[#0F172A] text-[#FFFFFF]' : 'text-[#0F172A]/70'
              }`}
            >
              Product DNA ({activeProduct.sku})
            </button>
            <button
              type="button"
              onClick={() => setDnaTab('brand')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                dnaTab === 'brand' ? 'bg-[#0F172A] text-[#FFFFFF]' : 'text-[#0F172A]/70'
              }`}
            >
              Brand DNA ({brandDna.brandName})
            </button>
          </div>
        </div>

        {dnaTab === 'product' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            {(
              [
                {key: 'positioning', label: 'Định vị sản phẩm'},
                {key: 'targetAudience', label: 'Khách hàng mục tiêu'},
                {key: 'usp', label: 'USP / Điểm khác biệt cốt lõi'},
                {key: 'materials', label: 'Chất liệu & Linh kiện cấu thành'},
                {key: 'colorPalette', label: 'Bảng màu chuẩn'},
                {key: 'packagingSpecs', label: 'Quy cách bao bì & chống sốc'},
                {key: 'toneOfVoice', label: 'Giọng văn & cảm xúc truyền tải'},
                {key: 'lightingAndDetail', label: 'Quy chuẩn ánh sáng & chi tiết ảnh/video'},
              ] as Array<{key: keyof ProductWorkspace['productDna']; label: string}>
            ).map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">{field.label}</span>
                <textarea
                  rows={2}
                  value={activeProduct.productDna[field.key]}
                  onChange={(e) =>
                    updateProductWorkspace(activeProduct.id, {
                      productDna: {
                        ...activeProduct.productDna,
                        [field.key]: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]/75">Tên thương hiệu</span>
              <input
                type="text"
                value={brandDna.brandName}
                onChange={(e) =>
                  updateWorkspaceConfig({brandDna: {...brandDna, brandName: e.target.value}})
                }
                className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]/75">Tagline / Slogan</span>
              <input
                type="text"
                value={brandDna.tagline}
                onChange={(e) =>
                  updateWorkspaceConfig({brandDna: {...brandDna, tagline: e.target.value}})
                }
                className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]/75">Màu chủ đạo / Điểm nhấn (Hex)</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={brandDna.primaryColor}
                  onChange={(e) =>
                    updateWorkspaceConfig({brandDna: {...brandDna, primaryColor: e.target.value}})
                  }
                  className="w-1/2 px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                />
                <input
                  type="text"
                  value={brandDna.accentColor}
                  onChange={(e) =>
                    updateWorkspaceConfig({brandDna: {...brandDna, accentColor: e.target.value}})
                  }
                  className="w-1/2 px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </div>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[#0F172A]/75">Typography nhận diện</span>
              <input
                type="text"
                value={brandDna.typography}
                onChange={(e) =>
                  updateWorkspaceConfig({brandDna: {...brandDna, typography: e.target.value}})
                }
                className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-semibold text-[#0F172A]/75">Quy chuẩn Hình ảnh & Phong cách Thương hiệu</span>
              <textarea
                rows={2}
                value={brandDna.visualGuidelines}
                onChange={(e) =>
                  updateWorkspaceConfig({brandDna: {...brandDna, visualGuidelines: e.target.value}})
                }
                className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="font-semibold text-[#0F172A]/75">Quy chuẩn Bao bì Chuẩn Thương hiệu</span>
              <textarea
                rows={2}
                value={brandDna.packagingStandard}
                onChange={(e) =>
                  updateWorkspaceConfig({brandDna: {...brandDna, packagingStandard: e.target.value}})
                }
                className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </label>
          </div>
        )}
      </section>

      {/* Add New Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 p-4 flex items-center justify-center overflow-y-auto">
          <div className="bg-[#FFFFFF] rounded-xl border border-[#0F172A]/15 max-w-2xl w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#0F172A]/10 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Thêm Sản phẩm Mới & Khởi tạo Workspace</h3>
                <p className="text-xs text-[#0F172A]/60">
                  Nhập thủ công hoặc nhờ Gemini AI tự nghiên cứu đối thủ, bóc tách BOM và Product DNA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-2.5 py-1 rounded-md border border-[#0F172A]/20 text-xs font-semibold"
              >
                Đóng
              </button>
            </div>

            <div className="bg-[#0F172A]/[0.03] border border-[#0F172A]/12 rounded-lg p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Nghiên cứu & Khởi tạo tự động (tùy chọn)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={aiIdeaInput}
                  onChange={(e) => setAiIdeaInput(e.target.value)}
                  placeholder="VD: Tiểu cảnh gỗ lũa linh sam + charm mèo thần tài Tết có đèn LED..."
                  className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
                />
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleAiInitProduct}
                  className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
                >
                  {aiGenerating ? 'AI đang nghiên cứu...' : 'AI Khởi tạo dữ liệu'}
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Mã SKU *</span>
                  <input
                    type="text"
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="VD: TDM-LUA-01"
                    className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Danh mục</span>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-semibold text-[#0F172A]/75">Tên sản phẩm *</span>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="VD: Đèn Tiểu Cảnh Lũa Linh Sam & Rêu Bất Tử 12cm"
                    className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Kích thước</span>
                  <input
                    type="text"
                    value={newDimensions}
                    onChange={(e) => setNewDimensions(e.target.value)}
                    className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Lô nhập dự kiến (bộ)</span>
                  <input
                    type="number"
                    min={1}
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value || 1))}
                    className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Giá vốn mục tiêu (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value || 0))}
                    className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-[#0F172A]/75">Giá bán mục tiêu (đ)</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value || 0))}
                    className="w-full px-3 py-2 font-mono font-bold border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-semibold text-[#0F172A]/75">USP & Định vị (Product DNA)</span>
                  <input
                    type="text"
                    value={newUsp}
                    onChange={(e) => setNewUsp(e.target.value)}
                    placeholder="Điểm khác biệt so với đối thủ..."
                    className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="block space-y-1 sm:col-span-2">
                  <span className="font-semibold text-[#0F172A]/75">Chất liệu cấu tạo</span>
                  <input
                    type="text"
                    value={newMaterials}
                    onChange={(e) => setNewMaterials(e.target.value)}
                    placeholder="VD: Kính 3mm, lũa linh sam, rêu bảo tồn, charm resin..."
                    className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#0F172A]/10">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#0F172A]/20 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-bold hover:bg-[#1E293B]"
                >
                  Tạo Product Workspace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
