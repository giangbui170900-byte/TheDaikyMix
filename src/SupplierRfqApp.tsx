import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Languages,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  DEFAULT_RFQ_WORKSPACE_STATE,
  RFQ_CATALOG_PRESETS,
  SUPPLIER_RFQ_STORAGE_KEY,
  TECH_GLOSSARY_CHIPS,
} from './data/supplierRfqDefaults';
import type {
  RfqCatalogPreset,
  SupplierRfqDocument,
  SupplierRfqLineItem,
  SupplierRfqWorkspaceState,
} from './types/supplierRfq';
import {callGas, isRunningInGas, resolveAssetSrc, useGasAssetsReady} from './utils/gasBridge';
import {buildRfqExcelClientBlob} from './utils/clientRfqExcelExport';

type ActiveViewTab = 'rfq' | 'saved';

async function normalizeImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh vừa chọn.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        const size = 420;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh canvas.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (size - drawW) / 2;
        const dy = (size - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' đ';
}

function formatCny(amount: number): string {
  return '¥' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

export default function SupplierRfqApp() {
  const inGas = isRunningInGas();
  useGasAssetsReady();

  const [workspace, setWorkspace] = useState<SupplierRfqWorkspaceState>(() => {
    try {
      const raw = localStorage.getItem(SUPPLIER_RFQ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SupplierRfqWorkspaceState;
        if (parsed && Array.isArray(parsed.documents) && parsed.documents.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback to default state
    }
    return DEFAULT_RFQ_WORKSPACE_STATE;
  });

  const [activeTab, setActiveTab] = useState<ActiveViewTab>('rfq');
  const [catalogGroup, setCatalogGroup] = useState<'all' | 'canonical' | 'packaging' | 'component'>('all');
  const [glossaryTargetItemId, setGlossaryTargetItemId] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{src: string; title: string} | null>(null);

  const [exportingXlsx, setExportingXlsx] = useState(false);
  const [savingServer, setSavingServer] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetItemIdRef = useRef<string | null>(null);

  const activeDoc: SupplierRfqDocument = useMemo(() => {
    return (
      workspace.documents.find((d) => d.id === workspace.activeDocId) ||
      workspace.documents[0] ||
      DEFAULT_RFQ_WORKSPACE_STATE.documents[0]
    );
  }, [workspace]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Hydrate saved state from GAS Google Sheet or Express server if newer
  useEffect(() => {
    let cancelled = false;
    const loadRemote = inGas
      ? callGas<{state?: SupplierRfqWorkspaceState | null}>('getSupplierRfqState')
      : fetch('/api/rfq/state').then((res) => (res.ok ? res.json() : null));

    loadRemote
      .then((data: {state?: SupplierRfqWorkspaceState | null} | null) => {
        if (cancelled || !data?.state?.documents?.length) return;
        const localRaw = localStorage.getItem(SUPPLIER_RFQ_STORAGE_KEY);
        if (!localRaw) {
          setWorkspace(data.state);
          return;
        }
        const localParsed = JSON.parse(localRaw) as SupplierRfqWorkspaceState;
        if (
          data.state.updatedAt &&
          localParsed.updatedAt &&
          new Date(data.state.updatedAt).getTime() > new Date(localParsed.updatedAt).getTime()
        ) {
          setWorkspace(data.state);
        }
      })
      .catch(() => {
        // local storage stays authoritative offline
      });
    return () => {
      cancelled = true;
    };
  }, [inGas]);

  // Persist to localStorage automatically (and debounced sync in GAS mode)
  useEffect(() => {
    try {
      localStorage.setItem(SUPPLIER_RFQ_STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // ignore quota error
    }
    if (!inGas) return;
    const timer = window.setTimeout(() => {
      callGas('saveSupplierRfqState', {state: workspace}).catch(() => {
        // local storage stays safe if GAS quota/lock occurs
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [workspace, inGas]);

  const updateActiveDoc = (updater: (doc: SupplierRfqDocument) => SupplierRfqDocument) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      updatedAt: now,
      documents: prev.documents.map((d) =>
        d.id === activeDoc.id ? {...updater(d), updatedAt: now} : d
      ),
    }));
  };

  const updateLineItem = (itemId: string, patch: Partial<SupplierRfqLineItem>) => {
    updateActiveDoc((doc) => ({
      ...doc,
      items: doc.items.map((it) => (it.id === itemId ? {...it, ...patch} : it)),
    }));
  };

  const addItemFromPreset = (preset: RfqCatalogPreset) => {
    const newItem: SupplierRfqLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sku: preset.sku,
      variantName: preset.variantName,
      dimensions: preset.dimensions,
      imageSrc: preset.imageSrc,
      moq: preset.defaultMoq,
      techSpecs: preset.techSpecs,
      unitPriceCny: preset.referenceUnitPriceCny,
      supplierNote: '',
    };
    updateActiveDoc((doc) => ({
      ...doc,
      items: [...doc.items, newItem],
    }));
    showToast(`Đã thêm ${preset.sku} kèm ảnh mẫu vào bảng RFQ`);
  };

  const addBlankItem = () => {
    const newItem: SupplierRfqLineItem = {
      id: `item-${Date.now()}`,
      sku: 'TDM-NEW-ITEM',
      variantName: 'Tên sản phẩm / Hạng mục mới\n新产品/定制款式名称',
      dimensions: '100 × 100 × 120 mm',
      imageSrc: '',
      moq: 50,
      techSpecs: 'Nhập yêu cầu kỹ thuật (chất liệu, độ dày, màu sắc, đóng gói)... / 技术要求...',
      unitPriceCny: '',
      supplierNote: '',
    };
    updateActiveDoc((doc) => ({
      ...doc,
      items: [...doc.items, newItem],
    }));
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    updateActiveDoc((doc) => {
      const nextIdx = index + direction;
      if (nextIdx < 0 || nextIdx >= doc.items.length) return doc;
      const copy = [...doc.items];
      const [removed] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, removed);
      return {...doc, items: copy};
    });
  };

  const deleteItem = (itemId: string) => {
    updateActiveDoc((doc) => ({
      ...doc,
      items: doc.items.filter((it) => it.id !== itemId),
    }));
    if (glossaryTargetItemId === itemId) setGlossaryTargetItemId(null);
  };

  const triggerUploadForItem = (itemId: string) => {
    uploadTargetItemIdRef.current = itemId;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetItemIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    setErrorMsg(null);
    try {
      const dataUrl = await normalizeImageFileToDataUrl(file);
      updateLineItem(targetId, {imageSrc: dataUrl});
      showToast('Đã nạp và chuẩn hóa ảnh mẫu sẵn sàng nhúng vào Excel');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi tải ảnh mẫu.');
    }
  };

  const appendGlossaryToItem = (itemId: string, snippet: string) => {
    const current = activeDoc.items.find((it) => it.id === itemId);
    if (!current) return;
    const sep = current.techSpecs.trim() ? ' · ' : '';
    updateLineItem(itemId, {techSpecs: `${current.techSpecs.trim()}${sep}${snippet}`});
    showToast('Đã chèn cụm thông số song ngữ vào dòng sản phẩm');
  };

  const docTotals = useMemo(() => {
    const fx = Number(activeDoc.fxRateCnyToVnd) || 3620;
    let totalMoq = 0;
    let totalCny = 0;
    activeDoc.items.forEach((it) => {
      const qty = Number(it.moq) || 0;
      const price = Number(String(it.unitPriceCny || '').replace(/,/g, ''));
      totalMoq += qty;
      if (Number.isFinite(price) && price > 0) {
        totalCny += qty * price;
      }
    });
    return {
      totalMoq,
      totalCny,
      totalVnd: Math.round(totalCny * fx),
      missingImagesCount: activeDoc.items.filter((it) => !it.imageSrc).length,
    };
  }, [activeDoc]);

  const handleSaveToServer = async () => {
    setSavingServer(true);
    setErrorMsg(null);
    try {
      if (inGas) {
        await callGas('saveSupplierRfqState', {state: workspace});
        showToast('Đã lưu phiếu RFQ lên Google Sheet (RfqWorkspace) thành công');
        return;
      }
      const res = await fetch('/api/rfq/state', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({state: workspace}),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {error?: string} | null;
        throw new Error(body?.error || 'Không lưu được dữ liệu lên máy chủ.');
      }
      showToast('Đã lưu phiếu RFQ vào hệ thống thành công');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi lưu phiếu RFQ.');
    } finally {
      setSavingServer(false);
    }
  };

  const handleCreateNewDocument = () => {
    const now = new Date();
    const dateTag = now.toISOString().slice(0, 10).replace(/-/g, '');
    const seq = String(workspace.documents.length + 1).padStart(2, '0');
    const newDoc: SupplierRfqDocument = {
      ...DEFAULT_RFQ_WORKSPACE_STATE.documents[0],
      id: `rfq-${Date.now()}`,
      rfqCode: `TDM-RFQ-${dateTag}-${seq}`,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: activeDoc.items.map((it, i) => ({
        ...it,
        id: `item-${Date.now()}-${i}`,
      })),
    };
    setWorkspace((prev) => ({
      activeDocId: newDoc.id,
      updatedAt: now.toISOString(),
      documents: [newDoc, ...prev.documents],
    }));
    setActiveTab('rfq');
    showToast(`Đã tạo phiếu mới ${newDoc.rfqCode}`);
  };

  const handleExportRfqXlsx = async (docToExport: SupplierRfqDocument = activeDoc) => {
    setExportingXlsx(true);
    setErrorMsg(null);
    try {
      let blob: Blob;
      if (inGas) {
        blob = await buildRfqExcelClientBlob(docToExport);
      } else {
        const res = await fetch('/api/rfq/export/xlsx', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({document: docToExport}),
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as {error?: string} | null;
          throw new Error(errBody?.error || 'Xuất file Excel thất bại.');
        }
        blob = await res.blob();
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeCode = (docToExport.rfqCode || 'THE_DAIKY_MIX_RFQ').replace(/[^a-zA-Z0-9_-]/g, '_');
      a.href = url;
      a.download = `${safeCode}_SongNgu_AnhMau.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Đã xuất file Excel (.xlsx) nhúng sẵn ảnh mẫu trong từng ô!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lỗi xuất Excel.');
    } finally {
      setExportingXlsx(false);
    }
  };

  const filteredPresets = useMemo(() => {
    if (catalogGroup === 'all') return RFQ_CATALOG_PRESETS;
    return RFQ_CATALOG_PRESETS.filter((p) => p.group === catalogGroup);
  }, [catalogGroup]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1E33] flex flex-col font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Hidden shared file input for per-row sample image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* TOP BAR CONTRACT: 3 ZONES ONLY */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href={inGas ? '#rfq' : '/supplier-rfq.html'}
            onClick={(e) => {
              if (inGas) {
                e.preventDefault();
                setActiveTab('rfq');
              }
            }}
            className="text-[17px] font-bold tracking-tight text-[#142238] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX · Đặt Hàng NCC
          </a>

          {/* Zone 2: Clean Single-line Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Điều hướng Đặt hàng NCC">
            {(
              [
                {key: 'rfq', label: 'Bảng Báo Giá NCC (Excel)'},
                {key: 'saved', label: `Phiếu Đã Lưu (${workspace.documents.length})`},
              ] as {key: ActiveViewTab; label: string}[]
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#142238] text-[#142238] font-semibold'
                      : 'border-transparent text-[#64748B] hover:text-[#142238]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={exportingXlsx}
              onClick={() => handleExportRfqXlsx(activeDoc)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {exportingXlsx ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#D6B779]" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-[#D6B779]" />
              )}
              <span>Xuất Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="md:hidden border-t border-[#E2E8F0] px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {(
            [
              {key: 'rfq', label: 'Bảng Báo Giá NCC'},
              {key: 'saved', label: `Đã Lưu (${workspace.documents.length})`},
            ] as {key: ActiveViewTab; label: string}[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tab.key ? 'bg-[#142238] text-[#FFFFFF]' : 'text-[#475569] bg-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* INLINE FEEDBACK BANNERS */}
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
        {/* ================================================================
            VIEW 1: BILINGUAL EXCEL RFQ BUILDER & PREVIEW
        ================================================================ */}
        {activeTab === 'rfq' && (
          <>
            {/* Intro / Summary KPI Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-4">
                <div className="text-xs font-medium text-[#64748B]">Mã phiếu Yêu cầu Báo giá</div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#142238]">
                  {activeDoc.rfqCode}
                </div>
                <div className="mt-1 text-xs text-[#475569] truncate">
                  {activeDoc.supplierName}
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-4">
                <div className="text-xs font-medium text-[#64748B]">Số dòng hàng &amp; Tổng MOQ</div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#142238]">
                  {activeDoc.items.length} mã · {docTotals.totalMoq.toLocaleString('vi-VN')} bộ
                </div>
                <div className="mt-1 text-xs text-[#475569]">
                  {docTotals.missingImagesCount === 0
                    ? '100% dòng đã có ảnh mẫu sẵn sàng nhúng Excel'
                    : `Còn ${docTotals.missingImagesCount} dòng chưa gắn ảnh mẫu`}
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-4">
                <div className="text-xs font-medium text-[#64748B]">Ước tính Tổng tiền (CNY)</div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#1D4E89]">
                  {formatCny(docTotals.totalCny)}
                </div>
                <div className="mt-1 text-xs text-[#475569] font-mono tabular-nums">
                  Tỷ giá áp dụng: 1 CNY = {activeDoc.fxRateCnyToVnd.toLocaleString('vi-VN')} đ
                </div>
              </div>

              <div className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-4">
                <div className="text-xs font-medium text-[#64748B]">Quy đổi Tổng tiền (VND)</div>
                <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#15803D]">
                  {formatVnd(docTotals.totalVnd)}
                </div>
                <div className="mt-1 text-xs text-[#475569]">
                  Chưa gồm cước quy đổi (D×R×C)/6000 về VN
                </div>
              </div>
            </section>

            {/* Toolbar & Metadata Parameters */}
            <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                <div>
                  <h1 className="text-base font-bold text-[#142238]">
                    01. Thông số Đầu Phiếu &amp; Cấu hình Song Ngữ Việt–Trung
                  </h1>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Chuẩn hóa thông tin xưởng 1688, tỷ giá quy đổi và quy cách đóng gói trước khi xuất tệp Excel (.xlsx).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateNewDocument}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tạo phiếu mới</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingServer}
                    onClick={handleSaveToServer}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#142238] hover:border-[#142238] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {savingServer ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>Lưu phiếu RFQ</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Mã phiếu / 询价单号</label>
                  <input
                    type="text"
                    value={activeDoc.rfqCode}
                    onChange={(e) => updateActiveDoc((d) => ({...d, rfqCode: e.target.value}))}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Tên Xưởng / NCC / 供应商名称</label>
                  <input
                    type="text"
                    value={activeDoc.supplierName}
                    onChange={(e) => updateActiveDoc((d) => ({...d, supplierName: e.target.value}))}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Tỷ giá (1 CNY = VND)</label>
                  <input
                    type="number"
                    min={1000}
                    step={10}
                    value={activeDoc.fxRateCnyToVnd}
                    onChange={(e) =>
                      updateActiveDoc((d) => ({...d, fxRateCnyToVnd: Number(e.target.value) || 3620}))
                    }
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono tabular-nums bg-[#FEF9C3]/60 text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Hạn nhận báo giá / 截止日期</label>
                  <input
                    type="date"
                    value={activeDoc.quoteDeadline}
                    onChange={(e) => updateActiveDoc((d) => ({...d, quoteDeadline: e.target.value}))}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-[#142238] mb-1">
                    Quy cách Bao bì Chuẩn / 包装要求
                  </label>
                  <input
                    type="text"
                    value={activeDoc.packagingStandard}
                    onChange={(e) => updateActiveDoc((d) => ({...d, packagingStandard: e.target.value}))}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold text-[#142238] mb-1">
                    Điều kiện Giao hàng &amp; Liên hệ / 交货与联系方式
                  </label>
                  <input
                    type="text"
                    value={activeDoc.shippingTerms}
                    onChange={(e) => updateActiveDoc((d) => ({...d, shippingTerms: e.target.value}))}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>
              </div>
            </section>

            {/* Quick Catalog Selector Strip */}
            <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-[#142238]">
                    02. Nạp Nhanh Thông Số &amp; Ảnh Mẫu Từ Hệ Sinh Thái 6 SKU + Bao Bì
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Bấm chọn để chèn ngay thông số song ngữ chuẩn &amp; ảnh Studio sạch vào bảng báo giá bên dưới.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
                  {(
                    [
                      {id: 'all', label: 'Tất cả'},
                      {id: 'canonical', label: '6 SKU Chuẩn'},
                      {id: 'packaging', label: 'Bao bì A/B'},
                      {id: 'component', label: 'Phụ kiện rời'},
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setCatalogGroup(g.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        catalogGroup === g.id
                          ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold'
                          : 'text-[#475569] hover:text-[#142238]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {filteredPresets.map((preset) => (
                  <button
                    key={preset.presetId}
                    type="button"
                    onClick={() => addItemFromPreset(preset)}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] bg-[#F8FAFC] hover:bg-[#FFFFFF] text-left transition-colors cursor-pointer group"
                  >
                    <img
                      src={resolveAssetSrc(preset.imageSrc)}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-md object-cover border border-[#CBD5E1] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-mono font-bold text-[#142238] truncate">
                        {preset.sku}
                      </div>
                      <div className="text-[11px] text-[#475569] truncate">{preset.label}</div>
                      <div className="text-[10px] text-[#1D4E89] font-medium mt-0.5">
                        + Chèn mẫu (MOQ {preset.defaultMoq})
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* LIVE EXCEL PREVIEW & EDITABLE SPREADSHEET TABLE (Matching attached RFQ design) */}
            <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl overflow-hidden">
              {/* Top Midnight Navy + Gold Title matching user's Excel screenshot */}
              <div className="bg-[#0D192B] px-6 py-4 text-center border-b-2 border-[#D6B779]">
                <input
                  type="text"
                  value={activeDoc.titleBilingual}
                  onChange={(e) => updateActiveDoc((d) => ({...d, titleBilingual: e.target.value}))}
                  aria-label="Tiêu đề song ngữ phiếu RFQ"
                  className="w-full bg-transparent text-center text-base sm:text-lg font-bold tracking-wide text-[#D6B779] focus:outline-none"
                />
                <input
                  type="text"
                  value={activeDoc.instructionBilingual}
                  onChange={(e) => updateActiveDoc((d) => ({...d, instructionBilingual: e.target.value}))}
                  aria-label="Hướng dẫn song ngữ gửi nhà cung cấp"
                  className="w-full mt-1 bg-transparent text-center text-xs italic text-[#F8FAFC]/90 focus:outline-none"
                />
              </div>

              {/* Action Toolbar above Excel Grid */}
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#475569]">
                  Các ô nền <span className="inline-block px-1.5 py-0.5 rounded bg-[#FEF9C3] border border-[#FDE047] font-semibold text-[#142238]">vàng nhạt</span> là vị trí Nhà cung cấp điền giá CNY và ghi chú. Bấm trực tiếp vào bất kỳ ô nào để sửa hoặc thay ảnh.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addBlankItem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-xs font-semibold text-[#142238] hover:border-[#142238] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm dòng trống</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportRfqXlsx(activeDoc)}
                    disabled={exportingXlsx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {exportingXlsx ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D6B779]" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-[#D6B779]" />
                    )}
                    <span>Tải Excel (.xlsx) Nhúng Ảnh</span>
                  </button>
                </div>
              </div>

              {activeDoc.items.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <div className="text-sm font-semibold text-[#142238]">
                    Phiếu báo giá chưa có dòng sản phẩm nào
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Chọn một sản phẩm ở danh mục phía trên hoặc khôi phục bộ mẫu 4 dòng tiêu chuẩn để bắt đầu.
                  </p>
                  <div className="flex items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveDoc((d) => ({
                          ...d,
                          items: DEFAULT_RFQ_WORKSPACE_STATE.documents[0].items.map((it, idx) => ({
                            ...it,
                            id: `item-${Date.now()}-${idx}`,
                          })),
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Nạp 4 dòng mẫu chuẩn</span>
                    </button>
                    <button
                      type="button"
                      onClick={addBlankItem}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#142238] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm dòng thủ công</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1320px] border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D192B] text-[#FFFFFF] border-b-2 border-[#D6B779]">
                        <th className="w-14 px-2 py-3 font-semibold text-center border-r border-[#334155]">
                          STT<br />
                          <span className="font-normal text-[#CBD5E1]">序号</span>
                        </th>
                        <th className="w-40 px-2.5 py-3 font-semibold text-center border-r border-[#334155]">
                          Mã SKU<br />
                          <span className="font-normal text-[#CBD5E1]">产品编号</span>
                        </th>
                        <th className="w-56 px-2.5 py-3 font-semibold text-left border-r border-[#334155]">
                          Tên biến thể / Hạng mục<br />
                          <span className="font-normal text-[#CBD5E1]">产品/款式</span>
                        </th>
                        <th className="w-36 px-2.5 py-3 font-semibold text-center border-r border-[#334155]">
                          Kích thước<br />
                          <span className="font-normal text-[#CBD5E1]">尺寸</span>
                        </th>
                        <th className="w-36 px-2.5 py-3 font-semibold text-center border-r border-[#334155]">
                          Ảnh tham khảo<br />
                          <span className="font-normal text-[#CBD5E1]">参考图片</span>
                        </th>
                        <th className="w-24 px-2.5 py-3 font-semibold text-right border-r border-[#334155]">
                          MOQ yêu cầu<br />
                          <span className="font-normal text-[#CBD5E1]">需求起订量</span>
                        </th>
                        <th className="min-w-[270px] px-2.5 py-3 font-semibold text-left border-r border-[#334155]">
                          Yêu cầu kỹ thuật<br />
                          <span className="font-normal text-[#CBD5E1]">技术要求</span>
                        </th>
                        <th className="w-32 px-2.5 py-3 font-semibold text-right border-r border-[#334155]">
                          Đơn giá (CNY)<br />
                          <span className="font-normal text-[#D6B779]">单价 (元)</span>
                        </th>
                        <th className="w-32 px-2.5 py-3 font-semibold text-right border-r border-[#334155]">
                          Thành tiền (CNY)<br />
                          <span className="font-normal text-[#CBD5E1]">金额 (元)</span>
                        </th>
                        <th className="w-36 px-2.5 py-3 font-semibold text-right border-r border-[#334155]">
                          Tổng tiền (VND)<br />
                          <span className="font-normal text-[#CBD5E1]">总金额 (越南盾)</span>
                        </th>
                        <th className="w-44 px-2.5 py-3 font-semibold text-left">
                          Ghi chú NCC<br />
                          <span className="font-normal text-[#D6B779]">供应商备注</span>
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {activeDoc.items.map((item, idx) => {
                        const unitNum = Number(String(item.unitPriceCny || '').replace(/,/g, ''));
                        const lineCny = Number.isFinite(unitNum) && unitNum > 0 ? item.moq * unitNum : 0;
                        const lineVnd = Math.round(lineCny * (Number(activeDoc.fxRateCnyToVnd) || 3620));
                        const showGlossary = glossaryTargetItemId === item.id;

                        return (
                          <React.Fragment key={item.id}>
                            <tr
                              className={`border-b border-[#E2E8F0] align-top ${
                                idx % 2 === 0 ? 'bg-[#FFFFFF]' : 'bg-[#F8FAFC]/60'
                              }`}
                            >
                              {/* 1. STT + Move/Delete */}
                              <td className="px-2 py-3 text-center border-r border-[#E2E8F0]">
                                <div className="font-mono font-bold text-[#142238] tabular-nums">{idx + 1}</div>
                                <div className="mt-2 flex flex-col items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveItem(idx, -1)}
                                    title="Đưa lên"
                                    className="p-1 rounded hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === activeDoc.items.length - 1}
                                    onClick={() => moveItem(idx, 1)}
                                    title="Đưa xuống"
                                    className="p-1 rounded hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteItem(item.id)}
                                    title="Xóa dòng"
                                    className="p-1 rounded text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>

                              {/* 2. SKU */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <input
                                  type="text"
                                  value={item.sku}
                                  onChange={(e) => updateLineItem(item.id, {sku: e.target.value})}
                                  className="w-full px-2 py-1.5 rounded border border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:bg-[#FFFFFF] bg-transparent font-mono font-bold text-[#142238] focus:outline-none"
                                />
                              </td>

                              {/* 3. Variant Name Vi/Zh */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <textarea
                                  rows={4}
                                  value={item.variantName}
                                  onChange={(e) => updateLineItem(item.id, {variantName: e.target.value})}
                                  className="w-full px-2 py-1 rounded border border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:bg-[#FFFFFF] bg-transparent text-[#0F1E33] leading-relaxed focus:outline-none resize-y"
                                />
                              </td>

                              {/* 4. Dimensions */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <textarea
                                  rows={3}
                                  value={item.dimensions}
                                  onChange={(e) => updateLineItem(item.id, {dimensions: e.target.value})}
                                  className="w-full px-2 py-1 rounded border border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:bg-[#FFFFFF] bg-transparent font-mono text-[11px] text-[#0F1E33] text-center focus:outline-none resize-y"
                                />
                              </td>

                              {/* 5. Reference Image inside Cell */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <div className="flex flex-col items-center gap-1.5">
                                  {item.imageSrc ? (
                                    <div className="relative group">
                                      <img
                                        src={resolveAssetSrc(item.imageSrc)}
                                        alt={item.sku}
                                        referrerPolicy="no-referrer"
                                        onClick={() =>
                                          setLightboxImage({
                                            src: resolveAssetSrc(item.imageSrc),
                                            title: `${item.sku} · ${item.dimensions}`,
                                          })
                                        }
                                        className="w-24 h-24 rounded-md object-cover border border-[#CBD5E1] bg-[#FFFFFF] cursor-zoom-in"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLightboxImage({
                                            src: resolveAssetSrc(item.imageSrc),
                                            title: `${item.sku} · ${item.dimensions}`,
                                          })
                                        }
                                        title="Phóng to ảnh"
                                        className="absolute bottom-1 right-1 p-1 rounded bg-[#142238]/80 text-[#FFFFFF] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                      >
                                        <ZoomIn className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="w-24 h-24 rounded-md border border-dashed border-[#94A3B8] bg-[#F8FAFC] flex flex-col items-center justify-center text-[11px] text-[#64748B] text-center p-1">
                                      Chưa có ảnh
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => triggerUploadForItem(item.id)}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#142238] text-[11px] font-medium text-[#142238] cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    <ImagePlus className="w-3 h-3" />
                                    <span>{item.imageSrc ? 'Đổi ảnh' : 'Tải ảnh'}</span>
                                  </button>
                                </div>
                              </td>

                              {/* 6. MOQ */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <input
                                  type="number"
                                  min={1}
                                  value={item.moq}
                                  onChange={(e) =>
                                    updateLineItem(item.id, {moq: Math.max(0, Number(e.target.value) || 0)})
                                  }
                                  className="w-full px-2 py-1.5 rounded border border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:bg-[#FFFFFF] bg-transparent font-mono tabular-nums font-bold text-right text-[#142238] focus:outline-none"
                                />
                              </td>

                              {/* 7. Tech Specs + Glossary Toggle */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0]">
                                <textarea
                                  rows={4}
                                  value={item.techSpecs}
                                  onChange={(e) => updateLineItem(item.id, {techSpecs: e.target.value})}
                                  className="w-full px-2 py-1 rounded border border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:bg-[#FFFFFF] bg-transparent text-[#0F1E33] leading-relaxed focus:outline-none resize-y"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGlossaryTargetItemId((prev) => (prev === item.id ? null : item.id))
                                  }
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4E89] hover:text-[#142238] cursor-pointer"
                                >
                                  <Languages className="w-3 h-3" />
                                  <span>{showGlossary ? 'Ẩn từ điển kỹ thuật' : '+ Chèn thuật ngữ Việt–Trung'}</span>
                                </button>
                              </td>

                              {/* 8. Unit Price CNY (Yellow supplier input cell) */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0] bg-[#FEF9C3]/80">
                                <input
                                  type="text"
                                  value={item.unitPriceCny}
                                  onChange={(e) => updateLineItem(item.id, {unitPriceCny: e.target.value})}
                                  placeholder="NCC điền..."
                                  className="w-full px-2 py-1.5 rounded border border-[#EAB308]/40 bg-[#FEF9C3] font-mono tabular-nums font-semibold text-right text-[#142238] placeholder:text-[#92400E]/50 focus:outline-none focus:border-[#142238]"
                                />
                                <div className="mt-1 text-[10px] text-[#854D0E] text-right">
                                  Để trống nếu xin giá
                                </div>
                              </td>

                              {/* 9. Line Total CNY (Auto formula preview) */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0] text-right font-mono tabular-nums font-bold text-[#142238]">
                                {lineCny > 0 ? formatCny(lineCny) : '—'}
                              </td>

                              {/* 10. Line Total VND */}
                              <td className="px-2 py-3 border-r border-[#E2E8F0] text-right font-mono tabular-nums font-bold text-[#15803D]">
                                {lineVnd > 0 ? formatVnd(lineVnd) : '—'}
                              </td>

                              {/* 11. Supplier Notes (Yellow supplier input cell) */}
                              <td className="px-2 py-3 bg-[#FEF9C3]/80">
                                <textarea
                                  rows={4}
                                  value={item.supplierNote}
                                  onChange={(e) => updateLineItem(item.id, {supplierNote: e.target.value})}
                                  placeholder="Ghi chú leadtime / trọng lượng thùng..."
                                  className="w-full px-2 py-1 rounded border border-[#EAB308]/40 bg-[#FEF9C3] text-[#142238] placeholder:text-[#92400E]/50 focus:outline-none focus:border-[#142238] resize-y"
                                />
                              </td>
                            </tr>

                            {/* Bilingual Glossary Bar for active row */}
                            {showGlossary && (
                              <tr className="bg-[#F1F5F9] border-b border-[#CBD5E1]">
                                <td colSpan={11} className="px-4 py-2.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-[11px] font-semibold text-[#142238] mr-1">
                                      Chèn nhanh thông số chuẩn Việt–Trung cho {item.sku}:
                                    </span>
                                    {TECH_GLOSSARY_CHIPS.map((chip) => (
                                      <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => appendGlossaryToItem(item.id, chip.snippetBilingual)}
                                        className="px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#142238] text-[11px] font-medium text-[#142238] cursor-pointer whitespace-nowrap"
                                      >
                                        {chip.labelVi}
                                      </button>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>

                    <tfoot>
                      <tr className="bg-[#142238] text-[#FFFFFF] font-semibold">
                        <td colSpan={5} className="px-4 py-3 text-right">
                          TỔNG CỘNG ĐƠN HÀNG DỰ KIẾN / 预计订单总计
                        </td>
                        <td className="px-2.5 py-3 text-right font-mono tabular-nums text-[#D6B779]">
                          {docTotals.totalMoq.toLocaleString('vi-VN')}
                        </td>
                        <td colSpan={2} className="px-3 py-3 text-xs font-normal text-[#CBD5E1]">
                          File Excel xuất ra tự gài sẵn công thức =F*H và =SUM(...)
                        </td>
                        <td className="px-2.5 py-3 text-right font-mono tabular-nums text-[#D6B779]">
                          {formatCny(docTotals.totalCny)}
                        </td>
                        <td className="px-2.5 py-3 text-right font-mono tabular-nums text-[#D6B779]">
                          {formatVnd(docTotals.totalVnd)}
                        </td>
                        <td className="px-2.5 py-3 text-xs font-normal text-[#CBD5E1]">
                          Mở chuẩn Excel &amp; WPS TQ
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ================================================================
            VIEW 2: SAVED RFQ DRAFTS
        ================================================================ */}
        {activeTab === 'saved' && (
          <section className="bg-[#FFFFFF] border border-[#CBD5E1] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
              <div>
                <h1 className="text-base font-bold text-[#142238]">
                  Danh Sách Phiếu Yêu Cầu Báo Giá NCC Đã Lưu
                </h1>
                <p className="text-xs text-[#64748B]">
                  Mở lại bất kỳ phiếu cũ nào để điều chỉnh MOQ, đổi ảnh mẫu hoặc xuất lại file Excel (.xlsx).
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateNewDocument}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#D6B779]" />
                <span>Tạo phiếu mới từ bản hiện tại</span>
              </button>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {workspace.documents.map((doc) => {
                const isActive = doc.id === activeDoc.id;
                const docMoq = doc.items.reduce((s, it) => s + (Number(it.moq) || 0), 0);
                const docCny = doc.items.reduce((s, it) => {
                  const p = Number(String(it.unitPriceCny || '').replace(/,/g, ''));
                  return s + (Number.isFinite(p) && p > 0 ? (Number(it.moq) || 0) * p : 0);
                }, 0);

                return (
                  <div
                    key={doc.id}
                    className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#142238]">{doc.rfqCode}</span>
                        {isActive && (
                          <span className="text-[#15803D] font-semibold">· Đang mở chỉnh sửa</span>
                        )}
                        <span className="text-[#94A3B8]">·</span>
                        <span className="text-[#475569]">{doc.items.length} dòng</span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="font-mono tabular-nums text-[#142238]">
                          MOQ {docMoq.toLocaleString('vi-VN')}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="font-mono tabular-nums font-semibold text-[#1D4E89]">
                          {formatCny(docCny)}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#0F1E33] truncate">
                        {doc.supplierName}
                      </div>
                      <div className="text-xs text-[#64748B] truncate">
                        {doc.packagingStandard}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setWorkspace((prev) => ({...prev, activeDocId: doc.id}));
                          setActiveTab('rfq');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#142238] text-xs font-semibold text-[#142238] cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Mở chỉnh sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportRfqXlsx(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#D6B779]" />
                        <span>Xuất Excel</span>
                      </button>
                      {workspace.documents.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkspace((prev) => {
                              const remaining = prev.documents.filter((d) => d.id !== doc.id);
                              return {
                                ...prev,
                                activeDocId:
                                  prev.activeDocId === doc.id ? remaining[0]?.id || '' : prev.activeDocId,
                                updatedAt: new Date().toISOString(),
                                documents: remaining,
                              };
                            });
                          }}
                          className="p-1.5 rounded-lg border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          title="Xóa phiếu này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-5 px-6 mt-auto">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div>THE DAIKY MIX · Công cụ Đặt hàng NCC Chuẩn Excel Song ngữ</div>
          {!inGas && (
            <div className="flex flex-wrap items-center gap-5">
              <a href="/" className="hover:text-[#142238]">
                Web Studio
              </a>
              <a href="/shop-manager.html" className="hover:text-[#142238]">
                Shop Manager
              </a>
              <a href="/storefront.html" className="hover:text-[#142238]">
                Storefront
              </a>
              <a href="/growth-os.html" className="hover:text-[#142238]">
                Brand &amp; Growth OS
              </a>
              <a href="/technical-manual.html" className="hover:text-[#142238] inline-flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                <span>Hồ sơ Kỹ thuật</span>
              </a>
              <a href="/timeline.html" className="hover:text-[#142238]">
                Timeline 2027
              </a>
            </div>
          )}
        </div>
      </footer>

      {/* PHOTO LIGHTBOX */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[#142238]/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl max-w-4xl w-full overflow-hidden border border-[#CBD5E1]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-[#142238] truncate">{lightboxImage.title}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-1 rounded hover:bg-[#F1F5F9] cursor-pointer"
              >
                <X className="w-4 h-4 text-[#142238]" />
              </button>
            </div>
            <div className="p-4 bg-[#F8FAFC] flex items-center justify-center max-h-[80vh] overflow-auto">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[72vh] object-contain rounded border border-[#E2E8F0]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
