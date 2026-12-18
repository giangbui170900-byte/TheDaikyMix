import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  CheckSquare,
  ClipboardCopy,
  Cloud,
  Code2,
  Database,
  Download,
  FileCode2,
  FileText,
  GitCompare,
  Layers,
  Lock,
  Printer,
  RotateCcw,
  Search,
  Server,
  Square,
  Table2,
  Terminal,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  CODE_BEFORE_AFTER_DIFFS,
  CODE_SNIPPETS,
  DATA_WORKFLOW_BRANCHES,
  DEFAULT_DIAGNOSTIC_CHECKLIST,
  DEFAULT_SCREENSHOT_ITEMS,
  DEFAULT_TECHNICAL_MANUAL_STATE,
  DEPLOY_COMPARISON_TABLE,
  DUAL_RUNTIME_COMPARISON,
  ECOSYSTEM_WEBS_V2,
  GAS_CROSS_SYNC_COLUMNS,
  GOOGLE_SHEETS_SCHEMA_11,
  STATUS_MAPPING_RULES,
  SYSTEM_EVALUATION_AND_UPGRADES,
  THREE_SYNC_LAYERS,
  TROUBLESHOOTING_CASES,
  buildTechnicalManualMarkdown,
  buildTechnicalManualWordHtml,
  type DataWorkflowBranch,
  type StatusMappingRule,
  type TechnicalManualState,
} from './data/technicalManualData';
import {
  callGas,
  getGrowthOsPageUrl,
  getProductReportPageUrl,
  getStudioPageUrl,
  isRunningInGas,
} from './utils/gasBridge';

const STORAGE_KEY = 'tdm_tech_manual_v2_state';

type ActiveDocView = 'doc1' | 'doc2' | 'screenshots';

interface DocTocEntry {
  num: string;
  anchor: string;
  title: string;
  pageLabel: string;
}

const DOC1_TOC_ENTRIES: DocTocEntry[] = [
  {
    num: '01',
    anchor: 'doc1-sec-01',
    title: 'Tổng quan Hệ sinh thái V2.0 (7 Giao diện Web)',
    pageLabel: 'tr.2',
  },
  {
    num: '02',
    anchor: 'doc1-sec-02',
    title: 'Giao diện & Trải nghiệm 7 Website Thực tế',
    pageLabel: 'tr.3',
  },
  {
    num: '03',
    anchor: 'doc1-sec-03',
    title: 'Kiến trúc Hệ thống Thực tế (Dual-Runtime)',
    pageLabel: 'tr.6',
  },
  {
    num: '04',
    anchor: 'doc1-sec-04',
    title: 'Dữ liệu & Cấu trúc Google Sheets (11 Bảng + 3 DB)',
    pageLabel: 'tr.8',
  },
  {
    num: '05',
    anchor: 'doc1-sec-05',
    title: 'Chức năng Module & Đồng bộ Real-time 3 Lớp',
    pageLabel: 'tr.11',
  },
  {
    num: '06',
    anchor: 'doc1-sec-06',
    title: 'Đánh giá, Giới hạn & Đề xuất Nâng cấp',
    pageLabel: 'tr.13',
  },
  {
    num: '07',
    anchor: 'doc1-sec-07',
    title: 'Danh mục Ảnh chụp Màn hình Cần Bổ sung',
    pageLabel: 'tr.14',
  },
  {
    num: '08',
    anchor: 'doc1-sec-08',
    title: '(Đề xuất) Bảo mật API Key, Phân quyền & Sao lưu',
    pageLabel: 'tr.16',
  },
];

const DOC2_TOC_ENTRIES: DocTocEntry[] = [
  {
    num: '01',
    anchor: 'doc2-sec-01',
    title: 'Workflow 4 Nhánh Luồng Data & Mô phỏng Nhánh A',
    pageLabel: 'tr.2',
  },
  {
    num: '02',
    anchor: 'doc2-sec-02',
    title: 'Playbook Xử lý Sự cố Chi tiết Theo Từng Nhánh',
    pageLabel: 'tr.5',
  },
  {
    num: '03',
    anchor: 'doc2-sec-03',
    title: 'Code Ban Đầu & Code Đã Chỉnh sửa (Before / After)',
    pageLabel: 'tr.8',
  },
  {
    num: '04',
    anchor: 'doc2-sec-04',
    title: 'Ánh xạ Cross-Sync GAS & Mã nguồn Tham chiếu',
    pageLabel: 'tr.10',
  },
  {
    num: '05',
    anchor: 'doc2-sec-05',
    title: 'Quy tắc Vàng Tự Sửa Code & Checklist Nghiệm thu',
    pageLabel: 'tr.12',
  },
  {
    num: '06',
    anchor: 'doc2-sec-06',
    title: 'Bảng Phân biệt Deploy Chung vs Deploy Riêng',
    pageLabel: 'tr.14',
  },
];

function loadLocalState(): TechnicalManualState {
  if (typeof window === 'undefined') return DEFAULT_TECHNICAL_MANUAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TECHNICAL_MANUAL_STATE;
    const parsed = JSON.parse(raw) as Partial<TechnicalManualState>;
    return {
      checkedIds: parsed.checkedIds && typeof parsed.checkedIds === 'object' ? parsed.checkedIds : {},
      notesById: parsed.notesById && typeof parsed.notesById === 'object' ? parsed.notesById : {},
      screenshotUploads:
        parsed.screenshotUploads && typeof parsed.screenshotUploads === 'object'
          ? parsed.screenshotUploads
          : {},
      screenshotCheckedIds:
        parsed.screenshotCheckedIds && typeof parsed.screenshotCheckedIds === 'object'
          ? parsed.screenshotCheckedIds
          : {},
      updatedAt: String(parsed.updatedAt || ''),
    };
  } catch {
    return DEFAULT_TECHNICAL_MANUAL_STATE;
  }
}

function downloadTextBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([`\uFEFF${content}`], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function compressScreenshotToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 840;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Không thể đọc tệp ảnh chụp màn hình.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Lỗi đọc file ảnh.'));
    reader.readAsDataURL(file);
  });
}

export default function TechnicalManualApp() {
  const inGas = isRunningInGas();
  const [state, setState] = useState<TechnicalManualState>(() => loadLocalState());
  const [syncNotice, setSyncNotice] = useState<string>(
    inGas ? 'Đang kết nối Google Sheet Sổ tay' : 'Lưu cục bộ trên trình duyệt'
  );
  const [activeDoc, setActiveDoc] = useState<ActiveDocView>('doc1');
  const [selectedDocFamily, setSelectedDocFamily] = useState<'doc1' | 'doc2'>('doc1');
  const [activeSectionAnchor, setActiveSectionAnchor] = useState<string>('doc1-sec-01');
  const [selectedBranchId, setSelectedBranchId] =
    useState<DataWorkflowBranch['id']>('branch-sync');
  const [simStatus, setSimStatus] = useState<StatusMappingRule['studioStatus']>('active');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<'all' | DataWorkflowBranch['id']>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [diffModeById, setDiffModeById] = useState<Record<string, 'split' | 'after' | 'before'>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [gasGuideOpen, setGasGuideOpen] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<string>('');
  const gasSaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!inGas) return;
    let cancelled = false;
    callGas<{updatedAt?: number; state?: Partial<TechnicalManualState> | null}>(
      'getTechnicalManualState'
    )
      .then((res) => {
        if (cancelled || !res?.state) return;
        const next: TechnicalManualState = {
          checkedIds:
            res.state.checkedIds && typeof res.state.checkedIds === 'object'
              ? res.state.checkedIds
              : {},
          notesById:
            res.state.notesById && typeof res.state.notesById === 'object'
              ? res.state.notesById
              : {},
          screenshotUploads:
            res.state.screenshotUploads && typeof res.state.screenshotUploads === 'object'
              ? res.state.screenshotUploads
              : {},
          screenshotCheckedIds:
            res.state.screenshotCheckedIds && typeof res.state.screenshotCheckedIds === 'object'
              ? res.state.screenshotCheckedIds
              : {},
          updatedAt: String(res.state.updatedAt || new Date().toISOString()),
        };
        setState(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
        setSyncNotice('Đã đồng bộ từ Google Sheet SoTayKyThuatV2');
      })
      .catch(() => {
        if (!cancelled) {
          setSyncNotice('Chế độ GAS (đang dùng bản lưu cục bộ)');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [inGas]);

  const persistState = (next: TechnicalManualState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    if (inGas) {
      if (gasSaveTimerRef.current) {
        window.clearTimeout(gasSaveTimerRef.current);
      }
      setSyncNotice('Đang lưu lên Google Sheet...');
      gasSaveTimerRef.current = window.setTimeout(() => {
        callGas('saveTechnicalManualState', {state: next})
          .then(() => setSyncNotice('Đã lưu vào Google Sheet SoTayKyThuatV2'))
          .catch(() => setSyncNotice('Lưu cục bộ thành công (chưa đồng bộ Sheet)'));
      }, 450);
    } else {
      setSyncNotice('Đã lưu vào bộ nhớ trình duyệt');
    }
  };

  const toggleDiagnosticItem = (id: string) => {
    persistState({
      ...state,
      checkedIds: {
        ...state.checkedIds,
        [id]: !state.checkedIds[id],
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateDiagnosticNote = (id: string, note: string) => {
    persistState({
      ...state,
      notesById: {
        ...state.notesById,
        [id]: note,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleScreenshotCheck = (id: string) => {
    persistState({
      ...state,
      screenshotCheckedIds: {
        ...state.screenshotCheckedIds,
        [id]: !state.screenshotCheckedIds[id],
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUploadScreenshot = async (id: string, file?: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressScreenshotToDataUrl(file);
      persistState({
        ...state,
        screenshotUploads: {
          ...state.screenshotUploads,
          [id]: dataUrl,
        },
        screenshotCheckedIds: {
          ...state.screenshotCheckedIds,
          [id]: true,
        },
        updatedAt: new Date().toISOString(),
      });
      setExportStatus(`Đã đính kèm ảnh chụp ${id.toUpperCase()} vào bộ nhớ Sổ tay.`);
    } catch {
      setExportStatus('Không thể đọc ảnh vừa chọn. Vui lòng chọn tệp PNG/JPG hợp lệ.');
    }
  };

  const removeUploadedScreenshot = (id: string) => {
    const nextUploads = {...state.screenshotUploads};
    delete nextUploads[id];
    persistState({
      ...state,
      screenshotUploads: nextUploads,
      screenshotCheckedIds: {
        ...state.screenshotCheckedIds,
        [id]: false,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const resetChecklist = () => {
    persistState({
      ...DEFAULT_TECHNICAL_MANUAL_STATE,
      updatedAt: new Date().toISOString(),
    });
    setExportStatus('Đã đặt lại dữ liệu checklist và ảnh chụp về trạng thái ban đầu.');
  };

  const copySnippet = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const activeSimRule = useMemo(
    () => STATUS_MAPPING_RULES.find((r) => r.studioStatus === simStatus) || STATUS_MAPPING_RULES[0],
    [simStatus]
  );

  const selectedBranch = useMemo(
    () => DATA_WORKFLOW_BRANCHES.find((b) => b.id === selectedBranchId) || DATA_WORKFLOW_BRANCHES[0],
    [selectedBranchId]
  );

  const simulatedPayload = useMemo(() => {
    return JSON.stringify(
      {
        mode: 'upsert',
        source: 'studio',
        products: [
          {
            sku: 'TDM-AROMA-CRYSTAL',
            name: 'Đèn Khuếch Tán Tinh Dầu Đá Thạch Anh & Muối Hồng LumiAroma',
            cost_price: 168000,
            selling_price: 399000,
            publishStatus: activeSimRule.shopPublishStatus,
            dimensions: '11×11×13.5cm',
            image: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
            updatedAt: '2026-12-05T08:30:00.000Z',
          },
        ],
      },
      null,
      2
    );
  }, [activeSimRule]);

  const filteredErrors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TROUBLESHOOTING_CASES.filter((item) => {
      if (severityFilter !== 'all' && item.severity !== severityFilter) {
        return false;
      }
      if (branchFilter !== 'all' && item.branchId !== branchFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.branchLabel.toLowerCase().includes(q) ||
        item.symptom.toLowerCase().includes(q) ||
        item.rootCause.toLowerCase().includes(q) ||
        item.fileLocation.toLowerCase().includes(q) ||
        item.devtoolsCheck.toLowerCase().includes(q) ||
        item.fixAction.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, severityFilter, branchFilter]);

  const completedCount = useMemo(
    () => DEFAULT_DIAGNOSTIC_CHECKLIST.filter((item) => Boolean(state.checkedIds[item.id])).length,
    [state.checkedIds]
  );
  const completionPct = Math.round(
    (completedCount / Math.max(1, DEFAULT_DIAGNOSTIC_CHECKLIST.length)) * 100
  );

  const screenshotCompletedCount = useMemo(
    () =>
      DEFAULT_SCREENSHOT_ITEMS.filter((item) =>
        Boolean(state.screenshotUploads[item.id] || state.screenshotCheckedIds[item.id])
      ).length,
    [state.screenshotUploads, state.screenshotCheckedIds]
  );

  const switchDoc = (doc: ActiveDocView) => {
    setActiveDoc(doc);
    if (doc === 'doc1' || doc === 'doc2') {
      setSelectedDocFamily(doc);
      setActiveSectionAnchor(doc === 'doc1' ? 'doc1-sec-01' : 'doc2-sec-01');
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const navigateToSection = (doc: 'doc1' | 'doc2', anchorId: string) => {
    setActiveDoc(doc);
    setSelectedDocFamily(doc);
    setActiveSectionAnchor(anchorId);
    window.setTimeout(() => {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    }, 40);
  };

  const handleExportMarkdown = () => {
    const scope = selectedDocFamily;
    const md = buildTechnicalManualMarkdown(state, scope);
    downloadTextBlob(
      md,
      scope === 'doc1'
        ? 'the-daiky-mix-tai-lieu-01-tong-quan-v2.md'
        : 'the-daiky-mix-tai-lieu-02-so-tay-gas-v2.md',
      'text/markdown;charset=utf-8'
    );
    setExportStatus(
      scope === 'doc1'
        ? 'Đã tải Markdown (.md) cho Tài liệu 01: Hồ sơ Tổng quan V2.0.'
        : 'Đã tải Markdown (.md) cho Tài liệu 02: Sổ tay Kỹ thuật GAS.'
    );
  };

  const handleExportWord = (targetScope?: 'doc1' | 'doc2' | 'all') => {
    const resolvedScope = targetScope || selectedDocFamily;
    const html = buildTechnicalManualWordHtml(state, resolvedScope);
    const filename =
      resolvedScope === 'doc1'
        ? 'the-daiky-mix-tai-lieu-01-tong-quan-v2.doc'
        : resolvedScope === 'doc2'
          ? 'the-daiky-mix-tai-lieu-02-so-tay-gas-v2.doc'
          : 'the-daiky-mix-bo-ho-so-ky-thuat-v2.doc';
    downloadTextBlob(html, filename, 'application/msword;charset=utf-8');
    setExportStatus(
      resolvedScope === 'doc1'
        ? 'Đã tải file Word (.doc) Tài liệu 01 chuẩn SOP Navy & Trắng.'
        : resolvedScope === 'doc2'
          ? 'Đã tải file Word (.doc) Tài liệu 02 chuẩn SOP Navy & Trắng.'
          : 'Đã tải trọn bộ Tài liệu 01 & 02 (.doc) chuẩn SOP A4.'
    );
  };

  const handlePrintPdf = () => {
    if (activeDoc === 'screenshots') {
      setActiveDoc(selectedDocFamily);
    }
    setExportStatus('Đang mở hộp thoại In / Lưu thành PDF khổ A4 chuẩn Navy & Trắng.');
    window.setTimeout(() => window.print(), 60);
  };

  const isPublished = activeSimRule.shopPublishStatus === 'published';
  const sidebarTocList = selectedDocFamily === 'doc1' ? DOC1_TOC_ENTRIES : DOC2_TOC_ENTRIES;

  const activeDocHeaderLabel =
    activeDoc === 'doc1'
      ? 'Tài liệu 01: Hồ sơ Tổng quan Hệ thống V2.0 (16 trang A4)'
      : activeDoc === 'doc2'
        ? 'Tài liệu 02: Sổ tay Kỹ thuật & Tự Sửa Code GAS V2.0 (14 trang A4)'
        : `Quản lý Ảnh chụp Màn hình Cần Bổ sung (${screenshotCompletedCount}/${DEFAULT_SCREENSHOT_ITEMS.length})`;

  const renderScreenshotCards = () => (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#142238]/10">
        <p className="text-xs text-[#475569]">
          Chụp {DEFAULT_SCREENSHOT_ITEMS.length} màn hình thực tế sau khi Deploy và tải lên trực tiếp tại đây
          (tự động nén nhẹ &amp; lưu vào Google Sheet <code className="font-mono">SoTayKyThuatV2</code>).
        </p>
        <div className="font-mono tabular-nums text-xs font-bold text-[#142238] shrink-0">
          Đã hoàn tất {screenshotCompletedCount}/{DEFAULT_SCREENSHOT_ITEMS.length} ảnh
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DEFAULT_SCREENSHOT_ITEMS.map((item) => {
          const uploadedSrc = state.screenshotUploads[item.id];
          const checked = Boolean(uploadedSrc || state.screenshotCheckedIds[item.id]);
          return (
            <div
              key={item.id}
              className={`border rounded-xl p-4 bg-[#FFFFFF] flex flex-col justify-between gap-3 ${
                checked ? 'border-[#142238]' : 'border-[#142238]/15'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#142238]">
                    {item.code} · {item.targetWeb}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleScreenshotCheck(item.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#142238] cursor-pointer"
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-[#142238]" />
                    ) : (
                      <Square className="w-4 h-4 text-[#64748B]" />
                    )}
                    <span>{checked ? 'Đã có ảnh' : 'Cần chụp'}</span>
                  </button>
                </div>
                <h4 className="text-sm font-bold text-[#142238]">{item.screenTitle}</h4>
                <p className="text-xs text-[#334155] leading-relaxed">{item.captureInstruction}</p>
                <div className="text-[11px] text-[#64748B]">Mục đích: {item.purposeInManual}</div>
              </div>

              {uploadedSrc && (
                <div className="relative rounded-lg overflow-hidden border border-[#142238]/15 bg-[#F4F6F9]">
                  <img
                    src={uploadedSrc}
                    alt={item.screenTitle}
                    className="w-full h-40 object-cover"
                  />
                </div>
              )}

              <div className="no-print flex items-center justify-between gap-2 pt-2 border-t border-[#142238]/10">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#142238]/20 bg-[#F4F6F9] text-xs font-semibold text-[#142238] hover:border-[#142238] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#142238]" />
                  <span>{uploadedSrc ? 'Thay ảnh khác' : 'Tải ảnh màn hình'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadScreenshot(item.id, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {uploadedSrc && (
                  <button
                    type="button"
                    onClick={() => removeUploadedScreenshot(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#142238] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Gỡ ảnh</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#142238] font-sans flex flex-col">
      {/* ============================================================
          TOP BAR — Strictly 3 Zones, Navy #142238 & Pure White #FFFFFF
         ============================================================ */}
      <header className="no-print sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#142238]/12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              switchDoc('doc1');
            }}
            className="text-[17px] font-extrabold tracking-tight text-[#142238] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX
          </a>

          {/* Zone 2: Clean Single-Line Underline Navigation */}
          <nav
            aria-label="Điều hướng Hồ sơ Kỹ thuật SOP"
            className="hidden md:flex items-center gap-7 h-full"
          >
            <button
              type="button"
              onClick={() => switchDoc('doc1')}
              className={`h-full inline-flex items-center text-[13px] border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDoc === 'doc1'
                  ? 'border-[#142238] text-[#142238] font-semibold'
                  : 'border-transparent text-[#64748B] hover:text-[#142238] font-medium'
              }`}
            >
              Tài liệu 01: Tổng quan
            </button>
            <button
              type="button"
              onClick={() => switchDoc('doc2')}
              className={`h-full inline-flex items-center text-[13px] border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeDoc === 'doc2'
                  ? 'border-[#142238] text-[#142238] font-semibold'
                  : 'border-transparent text-[#64748B] hover:text-[#142238] font-medium'
              }`}
            >
              Tài liệu 02: Sổ tay GAS
            </button>
            <button
              type="button"
              onClick={() => switchDoc('screenshots')}
              className={`h-full inline-flex items-center text-[13px] border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono tabular-nums ${
                activeDoc === 'screenshots'
                  ? 'border-[#142238] text-[#142238] font-semibold'
                  : 'border-transparent text-[#64748B] hover:text-[#142238] font-medium'
              }`}
            >
              Ảnh chụp ({screenshotCompletedCount}/{DEFAULT_SCREENSHOT_ITEMS.length})
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="h-full inline-flex items-center text-[13px] border-b-2 border-transparent text-[#64748B] hover:text-[#142238] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              In / Xuất PDF
            </button>
          </nav>

          {/* Zone 3: Single Solid Navy Primary CTA */}
          <button
            type="button"
            onClick={() => handleExportWord(selectedDocFamily)}
            className="shrink-0 whitespace-nowrap inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E3354] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải Word (.docx)</span>
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="md:hidden border-t border-[#142238]/10 px-4 py-2 flex items-center gap-2 overflow-x-auto bg-[#FFFFFF]">
          <button
            type="button"
            onClick={() => switchDoc('doc1')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeDoc === 'doc1'
                ? 'bg-[#142238] text-[#FFFFFF]'
                : 'bg-[#F4F6F9] text-[#475569]'
            }`}
          >
            Tài liệu 01: Tổng quan
          </button>
          <button
            type="button"
            onClick={() => switchDoc('doc2')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeDoc === 'doc2'
                ? 'bg-[#142238] text-[#FFFFFF]'
                : 'bg-[#F4F6F9] text-[#475569]'
            }`}
          >
            Tài liệu 02: Sổ tay GAS
          </button>
          <button
            type="button"
            onClick={() => switchDoc('screenshots')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
              activeDoc === 'screenshots'
                ? 'bg-[#142238] text-[#FFFFFF]'
                : 'bg-[#F4F6F9] text-[#475569]'
            }`}
          >
            Ảnh chụp ({screenshotCompletedCount}/{DEFAULT_SCREENSHOT_ITEMS.length})
          </button>
        </div>
      </header>

      {/* PRINT-ONLY BANNER */}
      <div className="hidden print:block border-b-2 border-[#142238] pb-3 mb-4 px-4">
        <div className="text-[11px] font-mono uppercase tracking-widest text-[#475569]">
          THE DAIKY MIX · QUY CHUẨN SOP NAVY (#142238) &amp; TRẮNG (#FFFFFF)
        </div>
        <div className="text-lg font-bold text-[#142238] mt-1">{activeDocHeaderLabel}</div>
      </div>

      {/* ============================================================
          MAIN 2-COLUMN SOP WORKSTATION
         ============================================================ */}
      <div
        id="top"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6 items-start"
      >
        {/* LEFT STICKY SIDEBAR (~260px matching SOP reference) */}
        <aside className="no-print w-full lg:w-[260px] shrink-0 lg:sticky lg:top-22 bg-[#FFFFFF] border border-[#142238]/12 rounded-xl p-4 space-y-5">
          {/* Document Family Switcher */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              BỘ HỒ SƠ KỸ THUẬT
            </div>
            <div className="bg-[#F4F6F9] p-1 rounded-lg grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => switchDoc('doc1')}
                className={`py-2 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  selectedDocFamily === 'doc1' && activeDoc !== 'screenshots'
                    ? 'bg-[#142238] text-[#FFFFFF]'
                    : selectedDocFamily === 'doc1'
                      ? 'bg-[#142238]/85 text-[#FFFFFF]'
                      : 'text-[#475569] hover:text-[#142238]'
                }`}
              >
                Tài liệu 01
              </button>
              <button
                type="button"
                onClick={() => switchDoc('doc2')}
                className={`py-2 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  selectedDocFamily === 'doc2' && activeDoc !== 'screenshots'
                    ? 'bg-[#142238] text-[#FFFFFF]'
                    : selectedDocFamily === 'doc2'
                      ? 'bg-[#142238]/85 text-[#FFFFFF]'
                      : 'text-[#475569] hover:text-[#142238]'
                }`}
              >
                Tài liệu 02
              </button>
            </div>
          </div>

          {/* Numbered Sidebar TOC */}
          <div className="space-y-2 border-t border-[#142238]/10 pt-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              MỤC LỤC {selectedDocFamily === 'doc1' ? 'TÀI LIỆU 01' : 'TÀI LIỆU 02'}
            </div>
            <nav className="space-y-1" aria-label="Mục lục tài liệu">
              {sidebarTocList.map((entry) => {
                const isSelected = activeDoc !== 'screenshots' && activeSectionAnchor === entry.anchor;
                return (
                  <button
                    key={entry.anchor}
                    type="button"
                    onClick={() => navigateToSection(selectedDocFamily, entry.anchor)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F4F6F9] text-[#142238] font-semibold'
                        : 'text-[#334155] hover:bg-[#F4F6F9]/70 hover:text-[#142238]'
                    }`}
                  >
                    <span className="font-mono text-[11px] font-bold text-[#64748B] tabular-nums shrink-0 mt-0.5">
                      {entry.num}
                    </span>
                    <span className="text-xs leading-snug">{entry.title}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Color Standard & Stacked Export Actions */}
          <div className="space-y-3 border-t border-[#142238]/10 pt-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              QUY CHUẨN MÀU &amp; XUẤT BẢN
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-xs bg-[#142238] inline-block" />
                <span>#142238</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-xs bg-[#FFFFFF] border border-[#142238]/25 inline-block" />
                <span>#FFFFFF</span>
              </span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleExportWord('doc1')}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E3354] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải Tài liệu 01 (.docx)</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportWord('doc2')}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E3354] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải Tài liệu 02 (.docx)</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#142238]/20 bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F4F6F9] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In / Xuất PDF</span>
              </button>

              <button
                type="button"
                onClick={() => switchDoc('screenshots')}
                className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  activeDoc === 'screenshots'
                    ? 'border-[#142238] bg-[#F4F6F9] text-[#142238]'
                    : 'border-[#142238]/20 bg-[#FFFFFF] text-[#142238] hover:bg-[#F4F6F9]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>
                  Quản lý Ảnh chụp ({screenshotCompletedCount}/{DEFAULT_SCREENSHOT_ITEMS.length})
                </span>
              </button>
            </div>

            {/* Quiet Secondary Tools */}
            <div className="pt-2 border-t border-[#142238]/10 space-y-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setGasGuideOpen(true)}
                className="w-full text-left flex items-center justify-between py-1 text-[#334155] hover:text-[#142238] font-medium cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Hướng dẫn Deploy GAS 3 file</span>
                </span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="w-full text-left flex items-center justify-between py-1 text-[#334155] hover:text-[#142238] font-medium cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Tải Markdown (.md)</span>
                </span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={resetChecklist}
                className="w-full text-left flex items-center gap-1.5 py-1 text-[#64748B] hover:text-[#142238] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại Checklist &amp; Ảnh</span>
              </button>
              <div className="pt-1 flex items-center gap-1.5 text-[#64748B]">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{syncNotice}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT A4 DOCUMENT WORKSPACE */}
        <main className="flex-1 min-w-0 w-full space-y-4">
          {/* Top Document Spec Strip */}
          <div className="no-print max-w-[920px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-2 font-semibold text-[#142238]">
              <FileText className="w-4 h-4 shrink-0" />
              <span>{activeDocHeaderLabel}</span>
            </div>
            <div className="text-[#64748B]">
              Bố cục SOP chuẩn · Chỉ dùng Navy (#142238) &amp; Trắng (#FFFFFF)
            </div>
          </div>

          {exportStatus && (
            <div className="no-print max-w-[920px] mx-auto bg-[#FFFFFF] border border-[#142238]/20 rounded-lg px-4 py-2.5 text-xs text-[#142238] flex items-center justify-between gap-3">
              <span>{exportStatus}</span>
              <button
                type="button"
                onClick={() => setExportStatus('')}
                className="text-[#64748B] hover:text-[#142238] font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {/* ============================================================
              CENTERED A4 PAPER SHEET
             ============================================================ */}
          <article className="max-w-[920px] mx-auto bg-[#FFFFFF] border border-[#142238]/12 rounded-xl shadow-xs overflow-hidden print:border-0 print:shadow-none print:rounded-none">
            {/* VIEW: SCREENSHOT MANAGER */}
            {activeDoc === 'screenshots' && (
              <div className="px-6 sm:px-12 py-10 space-y-6">
                <div className="text-center pb-8 border-b border-[#142238]/12">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#142238]">
                    Kho Ảnh Chụp Màn Hình Thực Tế
                  </h1>
                  <p className="text-sm text-[#475569] mt-2">
                    Thương hiệu: THE DAIKY MIX · Chuẩn đối soát 8 màn hình hệ thống V2.0
                  </p>
                  <div className="w-24 h-[2px] bg-[#142238] mx-auto mt-6" />
                </div>
                {renderScreenshotCards()}
                <div className="pt-4 border-t border-[#142238]/10 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => switchDoc('doc1')}
                    className="px-4 py-2 rounded-lg border border-[#142238]/20 text-xs font-semibold text-[#142238] hover:bg-[#F4F6F9] cursor-pointer"
                  >
                    ← Quay lại Tài liệu 01: Tổng quan
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDoc('doc2')}
                    className="px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E3354] cursor-pointer"
                  >
                    Mở Tài liệu 02: Sổ tay GAS →
                  </button>
                </div>
              </div>
            )}

            {/* ============================================================
                TÀI LIỆU 01: HỒ SƠ TỔNG QUAN HỆ THỐNG V2.0
               ============================================================ */}
            {activeDoc === 'doc1' && (
              <div className="divide-y divide-[#142238]/10">
                {/* Formal SOP Cover & Centered TOC */}
                <section className="px-6 sm:px-14 pt-12 pb-12 text-center">
                  <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#142238] leading-[1.22]">
                    Hồ sơ Tổng quan Hệ thống V2.0
                    <br />
                    7 Website · Node/Express &amp; GAS
                  </h1>
                  <p className="text-sm text-[#334155] mt-3.5">
                    Thương hiệu: THE DAIKY MIX · Tài liệu 01
                  </p>

                  <div className="w-28 h-[2px] bg-[#142238] mx-auto my-8" />

                  <div className="text-sm font-bold text-[#142238] mb-5">Nội dung tài liệu</div>

                  <div className="max-w-[540px] mx-auto space-y-3 text-left">
                    {DOC1_TOC_ENTRIES.map((row) => (
                      <button
                        key={row.anchor}
                        type="button"
                        onClick={() => navigateToSection('doc1', row.anchor)}
                        className="w-full flex items-baseline justify-between gap-4 py-1 text-[13px] hover:bg-[#F4F6F9] px-2 rounded transition-colors cursor-pointer"
                      >
                        <span className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono font-bold text-[#142238] tabular-nums shrink-0">
                            {row.num}
                          </span>
                          <span className="font-medium text-[#142238]">{row.title}</span>
                        </span>
                        <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                          {row.pageLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* 01: Tổng quan Hệ sinh thái V2.0 */}
                <section id="doc1-sec-01" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-5">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
                      01. Tổng quan Hệ sinh thái V2.0 (7 Giao diện Web)
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.2</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                    Hệ sinh thái vận hành THE DAIKY MIX được tổ chức theo kiến trúc 7 Web chuyên biệt:
                    4 Web dùng chung CSDL 11 bảng (Studio, SMART SHOP, Storefront, Brand &amp; Growth OS)
                    và 3 Web tách độc lập 3 file GAS (Báo cáo SP Mới, Timeline Triển khai, Sổ tay Kỹ thuật V2.0).
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="border border-[#142238]/15 rounded-lg p-3.5 bg-[#F4F6F9]/50">
                      <div className="text-[11px] font-medium text-[#64748B]">Tổng Giao diện Web</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-[#142238] mt-1">
                        07 Web
                      </div>
                    </div>
                    <div className="border border-[#142238]/15 rounded-lg p-3.5 bg-[#F4F6F9]/50">
                      <div className="text-[11px] font-medium text-[#64748B]">Google Sheets Lõi</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-[#142238] mt-1">
                        11 + 3
                      </div>
                    </div>
                    <div className="border border-[#142238]/15 rounded-lg p-3.5 bg-[#F4F6F9]/50">
                      <div className="text-[11px] font-medium text-[#64748B]">Ảnh Bổ sung</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-[#142238] mt-1">
                        {screenshotCompletedCount}/{DEFAULT_SCREENSHOT_ITEMS.length}
                      </div>
                    </div>
                    <div className="border border-[#142238]/15 rounded-lg p-3.5 bg-[#F4F6F9]/50">
                      <div className="text-[11px] font-medium text-[#64748B]">Kiểm thử Nghiệm thu</div>
                      <div className="font-mono tabular-nums text-xl font-bold text-[#142238] mt-1">
                        {completedCount}/{DEFAULT_DIAGNOSTIC_CHECKLIST.length}
                      </div>
                    </div>
                  </div>
                </section>

                {/* 02: Giao diện & Trải nghiệm 7 Website Thực tế */}
                <section id="doc1-sec-02" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
                      02. Giao diện &amp; Trải nghiệm 7 Website Thực tế
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.3</span>
                  </div>
                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[780px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5">Web</th>
                          <th className="py-2.5 px-3.5">Tên Phân hệ &amp; Modules</th>
                          <th className="py-2.5 px-3.5">Route / GAS</th>
                          <th className="py-2.5 px-3.5">Nhóm Deploy</th>
                          <th className="py-2.5 px-3.5">Đối tượng &amp; Trải nghiệm UX</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {ECOSYSTEM_WEBS_V2.map((w) => (
                          <tr key={w.id} className="hover:bg-[#F4F6F9]/60">
                            <td className="py-2.5 px-3.5 font-mono font-bold whitespace-nowrap">
                              {w.index}
                            </td>
                            <td className="py-2.5 px-3.5">
                              <div className="font-bold">{w.name}</div>
                              <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                                {w.coreModules}
                              </div>
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-[11px]">
                              <div className="font-semibold">{w.webRoute}</div>
                              <div className="text-[#64748B]">{w.gasPageParam}</div>
                            </td>
                            <td className="py-2.5 px-3.5 font-semibold whitespace-nowrap text-[#334155]">
                              {w.deployGroup}
                            </td>
                            <td className="py-2.5 px-3.5 leading-relaxed text-[#334155]">
                              <strong className="text-[#142238]">{w.audience}:</strong>{' '}
                              {w.uxHighlights}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 03: Dual-Runtime Architecture */}
                <section id="doc1-sec-03" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Server className="w-4 h-4" />
                      <span>03. Kiến trúc Hệ thống Thực tế (Dual-Runtime)</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.6</span>
                  </div>
                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5 w-48">Thành phần</th>
                          <th className="py-2.5 px-3.5">Runtime 1: Node.js / Express + React SPA</th>
                          <th className="py-2.5 px-3.5">Runtime 2: Google Apps Script (GAS Web App)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {DUAL_RUNTIME_COMPARISON.map((row) => (
                          <tr key={row.criterion} className="hover:bg-[#F4F6F9]/60">
                            <td className="py-2.5 px-3.5 font-bold">{row.criterion}</td>
                            <td className="py-2.5 px-3.5 leading-relaxed text-[#334155]">
                              {row.nodeExpressRuntime}
                            </td>
                            <td className="py-2.5 px-3.5 leading-relaxed text-[#334155]">
                              {row.gasRuntime}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 04: Google Sheets Schema */}
                <section id="doc1-sec-04" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Database className="w-4 h-4" />
                      <span>04. Dữ liệu &amp; Cấu trúc Google Sheets (11 Bảng Lõi + 3 DB Riêng)</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.8</span>
                  </div>
                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[760px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5">Tên Tab Sheet</th>
                          <th className="py-2.5 px-3.5">Phạm vi</th>
                          <th className="py-2.5 px-3.5">Khóa chính</th>
                          <th className="py-2.5 px-3.5">Các cột trọng yếu</th>
                          <th className="py-2.5 px-3.5">Mục đích &amp; Web ghi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {GOOGLE_SHEETS_SCHEMA_11.map((tbl) => (
                          <tr key={tbl.id} className="hover:bg-[#F4F6F9]/60">
                            <td className="py-2.5 px-3.5 font-mono font-bold whitespace-nowrap">
                              {tbl.tabName}
                            </td>
                            <td className="py-2.5 px-3.5 whitespace-nowrap font-medium text-[#334155]">
                              {tbl.scope}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-[11px]">{tbl.primaryKey}</td>
                            <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#475569]">
                              {tbl.keyColumns}
                            </td>
                            <td className="py-2.5 px-3.5 leading-relaxed text-[#334155]">
                              <div>{tbl.purpose}</div>
                              <div className="text-[11px] text-[#64748B] mt-0.5">
                                Nguồn ghi: {tbl.writerWebs}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 05: Real-time 3-Layer Sync & Status Mapping */}
                <section id="doc1-sec-05" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-5">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Layers className="w-4 h-4" />
                      <span>05. Chức năng Module &amp; Đồng bộ Real-time 3 Lớp</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.11</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {THREE_SYNC_LAYERS.map((layer) => (
                      <div
                        key={layer.id}
                        className="border border-[#142238]/15 rounded-lg bg-[#F4F6F9]/45 p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs font-mono">
                            <span className="font-bold text-[#142238] uppercase">
                              {layer.layerOrder}
                            </span>
                            <span className="tabular-nums font-semibold text-[#142238] bg-[#FFFFFF] border border-[#142238]/15 px-2 py-0.5 rounded">
                              {layer.latency}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#142238]">{layer.title}</h3>
                          <p className="text-xs text-[#334155] leading-relaxed">{layer.description}</p>
                        </div>
                        <div className="pt-2.5 border-t border-[#142238]/10 text-[11px] space-y-1">
                          <div className="font-mono text-[#142238] break-all">{layer.transport}</div>
                          <div className="text-[#64748B]">
                            {layer.entryFile} · <span className="font-mono">{layer.entryFunction}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5">Trạng thái Studio</th>
                          <th className="py-2.5 px-3.5">Shop / Storefront</th>
                          <th className="py-2.5 px-3.5">Hành vi trên Storefront</th>
                          <th className="py-2.5 px-3.5">Dữ liệu bảo toàn</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {STATUS_MAPPING_RULES.map((rule) => (
                          <tr key={rule.id} className="hover:bg-[#F4F6F9]/60">
                            <td className="py-2.5 px-3.5 font-medium whitespace-nowrap">
                              <code className="font-mono text-[11px] bg-[#F4F6F9] px-1 rounded">
                                {rule.studioStatus}
                              </code>{' '}
                              ({rule.studioLabel})
                            </td>
                            <td className="py-2.5 px-3.5 font-semibold whitespace-nowrap">
                              <code className="font-mono text-[11px] bg-[#F4F6F9] px-1 rounded">
                                {rule.shopPublishStatus}
                              </code>{' '}
                              ({rule.shopLabel})
                            </td>
                            <td className="py-2.5 px-3.5 text-[#334155]">{rule.storefrontBehavior}</td>
                            <td className="py-2.5 px-3.5 text-[#475569]">{rule.dataPreserved}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 06: System Evaluation, Limits & Upgrade Proposals */}
                <section id="doc1-sec-06" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
                      06. Đánh giá Thực tế, Giới hạn &amp; Đề xuất Nâng cấp
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.13</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {SYSTEM_EVALUATION_AND_UPGRADES.map((ev) => (
                      <div
                        key={ev.id}
                        className="border border-[#142238]/15 rounded-lg bg-[#F4F6F9]/45 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-[#142238]/10 pb-2">
                          <h3 className="text-sm font-bold text-[#142238]">{ev.area}</h3>
                          <span className="font-mono text-[11px] font-bold text-[#142238] border border-[#142238]/20 bg-[#FFFFFF] px-2 py-0.5 rounded">
                            {ev.priority}
                          </span>
                        </div>
                        <div className="text-xs text-[#334155] space-y-1.5 leading-relaxed">
                          <div>
                            <strong className="text-[#142238]">Điểm mạnh:</strong> {ev.strengths}
                          </div>
                          <div>
                            <strong className="text-[#142238]">Giới hạn hiện tại:</strong>{' '}
                            {ev.currentLimits}
                          </div>
                          <div>
                            <strong className="text-[#142238]">Phương án nâng cấp:</strong>{' '}
                            {ev.recommendedUpgrade}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 07: Interactive Screenshot Checklist */}
                <section id="doc1-sec-07" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Camera className="w-4 h-4" />
                      <span>07. Danh mục Ảnh chụp Màn hình Cần Bổ sung</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.14</span>
                  </div>
                  {renderScreenshotCards()}
                </section>

                {/* 08: Security & Backups */}
                <section id="doc1-sec-08" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      <span>08. (Đề xuất) Bảo mật API Key, Phân quyền &amp; Sao lưu Định kỳ</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.16</span>
                  </div>
                  <div className="rounded-lg bg-[#142238] text-[#FFFFFF] p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs leading-relaxed">
                    <div>
                      <div className="font-bold text-[#FFFFFF] mb-1">1. Giữ kín Gemini API Key</div>
                      <p className="text-[#CBD5E1]">
                        Tuyệt đối không dán khóa API trực tiếp trong file React/HTML. Trên Node lưu tại biến
                        môi trường server; trên GAS lưu tại Script Properties (<code className="font-mono">GEMINI_API_KEY</code>).
                      </p>
                    </div>
                    <div>
                      <div className="font-bold text-[#FFFFFF] mb-1">2. Tách Quyền Web Khách vs Nội bộ</div>
                      <p className="text-[#CBD5E1]">
                        Storefront và Báo cáo SP Mới ở chế độ Đối tác (<code className="font-mono">Anyone</code>)
                        không bao giờ trả <code className="font-mono">cost_price</code>, biên lãi hoặc nguồn 1688.
                      </p>
                    </div>
                    <div>
                      <div className="font-bold text-[#FFFFFF] mb-1">3. Lịch Sao lưu JSON + Google Sheet</div>
                      <p className="text-[#CBD5E1]">
                        Trước mỗi đợt chỉnh sửa <code className="font-mono">Code.gs</code> hoặc cập nhật
                        Version GAS mới, bấm sao lưu JSON và tạo bản sao Sheet Database chính.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ============================================================
                TÀI LIỆU 02: SỔ TAY KỸ THUẬT & TỰ SỬA CODE GAS (DETAILS)
               ============================================================ */}
            {activeDoc === 'doc2' && (
              <div className="divide-y divide-[#142238]/10">
                {/* Formal SOP Cover & Centered TOC */}
                <section className="px-6 sm:px-14 pt-12 pb-12 text-center">
                  <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#142238] leading-[1.22]">
                    Sổ tay Kỹ thuật &amp; Tự Sửa Code GAS
                    <br />
                    Workflow 4 Nhánh · Sự cố · Deploy
                  </h1>
                  <p className="text-sm text-[#334155] mt-3.5">
                    Thương hiệu: THE DAIKY MIX · Tài liệu 02
                  </p>

                  <div className="w-28 h-[2px] bg-[#142238] mx-auto my-8" />

                  <div className="text-sm font-bold text-[#142238] mb-5">Nội dung tài liệu</div>

                  <div className="max-w-[540px] mx-auto space-y-3 text-left">
                    {DOC2_TOC_ENTRIES.map((row) => (
                      <button
                        key={row.anchor}
                        type="button"
                        onClick={() => navigateToSection('doc2', row.anchor)}
                        className="w-full flex items-baseline justify-between gap-4 py-1 text-[13px] hover:bg-[#F4F6F9] px-2 rounded transition-colors cursor-pointer"
                      >
                        <span className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono font-bold text-[#142238] tabular-nums shrink-0">
                            {row.num}
                          </span>
                          <span className="font-medium text-[#142238]">{row.title}</span>
                        </span>
                        <span className="font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                          {row.pageLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                {/* 01: Workflow 4 Nhánh & Simulator */}
                <section id="doc2-sec-01" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-6">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
                      01. Workflow 4 Nhánh Luồng Data Xử lý Toàn Hệ thống
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.2</span>
                  </div>

                  <div className="no-print grid grid-cols-1 md:grid-cols-2 gap-3">
                    {DATA_WORKFLOW_BRANCHES.map((b) => {
                      const selected = b.id === selectedBranchId;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelectedBranchId(b.id)}
                          className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#142238] text-[#FFFFFF] border-[#142238]'
                              : 'bg-[#FFFFFF] text-[#142238] border-[#142238]/15 hover:border-[#142238]'
                          }`}
                        >
                          <div
                            className={`text-[11px] font-mono font-bold ${
                              selected ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                            }`}
                          >
                            {b.code}
                          </div>
                          <div className="text-xs font-bold mt-1 leading-snug">{b.title}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="border border-[#142238]/15 rounded-lg bg-[#F4F6F9]/55 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#142238]/10">
                      <div>
                        <div className="text-[11px] font-mono font-bold text-[#64748B]">
                          {selectedBranch.code} · LUỒNG XỬ LÝ CHI TIẾT
                        </div>
                        <h3 className="text-sm font-bold text-[#142238] mt-0.5">
                          {selectedBranch.title}
                        </h3>
                      </div>
                      <div className="text-[11px] font-mono text-[#475569]">
                        Đích lưu: {selectedBranch.targetStorage}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-7 space-y-2">
                        <div className="text-xs text-[#334155]">
                          <strong className="text-[#142238]">Điểm kích hoạt (Trigger):</strong>{' '}
                          {selectedBranch.trigger}
                        </div>
                        <div className="space-y-1.5 pt-1">
                          {selectedBranch.pipelineSteps.map((step) => (
                            <div
                              key={step}
                              className="px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#142238]/12 text-xs text-[#142238]"
                            >
                              {step}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#142238]/12 rounded-lg p-4 flex flex-col justify-between gap-3 text-xs">
                        <div className="space-y-1.5">
                          <div className="font-bold text-[#142238]">Rủi ro nếu nhánh này đứt gãy:</div>
                          <p className="text-[#334155] leading-relaxed">{selectedBranch.failureImpact}</p>
                        </div>
                        <div className="pt-3 border-t border-[#142238]/10 space-y-1.5">
                          <div className="font-bold text-[#142238]">Hướng xử lý tức thì:</div>
                          <p className="text-[#334155] leading-relaxed">{selectedBranch.quickRecovery}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Studio Status Simulator (strictly #142238 & #FFFFFF) */}
                  <div className="border border-[#142238]/15 rounded-lg bg-[#FFFFFF] p-5 space-y-4">
                    <div className="flex flex-col gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#142238]">
                          Mô phỏng Ánh xạ Trạng thái Nhánh A (Studio → Shop Manager → Storefront)
                        </h3>
                        <p className="text-xs text-[#475569] mt-0.5">
                          Chọn trạng thái trong Studio để kiểm tra sơ đồ luồng 3 lớp và JSON Payload gửi sang{' '}
                          <code className="font-mono">POST /api/shop/sync-products</code>.
                        </p>
                      </div>
                      <div className="no-print flex flex-wrap gap-2">
                        {STATUS_MAPPING_RULES.map((rule) => {
                          const selected = rule.studioStatus === simStatus;
                          return (
                            <button
                              key={rule.id}
                              type="button"
                              onClick={() => setSimStatus(rule.studioStatus)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#142238] text-[#FFFFFF] border-[#142238]'
                                  : 'bg-[#FFFFFF] text-[#334155] border-[#142238]/18 hover:border-[#142238]'
                              }`}
                            >
                              {rule.studioLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-[#F4F6F9] border border-[#142238]/12 rounded-lg p-3 overflow-x-auto">
                      <svg
                        viewBox="0 0 980 200"
                        className="w-full min-w-[700px] h-auto"
                        role="img"
                        aria-label="Sơ đồ luồng đồng bộ Real-time 3 Web THE DAIKY MIX"
                      >
                        <defs>
                          <marker
                            id="tdm-arrow-navy"
                            viewBox="0 0 10 10"
                            refX="9"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto-start-reverse"
                          >
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#142238" />
                          </marker>
                        </defs>

                        <rect x="14" y="28" width="215" height="140" rx="10" fill="#142238" />
                        <text x="30" y="54" fill="#CBD5E1" fontSize="10" fontWeight="700" fontFamily="monospace">
                          1. WEB STUDIO (/)
                        </text>
                        <text x="30" y="78" fill="#FFFFFF" fontSize="13" fontWeight="700">
                          GlobalDashboardView
                        </text>
                        <text x="30" y="100" fill="#CBD5E1" fontSize="11" fontFamily="monospace">
                          status = &quot;{activeSimRule.studioStatus}&quot;
                        </text>
                        <rect
                          x="30"
                          y="116"
                          width="183"
                          height="34"
                          rx="6"
                          fill="#FFFFFF"
                          fillOpacity={isPublished ? 1 : 0.14}
                        />
                        <text
                          x="42"
                          y="137"
                          fill={isPublished ? '#142238' : '#FFFFFF'}
                          fontSize="11"
                          fontWeight="700"
                        >
                          Nhãn: {activeSimRule.studioLabel}
                        </text>

                        <line
                          x1="229"
                          y1="98"
                          x2="275"
                          y2="98"
                          stroke="#142238"
                          strokeWidth="2"
                          markerEnd="url(#tdm-arrow-navy)"
                        />

                        <rect
                          x="279"
                          y="14"
                          width="245"
                          height="170"
                          rx="10"
                          fill="#FFFFFF"
                          stroke="#142238"
                          strokeOpacity="0.24"
                        />
                        <text x="295" y="38" fill="#142238" fontSize="10" fontWeight="700" fontFamily="monospace">
                          2. BỘ PHÁT 3 LỚP ĐỒNG BỘ
                        </text>
                        <rect x="295" y="50" width="213" height="36" rx="6" fill="#F4F6F9" stroke="#CBD5E1" />
                        <text x="305" y="67" fill="#142238" fontSize="11" fontWeight="700">
                          Lớp 1 (&lt;50ms): broadcastRealtimeSync()
                        </text>
                        <text x="305" y="80" fill="#475569" fontSize="10" fontFamily="monospace">
                          tdm_realtime_sync_v1 + ping
                        </text>

                        <rect x="295" y="94" width="213" height="36" rx="6" fill="#F4F6F9" stroke="#CBD5E1" />
                        <text x="305" y="111" fill="#142238" fontSize="11" fontWeight="700">
                          Lớp 2 (150ms): Server &amp; GAS Upsert
                        </text>
                        <text x="305" y="124" fill="#475569" fontSize="10" fontFamily="monospace">
                          mode: &quot;upsert&quot; · Products Sheet
                        </text>

                        <rect x="295" y="138" width="213" height="36" rx="6" fill="#F4F6F9" stroke="#CBD5E1" />
                        <text x="305" y="155" fill="#142238" fontSize="11" fontWeight="700">
                          Lớp 3 (15s): Silent Poll &amp; Wake
                        </text>
                        <text x="305" y="168" fill="#475569" fontSize="10" fontFamily="monospace">
                          focus · visibilitychange · 15000ms
                        </text>

                        <line
                          x1="524"
                          y1="62"
                          x2="572"
                          y2="62"
                          stroke="#142238"
                          strokeWidth="2"
                          markerEnd="url(#tdm-arrow-navy)"
                        />
                        <line
                          x1="524"
                          y1="142"
                          x2="572"
                          y2="142"
                          stroke="#142238"
                          strokeWidth="2"
                          markerEnd="url(#tdm-arrow-navy)"
                        />

                        <rect
                          x="576"
                          y="18"
                          width="390"
                          height="76"
                          rx="10"
                          fill="#FFFFFF"
                          stroke="#142238"
                          strokeOpacity="0.24"
                        />
                        <text x="594" y="40" fill="#475569" fontSize="10" fontWeight="700" fontFamily="monospace">
                          3A. SMART SHOP (/shop-manager.html)
                        </text>
                        <text x="594" y="60" fill="#142238" fontSize="12.5" fontWeight="700">
                          publishStatus = &quot;{activeSimRule.shopPublishStatus}&quot; ({activeSimRule.shopLabel})
                        </text>
                        <text x="594" y="79" fill="#475569" fontSize="11">
                          pullCentralStoreBridge(true, true) cập nhật tên, giá, ảnh, kích thước
                        </text>

                        <rect
                          x="576"
                          y="108"
                          width="390"
                          height="76"
                          rx="10"
                          fill={isPublished ? '#142238' : '#FFFFFF'}
                          stroke="#142238"
                          strokeWidth={isPublished ? 1 : 1.5}
                        />
                        <text
                          x="594"
                          y="130"
                          fill={isPublished ? '#CBD5E1' : '#64748B'}
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          3B. STOREFRONT (/storefront.html)
                        </text>
                        <text
                          x="594"
                          y="150"
                          fill={isPublished ? '#FFFFFF' : '#142238'}
                          fontSize="12.5"
                          fontWeight="700"
                        >
                          {isPublished
                            ? 'HIỂN THỊ CÔNG KHAI · CHO PHÉP ĐẶT HÀNG'
                            : 'ĐÃ ẨN KHỎI STOREFRONT · CHẶN ĐẶT NHẦM'}
                        </text>
                        <text
                          x="594"
                          y="169"
                          fill={isPublished ? '#CBD5E1' : '#475569'}
                          fontSize="11"
                        >
                          fetchCatalog(true) làm mới nền không chớp skeleton loader
                        </text>
                      </svg>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-6 border border-[#142238]/12 rounded-lg p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#142238]/10">
                          <span className="font-bold text-[#142238]">
                            Studio: {activeSimRule.studioLabel} ({activeSimRule.studioStatus})
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#142238]" />
                          <span className="font-bold text-[#142238]">
                            {activeSimRule.shopLabel} ({activeSimRule.shopPublishStatus})
                          </span>
                        </div>
                        <div className="text-[#334155]">
                          <strong className="text-[#142238]">Hành vi Storefront:</strong>{' '}
                          {activeSimRule.storefrontBehavior}
                        </div>
                        <div className="text-[#475569]">
                          <strong className="text-[#142238]">Dữ liệu bảo toàn:</strong>{' '}
                          {activeSimRule.dataPreserved}
                        </div>
                      </div>
                      <div className="lg:col-span-6 bg-[#142238] text-[#FFFFFF] rounded-lg p-4 overflow-x-auto">
                        <pre className="text-[11px] font-mono leading-relaxed">
                          <code>{simulatedPayload}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 02: Troubleshooting Playbook */}
                <section id="doc2-sec-02" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238]">
                      02. Playbook Xử lý Sự cố Chi tiết Theo Từng Nhánh
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.5</span>
                  </div>

                  <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Tìm theo triệu chứng, tên file, CORS / 50K ký tự..."
                        aria-label="Tìm kiếm lỗi theo nhánh"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#142238]/20 bg-[#FFFFFF] text-[#142238]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        value={branchFilter}
                        onChange={(e) =>
                          setBranchFilter(e.target.value as 'all' | DataWorkflowBranch['id'])
                        }
                        className="px-3 py-2 rounded-lg border border-[#142238]/20 bg-[#FFFFFF] text-[#142238] font-semibold"
                      >
                        <option value="all">Tất cả 4 Nhánh</option>
                        <option value="branch-sync">Nhánh A · Đồng bộ SP</option>
                        <option value="branch-orders">Nhánh B · Đơn &amp; Kho</option>
                        <option value="branch-ai">Nhánh C · AI doPost</option>
                        <option value="branch-chunk">Nhánh D · Chunk &amp; Deploy</option>
                      </select>

                      {(
                        [
                          ['all', 'Mọi mức'],
                          ['high', 'Ưu tiên Cao'],
                          ['medium', 'Trung bình'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSeverityFilter(key)}
                          className={`px-3 py-2 rounded-lg font-semibold border cursor-pointer ${
                            severityFilter === key
                              ? 'bg-[#142238] text-[#FFFFFF] border-[#142238]'
                              : 'bg-[#FFFFFF] text-[#334155] border-[#142238]/15'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    {filteredErrors.map((errCase) => (
                      <article
                        key={errCase.id}
                        className="border border-[#142238]/15 rounded-lg bg-[#FFFFFF] overflow-hidden"
                      >
                        <div className="px-4 py-3 bg-[#F4F6F9] border-b border-[#142238]/10 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#FFFFFF] bg-[#142238] px-2 py-0.5 rounded">
                              {errCase.code}
                            </span>
                            <span className="text-xs font-semibold text-[#475569]">
                              {errCase.branchLabel}
                            </span>
                            <h3 className="text-sm font-bold text-[#142238]">{errCase.symptom}</h3>
                          </div>
                          <span className="text-[11px] font-mono font-bold uppercase text-[#142238]">
                            {errCase.severity === 'high' ? 'Ưu tiên Cao' : 'Trung bình'}
                          </span>
                        </div>

                        <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-3.5 text-xs">
                          <div className="space-y-2">
                            <div>
                              <strong className="text-[#142238]">Nguyên nhân gốc: </strong>
                              <span className="text-[#334155]">{errCase.rootCause}</span>
                            </div>
                            <div>
                              <strong className="text-[#142238]">File kiểm tra: </strong>
                              <code className="font-mono text-[11px] bg-[#F4F6F9] px-1.5 py-0.5 rounded text-[#142238]">
                                {errCase.fileLocation}
                              </code>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <div>
                              <strong className="text-[#142238]">DevTools: </strong>
                              <span className="text-[#334155]">{errCase.devtoolsCheck}</span>
                            </div>
                            <div>
                              <strong className="text-[#142238]">Sheet / Server: </strong>
                              <span className="text-[#334155]">{errCase.sheetOrServerCheck}</span>
                            </div>
                            <div className="pt-1 text-[#142238] font-medium">
                              <strong>Cách xử lý chuẩn: </strong>
                              {errCase.fixAction}
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* 03: Before/After Code Diffs */}
                <section id="doc2-sec-03" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-5">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <GitCompare className="w-4 h-4" />
                      <span>03. Đối chiếu Code Ban Đầu &amp; Code Đã Chỉnh Sửa (Before / After)</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.8</span>
                  </div>

                  <div className="space-y-5">
                    {CODE_BEFORE_AFTER_DIFFS.map((diff) => {
                      const viewMode = diffModeById[diff.id] || 'split';
                      return (
                        <div
                          key={diff.id}
                          className="border border-[#142238]/18 rounded-lg overflow-hidden bg-[#FFFFFF]"
                        >
                          <div className="px-4 py-3 bg-[#F4F6F9] border-b border-[#142238]/12 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-[#142238]">{diff.title}</div>
                              <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                                {diff.filePath}
                              </div>
                            </div>
                            <div className="no-print flex flex-wrap items-center gap-1.5">
                              {(
                                [
                                  ['split', 'Song song'],
                                  ['before', 'Code Cũ'],
                                  ['after', 'Code Mới'],
                                ] as const
                              ).map(([k, lbl]) => (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => setDiffModeById((p) => ({...p, [diff.id]: k}))}
                                  className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                    viewMode === k
                                      ? 'bg-[#142238] text-[#FFFFFF] border-[#142238]'
                                      : 'bg-[#FFFFFF] text-[#334155] border-[#142238]/15'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => copySnippet(diff.id, diff.afterCode)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#142238]/20 bg-[#FFFFFF] text-[11px] font-semibold text-[#142238] cursor-pointer"
                              >
                                {copiedId === diff.id ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Đã chép</span>
                                  </>
                                ) : (
                                  <>
                                    <ClipboardCopy className="w-3 h-3 text-[#64748B]" />
                                    <span>Chép bản sửa</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="px-4 py-2.5 text-xs text-[#334155] border-b border-[#142238]/10">
                            {diff.problemSolved}
                          </div>

                          <div
                            className={`grid grid-cols-1 ${
                              viewMode === 'split' ? 'lg:grid-cols-2' : ''
                            } divide-y lg:divide-y-0 lg:divide-x divide-[#142238]/15`}
                          >
                            {viewMode !== 'after' && (
                              <div className="flex flex-col">
                                <div className="px-4 py-2 bg-[#F4F6F9] text-[#475569] text-[11px] font-mono font-bold border-b border-[#142238]/10">
                                  BEFORE · CODE BAN ĐẦU
                                </div>
                                <pre className="p-4 bg-[#FFFFFF] text-[#475569] text-[11px] font-mono leading-relaxed overflow-x-auto flex-1">
                                  <code>{diff.beforeCode}</code>
                                </pre>
                              </div>
                            )}
                            {viewMode !== 'before' && (
                              <div className="flex flex-col">
                                <div className="px-4 py-2 bg-[#142238] text-[#FFFFFF] text-[11px] font-mono font-bold">
                                  AFTER · CODE ĐÃ CHỈNH SỬA CHUẨN
                                </div>
                                <pre className="p-4 bg-[#142238] text-[#FFFFFF] text-[11px] font-mono leading-relaxed overflow-x-auto flex-1">
                                  <code>{diff.afterCode}</code>
                                </pre>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 04: Cross-Sync Columns & Snippets */}
                <section id="doc2-sec-04" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-5">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Code2 className="w-4 h-4" />
                      <span>04. Ánh xạ Cross-Sync GAS &amp; Mã nguồn Tham chiếu Bảo trì</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.10</span>
                  </div>

                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[660px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5">Cột Sheet Products</th>
                          <th className="py-2.5 px-3.5">Nguồn từ Studio</th>
                          <th className="py-2.5 px-3.5">Quy tắc chuyển đổi</th>
                          <th className="py-2.5 px-3.5">Nơi sử dụng</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {GAS_CROSS_SYNC_COLUMNS.map((col) => (
                          <tr key={col.columnName} className="hover:bg-[#F4F6F9]/60">
                            <td className="py-2.5 px-3.5 font-mono font-bold">{col.columnName}</td>
                            <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#475569]">
                              {col.sourceStudioField}
                            </td>
                            <td className="py-2.5 px-3.5 leading-relaxed text-[#334155]">
                              {col.transformationRule}
                            </td>
                            <td className="py-2.5 px-3.5 text-[#475569]">{col.consumerUsage}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {CODE_SNIPPETS.map((snippet) => (
                      <div
                        key={snippet.id}
                        className="border border-[#142238]/16 rounded-lg overflow-hidden bg-[#FFFFFF] flex flex-col"
                      >
                        <div className="px-4 py-3 bg-[#F4F6F9] border-b border-[#142238]/10 flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-[#142238]">{snippet.title}</div>
                            <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                              {snippet.filePath} · {snippet.lineRef}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => copySnippet(snippet.id, snippet.code)}
                            className="no-print shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#142238]/20 bg-[#FFFFFF] text-[11px] font-semibold text-[#142238] cursor-pointer"
                          >
                            {copiedId === snippet.id ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Đã chép</span>
                              </>
                            ) : (
                              <>
                                <ClipboardCopy className="w-3 h-3 text-[#64748B]" />
                                <span>Sao chép</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="px-4 py-2 text-xs text-[#334155] border-b border-[#142238]/10">
                          {snippet.summary}
                        </div>
                        <pre className="p-3.5 bg-[#142238] text-[#FFFFFF] text-[11px] font-mono leading-relaxed overflow-x-auto flex-1">
                          <code>{snippet.code}</code>
                        </pre>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 05: Golden Rules & Checklist */}
                <section id="doc2-sec-05" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Wrench className="w-4 h-4" />
                      <span>05. Quy tắc Vàng Tự Sửa Code &amp; Checklist Nghiệm thu 4 Nhánh</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.12</span>
                  </div>

                  <div className="border border-[#142238]/15 rounded-lg bg-[#F4F6F9]/55 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#334155]">
                        Luôn giữ <code className="font-mono">LockService.getScriptLock()</code>, giữ{' '}
                        <code className="font-mono">CHUNK_SIZE = 38000</code> dưới trần 50K ký tự/ô và đánh
                        dấu kiểm thử bên dưới trước khi mở bán chính thức.
                      </p>
                      <div className="shrink-0 text-right">
                        <div className="font-mono tabular-nums text-xs font-bold text-[#142238]">
                          {completedCount}/{DEFAULT_DIAGNOSTIC_CHECKLIST.length} đạt ({completionPct}%)
                        </div>
                        <div className="grid grid-cols-6 gap-1 w-36 mt-1.5" aria-hidden="true">
                          {DEFAULT_DIAGNOSTIC_CHECKLIST.map((checkItem) => (
                            <span
                              key={checkItem.id}
                              className={`h-1.5 rounded-xs ${
                                state.checkedIds[checkItem.id] ? 'bg-[#142238]' : 'bg-[#CBD5E1]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {DEFAULT_DIAGNOSTIC_CHECKLIST.map((item) => {
                        const checked = Boolean(state.checkedIds[item.id]);
                        const noteValue = state.notesById[item.id] || '';
                        return (
                          <div
                            key={item.id}
                            className={`border rounded-lg p-3.5 bg-[#FFFFFF] ${
                              checked ? 'border-[#142238]' : 'border-[#142238]/15'
                            }`}
                          >
                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => toggleDiagnosticItem(item.id)}
                                className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                              >
                                {checked ? (
                                  <CheckSquare className="w-4 h-4 text-[#142238] shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                                )}
                                <div className="space-y-1">
                                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#64748B]">
                                    {item.group}
                                  </div>
                                  <div className="text-xs sm:text-sm font-bold text-[#142238]">
                                    {item.title}
                                  </div>
                                  <div className="text-xs text-[#334155]">
                                    <strong className="text-[#142238]">Kiểm tra:</strong>{' '}
                                    <code className="font-mono text-[11px] bg-[#F4F6F9] px-1 rounded">
                                      {item.verificationTarget}
                                    </code>
                                  </div>
                                  <div className="text-xs text-[#475569]">
                                    <strong className="text-[#142238]">Kết quả đạt:</strong>{' '}
                                    {item.expectedResult}
                                  </div>
                                </div>
                              </button>
                              <div className="lg:w-64 shrink-0">
                                <label
                                  htmlFor={`note-${item.id}`}
                                  className="block text-[11px] font-medium text-[#64748B] mb-1"
                                >
                                  Ghi chú thực nghiệm
                                </label>
                                <input
                                  id={`note-${item.id}`}
                                  type="text"
                                  value={noteValue}
                                  onChange={(e) => updateDiagnosticNote(item.id, e.target.value)}
                                  placeholder="VD: Đã test /exec OK"
                                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#142238]/20 bg-[#F4F6F9] text-[#142238]"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* 06: Deploy Comparison Table (Shared vs Standalone) */}
                <section id="doc2-sec-06" className="px-6 sm:px-12 py-9 scroll-mt-24 space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-[#142238] pb-2.5">
                    <h2 className="text-lg sm:text-xl font-bold text-[#142238] flex items-center gap-2">
                      <Table2 className="w-4 h-4" />
                      <span>06. Hướng dẫn Deploy &amp; Bảng Phân biệt Chung vs Riêng</span>
                    </h2>
                    <span className="font-mono text-xs text-[#64748B] shrink-0">tr.14</span>
                  </div>

                  <p className="text-xs text-[#475569]">
                    Web viết chung hướng dẫn chung trong <code className="font-mono">gas-deploy/</code> · Web
                    tách riêng đóng gói thành từng dự án 3 file độc lập trên Google Apps Script.
                  </p>

                  <div className="border border-[#142238]/15 rounded-lg overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="bg-[#142238] text-[#FFFFFF] text-xs font-semibold">
                          <th className="py-2.5 px-3.5">Dự án &amp; Hình thức</th>
                          <th className="py-2.5 px-3.5">Thư mục &amp; Lệnh Build CLI</th>
                          <th className="py-2.5 px-3.5">Các Web Bên trong</th>
                          <th className="py-2.5 px-3.5">Google Sheet Database</th>
                          <th className="py-2.5 px-3.5">Khi nào sửa &amp; Quy trình Deploy</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#142238]/10 text-xs text-[#142238]">
                        {DEPLOY_COMPARISON_TABLE.map((row) => {
                          const isShared = row.deployType.includes('CHUNG');
                          return (
                            <tr
                              key={row.id}
                              className={isShared ? 'bg-[#F4F6F9]/70' : 'hover:bg-[#F4F6F9]/40'}
                            >
                              <td className="py-3 px-3.5">
                                <div className="font-bold">{row.projectName}</div>
                                <div className="text-[11px] font-mono font-bold text-[#475569] mt-0.5">
                                  {row.deployType}
                                </div>
                              </td>
                              <td className="py-3 px-3.5 font-mono text-[11px]">
                                <div className="font-bold">{row.folderPath}</div>
                                <div className="text-[#475569] mt-0.5">{row.buildCommand}</div>
                              </td>
                              <td className="py-3 px-3.5 leading-relaxed text-[#334155]">
                                {row.includedWebs}
                              </td>
                              <td className="py-3 px-3.5 leading-relaxed text-[#334155]">
                                {row.databaseModel}
                              </td>
                              <td className="py-3 px-3.5 leading-relaxed space-y-1 text-[#334155]">
                                <div>
                                  <strong className="text-[#142238]">Khi nào sửa:</strong>{' '}
                                  {row.whenToRedeploy}
                                </div>
                                <div>
                                  <strong className="text-[#142238]">Cách Deploy:</strong>{' '}
                                  {row.deploySteps}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </article>
        </main>
      </div>

      {/* QUIET FOOTER */}
      <footer className="no-print border-t border-[#142238]/12 bg-[#FFFFFF] py-5 px-6 mt-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <div>
            THE DAIKY MIX · Bộ Hồ sơ Kỹ thuật SOP Navy (#142238) &amp; Trắng (#FFFFFF) · V2.0
          </div>
          {!inGas && (
            <div className="flex flex-wrap items-center gap-5">
              <a href={getStudioPageUrl()} className="hover:text-[#142238] inline-flex items-center gap-1">
                <span>Web Studio</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <a href="/shop-manager.html" className="hover:text-[#142238]">
                Shop Manager
              </a>
              <a href="/storefront.html" className="hover:text-[#142238]">
                Storefront
              </a>
              <a href={getGrowthOsPageUrl()} className="hover:text-[#142238]">
                Brand &amp; Growth OS
              </a>
              <a href={getProductReportPageUrl()} className="hover:text-[#142238]">
                Báo cáo SP Mới
              </a>
              <a href="/timeline.html" className="hover:text-[#142238]">
                Timeline 2027
              </a>
              <a href="/supplier-rfq.html" className="hover:text-[#142238]">
                Đặt hàng NCC (Excel)
              </a>
              <a href="/dashboard-guide.html" className="hover:text-[#142238]">
                Dashboard A–Z
              </a>
            </div>
          )}
        </div>
      </footer>

      {/* GAS 3-FILE DEPLOYMENT MODAL */}
      {gasGuideOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#142238]/70 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setGasGuideOpen(false)}
        >
          <div
            className="bg-[#FFFFFF] border border-[#142238]/20 rounded-xl max-w-2xl w-full overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#142238] text-[#FFFFFF] flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#CBD5E1]">
                  GOOGLE APPS SCRIPT · DEPLOY ĐỘC LẬP 3 FILE
                </div>
                <h3 className="text-base font-bold mt-0.5">
                  Hướng dẫn Deploy Web Sổ tay Kỹ thuật V2.0
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGasGuideOpen(false)}
                aria-label="Đóng hướng dẫn"
                className="p-1.5 rounded-lg hover:bg-[#FFFFFF]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-[#142238] leading-relaxed">
              <p>
                Web Sổ tay Kỹ thuật đóng gói tách rời trong{' '}
                <code className="font-mono bg-[#F4F6F9] px-1.5 py-0.5 rounded">
                  gas-technical-manual-only/
                </code>{' '}
                với đúng 3 file để deploy thành một Web App độc lập hoàn toàn:
              </p>

              <ol className="space-y-2 list-decimal list-inside text-[#334155]">
                <li>
                  Chạy <code className="font-mono bg-[#F4F6F9] px-1 rounded">npm run build:gas-manual</code>{' '}
                  khi có chỉnh sửa giao diện.
                </li>
                <li>
                  Vào <strong className="text-[#142238]">script.google.com</strong> → New project → dán đủ 3
                  file <code className="font-mono">Code.gs</code>, <code className="font-mono">Shell.html</code>,{' '}
                  <code className="font-mono">TechnicalManualApp.html</code>.
                </li>
                <li>
                  Chạy hàm{' '}
                  <code className="font-mono bg-[#F4F6F9] px-1 rounded">setupTechnicalManualDatabase</code> 1
                  lần để tự tạo Google Sheet <code className="font-mono">SoTayKyThuatV2</code>.
                </li>
                <li>
                  Chọn <strong className="text-[#142238]">Deploy → New deployment → Web app</strong> (nếu đã
                  có bản cũ thì vào <strong className="text-[#142238]">Manage deployments → Edit → New version</strong>{' '}
                  để giữ nguyên link <code className="font-mono">/exec</code>).
                </li>
              </ol>

              <div className="pt-3 border-t border-[#142238]/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGasGuideOpen(false);
                    navigateToSection('doc2', 'doc2-sec-06');
                  }}
                  className="px-4 py-2 rounded-lg border border-[#142238]/20 text-xs font-semibold text-[#142238] hover:bg-[#F4F6F9] cursor-pointer"
                >
                  Xem Bảng Phân biệt Deploy
                </button>
                <button
                  type="button"
                  onClick={() => setGasGuideOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E3354] cursor-pointer"
                >
                  Đã hiểu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
