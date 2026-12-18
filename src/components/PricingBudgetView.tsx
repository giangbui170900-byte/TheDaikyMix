import React, {useState} from 'react';
import {Calculator, Database, Download, Plus, Trash2} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {calculateProductUnitEconomics} from '../utils/mediaUtils';

interface PricingBudgetViewProps {
  onImportBlueprintToApp: () => void;
  onToast: (msg: string) => void;
}

const fmtVnd = (n: number) =>
  new Intl.NumberFormat('vi-VN', {maximumFractionDigits: 0}).format(Math.round(n || 0)) + ' đ';

export default function PricingBudgetView({
  onImportBlueprintToApp,
  onToast,
}: PricingBudgetViewProps) {
  const {
    products,
    activeProduct,
    setActiveProductScope,
    updateProductWorkspace,
    syncProductFinanceToShop,
  } = useWorkspace();

  const [newPartName, setNewPartName] = useState('');
  const [newPartSource, setNewPartSource] = useState('1688 / VN');
  const [newPartCost, setNewPartCost] = useState(15000);

  const [newBudCategory, setNewBudCategory] = useState('Quảng cáo');
  const [newBudItem, setNewBudItem] = useState('');
  const [newBudAmount, setNewBudAmount] = useState(500000);
  const [newBudNote, setNewBudNote] = useState('');

  const fc = activeProduct.financeConfig;
  const econ = calculateProductUnitEconomics(activeProduct);
  const totalBudget = activeProduct.budgetLines.reduce((s, b) => s + Number(b.amount || 0), 0);

  const updateFinanceField = (patch: Partial<typeof fc>) => {
    updateProductWorkspace(activeProduct.id, {
      financeConfig: {...fc, ...patch},
    });
  };

  const updateBomLine = (idx: number, patch: Partial<{part: string; source: string; cost: number}>) => {
    const nextBom = activeProduct.bomItems.map((item, i) => (i === idx ? {...item, ...patch} : item));
    const nextCost = nextBom.reduce((s, b) => s + Number(b.cost || 0), 0);
    updateProductWorkspace(activeProduct.id, {bomItems: nextBom, costPrice: nextCost});
  };

  const handleAddBomPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName.trim()) {
      onToast('Nhập tên linh kiện / chi phí BOM.');
      return;
    }
    const nextBom = [
      ...activeProduct.bomItems,
      {
        id: `${activeProduct.id}-bom-${Date.now()}`,
        part: newPartName.trim(),
        source: newPartSource.trim() || 'Nội địa',
        cost: Math.max(0, Number(newPartCost || 0)),
      },
    ];
    const nextCost = nextBom.reduce((s, b) => s + Number(b.cost || 0), 0);
    updateProductWorkspace(activeProduct.id, {bomItems: nextBom, costPrice: nextCost});
    setNewPartName('');
    onToast('Đã thêm thành phần BOM và cập nhật giá vốn.');
  };

  const removeBomLine = (idx: number) => {
    const nextBom = activeProduct.bomItems.filter((_, i) => i !== idx);
    const nextCost = nextBom.reduce((s, b) => s + Number(b.cost || 0), 0);
    updateProductWorkspace(activeProduct.id, {bomItems: nextBom, costPrice: nextCost});
  };

  const updateBudgetLine = (
    idx: number,
    patch: Partial<{category: string; item: string; amount: number; note: string}>,
  ) => {
    const nextLines = activeProduct.budgetLines.map((b, i) => (i === idx ? {...b, ...patch} : b));
    updateProductWorkspace(activeProduct.id, {budgetLines: nextLines});
  };

  const handleAddBudgetLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBudItem.trim()) {
      onToast('Nhập khoản mục ngân sách.');
      return;
    }
    const nextLines = [
      ...activeProduct.budgetLines,
      {
        id: `${activeProduct.id}-bud-${Date.now()}`,
        category: newBudCategory,
        item: newBudItem.trim(),
        amount: Math.max(0, Number(newBudAmount || 0)),
        note: newBudNote.trim() || 'Tùy chỉnh thực tế',
      },
    ];
    updateProductWorkspace(activeProduct.id, {budgetLines: nextLines});
    setNewBudItem('');
    setNewBudNote('');
    onToast('Đã thêm khoản mục ngân sách mới.');
  };

  const removeBudgetLine = (idx: number) => {
    const nextLines = activeProduct.budgetLines.filter((_, i) => i !== idx);
    updateProductWorkspace(activeProduct.id, {budgetLines: nextLines});
  };

  const downloadSkuCsv = () => {
    const header = [
      'SKU',
      'Tên sản phẩm',
      'Danh mục',
      'Kích thước',
      'Giá vốn tổng (VND)',
      'Giá bán (VND)',
      'Tổng phí sàn %',
      'Lãi gộp trước Ads',
      'Lãi ròng sau Ads',
    ];
    const rows = products.map((p) => {
      const e = calculateProductUnitEconomics(p);
      return [
        p.sku,
        p.name,
        p.category,
        p.dimensions,
        e.totalCogs,
        p.sellingPrice,
        `${e.feeRate.toFixed(1)}%`,
        e.grossProfit,
        e.netAfterAds,
      ];
    });
    const csv =
      '\uFEFF' +
      [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'THE_DAIKY_MIX_BangGiaVon_ToanBoSKU.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Đã tải xuống bảng giá vốn toàn bộ SKU (.csv).');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Tùy chỉnh Tài chính, Giá vốn BOM & Ngân sách — {activeProduct.sku}
          </h2>
          <p className="text-xs text-[#0F172A]/65 mt-0.5">
            Toàn bộ thông số chi phí, giá bán, phí sàn và ngân sách (kể cả số AI gợi ý) đều cho phép chỉnh sửa tự do & cập nhật tức thì toàn hệ thống.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={downloadSkuCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải CSV tất cả SKU</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await syncProductFinanceToShop(activeProduct);
              onToast(`Đã đồng bộ giá vốn & giá bán ${activeProduct.sku} sang Shop Manager.`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A] text-[#0F172A] text-xs font-bold hover:bg-[#0F172A]/5 whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Đồng bộ {activeProduct.sku} sang Shop</span>
          </button>
          <button
            type="button"
            onClick={onImportBlueprintToApp}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Nạp tất cả SKU & Vốn sang Shop</span>
          </button>
        </div>
      </div>

      {/* Product Selector Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {products.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveProductScope(p.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap ${
              activeProduct.id === p.id
                ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/20 hover:border-[#0F172A]'
            }`}
          >
            {p.sku} · {fmtVnd(p.sellingPrice)}
          </button>
        ))}
      </div>

      {/* Interactive Pricing & BOM Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#0F172A]/10">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-[#0F172A]">
                01. Bóc tách Giá vốn BOM (Thêm/Sửa/Xóa tự do)
              </h3>
            </div>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-semibold text-[#0F172A]">
              <input
                type="checkbox"
                checked={fc.selfAssemble}
                onChange={(e) => updateFinanceField({selfAssemble: e.target.checked})}
                className="accent-[#0F172A]"
              />
              <span>Tự lắp ráp (bỏ công thợ cuối)</span>
            </label>
          </div>

          <div className="divide-y divide-[#0F172A]/10 border border-[#0F172A]/12 rounded-lg overflow-hidden">
            {activeProduct.bomItems.map((item, idx) => {
              const isLabor = idx === activeProduct.bomItems.length - 1;
              return (
                <div
                  key={item.id}
                  className={`px-3 py-2 flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs ${
                    isLabor && fc.selfAssemble ? 'opacity-45 bg-[#0F172A]/[0.02]' : ''
                  }`}
                >
                  <input
                    type="text"
                    value={item.part}
                    onChange={(e) => updateBomLine(idx, {part: e.target.value})}
                    className="flex-1 min-w-[160px] px-2 py-1 font-semibold border border-transparent hover:border-[#0F172A]/20 focus:border-[#0F172A] rounded"
                  />
                  <input
                    type="text"
                    value={item.source}
                    onChange={(e) => updateBomLine(idx, {source: e.target.value})}
                    className="w-28 px-2 py-1 text-[11px] text-[#0F172A]/70 border border-transparent hover:border-[#0F172A]/20 focus:border-[#0F172A] rounded"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={item.cost}
                    onChange={(e) => updateBomLine(idx, {cost: Math.max(0, Number(e.target.value || 0))})}
                    className="w-24 px-2 py-1 text-right font-mono font-semibold border border-[#0F172A]/20 rounded tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removeBomLine(idx)}
                    className="p-1 text-[#0F172A]/45 hover:text-[#DC2626]"
                    title="Xóa dòng BOM"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Add new BOM line */}
          <form onSubmit={handleAddBomPart} className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={newPartName}
              onChange={(e) => setNewPartName(e.target.value)}
              placeholder="Thêm linh kiện / chi phí mới..."
              className="flex-1 min-w-[160px] px-2.5 py-1.5 border border-[#0F172A]/20 rounded-md"
            />
            <input
              type="text"
              value={newPartSource}
              onChange={(e) => setNewPartSource(e.target.value)}
              placeholder="Nguồn nhập"
              className="w-28 px-2.5 py-1.5 border border-[#0F172A]/20 rounded-md"
            />
            <input
              type="number"
              min={0}
              step={1000}
              value={newPartCost}
              onChange={(e) => setNewPartCost(Number(e.target.value || 0))}
              className="w-24 px-2.5 py-1.5 text-right font-mono border border-[#0F172A]/20 rounded-md"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm</span>
            </button>
          </form>

          {/* Fee & Pricing Grid */}
          <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Giá bán (đ)</span>
              <input
                type="number"
                step={5000}
                min={1000}
                value={activeProduct.sellingPrice}
                onChange={(e) =>
                  updateProductWorkspace(activeProduct.id, {sellingPrice: Number(e.target.value || 0)})
                }
                className="w-full px-2.5 py-1.5 font-mono font-bold border border-[#0F172A]/30 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Phí cố định (%)</span>
              <input
                type="number"
                step={0.5}
                value={fc.fixedFeePct}
                onChange={(e) => updateFinanceField({fixedFeePct: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Phí thanh toán (%)</span>
              <input
                type="number"
                step={0.5}
                value={fc.paymentFeePct}
                onChange={(e) => updateFinanceField({paymentFeePct: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Hạ tầng (đ/đơn)</span>
              <input
                type="number"
                step={500}
                value={fc.infraFeeVnd}
                onChange={(e) => updateFinanceField({infraFeeVnd: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Hoàn vỡ & Thuế (%)</span>
              <input
                type="number"
                step={0.5}
                value={fc.reserveTaxPct}
                onChange={(e) => updateFinanceField({reserveTaxPct: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Bao bì phụ thêm (đ)</span>
              <input
                type="number"
                step={1000}
                value={fc.packagingExtraVnd}
                onChange={(e) => updateFinanceField({packagingExtraVnd: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Trợ giá ship (đ/đơn)</span>
              <input
                type="number"
                step={1000}
                value={fc.shippingSubsidyVnd}
                onChange={(e) => updateFinanceField({shippingSubsidyVnd: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[11px] font-semibold text-[#0F172A]/75">Ngân sách Ads (%)</span>
              <input
                type="number"
                step={1}
                value={fc.adsPct}
                onChange={(e) => updateFinanceField({adsPct: Number(e.target.value || 0)})}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-lg tabular-nums"
              />
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={fc.voucherXtra}
              onChange={(e) => updateFinanceField({voucherXtra: e.target.checked})}
              className="accent-[#0F172A]"
            />
            <span>Tham gia gói Voucher Xtra (+{fc.voucherXtraPct}% doanh thu)</span>
          </label>
        </div>

        {/* Right: Unit Economics Summary Panel */}
        <div className="lg:col-span-5 space-y-3">
          <div className="rounded-lg bg-[#0F172A] text-[#FFFFFF] p-5 space-y-4">
            <div>
              <div className="text-xs text-[#FFFFFF]/70">{activeProduct.name}</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold font-mono tabular-nums">
                  {fmtVnd(econ.netAfterAds)}
                </span>
                <span className="text-xs font-semibold text-[#FFFFFF]/80 tabular-nums">
                  Lãi ròng sau Ads ({econ.netAfterAdsPct.toFixed(1)}%)
                </span>
              </div>
            </div>

            <div className="border-t border-[#FFFFFF]/15 pt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#FFFFFF]/70">Giá bán niêm yết</span>
                <span className="font-mono font-bold tabular-nums">{fmtVnd(econ.sellingPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#FFFFFF]/70">
                  Phí sàn + dự phòng ({econ.feeRate.toFixed(1)}% + {fmtVnd(fc.infraFeeVnd)})
                </span>
                <span className="font-mono tabular-nums">- {fmtVnd(econ.platformAndReserve)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#FFFFFF]/70">Tiền sàn giải ngân</span>
                <span className="font-mono font-semibold tabular-nums">{fmtVnd(econ.payout)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#FFFFFF]/70">Tổng Giá vốn + Đóng gói/Ship</span>
                <span className="font-mono tabular-nums">- {fmtVnd(econ.totalCogs)}</span>
              </div>
              <div className="flex justify-between border-t border-[#FFFFFF]/15 pt-2">
                <span className="font-semibold">
                  Lợi nhuận gộp trước Ads ({econ.grossMarginPct.toFixed(1)}%)
                </span>
                <span className="font-mono font-bold tabular-nums">{fmtVnd(econ.grossProfit)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#FFFFFF]/70">Chi phí Ads dự kiến ({fc.adsPct}%)</span>
                <span className="font-mono tabular-nums">- {fmtVnd(econ.adsCost)}</span>
              </div>
              <div className="flex justify-between border-t border-[#FFFFFF]/15 pt-2">
                <span className="text-[#FFFFFF]/70">ROAS hòa vốn tối thiểu</span>
                <span className="font-mono font-bold tabular-nums">{econ.breakEvenRoas.toFixed(2)}x</span>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-4 space-y-2">
            <div className="text-xs font-bold text-[#0F172A]">Tự động liên kết Ngưỡng Đỏ & Shop Manager</div>
            <p className="text-xs text-[#0F172A]/75 leading-relaxed">
              Mọi thay đổi ở bảng này lập tức cập nhật điểm <strong>Biên gộp ({econ.grossMarginPct.toFixed(1)}%)</strong> và <strong>Lãi ròng ({econ.netAfterAdsPct.toFixed(1)}%)</strong> trên Project Red Threshold & Global Dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* Editable Startup / Monthly Budget Section */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">
              02. Dự toán Ngân sách Kinh doanh — {activeProduct.sku} (Chỉnh sửa tự do)
            </h3>
            <p className="text-xs text-[#0F172A]/65 mt-0.5">
              Cho phép sửa trực tiếp từng khoản mục hoặc thêm ngân sách vận hành, quảng cáo, bao bì, dự phòng mới.
            </p>
          </div>
          <div className="text-sm font-extrabold font-mono text-[#0F172A] tabular-nums">
            Tổng ngân sách: {fmtVnd(totalBudget)}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                <th className="py-2.5 px-4 w-36">Danh mục</th>
                <th className="py-2.5 px-4">Khoản mục chi tiết</th>
                <th className="py-2.5 px-4 text-right w-40">Ngân sách (đ)</th>
                <th className="py-2.5 px-4">Ghi chú chiến lược</th>
                <th className="py-2.5 px-4 text-right w-16">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F172A]/10 text-xs">
              {activeProduct.budgetLines.map((b, idx) => (
                <tr key={b.id} className="hover:bg-[#0F172A]/[0.02]">
                  <td className="py-2.5 px-4">
                    <input
                      type="text"
                      value={b.category}
                      onChange={(e) => updateBudgetLine(idx, {category: e.target.value})}
                      className="w-full px-2 py-1 font-semibold border border-transparent hover:border-[#0F172A]/20 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-4">
                    <input
                      type="text"
                      value={b.item}
                      onChange={(e) => updateBudgetLine(idx, {item: e.target.value})}
                      className="w-full px-2 py-1 font-medium border border-transparent hover:border-[#0F172A]/20 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-4">
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={b.amount}
                      onChange={(e) => updateBudgetLine(idx, {amount: Math.max(0, Number(e.target.value || 0))})}
                      className="w-full px-2 py-1 text-right font-mono font-bold border border-[#0F172A]/20 rounded tabular-nums"
                    />
                  </td>
                  <td className="py-2.5 px-4">
                    <input
                      type="text"
                      value={b.note}
                      onChange={(e) => updateBudgetLine(idx, {note: e.target.value})}
                      className="w-full px-2 py-1 text-[#0F172A]/75 border border-transparent hover:border-[#0F172A]/20 rounded"
                    />
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => removeBudgetLine(idx)}
                      className="p-1 text-[#0F172A]/45 hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={handleAddBudgetLine} className="p-4 border-t border-[#0F172A]/10 flex flex-wrap gap-2 text-xs bg-[#0F172A]/[0.02]">
          <input
            type="text"
            value={newBudCategory}
            onChange={(e) => setNewBudCategory(e.target.value)}
            placeholder="Danh mục"
            className="w-32 px-2.5 py-1.5 border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
          />
          <input
            type="text"
            value={newBudItem}
            onChange={(e) => setNewBudItem(e.target.value)}
            placeholder="Tên khoản mục ngân sách mới..."
            className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
          />
          <input
            type="number"
            min={0}
            step={50000}
            value={newBudAmount}
            onChange={(e) => setNewBudAmount(Number(e.target.value || 0))}
            className="w-36 px-2.5 py-1.5 text-right font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
          />
          <input
            type="text"
            value={newBudNote}
            onChange={(e) => setNewBudNote(e.target.value)}
            placeholder="Ghi chú"
            className="w-48 px-2.5 py-1.5 border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm khoản chi</span>
          </button>
        </form>
      </section>

      {/* Optimal VN vs 1688 Sourcing & Pricing Calculator */}
      <VnVs1688SourcingCalculator
        activeProduct={activeProduct}
        defaultFeePlusAdsPct={Number((econ.feeRate + fc.adsPct).toFixed(1))}
        onApplyOptimalCost={(winnerLabel, landedCost, sellingPrice) => {
          const updatedBom = [
            {
              id: `${activeProduct.id}-bom-optimal-${Date.now()}`,
              part: `Phôi + VC trọn gói nguồn ${winnerLabel}`,
              source: winnerLabel,
              cost: Math.round(landedCost),
            },
          ];
          updateProductWorkspace(activeProduct.id, {
            bomItems: updatedBom,
            costPrice: Math.round(landedCost),
            sellingPrice: Math.round(sellingPrice),
          });
          onToast(
            `Đã áp nguồn tối ưu ${winnerLabel} (Giá vốn ${fmtVnd(landedCost)}, Giá bán ${fmtVnd(sellingPrice)}) vào ${activeProduct.sku}.`
          );
        }}
      />
    </div>
  );
}

interface VnVs1688CalculatorProps {
  activeProduct: ReturnType<typeof useWorkspace>['activeProduct'];
  defaultFeePlusAdsPct: number;
  onApplyOptimalCost: (winnerLabel: string, landedCost: number, sellingPrice: number) => void;
}

function VnVs1688SourcingCalculator({
  activeProduct,
  defaultFeePlusAdsPct,
  onApplyOptimalCost,
}: VnVs1688CalculatorProps) {
  const [priorityMode, setPriorityMode] = useState<'balanced' | 'margin' | 'lean_capital'>('balanced');
  const [targetSellPrice, setTargetSellPrice] = useState<number>(activeProduct.sellingPrice || 429000);
  const [totalFeeAdsPct, setTotalFeeAdsPct] = useState<number>(Math.max(15, defaultFeePlusAdsPct || 28));

  // Option A: Vietnam Domestic / Kho VN
  const [vnUnitCost, setVnUnitCost] = useState<number>(175000);
  const [vnShipPackCost, setVnShipPackCost] = useState<number>(22000);
  const [vnLossPct, setVnLossPct] = useState<number>(2);
  const [vnMoq, setVnMoq] = useState<number>(15);
  const [vnLeadDays, setVnLeadDays] = useState<number>(3);

  // Option B: 1688 China Direct Import
  const [cnPriceRmb, setCnPriceRmb] = useState<number>(36);
  const [rmbRate, setRmbRate] = useState<number>(3620);
  const [cnIntlShipCost, setCnIntlShipCost] = useState<number>(26000);
  const [cnPackCost, setCnPackCost] = useState<number>(18000);
  const [cnLossPct, setCnLossPct] = useState<number>(5);
  const [cnMoq, setCnMoq] = useState<number>(40);
  const [cnLeadDays, setCnLeadDays] = useState<number>(14);

  const calcOption = (
    baseVnd: number,
    extraVnd: number,
    lossPct: number,
    moq: number,
    leadDays: number
  ) => {
    const safeLoss = Math.min(40, Math.max(0, lossPct));
    const landedCost = (baseVnd + extraVnd) / (1 - safeLoss / 100);
    const feeAdsVnd = targetSellPrice * (Math.max(0, totalFeeAdsPct) / 100);
    const netProfitPerUnit = targetSellPrice - feeAdsVnd - landedCost;
    const netMarginPct = targetSellPrice > 0 ? (netProfitPerUnit / targetSellPrice) * 100 : 0;
    const batchCapital = landedCost * Math.max(1, moq);
    return {landedCost, netProfitPerUnit, netMarginPct, batchCapital, moq, leadDays};
  };

  const vn = calcOption(vnUnitCost, vnShipPackCost, vnLossPct, vnMoq, vnLeadDays);
  const cn = calcOption(cnPriceRmb * rmbRate, cnIntlShipCost + cnPackCost, cnLossPct, cnMoq, cnLeadDays);

  // Score calculation matching priority mode
  const vnCapitalPenalty = vn.batchCapital > 20_000_000 ? 18 : 0;
  const cnCapitalPenalty = cn.batchCapital > 20_000_000 ? 18 : 0;

  const scoreOption = (opt: typeof vn, penalty: number) => {
    if (priorityMode === 'margin') {
      return opt.netMarginPct * 2.2 - opt.leadDays * 0.25 - penalty;
    }
    if (priorityMode === 'lean_capital') {
      return (20_000_000 - opt.batchCapital) / 400_000 + opt.netMarginPct * 0.9 - opt.leadDays * 0.7 - penalty;
    }
    // balanced
    return (
      opt.netMarginPct * 1.4 +
      (20_000_000 - opt.batchCapital) / 800_000 -
      opt.leadDays * 0.45 -
      penalty
    );
  };

  const vnScore = scoreOption(vn, vnCapitalPenalty);
  const cnScore = scoreOption(cn, cnCapitalPenalty);
  const winner = vnScore >= cnScore ? 'VN' : '1688';
  const chosen = winner === 'VN' ? vn : cn;
  const runnerUp = winner === 'VN' ? cn : vn;

  const diffPerUnit = Math.abs(vn.netProfitPerUnit - cn.netProfitPerUnit);
  const diffCapital = Math.abs(vn.batchCapital - cn.batchCapital);

  const verdictReason =
    winner === 'VN'
      ? `Chốt Kho Việt Nam vì vốn lô đầu chỉ ${fmtVnd(vn.batchCapital)} (${vn.batchCapital <= 20_000_000 ? 'nằm gọn trong trần 20tr' : 'cần cân nhắc MOQ'}), hàng về sau ${vn.leadDays} ngày giúp xoay vòng vốn nhanh và giảm rủi ro vỡ đường dài (chênh lệch lãi/đơn chỉ ${fmtVnd(diffPerUnit)}).`
      : `Chốt Nhập 1688 vì lãi ròng đạt ${fmtVnd(cn.netProfitPerUnit)}/đơn (${cn.netMarginPct.toFixed(1)}%), cao hơn phương án còn lại ${fmtVnd(diffPerUnit)}/đơn, trong khi vốn lô đầu ${fmtVnd(cn.batchCapital)} vẫn hiệu quả trên vòng đời lô hàng.`;

  return (
    <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#0F172A]">
            03. Công cụ Tính Giá &amp; Chốt Nguồn Tối Ưu (Kho Việt Nam vs Nhập 1688)
          </h3>
          <p className="text-xs text-[#0F172A]/65 mt-0.5">
            Nhập báo giá từ NCC Việt Nam và link/báo giá 1688 để hệ thống tự tính giá vốn về kho, vốn lô đầu, lãi ròng và chốt phương án tối ưu cho {activeProduct.sku}.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-[#0F172A]/70">Tiêu chí ưu tiên:</span>
          <select
            value={priorityMode}
            onChange={(e) => setPriorityMode(e.target.value as 'balanced' | 'margin' | 'lean_capital')}
            className="px-2.5 py-1.5 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] font-semibold text-[#0F172A]"
          >
            <option value="balanced">Cân bằng (Biên lãi + Vốn 16–20tr)</option>
            <option value="lean_capital">Vốn tinh gọn (&le; 20 triệu) &amp; Hàng nhanh</option>
            <option value="margin">Tối đa Biên lãi ròng / đơn</option>
          </select>
        </div>
      </div>

      {/* Shared Selling & Fee Parameters */}
      <div className="px-5 py-3 bg-[#0F172A]/[0.02] border-b border-[#0F172A]/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <label className="space-y-1 block">
          <span className="font-semibold text-[#0F172A]/75">Giá bán lẻ mục tiêu (đ/sp)</span>
          <input
            type="number"
            step={5000}
            value={targetSellPrice}
            onChange={(e) => setTargetSellPrice(Math.max(0, Number(e.target.value || 0)))}
            className="w-full px-3 py-1.5 font-mono font-bold border border-[#0F172A]/20 rounded-md bg-[#FFFFFF] tabular-nums"
          />
        </label>
        <label className="space-y-1 block">
          <span className="font-semibold text-[#0F172A]/75">Tổng % Phí sàn + Ads + Dự phòng</span>
          <input
            type="number"
            step={0.5}
            value={totalFeeAdsPct}
            onChange={(e) => setTotalFeeAdsPct(Math.max(0, Number(e.target.value || 0)))}
            className="w-full px-3 py-1.5 font-mono font-bold border border-[#0F172A]/20 rounded-md bg-[#FFFFFF] tabular-nums"
          />
        </label>
        <div className="flex items-end pb-1 text-[11px] text-[#0F172A]/70">
          Chi phí sàn &amp; Ads dự kiến:{' '}
          <strong className="ml-1 font-mono text-[#0F172A]">
            {fmtVnd((targetSellPrice * totalFeeAdsPct) / 100)} / đơn
          </strong>
        </div>
      </div>

      {/* Two Side-by-side Input Columns */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Option A: VN */}
        <div
          className={`rounded-lg border p-4 space-y-3 ${
            winner === 'VN' ? 'border-[#0F172A] bg-[#0F172A]/[0.02]' : 'border-[#0F172A]/15 bg-[#FFFFFF]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0F172A]/10">
            <h4 className="text-sm font-bold text-[#0F172A]">Phương án A · Nguồn Kho Việt Nam / Tự ghép</h4>
            {winner === 'VN' && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F172A] text-[#FFFFFF]">
                ĐỀ XUẤT TỐI ƯU
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">Giá phôi tại kho VN (đ)</span>
              <input
                type="number"
                step={5000}
                value={vnUnitCost}
                onChange={(e) => setVnUnitCost(Math.max(0, Number(e.target.value || 0)))}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">Ship nội địa + Đóng gói (đ)</span>
              <input
                type="number"
                step={2000}
                value={vnShipPackCost}
                onChange={(e) => setVnShipPackCost(Math.max(0, Number(e.target.value || 0)))}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">Hao hụt / Lỗi (%)</span>
              <input
                type="number"
                step={0.5}
                value={vnLossPct}
                onChange={(e) => setVnLossPct(Math.max(0, Number(e.target.value || 0)))}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">MOQ lô đầu (sp) &amp; Số ngày về</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={vnMoq}
                  onChange={(e) => setVnMoq(Math.max(1, Number(e.target.value || 1)))}
                  title="MOQ lô đầu"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
                <input
                  type="number"
                  min={1}
                  value={vnLeadDays}
                  onChange={(e) => setVnLeadDays(Math.max(1, Number(e.target.value || 1)))}
                  title="Số ngày hàng về"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
              </div>
            </label>
          </div>
          <div className="pt-2 border-t border-[#0F172A]/10 grid grid-cols-3 gap-2 text-xs">
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Giá vốn thực/sp</div>
              <div className="font-mono font-bold text-[#0F172A] mt-0.5">{fmtVnd(vn.landedCost)}</div>
            </div>
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Lãi ròng/đơn</div>
              <div
                className={`font-mono font-bold mt-0.5 ${
                  vn.netProfitPerUnit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {fmtVnd(vn.netProfitPerUnit)} ({vn.netMarginPct.toFixed(1)}%)
              </div>
            </div>
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Vốn nhập lô đầu</div>
              <div className="font-mono font-bold text-[#0F172A] mt-0.5">{fmtVnd(vn.batchCapital)}</div>
            </div>
          </div>
        </div>

        {/* Option B: 1688 */}
        <div
          className={`rounded-lg border p-4 space-y-3 ${
            winner === '1688' ? 'border-[#0F172A] bg-[#0F172A]/[0.02]' : 'border-[#0F172A]/15 bg-[#FFFFFF]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0F172A]/10">
            <h4 className="text-sm font-bold text-[#0F172A]">Phương án B · Nhập Trực tiếp 1688 (TQ)</h4>
            {winner === '1688' && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F172A] text-[#FFFFFF]">
                ĐỀ XUẤT TỐI ƯU
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">Giá xưởng 1688 (NDT) &amp; Tỷ giá</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  step={1}
                  value={cnPriceRmb}
                  onChange={(e) => setCnPriceRmb(Math.max(0, Number(e.target.value || 0)))}
                  title="Giá NDT"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
                <input
                  type="number"
                  step={10}
                  value={rmbRate}
                  onChange={(e) => setRmbRate(Math.max(1000, Number(e.target.value || 3620)))}
                  title="Tỷ giá VNĐ/NDT"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
              </div>
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">VC TQ-VN + Đóng gói VN (đ)</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  step={2000}
                  value={cnIntlShipCost}
                  onChange={(e) => setCnIntlShipCost(Math.max(0, Number(e.target.value || 0)))}
                  title="Ship TQ-VN"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
                <input
                  type="number"
                  step={2000}
                  value={cnPackCost}
                  onChange={(e) => setCnPackCost(Math.max(0, Number(e.target.value || 0)))}
                  title="Bao bì tại VN"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
              </div>
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">Rủi ro vỡ đường dài (%)</span>
              <input
                type="number"
                step={0.5}
                value={cnLossPct}
                onChange={(e) => setCnLossPct(Math.max(0, Number(e.target.value || 0)))}
                className="w-full px-2.5 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-[#0F172A]/75 font-medium">MOQ lô đầu (sp) &amp; Số ngày về</span>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={cnMoq}
                  onChange={(e) => setCnMoq(Math.max(1, Number(e.target.value || 1)))}
                  title="MOQ 1688"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
                <input
                  type="number"
                  min={1}
                  value={cnLeadDays}
                  onChange={(e) => setCnLeadDays(Math.max(1, Number(e.target.value || 1)))}
                  title="Ngày về kho"
                  className="w-full px-2 py-1.5 font-mono border border-[#0F172A]/20 rounded-md bg-[#FFFFFF]"
                />
              </div>
            </label>
          </div>
          <div className="pt-2 border-t border-[#0F172A]/10 grid grid-cols-3 gap-2 text-xs">
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Giá vốn thực/sp</div>
              <div className="font-mono font-bold text-[#0F172A] mt-0.5">{fmtVnd(cn.landedCost)}</div>
            </div>
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Lãi ròng/đơn</div>
              <div
                className={`font-mono font-bold mt-0.5 ${
                  cn.netProfitPerUnit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {fmtVnd(cn.netProfitPerUnit)} ({cn.netMarginPct.toFixed(1)}%)
              </div>
            </div>
            <div>
              <div className="text-[#0F172A]/60 text-[11px]">Vốn nhập lô đầu</div>
              <div className="font-mono font-bold text-[#0F172A] mt-0.5">{fmtVnd(cn.batchCapital)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Verdict & Apply Banner */}
      <div className="mx-5 mb-5 p-4 rounded-lg bg-[#0F172A] text-[#FFFFFF] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#C8A24A]">
            KẾT LUẬN TỐI ƯU: CHỐT NGUỒN {winner === 'VN' ? 'KHO VIỆT NAM' : 'NHẬP TRỰC TIẾP 1688'} (Chênh lệch vốn lô: {fmtVnd(diffCapital)})
          </div>
          <p className="text-xs text-[#FFFFFF]/80 leading-relaxed">{verdictReason}</p>
          {chosen.netMarginPct < 15 && (
            <p className="text-[11px] text-amber-300 font-semibold">
              Cảnh báo biên lãi: Biên ròng hiện tại {chosen.netMarginPct.toFixed(1)}% (&lt; 15%). Nên tăng giá bán hoặc thương lượng giảm giá phôi thêm {fmtVnd(runnerUp.landedCost * 0.1)}.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            onApplyOptimalCost(
              winner === 'VN' ? 'Kho Việt Nam' : '1688 Trực tiếp',
              chosen.landedCost,
              targetSellPrice
            )
          }
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C8A24A] text-[#0F172A] text-xs font-bold hover:bg-[#d4b05c] whitespace-nowrap shrink-0"
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>Áp giá vốn tối ưu vào BOM {activeProduct.sku}</span>
        </button>
      </div>
    </section>
  );
}
