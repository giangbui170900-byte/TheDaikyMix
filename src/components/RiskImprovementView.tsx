import React, {useState} from 'react';
import {
  AlertTriangle,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import type {ImprovementItem, RiskItem} from '../types/system';
import {postApiJson} from '../utils/apiClient';

interface RiskImprovementViewProps {
  onToast: (msg: string) => void;
}

type GovTab = 'thresholds' | 'risks' | 'improvements';

export default function RiskImprovementView({onToast}: RiskImprovementViewProps) {
  const {
    products,
    activeProduct,
    redThresholds,
    updateWorkspaceConfig,
    redEvaluations,
    risks,
    saveRisk,
    deleteRisk,
    improvements,
    saveImprovement,
    deleteImprovement,
    shopOrders,
    shopProducts,
  } = useWorkspace();

  const [tab, setTab] = useState<GovTab>('thresholds');
  const [aiDiagLoading, setAiDiagLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState('');

  // Risk Form state
  const [riskTitle, setRiskTitle] = useState('');
  const [riskDesc, setRiskDesc] = useState('');
  const [riskCat, setRiskCat] = useState<RiskItem['category']>('sourcing');
  const [riskProb, setRiskProb] = useState(3);
  const [riskImpact, setRiskImpact] = useState(4);
  const [riskMitigation, setRiskMitigation] = useState('');
  const [riskOwner, setRiskOwner] = useState('Founder');

  // Improvement Form state
  const [impIssue, setImpIssue] = useState('');
  const [impCause, setImpCause] = useState('');
  const [impProposal, setImpProposal] = useState('');
  const [impActions, setImpActions] = useState('');
  const [impKpi, setImpKpi] = useState('');

  const handleAddRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskTitle.trim()) {
      onToast('Nhập tên rủi ro cần theo dõi.');
      return;
    }
    await saveRisk({
      productId: activeProduct.id,
      title: riskTitle.trim(),
      description: riskDesc.trim(),
      category: riskCat,
      probability: riskProb,
      impact: riskImpact,
      priorityScore: riskProb * riskImpact,
      mitigation: riskMitigation.trim() || 'Đang theo dõi & lập phương án dự phòng',
      ownerName: riskOwner.trim() || 'Founder',
      status: 'open',
    });
    setRiskTitle('');
    setRiskDesc('');
    setRiskMitigation('');
    onToast('Đã thêm rủi ro vào sổ theo dõi.');
  };

  const handleAddImprovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!impIssue.trim()) {
      onToast('Nhập vấn đề cần cải tiến.');
      return;
    }
    await saveImprovement({
      productId: activeProduct.id,
      issue: impIssue.trim(),
      rootCause: impCause.trim(),
      proposal: impProposal.trim(),
      actions: impActions.trim(),
      kpiTarget: impKpi.trim() || 'Đo lường sau 14 ngày',
      outcome: 'Đang theo dõi',
      status: 'identified',
    });
    setImpIssue('');
    setImpCause('');
    setImpProposal('');
    setImpActions('');
    setImpKpi('');
    onToast('Đã ghi nhận đề xuất cải tiến liên tục.');
  };

  const handleRunAiDiagnostics = async () => {
    setAiDiagLoading(true);
    try {
      const json = await postApiJson<{
        data?: {
          summary?: string;
          proposals?: Array<{
            issue: string;
            rootCause: string;
            proposal: string;
            actions: string;
            kpiTarget: string;
          }>;
        };
        error?: string;
      }>(
        '/api/ai/research-product',
        {
          mode: 'diagnostics',
          context: {
            productCount: products.length,
            activeProduct: activeProduct.sku,
            redAlerts: redEvaluations.filter((e) => e.severity !== 'green'),
            openRisks: risks.filter((r) => r.status !== 'resolved').slice(0, 6),
            shopOrdersCount: shopOrders.length,
            lowStockCount: shopProducts.filter((s) => s.stock <= s.min_stock).length,
          },
        },
        {
          gasFn: 'aiResearchProduct',
          label: 'AI Chẩn đoán Vận hành',
        },
      );
      if (!json.data) {
        onToast(json.error || 'Không thể chạy AI chẩn đoán.');
        return;
      }
      setAiSummary(json.data.summary || '');
      const proposals = Array.isArray(json.data.proposals) ? json.data.proposals : [];
      for (const p of proposals.slice(0, 3)) {
        await saveImprovement({
          productId: activeProduct.id,
          issue: p.issue,
          rootCause: p.rootCause,
          proposal: p.proposal,
          actions: p.actions,
          kpiTarget: p.kpiTarget,
          outcome: 'AI đề xuất từ số liệu vận hành thực tế',
          status: 'identified',
        });
      }
      onToast(`AI đã chẩn đoán xong & thêm ${proposals.slice(0, 3).length} đề xuất cải tiến.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi kết nối AI.');
    } finally {
      setAiDiagLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
        {[
          {key: 'thresholds', label: '01. Project Red Threshold', icon: AlertTriangle},
          {key: 'risks', label: '02. Quản trị Rủi ro', icon: ShieldAlert},
          {key: 'improvements', label: '03. Cải tiến Liên tục (PDCA)', icon: Wrench},
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as GovTab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                tab === item.key ? 'bg-[#0F172A] text-[#FFFFFF]' : 'text-[#0F172A]/70 hover:text-[#0F172A]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Project Red Threshold */}
      {tab === 'thresholds' && (
        <div className="space-y-5">
          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Cấu hình Ngưỡng Đỏ Dự án (Project Red Thresholds)
              </h2>
              <p className="text-xs text-[#0F172A]/65 mt-0.5">
                Tùy chỉnh trực tiếp các ngưỡng cảnh báo tài chính, tồn kho, marketing & rủi ro — tự động tính Xanh / Vàng / Đỏ theo thời gian thực.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Vượt ngân sách max (%)</span>
                <input
                  type="number"
                  value={redThresholds.maxBudgetOverrunPct}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, maxBudgetOverrunPct: Number(e.target.value || 0)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Biên gộp tối thiểu (%)</span>
                <input
                  type="number"
                  value={redThresholds.minGrossMarginPct}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, minGrossMarginPct: Number(e.target.value || 0)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Lãi ròng sau Ads min (%)</span>
                <input
                  type="number"
                  value={redThresholds.minNetMarginAfterAdsPct}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, minNetMarginAfterAdsPct: Number(e.target.value || 0)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">KPI Ảnh/ngày tối thiểu</span>
                <input
                  type="number"
                  value={redThresholds.minDailyContentImages}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, minDailyContentImages: Number(e.target.value || 1)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">KPI Video/ngày tối thiểu</span>
                <input
                  type="number"
                  value={redThresholds.minDailyContentVideos}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, minDailyContentVideos: Number(e.target.value || 1)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Điểm rủi ro báo động</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={redThresholds.maxHighRiskScore}
                  onChange={(e) =>
                    updateWorkspaceConfig({
                      redThresholds: {...redThresholds, maxHighRiskScore: Number(e.target.value || 15)},
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
            </div>
          </section>

          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#0F172A]/10 font-bold text-sm text-[#0F172A]">
              Bảng đánh giá Tình trạng Hiện tại (Global & Theo từng Sản phẩm)
            </div>
            <div className="divide-y divide-[#0F172A]/10">
              {redEvaluations.map((ev) => (
                <div key={ev.id} className="p-4 flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-extrabold uppercase tracking-wider ${
                          ev.severity === 'red'
                            ? 'text-[#DC2626]'
                            : ev.severity === 'yellow'
                              ? 'text-[#D97706]'
                              : 'text-[#16A34A]'
                        }`}
                      >
                        {ev.severity === 'red' ? '● NGƯỠNG ĐỎ' : ev.severity === 'yellow' ? '● CẢNH BÁO VÀNG' : '● AN TOÀN XANH'}
                      </span>
                      <span className="font-mono font-bold text-[#0F172A]">{ev.scope}</span>
                      <span className="font-semibold text-[#0F172A]">{ev.metricLabel}</span>
                    </div>
                    <div className="text-xs text-[#0F172A]/75">
                      <strong>Nguyên nhân:</strong> {ev.cause} · <strong>Tác động:</strong> {ev.impact}
                    </div>
                    <div className="text-xs text-[#0F172A] font-medium">
                      <strong>Hành động đề xuất:</strong> {ev.recommendedAction}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                    <div className="font-extrabold text-[#0F172A]">{ev.currentValue}</div>
                    <div className="text-[#0F172A]/55">Chuẩn: {ev.thresholdRule}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: Risk Management */}
      {tab === 'risks' && (
        <div className="space-y-5">
          <form onSubmit={handleAddRisk} className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-3 text-xs">
            <div className="text-sm font-bold text-[#0F172A]">Ghi nhận Rủi ro mới</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="font-semibold text-[#0F172A]/75">Tên rủi ro *</span>
                <input
                  type="text"
                  value={riskTitle}
                  onChange={(e) => setRiskTitle(e.target.value)}
                  placeholder="VD: Chậm thông quan lô bể kính 1688 dịp cận Tết"
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Phân loại</span>
                <select
                  value={riskCat}
                  onChange={(e) => setRiskCat(e.target.value as RiskItem['category'])}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
                >
                  <option value="sourcing">Nguồn hàng (Sourcing)</option>
                  <option value="finance">Tài chính & Giá vốn</option>
                  <option value="logistics">Vận chuyển / Bể vỡ</option>
                  <option value="quality">Chất lượng / QC</option>
                  <option value="marketing">Marketing / Ads</option>
                  <option value="schedule">Tiến độ</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Phụ trách</span>
                <input
                  type="text"
                  value={riskOwner}
                  onChange={(e) => setRiskOwner(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Xác suất (1–5)</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={riskProb}
                  onChange={(e) => setRiskProb(Number(e.target.value || 1))}
                  className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Mức độ tác động (1–5)</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={riskImpact}
                  onChange={(e) => setRiskImpact(Number(e.target.value || 1))}
                  className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="font-semibold text-[#0F172A]/75">Phương án giảm thiểu (Mitigation)</span>
                <input
                  type="text"
                  value={riskMitigation}
                  onChange={(e) => setRiskMitigation(e.target.value)}
                  placeholder="Hành động phòng ngừa & xử lý dự phòng..."
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-bold hover:bg-[#1E293B]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Lưu Rủi ro (Điểm {riskProb * riskImpact}/25)</span>
              </button>
            </div>
          </form>

          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                    <th className="py-2.5 px-4">Rủi ro & Mô tả</th>
                    <th className="py-2.5 px-4">Loại</th>
                    <th className="py-2.5 px-4 text-center">P×I = Điểm</th>
                    <th className="py-2.5 px-4">Giảm thiểu & Phụ trách</th>
                    <th className="py-2.5 px-4">Trạng thái</th>
                    <th className="py-2.5 px-4 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/10 text-xs">
                  {risks.map((r) => (
                    <tr key={r.id} className="hover:bg-[#0F172A]/[0.02] align-top">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#0F172A]">{r.title}</div>
                        {r.description && <div className="text-[#0F172A]/65 mt-0.5">{r.description}</div>}
                      </td>
                      <td className="py-3 px-4 font-semibold uppercase text-[11px]">{r.category}</td>
                      <td className="py-3 px-4 text-center font-mono font-extrabold tabular-nums">
                        <span
                          className={
                            r.priorityScore >= redThresholds.maxHighRiskScore
                              ? 'text-[#DC2626]'
                              : r.priorityScore >= 9
                                ? 'text-[#D97706]'
                                : 'text-[#16A34A]'
                          }
                        >
                          {r.probability}×{r.impact} = {r.priorityScore}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#0F172A]/85">{r.mitigation}</div>
                        <div className="text-[11px] text-[#0F172A]/55 mt-0.5">Phụ trách: {r.ownerName}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={r.status}
                          onChange={(e) => saveRisk({...r, status: e.target.value as RiskItem['status']})}
                          className="px-2 py-1 border border-[#0F172A]/20 rounded-md bg-[#FFFFFF] font-semibold"
                        >
                          <option value="open">Đang mở</option>
                          <option value="mitigating">Đang xử lý</option>
                          <option value="escalated">Báo động</option>
                          <option value="resolved">Đã xử lý</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteRisk(r.id)}
                          className="p-1.5 rounded-md text-[#0F172A]/50 hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: Continuous Improvement */}
      {tab === 'improvements' && (
        <div className="space-y-5">
          <div className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">Cải tiến Liên tục (PDCA) & AI Chẩn đoán Số liệu</h2>
              <p className="text-xs text-[#0F172A]/65">
                Phân tích nguyên nhân gốc rễ, đề xuất cải tiến, KPI đo lường và lưu lịch sử tối ưu vận hành.
              </p>
            </div>
            <button
              type="button"
              disabled={aiDiagLoading}
              onClick={handleRunAiDiagnostics}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{aiDiagLoading ? 'AI đang phân tích...' : 'AI Chẩn đoán & Đề xuất Cải tiến'}</span>
            </button>
          </div>

          {aiSummary && (
            <div className="bg-[#0F172A] text-[#FFFFFF] rounded-lg p-4 text-xs leading-relaxed">
              <strong>Nhận định AI từ số liệu hệ thống:</strong> {aiSummary}
            </div>
          )}

          <form onSubmit={handleAddImprovement} className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-3 text-xs">
            <div className="font-bold text-sm text-[#0F172A]">Thêm đầu mục Cải tiến mới</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={impIssue}
                onChange={(e) => setImpIssue(e.target.value)}
                placeholder="Vấn đề phát hiện *"
                className="px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
              <input
                type="text"
                value={impCause}
                onChange={(e) => setImpCause(e.target.value)}
                placeholder="Nguyên nhân gốc rễ"
                className="px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
              <input
                type="text"
                value={impProposal}
                onChange={(e) => setImpProposal(e.target.value)}
                placeholder="Giải pháp cải tiến"
                className="px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
              <input
                type="text"
                value={impKpi}
                onChange={(e) => setImpKpi(e.target.value)}
                placeholder="KPI đo lường kỳ vọng"
                className="px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
              <input
                type="text"
                value={impActions}
                onChange={(e) => setImpActions(e.target.value)}
                placeholder="Hành động cụ thể cần làm"
                className="md:col-span-2 px-3 py-2 border border-[#0F172A]/20 rounded-lg"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-bold hover:bg-[#1E293B]"
              >
                Lưu Đề xuất Cải tiến
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {improvements.map((imp) => (
              <div key={imp.id} className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-sm text-[#0F172A]">{imp.issue}</div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={imp.status}
                      onChange={(e) =>
                        saveImprovement({...imp, status: e.target.value as ImprovementItem['status']})
                      }
                      className="px-2 py-1 border border-[#0F172A]/20 rounded text-[11px] font-semibold bg-[#FFFFFF]"
                    >
                      <option value="identified">Mới phát hiện</option>
                      <option value="in_progress">Đang triển khai</option>
                      <option value="verified">Đã kiểm chứng</option>
                      <option value="closed">Hoàn tất</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteImprovement(imp.id)}
                      className="p-1 text-[#0F172A]/45 hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {imp.rootCause && (
                  <div className="text-[#0F172A]/75">
                    <strong>Nguyên nhân:</strong> {imp.rootCause}
                  </div>
                )}
                {imp.proposal && (
                  <div className="text-[#0F172A]">
                    <strong>Đề xuất:</strong> {imp.proposal}
                  </div>
                )}
                {imp.actions && (
                  <div className="text-[#0F172A]/75">
                    <strong>Hành động:</strong> {imp.actions}
                  </div>
                )}
                <div className="pt-2 border-t border-[#0F172A]/10 flex flex-wrap justify-between gap-2 text-[11px] text-[#0F172A]/65">
                  <span>KPI: {imp.kpiTarget}</span>
                  <span>Kết quả: {imp.outcome}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
