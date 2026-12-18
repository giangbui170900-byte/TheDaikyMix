import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {DEFAULT_TIMELINE_MANUAL} from '../data/timelineManualDefault';
import type {ManualSection, TimelineManualDoc} from '../types/fengShuiTimeline';
import {
  exportManualCsv,
  exportManualDocx,
  exportManualHtml,
  exportManualJson,
  exportManualMarkdown,
  exportManualPdf,
} from '../utils/manualExporters';

interface TimelineManualEditorProps {
  manual: TimelineManualDoc;
  onChange: (next: TimelineManualDoc) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}

type ManualExportFormat = 'pdf' | 'docx' | 'md' | 'html' | 'csv' | 'json';

export default function TimelineManualEditor({
  manual,
  onChange,
  onNotify,
  onError,
}: TimelineManualEditorProps) {
  const [selectedId, setSelectedId] = useState<string>(() => manual.sections[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [exporting, setExporting] = useState<ManualExportFormat | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return manual.sections;
    return manual.sections.filter((s) =>
      `${s.category} ${s.title} ${s.targetFile} ${s.summary} ${s.notes}`.toLowerCase().includes(q)
    );
  }, [manual.sections, searchQuery]);

  const activeSection = useMemo(
    () =>
      manual.sections.find((s) => s.id === selectedId) ||
      filteredSections[0] ||
      manual.sections[0] ||
      null,
    [manual.sections, filteredSections, selectedId]
  );

  const activeIdx = activeSection
    ? manual.sections.findIndex((s) => s.id === activeSection.id)
    : -1;

  const updateManualMeta = (patch: Partial<Pick<TimelineManualDoc, 'title' | 'subtitle'>>) => {
    onChange({
      ...manual,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateSection = (id: string, patch: Partial<ManualSection>) => {
    onChange({
      ...manual,
      updatedAt: new Date().toISOString(),
      sections: manual.sections.map((s) => (s.id === id ? {...s, ...patch} : s)),
    });
  };

  const addSection = () => {
    const nextNum = manual.sections.length + 1;
    const newSec: ManualSection = {
      id: `sec-custom-${Date.now().toString(36)}`,
      category: '05. Ghi chú Tùy chỉnh',
      title: `Công thức sửa code tùy chỉnh #${nextNum}`,
      targetFile: 'src/TimelineApp.tsx',
      lineRange: 'Tự ghi chú vị trí dòng',
      summary: 'Mô tả ngắn mục tiêu chỉnh sửa của bạn...',
      currentCode: '// Dán đoạn code gốc cần sửa tại đây',
      newCode: '// Dán đoạn code mới sau khi sửa tại đây',
      notes: 'Ghi chú kiểm tra sau khi sửa.',
    };
    onChange({
      ...manual,
      updatedAt: new Date().toISOString(),
      sections: [...manual.sections, newSec],
    });
    setSelectedId(newSec.id);
    setViewMode('edit');
    onNotify('Đã thêm công thức mới vào Sổ tay');
  };

  const deleteSection = (id: string) => {
    if (manual.sections.length <= 1) {
      onError('Cần giữ lại ít nhất 1 mục trong Sổ tay.');
      return;
    }
    const nextList = manual.sections.filter((s) => s.id !== id);
    onChange({
      ...manual,
      updatedAt: new Date().toISOString(),
      sections: nextList,
    });
    setSelectedId(nextList[0]?.id || '');
    onNotify('Đã xóa mục khỏi Sổ tay');
  };

  const moveSection = (id: string, dir: -1 | 1) => {
    const idx = manual.sections.findIndex((s) => s.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= manual.sections.length) return;
    const copy = [...manual.sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onChange({
      ...manual,
      updatedAt: new Date().toISOString(),
      sections: copy,
    });
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      onError('Trình duyệt không cho phép sao chép tự động, hãy bôi đen và bấm Ctrl+C.');
    }
  };

  const handleExport = async (fmt: ManualExportFormat) => {
    setExporting(fmt);
    try {
      if (fmt === 'md') {
        exportManualMarkdown(manual);
        onNotify('Đã tải Sổ tay dạng Markdown (.md)');
      } else if (fmt === 'html') {
        exportManualHtml(manual);
        onNotify('Đã tải Sổ tay dạng Web độc lập (.html)');
      } else if (fmt === 'csv') {
        exportManualCsv(manual);
        onNotify('Đã tải Sổ tay dạng bảng Excel (.csv)');
      } else if (fmt === 'json') {
        exportManualJson(manual);
        onNotify('Đã sao lưu toàn bộ Sổ tay (.json)');
      } else if (fmt === 'pdf') {
        await exportManualPdf(manual);
        onNotify('Đã xuất Sổ tay PDF chuẩn tiếng Việt (.pdf)');
      } else if (fmt === 'docx') {
        await exportManualDocx(manual);
        onNotify('Đã xuất Sổ tay Word để chỉnh sửa (.docx / .doc)');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Xuất file Sổ tay thất bại.');
    } finally {
      setExporting(null);
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as TimelineManualDoc;
        if (!parsed || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
          onError('File JSON không đúng định dạng Sổ tay Timeline.');
          return;
        }
        onChange({
          title: String(parsed.title || DEFAULT_TIMELINE_MANUAL.title),
          subtitle: String(parsed.subtitle || DEFAULT_TIMELINE_MANUAL.subtitle),
          updatedAt: new Date().toISOString(),
          sections: parsed.sections,
        });
        setSelectedId(parsed.sections[0].id);
        onNotify(`Đã nhập Sổ tay từ file (${parsed.sections.length} mục)`);
      } catch {
        onError('Không đọc được nội dung file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetManual = () => {
    onChange({
      ...DEFAULT_TIMELINE_MANUAL,
      updatedAt: new Date().toISOString(),
    });
    setSelectedId(DEFAULT_TIMELINE_MANUAL.sections[0].id);
    onNotify('Đã khôi phục Sổ tay Sửa Code gốc (10 mục chuẩn)');
  };

  return (
    <section className="space-y-5">
      {/* TOP BANNER & MULTI-FORMAT EXPORT BAR */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#9A6B16]">
              <BookOpen className="w-4 h-4" />
              <span>SỔ TAY TỰ SỬA CODE ĐÍNH KÈM TRỰC TIẾP · TỰ ĐỘNG LƯU ĐỒNG BỘ</span>
            </div>
            <input
              type="text"
              value={manual.title}
              onChange={(e) => updateManualMeta({title: e.target.value})}
              aria-label="Tiêu đề Sổ tay"
              className="w-full text-lg sm:text-xl font-bold text-[#142238] bg-transparent border-b border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:outline-none py-0.5"
            />
            <input
              type="text"
              value={manual.subtitle}
              onChange={(e) => updateManualMeta({subtitle: e.target.value})}
              aria-label="Mô tả ngắn Sổ tay"
              className="w-full text-xs sm:text-sm text-[#475569] bg-transparent border-b border-transparent hover:border-[#CBD5E1] focus:border-[#142238] focus:outline-none py-0.5"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'edit' ? 'preview' : 'edit')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors cursor-pointer"
            >
              {viewMode === 'edit' ? (
                <>
                  <Eye className="w-3.5 h-3.5 text-[#D6B779]" />
                  <span>Xem bản đọc chuẩn</span>
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5 text-[#D6B779]" />
                  <span>Chế độ Sửa trực tiếp</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#1D4E89]" />
              <span>Nhập JSON</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleResetManual}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#142238] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Khôi phục sổ tay gốc</span>
            </button>
          </div>
        </div>

        {/* 6 DOWNLOAD FORMAT BUTTONS */}
        <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#475569]">
            Tải Sổ tay đã chỉnh sửa về máy theo nhiều định dạng ({manual.sections.length} mục):
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {fmt: 'pdf', label: 'Tải PDF (.pdf)', icon: Download, color: 'text-[#B91C1C]'},
                {fmt: 'docx', label: 'Tải Word (.docx)', icon: FileText, color: 'text-[#1D4E89]'},
                {fmt: 'md', label: 'Markdown (.md)', icon: FileCode2, color: 'text-[#142238]'},
                {fmt: 'html', label: 'Trang Web (.html)', icon: Globe, color: 'text-[#9A6B16]'},
                {fmt: 'csv', label: 'Bảng Excel (.csv)', icon: FileSpreadsheet, color: 'text-[#15803D]'},
                {fmt: 'json', label: 'Sao lưu (.json)', icon: FileJson, color: 'text-[#475569]'},
              ] as const
            ).map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.fmt}
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => handleExport(btn.fmt)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F8FAFC] hover:border-[#142238] text-[#142238] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {exporting === btn.fmt ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Icon className={`w-3.5 h-3.5 ${btn.color}`} />
                  )}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2-COLUMN WORKSPACE: OUTLINE SIDEBAR + DIRECT EDITOR */}
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
        {/* LEFT OUTLINE SIDEBAR */}
        <aside className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#142238] uppercase tracking-wide">
              Mục lục Sổ tay ({filteredSections.length})
            </span>
            <button
              type="button"
              onClick={addSection}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-[11px] font-semibold hover:bg-[#1D4E89] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#D6B779]" />
              <span>Thêm mục</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên file, công thức..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs text-[#0F1E33] focus:outline-none focus:border-[#142238]"
            />
          </div>

          <div className="space-y-1.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredSections.map((sec, idx) => {
              const isSelected = activeSection?.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedId(sec.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#142238] border-[#142238] text-[#FFFFFF]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F1E33] hover:border-[#94A3B8]'
                  }`}
                >
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wide ${
                      isSelected ? 'text-[#D6B779]' : 'text-[#9A6B16]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')} · {sec.category}
                  </div>
                  <div className="text-xs font-semibold mt-0.5 line-clamp-2">{sec.title}</div>
                  <div
                    className={`text-[11px] font-mono mt-1 truncate ${
                      isSelected ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                    }`}
                  >
                    {sec.targetFile}
                  </div>
                </button>
              );
            })}
            {filteredSections.length === 0 && (
              <div className="text-xs text-[#64748B] py-6 text-center">
                Không tìm thấy mục nào khớp từ khóa.
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT SECTION PANEL (EDIT OR PREVIEW) */}
        {activeSection ? (
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden">
            {/* Section Header Toolbar */}
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Code2 className="w-4 h-4 text-[#142238]" />
                <span className="font-bold text-[#142238]">
                  Mục {activeIdx + 1} / {manual.sections.length}
                </span>
                <span className="text-[#64748B]">· Tự động lưu khi bạn gõ</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={activeIdx <= 0}
                  onClick={() => moveSection(activeSection.id, -1)}
                  title="Di chuyển lên"
                  className="p-1.5 rounded border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={activeIdx >= manual.sections.length - 1}
                  onClick={() => moveSection(activeSection.id, 1)}
                  title="Di chuyển xuống"
                  className="p-1.5 rounded border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteSection(activeSection.id)}
                  title="Xóa mục này"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa mục</span>
                </button>
              </div>
            </div>

            {viewMode === 'edit' ? (
              <div className="p-5 sm:p-6 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-[#142238] mb-1">Nhóm / Chương mục</label>
                    <input
                      type="text"
                      value={activeSection.category}
                      onChange={(e) => updateSection(activeSection.id, {category: e.target.value})}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#142238] mb-1">Vị trí dòng tham chiếu</label>
                    <input
                      type="text"
                      value={activeSection.lineRange}
                      onChange={(e) => updateSection(activeSection.id, {lineRange: e.target.value})}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#142238] mb-1">Tiêu đề Công thức / Hướng dẫn</label>
                    <input
                      type="text"
                      value={activeSection.title}
                      onChange={(e) => updateSection(activeSection.id, {title: e.target.value})}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-sm font-semibold text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#142238] mb-1">File mã nguồn cần mở</label>
                    <input
                      type="text"
                      value={activeSection.targetFile}
                      onChange={(e) => updateSection(activeSection.id, {targetFile: e.target.value})}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#1D4E89] focus:outline-none focus:border-[#142238]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#142238] mb-1">Giải thích mục tiêu &amp; Cách làm</label>
                    <textarea
                      rows={3}
                      value={activeSection.summary}
                      onChange={(e) => updateSection(activeSection.id, {summary: e.target.value})}
                      className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33] leading-relaxed focus:outline-none focus:border-[#142238]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-[#142238]">Code hiện tại / Tham chiếu</label>
                    <button
                      type="button"
                      onClick={() => handleCopyText(`cur-${activeSection.id}`, activeSection.currentCode)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4E89] hover:underline cursor-pointer"
                    >
                      {copiedField === `cur-${activeSection.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803D]" />
                          <span className="text-[#15803D]">Đã sao chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Sao chép code cũ</span>
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={activeSection.currentCode}
                    onChange={(e) => updateSection(activeSection.id, {currentCode: e.target.value})}
                    spellCheck={false}
                    className="w-full px-3 py-2.5 border border-[#CBD5E1] rounded-lg bg-[#F8FAFC] font-mono text-xs text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#142238]"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-[#142238]">Code mới / Thao tác thay thế</label>
                    <button
                      type="button"
                      onClick={() => handleCopyText(`new-${activeSection.id}`, activeSection.newCode)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4E89] hover:underline cursor-pointer"
                    >
                      {copiedField === `new-${activeSection.id}` ? (
                        <>
                          <Check className="w-3 h-3 text-[#15803D]" />
                          <span className="text-[#15803D]">Đã sao chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Sao chép code mới</span>
                        </>
                      )}
                    </button>
                  </div>
                  <textarea
                    rows={7}
                    value={activeSection.newCode}
                    onChange={(e) => updateSection(activeSection.id, {newCode: e.target.value})}
                    spellCheck={false}
                    className="w-full px-3 py-2.5 border border-[#CBD5E1] border-l-4 border-l-[#142238] rounded-lg bg-[#F1F5F9] font-mono text-xs text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#142238]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Lưu ý quan trọng / Ghi chú cá nhân</label>
                  <textarea
                    rows={2}
                    value={activeSection.notes}
                    onChange={(e) => updateSection(activeSection.id, {notes: e.target.value})}
                    className="w-full px-3 py-2 border border-[#D6B779] bg-[#FBF8F1] rounded-lg text-[#334155] focus:outline-none focus:border-[#9A6B16]"
                  />
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-5">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-[#9A6B16]">
                    {activeSection.category}
                  </div>
                  <h3 className="text-xl font-bold text-[#142238] mt-1">{activeSection.title}</h3>
                  <div className="mt-2 px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#475569] flex flex-wrap gap-3">
                    <span>
                      <strong>File:</strong>{' '}
                      <code className="font-mono text-[#1D4E89] font-semibold">{activeSection.targetFile}</code>
                    </span>
                    <span>|</span>
                    <span>
                      <strong>Vị trí:</strong>{' '}
                      <code className="font-mono text-[#142238] font-semibold">{activeSection.lineRange}</code>
                    </span>
                  </div>
                </div>

                {activeSection.summary && (
                  <p className="text-sm text-[#1E293B] leading-relaxed">{activeSection.summary}</p>
                )}

                {activeSection.currentCode.trim() && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                      <span>Code hiện tại / Tham chiếu:</span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(`pcur-${activeSection.id}`, activeSection.currentCode)}
                        className="inline-flex items-center gap-1 text-[#1D4E89] hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedField === `pcur-${activeSection.id}` ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] border-l-4 border-l-[#64748B] font-mono text-xs text-[#0F172A] overflow-x-auto whitespace-pre-wrap">
                      {activeSection.currentCode}
                    </pre>
                  </div>
                )}

                {activeSection.newCode.trim() && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#142238]">
                      <span>Code mới / Thao tác thay thế:</span>
                      <button
                        type="button"
                        onClick={() => handleCopyText(`pnew-${activeSection.id}`, activeSection.newCode)}
                        className="inline-flex items-center gap-1 text-[#1D4E89] hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedField === `pnew-${activeSection.id}` ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                    <pre className="p-3.5 rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] border-l-4 border-l-[#142238] font-mono text-xs text-[#0F172A] overflow-x-auto whitespace-pre-wrap">
                      {activeSection.newCode}
                    </pre>
                  </div>
                )}

                {activeSection.notes.trim() && (
                  <div className="p-3.5 rounded-lg bg-[#FBF8F1] border-l-4 border-[#D6B779] text-xs text-[#334155]">
                    <strong className="text-[#142238]">Lưu ý:</strong> {activeSection.notes}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
