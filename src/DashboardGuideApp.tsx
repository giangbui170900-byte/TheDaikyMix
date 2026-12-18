import React, {useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  Check,
  Copy,
  FileSpreadsheet,
  Loader2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  EXECUTIVE_DASHBOARD_GAS_SCRIPT,
  EXECUTIVE_DASHBOARD_STEPS,
} from './data/supplierRfqDefaults';

const DASHBOARD_GUIDE_CHECK_KEY = 'tdm_dashboard_guide_checked_v1';

export default function DashboardGuideApp() {
  const [exportingDashXlsx, setExportingDashXlsx] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [stepFilter, setStepFilter] = useState<'all' | 'pending' | 'done'>('all');

  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(DASHBOARD_GUIDE_CHECK_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(DASHBOARD_GUIDE_CHECK_KEY, JSON.stringify(checkedSteps));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedSteps]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleCopyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(`Đã sao chép ${label}`);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setErrorMsg('Trình duyệt chưa cấp quyền clipboard. Vui lòng chọn đoạn mã và nhấn Ctrl+C.');
    }
  };

  const handleExportDashboardXlsx = async () => {
    setExportingDashXlsx(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/rfq/export/dashboard-xlsx', {method: 'POST'});
      if (!res.ok) throw new Error('Không thể tạo file Excel mẫu Dashboard.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'THE_DAIKY_MIX_Dashboard_V2_Template.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Đã tải file Excel mẫu Executive Dashboard V2 (.xlsx)');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi tải file mẫu Dashboard.');
    } finally {
      setExportingDashXlsx(false);
    }
  };

  const completedGuideCount = useMemo(
    () => EXECUTIVE_DASHBOARD_STEPS.filter((s) => checkedSteps[s.stepNumber]).length,
    [checkedSteps]
  );

  const visibleSteps = useMemo(() => {
    if (stepFilter === 'all') return EXECUTIVE_DASHBOARD_STEPS;
    if (stepFilter === 'done') return EXECUTIVE_DASHBOARD_STEPS.filter((s) => checkedSteps[s.stepNumber]);
    return EXECUTIVE_DASHBOARD_STEPS.filter((s) => !checkedSteps[s.stepNumber]);
  }, [stepFilter, checkedSteps]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1E33] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* TOP BAR CONTRACT: 3 ZONES ONLY */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="/dashboard-guide.html"
            className="text-[17px] font-bold tracking-tight text-[#142238] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX · Dashboard A–Z
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B]" aria-label="Điều hướng nhanh">
            <a href="#mau-thiet-ke" className="hover:text-[#142238] transition-colors whitespace-nowrap shrink-0">
              Mẫu Thiết Kế V2
            </a>
            <a href="#huong-dan-7-buoc" className="hover:text-[#142238] transition-colors whitespace-nowrap shrink-0">
              Quy Trình 7 Bước
            </a>
            <a href="#script-gas" className="hover:text-[#142238] transition-colors whitespace-nowrap shrink-0">
              Script Tự Dựng GAS
            </a>
            <a href="/supplier-rfq.html" className="hover:text-[#142238] transition-colors whitespace-nowrap shrink-0">
              Đặt Hàng NCC
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={exportingDashXlsx}
              onClick={handleExportDashboardXlsx}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {exportingDashXlsx ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#D6B779]" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-[#D6B779]" />
              )}
              <span>Tải File Mẫu (.xlsx)</span>
            </button>
          </div>
        </div>
      </header>

      {(toastMsg || errorMsg) && (
        <div className="max-w-[1440px] w-full mx-auto px-6 pt-4">
          {errorMsg && (
            <div className="px-4 py-2.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-xs text-[#991B1B] flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {toastMsg && (
            <div className="px-4 py-2.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-xs text-[#166534] flex items-center justify-between gap-3">
              <span>{toastMsg}</span>
              <button type="button" onClick={() => setToastMsg(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        {/* SECTION 1: APPROVED EXECUTIVE DASHBOARD V2 MOCKUP */}
        <section id="mau-thiet-ke" className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl overflow-hidden">
          <div className="p-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-[#142238]">
                Cẩm Nang Dựng Executive Command Dashboard V2 Từ A–Z
              </h1>
              <p className="text-xs text-[#475569] mt-1">
                Thiết kế khớp chính xác 11+ tab thật của file{' '}
                <span className="font-mono font-semibold text-[#142238]">
                  The Daiky Mix SMART SHOP MANAGER DATABASE_1
                </span>{' '}
                (Orders, OrderItems, Products, Inventory, Finance, Reservations, StoreAnalytics).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleCopyText('gas-top', EXECUTIVE_DASHBOARD_GAS_SCRIPT, 'Script GAS Tự Dựng Dashboard')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#142238] hover:bg-[#1D4E89] text-xs font-semibold text-[#FFFFFF] cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedKey === 'gas-top' ? (
                  <Check className="w-3.5 h-3.5 text-[#D6B779]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#D6B779]" />
                )}
                <span>Copy Script GAS Tự Dựng 5 Giây</span>
              </button>
            </div>
          </div>

          <div className="p-5 bg-[#F8FAFC] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-8">
              <div className="relative group rounded-lg overflow-hidden border border-[#CBD5E1] bg-[#FFFFFF]">
                <img
                  src="/src/assets/images/dashboard_executive_final_1796462123548.jpg"
                  alt="Mẫu thiết kế Executive Command Dashboard V2 THE DAIKY MIX"
                  referrerPolicy="no-referrer"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full h-auto object-cover cursor-zoom-in"
                />
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142238]/85 text-[#FFFFFF] text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Phóng to ảnh mẫu</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1]">
                <div className="font-bold text-[#142238]">Tiến độ tự dựng của bạn</div>
                <div className="mt-1 font-mono text-lg font-bold text-[#1D4E89] tabular-nums">
                  {completedGuideCount}/{EXECUTIVE_DASHBOARD_STEPS.length} bước hoàn tất
                </div>
                <div className="mt-2 h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#142238] transition-all"
                    style={{
                      width: `${Math.round((completedGuideCount / EXECUTIVE_DASHBOARD_STEPS.length) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] space-y-2">
                <div className="font-bold text-[#142238]">Bản đồ 4 tầng (Tọa độ A1:P26)</div>
                <div className="text-[#475569]">
                  <span className="font-mono font-semibold text-[#142238]">A1:P2</span> · Thanh lọc Period / Channel / FX CNY
                </div>
                <div className="text-[#475569]">
                  <span className="font-mono font-semibold text-[#142238]">A3:P6</span> · 5 KPI (Revenue, Profit, Cashflow, Orders, Views)
                </div>
                <div className="text-[#475569]">
                  <span className="font-mono font-semibold text-[#142238]">A8:P16</span> · Combo Chart + Donut Kênh + Phễu Storefront
                </div>
                <div className="text-[#475569]">
                  <span className="font-mono font-semibold text-[#142238]">A18:P26</span> · Tồn kho 6 SKU + Cơ cấu Chi phí &amp; Action Queue
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STEP FILTER TOOLBAR */}
        <section id="huong-dan-7-buoc" className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#142238]">
            Chi Tiết 7 Bước Thực Hành Trên Google Sheets
          </h2>
          <div className="flex items-center gap-1 p-1 bg-[#E2E8F0]/70 rounded-lg">
            {(
              [
                {key: 'all', label: `Tất cả (${EXECUTIVE_DASHBOARD_STEPS.length})`},
                {
                  key: 'pending',
                  label: `Chưa làm (${EXECUTIVE_DASHBOARD_STEPS.length - completedGuideCount})`,
                },
                {key: 'done', label: `Đã xong (${completedGuideCount})`},
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStepFilter(f.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  stepFilter === f.key
                    ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold'
                    : 'text-[#475569] hover:text-[#142238]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        {/* STEP-BY-STEP INSTRUCTIONS */}
        <section className="space-y-4">
          {visibleSteps.map((step) => {
            const isDone = Boolean(checkedSteps[step.stepNumber]);
            return (
              <article
                key={step.stepNumber}
                className={`bg-[#FFFFFF] border rounded-xl p-5 space-y-4 transition-colors ${
                  isDone ? 'border-[#86EFAC]' : 'border-[#CBD5E1]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-xs text-[#64748B]">
                      <span className="font-mono font-bold text-[#142238]">Bước {step.stepNumber}</span>
                      <span>/</span>
                      <span className="font-mono">{step.targetRange}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#142238]">{step.title}</h3>
                    <p className="text-xs text-[#475569]">{step.summary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setCheckedSteps((prev) => ({
                        ...prev,
                        [step.stepNumber]: !prev[step.stepNumber],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      isDone
                        ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
                        : 'bg-[#FFFFFF] border-[#CBD5E1] text-[#475569] hover:border-[#142238] hover:text-[#142238]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isDone ? 'Đã xong bước này' : 'Đánh dấu hoàn tất'}</span>
                  </button>
                </div>

                <ul className="space-y-1.5 text-xs text-[#334155] list-disc pl-5">
                  {step.actions.map((act, i) => (
                    <li key={i} className="leading-relaxed">
                      {act}
                    </li>
                  ))}
                </ul>

                {step.formulas.length > 0 && (
                  <div className="border-t border-[#E2E8F0] pt-3 space-y-2.5">
                    <div className="text-xs font-bold text-[#142238]">
                      Công thức chuẩn Google Sheets (Bấm Copy dán thẳng vào đúng ô):
                    </div>
                    <div className="space-y-2">
                      {step.formulas.map((f, fi) => {
                        const fKey = `${step.stepNumber}-${fi}`;
                        return (
                          <div
                            key={fKey}
                            className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-bold text-[#142238]">{f.cellOrRange}</span>
                                <span className="text-[#94A3B8]">·</span>
                                <span className="font-medium text-[#334155]">{f.purpose}</span>
                                <span className="text-[#94A3B8]">·</span>
                                <span className="text-[#64748B]">Nguồn: {f.sourceTabs}</span>
                              </div>
                              <pre className="text-[11px] font-mono text-[#1D4E89] bg-[#FFFFFF] border border-[#E2E8F0] rounded px-2.5 py-1.5 overflow-x-auto">
                                {f.formula}
                              </pre>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyText(fKey, f.formula, `công thức ${f.cellOrRange}`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#142238] text-xs font-semibold text-[#142238] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                            >
                              {copiedKey === fKey ? (
                                <Check className="w-3.5 h-3.5 text-[#15803D]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedKey === fKey ? 'Đã chép' : 'Copy'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* FULL 1-CLICK GAS BUILDER CODE BLOCK */}
        <section id="script-gas" className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 bg-[#142238] text-[#FFFFFF] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[#D6B779]">
                Tùy chọn Nhanh: Script Google Apps Script Tự Dựng Toàn Bộ Dashboard V2 Trong 5 Giây
              </div>
              <div className="text-xs text-[#CBD5E1]">
                Dán vào Extensions → Apps Script trong file Google Sheets DATABASE_1 và chạy hàm buildExecutiveDashboard()
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopyText('gas-bottom', EXECUTIVE_DASHBOARD_GAS_SCRIPT, 'Code Google Apps Script')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] text-[#142238] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedKey === 'gas-bottom' ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === 'gas-bottom' ? 'Đã chép Code' : 'Copy Code GAS'}</span>
            </button>
          </div>
          <pre className="p-4 text-[11px] font-mono text-[#0F1E33] bg-[#F8FAFC] overflow-x-auto max-h-96 leading-relaxed">
            {EXECUTIVE_DASHBOARD_GAS_SCRIPT}
          </pre>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-5 px-6 mt-auto">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div>THE DAIKY MIX · Cẩm nang Dựng Executive Command Dashboard V2</div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="/" className="hover:text-[#142238]">
              Web Studio
            </a>
            <a href="/shop-manager.html" className="hover:text-[#142238]">
              Shop Manager
            </a>
            <a href="/supplier-rfq.html" className="hover:text-[#142238]">
              Đặt hàng NCC (Excel)
            </a>
            <a href="/technical-manual.html" className="hover:text-[#142238] inline-flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              <span>Hồ sơ Kỹ thuật</span>
            </a>
            <a href="/timeline.html" className="hover:text-[#142238]">
              Timeline 2027
            </a>
          </div>
        </div>
      </footer>

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#142238]/80 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl max-w-5xl w-full overflow-hidden border border-[#CBD5E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-[#142238]">
                Mẫu Thiết Kế Executive Command Dashboard V2 (Tọa độ A1:P26)
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1 rounded hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4 text-[#142238]" />
              </button>
            </div>
            <div className="p-4 bg-[#F8FAFC] flex items-center justify-center max-h-[82vh] overflow-auto">
              <img
                src="/src/assets/images/dashboard_executive_final_1796462123548.jpg"
                alt="Mẫu thiết kế Executive Command Dashboard V2"
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[74vh] object-contain rounded border border-[#E2E8F0]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
