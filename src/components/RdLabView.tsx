import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  FlaskConical,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {DEFAULT_FINANCE_CONFIG} from '../data/systemDefaults';
import type {DiscoveryIdea, ProductStatus} from '../types/system';
import {postApiJson} from '../utils/apiClient';
import {generateSafeId} from '../utils/mediaUtils';

export type RdLabNavigateTarget =
  | 'global'
  | 'research'
  | 'rd_lab'
  | 'pricing'
  | 'studio'
  | 'roadmap'
  | 'governance';

interface RdLabViewProps {
  onNavigate: (tab: RdLabNavigateTarget) => void;
  onToast: (msg: string) => void;
}

const RD_GATES_STORAGE_KEY = 'tdm_rd_gates_v1';

const DIRECTOR_GATES: Array<{key: string; label: string; rule: string}> = [
  {
    key: 'unique_sku',
    label: '01. Ngoài 6 SKU hiện hữu',
    rule: 'Không trùng công năng với LumiCube, DIY Kit, LumiAroma, LumiSand hay Pha lê B2B.',
  },
  {
    key: 'shared_pkg',
    label: '02. Chung hộp Navy / Kraft B',
    rule: 'Dùng chung rập vỏ hộp Navy #0F172A hoặc Option B Kraft Window, chỉ đổi khay EPE CNC.',
  },
  {
    key: 'cm2_margin',
    label: '03. Biên CM2 >= 30%',
    rule: 'Lợi nhuận sau phí sàn TMĐT (18%) & Ads (10%) đạt tối thiểu 30% doanh thu thuần.',
  },
  {
    key: 'low_breakage',
    label: '04. An toàn ship < 1% vỡ',
    rule: 'Tách khoang thủy tinh/phụ kiện bằng mút EPE CNC 20–25mm + carton 5 lớp.',
  },
  {
    key: 'gift_evergreen',
    label: '05. Quà tặng quanh năm',
    rule: 'Có điểm cá nhân hóa (khắc laser/thiệp/hương) phù hợp sinh nhật, tân gia, B2B.',
  },
];

const QUICK_RD_DIRECTIONS: Array<{label: string; prompt: string}> = [
  {
    label: 'Đèn Thạch Cao / Selenite & Tinh Dầu Khô',
    prompt:
      'Đề xuất 3 dòng đèn decor bằng đá Selenite / thạch cao điêu khắc kết hợp tinh dầu thiên nhiên và đế gỗ cảm ứng — hoàn toàn khác 6 SKU LumiCube, LumiAroma cốc, LumiSand và Pha lê B2B.',
  },
  {
    label: 'Khung Đèn Hoa Ép Thực Vật & Đèn Nấm',
    prompt:
      'Đề xuất 3 sản phẩm quà tặng mới ngoài 6 SKU hiện hữu: khung đèn hoa lá ép khô giữa 2 lớp kính, đèn bàn nấm gốm tối giản hoặc đèn chuyển động nước/sứa cho khách nữ & cặp đôi.',
  },
  {
    label: 'Quà B2B & Desk Setup Công Nghệ Tối Giản',
    prompt:
      'Đề xuất 3 sản phẩm decor bàn làm việc & quà tặng doanh nghiệp mới ngoài 6 SKU (ví dụ đèn đồng hồ cát 15 phút, đèn hắt tường gỗ óc chó có đồng hồ/nhiệt kế, phụ kiện da & đồng để bàn).',
  },
];

function loadGateMap(): Record<string, Record<string, boolean>> {
  try {
    const raw = localStorage.getItem(RD_GATES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Record<string, boolean>>) : {};
  } catch {
    return {};
  }
}

const fmtVnd = (n: number) =>
  `${new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 0}).format(Math.round(n || 0))}đ`;

export default function RdLabView({onNavigate, onToast}: RdLabViewProps) {
  const {
    products,
    brandDna,
    discoveries,
    saveDiscovery,
    deleteDiscovery,
    createProductWorkspace,
    syncProductFinanceToShop,
    setActiveProductScope,
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState<'all' | DiscoveryIdea['status']>('all');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [gateMap, setGateMap] = useState<Record<string, Record<string, boolean>>>(() =>
    loadGateMap(),
  );

  // Manual R&D Concept Form
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualNiche, setManualNiche] = useState('Decor Ánh Sáng Mới');
  const [manualSeason, setManualSeason] = useState('Quanh năm · Sinh nhật · Tân gia');
  const [manualPrice, setManualPrice] = useState(389000);
  const [manualCost, setManualCost] = useState(168000);
  const [manualMaterials, setManualMaterials] = useState('Khung gỗ óc chó, LED 3000K, Khay EPE CNC');
  const [manualSummary, setManualSummary] = useState('');

  // Simulator & Graduation Modal state
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>(discoveries[0]?.id || '');
  const [simPrice, setSimPrice] = useState<number>(389000);
  const [simCost, setSimCost] = useState<number>(168000);
  const [simFeePct, setSimFeePct] = useState<number>(18);
  const [simAdsPct, setSimAdsPct] = useState<number>(10);
  const [gradTargetStatus, setGradTargetStatus] = useState<ProductStatus>('research');
  const [gradSkuDraft, setGradSkuDraft] = useState('');
  const [graduatingId, setGraduatingId] = useState<string | null>(null);

  const excludedSkus = useMemo(
    () =>
      products.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
      })),
    [products],
  );

  const selectedIdea = useMemo(
    () => discoveries.find((d) => d.id === selectedIdeaId) || discoveries[0] || null,
    [discoveries, selectedIdeaId],
  );

  const handleSelectIdeaForSim = (idea: DiscoveryIdea) => {
    setSelectedIdeaId(idea.id);
    setSimPrice(idea.targetPriceVnd || 389000);
    setSimCost(idea.estimatedCostVnd || 168000);
    const cleanCode = idea.niche
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5);
    setGradSkuDraft(`TDM-RD-${cleanCode || 'NEW'}`);
  };

  const simMetrics = useMemo(() => {
    const price = Math.max(10000, simPrice || 0);
    const cost = Math.max(0, simCost || 0);
    const platformFee = Math.round((price * (simFeePct || 0)) / 100);
    const adsCost = Math.round((price * (simAdsPct || 0)) / 100);
    const cm1 = price - platformFee - cost;
    const cm2 = cm1 - adsCost;
    const cm2Pct = (cm2 / price) * 100;
    const breakEvenRoas = cm1 > 0 ? price / cm1 : 0;
    return {platformFee, adsCost, cm1, cm2, cm2Pct, breakEvenRoas};
  }, [simPrice, simCost, simFeePct, simAdsPct]);

  const getIdeaGates = (idea: DiscoveryIdea): Record<string, boolean> => {
    const stored = gateMap[idea.id];
    if (stored) return stored;
    const estPrice = Math.max(1000, idea.targetPriceVnd || 350000);
    const estNet = estPrice * 0.72 - (idea.estimatedCostVnd || 165000);
    const estMargin = (estNet / estPrice) * 100;
    return {
      unique_sku: true,
      shared_pkg: true,
      cm2_margin: estMargin >= 28,
      low_breakage: true,
      gift_evergreen: true,
    };
  };

  const toggleGate = (idea: DiscoveryIdea, gateKey: string) => {
    const current = getIdeaGates(idea);
    const nextForIdea = {...current, [gateKey]: !current[gateKey]};
    const nextMap = {...gateMap, [idea.id]: nextForIdea};
    setGateMap(nextMap);
    try {
      localStorage.setItem(RD_GATES_STORAGE_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore storage quota
    }
  };

  const countPassedGates = (idea: DiscoveryIdea) => {
    const g = getIdeaGates(idea);
    return DIRECTOR_GATES.filter((gate) => Boolean(g[gate.key])).length;
  };

  const handleRunAiRdResearch = async (overridePrompt?: string) => {
    const rawPrompt =
      (overridePrompt ?? aiPrompt).trim() || QUICK_RD_DIRECTIONS[0].prompt;
    const exclusionNote = excludedSkus.map((s) => `${s.sku} (${s.name})`).join('; ');
    const fullPrompt = `${rawPrompt}\n\nQUY TẮC BẮT BUỘC: Không đề xuất lại hoặc biến tấu nhẹ các SKU đang có (${exclusionNote}). Phải là dòng sản phẩm mới thực sự, biên lãi tốt, có thể dùng chung hộp cứng Navy hoặc Option B Kraft.`;

    setAiLoading(true);
    setAiError(null);
    try {
      const res = await postApiJson<{
        data?: {ideas?: Array<Omit<DiscoveryIdea, 'id' | 'ownerId' | 'workspaceId' | 'status'>>};
        error?: string;
      }>(
        '/api/ai/research-product',
        {
          mode: 'seasonal_concepts',
          prompt: fullPrompt,
          context: {
            brand: brandDna.brandName,
            excludedSkus,
          },
        },
        {
          gasFn: 'aiResearchProduct',
          label: 'AI Phòng R&D Đề xuất Dòng Mới',
        },
      );

      if (!res.data?.ideas || res.data.ideas.length === 0) {
        const msg = res.error || 'AI chưa trả về ý tưởng R&D phù hợp. Vui lòng thử lại.';
        setAiError(msg);
        onToast(msg);
        return;
      }

      let createdFirstId = '';
      for (const idea of res.data.ideas) {
        const newId = await saveDiscovery({
          title: idea.title,
          niche: idea.niche || 'R&D Line Mới',
          seasonTag: idea.seasonTag || 'Quanh năm',
          targetPriceVnd: Number(idea.targetPriceVnd || 389000),
          estimatedCostVnd: Number(idea.estimatedCostVnd || 168000),
          demandScore: Number(idea.demandScore || 88),
          summary: idea.summary || '',
          suggestedMaterials: Array.isArray(idea.suggestedMaterials)
            ? idea.suggestedMaterials
            : [],
          status: 'idea',
        });
        if (!createdFirstId) createdFirstId = newId;
      }
      if (createdFirstId) setSelectedIdeaId(createdFirstId);
      setAiPrompt('');
      onToast(`Phòng R&D đã lưu ${res.data.ideas.length} concept sản phẩm mới ngoài 6 SKU.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối AI R&D.';
      setAiError(msg);
      onToast(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveManualConcept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      onToast('Vui lòng nhập Tên concept sản phẩm mới.');
      return;
    }
    const id = await saveDiscovery({
      title: manualTitle.trim(),
      niche: manualNiche.trim() || 'R&D Sản phẩm Mới',
      seasonTag: manualSeason.trim() || 'Quanh năm',
      targetPriceVnd: Number(manualPrice || 389000),
      estimatedCostVnd: Number(manualCost || 168000),
      demandScore: 86,
      summary:
        manualSummary.trim() ||
        'Concept nghiên cứu mới ngoài danh mục 6 SKU chuẩn, tận dụng quy chuẩn hộp Navy/Kraft.',
      suggestedMaterials: manualMaterials
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
      status: 'idea',
    });
    setSelectedIdeaId(id);
    setManualTitle('');
    setManualSummary('');
    setShowManualForm(false);
    onToast('Đã lưu Concept R&D mới vào danh sách thẩm định.');
  };

  const handleValidateToggle = async (idea: DiscoveryIdea) => {
    const nextStatus: DiscoveryIdea['status'] =
      idea.status === 'validated' ? 'idea' : 'validated';
    await saveDiscovery({...idea, status: nextStatus});
    onToast(
      nextStatus === 'validated'
        ? `Đã duyệt Giám đốc cho concept "${idea.title}".`
        : `Đã chuyển concept "${idea.title}" về trạng thái Chờ thẩm định.`,
    );
  };

  const handleGraduateConceptToSku = async (idea: DiscoveryIdea, targetStatus: ProductStatus) => {
    setGraduatingId(idea.id);
    try {
      const prodId = generateSafeId('prod');
      const rawSku =
        (selectedIdea?.id === idea.id && gradSkuDraft.trim()) ||
        `TDM-RD-${Date.now().toString().slice(-4)}`;
      const sku = rawSku.toUpperCase().replace(/\s+/g, '-');
      const finalPrice =
        selectedIdea?.id === idea.id ? simPrice : idea.targetPriceVnd || 389000;
      const finalCost =
        selectedIdea?.id === idea.id ? simCost : idea.estimatedCostVnd || 168000;

      const createdWorkspaceInput = {
        id: prodId,
        sku,
        name: idea.title,
        category: idea.niche || 'R&D Line Mới',
        status: targetStatus,
        dimensions: 'Chuẩn Studio R&D (Kiểm tra khay EPE CNC)',
        supplierSummary: '1688 Turnkey + Bao bì THE DAIKY MIX VN',
        costPrice: finalCost,
        sellingPrice: finalPrice,
        competitorPriceRange: `${fmtVnd(Math.round(finalPrice * 1.25))}`,
        minStock: 6,
        initialStock: targetStatus === 'active' ? 15 : 5,
        productDna: {
          positioning: `${idea.niche} · Mở rộng danh mục ngoài 6 SKU (${idea.seasonTag})`,
          targetAudience: 'Khách hàng tìm quà tặng decor mới lạ, cá nhân hóa & doanh nghiệp',
          usp: idea.summary,
          materials:
            (idea.suggestedMaterials || []).join(', ') ||
            'Gỗ óc chó, kính borosilicate, ánh sáng LED 3000K',
          colorPalette: `${brandDna.primaryColor}, ${brandDna.accentColor}`,
          packagingSpecs:
            'Dùng chung vỏ hộp cứng Navy #0F172A (Option A) hoặc Kraft Window (Option B) + Khay EPE CNC',
          toneOfVoice: brandDna.voiceTone,
          lightingAndDetail: 'Ánh sáng 3000K vàng ấm, tương thích nguồn USB 5V',
        },
        financeConfig: {...DEFAULT_FINANCE_CONFIG},
        bomItems: [
          {
            id: `${prodId}-b1`,
            part: 'Phôi chính & Linh kiện R&D (1688)',
            source: '1688',
            cost: Math.round(finalCost * 0.62),
          },
          {
            id: `${prodId}-b2`,
            part: 'Hộp Navy / Kraft B + Khay EPE CNC + Thiệp VN',
            source: 'Xưởng VN',
            cost: Math.max(0, finalCost - Math.round(finalCost * 0.62)),
          },
        ],
        budgetLines: [
          {
            id: `${prodId}-bud1`,
            category: 'Nhập mẫu & Test QC R&D',
            item: `Lô test ${sku} (10 bộ đầu tiên)`,
            amount: finalCost * 10,
            note: `Chuyển giao từ Phòng R&D (${idea.seasonTag})`,
          },
        ],
        competitors: [
          {
            criterion: 'Tính mới & Độc quyền',
            competitorPrimary: 'Mẫu đại trà sàn TMĐT, thiếu bao bì',
            competitorGeneric: 'Hộp carton mỏng, không khắc tên',
            theDaikyMix: 'Concept R&D riêng + Hộp Navy THE DAIKY MIX + Bảo hành 1-1',
          },
        ],
        highlights: [
          idea.summary,
          'Tương thích bao bì Navy Option A & Kraft Option B của THE DAIKY MIX',
          'Bảo hành vỡ vận chuyển 1 đổi 1 trong 24h',
        ],
        qcState: {},
        roadmapDone: {},
        roadmapNotes: {},
        roadmapCustomTasks: [],
        coverImage: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
      };

      await createProductWorkspace(createdWorkspaceInput);
      await saveDiscovery({...idea, status: 'converted', linkedProductId: prodId});
      if (targetStatus === 'active') {
        await syncProductFinanceToShop({
          ...createdWorkspaceInput,
          ownerId: 'local',
          workspaceId: 'local',
        });
      }
      setActiveProductScope(prodId);
      onToast(
        targetStatus === 'active'
          ? `Đã chuyển giao ${sku} thành SKU chính thức & đẩy lên Shop + Storefront!`
          : `Đã tạo Workspace thử nghiệm ${sku}. Bạn có thể chỉnh BOM & mở bán khi hoàn tất QC.`,
      );
    } finally {
      setGraduatingId(null);
    }
  };

  const filteredDiscoveries = useMemo(() => {
    if (statusFilter === 'all') return discoveries;
    return discoveries.filter((d) => d.status === statusFilter);
  }, [discoveries, statusFilter]);

  const rdStats = useMemo(() => {
    const validatedCount = discoveries.filter((d) => d.status === 'validated').length;
    const convertedCount = discoveries.filter((d) => d.status === 'converted').length;
    const avgScore =
      discoveries.length > 0
        ? Math.round(
            discoveries.reduce((s, d) => s + Number(d.demandScore || 0), 0) / discoveries.length,
          )
        : 0;
    return {total: discoveries.length, validatedCount, convertedCount, avgScore};
  }, [discoveries]);

  return (
    <div className="space-y-6">
      {/* Header & Exclusion Strip */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A] flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-[#C8A24A] shrink-0" />
              <span>Phòng ban Nghiên cứu &amp; R&amp;D Sản phẩm Mới</span>
            </h2>
            <p className="text-xs text-[#0F172A]/70 leading-relaxed">
              Nghiên cứu, thẩm định 5 tiêu chí Giám đốc và mô phỏng biên lợi nhuận CM2 cho các dòng sản phẩm hoàn toàn mới (nằm ngoài danh mục {products.length} SKU đang vận hành) trước khi cấp mã SKU chính thức sang Store.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showManualForm ? 'Đóng biểu mẫu' : 'Thêm Concept thủ công'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
            >
              <span>Mở Mockup Studio 3D</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#0F172A]/10">
          <div className="p-3 rounded-lg bg-[#0F172A]/[0.03] border border-[#0F172A]/10">
            <div className="text-[11px] text-[#0F172A]/60">Danh mục hiện hữu (đã khóa trùng)</div>
            <div className="text-base font-extrabold text-[#0F172A] font-mono tabular-nums mt-0.5">
              {products.length} SKU chuẩn
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#0F172A]/[0.03] border border-[#0F172A]/10">
            <div className="text-[11px] text-[#0F172A]/60">Concept R&amp;D ngoài danh mục</div>
            <div className="text-base font-extrabold text-[#0F172A] font-mono tabular-nums mt-0.5">
              {rdStats.total} ý tưởng
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#0F172A]/[0.03] border border-[#0F172A]/10">
            <div className="text-[11px] text-[#0F172A]/60">Đạt thẩm định Giám đốc</div>
            <div className="text-base font-extrabold text-[#16A34A] font-mono tabular-nums mt-0.5">
              {rdStats.validatedCount} mẫu · {rdStats.convertedCount} đã thành SKU
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#0F172A]/[0.03] border border-[#0F172A]/10">
            <div className="text-[11px] text-[#0F172A]/60">Điểm nhu cầu thị trường TB</div>
            <div className="text-base font-extrabold text-[#0F172A] font-mono tabular-nums mt-0.5">
              {rdStats.avgScore}/100
            </div>
          </div>
        </div>

        {/* Excluded SKU reference bar */}
        <div className="pt-2 border-t border-[#0F172A]/10 text-xs text-[#0F172A]/75 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-bold text-[#0F172A]">SKU hiện có (AI tự động loại trừ):</span>
          {excludedSkus.map((item, idx) => (
            <span key={item.sku} className="font-mono text-[11px]">
              {item.sku}
              {idx < excludedSkus.length - 1 ? ' ·' : ''}
            </span>
          ))}
        </div>
      </section>

      {/* Manual R&D Form */}
      {showManualForm && (
        <form
          onSubmit={handleSaveManualConcept}
          className="bg-[#FFFFFF]/95 border border-[#0F172A]/18 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#0F172A]/10 pb-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Tạo Concept R&amp;D Mới Thủ Công</h3>
            <span className="text-xs text-[#0F172A]/55">Mục tiêu biên CM2 tối thiểu 30%</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Tên sản phẩm mới</span>
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="VD: Đèn Hoa Ép Thực Vật LumiBotanical..."
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
                required
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Nhóm ngành / Niche</span>
              <input
                type="text"
                value={manualNiche}
                onChange={(e) => setManualNiche(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Dịp mở bán / Mùa vụ</span>
              <input
                type="text"
                value={manualSeason}
                onChange={(e) => setManualSeason(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Giá bán dự kiến (đ)</span>
              <input
                type="number"
                value={manualPrice}
                onChange={(e) => setManualPrice(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Giá vốn phôi + hộp dự kiến (đ)</span>
              <input
                type="number"
                value={manualCost}
                onChange={(e) => setManualCost(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Vật liệu chính (ngăn cách dấu phẩy)</span>
              <input
                type="text"
                value={manualMaterials}
                onChange={(e) => setManualMaterials(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#0F172A]">Mô tả khác biệt &amp; Lý do thắng thị trường</span>
            <textarea
              rows={2}
              value={manualSummary}
              onChange={(e) => setManualSummary(e.target.value)}
              placeholder="Mô tả điểm khác biệt so với 6 SKU hiện hữu, cách đóng gói chung hộp Navy/Kraft..."
              className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManualForm(false)}
              className="px-3.5 py-2 rounded-lg border border-[#0F172A]/20 text-xs font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B]"
            >
              Lưu vào Phòng R&amp;D
            </button>
          </div>
        </form>
      )}

      {/* AI R&D Generator + Live Margin Simulator Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: AI Research Lab */}
        <section className="xl:col-span-7 bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#C8A24A]" />
                <span>A. Trợ lý AI Nghiên cứu Concept Mới (Khác 6 SKU)</span>
              </h3>
              <p className="text-xs text-[#0F172A]/65 mt-0.5">
                Gọi Gemini Server / GAS Script Properties để tìm sản phẩm mới theo thị trường quà tặng &amp; decor 2027.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_RD_DIRECTIONS.map((dir) => (
              <button
                key={dir.label}
                type="button"
                disabled={aiLoading}
                onClick={() => handleRunAiRdResearch(dir.prompt)}
                className="px-3 py-1.5 rounded-md border border-[#0F172A]/16 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A] hover:border-[#0F172A] disabled:opacity-50 whitespace-nowrap"
              >
                {dir.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Nhập đề bài R&D mới (VD: Quà tặng nam giới văn phòng 350k-480k dễ đóng hộp Navy)..."
              className="flex-1 px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => handleRunAiRdResearch()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              <span>{aiLoading ? 'Đang phân tích...' : 'Nghiên cứu với AI'}</span>
            </button>
          </div>

          {aiError && (
            <div className="p-3 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 flex items-center justify-between gap-3 text-xs text-[#DC2626]">
              <span>{aiError}</span>
              <button
                type="button"
                onClick={() => handleRunAiRdResearch()}
                className="px-2.5 py-1 rounded bg-[#DC2626] text-[#FFFFFF] font-semibold whitespace-nowrap shrink-0"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Filter & Concept List */}
          <div className="pt-3 border-t border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
              {[
                {key: 'all', label: `Tất cả (${discoveries.length})`},
                {key: 'idea', label: 'Đang nghiên cứu'},
                {key: 'validated', label: 'Đã duyệt mẫu'},
                {key: 'converted', label: 'Đã cấp SKU'},
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key as 'all' | DiscoveryIdea['status'])}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                    statusFilter === tab.key
                      ? 'bg-[#0F172A] text-[#FFFFFF]'
                      : 'text-[#0F172A]/70 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredDiscoveries.length === 0 ? (
            <div className="p-6 text-center border border-[#0F172A]/10 rounded-lg text-xs text-[#0F172A]/60 space-y-2">
              <p>Chưa có concept R&amp;D nào trong trạng thái này.</p>
              <button
                type="button"
                onClick={() => handleRunAiRdResearch(QUICK_RD_DIRECTIONS[0].prompt)}
                className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-semibold"
              >
                Đề xuất 3 concept mới ngay
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDiscoveries.map((idea) => {
                const gates = getIdeaGates(idea);
                const passedCount = countPassedGates(idea);
                const isSelected = selectedIdea?.id === idea.id;
                const estPrice = Math.max(1000, idea.targetPriceVnd || 350000);
                const estProfit = Math.round(estPrice * 0.72 - (idea.estimatedCostVnd || 165000));
                const estMargin = Math.round((estProfit / estPrice) * 100);

                return (
                  <article
                    key={idea.id}
                    className={`p-4 rounded-lg border transition-colors space-y-3 ${
                      isSelected
                        ? 'border-[#0F172A] bg-[#0F172A]/[0.02]'
                        : 'border-[#0F172A]/14 bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="text-[11px] text-[#0F172A]/60 flex flex-wrap items-center gap-x-2">
                          <span>{idea.niche}</span>
                          <span aria-hidden="true">·</span>
                          <span>{idea.seasonTag}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Điểm nhu cầu {idea.demandScore}/100
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-semibold ${
                              idea.status === 'converted'
                                ? 'text-[#16A34A]'
                                : idea.status === 'validated'
                                  ? 'text-[#0F172A]'
                                  : 'text-[#D97706]'
                            }`}
                          >
                            {idea.status === 'converted'
                              ? 'Đã chuyển thành SKU'
                              : idea.status === 'validated'
                                ? 'Giám đốc đã duyệt'
                                : 'Chờ thẩm định'}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-[#0F172A]">{idea.title}</h4>
                      </div>

                      <div className="text-right font-mono tabular-nums text-xs shrink-0">
                        <div className="font-bold text-[#0F172A]">
                          Bán {fmtVnd(idea.targetPriceVnd)} · Vốn {fmtVnd(idea.estimatedCostVnd)}
                        </div>
                        <div className="text-[11px] text-[#16A34A]">
                          CM2 ước tính ~{estMargin}% ({fmtVnd(estProfit)}/đơn)
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-[#0F172A]/75 leading-relaxed">{idea.summary}</p>

                    {idea.suggestedMaterials && idea.suggestedMaterials.length > 0 && (
                      <div className="text-[11px] text-[#0F172A]/65">
                        <strong className="text-[#0F172A]">Vật tư cấu thành:</strong>{' '}
                        {idea.suggestedMaterials.join(' · ')}
                      </div>
                    )}

                    {/* 5 Director Gates Interactive Checklist */}
                    <div className="pt-2 border-t border-[#0F172A]/10 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#0F172A] flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Thẩm định 5 tiêu chí Giám đốc ({passedCount}/5 đạt)</span>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {DIRECTOR_GATES.map((g) => {
                          const ok = Boolean(gates[g.key]);
                          return (
                            <button
                              key={g.key}
                              type="button"
                              title={g.rule}
                              onClick={() => toggleGate(idea, g.key)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                                ok
                                  ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                                  : 'bg-[#FFFFFF] text-[#0F172A]/65 border-[#0F172A]/18 hover:border-[#0F172A]'
                              }`}
                            >
                              {ok && <Check className="w-3 h-3" />}
                              <span>{g.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="pt-2 border-t border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectIdeaForSim(idea)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap ${
                            isSelected
                              ? 'border-[#0F172A] bg-[#0F172A]/10 text-[#0F172A]'
                              : 'border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A]'
                          }`}
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          <span>Mô phỏng &amp; Cấp SKU</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleValidateToggle(idea)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                          <span>{idea.status === 'validated' ? 'Bỏ duyệt' : 'Duyệt mẫu'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={graduatingId === idea.id}
                          onClick={() => handleGraduateConceptToSku(idea, 'research')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>Chuyển thành SKU R&amp;D</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteDiscovery(idea.id)}
                        title="Xóa concept"
                        aria-label="Xóa concept"
                        className="p-1.5 rounded-md text-[#0F172A]/50 hover:text-[#DC2626] hover:bg-[#DC2626]/5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Director Margin Simulator & Direct Store Graduation */}
        <aside className="xl:col-span-5 bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4 xl:sticky xl:top-20">
          <div className="border-b border-[#0F172A]/10 pb-3">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#0F172A]" />
              <span>B. Mô phỏng Giá vốn, CM2 &amp; Chuyển giao SKU</span>
            </h3>
            <p className="text-xs text-[#0F172A]/65 mt-0.5">
              Kiểm tra ngưỡng an toàn trước khi đưa concept mới vào vận hành thực tế.
            </p>
          </div>

          {selectedIdea ? (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-[#0F172A]/[0.03] border border-[#0F172A]/10 space-y-1">
                <div className="text-[11px] text-[#0F172A]/60">Concept đang mô phỏng</div>
                <div className="text-sm font-bold text-[#0F172A]">{selectedIdea.title}</div>
                <div className="text-xs text-[#0F172A]/65">
                  Điểm thẩm định: {countPassedGates(selectedIdea)}/5 tiêu chí Giám đốc
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#0F172A]">Giá bán lẻ dự kiến (đ)</span>
                  <input
                    type="number"
                    step={5000}
                    value={simPrice}
                    onChange={(e) => setSimPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#0F172A]">Tổng COGS + Hộp Navy (đ)</span>
                  <input
                    type="number"
                    step={5000}
                    value={simCost}
                    onChange={(e) => setSimCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#0F172A]">Phí sàn TMĐT &amp; Thuế (%)</span>
                  <input
                    type="number"
                    step={0.5}
                    value={simFeePct}
                    onChange={(e) => setSimFeePct(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-[#0F172A]">Ngân sách Ads (%)</span>
                  <input
                    type="number"
                    step={1}
                    value={simAdsPct}
                    onChange={(e) => setSimAdsPct(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums border border-[#0F172A]/20 rounded-lg"
                  />
                </label>
              </div>

              {/* Financial Output Table */}
              <div className="border border-[#0F172A]/12 rounded-lg overflow-hidden text-xs">
                <div className="px-3.5 py-2 bg-[#0F172A] text-[#FFFFFF] font-bold flex justify-between">
                  <span>Chỉ số Kinh tế Đơn vị (1 đơn)</span>
                  <span className="font-mono tabular-nums">Ngưỡng Đạt &gt;= 30% CM2</span>
                </div>
                <div className="divide-y divide-[#0F172A]/10 font-mono tabular-nums">
                  <div className="px-3.5 py-2 flex justify-between">
                    <span className="font-sans text-[#0F172A]/75">Phí sàn + Dự phòng ({simFeePct}%)</span>
                    <span className="font-semibold">-{fmtVnd(simMetrics.platformFee)}</span>
                  </div>
                  <div className="px-3.5 py-2 flex justify-between">
                    <span className="font-sans text-[#0F172A]/75">Lãi gộp CM1 (trước Ads)</span>
                    <span className="font-bold text-[#0F172A]">{fmtVnd(simMetrics.cm1)}</span>
                  </div>
                  <div className="px-3.5 py-2 flex justify-between">
                    <span className="font-sans text-[#0F172A]/75">Chi phí Ads ({simAdsPct}%)</span>
                    <span className="font-semibold">-{fmtVnd(simMetrics.adsCost)}</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex justify-between bg-[#0F172A]/[0.03]">
                    <span className="font-sans font-bold text-[#0F172A]">Lãi ròng CM2 thực nhận</span>
                    <span
                      className={`font-extrabold ${
                        simMetrics.cm2Pct >= 30
                          ? 'text-[#16A34A]'
                          : simMetrics.cm2Pct >= 20
                            ? 'text-[#D97706]'
                            : 'text-[#DC2626]'
                      }`}
                    >
                      {fmtVnd(simMetrics.cm2)} ({simMetrics.cm2Pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="px-3.5 py-2 flex justify-between">
                    <span className="font-sans text-[#0F172A]/75">ROAS hòa vốn tối thiểu</span>
                    <span className="font-bold">
                      {simMetrics.breakEvenRoas > 0 ? `${simMetrics.breakEvenRoas.toFixed(2)}x` : 'Lỗ vốn'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Graduation controls */}
              <div className="pt-3 border-t border-[#0F172A]/10 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-[#0F172A]">Mã SKU mới dự kiến</span>
                    <input
                      type="text"
                      value={gradSkuDraft}
                      onChange={(e) => setGradSkuDraft(e.target.value.toUpperCase())}
                      placeholder="TDM-RD-FLOWER"
                      className="w-full px-3 py-2 text-xs font-mono border border-[#0F172A]/20 rounded-lg"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-[#0F172A]">Trạng thái khởi tạo</span>
                    <select
                      value={gradTargetStatus}
                      onChange={(e) => setGradTargetStatus(e.target.value as ProductStatus)}
                      className="w-full px-3 py-2 text-xs font-semibold border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
                    >
                      <option value="research">Đang nghiên cứu (Test mẫu)</option>
                      <option value="active">Đang kinh doanh (Đẩy Store ngay)</option>
                    </select>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={graduatingId === selectedIdea.id}
                  onClick={() => handleGraduateConceptToSku(selectedIdea, gradTargetStatus)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#C8A24A]" />
                  <span>
                    {gradTargetStatus === 'active'
                      ? 'Cấp mã SKU & Đồng bộ ngay lên Shop + Storefront'
                      : 'Chuyển thành Product Workspace (Chờ test QC)'}
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="px-3 py-1.5 rounded-md border border-[#0F172A]/20 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
                  >
                    Chi tiết BOM &amp; Giá vốn
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="px-3 py-1.5 rounded-md border border-[#0F172A]/20 text-xs font-semibold text-[#0F172A] hover:border-[#0F172A]"
                  >
                    Dựng Mockup &amp; Hộp Navy
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-[#0F172A]/60">
              Chọn một Concept R&amp;D ở cột bên trái hoặc chạy AI Nghiên cứu để mô phỏng tài chính.
            </div>
          )}

          {/* Senior Director Note */}
          <div className="p-3.5 rounded-lg border border-[#0F172A]/14 bg-[#0F172A]/[0.02] text-xs text-[#0F172A]/80 space-y-1">
            <div className="font-bold text-[#0F172A]">Nguyên tắc duyệt dòng mới của Ban Giám đốc</div>
            <p className="leading-relaxed">
              Không mở bán đại trà sản phẩm mới khi chưa đạt tối thiểu 4/5 tiêu chí thẩm định và biên CM2 &gt;= 30%. Mọi sản phẩm mới ưu tiên dùng lại khuôn vỏ hộp Navy #0F172A hoặc Option B Kraft để không đội vốn bao bì.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
