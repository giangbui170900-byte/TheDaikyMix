import React from 'react';
import {CheckCircle2, Clock, Factory} from 'lucide-react';
import type {ReportProductSpec, SourcingBuildMode} from '../../types/productReport';
import {formatVnd, getProductModeCogsVnd} from '../../utils/productReportFinance';

interface TurnkeyVsHybridSectionProps {
  products: ReportProductSpec[];
  sourcingStrategyBySku: Record<string, SourcingBuildMode>;
  rmbRate: number;
  onChangeStrategy: (productId: string, mode: SourcingBuildMode) => void;
  onApplyAllCheaperAndFaster: () => void;
}

export const TurnkeyVsHybridSection: React.FC<TurnkeyVsHybridSectionProps> = ({
  products,
  sourcingStrategyBySku,
  rmbRate,
  onChangeStrategy,
  onApplyAllCheaperAndFaster,
}) => {
  const turnkeyCheaperCount = products.filter((p) => p.turnkeyVsHybrid.cheaperAndFasterIsTurnkey).length;

  return (
    <section id="build-vs-buy" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#9A6B16]">
            06A. Phân Tích Đặt Làm Sẵn (Turnkey 1688) vs Tự Nhập Lõi &amp; Ghép Tại VN (Hybrid)
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
            So Sánh Chi Phí, Độ Dễ Vận Hành &amp; Thời Gian Triển Khai — Cái Nào Rẻ &amp; Nhanh Hơn?
          </h2>
          <p className="text-xs text-[#475569] max-w-3xl">
            Kết luận thẩm định: <strong>{turnkeyCheaperCount}/{products.length} dòng sản phẩm</strong> nên{' '}
            <strong>Đặt làm sẵn cụm chính từ xưởng gốc 1688</strong> và chỉ làm khâu bảng đồng khắc tên / nạp thẻ / bỏ hộp tại VN (2–5 phút/hộp) — vừa <strong>rẻ hơn 15%–32%</strong>, vừa{' '}
            <strong>nhanh hơn 7–14 ngày</strong> và giảm tối đa rủi ro sai khớp hoặc lỗi mạch.
          </p>
        </div>

        <button
          type="button"
          onClick={onApplyAllCheaperAndFaster}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4 text-[#D6B779]" />
          <span>Áp dụng phương án Rẻ &amp; Nhanh hơn cho cả 6 mã</span>
        </button>
      </div>

      {/* Summary Verdicts Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {products.map((p) => {
          const tv = p.turnkeyVsHybrid;
          const activeMode = sourcingStrategyBySku[p.id] || tv.recommendedMode;
          const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
          const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);
          const saveVnd = hybridVnd - turnkeyVnd;
          const saveDays = tv.hybridLeadDays - tv.turnkeyLeadDays;
          const saveMinutes = tv.hybridMinutesPerUnit - tv.turnkeyMinutesPerUnit;

          return (
            <div
              key={p.id}
              className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-[#9A6B16]">
                      {p.code} · {p.group === 'new_proposal' ? 'Đề xuất mới' : 'Ảnh gửi kèm'}
                    </div>
                    <h3 className="text-sm font-bold text-[#142238] mt-0.5">{p.name}</h3>
                  </div>

                  {/* Interactive Turnkey vs Hybrid Selector */}
                  <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeStrategy(p.id, 'turnkey')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeMode === 'turnkey'
                          ? 'bg-[#142238] text-[#FFFFFF]'
                          : 'text-[#475569] hover:text-[#142238]'
                      }`}
                    >
                      Đặt làm sẵn
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeStrategy(p.id, 'hybrid')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        activeMode === 'hybrid'
                          ? 'bg-[#142238] text-[#FFFFFF]'
                          : 'text-[#475569] hover:text-[#142238]'
                      }`}
                    >
                      Tự ghép VN
                    </button>
                  </div>
                </div>

                {/* Comparison columns */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div
                    className={`p-3.5 rounded-lg border space-y-1.5 ${
                      activeMode === 'turnkey'
                        ? 'bg-[#F0FDF4]/70 border-[#86EFAC]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#15803D] flex items-center gap-1.5">
                        <Factory className="w-3.5 h-3.5" />
                        <span>Đặt Làm Sẵn (1688)</span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#142238]">
                        {formatVnd(turnkeyVnd)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#334155]">
                      Về hàng: {tv.turnkeyLeadDays} ngày · Xử lý: {tv.turnkeyMinutesPerUnit} phút/hộp · Độ nhàn:{' '}
                      {tv.turnkeyEaseScore}/10
                    </div>
                    <p className="text-[11.5px] text-[#334155] leading-relaxed">{tv.turnkeySummary}</p>
                  </div>

                  <div
                    className={`p-3.5 rounded-lg border space-y-1.5 ${
                      activeMode === 'hybrid'
                        ? 'bg-[#FBF8F1] border-[#D6B779]'
                        : 'bg-[#F8FAFC] border-[#E2E8F0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#475569] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Tự Nhập Lõi &amp; Ghép VN</span>
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[#142238]">
                        {formatVnd(hybridVnd)}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      Về hàng: {tv.hybridLeadDays} ngày · Xử lý: {tv.hybridMinutesPerUnit} phút/hộp · Độ nhàn:{' '}
                      {tv.hybridEaseScore}/10
                    </div>
                    <p className="text-[11.5px] text-[#475569] leading-relaxed">{tv.hybridSummary}</p>
                  </div>
                </div>
              </div>

              {/* Action Note Box */}
              <div className="p-3.5 rounded-lg bg-[#FBF8F1] border border-[#E5D3A3] space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#142238]">{tv.verdictLabel}</span>
                  <span className="font-mono tabular-nums font-semibold text-[#15803D]">
                    Tiết kiệm: {saveVnd > 0 ? `${formatVnd(saveVnd)}/bộ` : 'Tương đương'} · Nhanh hơn {saveDays} ngày · Giảm{' '}
                    {saveMinutes} phút công/đơn
                  </span>
                </div>
                <p className="text-xs text-[#334155] leading-relaxed">{tv.actionNote}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
