import React, {useEffect, useMemo, useState} from 'react';
import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_FENG_SHUI_TIMELINE_STATE,
  FENG_SHUI_TIMELINE_STORAGE_KEY,
} from './data/fengShuiTimelineDefaults';
import type {
  CompatibilityLevel,
  ElementFocus,
  FengShuiTimelineState,
  TimelineMilestone,
  TimelineNotificationItem,
  TimelinePhaseId,
  TimelinePriority,
  TimelineStatus,
} from './types/fengShuiTimeline';
import {
  addDaysIso,
  findNextAuspiciousDates,
  formatShortVnDate,
  formatVnDate,
  getDayCanChi,
} from './utils/canChi';
import {
  exportTimelineCsv,
  exportTimelineDocx,
  exportTimelineIcs,
  exportTimelinePdf,
  exportTimelinePng,
} from './utils/timelineExporters';
import {callGas, isRunningInGas} from './utils/gasBridge';
import {DEFAULT_TIMELINE_MANUAL} from './data/timelineManualDefault';
import TimelineManualEditor from './components/TimelineManualEditor';
import TimelineNotificationBell from './components/TimelineNotificationBell';
import {buildTimelineNotifications, getLocalTodayIso} from './utils/timelineNotifications';

type TimelineViewTab = 'gantt' | 'table' | 'calendar' | 'profile' | 'manual';

const MONTHS_2026_2027 = [
  {key: '2026-12', label: 'T12/26', fullLabel: 'Tháng 12 / 2026', year: 2026, month: 12},
  {key: '2027-01', label: 'T01/27', fullLabel: 'Tháng 01 / 2027', year: 2027, month: 1},
  {key: '2027-02', label: 'T02/27', fullLabel: 'Tháng 02 / 2027', year: 2027, month: 2},
  {key: '2027-03', label: 'T03/27', fullLabel: 'Tháng 03 / 2027', year: 2027, month: 3},
  {key: '2027-04', label: 'T04/27', fullLabel: 'Tháng 04 / 2027', year: 2027, month: 4},
  {key: '2027-05', label: 'T05/27', fullLabel: 'Tháng 05 / 2027', year: 2027, month: 5},
  {key: '2027-06', label: 'T06/27', fullLabel: 'Tháng 06 / 2027', year: 2027, month: 6},
  {key: '2027-07', label: 'T07/27', fullLabel: 'Tháng 07 / 2027', year: 2027, month: 7},
  {key: '2027-08', label: 'T08/27', fullLabel: 'Tháng 08 / 2027', year: 2027, month: 8},
  {key: '2027-09', label: 'T09/27', fullLabel: 'Tháng 09 / 2027', year: 2027, month: 9},
  {key: '2027-10', label: 'T10/27', fullLabel: 'Tháng 10 / 2027', year: 2027, month: 10},
  {key: '2027-11', label: 'T11/27', fullLabel: 'Tháng 11 / 2027', year: 2027, month: 11},
  {key: '2027-12', label: 'T12/27', fullLabel: 'Tháng 12 / 2027', year: 2027, month: 12},
];

const STATUS_OPTIONS: {value: TimelineStatus; label: string; textClass: string}[] = [
  {value: 'planned', label: 'Đã lên lịch', textClass: 'text-[#334155]'},
  {value: 'in_progress', label: 'Đang triển khai', textClass: 'text-[#0369A1]'},
  {value: 'completed', label: 'Đã hoàn thành', textClass: 'text-[#15803D]'},
  {value: 'awaiting_auspicious', label: 'Chờ giờ đẹp', textClass: 'text-[#B45309]'},
];

const COMPATIBILITY_TEXT_COLOR: Record<CompatibilityLevel, string> = {
  dai_cat: 'text-[#9A6B16]',
  cat: 'text-[#0369A1]',
  binh_hoa: 'text-[#475569]',
  luu_y: 'text-[#B91C1C]',
};

const ELEMENT_SWATCH: Record<ElementFocus, {bar: string; text: string; bgSoft: string}> = {
  Thủy: {bar: 'bg-[#142238]', text: 'text-[#142238]', bgSoft: 'bg-[#EFF6FF]'},
  Kim: {bar: 'bg-[#B89347]', text: 'text-[#8F6B23]', bgSoft: 'bg-[#F8FAFC]'},
  Mộc: {bar: 'bg-[#2E5A44]', text: 'text-[#1E5631]', bgSoft: 'bg-[#F0FDF4]'},
};

const GANTT_START_MS = Date.UTC(2026, 11, 1);
const GANTT_END_MS = Date.UTC(2027, 11, 31, 23, 59, 59);
const GANTT_SPAN_MS = GANTT_END_MS - GANTT_START_MS;

function toUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y || 2026, (m || 12) - 1, d || 1);
}

function getBarGeometry(startDate: string, endDate: string): {leftPct: number; widthPct: number} {
  const s = Math.max(GANTT_START_MS, toUtcMs(startDate));
  const e = Math.min(GANTT_END_MS, Math.max(s + 86400000 * 3, toUtcMs(endDate)));
  const leftPct = ((s - GANTT_START_MS) / GANTT_SPAN_MS) * 100;
  const widthPct = Math.max(1.2, ((e - s) / GANTT_SPAN_MS) * 100);
  return {leftPct, widthPct: Math.min(100 - leftPct, widthPct)};
}

function buildMonthCalendarCells(year: number, month: number): Array<{iso: string | null; day: number | null}> {
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // Convert Sun=0..Sat=6 to Mon=0..Sun=6
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const cells: Array<{iso: string | null; day: number | null}> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({iso: null, day: null});
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({iso, day: d});
  }
  while (cells.length % 7 !== 0) {
    cells.push({iso: null, day: null});
  }
  return cells;
}

const COLOR_SWATCHES = [
  {hex: '#142238', name: 'Midnight Navy', role: 'Hành Thủy (Bản mệnh)', usage: 'Thanh điều hướng, hộp quà cứng, thanh Gantt Hành Thủy'},
  {hex: '#1D4E89', name: 'Thủy Tinh Lam', role: 'Hành Thủy (Vượng tài)', usage: 'Điểm nhấn tương tác, liên kết hành động chính'},
  {hex: '#F8FAFC', name: 'Bạch Kim Alabaster', role: 'Hành Kim (Tương sinh)', usage: 'Nền không gian làm việc thoáng sạch 60%'},
  {hex: '#D6B779', name: 'Champagne Gold', role: 'Hành Kim (Sinh Thủy)', usage: 'Đường kẻ kim loại, mốc Đại Cát, ép kim logo'},
  {hex: '#2E5A44', name: 'Xanh Rêu LumiCube', role: 'Hành Mộc (Thủy dưỡng Mộc)', usage: 'Trạng thái hoàn thành, sản phẩm mới & rêu bảo tồn'},
];

const BASE_SKU_SUGGESTIONS = [
  'TDM-AROMA-CRYSTAL',
  'TDM-SANDFLOW-LAMP',
  'REF-CRYSTAL-B2B',
  'TDM-CUBE-12-PRO',
  'TDM-CUBE-10',
  'TDM-DIY-KIT',
  'TDM-MOS-405',
  'LumiMushroom',
  'LumiBotanical',
  'LumiTimer',
  'All 6 Canonical SKUs',
  'All 6 SKUs + R&D',
];

function migrateTimelineStateIfNeeded(candidate: FengShuiTimelineState): FengShuiTimelineState {
  const defaultUpdatedMs = new Date(DEFAULT_FENG_SHUI_TIMELINE_STATE.updatedAt).getTime();
  const candidateUpdatedMs = candidate.updatedAt ? new Date(candidate.updatedAt).getTime() : 0;
  const hasObsoleteSku = candidate.milestones.some(
    (m) =>
      m.targetSku.includes('TDM-TALL-15') ||
      m.targetSku.includes('TDM-WIDE-16') ||
      m.targetSku.includes('All 3 Backbone')
  );
  const needsUpgrade =
    !candidate.updatedAt ||
    Number.isNaN(candidateUpdatedMs) ||
    candidateUpdatedMs < defaultUpdatedMs ||
    hasObsoleteSku;

  if (!needsUpgrade) {
    return candidate;
  }

  const statusById = new Map(candidate.milestones.map((m) => [m.id, m.status]));
  const defaultIds = new Set(DEFAULT_FENG_SHUI_TIMELINE_STATE.milestones.map((m) => m.id));
  const customMilestones = candidate.milestones.filter((m) => !defaultIds.has(m.id));
  const mergedDefaults = DEFAULT_FENG_SHUI_TIMELINE_STATE.milestones.map((def) => ({
    ...def,
    status: statusById.get(def.id) || def.status,
  }));

  return {
    ...candidate,
    projectName: DEFAULT_FENG_SHUI_TIMELINE_STATE.projectName,
    horizonLabel: DEFAULT_FENG_SHUI_TIMELINE_STATE.horizonLabel,
    profile: {
      ...DEFAULT_FENG_SHUI_TIMELINE_STATE.profile,
      ...candidate.profile,
      luckyDirections: DEFAULT_FENG_SHUI_TIMELINE_STATE.profile.luckyDirections,
      businessSynergyNote: DEFAULT_FENG_SHUI_TIMELINE_STATE.profile.businessSynergyNote,
    },
    phases: DEFAULT_FENG_SHUI_TIMELINE_STATE.phases,
    milestones: [...mergedDefaults, ...customMilestones],
    updatedAt: DEFAULT_FENG_SHUI_TIMELINE_STATE.updatedAt,
  };
}

export default function TimelineApp() {
  const [state, setState] = useState<FengShuiTimelineState>(() => {
    try {
      const saved = localStorage.getItem(FENG_SHUI_TIMELINE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as FengShuiTimelineState;
        if (parsed && Array.isArray(parsed.milestones) && Array.isArray(parsed.phases)) {
          return migrateTimelineStateIfNeeded(parsed);
        }
      }
    } catch {
      // ignore invalid storage
    }
    return DEFAULT_FENG_SHUI_TIMELINE_STATE;
  });

  const [skuSuggestions, setSkuSuggestions] = useState<string[]>(BASE_SKU_SUGGESTIONS);

  const [activeTab, setActiveTab] = useState<TimelineViewTab>('gantt');
  const [phaseFilter, setPhaseFilter] = useState<'all' | TimelinePhaseId>('all');
  const [elementFilter, setElementFilter] = useState<'all' | ElementFocus>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TimelineStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [calendarMonthIdx, setCalendarMonthIdx] = useState(0); // 0 = 2026-12
  const [selectedDayIso, setSelectedDayIso] = useState('2026-12-03');

  const [editingMilestone, setEditingMilestone] = useState<TimelineMilestone | null>(null);
  const [isNewMilestone, setIsNewMilestone] = useState(false);

  const [exportingFormat, setExportingFormat] = useState<'csv' | 'pdf' | 'docx' | 'png' | 'ics' | null>(null);
  const [syncMessage, setSyncMessage] = useState<string>('Đã sẵn sàng · Lưu cục bộ & Server');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inGas = isRunningInGas();

  // Hydrate from GAS Google Sheet or Express server on mount
  useEffect(() => {
    let cancelled = false;
    const loadRemote = inGas
      ? callGas<{state?: FengShuiTimelineState | null}>('getTimelineSnapshot')
      : fetch('/api/timeline/state').then((res) => (res.ok ? res.json() : null));

    loadRemote
      .then((data) => {
        if (cancelled || !data?.state?.milestones) return;
        const migratedRemote = migrateTimelineStateIfNeeded(data.state);
        const localSaved = localStorage.getItem(FENG_SHUI_TIMELINE_STORAGE_KEY);
        if (!localSaved) {
          setState(migratedRemote);
          setSyncMessage(inGas ? 'Đã đồng bộ từ Google Sheet' : 'Đã đồng bộ từ máy chủ');
          return;
        }
        const localParsed = migrateTimelineStateIfNeeded(
          JSON.parse(localSaved) as FengShuiTimelineState
        );
        if (
          migratedRemote.updatedAt &&
          localParsed.updatedAt &&
          new Date(migratedRemote.updatedAt).getTime() > new Date(localParsed.updatedAt).getTime()
        ) {
          setState(migratedRemote);
          setSyncMessage(inGas ? 'Đã cập nhật từ Google Sheet' : 'Đã đồng bộ từ máy chủ');
        }
      })
      .catch(() => {
        // local storage continues working seamlessly
      });

    if (!inGas) {
      fetch('/api/shop/bridge-state')
        .then((res) => (res.ok ? res.json() : null))
        .then((bridge: {products?: Array<{sku?: string; name?: string}>} | null) => {
          if (cancelled || !bridge?.products?.length) return;
          const liveSkus = bridge.products
            .map((p) => (p.sku || '').trim())
            .filter(Boolean);
          if (liveSkus.length > 0) {
            setSkuSuggestions(Array.from(new Set([...liveSkus, ...BASE_SKU_SUGGESTIONS])));
          }
        })
        .catch(() => {
          // keep default canonical SKU suggestions
        });
    }

    return () => {
      cancelled = true;
    };
  }, [inGas]);

  // Persist changes to localStorage & GAS Google Sheet or Server (debounced 700ms)
  useEffect(() => {
    try {
      localStorage.setItem(FENG_SHUI_TIMELINE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota error
    }
    const timer = window.setTimeout(() => {
      if (inGas) {
        callGas('saveTimelineSnapshot', {state})
          .then(() => setSyncMessage('Đã lưu đồng bộ Google Sheet (GAS)'))
          .catch(() => setSyncMessage('Đã lưu trên trình duyệt'));
        return;
      }

      fetch('/api/timeline/state', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({state}),
      })
        .then((res) => {
          if (res.ok) setSyncMessage('Đã lưu đồng bộ lên máy chủ');
        })
        .catch(() => {
          setSyncMessage('Đã lưu trên trình duyệt');
        });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [state, inGas]);

  const filteredMilestones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...state.milestones]
      .filter((m) => {
        if (phaseFilter !== 'all' && m.phaseId !== phaseFilter) return false;
        if (elementFilter !== 'all' && m.elementFocus !== elementFilter) return false;
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (q) {
          const hay = `${m.title} ${m.owner} ${m.targetSku} ${m.deliverable} ${m.kpiTarget} ${m.fengShuiNote}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [state.milestones, phaseFilter, elementFilter, statusFilter, searchQuery]);

  const todayIso = useMemo(() => getLocalTodayIso(), []);

  const notifications = useMemo(
    () => buildTimelineNotifications(state.milestones, todayIso),
    [state.milestones, todayIso]
  );

  const markNotificationsRead = (ids: string[]) => {
    if (ids.length === 0) return;
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      readNotificationIds: Array.from(new Set([...(prev.readNotificationIds || []), ...ids])),
    }));
  };

  const handleSelectNotification = (item: TimelineNotificationItem) => {
    if (item.milestoneId) {
      const found = state.milestones.find((m) => m.id === item.milestoneId);
      if (found) {
        openEditModal(found);
      } else {
        setActiveTab('table');
      }
      return;
    }

    if (item.kind === 'canchi') {
      const targetIso = item.targetIsoDate || todayIso;
      setSelectedDayIso(targetIso);
      const monthIdx = MONTHS_2026_2027.findIndex((m) => m.key === targetIso.slice(0, 7));
      if (monthIdx >= 0) {
        setCalendarMonthIdx(monthIdx);
      }
      setActiveTab('calendar');
    }
  };

  const metrics = useMemo(() => {
    const total = state.milestones.length;
    const completed = state.milestones.filter((m) => m.status === 'completed').length;
    const inProgress = state.milestones.filter((m) => m.status === 'in_progress').length;
    const auspiciousCount = state.milestones.filter((m) => {
      const cc = getDayCanChi(m.startDate);
      return cc.compatibility === 'dai_cat' || cc.compatibility === 'cat';
    }).length;
    const todayCanChi = getDayCanChi(todayIso);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {total, completed, inProgress, auspiciousCount, pct, todayCanChi};
  }, [state.milestones, todayIso]);

  const phaseMap = useMemo(() => new Map(state.phases.map((p) => [p.id, p])), [state.phases]);

  const todayLinePct = useMemo(() => {
    const todayMs = toUtcMs(todayIso);
    if (todayMs < GANTT_START_MS || todayMs > GANTT_END_MS) return null;
    return ((todayMs - GANTT_START_MS) / GANTT_SPAN_MS) * 100;
  }, [todayIso]);

  const updateMilestoneStatus = (id: string, status: TimelineStatus) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      milestones: prev.milestones.map((m) => (m.id === id ? {...m, status} : m)),
    }));
  };

  const shiftMilestoneToAuspicious = (id: string) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      milestones: prev.milestones.map((m) => {
        if (m.id !== id) return m;
        const durationDays = Math.max(
          1,
          Math.round((toUtcMs(m.endDate) - toUtcMs(m.startDate)) / 86400000)
        );
        const nextGood = findNextAuspiciousDates(m.startDate, 1)[0];
        if (!nextGood) return m;
        return {
          ...m,
          startDate: nextGood.isoDate,
          endDate: addDaysIso(nextGood.isoDate, durationDays),
          recommendedHour: nextGood.bestHours[0] || m.recommendedHour,
          fengShuiNote: `Đã chọn lại ngày ${nextGood.fullCanChi} (${nextGood.relationTag}) hợp tuổi Ất Dậu 2005.`,
        };
      }),
    }));
    setSyncMessage('Đã dời cột mốc sang ngày Đại Cát gần nhất');
  };

  const openAddModal = (prefillDate = '2026-12-09') => {
    const cc = getDayCanChi(prefillDate);
    const yearMonth = prefillDate.slice(0, 7);
    let defaultPhase: TimelinePhaseId = 'p1_khoi_thuy_12_2026';
    if (yearMonth >= '2027-10') defaultPhase = 'p5_dai_hai_q4_2027';
    else if (yearMonth >= '2027-07') defaultPhase = 'p4_duong_moc_q3_2027';
    else if (yearMonth >= '2027-04') defaultPhase = 'p3_tinh_luu_q2_2027';
    else if (yearMonth >= '2027-01') defaultPhase = 'p2_kim_sinh_q1_2027';

    setIsNewMilestone(true);
    setEditingMilestone({
      id: `ms-${Date.now()}`,
      phaseId: defaultPhase,
      title: '',
      startDate: prefillDate,
      endDate: addDaysIso(prefillDate, 5),
      owner: 'Founder',
      targetSku: 'TDM-CUBE-12-PRO',
      elementFocus: 'Thủy',
      recommendedHour: cc.bestHours[0] || '09:00–11:00 (Tỵ)',
      fengShuiNote: `Khởi sự ngày ${cc.fullCanChi} (${cc.relationTag}).`,
      deliverable: '',
      kpiTarget: '',
      priority: 'Cao',
      status: 'planned',
    });
  };

  const openEditModal = (milestone: TimelineMilestone) => {
    setIsNewMilestone(false);
    setEditingMilestone({...milestone});
  };

  const saveModalMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone || !editingMilestone.title.trim()) return;
    const normalizedEnd =
      editingMilestone.endDate < editingMilestone.startDate
        ? editingMilestone.startDate
        : editingMilestone.endDate;
    const finalItem: TimelineMilestone = {...editingMilestone, endDate: normalizedEnd};

    setState((prev) => {
      const exists = prev.milestones.some((m) => m.id === finalItem.id);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        milestones: exists
          ? prev.milestones.map((m) => (m.id === finalItem.id ? finalItem : m))
          : [...prev.milestones, finalItem],
      };
    });
    setEditingMilestone(null);
  };

  const deleteMilestone = (id: string) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
    if (editingMilestone?.id === id) setEditingMilestone(null);
  };

  const handleResetDefaults = () => {
    const fresh = {
      ...DEFAULT_FENG_SHUI_TIMELINE_STATE,
      updatedAt: new Date().toISOString(),
    };
    setState(fresh);
    setSyncMessage('Đã khôi phục bộ Timeline gốc 2026–2027');
  };

  const handleExport = async (format: 'csv' | 'pdf' | 'docx' | 'png' | 'ics') => {
    setErrorMessage(null);
    setExportingFormat(format);
    try {
      const targetList = filteredMilestones.length > 0 ? filteredMilestones : state.milestones;
      if (format === 'csv') {
        exportTimelineCsv(state, targetList);
        setSyncMessage('Đã xuất file Excel CSV (UTF-8 chuẩn tiếng Việt)');
      } else if (format === 'ics') {
        exportTimelineIcs(state, targetList);
        setSyncMessage('Đã xuất file lịch Google Calendar (.ics) kèm giờ Hoàng Đạo');
      } else if (format === 'png') {
        await exportTimelinePng(state, targetList);
        setSyncMessage('Đã xuất ảnh Gantt độ phân giải cao (.png)');
      } else if (format === 'pdf') {
        await exportTimelinePdf(state, targetList);
        setSyncMessage('Đã xuất báo cáo PDF A4 ngang (.pdf)');
      } else if (format === 'docx') {
        await exportTimelineDocx(state, targetList);
        setSyncMessage('Đã xuất tài liệu Word chỉnh sửa (.docx)');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Xuất file thất bại, vui lòng thử lại.');
    } finally {
      setExportingFormat(null);
    }
  };

  const currentCalendarMonth = MONTHS_2026_2027[calendarMonthIdx] || MONTHS_2026_2027[0];
  const calendarCells = useMemo(
    () => buildMonthCalendarCells(currentCalendarMonth.year, currentCalendarMonth.month),
    [currentCalendarMonth]
  );

  const selectedDayInfo = useMemo(() => getDayCanChi(selectedDayIso), [selectedDayIso]);
  const selectedDayMilestones = useMemo(
    () =>
      state.milestones.filter(
        (m) => m.startDate === selectedDayIso || (m.startDate <= selectedDayIso && m.endDate >= selectedDayIso)
      ),
    [state.milestones, selectedDayIso]
  );

  const modalCanChi = useMemo(
    () => (editingMilestone ? getDayCanChi(editingMilestone.startDate) : null),
    [editingMilestone]
  );
  const modalNextGoodDates = useMemo(
    () => (editingMilestone ? findNextAuspiciousDates(editingMilestone.startDate, 4) : []),
    [editingMilestone]
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1E33] flex flex-col">
      {/* TOP BAR CONTRACT: 3 ZONES ONLY */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2E8F0]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/timeline.html"
            className="text-[17px] font-bold tracking-tight text-[#142238] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX · Timeline
          </a>

          {/* Zone 2: 5 Clean Single-Line Nav Tabs */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Điều hướng bảng Timeline">
            {(
              [
                {key: 'gantt', label: 'Biểu đồ Gantt'},
                {key: 'table', label: 'Bảng Điều phối'},
                {key: 'calendar', label: 'Lịch Phong Thủy'},
                {key: 'profile', label: 'Bản Mệnh Ất Dậu'},
                {key: 'manual', label: 'Sổ tay Sửa Code'},
              ] as {key: TimelineViewTab; label: string}[]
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

          {/* Zone 3: Notification Bell + Primary Action Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <TimelineNotificationBell
              notifications={notifications}
              readIds={state.readNotificationIds || []}
              onMarkRead={markNotificationsRead}
              onSelectNotification={handleSelectNotification}
              onViewAllTable={() => setActiveTab('table')}
            />
            <button
              type="button"
              onClick={() => openAddModal(selectedDayIso)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#D6B779]" />
              <span>Thêm cột mốc</span>
            </button>
          </div>
        </div>

        {/* Mobile View Tabs */}
        <div className="md:hidden border-t border-[#E2E8F0] px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {(
            [
              {key: 'gantt', label: 'Biểu đồ Gantt'},
              {key: 'table', label: 'Bảng Điều phối'},
              {key: 'calendar', label: 'Lịch Phong Thủy'},
              {key: 'profile', label: 'Bản Mệnh'},
              {key: 'manual', label: 'Sổ tay Code'},
            ] as {key: TimelineViewTab; label: string}[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                activeTab === tab.key
                  ? 'bg-[#142238] text-[#FFFFFF]'
                  : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* EXECUTIVE CONTEXT & MULTI-FORMAT EXPORT BAR */}
        <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-medium text-[#64748B] flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#142238]">Ất Dậu 2005</span>
              <span aria-hidden="true">·</span>
              <span>Tuyền Trung Thủy (Hành Thủy)</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">12/2026 – 12/2027</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#15803D]">{syncMessage}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#142238]">
              {state.projectName}
            </h1>
          </div>

          {activeTab !== 'manual' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('csv')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {exportingFormat === 'csv' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#15803D]" />
                )}
                <span>Xuất Excel CSV</span>
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('pdf')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {exportingFormat === 'pdf' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#B91C1C]" />
                )}
                <span>Xuất PDF Ngang</span>
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('docx')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {exportingFormat === 'docx' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#1D4E89]" />
                )}
                <span>Xuất Word .docx</span>
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('png')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] text-[#142238] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {exportingFormat === 'png' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="w-3.5 h-3.5 text-[#9A6B16]" />
                )}
                <span>Xuất Ảnh PNG</span>
              </button>

              <button
                type="button"
                disabled={exportingFormat !== null}
                onClick={() => handleExport('ics')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D6B779] bg-[#FBF8F1] text-[#142238] text-xs font-semibold hover:bg-[#F5EBD4] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {exportingFormat === 'ics' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CalendarPlus className="w-3.5 h-3.5 text-[#9A6B16]" />
                )}
                <span>Xuất Lịch .ics</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaults}
                title="Khôi phục dữ liệu Timeline gốc"
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#142238] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Mặc định</span>
              </button>
            </div>
          )}
        </section>

        {errorMessage && (
          <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-sm flex items-center justify-between">
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage(null)} className="text-xs font-semibold underline">
              Đóng
            </button>
          </div>
        )}

        {/* 4-COLUMN KPI SUMMARY STRIP */}
        {activeTab !== 'manual' && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs font-medium text-[#64748B]">Tổng tiến độ dự án</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#142238]">
                  {metrics.completed}/{metrics.total} mốc
                </span>
                <span className="text-xs font-mono tabular-nums font-semibold text-[#15803D]">
                  {metrics.pct}% hoàn tất
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#142238] transition-all duration-200"
                  style={{width: `${Math.max(4, metrics.pct)}%`}}
                />
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs font-medium text-[#64748B]">Tỷ lệ mốc đặt ngày Cát / Đại Cát</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#9A6B16]">
                  {metrics.auspiciousCount}/{metrics.total}
                </span>
                <span className="text-xs text-[#475569]">Hợp Thìn · Tỵ · Sửu · Hợi</span>
              </div>
              <div className="mt-2 text-xs text-[#64748B]">
                Đã né toàn bộ ngày Mão (Lục xung Dậu) cho các mốc khai mở.
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs font-medium text-[#64748B]">
                Nhịp Can Chi hôm nay ({formatVnDate(todayIso)})
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono text-[#142238]">
                  {metrics.todayCanChi.fullCanChi}
                </span>
                <span className={`text-xs font-semibold ${COMPATIBILITY_TEXT_COLOR[metrics.todayCanChi.compatibility]}`}>
                  {metrics.todayCanChi.compatibilityLabel}
                </span>
              </div>
              <div className="mt-2 text-xs text-[#64748B] truncate">
                Giờ vàng: {metrics.todayCanChi.bestHours[0]}
              </div>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-4">
              <div className="text-xs font-medium text-[#64748B]">Trọng tâm tháng 12/2026</div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#1D4E89]">
                  {metrics.inProgress} đang chạy
                </span>
                <span className="text-xs text-[#475569]">6 SKU Chuẩn + R&amp;D</span>
              </div>
              <div className="mt-2 text-xs text-[#64748B]">
                Đích gần: Chốt mẫu 1688/xưởng VN, khuôn hộp Navy Option A/B &amp; mở đủ 6 SKU.
              </div>
            </div>
          </section>
        )}

        {/* FILTER TOOLBAR (shown on Gantt & Table views) */}
        {(activeTab === 'gantt' || activeTab === 'table') && (
          <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setPhaseFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  phaseFilter === 'all' ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold' : 'text-[#475569] hover:text-[#142238]'
                }`}
              >
                Tất cả (13 tháng)
              </button>
              {state.phases.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhaseFilter(p.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    phaseFilter === p.id ? 'bg-[#FFFFFF] text-[#142238] shadow-xs font-semibold' : 'text-[#475569] hover:text-[#142238]'
                  }`}
                >
                  {p.code} · {p.element}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mốc, SKU, KPI..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#0F1E33] focus:outline-none focus:border-[#142238] w-48"
                />
              </div>

              <select
                value={elementFilter}
                onChange={(e) => setElementFilter(e.target.value as 'all' | ElementFocus)}
                className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#0F1E33] focus:outline-none focus:border-[#142238]"
              >
                <option value="all">Mọi Ngũ hành</option>
                <option value="Thủy">Hành Thủy (Bản mệnh)</option>
                <option value="Kim">Hành Kim (Tương sinh)</option>
                <option value="Mộc">Hành Mộc (Sinh xuất tài)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | TimelineStatus)}
                className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#0F1E33] focus:outline-none focus:border-[#142238]"
              >
                <option value="all">Mọi trạng thái</option>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </section>
        )}

        {/* VIEW 1: GANTT CHART */}
        {activeTab === 'gantt' && (
          <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#142238]">
                <Layers className="w-4 h-4 text-[#1D4E89]" />
                <span>Biểu đồ Gantt 13 Tháng (12/2026 – 12/2027)</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-xs bg-[#142238]" /> Thủy (Nền tảng &amp; CRM)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-xs bg-[#B89347]" /> Kim (Mở bán &amp; Tài chính)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-xs bg-[#2E5A44]" /> Mộc (Sản phẩm &amp; Content)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2 rounded-xs bg-[#15803D]" /> Đã hoàn thành
                </span>
              </div>
            </div>

            {filteredMilestones.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="text-sm font-medium text-[#475569]">
                  Không tìm thấy cột mốc nào khớp với bộ lọc hiện tại.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPhaseFilter('all');
                    setElementFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[1160px]">
                  {/* Timeline Month Columns Header */}
                  <div className="grid grid-cols-[370px_1fr] bg-[#0F1E33] text-[#FFFFFF] text-xs font-semibold">
                    <div className="px-4 py-3 border-r border-[#FFFFFF]/15">
                      Cột mốc · Ngày Can Chi · Giờ Hoàng Đạo
                    </div>
                    <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] relative">
                      {MONTHS_2026_2027.map((m, idx) => (
                        <div
                          key={m.key}
                          className={`py-3 text-center font-mono tabular-nums border-r border-[#FFFFFF]/10 last:border-r-0 ${
                            idx === 0 ? 'text-[#D6B779] font-bold' : 'text-[#E2E8F0]'
                          }`}
                        >
                          {m.label}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Phase & Milestone Rows */}
                  {state.phases
                    .filter((p) => phaseFilter === 'all' || p.id === phaseFilter)
                    .map((phase) => {
                      const items = filteredMilestones.filter((m) => m.phaseId === phase.id);
                      if (items.length === 0) return null;
                      return (
                        <div key={phase.id}>
                          {/* Phase Header Strip */}
                          <div className="grid grid-cols-[370px_1fr] bg-[#F1F5F9] border-y border-[#E2E8F0]">
                            <div className="px-4 py-2 text-xs font-semibold text-[#142238] border-r border-[#E2E8F0]">
                              {phase.code} · {phase.name}
                            </div>
                            <div className="px-4 py-2 text-xs text-[#475569] flex items-center justify-between">
                              <span>{phase.fengShuiTitle}</span>
                              <span className="font-mono text-[11px] text-[#0F1E33] font-medium">
                                {phase.focusKpi}
                              </span>
                            </div>
                          </div>

                          {/* Rows */}
                          {items.map((item) => {
                            const cc = getDayCanChi(item.startDate);
                            const {leftPct, widthPct} = getBarGeometry(item.startDate, item.endDate);
                            const barColorClass =
                              item.status === 'completed'
                                ? 'bg-[#15803D]'
                                : ELEMENT_SWATCH[item.elementFocus].bar;

                            return (
                              <div
                                key={item.id}
                                onClick={() => openEditModal(item)}
                                className="grid grid-cols-[370px_1fr] border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                              >
                                <div className="px-4 py-2.5 border-r border-[#E2E8F0] space-y-1 min-w-0">
                                  <div className="text-xs font-semibold text-[#0F1E33] group-hover:text-[#1D4E89] truncate">
                                    {item.title}
                                  </div>
                                  <div className="text-[11px] text-[#64748B] flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                                    <span>
                                      {formatShortVnDate(item.startDate)}–{formatShortVnDate(item.endDate)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className={`font-sans font-semibold ${COMPATIBILITY_TEXT_COLOR[cc.compatibility]}`}>
                                      {cc.fullCanChi} ({cc.compatibilityLabel})
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-sans">Hành {item.elementFocus}</span>
                                  </div>
                                </div>

                                <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] relative items-center">
                                  {MONTHS_2026_2027.map((m) => (
                                    <div
                                      key={m.key}
                                      className="h-full border-r border-[#E2E8F0]/70 last:border-r-0"
                                    />
                                  ))}
                                  {todayLinePct !== null && (
                                    <div
                                      aria-hidden="true"
                                      style={{left: `${todayLinePct}%`}}
                                      className="absolute inset-y-0 w-[1.5px] bg-[#1D4E89]/60 pointer-events-none"
                                    />
                                  )}

                                  {/* Horizontal Bar */}
                                  <div
                                    style={{left: `${leftPct}%`, width: `${widthPct}%`}}
                                    title={`${item.title} (${formatVnDate(item.startDate)} → ${formatVnDate(item.endDate)}) · ${cc.fullCanChi}`}
                                    className={`absolute h-6 rounded-md ${barColorClass} text-[#FFFFFF] text-[10px] font-mono font-medium flex items-center px-2 shadow-xs overflow-hidden whitespace-nowrap transition-transform duration-150 group-hover:scale-[1.02]`}
                                  >
                                    {widthPct > 5 ? item.targetSku.split('·')[0].trim() : ''}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* VIEW 2: DETAILED COORDINATOR TABLE */}
        {activeTab === 'table' && (
          <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#142238]">
                <TableIcon className="w-4 h-4 text-[#1D4E89]" />
                <span>Bảng Chi Tiết Cột Mốc &amp; Điều Chỉnh Ngày Hoàng Đạo</span>
              </div>
              <span className="text-xs text-[#64748B] font-mono tabular-nums">
                Hiển thị {filteredMilestones.length} / {state.milestones.length} cột mốc
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0F1E33] text-[#FFFFFF] text-xs font-semibold">
                    <th className="py-3 px-3 w-12 text-center">STT</th>
                    <th className="py-3 px-3 min-w-[260px]">Cột mốc &amp; Thành phẩm bàn giao</th>
                    <th className="py-3 px-3 w-36">Thời gian</th>
                    <th className="py-3 px-3 min-w-[170px]">Can Chi &amp; Hợp Tuổi</th>
                    <th className="py-3 px-3 min-w-[165px]">Hành &amp; Giờ Vàng</th>
                    <th className="py-3 px-3 min-w-[150px]">Phụ trách · SKU</th>
                    <th className="py-3 px-3 w-40">Trạng thái</th>
                    <th className="py-3 px-3 w-28 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs">
                  {filteredMilestones.map((item, idx) => {
                    const phase = phaseMap.get(item.phaseId);
                    const cc = getDayCanChi(item.startDate);
                    return (
                      <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors align-top">
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[#64748B] font-semibold">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="text-[11px] font-medium text-[#64748B]">
                            {phase?.code} · {item.priority}
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="text-left text-xs font-semibold text-[#0F1E33] hover:text-[#1D4E89] cursor-pointer"
                          >
                            {item.title}
                          </button>
                          <div className="text-[11px] text-[#475569]">
                            Bàn giao: {item.deliverable}
                          </div>
                          {item.kpiTarget && (
                            <div className="text-[11px] font-mono text-[#1D4E89]">KPI: {item.kpiTarget}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[#0F1E33]">
                          <div>{formatVnDate(item.startDate)}</div>
                          <div className="text-[#64748B]">→ {formatVnDate(item.endDate)}</div>
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="font-mono font-semibold text-[#0F1E33]">
                            {cc.fullCanChi} · {cc.dayElement}
                          </div>
                          <div className={`font-semibold ${COMPATIBILITY_TEXT_COLOR[cc.compatibility]}`}>
                            {cc.compatibilityLabel} · {cc.relationTag}
                          </div>
                          {cc.compatibility === 'luu_y' && (
                            <button
                              type="button"
                              onClick={() => shiftMilestoneToAuspicious(item.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4E89] hover:underline cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" /> Dời sang ngày Đại Cát
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className={`font-semibold ${ELEMENT_SWATCH[item.elementFocus].text}`}>
                            Hành {item.elementFocus}
                          </div>
                          <div className="text-[#475569]">{item.recommendedHour}</div>
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="font-medium text-[#0F1E33]">{item.owner}</div>
                          <div className="font-mono text-[11px] text-[#64748B]">{item.targetSku}</div>
                        </td>
                        <td className="py-3 px-3">
                          <select
                            value={item.status}
                            onChange={(e) => updateMilestoneStatus(item.id, e.target.value as TimelineStatus)}
                            className="w-full px-2 py-1.5 text-xs border border-[#CBD5E1] rounded-md bg-[#FFFFFF] text-[#0F1E33] font-medium focus:outline-none focus:border-[#142238]"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="px-2 py-1 text-xs font-medium text-[#142238] hover:bg-[#F1F5F9] rounded cursor-pointer"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMilestone(item.id)}
                              title="Xóa cột mốc"
                              className="p-1 text-[#94A3B8] hover:text-[#B91C1C] rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* VIEW 3: INTERACTIVE FENG SHUI CALENDAR */}
        {activeTab === 'calendar' && (
          <section className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-[#142238]" />
                  <h2 className="text-base font-bold text-[#142238]">
                    {currentCalendarMonth.fullLabel} — Lịch Can Chi Ất Dậu 2005
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={calendarMonthIdx <= 0}
                    onClick={() => setCalendarMonthIdx((i) => Math.max(0, i - 1))}
                    className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                    aria-label="Tháng trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <select
                    value={calendarMonthIdx}
                    onChange={(e) => setCalendarMonthIdx(Number(e.target.value))}
                    className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] rounded-lg bg-[#FFFFFF] text-[#142238]"
                  >
                    {MONTHS_2026_2027.map((m, i) => (
                      <option key={m.key} value={i}>
                        {m.fullLabel}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={calendarMonthIdx >= MONTHS_2026_2027.length - 1}
                    onClick={() =>
                      setCalendarMonthIdx((i) => Math.min(MONTHS_2026_2027.length - 1, i + 1))
                    }
                    className="p-1.5 rounded-lg border border-[#CBD5E1] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                    aria-label="Tháng sau"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 bg-[#0F1E33] text-[#FFFFFF] text-xs font-semibold text-center">
                {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'].map((wd) => (
                  <div key={wd} className="py-2.5 border-r border-[#FFFFFF]/10 last:border-r-0">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {calendarCells.map((cell, idx) => {
                  if (!cell.iso || !cell.day) {
                    return <div key={`empty-${idx}`} className="min-h-[96px] bg-[#F8FAFC] border-b border-r border-[#E2E8F0]" />;
                  }
                  const cc = getDayCanChi(cell.iso);
                  const dayMilestones = state.milestones.filter((m) => m.startDate === cell.iso);
                  const isSelected = selectedDayIso === cell.iso;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDayIso(cell.iso!)}
                      className={`min-h-[96px] p-2 text-left border-b border-r border-[#E2E8F0] transition-colors flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-[#EFF6FF] ring-2 ring-inset ring-[#142238]'
                          : cc.compatibility === 'dai_cat'
                            ? 'bg-[#FFFDF7] hover:bg-[#FBF8F1]'
                            : 'bg-[#FFFFFF] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 w-full">
                        <span className="text-sm font-bold font-mono tabular-nums text-[#0F1E33]">
                          {cell.day}
                        </span>
                        <span className={`text-[10px] font-semibold truncate ${COMPATIBILITY_TEXT_COLOR[cc.compatibility]}`}>
                          {cc.compatibility === 'dai_cat' ? 'Đại Cát' : cc.compatibility === 'luu_y' ? 'Lưu ý' : cc.dayElement}
                        </span>
                      </div>

                      <div className="space-y-1 w-full">
                        <div className="text-[11px] font-mono text-[#475569] truncate">
                          {cc.fullCanChi}
                        </div>
                        {dayMilestones.slice(0, 2).map((dm) => (
                          <div
                            key={dm.id}
                            className="text-[10px] font-medium text-[#FFFFFF] bg-[#142238] px-1.5 py-0.5 rounded truncate"
                          >
                            {dm.title}
                          </div>
                        ))}
                        {dayMilestones.length > 2 && (
                          <div className="text-[10px] text-[#1D4E89] font-semibold">
                            +{dayMilestones.length - 2} mốc khác
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Day Inspector Panel */}
            <aside className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-5 space-y-4">
              <div className="space-y-1 border-b border-[#E2E8F0] pb-3.5">
                <div className="text-xs font-medium text-[#64748B]">Chi tiết ngày đang chọn</div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#142238]">
                  {formatVnDate(selectedDayIso)} · {selectedDayInfo.fullCanChi}
                </div>
                <div className={`text-xs font-semibold ${COMPATIBILITY_TEXT_COLOR[selectedDayInfo.compatibility]}`}>
                  {selectedDayInfo.compatibilityLabel} · {selectedDayInfo.relationTag} · Ngũ hành {selectedDayInfo.dayElement}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="font-semibold text-[#142238]">Luận giải cho tuổi Ất Dậu (2005):</div>
                <p className="text-[#475569] leading-relaxed">{selectedDayInfo.guidance}</p>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-[#142238]">Khung giờ Hoàng Đạo gợi ý:</div>
                <ul className="space-y-1 text-[#334155] font-mono">
                  {selectedDayInfo.bestHours.map((h) => (
                    <li key={h}>· {h}</li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openAddModal(selectedDayIso)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#142238] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1D4E89] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#D6B779]" />
                <span>Đặt cột mốc vào {formatShortVnDate(selectedDayIso)}</span>
              </button>

              <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5">
                <div className="text-xs font-semibold text-[#142238]">
                  Công việc trong ngày ({selectedDayMilestones.length})
                </div>
                {selectedDayMilestones.length === 0 ? (
                  <p className="text-xs text-[#64748B]">Chưa có cột mốc nào khởi phát hoặc đi qua ngày này.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayMilestones.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => openEditModal(m)}
                        className="p-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] cursor-pointer space-y-1"
                      >
                        <div className="text-xs font-semibold text-[#0F1E33]">{m.title}</div>
                        <div className="text-[11px] font-mono text-[#64748B]">
                          {m.startDate === selectedDayIso ? 'Khởi sự hôm nay' : 'Đang trong tiến độ'} · {m.recommendedHour}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </section>
        )}

        {/* VIEW 4: FENG SHUI OWNER PROFILE (Ất Dậu 2005 - Tuyền Trung Thủy) */}
        {activeTab === 'profile' && (
          <section className="space-y-6">
            <div className="bg-[#142238] text-[#FFFFFF] rounded-xl p-6 sm:p-8 border border-[#D6B779]/40">
              <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
                <div className="space-y-3">
                  <div className="text-xs font-semibold tracking-wide text-[#D6B779]">
                    HỒ SƠ BẢN MỆNH RIÊNG BIỆT · CHỦ DỰ ÁN THE DAIKY MIX
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]">
                    {state.profile.canChiYear} ({state.profile.birthYear}) — {state.profile.napAm}
                  </h2>
                  <p className="text-sm text-[#CBD5E1] leading-relaxed">
                    {state.profile.businessSynergyNote}
                  </p>
                </div>

                <div className="bg-[#0F1E33] border border-[#FFFFFF]/15 rounded-xl p-5 space-y-3 text-xs">
                  <div className="font-semibold text-[#D6B779]">Thông số Cốt lõi Bản mệnh</div>
                  <div className="flex justify-between py-1 border-b border-[#FFFFFF]/10">
                    <span className="text-[#94A3B8]">Hành bản mệnh</span>
                    <span className="font-semibold">Thủy (Tuyền Trung Thủy)</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FFFFFF]/10">
                    <span className="text-[#94A3B8]">Con số sinh khí</span>
                    <span className="font-mono font-semibold">{state.profile.luckyNumbers.join(', ')}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#FFFFFF]/10">
                    <span className="text-[#94A3B8]">Ngày Đại Cát</span>
                    <span className="font-semibold text-[#D6B779]">Thìn · Tỵ · Sửu</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-[#94A3B8]">Ngày cần tránh mở lớn</span>
                    <span className="font-semibold text-[#FCA5A5]">Mão (Lục Xung)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Color Swatches */}
              <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-[#142238]">
                  Bảng màu Hợp mệnh Ất Dậu 2005 (Đã áp dụng trên giao diện này)
                </h3>
                <div className="space-y-3">
                  {COLOR_SWATCHES.map((sw) => (
                    <div key={sw.hex} className="flex items-start gap-3 pb-3 border-b border-[#E2E8F0] last:border-b-0 last:pb-0">
                      <span
                        className="w-9 h-9 rounded-lg border border-[#CBD5E1] shrink-0"
                        style={{backgroundColor: sw.hex}}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#0F1E33]">{sw.name}</span>
                          <span className="font-mono text-[#64748B]">{sw.hex}</span>
                        </div>
                        <div className="text-xs font-medium text-[#1D4E89] mt-0.5">{sw.role}</div>
                        <div className="text-xs text-[#475569] mt-0.5">{sw.usage}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 text-xs text-[#64748B]">
                  Màu nên tiết chế làm nền chính: {state.profile.avoidColors.join(' · ')}
                </div>
              </div>

              {/* Hours, Directions & Connected Web Apps */}
              <div className="space-y-6">
                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                  <h3 className="text-base font-bold text-[#142238]">
                    Khung Giờ Hoàng Đạo &amp; Phương hướng Bàn làm việc
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="font-semibold text-[#1D4E89]">5 Khung giờ Vượng Tài cho chủ Ất Dậu:</div>
                    <ul className="space-y-1.5 text-[#334155]">
                      {state.profile.goldenHours.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 text-xs pt-2 border-t border-[#E2E8F0]">
                    <div className="font-semibold text-[#1D4E89]">Hướng ngồi điều hành &amp; Góc đóng gói:</div>
                    <ul className="space-y-1.5 text-[#334155]">
                      {state.profile.luckyDirections.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <Compass className="w-3.5 h-3.5 text-[#9A6B16] shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {!inGas && (
                  <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 space-y-3">
                    <h3 className="text-sm font-bold text-[#142238]">
                      Mở các phân hệ khác của THE DAIKY MIX trên Server
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <a
                        href="/"
                        className="inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] font-medium text-[#142238]"
                      >
                        <span>Trung tâm Dự án &amp; Studio</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                      </a>
                      <a
                        href="/shop-manager.html"
                        className="inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] font-medium text-[#142238]"
                      >
                        <span>SMART SHOP Manager</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                      </a>
                      <a
                        href="/storefront.html"
                        className="inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] font-medium text-[#142238]"
                      >
                        <span>Website Storefront Khách</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                      </a>
                      <a
                        href="/growth-os.html"
                        className="inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#142238] font-medium text-[#142238]"
                      >
                        <span>Brand &amp; Growth OS</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#64748B]" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 5: EMBEDDED EDITABLE CODE MANUAL */}
        {activeTab === 'manual' && (
          <TimelineManualEditor
            manual={state.manual && Array.isArray(state.manual.sections) ? state.manual : DEFAULT_TIMELINE_MANUAL}
            onChange={(nextManual) =>
              setState((prev) => ({
                ...prev,
                manual: nextManual,
                updatedAt: new Date().toISOString(),
              }))
            }
            onNotify={(msg) => {
              setErrorMessage(null);
              setSyncMessage(msg);
            }}
            onError={(err) => setErrorMessage(err)}
          />
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] py-4 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
          <span>THE DAIKY MIX · Bảng Timeline Phong Thủy Riêng Biệt (Ất Dậu 2005 · Tuyền Trung Thủy)</span>
          {!inGas && (
            <a href="/docs/index.html" className="font-medium text-[#142238] hover:underline">
              Thư viện Hồ sơ &amp; Sổ tay (Word/PDF)
            </a>
          )}
        </div>
      </footer>

      {/* ADD / EDIT MILESTONE MODAL */}
      {editingMilestone && modalCanChi && (
        <div className="fixed inset-0 z-50 bg-[#0F1E33]/55 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl w-full max-w-2xl shadow-xl overflow-hidden my-8">
            <div className="px-6 py-4 bg-[#142238] text-[#FFFFFF] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">
                  {isNewMilestone ? 'Thêm Cột mốc Timeline Mới' : 'Chỉnh sửa Cột mốc & Ngày Phong Thủy'}
                </h3>
                <p className="text-xs text-[#CBD5E1] mt-0.5">
                  Tự động đối chiếu Can Chi &amp; Giờ Hoàng Đạo cho tuổi Ất Dậu 2005
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMilestone(null)}
                className="p-1.5 rounded-lg hover:bg-[#FFFFFF]/10 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveModalMilestone} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#142238] mb-1">Tên cột mốc / Công việc *</label>
                  <input
                    type="text"
                    required
                    value={editingMilestone.title}
                    onChange={(e) => setEditingMilestone({...editingMilestone, title: e.target.value})}
                    placeholder="Ví dụ: Ra mắt Set Quà Trung Thu B2B LumiCube Pro..."
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-sm text-[#0F1E33] focus:outline-none focus:border-[#142238]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Giai đoạn Ngũ hành</label>
                  <select
                    value={editingMilestone.phaseId}
                    onChange={(e) =>
                      setEditingMilestone({...editingMilestone, phaseId: e.target.value as TimelinePhaseId})
                    }
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  >
                    {state.phases.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Hành trọng tâm</label>
                  <select
                    value={editingMilestone.elementFocus}
                    onChange={(e) =>
                      setEditingMilestone({...editingMilestone, elementFocus: e.target.value as ElementFocus})
                    }
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  >
                    <option value="Thủy">Hành Thủy (Nền tảng · Vận hành · CRM)</option>
                    <option value="Kim">Hành Kim (Tài chính · Mở bán · Bao bì)</option>
                    <option value="Mộc">Hành Mộc (Sản phẩm mới · Content)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Ngày khởi sự (Dương lịch)</label>
                  <input
                    type="date"
                    min="2026-12-01"
                    max="2027-12-31"
                    value={editingMilestone.startDate}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      const nextCc = getDayCanChi(nextDate);
                      setEditingMilestone({
                        ...editingMilestone,
                        startDate: nextDate,
                        recommendedHour: nextCc.bestHours[0] || editingMilestone.recommendedHour,
                      });
                    }}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Ngày hoàn thành dự kiến</label>
                  <input
                    type="date"
                    min="2026-12-01"
                    max="2027-12-31"
                    value={editingMilestone.endDate}
                    onChange={(e) => setEditingMilestone({...editingMilestone, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33]"
                  />
                </div>
              </div>

              {/* Live Can-Chi Verification Box */}
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#142238]">
                    Kiểm tra Can Chi ngày {formatVnDate(editingMilestone.startDate)}:{' '}
                    <span className="font-mono">{modalCanChi.fullCanChi}</span> ({modalCanChi.dayElement})
                  </span>
                  <span className={`font-semibold ${COMPATIBILITY_TEXT_COLOR[modalCanChi.compatibility]}`}>
                    {modalCanChi.compatibilityLabel} · {modalCanChi.relationTag}
                  </span>
                </div>
                <p className="text-[#475569]">{modalCanChi.guidance}</p>
                {modalNextGoodDates.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[#64748B]">Chọn nhanh ngày Đại Cát gần nhất:</span>
                    {modalNextGoodDates.map((d) => (
                      <button
                        key={d.isoDate}
                        type="button"
                        onClick={() =>
                          setEditingMilestone({
                            ...editingMilestone,
                            startDate: d.isoDate,
                            endDate: d.isoDate > editingMilestone.endDate ? d.isoDate : editingMilestone.endDate,
                            recommendedHour: d.bestHours[0] || editingMilestone.recommendedHour,
                          })
                        }
                        className="px-2 py-1 rounded border border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#142238] font-mono text-[11px] text-[#142238] cursor-pointer"
                      >
                        {formatShortVnDate(d.isoDate)} ({d.fullCanChi})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Giờ Hoàng Đạo</label>
                  <input
                    type="text"
                    value={editingMilestone.recommendedHour}
                    onChange={(e) => setEditingMilestone({...editingMilestone, recommendedHour: e.target.value})}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Người phụ trách</label>
                  <input
                    type="text"
                    value={editingMilestone.owner}
                    onChange={(e) => setEditingMilestone({...editingMilestone, owner: e.target.value})}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142238] mb-1">SKU liên quan</label>
                  <input
                    type="text"
                    list="tdm-sku-suggestions"
                    value={editingMilestone.targetSku}
                    onChange={(e) => setEditingMilestone({...editingMilestone, targetSku: e.target.value})}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg font-mono text-[#0F1E33]"
                  />
                  <datalist id="tdm-sku-suggestions">
                    {skuSuggestions.map((sku) => (
                      <option key={sku} value={sku} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Trạng thái</label>
                  <select
                    value={editingMilestone.status}
                    onChange={(e) =>
                      setEditingMilestone({...editingMilestone, status: e.target.value as TimelineStatus})
                    }
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Mức ưu tiên</label>
                  <select
                    value={editingMilestone.priority}
                    onChange={(e) =>
                      setEditingMilestone({...editingMilestone, priority: e.target.value as TimelinePriority})
                    }
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  >
                    <option value="Trọng tâm">Trọng tâm</option>
                    <option value="Cao">Cao</option>
                    <option value="Bình thường">Bình thường</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#142238] mb-1">Chỉ tiêu KPI</label>
                  <input
                    type="text"
                    value={editingMilestone.kpiTarget}
                    onChange={(e) => setEditingMilestone({...editingMilestone, kpiTarget: e.target.value})}
                    placeholder="VD: 100+ đơn · ROAS ≥ 6.0"
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold text-[#142238] mb-1">Thành phẩm bàn giao</label>
                  <input
                    type="text"
                    value={editingMilestone.deliverable}
                    onChange={(e) => setEditingMilestone({...editingMilestone, deliverable: e.target.value})}
                    placeholder="Kết quả cụ thể cần hoàn thành..."
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold text-[#142238] mb-1">Ghi chú Phong thủy &amp; Hành động</label>
                  <textarea
                    rows={2}
                    value={editingMilestone.fengShuiNote}
                    onChange={(e) => setEditingMilestone({...editingMilestone, fengShuiNote: e.target.value})}
                    className="w-full px-3 py-2 border border-[#CBD5E1] rounded-lg text-[#0F1E33]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                {!isNewMilestone ? (
                  <button
                    type="button"
                    onClick={() => deleteMilestone(editingMilestone.id)}
                    className="px-3 py-2 rounded-lg text-[#B91C1C] hover:bg-[#FEF2F2] font-semibold cursor-pointer"
                  >
                    Xóa cột mốc
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMilestone(null)}
                    className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[#475569] font-semibold hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#142238] text-[#FFFFFF] font-semibold hover:bg-[#1D4E89] cursor-pointer"
                  >
                    Lưu cột mốc
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
