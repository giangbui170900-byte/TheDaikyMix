import React, {useMemo} from 'react';
import {Check, Scale, Sliders, Wallet} from 'lucide-react';
import type {
  ReportProductSpec,
  ReportUserReviewState,
  ReportViewMode,
  ScoringWeights,
} from '../../types/productReport';
import {
  computeWeightedScore,
  formatVnd,
  getBillableWeightKg,
  getProductModeCogsVnd,
} from '../../utils/productReportFinance';

interface DecisionRoomSectionProps {
  products: ReportProductSpec[];
  reviewState: ReportUserReviewState;
  viewMode: ReportViewMode;
  rmbRate: number;
  onUpdateWeights: (weights: ScoringWeights) => void;
  onToggleCompareSku: (productId: string) => void;
  onSelectProduct: (productId: string) => void;
}

export const DecisionRoomSection: React.FC<DecisionRoomSectionProps> = ({
  products,
  reviewState,
  viewMode,
  rmbRate,
  onUpdateWeights,
  onToggleCompareSku,
  onSelectProduct,
}) => {
  const isPartner = viewMode === 'partner';
  const weights = reviewState.scoringWeights;

  const rankedProducts = useMemo(() => {
    return [...products]
      .map((p) => ({
        product: p,
        score: computeWeightedScore(p, weights),
      }))
      .sort((a, b) => b.score - a.score);
  }, [products, weights]);

  const compareProducts = useMemo(() => {
    const selected = products.filter((p) => reviewState.compareSkuIds.includes(p.id));
    if (selected.length >= 2) return selected.slice(0, 3);
    return products.slice(0, 3);
  }, [products, reviewState.compareSkuIds]);

  const approvedProducts = useMemo(
    () => products.filter((p) => reviewState.decisions[p.id] === 'approved_sample'),
    [products, reviewState.decisions]
  );

  // Batch 1 sample + production capital planner
  const budgetSummary = useMemo(() => {
    let sampleBudgetVnd = 0;
    let batch30BudgetVnd = 0;
    let totalSampleUnits = 0;
    let totalBatchUnits = 0;

    const rows = approvedProducts.map((p) => {
      const mode = reviewState.sourcingStrategyBySku[p.id] || p.turnkeyVsHybrid.recommendedMode;
      const unitCogs = getProductModeCogsVnd(p, mode, rmbRate);
      const sampleUnits = 3;
      const batchUnits = 30;
      const sampleAirReserve = sampleUnits * (unitCogs + 22000); // Express air fee per sample
      const batchTierDiscount = (100 - p.moqTierDiscountPct.moq50 * 0.6) / 100;
      const batchCost = Math.round(batchUnits * unitCogs * batchTierDiscount);
      sampleBudgetVnd += sampleAirReserve;
      batch30BudgetVnd += batchCost;
      totalSampleUnits += sampleUnits;
      totalBatchUnits += batchUnits;
      return {
        product: p,
        mode,
        unitCogs,
        sampleCost: sampleAirReserve,
        batchCost,
      };
    });

    const reserveBufferVnd = Math.round((sampleBudgetVnd + batch30BudgetVnd) * 0.05);

    return {
      rows,
      sampleBudgetVnd,
      batch30BudgetVnd,
      reserveBufferVnd,
      totalSampleUnits,
      totalBatchUnits,
    };
  }, [approvedProducts, reviewState.sourcingStrategyBySku, rmbRate]);

  const weightTotal = weights.margin + weights.copyright + weights.shipping + weights.ltv + weights.dna;

  if (isPartner) {
    // Partner Mode shows concise Side-by-Side Comparison without cost/COGS/margin/internal notes
    return (
      <section id="decision" className="space-y-5">
        <div>
          <div className="text-xs font-semibold text-[#9A6B16]">
            03. Đối chiếu Nhanh Danh mục Sản phẩm Đề xuất Hợp tác
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
            So sánh Thông số, Giá Bán lẻ Đề xuất &amp; Giá Trị Tặng Kèm
          </h2>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#142238] text-[#FFFFFF]">
                <th className="py-3 px-4 font-semibold w-48">Tiêu chí</th>
                {compareProducts.map((p) => (
                  <th key={p.id} className="py-3 px-4 font-semibold">
                    {p.code} · {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              <tr>
                <td className="py-3 px-4 font-semibold text-[#475569]">Kích thước &amp; Trọng lượng</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono tabular-nums text-[#142238]">
                    {p.dimensions} · {p.weightGram}g
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#475569]">Giá bán lẻ niêm yết</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono tabular-nums font-bold text-[#1D4E89]">
                    {formatVnd(p.retailPriceVnd)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#475569]">Giá B2B (≥50 hộp)</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-3 px-4 font-mono tabular-nums font-bold text-[#9A6B16]">
                    {formatVnd(p.b2bPriceVnd)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-[#475569]">Điểm nhấn Quà tặng</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-3 px-4 text-[#334155] leading-relaxed">
                    {p.differentiationNote}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section id="decision" className="space-y-6">
      <div>
        <div className="text-xs font-semibold text-[#9A6B16]">
          03. Phòng Ra Quyết Định: Chấm Điểm Trọng Số · So Sánh Đối Đầu · Dự Trù Vốn Đợt 1
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
          Xếp hạng Khoa học &amp; Dự toán Ngân sách Theo Các Dòng Đã Chọn Nhập Mẫu
        </h2>
      </div>

      {/* A. WEIGHTED SCORING MATRIX + B. FIRST BATCH BUDGET */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Weighted Scoring (7 cols) */}
        <div className="xl:col-span-7 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#1D4E89]" />
              <h3 className="text-base font-bold text-[#142238]">
                A. Ma trận Chấm Điểm Theo Trọng Số Mục Tiêu (/100)
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">
              Tổng trọng số: {weightTotal} điểm
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(
              [
                {key: 'margin', label: 'Biên lãi CM2'},
                {key: 'copyright', label: 'An toàn bản quyền'},
                {key: 'shipping', label: 'An toàn ship'},
                {key: 'ltv', label: 'Mua lại (LTV)'},
                {key: 'dna', label: 'Hợp DNA Navy'},
              ] as {key: keyof ScoringWeights; label: string}[]
            ).map((item) => (
              <div key={item.key} className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[#475569]">{item.label}</span>
                  <span className="font-mono tabular-nums font-bold text-[#142238]">
                    {weights[item.key]}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={5}
                  value={weights[item.key]}
                  onChange={(e) =>
                    onUpdateWeights({...weights, [item.key]: Number(e.target.value)})
                  }
                  className="w-full accent-[#142238] cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="border border-[#E2E8F0] rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                  <th className="py-2.5 px-3 font-semibold">Hạng</th>
                  <th className="py-2.5 px-3 font-semibold">Mã &amp; Tên dòng</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Điểm tổng</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Bản quyền</th>
                  <th className="py-2.5 px-3 font-semibold text-right">LTV</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Chọn so sánh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rankedProducts.map(({product, score}, idx) => {
                  const inCompare = reviewState.compareSkuIds.includes(product.id);
                  return (
                    <tr key={product.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#9A6B16]">#{idx + 1}</td>
                      <td
                        className="py-2.5 px-3 cursor-pointer"
                        onClick={() => onSelectProduct(product.id)}
                      >
                        <div className="font-semibold text-[#142238] hover:underline">
                          {product.code} · {product.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#142238]">
                        {score.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155]">
                        {product.scoringBaseline.copyrightScore}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155]">
                        {product.scoringBaseline.ltvScore}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleCompareSku(product.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                            inCompare
                              ? 'bg-[#142238] text-[#FFFFFF] border-[#142238]'
                              : 'bg-[#FFFFFF] text-[#475569] border-[#CBD5E1] hover:border-[#142238]'
                          }`}
                        >
                          {inCompare && <Check className="w-3 h-3 text-[#D6B779]" />}
                          <span>{inCompare ? 'Đang so' : 'So sánh'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: First Batch Sample & Lot 1 Budget Planner (5 cols) */}
        <div className="xl:col-span-5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#9A6B16]" />
              <h3 className="text-base font-bold text-[#142238]">
                B. Dự trù Ngân sách Test Mẫu &amp; Lô 1
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
              {approvedProducts.length} mã đã duyệt
            </span>
          </div>

          {approvedProducts.length === 0 ? (
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#64748B]">
              Chưa có dòng sản phẩm nào ở trạng thái &ldquo;Duyệt nhập mẫu&rdquo;. Hãy chọn trạng thái duyệt ở Module 02
              để tự động tính tổng vốn đợt 1.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg bg-[#FBF8F1] border border-[#D6B779]/60">
                  <div className="text-[11px] font-medium text-[#9A6B16]">
                    Vốn Test Mẫu ngay ({budgetSummary.totalSampleUnits} bộ · 3 bộ/mã)
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#142238]">
                    {formatVnd(budgetSummary.sampleBudgetVnd)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <div className="text-[11px] font-medium text-[#475569]">
                    Vốn Lô 1 ({budgetSummary.totalBatchUnits} bộ · 30 bộ/mã)
                  </div>
                  <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#1D4E89]">
                    {formatVnd(budgetSummary.batch30BudgetVnd)}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg text-xs">
                {budgetSummary.rows.map((r) => (
                  <div key={r.product.id} className="p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-[#142238] truncate">
                        {r.product.code} ({r.mode === 'turnkey' ? 'Đặt sẵn' : 'Tự ghép VN'})
                      </div>
                      <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                        COGS {formatVnd(r.unitCogs)} · 3 mẫu: {formatVnd(r.sampleCost)}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="font-bold text-[#142238]">{formatVnd(r.batchCost)}</div>
                      <div className="text-[11px] text-[#64748B]">30 bộ</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs text-[#475569] flex items-center justify-between pt-1">
                <span>Dự phòng rủi ro / đổi mẫu (5%):</span>
                <span className="font-mono tabular-nums font-bold text-[#142238]">
                  {formatVnd(budgetSummary.reserveBufferVnd)}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* C. SIDE-BY-SIDE 2-3 SKU COMPARISON MATRIX */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#142238]" />
            <h3 className="text-base font-bold text-[#142238]">
              C. Bảng So Sánh Đối Đầu Trực Tiếp ({compareProducts.length} SKU đang chọn)
            </h3>
          </div>
          <span className="text-xs text-[#64748B]">Bấm nút &ldquo;So sánh&rdquo; ở bảng xếp hạng trên để thay đổi 2–3 mã</span>
        </div>

        <div className="border border-[#E2E8F0] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#142238] text-[#FFFFFF]">
                <th className="py-3 px-4 font-semibold w-52">Chỉ tiêu đánh giá</th>
                {compareProducts.map((p) => (
                  <th key={p.id} className="py-3 px-4 font-semibold min-w-[210px]">
                    {p.code} · {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Phương án tối ưu &amp; Giá vốn</td>
                {compareProducts.map((p) => {
                  const mode = reviewState.sourcingStrategyBySku[p.id] || p.turnkeyVsHybrid.recommendedMode;
                  const cogs = getProductModeCogsVnd(p, mode, rmbRate);
                  return (
                    <td key={p.id} className="py-2.5 px-4 font-mono tabular-nums font-bold text-[#142238]">
                      {formatVnd(cogs)} ({mode === 'turnkey' ? 'Đặt sẵn 1688' : 'Tự ghép VN'})
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Giá bán lẻ / Biên CM2</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-2.5 px-4 font-mono tabular-nums text-[#15803D] font-bold">
                    {formatVnd(p.retailPriceVnd)} · {p.estimatedCm2Pct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Trọng lượng thật vs Quy đổi cước</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-2.5 px-4 font-mono tabular-nums text-[#334155]">
                    {(p.weightGram / 1000).toFixed(2)}kg thật · Tính cước {getBillableWeightKg(p)}kg
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Thời gian về hàng &amp; Công kho VN</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-2.5 px-4 font-mono tabular-nums text-[#334155]">
                    {p.turnkeyVsHybrid.turnkeyLeadDays} ngày · {p.turnkeyVsHybrid.turnkeyMinutesPerUnit} phút/hộp
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Dự phòng hoàn vỡ &amp; Đổi trả</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-2.5 px-4 font-mono tabular-nums text-[#B45309] font-semibold">
                    {p.defectAndReturnPct}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-[#475569]">Khách quay lại mua lại (12 tháng)</td>
                {compareProducts.map((p) => (
                  <td key={p.id} className="py-2.5 px-4 text-[#142238] leading-relaxed">
                    {p.repeatPotentialScore}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
