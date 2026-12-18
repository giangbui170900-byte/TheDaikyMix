import React, {useState} from 'react';
import {
  Check,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  MessageSquare,
  Plus,
  ShieldAlert,
  Store,
  Trash2,
} from 'lucide-react';
import {
  ALIWANGWANG_CHAT_SCRIPTS,
  SUPPLIER_VETTING_STEPS,
} from '../../data/productReportData';
import type {
  ReportProductSpec,
  ReportUserReviewState,
  SupplierShopLog,
} from '../../types/productReport';
import {
  formatVnd,
  getBillableWeightKg,
  getDimensionalWeightGram,
  getProductModeCogsVnd,
} from '../../utils/productReportFinance';

interface SupplierSourcingSectionProps {
  products: ReportProductSpec[];
  reviewState: ReportUserReviewState;
  rmbRate: number;
  copiedKey: string | null;
  onCopyText: (text: string, keyId: string) => void;
  onToggleSkuVetting: (productId: string, stepNo: string) => void;
  onAddSupplierLog: (productId: string, entry: Omit<SupplierShopLog, 'id'>) => void;
  onRemoveSupplierLog: (productId: string, logId: string) => void;
  onExportCsv: () => void;
}

export const SupplierSourcingSection: React.FC<SupplierSourcingSectionProps> = ({
  products,
  reviewState,
  rmbRate,
  copiedKey,
  onCopyText,
  onToggleSkuVetting,
  onAddSupplierLog,
  onRemoveSupplierLog,
  onExportCsv,
}) => {
  const [activeVettingSkuId, setActiveVettingSkuId] = useState<string>(products[0]?.id || 'new-aroma-crystal');
  const [shopName, setShopName] = useState<string>('');
  const [url1688, setUrl1688] = useState<string>('');
  const [quotedRmb, setQuotedRmb] = useState<string>('');
  const [moq, setMoq] = useState<string>('20');
  const [shopNote, setShopNote] = useState<string>('');

  const activeSku = products.find((p) => p.id === activeVettingSkuId) || products[0];
  const skuVettingMap =
    reviewState.vettingBySku[activeSku.id] || reviewState.vettingChecked || {};
  const skuCheckedCount = SUPPLIER_VETTING_STEPS.filter((s) => skuVettingMap[s.stepNo]).length;
  const skuShops = reviewState.supplierLogs[activeSku.id] || [];

  const handleSubmitShopLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    onAddSupplierLog(activeSku.id, {
      shopName: shopName.trim(),
      url1688: url1688.trim(),
      quotedRmb: Math.max(0, Number(quotedRmb) || activeSku.rmbMin),
      moq: Math.max(1, Number(moq) || 10),
      note: shopNote.trim(),
    });
    setShopName('');
    setUrl1688('');
    setQuotedRmb('');
    setMoq('20');
    setShopNote('');
  };

  return (
    <section id="sourcing" className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#9A6B16]">
            06B. Sổ Tay Tìm Nguồn 1688, Duyệt Xưởng Theo Từng Mã &amp; Bảng Chi Phí Quy Đổi
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#142238]">
            Từ khóa 1688, Câu Chat AliWangWang, Checklist Riêng Từng SKU &amp; Cước Thể Tích
          </h2>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#142238] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#1D4E89]" />
          <span>Tải Excel / CSV BOM &amp; Lô Nhập</span>
        </button>
      </div>

      {/* A. 1688 Keywords + Direct Search Link */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#142238]">
            1. Từ khóa Tìm Xưởng Gốc Trên 1688 (Sao chép hoặc Mở tìm trực tiếp)
          </h3>
          <span className="text-xs text-[#64748B]">Bật bộ lọc &ldquo;实力商家&rdquo; hoặc &ldquo;源头工厂&rdquo;</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] space-y-2.5">
              <div className="text-xs font-bold text-[#142238]">
                <span className="font-mono text-[#9A6B16]">{p.code}</span> · {p.name}
              </div>
              <div className="space-y-1.5">
                {p.keywords1688.map((kw) => {
                  const isCopied = copiedKey === kw;
                  const searchHref = `https://s.1688.com/selloffer/offer_search.htm?keywords=${encodeURIComponent(kw)}`;
                  return (
                    <div
                      key={kw}
                      className="flex items-center gap-1.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-2.5 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => onCopyText(kw, kw)}
                        className="flex-1 flex items-center justify-between gap-2 text-left text-xs cursor-pointer min-w-0"
                        title="Bấm để sao chép từ khóa"
                      >
                        <span className="font-mono text-[#0F1E33] truncate">{kw}</span>
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                        )}
                      </button>
                      <a
                        href={searchHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Tìm ${kw} trên 1688`}
                        className="p-1 text-[#1D4E89] hover:text-[#142238] shrink-0"
                        title="Mở trang tìm kiếm 1688"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* B. AliWangWang 4 Chinese Chat Scripts */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#9A6B16]" />
            <h3 className="text-base font-bold text-[#142238]">
              2. Bộ 4 Câu Chat Mẫu Gửi Xưởng Qua AliWangWang / WeChat (1 Chạm Sao Chép)
            </h3>
          </div>
          <span className="text-xs text-[#64748B]">Đã chuẩn hóa thuật ngữ Xưởng Gốc &amp; Đóng kiện gỗ</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ALIWANGWANG_CHAT_SCRIPTS.map((sc) => {
            const isCopied = copiedKey === sc.id;
            return (
              <div
                key={sc.id}
                className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-[#142238]">{sc.title}</div>
                  <div className="text-[11px] text-[#64748B]">{sc.useCase}</div>
                  <p className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] text-xs font-mono text-[#0F1E33] leading-relaxed">
                    {sc.chineseText}
                  </p>
                  <p className="text-[11.5px] text-[#475569] leading-relaxed">
                    <strong>Nghĩa tiếng Việt:</strong> {sc.vietnameseMeaning}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onCopyText(sc.chineseText, sc.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors cursor-pointer"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-[#D6B779]" /> : <Copy className="w-3.5 h-3.5 text-[#D6B779]" />}
                    <span>{isCopied ? 'Đã sao chép câu tiếng Trung' : 'Sao chép câu tiếng Trung'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* C. Per-SKU 7-Step Vetting Checklist + Supplier Log */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#1D4E89]" />
            <div>
              <h3 className="text-base font-bold text-[#142238]">
                3. Checklist 7 Bước Duyệt NCC &amp; Nhật Ký Shop 1688 Riêng Từng SKU
              </h3>
              <p className="text-xs text-[#64748B]">
                Chọn mã sản phẩm để đánh dấu tiến độ kiểm định mẫu &amp; lưu danh sách link xưởng tốt nhất.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg">
            {products.map((p) => {
              const count = SUPPLIER_VETTING_STEPS.filter(
                (s) => (reviewState.vettingBySku[p.id] || {})[s.stepNo]
              ).length;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveVettingSkuId(p.id)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeSku.id === p.id
                      ? 'bg-[#FFFFFF] text-[#142238] shadow-xs'
                      : 'text-[#475569] hover:text-[#142238]'
                  }`}
                >
                  {p.code} ({count}/7)
                </button>
              );
            })}
          </div>
        </div>

        {/* Supplier Logs for selected SKU */}
        <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#142238]">
              <Store className="w-4 h-4 text-[#9A6B16]" />
              <span>Danh sách Xưởng 1688 Đang Theo Dõi Cho {activeSku.code} ({skuShops.length}/3)</span>
            </div>
            <span className="text-xs font-mono tabular-nums font-semibold text-[#1D4E89]">
              Tiến độ duyệt mẫu {activeSku.code}: {skuCheckedCount}/7 bước
            </span>
          </div>

          {skuShops.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {skuShops.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-[#FFFFFF] border border-[#E2E8F0] flex flex-col justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-[#142238]">{log.shopName}</span>
                      <button
                        type="button"
                        onClick={() => onRemoveSupplierLog(activeSku.id, log.id)}
                        aria-label="Xóa xưởng"
                        className="text-[#94A3B8] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="font-mono tabular-nums text-[11px] text-[#1D4E89] font-semibold">
                      Báo giá: {log.quotedRmb} RMB (~{formatVnd(log.quotedRmb * rmbRate)}) · MOQ {log.moq}
                    </div>
                    {log.note && <div className="text-[11px] text-[#475569]">{log.note}</div>}
                  </div>
                  {log.url1688 && (
                    <a
                      href={log.url1688}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4E89] hover:underline"
                    >
                      <span>Mở link shop 1688</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {skuShops.length < 3 && (
            <form onSubmit={handleSubmitShopLog} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
              <input
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Tên xưởng / Shop 1688"
                className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg"
              />
              <input
                type="url"
                value={url1688}
                onChange={(e) => setUrl1688(e.target.value)}
                placeholder="Link 1688 (https://...)"
                className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg"
              />
              <input
                type="number"
                min={1}
                step={0.5}
                value={quotedRmb}
                onChange={(e) => setQuotedRmb(e.target.value)}
                placeholder="Giá RMB"
                className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg font-mono"
              />
              <input
                type="number"
                min={1}
                value={moq}
                onChange={(e) => setMoq(e.target.value)}
                placeholder="MOQ"
                className="sm:col-span-1 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg font-mono"
              />
              <input
                type="text"
                value={shopNote}
                onChange={(e) => setShopNote(e.target.value)}
                placeholder="Ghi chú (VD: bao kiện gỗ)"
                className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-lg"
              />
              <button
                type="submit"
                className="sm:col-span-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#D6B779]" />
                <span>Lưu</span>
              </button>
            </form>
          )}
        </div>

        {/* 7 Steps for selected SKU */}
        <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-xl overflow-hidden">
          {SUPPLIER_VETTING_STEPS.map((step) => {
            const checked = Boolean(skuVettingMap[step.stepNo]);
            return (
              <div
                key={step.stepNo}
                className={`p-4 flex flex-col lg:flex-row lg:items-start gap-4 transition-colors ${
                  checked ? 'bg-[#F0FDF4]/60' : 'bg-[#FFFFFF]'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer lg:w-1/3 shrink-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleSkuVetting(activeSku.id, step.stepNo)}
                    className="mt-1 w-4 h-4 accent-[#142238] cursor-pointer"
                  />
                  <div>
                    <div className="text-[11px] font-mono font-bold text-[#9A6B16]">
                      {activeSku.code} · {step.stepNo}
                    </div>
                    <div className="text-xs font-bold text-[#142238]">{step.title}</div>
                  </div>
                </label>
                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#64748B]">Cách kiểm tra</div>
                    <p className="mt-0.5 text-[#334155] leading-relaxed">{step.checkFocus}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#15803D]">Tiêu chuẩn đạt (Pass)</div>
                    <p className="mt-0.5 text-[#1E293B] leading-relaxed">{step.passCriteria}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#B91C1C] flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>Dấu hiệu loại ngay</span>
                    </div>
                    <p className="mt-0.5 text-[#7F1D1D] leading-relaxed">{step.redFlagToReject}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* D. Consolidated Reference Costs Table with Live RMB Rate + Turnkey Mode + Dimensional Weight */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-x-auto">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#142238]">
            4. Bảng Tổng Hợp Chi Phí &amp; Cước Quy Đổi (Tỷ giá đang tính: {rmbRate.toLocaleString('vi-VN')}đ/RMB)
          </h3>
          <span className="text-xs text-[#64748B]">
            Cân nặng tính cước lấy MAX(Cân thật, (D×R×C)/6000) theo chuẩn vận chuyển Trung–Việt
          </span>
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
              <th className="py-3 px-4 font-semibold">Mã &amp; Tên dòng</th>
              <th className="py-3 px-4 font-semibold">Phương án chọn</th>
              <th className="py-3 px-4 font-semibold text-right">Giá xưởng 1688</th>
              <th className="py-3 px-4 font-semibold text-right">Cân thật / Quy đổi</th>
              <th className="py-3 px-4 font-semibold text-right">COGS Đặt sẵn</th>
              <th className="py-3 px-4 font-semibold text-right">COGS Tự ghép</th>
              <th className="py-3 px-4 font-semibold text-right">Giá lẻ đề xuất</th>
              <th className="py-3 px-4 font-semibold text-right">Biên CM2</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {products.map((p) => {
              const mode = reviewState.sourcingStrategyBySku[p.id] || p.turnkeyVsHybrid.recommendedMode;
              const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
              const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);
              const dimGram = getDimensionalWeightGram(p);
              const billKg = getBillableWeightKg(p);
              return (
                <tr key={p.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4">
                    <span className="font-mono font-bold text-[#142238]">{p.code}</span>
                    <div className="text-[#475569]">{p.name}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold whitespace-nowrap text-[#15803D]">
                    {mode === 'turnkey' ? 'Đặt sẵn 1688' : 'Tự ghép VN'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#334155] whitespace-nowrap">
                    {p.rmbMin}–{p.rmbMax} ¥
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] whitespace-nowrap">
                    {p.weightGram}g / {dimGram}g ({billKg}kg)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#15803D] whitespace-nowrap">
                    {formatVnd(turnkeyVnd)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#475569] whitespace-nowrap">
                    {formatVnd(hybridVnd)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#1D4E89] whitespace-nowrap">
                    {formatVnd(p.retailPriceVnd)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#142238] whitespace-nowrap">
                    {p.estimatedCm2Pct}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
