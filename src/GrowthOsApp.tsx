import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Filter,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {DEFAULT_GROWTH_OS_STATE, GROWTH_OS_STORAGE_KEY} from './data/growthOsDefaults';
import {
  callGas,
  getAiWorkforcePageUrl,
  getShopPageUrl,
  getStorefrontPageUrl,
  getStudioPageUrl,
  isRunningInGas,
  resolveAssetSrc,
  useGasAssetsReady,
} from './utils/gasBridge';
import type {
  AiActionPlaybook,
  AiIceSuggestion,
  ChannelAllocation,
  CompetitorBenchmark,
  ContentPillarPlan,
  ContentPostVariant,
  ExperimentStatus,
  FunnelStage,
  GrowthExperiment,
  GrowthModuleKey,
  GrowthOsState,
  RetentionAuditItem,
  RetentionTouchpoint,
  RoadmapTask,
} from './types/growthOs';

const formatVnd = (n: number): string =>
  `${Math.round(Number.isFinite(n) ? n : 0).toLocaleString('vi-VN')}đ`;

const formatCompactVnd = (n: number): string => {
  const val = Number.isFinite(n) ? n : 0;
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(2)} tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)} tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${Math.round(val)}đ`;
};

function computeEconomics(e: GrowthOsState['economics']) {
  const effectiveRevenuePerOrder = e.aov * (1 - Math.min(80, Math.max(0, e.returnRatePct)) / 100);
  const platformFee = e.aov * (Math.max(0, e.platformFeePct) / 100);
  const cm1 = effectiveRevenuePerOrder - e.cogs; // Gross profit before fees & shipping
  const cm2 = cm1 - platformFee - e.fulfillmentCost; // Pre-marketing contribution margin
  const cm3 = cm2 - e.cac; // Net unit contribution after CAC
  const cm2Pct = e.aov > 0 ? (cm2 / e.aov) * 100 : 0;
  const cm3Pct = e.aov > 0 ? (cm3 / e.aov) * 100 : 0;
  const breakEvenRoas = cm2 > 0 ? e.aov / cm2 : 99.9;
  const safeTargetRoas = breakEvenRoas * 1.35;
  const ltv = cm2 * Math.max(1, e.repeatOrdersPerYear);
  const ltvCacRatio = e.cac > 0 ? ltv / e.cac : 0;
  const monthlyGrossRevenue = e.aov * e.monthlyOrders;
  const monthlyContribution = cm3 * e.monthlyOrders;
  const monthlyNetProfit = monthlyContribution - e.fixedMonthlyCost;
  const breakEvenMonthlyOrders = cm3 > 0 ? Math.ceil(e.fixedMonthlyCost / cm3) : Infinity;

  return {
    effectiveRevenuePerOrder,
    platformFee,
    cm1,
    cm2,
    cm3,
    cm2Pct,
    cm3Pct,
    breakEvenRoas,
    safeTargetRoas,
    ltv,
    ltvCacRatio,
    monthlyGrossRevenue,
    monthlyContribution,
    monthlyNetProfit,
    breakEvenMonthlyOrders,
  };
}

const MODULE_META: {
  key: GrowthModuleKey;
  index: string;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {
    key: 'compass',
    index: '01',
    label: 'La bàn Chiến lược',
    shortDesc: 'Định vị & Điểm nghẽn WIN',
    icon: Compass,
  },
  {
    key: 'economics',
    index: '02',
    label: 'Unit Economics',
    shortDesc: 'Biên lãi, ROAS & Đòn bẩy',
    icon: BarChart3,
  },
  {
    key: 'experiments',
    index: '03',
    label: 'Thử nghiệm ICE & Phễu',
    shortDesc: 'Tối ưu AARRR & Backlog',
    icon: Target,
  },
  {
    key: 'omnichannel',
    index: '04',
    label: 'Kênh & Nội dung 70-20-10',
    shortDesc: 'Ngân sách & Content Playbook',
    icon: Layers,
  },
  {
    key: 'retention',
    index: '05',
    label: 'Giữ chân & Lộ trình 90N',
    shortDesc: 'CRM Flywheel & Thực thi',
    icon: Repeat,
  },
];

const EXPERIMENT_STATUS_META: Record<
  ExperimentStatus,
  {label: string; textClass: string}
> = {
  backlog: {label: 'Chờ triển khai', textClass: 'text-slate-600'},
  running: {label: 'Đang chạy test', textClass: 'text-amber-700'},
  won: {label: 'Thắng · Nhân rộng', textClass: 'text-emerald-700'},
  lost: {label: 'Chưa đạt · Đã lưu bài học', textClass: 'text-rose-700'},
};

const BUCKET_LABEL: Record<ChannelAllocation['bucket'], string> = {
  '70_core': '70% Kênh chủ lực (Core)',
  '20_scale': '20% Mở rộng (Scale)',
  '10_experiment': '10% Thử nghiệm mới (Bet)',
};

const PILLAR_LABEL: Record<ContentPillarPlan['pillar'], string> = {
  Authority: 'Chuyên môn & Tiêu chuẩn',
  Storytelling: 'Câu chuyện & Cảm xúc',
  SocialProof: 'Chứng thực & UGC thật',
  DirectOffer: 'Ưu đãi & Chốt đơn',
};

function CompetitorRadarChart({
  ownBrand,
  rival,
}: {
  ownBrand: CompetitorBenchmark;
  rival: CompetitorBenchmark;
}) {
  const cx = 175;
  const cy = 148;
  const maxR = 92;
  const axes = [
    {
      label: 'Giá & Giá trị',
      own: ownBrand.priceValueScore,
      rival: rival.priceValueScore,
      angle: -Math.PI / 2,
    },
    {
      label: 'Đóng gói',
      own: ownBrand.packagingScore,
      rival: rival.packagingScore,
      angle: -Math.PI / 2 + (2 * Math.PI) / 3,
    },
    {
      label: 'Bảo hành',
      own: ownBrand.warrantyScore,
      rival: rival.warrantyScore,
      angle: -Math.PI / 2 + (4 * Math.PI) / 3,
    },
  ];

  const getPoint = (score: number, angle: number) => {
    const r = (Math.max(0, Math.min(10, score)) / 10) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const toPolygonPoints = (scores: number[]) =>
    axes
      .map((ax, i) => {
        const pt = getPoint(scores[i], ax.angle);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const ownPoly = toPolygonPoints(axes.map((a) => a.own));
  const rivalPoly = toPolygonPoints(axes.map((a) => a.rival));

  return (
    <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-between">
      <div className="w-full flex items-center justify-between text-xs mb-1">
        <span className="font-semibold text-slate-800">Biểu đồ Radar Lợi thế Cạnh tranh</span>
        <span className="text-[11px] font-mono tabular-nums text-slate-500">Thang 0–10</span>
      </div>
      <svg viewBox="0 0 350 272" className="w-full max-w-[330px] h-auto" role="img" aria-label="Biểu đồ Radar so sánh cạnh tranh">
        {[2, 4, 6, 8, 10].map((ring) => (
          <polygon
            key={ring}
            points={toPolygonPoints([ring, ring, ring])}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={ring === 10 ? 1.5 : 1}
          />
        ))}
        {axes.map((ax) => {
          const outer = getPoint(10, ax.angle);
          return (
            <line
              key={ax.label}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#CBD5E1"
              strokeWidth={1}
            />
          );
        })}
        {/* Competitor polygon */}
        <polygon
          points={rivalPoly}
          fill="rgba(13, 148, 136, 0.14)"
          stroke="#0D9488"
          strokeWidth={2}
          strokeDasharray="5 3"
        />
        {/* User brand polygon */}
        <polygon
          points={ownPoly}
          fill="rgba(15, 23, 42, 0.18)"
          stroke="#0F172A"
          strokeWidth={2.5}
        />
        {/* Vertex dots */}
        {axes.map((ax) => {
          const ownPt = getPoint(ax.own, ax.angle);
          const rivPt = getPoint(ax.rival, ax.angle);
          const labelPt = getPoint(12.2, ax.angle);
          return (
            <g key={`pts-${ax.label}`}>
              <circle cx={rivPt.x} cy={rivPt.y} r={3.5} fill="#0D9488" />
              <circle cx={ownPt.x} cy={ownPt.y} r={4} fill="#0F172A" />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-800 text-[11px] font-semibold"
              >
                {ax.label}
              </text>
              <text
                x={labelPt.x}
                y={labelPt.y + 13}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-500 text-[10px] font-mono"
              >
                {ax.own} vs {ax.rival}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="w-full flex items-center justify-center gap-5 pt-2 border-t border-slate-200 text-xs">
        <span className="inline-flex items-center gap-1.5 text-slate-900 font-semibold">
          <span className="w-3 h-0.5 bg-[#0F172A] inline-block" />
          {ownBrand.name}
        </span>
        <span className="inline-flex items-center gap-1.5 text-teal-700 font-semibold">
          <span className="w-3 h-0.5 border-t-2 border-dashed border-teal-600 inline-block" />
          {rival.name}
        </span>
      </div>
    </div>
  );
}

const normalizeBrandText = (value: string): string =>
  value
    .replace(/The Daily MIX/g, 'The Daiky Mix')
    .replace(/The Daily Mix/g, 'The Daiky Mix')
    .replace(/THE DAILY MIX/g, 'THE DAIKY MIX')
    .replace(/#thedailymix/gi, '#thedaikymix');

function normalizeAndMergeGrowthState(parsed: Partial<GrowthOsState>): GrowthOsState {
  const defaultPillarsById = new Map(
    DEFAULT_GROWTH_OS_STATE.contentPillars.map((c) => [c.id, c])
  );
  const savedPillars = Array.isArray(parsed.contentPillars) ? parsed.contentPillars : [];
  const savedIds = new Set(savedPillars.map((cp) => cp.id));

  const mergedSaved = savedPillars.map((cp) => {
    const def = defaultPillarsById.get(cp.id);
    const cleanedVariants = Array.isArray(cp.variants) && cp.variants.length > 0
      ? cp.variants.map((v, idx) => {
          const defVar = def?.variants?.[idx];
          const keepCustomImg = Boolean(v.imageUrl && v.imageUrl.startsWith('data:'));
          return {
            ...defVar,
            ...v,
            imageUrl: keepCustomImg
              ? v.imageUrl
              : defVar?.imageUrl || v.imageUrl || def?.postImageUrl || '',
            imagePrompt: normalizeBrandText(v.imagePrompt || defVar?.imagePrompt || def?.imagePrompt || ''),
            hook: normalizeBrandText(v.hook || defVar?.hook || cp.hookFormula || ''),
            caption: normalizeBrandText(v.caption || defVar?.caption || cp.postCaption || ''),
            cta: normalizeBrandText(v.cta || defVar?.cta || cp.cta || ''),
            hashtags: normalizeBrandText(v.hashtags || defVar?.hashtags || cp.hashtags || '#thedaikymix #lumicube'),
          };
        })
      : def?.variants;

    const keepCustomCover = Boolean(cp.postImageUrl && cp.postImageUrl.startsWith('data:'));

    return {
      ...(def || {}),
      ...cp,
      productSku: cp.productSku || def?.productSku,
      title: normalizeBrandText(cp.title || def?.title || ''),
      hookFormula: normalizeBrandText(cp.hookFormula || def?.hookFormula || ''),
      cta: normalizeBrandText(cp.cta || def?.cta || ''),
      postImageUrl: keepCustomCover ? cp.postImageUrl : def?.postImageUrl || cp.postImageUrl,
      imagePrompt: normalizeBrandText(cp.imagePrompt || def?.imagePrompt || ''),
      postCaption: normalizeBrandText(cp.postCaption || def?.postCaption || ''),
      hashtags: normalizeBrandText(cp.hashtags || def?.hashtags || '#thedaikymix #lumicube'),
      variants: cleanedVariants,
    };
  });

  const missingDefaults = DEFAULT_GROWTH_OS_STATE.contentPillars.filter((d) => !savedIds.has(d.id));
  const mergedContent = [...mergedSaved, ...missingDefaults];

  const mergedProfile = {
    ...DEFAULT_GROWTH_OS_STATE.profile,
    ...parsed.profile,
    brandName: normalizeBrandText(parsed.profile?.brandName || DEFAULT_GROWTH_OS_STATE.profile.brandName),
    flagshipOffer: normalizeBrandText(parsed.profile?.flagshipOffer || DEFAULT_GROWTH_OS_STATE.profile.flagshipOffer),
    corePromise: normalizeBrandText(parsed.profile?.corePromise || DEFAULT_GROWTH_OS_STATE.profile.corePromise),
    differentiator: normalizeBrandText(parsed.profile?.differentiator || DEFAULT_GROWTH_OS_STATE.profile.differentiator),
    signatureRitual: normalizeBrandText(parsed.profile?.signatureRitual || DEFAULT_GROWTH_OS_STATE.profile.signatureRitual),
  };

  const mergedCompetitors =
    Array.isArray(parsed.competitorBenchmarks) && parsed.competitorBenchmarks.length > 0
      ? parsed.competitorBenchmarks.map((cb) => ({
          ...cb,
          name: normalizeBrandText(cb.name),
          winCounterMove: normalizeBrandText(cb.winCounterMove),
        }))
      : DEFAULT_GROWTH_OS_STATE.competitorBenchmarks;

  const mergedTouches =
    Array.isArray(parsed.retentionTouches) && parsed.retentionTouches.length > 0
      ? parsed.retentionTouches.map((rt) => ({
          ...rt,
          messageTemplate: normalizeBrandText(rt.messageTemplate),
        }))
      : DEFAULT_GROWTH_OS_STATE.retentionTouches;

  const mergedAudit =
    Array.isArray(parsed.retentionAudit) && parsed.retentionAudit.length > 0
      ? parsed.retentionAudit
      : DEFAULT_GROWTH_OS_STATE.retentionAudit;

  const mergedScripts =
    Array.isArray(parsed.retentionScripts) && parsed.retentionScripts.length > 0
      ? parsed.retentionScripts.map((sc) => ({
          ...sc,
          messageTemplate: normalizeBrandText(sc.messageTemplate),
        }))
      : DEFAULT_GROWTH_OS_STATE.retentionScripts;

  return {
    ...DEFAULT_GROWTH_OS_STATE,
    ...parsed,
    profile: mergedProfile,
    contentPillars: mergedContent,
    competitorBenchmarks: mergedCompetitors,
    retentionTouches: mergedTouches,
    retentionAudit: mergedAudit,
    retentionScripts: mergedScripts,
    gasAiWebAppUrl: typeof parsed.gasAiWebAppUrl === 'string' ? parsed.gasAiWebAppUrl : '',
    latestAiIce: parsed.latestAiIce || null,
    latestActionPlaybook: parsed.latestActionPlaybook || null,
  };
}

export default function GrowthOsApp() {
  const [state, setState] = useState<GrowthOsState>(() => {
    try {
      const saved = localStorage.getItem(GROWTH_OS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<GrowthOsState>;
        if (parsed && parsed.profile && parsed.economics) {
          return normalizeAndMergeGrowthState(parsed);
        }
      }
    } catch {
      // Ignore invalid localStorage payload
    }
    return DEFAULT_GROWTH_OS_STATE;
  });

  const [activeModule, setActiveModule] = useState<GrowthModuleKey>('compass');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Experiments UI state
  const [expStatusFilter, setExpStatusFilter] = useState<'all' | ExperimentStatus>('all');
  const [expStageFilter, setExpStageFilter] = useState<'all' | FunnelStage>('all');
  const [expSearch, setExpSearch] = useState('');
  const [showExpForm, setShowExpForm] = useState(false);
  const [newExp, setNewExp] = useState<Omit<GrowthExperiment, 'id'>>({
    title: '',
    stage: 'Acquisition',
    hypothesis: '',
    metricTarget: '',
    impact: 8,
    confidence: 7,
    ease: 8,
    status: 'backlog',
    owner: 'Growth Team',
    learningNote: '',
  });

  // Channel form state
  const [showChannelForm, setShowChannelForm] = useState(false);
  const [newChannel, setNewChannel] = useState<Omit<ChannelAllocation, 'id'>>({
    name: '',
    bucket: '10_experiment',
    sharePct: 10,
    targetRoas: 3.0,
    targetCpa: 75000,
    primaryFormat: '',
    winPlay: '',
  });

  // Content pillar form state
  const [showContentForm, setShowContentForm] = useState(false);
  const [newContent, setNewContent] = useState<Omit<ContentPillarPlan, 'id'>>({
    pillar: 'Authority',
    title: '',
    hookFormula: '',
    channel: 'TikTok / Reels',
    cta: '',
    weeklyCadence: 2,
  });

  // Roadmap form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPhase, setNewTaskPhase] = useState<RoadmapTask['phase']>('phase_1');
  const [newTaskArea, setNewTaskArea] = useState('Chuyển đổi & Marketing');
  const [newTaskWeek, setNewTaskWeek] = useState('Tuần 3');

  // Touchpoint form state
  const [showTouchForm, setShowTouchForm] = useState(false);
  const [newTouch, setNewTouch] = useState<Omit<RetentionTouchpoint, 'id'>>({
    dayOffset: 'Ngày 7',
    trigger: '',
    channel: 'Zalo OA',
    goal: '',
    messageTemplate: '',
    active: true,
  });

  // Competitor Benchmark comparison state
  const [selectedCompareId, setSelectedCompareId] = useState<string>('comp-lil-forest');
  const [showCompForm, setShowCompForm] = useState(false);
  const [newComp, setNewComp] = useState<Omit<CompetitorBenchmark, 'id'>>({
    name: '',
    isOwnBrand: false,
    priceRangeLabel: '300.000đ – 500.000đ',
    avgPriceVnd: 400000,
    personalizationPolicy: '',
    priceValueScore: 7,
    packagingSpec: '',
    packagingScore: 7,
    warrantyPolicy: '',
    warrantyScore: 7,
    winCounterMove: '',
  });

  // AI Bottleneck -> ICE Experiment & Action Playbook state (persisted across reloads)
  const [aiSuggestion, setAiSuggestion] = useState<AiIceSuggestion | null>(
    () => state.latestAiIce || null
  );
  const [aiSuggestLoading, setAiSuggestLoading] = useState(false);
  const [aiSuggestError, setAiSuggestError] = useState<string | null>(null);

  const [actionPlaybook, setActionPlaybook] = useState<AiActionPlaybook | null>(
    () => state.latestActionPlaybook || null
  );
  const [playbookLoading, setPlaybookLoading] = useState(false);
  const [playbookError, setPlaybookError] = useState<string | null>(null);
  const [playbookVisible, setPlaybookVisible] = useState<boolean>(
    () => Boolean(state.latestActionPlaybook)
  );

  // Apps Script Web App URL configuration modal & state
  const [gasAiUrlInput, setGasAiUrlInput] = useState<string>(() => {
    try {
      return state.gasAiWebAppUrl || localStorage.getItem('tdm_growth_ai_gas_url_v1') || '';
    } catch {
      return state.gasAiWebAppUrl || '';
    }
  });
  const [showGasScriptModal, setShowGasScriptModal] = useState(false);

  // Module 04 Media & Content Filter states
  const [contentPillarFilter, setContentPillarFilter] = useState<'all' | ContentPillarPlan['pillar']>('all');
  const [contentSkuFilter, setContentSkuFilter] = useState<
    'all' | 'CORE-LUMICUBE' | 'TDM-AROMA-CRYSTAL' | 'TDM-SANDFLOW-LAMP' | 'REF-CRYSTAL-B2B'
  >('all');
  const [selectedVariantByPillar, setSelectedVariantByPillar] = useState<Record<string, string>>({});
  const [mediaBusyKey, setMediaBusyKey] = useState<string | null>(null);
  const [mediaErrorById, setMediaErrorById] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inGas = isRunningInGas();
  useGasAssetsReady();

  const [sheetSyncStatus, setSheetSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    inGas ? 'syncing' : 'idle'
  );
  const growthSheetReadyRef = useRef(false);
  const growthPushTimerRef = useRef<number | null>(null);
  const sheetSyncUrl = useMemo(() => {
    try {
      return localStorage.getItem('tdm_sheet_sync_url_v1') || '';
    } catch {
      return '';
    }
  }, []);

  useEffect(() => {
    const canSyncSheet = inGas || Boolean(sheetSyncUrl);
    if (!canSyncSheet) return;
    let cancelled = false;
    (async () => {
      try {
        setSheetSyncStatus('syncing');
        let remote: {updatedAt?: number; snapshot?: Partial<GrowthOsState> | null} | null = null;
        if (inGas) {
          remote = await callGas<{updatedAt?: number; snapshot?: Partial<GrowthOsState> | null}>(
            'getGrowthOsSnapshot'
          );
        } else if (sheetSyncUrl) {
          const sep = sheetSyncUrl.includes('?') ? '&' : '?';
          const resp = await fetch(
            `${sheetSyncUrl}${sep}action=getGrowthOsSnapshot&_t=${Date.now()}`
          );
          const json = (await resp.json()) as {
            ok?: boolean;
            data?: {updatedAt?: number; snapshot?: Partial<GrowthOsState> | null};
          };
          remote = json?.data || null;
        }
        if (cancelled) return;
        if (remote?.snapshot && remote.snapshot.profile && remote.snapshot.economics) {
          const merged = normalizeAndMergeGrowthState(remote.snapshot);
          setState(merged);
          if (merged.latestAiIce) setAiSuggestion(merged.latestAiIce);
          if (merged.latestActionPlaybook) {
            setActionPlaybook(merged.latestActionPlaybook);
            setPlaybookVisible(true);
          }
          if (merged.gasAiWebAppUrl) setGasAiUrlInput(merged.gasAiWebAppUrl);
        } else if (inGas) {
          await callGas('saveGrowthOsSnapshot', {
            updatedAt: Date.now(),
            snapshot: state,
          });
        }
        growthSheetReadyRef.current = true;
        setSheetSyncStatus('synced');
      } catch {
        if (!cancelled) {
          growthSheetReadyRef.current = true;
          setSheetSyncStatus('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run once on mount when running inside GAS or with linked Sheet URL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(GROWTH_OS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded
    }
    if (!growthSheetReadyRef.current) return;
    if (!inGas && !sheetSyncUrl) return;
    if (growthPushTimerRef.current) window.clearTimeout(growthPushTimerRef.current);
    growthPushTimerRef.current = window.setTimeout(async () => {
      try {
        setSheetSyncStatus('syncing');
        const payload = {updatedAt: Date.now(), snapshot: state};
        if (inGas) {
          await callGas('saveGrowthOsSnapshot', payload);
        } else if (sheetSyncUrl) {
          await fetch(sheetSyncUrl, {
            method: 'POST',
            headers: {'Content-Type': 'text/plain;charset=utf-8'},
            body: JSON.stringify({action: 'saveGrowthOsSnapshot', payload}),
          });
        }
        setSheetSyncStatus('synced');
      } catch {
        setSheetSyncStatus('error');
      }
    }, 900);
  }, [state, inGas, sheetSyncUrl]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const econ = useMemo(() => computeEconomics(state.economics), [state.economics]);

  // Sensitivity scenarios for Economics Module
  const sensitivityScenarios = useMemo(() => {
    const base = econ.monthlyNetProfit;
    const plusAov = computeEconomics({
      ...state.economics,
      aov: Math.round(state.economics.aov * 1.15),
    });
    const minusCac = computeEconomics({
      ...state.economics,
      cac: Math.round(state.economics.cac * 0.85),
    });
    const plusRepeat = computeEconomics({
      ...state.economics,
      monthlyOrders: Math.round(state.economics.monthlyOrders * 1.15),
      cac: Math.round(state.economics.cac * 0.88), // Returning buyers lower blended CAC
    });
    const minusReturn = computeEconomics({
      ...state.economics,
      returnRatePct: Math.max(0, state.economics.returnRatePct - 2.5),
    });

    return [
      {
        name: 'Tăng 15% Giá trị đơn (Upsell / Combo quà)',
        monthlyNet: plusAov.monthlyNetProfit,
        delta: plusAov.monthlyNetProfit - base,
        cm3: plusAov.cm3,
        note: 'Đòn bẩy nhanh nhất không cần thêm tiền quảng cáo.',
      },
      {
        name: 'Giảm 15% CAC (Thử nghiệm 5 Hook Creative mới)',
        monthlyNet: minusCac.monthlyNetProfit,
        delta: minusCac.monthlyNetProfit - base,
        cm3: minusCac.cm3,
        note: 'Tăng hiệu suất chuyển đổi từ cùng một ngân sách Ads.',
      },
      {
        name: 'Tăng +15% đơn từ khách cũ (Blended CAC -12%)',
        monthlyNet: plusRepeat.monthlyNetProfit,
        delta: plusRepeat.monthlyNetProfit - base,
        cm3: plusRepeat.cm3,
        note: 'Xây tài sản thương hiệu bền vững qua CRM & Unboxing.',
      },
      {
        name: 'Giảm 2.5% tỷ lệ hoàn/hủy (Xác nhận + Đóng gói chuẩn)',
        monthlyNet: minusReturn.monthlyNetProfit,
        delta: minusReturn.monthlyNetProfit - base,
        cm3: minusReturn.cm3,
        note: 'Cứu trực tiếp biên lợi nhuận ròng bị thất thoát.',
      },
    ].sort((a, b) => b.delta - a.delta);
  }, [state.economics, econ.monthlyNetProfit]);

  // Bottleneck diagnosis from 4 Pillars
  const bottleneckDiagnosis = useMemo(() => {
    const entries: {
      key: keyof GrowthOsState['pillars'];
      label: string;
      score: number;
      diagnosis: string;
      winAction: string;
      targetModule: GrowthModuleKey;
    }[] = [
      {
        key: 'acquisitionScore',
        label: 'Thu hút khách mới (Acquisition)',
        score: state.pillars.acquisitionScore,
        diagnosis:
          'Lưu lượng truy cập chất lượng hoặc độ nhận diện nội dung tự nhiên đang thiếu lực kéo ổn định.',
        winAction:
          'Áp dụng quy tắc 70-20-10: giữ 70% ngân sách cho kênh thắng, mở 20% seeding Micro-KOC và test 5 hook video 3 giây mới.',
        targetModule: 'omnichannel',
      },
      {
        key: 'conversionScore',
        label: 'Chuyển đổi trang bán (Conversion)',
        score: state.pillars.conversionScore,
        diagnosis:
          'Khách hàng vào xem sản phẩm nhưng thoát ra ở bước cân nhắc hoặc giỏ hàng vì chưa đủ niềm tin.',
        winAction:
          'Đưa ảnh thật khách hàng, cam kết đổi trả 1-1 và tùy chọn cá nhân hóa ngay trên vùng nhìn đầu tiên của trang sản phẩm.',
        targetModule: 'experiments',
      },
      {
        key: 'marginScore',
        label: 'Biên lợi nhuận & Giá trị đơn (AOV & Margin)',
        score: state.pillars.marginScore,
        diagnosis:
          'Chi phí Ads, phí sàn và hoàn hủy đang ăn mòn lợi nhuận mỗi đơn khiến doanh nghiệp khó tăng ngân sách.',
        winAction:
          'Đóng gói Combo nâng cấp hoặc phụ kiện kèm đơn để đẩy AOV tăng +15% và thiết lập trần ROAS hòa vốn bắt buộc.',
        targetModule: 'economics',
      },
      {
        key: 'retentionScore',
        label: 'Mua lại & Truyền miệng (Retention & Brand)',
        score: state.pillars.retentionScore,
        diagnosis:
          'Chi phí tìm khách mới ngày càng đắt trong khi khách đã mua chưa được chăm sóc để quay lại hoặc giới thiệu bạn bè.',
        winAction:
          'Thiết lập nghi thức mở hộp + thiệp QR bảo hành và kịch bản chăm sóc Ngày 0 - 3 - 14 - 45 để kéo khách cũ quay lại.',
        targetModule: 'retention',
      },
    ];
    const sorted = [...entries].sort((a, b) => a.score - b.score);
    return {
      weakest: sorted[0],
      strongest: sorted[sorted.length - 1],
      all: entries,
    };
  }, [state.pillars]);

  // Funnel calculations
  const funnelBreakdown = useMemo(() => {
    const f = state.funnel;
    const viewers = Math.round((f.monthlyVisitors * f.viewProductRatePct) / 100);
    const addToCart = Math.round((viewers * f.addToCartRatePct) / 100);
    const checkouts = Math.round((addToCart * f.checkoutRatePct) / 100);
    const paidOrders = Math.round((checkouts * f.paidOrderRatePct) / 100);
    const repeatBuyers = Math.round((paidOrders * f.repeat30DayRatePct) / 100);

    const steps = [
      {label: '1. Lưu lượng truy cập (Visitors)', count: f.monthlyVisitors, rateLabel: '100% đầu vào', pct: 100},
      {label: '2. Xem chi tiết sản phẩm', count: viewers, rateLabel: `${f.viewProductRatePct}% từ Traffic`, pct: f.viewProductRatePct},
      {label: '3. Thêm vào giỏ hàng', count: addToCart, rateLabel: `${f.addToCartRatePct}% từ Lượt xem`, pct: f.monthlyVisitors > 0 ? (addToCart / f.monthlyVisitors) * 100 : 0},
      {label: '4. Bắt đầu thanh toán', count: checkouts, rateLabel: `${f.checkoutRatePct}% từ Giỏ hàng`, pct: f.monthlyVisitors > 0 ? (checkouts / f.monthlyVisitors) * 100 : 0},
      {label: '5. Đơn hàng thành công', count: paidOrders, rateLabel: `${f.paidOrderRatePct}% hoàn tất`, pct: f.monthlyVisitors > 0 ? (paidOrders / f.monthlyVisitors) * 100 : 0},
      {label: '6. Khách quay lại / Giới thiệu', count: repeatBuyers, rateLabel: `${f.repeat30DayRatePct}% mua lại`, pct: f.monthlyVisitors > 0 ? (repeatBuyers / f.monthlyVisitors) * 100 : 0},
    ];

    const overallCr = f.monthlyVisitors > 0 ? (paidOrders / f.monthlyVisitors) * 100 : 0;
    const plus20PctOrders = Math.round(paidOrders * 0.2);
    const unlockedRevenue = plus20PctOrders * state.economics.aov;

    return {steps, paidOrders, overallCr, unlockedRevenue};
  }, [state.funnel, state.economics.aov]);

  const filteredExperiments = useMemo(() => {
    return [...state.experiments]
      .filter((exp) => (expStatusFilter === 'all' ? true : exp.status === expStatusFilter))
      .filter((exp) => (expStageFilter === 'all' ? true : exp.stage === expStageFilter))
      .filter((exp) => {
        if (!expSearch.trim()) return true;
        const q = expSearch.toLowerCase();
        return (
          exp.title.toLowerCase().includes(q) ||
          exp.hypothesis.toLowerCase().includes(q) ||
          exp.metricTarget.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.impact * b.confidence * b.ease - a.impact * a.confidence * a.ease);
  }, [state.experiments, expStatusFilter, expStageFilter, expSearch]);

  const totalChannelShare = useMemo(
    () => state.channels.reduce((sum, ch) => sum + Number(ch.sharePct || 0), 0),
    [state.channels]
  );

  const roadmapStats = useMemo(() => {
    const total = state.roadmap.length;
    const done = state.roadmap.filter((r) => r.done).length;
    return {total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0};
  }, [state.roadmap]);

  const updateProfile = <K extends keyof GrowthOsState['profile']>(
    field: K,
    value: GrowthOsState['profile'][K]
  ) => {
    setState((prev) => ({
      ...prev,
      profile: {...prev.profile, [field]: value},
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateEconomics = <K extends keyof GrowthOsState['economics']>(
    field: K,
    value: number
  ) => {
    setState((prev) => ({
      ...prev,
      economics: {...prev.economics, [field]: Number.isFinite(value) ? value : 0},
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddExperiment = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newExp.title.trim()) {
      showToast('Vui lòng nhập tên thử nghiệm.');
      return;
    }
    const created: GrowthExperiment = {
      ...newExp,
      id: `exp-${Date.now()}`,
      title: newExp.title.trim(),
      hypothesis: newExp.hypothesis.trim() || 'Kiểm chứng tác động lên tỷ lệ chuyển đổi và biên lợi nhuận.',
      metricTarget: newExp.metricTarget.trim() || 'Tăng +10% chỉ số mục tiêu',
    };
    setState((prev) => ({
      ...prev,
      experiments: [created, ...prev.experiments],
      updatedAt: new Date().toISOString(),
    }));
    setNewExp({
      title: '',
      stage: 'Acquisition',
      hypothesis: '',
      metricTarget: '',
      impact: 8,
      confidence: 7,
      ease: 8,
      status: 'backlog',
      owner: 'Growth Team',
      learningNote: '',
    });
    setShowExpForm(false);
    showToast('Đã thêm thử nghiệm mới vào ICE Backlog.');
  };

  const handleAddChannel = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newChannel.name.trim()) {
      showToast('Vui lòng nhập tên kênh marketing.');
      return;
    }
    setState((prev) => ({
      ...prev,
      channels: [...prev.channels, {...newChannel, id: `ch-${Date.now()}`, name: newChannel.name.trim()}],
      updatedAt: new Date().toISOString(),
    }));
    setNewChannel({
      name: '',
      bucket: '10_experiment',
      sharePct: 10,
      targetRoas: 3.0,
      targetCpa: 75000,
      primaryFormat: '',
      winPlay: '',
    });
    setShowChannelForm(false);
    showToast('Đã thêm kênh phân bổ mới.');
  };

  const handleAddContent = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newContent.title.trim()) {
      showToast('Vui lòng nhập chủ đề nội dung.');
      return;
    }
    const id = `cp-${Date.now()}`;
    const defaultImg = '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg';
    const defaultPrompt = `Commercial brand photography for ${state.profile.brandName}: ${newContent.title.trim()}, natural preserved moss terrarium lamp 3000K warm LED, luxury Midnight Navy giftbox, editorial studio lighting.`;
    const created: ContentPillarPlan = {
      ...newContent,
      id,
      title: newContent.title.trim(),
      postImageUrl: defaultImg,
      imagePrompt: defaultPrompt,
      postCaption: newContent.hookFormula || newContent.title.trim(),
      hashtags: '#thedaikymix #lumicube #quatangcanhanhoa',
      variants: [
        {
          id: `${id}-v1`,
          label: 'Bản 1 · Chính',
          imageUrl: defaultImg,
          imagePrompt: defaultPrompt,
          hook: newContent.hookFormula || newContent.title.trim(),
          caption: newContent.hookFormula || newContent.title.trim(),
          cta: newContent.cta || `Nhắn tin cho ${state.profile.brandName} để được tư vấn.`,
          hashtags: '#thedaikymix #lumicube #quatangcanhanhoa',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      contentPillars: [created, ...prev.contentPillars],
      updatedAt: new Date().toISOString(),
    }));
    setNewContent({
      pillar: 'Authority',
      title: '',
      hookFormula: '',
      channel: 'Facebook / Instagram',
      cta: '',
      weeklyCadence: 2,
    });
    setShowContentForm(false);
    showToast('Đã thêm góc nội dung vào ma trận thương hiệu.');
  };

  const handleAddTouchpoint = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newTouch.trigger.trim() || !newTouch.messageTemplate.trim()) {
      showToast('Vui lòng nhập điểm kích hoạt và mẫu tin nhắn.');
      return;
    }
    setState((prev) => ({
      ...prev,
      retentionTouches: [
        ...prev.retentionTouches,
        {...newTouch, id: `rt-${Date.now()}`},
      ],
      updatedAt: new Date().toISOString(),
    }));
    setNewTouch({
      dayOffset: 'Ngày 7',
      trigger: '',
      channel: 'Zalo OA',
      goal: '',
      messageTemplate: '',
      active: true,
    });
    setShowTouchForm(false);
    showToast('Đã thêm điểm chạm giữ chân khách hàng.');
  };

  const handleAddRoadmapTask = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newTaskTitle.trim()) return;
    const item: RoadmapTask = {
      id: `rm-${Date.now()}`,
      phase: newTaskPhase,
      title: newTaskTitle.trim(),
      impactArea: newTaskArea.trim() || 'Tăng trưởng',
      dueWeek: newTaskWeek.trim() || 'Tuần này',
      done: false,
    };
    setState((prev) => ({
      ...prev,
      roadmap: [...prev.roadmap, item],
      updatedAt: new Date().toISOString(),
    }));
    setNewTaskTitle('');
    showToast('Đã thêm đầu việc vào lộ trình 90 ngày.');
  };

  const exportMarkdownBrief = () => {
    const md = [
      `# KẾ HOẠCH TĂNG TRƯỞNG & THƯƠNG HIỆU — ${state.profile.brandName}`,
      `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`,
      '',
      `## 1. Định vị Thương hiệu & Đòn bẩy WIN`,
      `- Ngành hàng: ${state.profile.industry}`,
      `- Sản phẩm chủ lực: ${state.profile.flagshipOffer}`,
      `- Khách hàng mục tiêu: ${state.profile.targetAudience}`,
      `- Chỉ số Bắc Đẩu (North Star): ${state.profile.northStarMetric}`,
      `- Lời hứa thương hiệu: ${state.profile.corePromise}`,
      `- Điểm khác biệt khó sao chép: ${state.profile.differentiator}`,
      `- Nghi thức thương hiệu (Unboxing/Aftercare): ${state.profile.signatureRitual}`,
      `- Điểm nghẽn ưu tiên xử lý ngay: **${bottleneckDiagnosis.weakest.label} (${bottleneckDiagnosis.weakest.score}/10)** -> ${bottleneckDiagnosis.weakest.winAction}`,
      '',
      `## 1b. So sánh Cạnh tranh Trực tiếp`,
      ...state.competitorBenchmarks.map(
        (c) =>
          `- **${c.name}**: Giá ${c.priceRangeLabel} (TB ${formatVnd(c.avgPriceVnd)}) · Đóng gói: ${c.packagingSpec} (${c.packagingScore}/10) · Bảo hành: ${c.warrantyPolicy} (${c.warrantyScore}/10) · Chiến thuật: ${c.winCounterMove}`
      ),
      '',
      `## 2. Unit Economics & Mục tiêu Lợi nhuận`,
      `- AOV (Giá trị đơn TB): ${formatVnd(state.economics.aov)}`,
      `- Biên đóng góp trước Ads (CM2): ${formatVnd(econ.cm2)} (${econ.cm2Pct.toFixed(1)}%)`,
      `- Lợi nhuận ròng trên đơn sau CAC (CM3): ${formatVnd(econ.cm3)} (${econ.cm3Pct.toFixed(1)}%)`,
      `- ROAS hòa vốn bắt buộc: ${econ.breakEvenRoas.toFixed(2)}x | ROAS mục tiêu an toàn: ${econ.safeTargetRoas.toFixed(2)}x`,
      `- Tỷ lệ LTV / CAC: ${econ.ltvCacRatio.toFixed(2)}x`,
      `- Lợi nhuận ròng tháng dự kiến (${state.economics.monthlyOrders} đơn): ${formatVnd(econ.monthlyNetProfit)}`,
      '',
      `## 3. Top Thử nghiệm ICE Ưu tiên`,
      ...filteredExperiments.slice(0, 6).map((ex, i) => {
        const ice = ex.impact * ex.confidence * ex.ease;
        return `${i + 1}. [ICE ${ice}] (${ex.stage}) ${ex.title} — Mục tiêu: ${ex.metricTarget} (${EXPERIMENT_STATUS_META[ex.status].label})`;
      }),
      '',
      `## 4. Phân bổ Ngân sách Marketing (${formatVnd(state.monthlyMarketingBudget)}/tháng)`,
      ...state.channels.map(
        (ch) =>
          `- ${ch.name} (${ch.sharePct}% = ${formatVnd((state.monthlyMarketingBudget * ch.sharePct) / 100)}): Target ROAS ${ch.targetRoas}x · CPA trần ${formatVnd(ch.targetCpa)} · ${ch.winPlay}`
      ),
      '',
      `## 4b. Ma trận 4 Trụ cột Nội dung (${state.contentPillars.length} góc bài)`,
      ...state.contentPillars.map(
        (cp) => `- [${PILLAR_LABEL[cp.pillar]}] ${cp.title} (${cp.variants?.length || 1} biến thể ảnh/caption)`
      ),
      '',
      `## 5a. Đánh giá Điểm chạm Retention hiện tại`,
      ...state.retentionAudit.map(
        (au) => `- [${au.status.toUpperCase()}] ${au.touchpointName}: ${au.evaluation} -> Hành động: ${au.fixAction}`
      ),
      '',
      `## 5b. 3 Kịch bản Chăm sóc Khách hàng Chuyên sâu (Zalo / Email)`,
      ...state.retentionScripts.flatMap((sc) => [
        `### ${sc.title} (${sc.triggerTiming} · ${sc.channel})`,
        `- Mục tiêu: ${sc.objective}`,
        `- Tin mẫu:\n${sc.messageTemplate}`,
        `- CTA: ${sc.cta}`,
        `- Chỉ số đo lường: ${sc.metrics.join(', ')}`,
        '',
      ]),
      `## 5c. Lộ trình Thực thi 90 Ngày (${roadmapStats.done}/${roadmapStats.total} hoàn thành)`,
      ...state.roadmap.map((t) => `- [${t.done ? 'x' : ' '}] (${t.dueWeek} · ${t.impactArea}) ${t.title}`),
    ].join('\n');

    const blob = new Blob([md], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `growth-strategy-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất bản kế hoạch chiến lược (.md).');
  };

  const exportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brand-growth-os-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải file sao lưu cấu hình JSON.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as Partial<GrowthOsState>;
        if (!parsed.profile || !parsed.economics) {
          showToast('File JSON không đúng định dạng Brand & Growth OS.');
          return;
        }
        setState({...normalizeAndMergeGrowthState(parsed), updatedAt: new Date().toISOString()});
        showToast('Đã khôi phục toàn bộ dữ liệu chiến lược từ file JSON.');
      } catch {
        showToast('Không thể đọc file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      showToast(`Đã sao chép ${label}.`);
    });
  };

  const GAS_DOPOST_AI_CODE = `// =========================================================================
// BRAND-GROWTH OS · GOOGLE APPS SCRIPT doPost(e) AI ENDPOINT (GEMINI API)
// Hướng dẫn:
// 1. Vào script.google.com -> Dự án mới -> Dán toàn bộ code dưới đây.
// 2. Vào Cài đặt dự án (Bánh răng) -> Script Properties -> Thêm dòng:
//    Tên thuộc tính: GEMINI_API_KEY   |   Giá trị: [API KEY GEMINI CỦA BẠN]
// 3. Nhấn Triển khai (Deploy) -> Tùy chọn triển khai mới -> Ứng dụng web:
//    - Thực thi dưới danh nghĩa: Tôi (Me)
//    - Người có quyền truy cập: Bất kỳ ai (Anyone)
// 4. Dán URL kết thúc bằng /exec vào ô [DÁN_URL_WEB_APP] trên Brand-Growth OS.
// =========================================================================

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || 'suggest_ice';
    var payload = body.payload || body;

    var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
    if (!apiKey) {
      return jsonOut_({
        ok: false,
        error: 'Chưa cấu hình GEMINI_API_KEY trong Script Properties của Apps Script.'
      });
    }

    if (action === 'action_playbook' || action === 'aiGenerateBottleneckPlaybook') {
      var playbook = callGeminiForJson_(apiKey, buildPlaybookPrompt_(payload));
      playbook.generatedAt = new Date().toISOString();
      return jsonOut_({ ok: true, playbook: playbook, data: { ok: true, playbook: playbook } });
    }

    var suggestion = callGeminiForJson_(apiKey, buildIcePrompt_(payload));
    suggestion.generatedAt = new Date().toISOString();
    return jsonOut_({ ok: true, suggestion: suggestion, data: { ok: true, suggestion: suggestion } });
  } catch (err) {
    return jsonOut_({
      ok: false,
      error: 'Lỗi xử lý trên Apps Script: ' + (err && err.message ? err.message : String(err))
    });
  }
}

function callGeminiForJson_(apiKey, promptText) {
  var model = 'gemini-2.5-flash';
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey);
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.35 }
    })
  });
  var status = res.getResponseCode();
  var parsed = JSON.parse(res.getContentText() || '{}');
  if (status < 200 || status >= 300) {
    throw new Error((parsed.error && parsed.error.message) || ('Gemini HTTP ' + status));
  }
  var txt = parsed.candidates[0].content.parts[0].text;
  return JSON.parse(txt);
}

function buildIcePrompt_(p) {
  return 'Ban la Giam doc Tang truong cua The Daiky Mix. Hay tra ve DUY NHAT 1 JSON theo cau truc: '
    + '{"title":"...","stage":"Acquisition|Activation|Revenue|Retention|Referral","hypothesis":"...","metricTarget":"...","impact":1..10,"confidence":1..10,"ease":1..10,"actionSteps":["b1","b2","b3"]}. '
    + 'Du lieu hien tai: ' + JSON.stringify(p);
}

function buildPlaybookPrompt_(p) {
  return 'Ban la Giam doc Tang truong cua The Daiky Mix. Hay tra ve DUY NHAT 1 JSON xu ly diem nghen theo cau truc: '
    + '{"title":"...","bottleneckLabel":"...","targetModule":"compass|economics|experiments|omnichannel|retention","rootDiagnosis":"...","executionChecklist":["viec 1","viec 2","viec 3"],"quickWinScript":"...","kpiWatch":"..."}. '
    + 'Du lieu diem nghen & kinh doanh: ' + JSON.stringify(p);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}`;

  const saveGasAiUrl = (nextUrl: string) => {
    const trimmed = nextUrl.trim();
    setGasAiUrlInput(trimmed);
    try {
      localStorage.setItem('tdm_growth_ai_gas_url_v1', trimmed);
    } catch {
      // Ignore storage error
    }
    setState((prev) => ({
      ...prev,
      gasAiWebAppUrl: trimmed,
      updatedAt: new Date().toISOString(),
    }));
  };

  const callGrowthAiEndpoint = async <T extends Record<string, unknown>>(
    mode: 'suggest_ice' | 'action_playbook',
    payload: Record<string, unknown>
  ): Promise<T> => {
    const configuredUrl = (gasAiUrlInput || state.gasAiWebAppUrl || '').trim();
    const isValidPlaceholder =
      !configuredUrl || configuredUrl === '[DÁN_URL_WEB_APP]';

    if (!isValidPlaceholder) {
      if (!/^https:\/\/script\.google\.com\/macros\//i.test(configuredUrl) && !/^https?:\/\//i.test(configuredUrl)) {
        throw new Error('URL Web App Apps Script không hợp lệ. Hãy dán đúng đường dẫn https://script.google.com/macros/s/.../exec.');
      }
      if (/\/dev(\?|$)/i.test(configuredUrl)) {
        throw new Error('URL đang là bản /dev (chỉ chạy khi bạn tự mở). Hãy triển khai lại và copy link kết thúc bằng /exec.');
      }
      let resp: Response;
      try {
        resp = await fetch(configuredUrl, {
          method: 'POST',
          headers: {'Content-Type': 'text/plain;charset=utf-8'},
          body: JSON.stringify({action: mode, payload}),
        });
      } catch {
        throw new Error(
          'Không kết nối được tới Apps Script Web App. Kiểm tra mạng hoặc đảm bảo đã Deploy với quyền truy cập "Bất kỳ ai (Anyone)".'
        );
      }
      const rawText = await resp.text();
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        throw new Error(
          'Apps Script trả về HTML/văn bản thay vì JSON. Kiểm tra quyền Deploy (Anyone) và hàm doPost(e).'
        );
      }
      const inner = (parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed) as T & {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || inner.ok === false || parsed.ok === false) {
        throw new Error(
          String(inner.error || parsed.error || 'Apps Script báo lỗi khi gọi Gemini API.')
        );
      }
      return inner;
    }

    if (inGas) {
      const fnName =
        mode === 'suggest_ice' ? 'aiSuggestGrowthIce' : 'aiGenerateBottleneckPlaybook';
      const gasRes = await callGas<T & {ok?: boolean; error?: string}>(fnName, payload);
      if (gasRes?.ok === false) {
        throw new Error(gasRes.error || 'Lỗi chạy Gemini API trên Google Apps Script.');
      }
      return gasRes;
    }

    const endpoint =
      mode === 'suggest_ice' ? '/api/growth/suggest-ice' : '/api/growth/action-playbook';
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    const json = (await resp.json()) as T & {ok?: boolean; error?: string};
    if (!resp.ok || json.ok === false) {
      throw new Error(json.error || 'Không thể kết nối dịch vụ AI lúc này.');
    }
    return json;
  };

  const buildAiPayload = () => ({
    profile: state.profile,
    pillars: state.pillars,
    weakestPillar: {
      key: bottleneckDiagnosis.weakest.key,
      label: bottleneckDiagnosis.weakest.label,
      score: bottleneckDiagnosis.weakest.score,
      targetModule: bottleneckDiagnosis.weakest.targetModule,
    },
    economics: state.economics,
    computedEcon: {
      cm2: econ.cm2,
      cm3: econ.cm3,
      breakEvenRoas: econ.breakEvenRoas,
      ltvCacRatio: econ.ltvCacRatio,
      monthlyNetProfit: econ.monthlyNetProfit,
    },
    experiments: state.experiments.map((ex) => ({
      title: ex.title,
      stage: ex.stage,
      status: ex.status,
      metricTarget: ex.metricTarget,
      learningNote: ex.learningNote,
    })),
  });

  const handleRequestAiIce = async () => {
    setAiSuggestLoading(true);
    setAiSuggestError(null);
    const payload = buildAiPayload();
    try {
      const json = await callGrowthAiEndpoint<{
        suggestion?: AiIceSuggestion;
        error?: string;
      }>('suggest_ice', payload);
      if (!json?.suggestion) {
        throw new Error(json?.error || 'Không nhận được đề xuất thử nghiệm ICE từ AI.');
      }
      const enriched: AiIceSuggestion = {
        ...json.suggestion,
        generatedAt: json.suggestion.generatedAt || new Date().toISOString(),
      };
      setAiSuggestion(enriched);
      setState((prev) => ({
        ...prev,
        latestAiIce: enriched,
        updatedAt: new Date().toISOString(),
      }));
      showToast('AI đã phân tích xong và lưu đề xuất ICE gần nhất.');
    } catch (err) {
      setAiSuggestError(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI.');
    } finally {
      setAiSuggestLoading(false);
    }
  };

  const handleRequestActionPlaybook = async () => {
    setPlaybookVisible(true);
    setPlaybookLoading(true);
    setPlaybookError(null);
    const payload = buildAiPayload();
    try {
      const json = await callGrowthAiEndpoint<{
        playbook?: AiActionPlaybook;
        error?: string;
      }>('action_playbook', payload);
      if (!json?.playbook) {
        throw new Error(json?.error || 'Không nhận được kịch bản xử lý điểm nghẽn từ AI.');
      }
      const rawPlaybook = json.playbook as AiActionPlaybook & {
        pillarLabel?: string;
        checklist?: string[];
        kpiToWatch?: string;
      };
      const configuredUrl = (gasAiUrlInput || state.gasAiWebAppUrl || '').trim();
      const usedCustomGas = Boolean(configuredUrl && configuredUrl !== '[DÁN_URL_WEB_APP]');
      const enriched: AiActionPlaybook = {
        title: rawPlaybook.title || `Kế hoạch xử lý ${bottleneckDiagnosis.weakest.label}`,
        targetModule: rawPlaybook.targetModule || bottleneckDiagnosis.weakest.targetModule,
        bottleneckLabel:
          rawPlaybook.bottleneckLabel || rawPlaybook.pillarLabel || bottleneckDiagnosis.weakest.label,
        rootDiagnosis: rawPlaybook.rootDiagnosis || '',
        executionChecklist: Array.isArray(rawPlaybook.executionChecklist)
          ? rawPlaybook.executionChecklist
          : Array.isArray(rawPlaybook.checklist)
            ? rawPlaybook.checklist
            : [],
        quickWinScript: rawPlaybook.quickWinScript || '',
        kpiWatch: rawPlaybook.kpiWatch || rawPlaybook.kpiToWatch || '',
        generatedAt: rawPlaybook.generatedAt || new Date().toISOString(),
        sourceMode: usedCustomGas ? 'gas_dopost' : inGas ? 'gas_internal' : 'express',
      };
      setActionPlaybook(enriched);
      setState((prev) => ({
        ...prev,
        latestActionPlaybook: enriched,
        updatedAt: new Date().toISOString(),
      }));
      showToast('Đã tạo & lưu kịch bản AI xử lý điểm nghẽn.');
    } catch (err) {
      setPlaybookError(err instanceof Error ? err.message : 'Lỗi kết nối API xử lý điểm nghẽn.');
    } finally {
      setPlaybookLoading(false);
    }
  };

  const handleOpenBottleneckTool = () => {
    setActiveModule(bottleneckDiagnosis.weakest.targetModule);
    void handleRequestActionPlaybook();
  };

  const handleApplyAiSuggestion = () => {
    if (!aiSuggestion) return;
    const created: GrowthExperiment = {
      id: `exp-ai-${Date.now()}`,
      title: aiSuggestion.title,
      stage: aiSuggestion.stage,
      hypothesis: aiSuggestion.hypothesis,
      metricTarget: aiSuggestion.metricTarget,
      impact: aiSuggestion.impact,
      confidence: aiSuggestion.confidence,
      ease: aiSuggestion.ease,
      status: 'running',
      owner: 'AI Recommended · Growth',
      learningNote: aiSuggestion.actionSteps.join(' | '),
    };
    setState((prev) => ({
      ...prev,
      experiments: [created, ...prev.experiments],
      updatedAt: new Date().toISOString(),
    }));
    showToast('Đã đưa thử nghiệm ICE vào tab Thử nghiệm & chuyển sang Đang chạy.');
  };

  const handleGeneratePillarImage = async (
    cp: ContentPillarPlan,
    activeVariant?: ContentPostVariant
  ) => {
    const busyKey = `img:${cp.id}`;
    setMediaBusyKey(busyKey);
    setMediaErrorById((prev) => ({...prev, [cp.id]: ''}));
    try {
      const prompt =
        activeVariant?.imagePrompt ||
        cp.imagePrompt ||
        `Commercial brand marketing photography for ${state.profile.brandName} (${state.profile.flagshipOffer}). Concept: ${cp.title}. Mood: ${cp.hookFormula}. Authentic natural textures, warm 3000K lighting, crisp luxury craft aesthetic, no text overlays.`;
      const aspectRatio =
        cp.pillar === 'Storytelling' ? '3:4' : cp.pillar === 'DirectOffer' ? '1:1' : '4:3';
      let json: {imageDataUrl?: string; error?: string};
      if (inGas) {
        json = await callGas<{imageDataUrl?: string; error?: string}>('aiGenerateImage', {
          prompt,
          aspectRatio,
        });
      } else {
        const resp = await fetch('/api/ai/generate-image', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({prompt, aspectRatio}),
        });
        json = (await resp.json()) as {imageDataUrl?: string; error?: string};
        if (!resp.ok) {
          throw new Error(json.error || 'Không tạo được ảnh AI.');
        }
      }
      if (!json?.imageDataUrl) {
        throw new Error(json?.error || 'Không tạo được ảnh AI.');
      }
      const nextImg = json.imageDataUrl;
      setState((prev) => ({
        ...prev,
        contentPillars: prev.contentPillars.map((item) => {
          if (item.id !== cp.id) return item;
          if (activeVariant && Array.isArray(item.variants) && item.variants.length > 0) {
            const nextVariants = item.variants.map((v) =>
              v.id === activeVariant.id ? {...v, imageUrl: nextImg} : v
            );
            return {
              ...item,
              postImageUrl: activeVariant.id === item.variants[0]?.id ? nextImg : item.postImageUrl,
              variants: nextVariants,
            };
          }
          return {...item, postImageUrl: nextImg};
        }),
      }));
      showToast(
        `Đã tạo ảnh marketing AI mới cho "${cp.title}"${activeVariant ? ` (${activeVariant.label})` : ''}.`
      );
    } catch (err) {
      setMediaErrorById((prev) => ({
        ...prev,
        [cp.id]: err instanceof Error ? err.message : 'Lỗi tạo ảnh AI.',
      }));
    } finally {
      setMediaBusyKey(null);
    }
  };

  const activeMeta = MODULE_META.find((m) => m.key === activeModule)!;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex font-['DM_Sans',sans-serif]">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar (260px Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[264px] bg-[#0F172A] text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-slate-800/90 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
              Brand & Growth OS
            </h1>
            <p className="text-xs text-slate-400 truncate mt-0.5">{state.profile.brandName}</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Đóng menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Điều hướng chính">
          {MODULE_META.map((mod) => {
            const Icon = mod.icon;
            const active = activeModule === mod.key;
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => {
                  setActiveModule(mod.key);
                  setMobileNavOpen(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-3 ${
                  active
                    ? 'bg-teal-600/15 text-white border border-teal-500/30'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-teal-400' : 'text-slate-400'}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold leading-snug whitespace-nowrap truncate">
                    {mod.index}. {mod.label}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{mod.shortDesc}</div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/90 space-y-2.5">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Tiến độ Lộ trình 90 ngày</span>
              <span className="font-mono tabular-nums text-slate-200 font-semibold">
                {roadmapStats.done}/{roadmapStats.total} ({roadmapStats.pct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-200"
                style={{width: `${roadmapStats.pct}%`}}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <a
              href={getStudioPageUrl()}
              target={inGas ? '_top' : undefined}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px] font-medium text-slate-200 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Compass className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">Trung tâm Dự án & Studio</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
            <a
              href={getShopPageUrl()}
              target={inGas ? '_top' : undefined}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px] font-medium text-slate-200 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">SMART SHOP (Quản lý)</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
            <a
              href={getStorefrontPageUrl()}
              target={inGas ? '_top' : undefined}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px] font-medium text-slate-200 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Store className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">Website Storefront</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
            <a
              href={getAiWorkforcePageUrl()}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-[11px] font-medium text-slate-200 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Bot className="w-3.5 h-3.5 text-[#C8A24A] shrink-0" />
                <span className="truncate">AI Workforce (Điều phối)</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
            </a>
          </div>

          <div className="text-[11px] text-slate-400 leading-relaxed">
            {inGas || sheetSyncUrl
              ? sheetSyncStatus === 'syncing'
                ? 'Đang đồng bộ dữ liệu lên Sheet GrowthOs...'
                : sheetSyncStatus === 'error'
                  ? 'Lỗi đồng bộ Sheet GrowthOs (đang lưu cục bộ).'
                  : 'Đã bật đồng bộ tự động qua Sheet GrowthOs.'
              : 'Dữ liệu tự lưu cục bộ trên trình duyệt (hoặc Xuất JSON sao lưu).'}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, max 2 single-line action buttons on right */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Mở menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap hidden sm:inline">
                Brand & Growth OS
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-['Plus_Jakarta_Sans',sans-serif] font-semibold text-slate-900 truncate">
                {activeMeta.index}. {activeMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportJson}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Nhập JSON</span>
            </button>
            <button
              type="button"
              onClick={exportJsonBackup}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sao lưu JSON</span>
            </button>
            <button
              type="button"
              onClick={exportMarkdownBrief}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Xuất Kế hoạch .MD</span>
            </button>
          </div>
        </header>

        {/* Inline Toast Banner */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#0F172A] text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-700 flex items-center gap-2.5">
            <Check className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1280px] w-full mx-auto space-y-6">
          {/* Top KPI Strip (Always Grounded in Real User Numbers) */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Lợi nhuận ròng / đơn (CM3)</div>
              <div
                className={`mt-1.5 font-mono tabular-nums text-xl font-bold ${
                  econ.cm3 >= 0 ? 'text-slate-900' : 'text-rose-700'
                }`}
              >
                {formatVnd(econ.cm3)}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Biên ròng {econ.cm3Pct.toFixed(1)}% · CM2 {econ.cm2Pct.toFixed(1)}%
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">ROAS Hòa vốn / Mục tiêu</div>
              <div className="mt-1.5 font-mono tabular-nums text-xl font-bold text-slate-900">
                {econ.breakEvenRoas.toFixed(2)}x / {econ.safeTargetRoas.toFixed(2)}x
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {econ.breakEvenRoas <= 2.5
                  ? 'Dư địa chạy Ads tốt'
                  : 'Cần tăng AOV hoặc giảm phí'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Sức khỏe LTV : CAC</div>
              <div
                className={`mt-1.5 font-mono tabular-nums text-xl font-bold ${
                  econ.ltvCacRatio >= 3
                    ? 'text-emerald-700'
                    : econ.ltvCacRatio >= 1.8
                      ? 'text-amber-700'
                      : 'text-rose-700'
                }`}
              >
                {econ.ltvCacRatio.toFixed(2)}x
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {econ.ltvCacRatio >= 3
                  ? 'Đạt chuẩn Scale mạnh (>= 3.0x)'
                  : econ.ltvCacRatio >= 1.8
                    ? 'Khả thi · Cần tăng mua lại'
                    : 'Rủi ro lỗ Ads · Tối ưu gấp'}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Lợi nhuận ròng tháng dự kiến</div>
              <div
                className={`mt-1.5 font-mono tabular-nums text-xl font-bold ${
                  econ.monthlyNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatCompactVnd(econ.monthlyNetProfit)}
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                Doanh thu {formatCompactVnd(econ.monthlyGrossRevenue)} · {state.economics.monthlyOrders} đơn
              </div>
            </div>
          </section>

          {/* AI Action Playbook Drawer/Panel (persisted across reloads, triggered by "Mở công cụ xử lý") */}
          {playbookVisible && (playbookLoading || playbookError || actionPlaybook) && (
            <section className="bg-[#0F172A] text-white rounded-xl p-5 border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-sm font-bold text-white truncate">
                      Công cụ AI Xử lý Điểm nghẽn · {actionPlaybook?.bottleneckLabel || bottleneckDiagnosis.weakest.label}
                    </h3>
                    {actionPlaybook?.generatedAt && (
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                        Lưu gần nhất: {new Date(actionPlaybook.generatedAt).toLocaleString('vi-VN')}
                        {gasAiUrlInput.trim() && gasAiUrlInput.trim() !== '[DÁN_URL_WEB_APP]'
                          ? ' · Nguồn: Apps Script Web App'
                          : inGas
                            ? ' · Nguồn: Google Apps Script'
                            : ' · Nguồn: Hệ thống API'}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRequestActionPlaybook}
                    disabled={playbookLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-500 text-slate-950 rounded-lg hover:bg-teal-400 disabled:opacity-60 whitespace-nowrap"
                  >
                    {playbookLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{playbookLoading ? 'Đang tạo kịch bản...' : 'Phân tích lại AI'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaybookVisible(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    aria-label="Thu gọn bảng xử lý AI"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {playbookLoading && (
                <div className="flex items-center gap-2.5 text-xs text-teal-200 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-400 shrink-0" />
                  <span>
                    Đang gọi Gemini API để lập checklist xử lý trực tiếp cho nút thắt{' '}
                    <strong>{bottleneckDiagnosis.weakest.label}</strong>...
                  </span>
                </div>
              )}

              {playbookError && (
                <div className="p-3.5 rounded-lg bg-rose-950/80 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-rose-200 leading-relaxed">{playbookError}</div>
                  <button
                    type="button"
                    onClick={handleRequestActionPlaybook}
                    disabled={playbookLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 rounded-lg hover:bg-rose-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Thử lại</span>
                  </button>
                </div>
              )}

              {actionPlaybook && !playbookLoading && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 space-y-2.5">
                    <div className="text-xs font-semibold text-teal-300">
                      {actionPlaybook.title}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {actionPlaybook.rootDiagnosis}
                    </p>
                    <div className="space-y-1.5 pt-1">
                      {actionPlaybook.executionChecklist.map((step, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2 text-xs text-slate-100 bg-slate-800/80 px-3 py-2 rounded-lg border border-slate-700/70"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="lg:col-span-5 bg-slate-800/70 border border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-teal-300">
                          Kịch bản Thực thi Nhanh (Copy dùng ngay)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(actionPlaybook.quickWinScript, 'kịch bản xử lý AI')}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-200 hover:text-white"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Sao chép</span>
                        </button>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                        {actionPlaybook.quickWinScript}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-slate-700 text-[11px] text-amber-300 font-medium">
                      KPI theo dõi sau 7 ngày: {actionPlaybook.kpiWatch}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* MODULE 1: GROWTH COMPASS & BRAND ARCHITECTURE */}
          {activeModule === 'compass' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold tracking-tight text-slate-900">
                    La bàn Chiến lược & Chẩn đoán Điểm nghẽn WIN
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                    Chấm điểm 4 trụ cột tăng trưởng để tìm đúng điểm nghẽn làm rò rỉ tiền, sau đó khóa chặt bản sắc thương hiệu khó bị sao chép.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Khôi phục khung mẫu</span>
                </button>
              </div>

              {/* Bottleneck Diagnostic + Priority Action */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      01. Chấm điểm 4 Trụ cột Kinh doanh & Marketing (Thang 1–10)
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Kéo thanh trượt theo thực tế hiện tại của doanh nghiệp bạn để hệ thống chỉ ra nút thắt cần ưu tiên gỡ đầu tiên.
                    </p>

                    <div className="mt-5 space-y-4">
                      {bottleneckDiagnosis.all.map((item) => {
                        const isWeakest = item.key === bottleneckDiagnosis.weakest.key;
                        return (
                          <div key={item.key} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium text-slate-800">
                                {item.label}
                                {isWeakest && (
                                  <span className="ml-2 text-xs font-semibold text-rose-700">
                                    · Điểm nghẽn ưu tiên
                                  </span>
                                )}
                              </span>
                              <span className="font-mono tabular-nums font-bold text-slate-900">
                                {item.score}/10
                              </span>
                            </div>
                            <input
                              type="range"
                              min={1}
                              max={10}
                              value={item.score}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  pillars: {
                                    ...prev.pillars,
                                    [item.key]: Number(e.target.value),
                                  },
                                  updatedAt: new Date().toISOString(),
                                }))
                              }
                              className="w-full accent-[#0F172A] cursor-pointer"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#0F172A] text-white rounded-xl p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-medium text-teal-300">
                        Đề xuất Trọng tâm Để Thắng (Bottleneck Focus)
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestAiIce}
                        disabled={aiSuggestLoading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-slate-900 rounded-lg hover:bg-teal-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                      >
                        {aiSuggestLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                        )}
                        <span>{aiSuggestLoading ? 'Đang phân tích...' : 'AI Gợi ý hành động'}</span>
                      </button>
                    </div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-xl font-bold leading-snug text-white">
                      Ưu tiên gỡ nghẽn: {bottleneckDiagnosis.weakest.label}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {bottleneckDiagnosis.weakest.diagnosis}
                    </p>
                    <div className="pt-3 border-t border-slate-800">
                      <div className="text-xs font-semibold text-slate-200 mb-1.5">
                        Hành động đòn bẩy cao nhất ngay tuần này
                      </div>
                      <p className="text-sm text-teal-100 leading-relaxed">
                        {bottleneckDiagnosis.weakest.winAction}
                      </p>
                    </div>

                    {aiSuggestError && (
                      <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <span className="text-xs text-rose-200 leading-relaxed">{aiSuggestError}</span>
                        <button
                          type="button"
                          onClick={handleRequestAiIce}
                          disabled={aiSuggestLoading}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-white text-slate-900 rounded-md hover:bg-rose-50 whitespace-nowrap shrink-0"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Thử lại</span>
                        </button>
                      </div>
                    )}

                    {aiSuggestion && (
                      <div className="p-4 rounded-xl bg-slate-800/90 border border-teal-500/40 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-teal-300">
                            Đề xuất Thử nghiệm ICE từ AI · {aiSuggestion.stage}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-white">
                            ICE {aiSuggestion.impact * aiSuggestion.confidence * aiSuggestion.ease}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white">{aiSuggestion.title}</div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {aiSuggestion.hypothesis}
                        </p>
                        <div className="text-xs text-teal-200 font-medium">
                          Mục tiêu: {aiSuggestion.metricTarget}
                        </div>
                        {aiSuggestion.actionSteps.length > 0 && (
                          <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                            {aiSuggestion.actionSteps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ul>
                        )}
                        <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-400 font-mono">
                            {aiSuggestion.generatedAt
                              ? `Lưu lúc ${new Date(aiSuggestion.generatedAt).toLocaleString('vi-VN')}`
                              : 'Kết quả AI gần nhất'}
                          </span>
                          <button
                            type="button"
                            onClick={handleApplyAiSuggestion}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-500 text-slate-950 rounded-lg hover:bg-teal-400 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Đưa vào Thử nghiệm ICE</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Configurable Google Apps Script Web App URL + doPost Template Link */}
                    <div className="pt-3 border-t border-slate-800/80 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <label
                          htmlFor="gas-ai-url-input"
                          className="inline-flex items-center gap-1 text-slate-300 font-medium"
                        >
                          <Link2 className="w-3 h-3 text-teal-400" />
                          <span>URL Apps Script Web App (`doPost` AI)</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowGasScriptModal(true)}
                          className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200 font-semibold whitespace-nowrap"
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Xem code doPost</span>
                        </button>
                      </div>
                      <input
                        id="gas-ai-url-input"
                        type="url"
                        value={gasAiUrlInput}
                        onChange={(e) => saveGasAiUrl(e.target.value)}
                        placeholder="[DÁN_URL_WEB_APP] https://script.google.com/macros/s/.../exec"
                        className="w-full px-3 py-1.5 text-[11px] font-mono bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <div className="text-xs text-slate-400">
                      Điểm mạnh nhất: {bottleneckDiagnosis.strongest.label} ({bottleneckDiagnosis.strongest.score}/10)
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenBottleneckTool}
                      disabled={playbookLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-500 text-slate-950 rounded-lg hover:bg-teal-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                    >
                      {playbookLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5" />
                      )}
                      <span>{playbookLoading ? 'Đang mở & tạo...' : 'Mở công cụ xử lý'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Brand Equity & Positioning Architecture */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      02. Kiến trúc Thương hiệu Lớn mạnh (Brand Moat & Positioning)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cạnh tranh bằng giá sẽ luôn thua người có vốn lớn hơn. Thương hiệu thắng nhờ định vị rõ ràng và nghi thức trải nghiệm không thể sao chép.
                    </p>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Tự động lưu khi chỉnh sửa
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Tên Thương hiệu / Dự án mới
                    </label>
                    <input
                      type="text"
                      value={state.profile.brandName}
                      onChange={(e) => updateProfile('brandName', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Ngành hàng & Phân khúc
                    </label>
                    <input
                      type="text"
                      value={state.profile.industry}
                      onChange={(e) => updateProfile('industry', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Sản phẩm / Giải pháp chủ lực (Hero Offer)
                    </label>
                    <input
                      type="text"
                      value={state.profile.flagshipOffer}
                      onChange={(e) => updateProfile('flagshipOffer', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Chỉ số Bắc Đẩu (North Star Metric)
                    </label>
                    <input
                      type="text"
                      value={state.profile.northStarMetric}
                      onChange={(e) => updateProfile('northStarMetric', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Chân dung Khách hàng Mục tiêu (Ai sẵn sàng trả giá cao nhất?)
                    </label>
                    <input
                      type="text"
                      value={state.profile.targetAudience}
                      onChange={(e) => updateProfile('targetAudience', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Lời hứa Thương hiệu (Brand Promise)
                    </label>
                    <textarea
                      rows={3}
                      value={state.profile.corePromise}
                      onChange={(e) => updateProfile('corePromise', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Lợi thế Cạnh tranh Khó Sao Chép (Brand Moat)
                    </label>
                    <textarea
                      rows={3}
                      value={state.profile.differentiator}
                      onChange={(e) => updateProfile('differentiator', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Giọng điệu Thương hiệu (Brand Voice)
                    </label>
                    <input
                      type="text"
                      value={state.profile.brandVoice}
                      onChange={(e) => updateProfile('brandVoice', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nghi thức Khắc sâu Nhớ tên (Signature Unboxing / Aftercare)
                    </label>
                    <input
                      type="text"
                      value={state.profile.signatureRitual}
                      onChange={(e) => updateProfile('signatureRitual', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* 03. Competitor Comparison Tool: The Daiky Mix vs Lil Forest & Market */}
              {(() => {
                const benchmarks = state.competitorBenchmarks || DEFAULT_GROWTH_OS_STATE.competitorBenchmarks;
                const ownBrand = benchmarks.find((b) => b.isOwnBrand) || benchmarks[0];
                const rivals = benchmarks.filter((b) => b.id !== ownBrand?.id);
                const activeRival = rivals.find((r) => r.id === selectedCompareId) || rivals[0] || ownBrand;

                const ownAvgScore = ownBrand
                  ? (ownBrand.priceValueScore + ownBrand.packagingScore + ownBrand.warrantyScore) / 3
                  : 0;
                const rivalAvgScore = activeRival
                  ? (activeRival.priceValueScore + activeRival.packagingScore + activeRival.warrantyScore) / 3
                  : 0;
                const priceDelta = ownBrand && activeRival ? ownBrand.avgPriceVnd - activeRival.avgPriceVnd : 0;
                const priceDeltaPct =
                  activeRival && activeRival.avgPriceVnd > 0
                    ? (priceDelta / activeRival.avgPriceVnd) * 100
                    : 0;

                const updateBenchField = <K extends keyof CompetitorBenchmark>(
                  id: string,
                  field: K,
                  value: CompetitorBenchmark[K]
                ) => {
                  setState((prev) => ({
                    ...prev,
                    competitorBenchmarks: prev.competitorBenchmarks.map((item) =>
                      item.id === id ? {...item, [field]: value} : item
                    ),
                    updatedAt: new Date().toISOString(),
                  }));
                };

                const handleCreateCompetitor = (ev: React.FormEvent) => {
                  ev.preventDefault();
                  if (!newComp.name.trim()) {
                    showToast('Vui lòng nhập tên đối thủ cạnh tranh.');
                    return;
                  }
                  const created: CompetitorBenchmark = {
                    ...newComp,
                    id: `comp-${Date.now()}`,
                    name: newComp.name.trim(),
                    isOwnBrand: false,
                  };
                  setState((prev) => ({
                    ...prev,
                    competitorBenchmarks: [...prev.competitorBenchmarks, created],
                    updatedAt: new Date().toISOString(),
                  }));
                  setSelectedCompareId(created.id);
                  setNewComp({
                    name: '',
                    isOwnBrand: false,
                    priceRangeLabel: '300.000đ – 500.000đ',
                    avgPriceVnd: 400000,
                    personalizationPolicy: '',
                    priceValueScore: 7,
                    packagingSpec: '',
                    packagingScore: 7,
                    warrantyPolicy: '',
                    warrantyScore: 7,
                    winCounterMove: '',
                  });
                  setShowCompForm(false);
                  showToast(`Đã thêm đối thủ ${created.name} vào bảng so sánh.`);
                };

                return (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                          03. So sánh Cạnh tranh: {ownBrand?.name || 'The Daiky Mix'} vs Đối thủ (Lil Forest & Thị trường)
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Đối chiếu trực tiếp Giá bán, Dịch vụ Đóng gói và Chính sách Bảo hành để thấy rõ lý do khách chọn bạn thay vì đối thủ.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCompForm((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{showCompForm ? 'Đóng biểu mẫu' : 'Thêm Đối thủ'}</span>
                      </button>
                    </div>

                    {showCompForm && (
                      <form
                        onSubmit={handleCreateCompetitor}
                        className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-3"
                      >
                        <input
                          type="text"
                          placeholder="Tên đối thủ (VD: Moss & Light Studio)"
                          value={newComp.name}
                          onChange={(e) => setNewComp((p) => ({...p, name: e.target.value}))}
                          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Khoảng giá bán (VD: 350.000đ – 520.000đ)"
                          value={newComp.priceRangeLabel}
                          onChange={(e) => setNewComp((p) => ({...p, priceRangeLabel: e.target.value}))}
                          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <input
                          type="number"
                          step={5000}
                          placeholder="Giá TB (VNĐ)"
                          value={newComp.avgPriceVnd}
                          onChange={(e) =>
                            setNewComp((p) => ({...p, avgPriceVnd: Number(e.target.value) || 0}))
                          }
                          className="px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Chính sách cá nhân hóa / khắc tên"
                          value={newComp.personalizationPolicy}
                          onChange={(e) =>
                            setNewComp((p) => ({...p, personalizationPolicy: e.target.value}))
                          }
                          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Quy chuẩn dịch vụ đóng gói"
                          value={newComp.packagingSpec}
                          onChange={(e) => setNewComp((p) => ({...p, packagingSpec: e.target.value}))}
                          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Chính sách bảo hành & đổi trả"
                          value={newComp.warrantyPolicy}
                          onChange={(e) => setNewComp((p) => ({...p, warrantyPolicy: e.target.value}))}
                          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <div className="grid grid-cols-3 gap-2 md:col-span-2">
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-1">
                              Điểm Giá/GT (1-10)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              step={0.5}
                              value={newComp.priceValueScore}
                              onChange={(e) =>
                                setNewComp((p) => ({
                                  ...p,
                                  priceValueScore: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-1">
                              Điểm Đóng gói (1-10)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              step={0.5}
                              value={newComp.packagingScore}
                              onChange={(e) =>
                                setNewComp((p) => ({
                                  ...p,
                                  packagingScore: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-600 mb-1">
                              Điểm Bảo hành (1-10)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              step={0.5}
                              value={newComp.warrantyScore}
                              onChange={(e) =>
                                setNewComp((p) => ({
                                  ...p,
                                  warrantyScore: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                                }))
                              }
                              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg bg-white"
                            />
                          </div>
                        </div>
                        <div className="flex items-end justify-end gap-2">
                          <button
                            type="submit"
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800"
                          >
                            Lưu vào Bảng so sánh
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Head-to-Head Radar Chart + Bar Comparison */}
                    {ownBrand && activeRival && (
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch pt-1">
                        <div className="lg:col-span-4">
                          <CompetitorRadarChart ownBrand={ownBrand} rival={activeRival} />
                        </div>

                        <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
                          <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-semibold text-slate-700">
                                Đối chiếu: <span className="text-slate-900">{ownBrand.name}</span> vs{' '}
                                <span className="text-teal-700">{activeRival.name}</span>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                              {rivals.map((rv) => (
                                <button
                                  key={rv.id}
                                  type="button"
                                  onClick={() => setSelectedCompareId(rv.id)}
                                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                    activeRival.id === rv.id
                                      ? 'bg-white text-slate-900 shadow-sm'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {rv.name}
                                </button>
                              ))}
                            </div>

                            <div className="space-y-3.5">
                              {[
                                {
                                  label: 'Chỉ số Giá & Giá trị nhận được',
                                  ownVal: ownBrand.priceValueScore,
                                  rivalVal: activeRival.priceValueScore,
                                },
                                {
                                  label: 'Dịch vụ Đóng gói & Trải nghiệm mở hộp',
                                  ownVal: ownBrand.packagingScore,
                                  rivalVal: activeRival.packagingScore,
                                },
                                {
                                  label: 'Chính sách Bảo hành & An tâm hậu mãi',
                                  ownVal: ownBrand.warrantyScore,
                                  rivalVal: activeRival.warrantyScore,
                                },
                              ].map((bar) => (
                                <div key={bar.label} className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-slate-800">{bar.label}</span>
                                    <span className="font-mono tabular-nums text-slate-600">
                                      <strong className="text-slate-900">{bar.ownVal}/10</strong> vs {bar.rivalVal}/10
                                    </span>
                                  </div>
                                  <div className="space-y-1">
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-[#0F172A] rounded-full transition-all duration-200"
                                        style={{width: `${bar.ownVal * 10}%`}}
                                      />
                                    </div>
                                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-teal-600 rounded-full transition-all duration-200"
                                        style={{width: `${bar.rivalVal * 10}%`}}
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
                          <div className="space-y-3">
                            <div className="text-xs font-semibold text-slate-500">
                              Phân tích Chênh lệch Năng lực Cạnh tranh
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <div className="text-xs text-slate-500">Điểm TB Năng lực</div>
                                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                                  {ownAvgScore.toFixed(1)} vs {rivalAvgScore.toFixed(1)}
                                </div>
                                <div
                                  className={`text-xs font-semibold ${
                                    ownAvgScore >= rivalAvgScore ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {ownAvgScore >= rivalAvgScore
                                    ? `Dẫn trước +${(ownAvgScore - rivalAvgScore).toFixed(1)} điểm`
                                    : `Đang kém ${(ownAvgScore - rivalAvgScore).toFixed(1)} điểm`}
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-slate-500">Chênh lệch Giá TB</div>
                                <div className="font-mono tabular-nums text-lg font-bold text-slate-900">
                                  {priceDelta > 0 ? `+${formatVnd(priceDelta)}` : formatVnd(priceDelta)}
                                </div>
                                <div className="text-xs text-slate-600 font-mono tabular-nums">
                                  {priceDeltaPct > 0
                                    ? `Cao hơn ${priceDeltaPct.toFixed(1)}%`
                                    : `Dễ mua hơn ${Math.abs(priceDeltaPct).toFixed(1)}%`}
                                </div>
                              </div>
                            </div>
                            <div className="pt-3 border-t border-slate-200">
                              <div className="text-xs font-semibold text-slate-800 mb-1">
                                Đòn thắng trước {activeRival.name}
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed">
                                {activeRival.winCounterMove}
                              </p>
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Đồ thị Radar cập nhật tức thì khi bạn sửa điểm số trong bảng bên dưới.
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Full Editable Comparison Matrix Table */}
                    <div className="overflow-x-auto pt-2 border-t border-slate-200">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 pr-3 text-left font-semibold">Thương hiệu / Đối thủ</th>
                            <th className="py-2.5 px-3 text-left font-semibold">Giá bán & Cá nhân hóa</th>
                            <th className="py-2.5 px-3 text-left font-semibold">Dịch vụ Đóng gói</th>
                            <th className="py-2.5 px-3 text-left font-semibold">Chính sách Bảo hành</th>
                            <th className="py-2.5 px-3 text-center font-semibold">Điểm (Giá / Gói / BH)</th>
                            <th className="py-2.5 pl-3 text-left font-semibold">Chiến thuật thắng (Win Move)</th>
                            <th className="py-2.5 text-right font-semibold"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {benchmarks.map((row) => (
                            <tr
                              key={row.id}
                              className={`align-top ${row.isOwnBrand ? 'bg-teal-50/40' : 'hover:bg-slate-50'}`}
                            >
                              <td className="py-3 pr-3 min-w-[140px]">
                                <input
                                  type="text"
                                  value={row.name}
                                  onChange={(e) => updateBenchField(row.id, 'name', e.target.value)}
                                  className="w-full font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none"
                                />
                                <div className="mt-1 text-[11px] text-slate-500">
                                  {row.isOwnBrand ? 'Thương hiệu của bạn' : 'Đối thủ cạnh tranh'}
                                </div>
                              </td>
                              <td className="py-3 px-3 min-w-[190px] space-y-1.5">
                                <input
                                  type="text"
                                  value={row.priceRangeLabel}
                                  onChange={(e) => updateBenchField(row.id, 'priceRangeLabel', e.target.value)}
                                  className="w-full font-mono tabular-nums font-semibold text-slate-900 bg-white border border-slate-200 rounded px-2 py-1"
                                />
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-slate-500 whitespace-nowrap">TB:</span>
                                  <input
                                    type="number"
                                    step={5000}
                                    value={row.avgPriceVnd}
                                    onChange={(e) =>
                                      updateBenchField(row.id, 'avgPriceVnd', Number(e.target.value) || 0)
                                    }
                                    className="w-24 font-mono tabular-nums text-slate-700 bg-white border border-slate-200 rounded px-2 py-0.5"
                                  />
                                </div>
                                <textarea
                                  rows={2}
                                  value={row.personalizationPolicy}
                                  onChange={(e) =>
                                    updateBenchField(row.id, 'personalizationPolicy', e.target.value)
                                  }
                                  className="w-full text-[11px] text-slate-600 bg-white border border-slate-200 rounded px-2 py-1"
                                />
                              </td>
                              <td className="py-3 px-3 min-w-[200px]">
                                <textarea
                                  rows={3}
                                  value={row.packagingSpec}
                                  onChange={(e) => updateBenchField(row.id, 'packagingSpec', e.target.value)}
                                  className="w-full text-slate-700 bg-white border border-slate-200 rounded px-2 py-1.5 leading-relaxed"
                                />
                              </td>
                              <td className="py-3 px-3 min-w-[200px]">
                                <textarea
                                  rows={3}
                                  value={row.warrantyPolicy}
                                  onChange={(e) => updateBenchField(row.id, 'warrantyPolicy', e.target.value)}
                                  className="w-full text-slate-700 bg-white border border-slate-200 rounded px-2 py-1.5 leading-relaxed"
                                />
                              </td>
                              <td className="py-3 px-3 min-w-[130px]">
                                <div className="grid grid-cols-3 gap-1">
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    step={0.5}
                                    title="Điểm Giá/Giá trị"
                                    value={row.priceValueScore}
                                    onChange={(e) =>
                                      updateBenchField(
                                        row.id,
                                        'priceValueScore',
                                        Math.min(10, Math.max(1, Number(e.target.value) || 1))
                                      )
                                    }
                                    className="w-full text-center font-mono tabular-nums bg-white border border-slate-200 rounded py-1"
                                  />
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    step={0.5}
                                    title="Điểm Đóng gói"
                                    value={row.packagingScore}
                                    onChange={(e) =>
                                      updateBenchField(
                                        row.id,
                                        'packagingScore',
                                        Math.min(10, Math.max(1, Number(e.target.value) || 1))
                                      )
                                    }
                                    className="w-full text-center font-mono tabular-nums bg-white border border-slate-200 rounded py-1"
                                  />
                                  <input
                                    type="number"
                                    min={1}
                                    max={10}
                                    step={0.5}
                                    title="Điểm Bảo hành"
                                    value={row.warrantyScore}
                                    onChange={(e) =>
                                      updateBenchField(
                                        row.id,
                                        'warrantyScore',
                                        Math.min(10, Math.max(1, Number(e.target.value) || 1))
                                      )
                                    }
                                    className="w-full text-center font-mono tabular-nums bg-white border border-slate-200 rounded py-1"
                                  />
                                </div>
                                <div className="mt-1.5 text-center font-mono tabular-nums font-bold text-slate-800">
                                  TB:{' '}
                                  {(
                                    (row.priceValueScore + row.packagingScore + row.warrantyScore) /
                                    3
                                  ).toFixed(1)}
                                  /10
                                </div>
                              </td>
                              <td className="py-3 pl-3 min-w-[200px]">
                                <textarea
                                  rows={3}
                                  value={row.winCounterMove}
                                  onChange={(e) => updateBenchField(row.id, 'winCounterMove', e.target.value)}
                                  className="w-full text-slate-700 bg-white border border-slate-200 rounded px-2 py-1.5 leading-relaxed"
                                />
                              </td>
                              <td className="py-3 text-right">
                                {!row.isOwnBrand && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setState((prev) => ({
                                        ...prev,
                                        competitorBenchmarks: prev.competitorBenchmarks.filter(
                                          (item) => item.id !== row.id
                                        ),
                                      }))
                                    }
                                    className="p-1 text-slate-400 hover:text-rose-600"
                                    aria-label="Xóa đối thủ"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* MODULE 2: UNIT ECONOMICS & SENSITIVITY SIMULATOR */}
          {activeModule === 'economics' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold tracking-tight text-slate-900">
                  Mô phỏng Unit Economics & Đòn bẩy Lợi nhuận Thực
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                  Không tăng ngân sách quảng cáo trước khi biết chính xác CM2, ROAS hòa vốn và tỷ lệ LTV:CAC. Thay đổi các thông số bên trái để xem kịch bản nào tạo ra nhiều tiền thật nhất.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left: Inputs */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                    Thông số Cấu thành Đơn hàng & Quy mô
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Giá trị đơn TB (AOV - đ)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={state.economics.aov}
                        onChange={(e) => updateEconomics('aov', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Giá vốn hàng bán (COGS - đ)
                      </label>
                      <input
                        type="number"
                        step={5000}
                        value={state.economics.cogs}
                        onChange={(e) => updateEconomics('cogs', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Phí sàn / Thanh toán (%)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        value={state.economics.platformFeePct}
                        onChange={(e) => updateEconomics('platformFeePct', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Đóng gói & Vận chuyển (đ/đơn)
                      </label>
                      <input
                        type="number"
                        step={1000}
                        value={state.economics.fulfillmentCost}
                        onChange={(e) => updateEconomics('fulfillmentCost', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Tỷ lệ hoàn / hủy (%)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        value={state.economics.returnRatePct}
                        onChange={(e) => updateEconomics('returnRatePct', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Chi phí Ads / 1 đơn (CAC - đ)
                      </label>
                      <input
                        type="number"
                        step={2000}
                        value={state.economics.cac}
                        onChange={(e) => updateEconomics('cac', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Số lần mua / năm / khách (LTV)
                      </label>
                      <input
                        type="number"
                        step={0.05}
                        min={1}
                        value={state.economics.repeatOrdersPerYear}
                        onChange={(e) => updateEconomics('repeatOrdersPerYear', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Sản lượng đơn / tháng
                      </label>
                      <input
                        type="number"
                        step={10}
                        value={state.economics.monthlyOrders}
                        onChange={(e) => updateEconomics('monthlyOrders', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Chi phí cố định tháng (Nhân sự, Mặt bằng, Công cụ - đ)
                      </label>
                      <input
                        type="number"
                        step={1000000}
                        value={state.economics.fixedMonthlyCost}
                        onChange={(e) => updateEconomics('fixedMonthlyCost', Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>
                </div>

                {/* Right: Waterfall Breakdown */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                        Bảng Phân rã Lợi nhuận trên 1 Đơn hàng (P&L Unit)
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        Hòa vốn định phí: {Number.isFinite(econ.breakEvenMonthlyOrders) ? `${econ.breakEvenMonthlyOrders} đơn/tháng` : 'Chưa có lãi đơn'}
                      </span>
                    </div>

                    <div className="overflow-x-auto mt-3">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs text-slate-500">
                            <th className="py-2 text-left font-medium">Khoản mục</th>
                            <th className="py-2 text-right font-medium">Giá trị / đơn</th>
                            <th className="py-2 text-right font-medium">Tỷ trọng AOV</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          <tr>
                            <td className="py-2.5 text-slate-800 font-medium">Doanh thu thực nhận (sau tỷ lệ hoàn)</td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-semibold">
                              {formatVnd(econ.effectiveRevenuePerOrder)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                              {(100 - state.economics.returnRatePct).toFixed(1)}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 text-slate-600">(-) Giá vốn sản phẩm (COGS)</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                              -{formatVnd(state.economics.cogs)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                              {state.economics.aov > 0 ? ((state.economics.cogs / state.economics.aov) * 100).toFixed(1) : '0.0'}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 text-slate-600">(-) Phí sàn / Cổng thanh toán & Vận hành đóng gói</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                              -{formatVnd(econ.platformFee + state.economics.fulfillmentCost)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                              {state.economics.aov > 0
                                ? (((econ.platformFee + state.economics.fulfillmentCost) / state.economics.aov) * 100).toFixed(1)
                                : '0.0'}%
                            </td>
                          </tr>
                          <tr className="bg-slate-50/80">
                            <td className="py-2.5 text-slate-900 font-semibold">Biên đóng góp trước Ads (CM2)</td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-bold text-slate-900">
                              {formatVnd(econ.cm2)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {econ.cm2Pct.toFixed(1)}%
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 text-slate-600">(-) Chi phí Marketing thu hút 1 đơn (CAC)</td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                              -{formatVnd(state.economics.cac)}
                            </td>
                            <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                              {state.economics.aov > 0 ? ((state.economics.cac / state.economics.aov) * 100).toFixed(1) : '0.0'}%
                            </td>
                          </tr>
                          <tr className="bg-teal-50/50">
                            <td className="py-3 text-slate-900 font-bold">Lợi nhuận ròng còn lại / đơn (CM3)</td>
                            <td
                              className={`py-3 text-right font-mono tabular-nums font-bold ${
                                econ.cm3 >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {formatVnd(econ.cm3)}
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                              {econ.cm3Pct.toFixed(1)}%
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Giá trị vòng đời (LTV/năm)</span>
                      <span className="font-mono tabular-nums font-bold text-sm text-slate-900">
                        {formatVnd(econ.ltv)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">ROAS Hòa vốn (Break-even)</span>
                      <span className="font-mono tabular-nums font-bold text-sm text-amber-700">
                        {econ.breakEvenRoas.toFixed(2)}x
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Ngưỡng ROAS Scale an toàn</span>
                      <span className="font-mono tabular-nums font-bold text-sm text-emerald-700">
                        &ge; {econ.safeTargetRoas.toFixed(2)}x
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sensitivity Matrix */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                  Ma trận So sánh Đòn bẩy: Cải thiện cái gì mang lại nhiều Tiền nhất?
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Hệ thống tự động giả lập 4 cải tiến phổ biến trên chính số liệu của bạn và xếp hạng theo mức tăng Lợi nhuận Ròng/tháng.
                </p>

                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 text-left font-medium">Kịch bản Cải tiến</th>
                        <th className="py-2.5 text-right font-medium">CM3 / đơn mới</th>
                        <th className="py-2.5 text-right font-medium">Lợi nhuận ròng tháng</th>
                        <th className="py-2.5 text-right font-medium">Mức tăng thêm</th>
                        <th className="py-2.5 pl-6 text-left font-medium">Ý nghĩa chiến lược</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sensitivityScenarios.map((sc, idx) => (
                        <tr key={sc.name} className={idx === 0 ? 'bg-teal-50/40' : 'hover:bg-slate-50'}>
                          <td className="py-3 pr-4 font-semibold text-slate-900">
                            {idx === 0 ? 'Ưu tiên #1 · ' : ''}
                            {sc.name}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums text-slate-800">
                            {formatVnd(sc.cm3)}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatVnd(sc.monthlyNet)}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums font-bold text-emerald-700">
                            +{formatVnd(sc.delta)}
                          </td>
                          <td className="py-3 pl-6 text-xs text-slate-600">{sc.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* MODULE 3: ICE EXPERIMENT ENGINE & AARRR FUNNEL */}
          {activeModule === 'experiments' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold tracking-tight text-slate-900">
                    Phễu AARRR & Động cơ Thử nghiệm Tăng trưởng (ICE)
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                    Đo đúng tỷ lệ rơi ở từng bước từ lúc khách thấy nội dung đến lúc mua lại, sau đó xếp hạng ý tưởng thử nghiệm theo công thức Impact × Confidence × Ease.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowExpForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showExpForm ? 'Đóng biểu mẫu' : 'Thêm Thử nghiệm mới'}</span>
                </button>
              </div>

              {/* Funnel Inputs & Visualization */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                    Thông số Phễu Chuyển đổi Tháng
                  </h3>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Lưu lượng truy cập / tháng (Visitors)
                      </label>
                      <input
                        type="number"
                        step={500}
                        value={state.funnel.monthlyVisitors}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            funnel: {...prev.funnel, monthlyVisitors: Number(e.target.value) || 0},
                          }))
                        }
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                      />
                    </div>
                    {[
                      {k: 'viewProductRatePct', label: 'Xem sản phẩm (%)'},
                      {k: 'addToCartRatePct', label: 'Thêm vào giỏ (%)'},
                      {k: 'checkoutRatePct', label: 'Bắt đầu Checkout (%)'},
                      {k: 'paidOrderRatePct', label: 'Hoàn tất đơn (%)'},
                      {k: 'repeat30DayRatePct', label: 'Mua lại / GT (%)'},
                    ].map((field) => (
                      <div key={field.k}>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          step={0.5}
                          min={0}
                          max={100}
                          value={state.funnel[field.k as keyof GrowthOsState['funnel']]}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              funnel: {
                                ...prev.funnel,
                                [field.k]: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
                      <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                        Dòng chảy Chuyển đổi Thực tế
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-700 font-semibold">
                        CR Tổng: {funnelBreakdown.overallCr.toFixed(2)}% · {funnelBreakdown.paidOrders} đơn
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      {funnelBreakdown.steps.map((step) => (
                        <div key={step.label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-slate-800">{step.label}</span>
                            <span className="font-mono tabular-nums text-slate-600">
                              <strong className="text-slate-900">{step.count.toLocaleString('vi-VN')}</strong> · {step.rateLabel}
                            </span>
                          </div>
                          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0F172A] rounded-full transition-all duration-200"
                              style={{width: `${Math.max(2, Math.min(100, step.pct))}%`}}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Chỉ cần tối ưu phễu thêm <strong>+20% hiệu suất chuyển đổi</strong> (không tốn thêm tiền Ads):
                    </span>
                    <span className="font-mono tabular-nums font-bold text-emerald-700 text-sm">
                      +{formatVnd(funnelBreakdown.unlockedRevenue)} doanh thu/tháng
                    </span>
                  </div>
                </div>
              </div>

              {/* Add Experiment Form */}
              {showExpForm && (
                <form
                  onSubmit={handleAddExperiment}
                  className="bg-white border border-slate-300 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      Tạo Thử nghiệm Tăng trưởng Mới (Chấm điểm ICE tự động)
                    </h3>
                    <span className="font-mono tabular-nums text-sm font-bold text-teal-700">
                      ICE Score: {newExp.impact * newExp.confidence * newExp.ease}/1000
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tên thử nghiệm
                      </label>
                      <input
                        type="text"
                        placeholder="Ví dụ: Đưa video mở hộp 10s lên ảnh đầu trang sản phẩm"
                        value={newExp.title}
                        onChange={(e) => setNewExp((p) => ({...p, title: e.target.value}))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Tầng phễu AARRR
                        </label>
                        <select
                          value={newExp.stage}
                          onChange={(e) => setNewExp((p) => ({...p, stage: e.target.value as FunnelStage}))}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="Acquisition">Acquisition</option>
                          <option value="Activation">Activation</option>
                          <option value="Revenue">Revenue</option>
                          <option value="Retention">Retention</option>
                          <option value="Referral">Referral</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Chỉ số mục tiêu
                        </label>
                        <input
                          type="text"
                          placeholder="VD: +15% Add to cart"
                          value={newExp.metricTarget}
                          onChange={(e) => setNewExp((p) => ({...p, metricTarget: e.target.value}))}
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Giả thuyết (Nếu làm X, kết quả Y sẽ xảy ra vì...)
                      </label>
                      <input
                        type="text"
                        placeholder="Mô tả giả thuyết kiểm chứng..."
                        value={newExp.hypothesis}
                        onChange={(e) => setNewExp((p) => ({...p, hypothesis: e.target.value}))}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>
                    {[
                      {k: 'impact', label: 'Impact (Tác động 1–10)'},
                      {k: 'confidence', label: 'Confidence (Độ tự tin 1–10)'},
                      {k: 'ease', label: 'Ease (Độ dễ làm 1–10)'},
                    ].map((sc) => (
                      <div key={sc.k}>
                        <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                          <span>{sc.label}</span>
                          <span className="font-mono tabular-nums font-bold">
                            {newExp[sc.k as 'impact' | 'confidence' | 'ease']}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={10}
                          value={newExp[sc.k as 'impact' | 'confidence' | 'ease']}
                          onChange={(e) =>
                            setNewExp((p) => ({...p, [sc.k]: Number(e.target.value)}))
                          }
                          className="w-full accent-[#0F172A]"
                        />
                      </div>
                    ))}
                    <div className="flex items-end justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowExpForm(false)}
                        className="px-4 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800"
                      >
                        Lưu vào Backlog
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Experiment Backlog Filter + List */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        {k: 'all', label: 'Tất cả'},
                        {k: 'running', label: 'Đang chạy'},
                        {k: 'backlog', label: 'Chờ triển khai'},
                        {k: 'won', label: 'Thắng'},
                        {k: 'lost', label: 'Chưa đạt'},
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.k}
                        type="button"
                        onClick={() => setExpStatusFilter(tab.k)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          expStatusFilter === tab.k
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                      <Filter className="w-3.5 h-3.5 text-slate-400" />
                      <select
                        value={expStageFilter}
                        onChange={(e) => setExpStageFilter(e.target.value as 'all' | FunnelStage)}
                        className="text-xs text-slate-700 bg-transparent focus:outline-none"
                      >
                        <option value="all">Mọi tầng phễu</option>
                        <option value="Acquisition">Acquisition</option>
                        <option value="Activation">Activation</option>
                        <option value="Revenue">Revenue</option>
                        <option value="Retention">Retention</option>
                        <option value="Referral">Referral</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      placeholder="Tìm thử nghiệm..."
                      value={expSearch}
                      onChange={(e) => setExpSearch(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                {filteredExperiments.length === 0 ? (
                  <div className="py-10 text-center space-y-2 border border-dashed border-slate-200 rounded-lg">
                    <p className="text-sm text-slate-600">
                      Không có thử nghiệm nào khớp bộ lọc hiện tại.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setExpStatusFilter('all');
                        setExpStageFilter('all');
                        setExpSearch('');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      Xóa bộ lọc
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {filteredExperiments.map((exp) => {
                      const iceScore = exp.impact * exp.confidence * exp.ease;
                      const stMeta = EXPERIMENT_STATUS_META[exp.status];
                      return (
                        <div key={exp.id} className="py-4 first:pt-2 last:pb-1 space-y-2.5">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono tabular-nums font-bold text-slate-900">
                                  ICE {iceScore}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{exp.stage}</span>
                                <span aria-hidden="true">·</span>
                                <span className={`font-semibold ${stMeta.textClass}`}>
                                  {stMeta.label}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>Mục tiêu: {exp.metricTarget}</span>
                              </div>
                              <h4 className="text-sm font-bold text-slate-900">{exp.title}</h4>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {exp.hypothesis}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={exp.status}
                                onChange={(e) => {
                                  const next = e.target.value as ExperimentStatus;
                                  setState((prev) => ({
                                    ...prev,
                                    experiments: prev.experiments.map((item) =>
                                      item.id === exp.id ? {...item, status: next} : item
                                    ),
                                  }));
                                  showToast('Đã cập nhật trạng thái thử nghiệm.');
                                }}
                                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                              >
                                <option value="backlog">Chờ triển khai</option>
                                <option value="running">Đang chạy test</option>
                                <option value="won">Thắng - Nhân rộng</option>
                                <option value="lost">Chưa đạt - Lưu bài học</option>
                              </select>
                              <button
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({
                                    ...prev,
                                    experiments: prev.experiments.filter((item) => item.id !== exp.id),
                                  }))
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-100"
                                aria-label="Xóa thử nghiệm"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <input
                              type="text"
                              value={exp.learningNote}
                              placeholder="Ghi chú bài học sau khi chạy test..."
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  experiments: prev.experiments.map((item) =>
                                    item.id === exp.id
                                      ? {...item, learningNote: e.target.value}
                                      : item
                                  ),
                                }))
                              }
                              className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-slate-900"
                            />
                            <span className="font-mono tabular-nums text-slate-500 whitespace-nowrap">
                              I:{exp.impact} · C:{exp.confidence} · E:{exp.ease}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODULE 4: OMNICHANNEL 70-20-10 & CONTENT MATRIX */}
          {activeModule === 'omnichannel' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold tracking-tight text-slate-900">
                    Ngân sách 70-20-10 & Ma trận Nội dung Xây Thương hiệu
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                    Quy tắc phân bổ vốn marketing chuẩn của các thương hiệu tăng trưởng bền vững: không bỏ hết trứng vào 1 kênh quảng cáo, luôn dành 10% tìm đại dương xanh mới.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowChannelForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showChannelForm ? 'Đóng' : 'Thêm Kênh'}</span>
                </button>
              </div>

              {/* Budget Bar */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600">
                      Tổng ngân sách Marketing hàng tháng (đ)
                    </label>
                    <div className="mt-1 flex items-center gap-3">
                      <input
                        type="number"
                        step={1000000}
                        value={state.monthlyMarketingBudget}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            monthlyMarketingBudget: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-48 px-3 py-2 text-base font-mono tabular-nums font-bold border border-slate-200 rounded-lg"
                      />
                      <span
                        className={`text-xs font-semibold ${
                          totalChannelShare === 100 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        Tổng tỷ trọng hiện tại: {totalChannelShare}%
                        {totalChannelShare !== 100 ? ' (nên điều chỉnh về 100%)' : ' · Cân đối'}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      ROAS hòa vốn đơn hàng hiện tại:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {econ.breakEvenRoas.toFixed(2)}x
                      </strong>
                    </div>
                    <div>
                      Mục tiêu tối thiểu các kênh Core phải vượt:{' '}
                      <strong className="font-mono tabular-nums text-emerald-700">
                        &ge; {econ.safeTargetRoas.toFixed(2)}x
                      </strong>
                    </div>
                  </div>
                </div>

                {showChannelForm && (
                  <form
                    onSubmit={handleAddChannel}
                    className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3"
                  >
                    <input
                      type="text"
                      placeholder="Tên kênh (VD: Google Search Brand)"
                      value={newChannel.name}
                      onChange={(e) => setNewChannel((p) => ({...p, name: e.target.value}))}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <select
                      value={newChannel.bucket}
                      onChange={(e) =>
                        setNewChannel((p) => ({
                          ...p,
                          bucket: e.target.value as ChannelAllocation['bucket'],
                        }))
                      }
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="70_core">70% Kênh chủ lực</option>
                      <option value="20_scale">20% Mở rộng</option>
                      <option value="10_experiment">10% Thử nghiệm mới</option>
                    </select>
                    <input
                      type="number"
                      placeholder="Tỷ trọng %"
                      value={newChannel.sharePct}
                      onChange={(e) =>
                        setNewChannel((p) => ({...p, sharePct: Number(e.target.value) || 0}))
                      }
                      className="px-3 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Định dạng nội dung chính"
                      value={newChannel.primaryFormat}
                      onChange={(e) =>
                        setNewChannel((p) => ({...p, primaryFormat: e.target.value}))
                      }
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Chiến thuật thắng (Win Play)"
                      value={newChannel.winPlay}
                      onChange={(e) => setNewChannel((p) => ({...p, winPlay: e.target.value}))}
                      className="md:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <div className="md:col-span-3 flex justify-end gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg"
                      >
                        Lưu kênh mới
                      </button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 text-left font-medium">Kênh & Nhóm 70-20-10</th>
                        <th className="py-2.5 text-right font-medium">Tỷ trọng (%)</th>
                        <th className="py-2.5 text-right font-medium">Ngân sách / tháng</th>
                        <th className="py-2.5 text-right font-medium">CPA trần / ROAS</th>
                        <th className="py-2.5 text-right font-medium">Đơn kỳ vọng</th>
                        <th className="py-2.5 pl-4 text-left font-medium">Chiến thuật thắng (Win Play)</th>
                        <th className="py-2.5 text-right font-medium"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {state.channels.map((ch) => {
                        const budgetAmt = (state.monthlyMarketingBudget * ch.sharePct) / 100;
                        const expectedOrders = ch.targetCpa > 0 ? Math.round(budgetAmt / ch.targetCpa) : 0;
                        return (
                          <tr key={ch.id} className="hover:bg-slate-50 align-top">
                            <td className="py-3 pr-3">
                              <div className="font-semibold text-slate-900">{ch.name}</div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {BUCKET_LABEL[ch.bucket]} · {ch.primaryFormat}
                              </div>
                            </td>
                            <td className="py-3 text-right">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={ch.sharePct}
                                onChange={(e) =>
                                  setState((prev) => ({
                                    ...prev,
                                    channels: prev.channels.map((item) =>
                                      item.id === ch.id
                                        ? {...item, sharePct: Number(e.target.value) || 0}
                                        : item
                                    ),
                                  }))
                                }
                                className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded"
                              />
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {formatVnd(budgetAmt)}
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums text-xs text-slate-700">
                              <div>{formatVnd(ch.targetCpa)}</div>
                              <div className="text-slate-500">ROAS {ch.targetRoas.toFixed(1)}x</div>
                            </td>
                            <td className="py-3 text-right font-mono tabular-nums font-semibold text-teal-700">
                              {expectedOrders} đơn
                            </td>
                            <td className="py-3 pl-4 text-xs text-slate-600 max-w-xs">{ch.winPlay}</td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({
                                    ...prev,
                                    channels: prev.channels.filter((item) => item.id !== ch.id),
                                  }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-600"
                                aria-label="Xóa kênh"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4-Pillar Content Matrix (Photo & Caption Only — Multi-Variant Playbook) */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      Ma trận 4 Trụ cột Nội dung Thương hiệu (Weekly Playbook)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {state.contentPillars.length} góc nội dung · Mỗi góc kèm nhiều biến thể Ảnh & Caption (Câu chuyện The Daiky Mix, 9 bước đóng gói chuẩn, Vật liệu & Dịp tặng quà).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowContentForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm Góc Nội dung</span>
                  </button>
                </div>

                {/* Filter Tabs by Pillar + Product Line Selector */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        {key: 'all', label: 'Tất cả trụ cột'},
                        {key: 'Authority', label: PILLAR_LABEL.Authority},
                        {key: 'Storytelling', label: PILLAR_LABEL.Storytelling},
                        {key: 'SocialProof', label: PILLAR_LABEL.SocialProof},
                        {key: 'DirectOffer', label: PILLAR_LABEL.DirectOffer},
                      ] as const
                    ).map((tab) => {
                      const count =
                        tab.key === 'all'
                          ? state.contentPillars.length
                          : state.contentPillars.filter((p) => p.pillar === tab.key).length;
                      const active = contentPillarFilter === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setContentPillarFilter(tab.key)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={`font-mono text-[11px] ${
                              active ? 'text-teal-300' : 'text-slate-400'
                            }`}
                          >
                            ({count})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <select
                    aria-label="Lọc theo dòng sản phẩm"
                    value={contentSkuFilter}
                    onChange={(e) =>
                      setContentSkuFilter(
                        e.target.value as
                          | 'all'
                          | 'CORE-LUMICUBE'
                          | 'TDM-AROMA-CRYSTAL'
                          | 'TDM-SANDFLOW-LAMP'
                          | 'REF-CRYSTAL-B2B'
                      )
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900 shrink-0"
                  >
                    <option value="all">Tất cả dòng sản phẩm ({state.contentPillars.length})</option>
                    <option value="CORE-LUMICUBE">LumiCube & Câu chuyện Thương hiệu</option>
                    <option value="TDM-AROMA-CRYSTAL">LumiAroma — Đèn Muối Xông Tinh Dầu</option>
                    <option value="TDM-SANDFLOW-LAMP">LumiSand — Đèn Tranh Cát 3D</option>
                    <option value="REF-CRYSTAL-B2B">Pha lê K9 3D & B2B Doanh nghiệp</option>
                  </select>
                </div>

                {showContentForm && (
                  <form
                    onSubmit={handleAddContent}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-3"
                  >
                    <select
                      value={newContent.pillar}
                      onChange={(e) =>
                        setNewContent((p) => ({
                          ...p,
                          pillar: e.target.value as ContentPillarPlan['pillar'],
                        }))
                      }
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="Authority">Chuyên môn & Tiêu chuẩn</option>
                      <option value="Storytelling">Câu chuyện & Cảm xúc</option>
                      <option value="SocialProof">Chứng thực & UGC thật</option>
                      <option value="DirectOffer">Ưu đãi & Chốt đơn</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Tiêu đề góc nội dung"
                      value={newContent.title}
                      onChange={(e) => setNewContent((p) => ({...p, title: e.target.value}))}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Công thức Hook 3 giây đầu"
                      value={newContent.hookFormula}
                      onChange={(e) => setNewContent((p) => ({...p, hookFormula: e.target.value}))}
                      className="md:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Kênh đăng tải"
                      value={newContent.channel}
                      onChange={(e) => setNewContent((p) => ({...p, channel: e.target.value}))}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Lời kêu gọi hành động (CTA)"
                      value={newContent.cta}
                      onChange={(e) => setNewContent((p) => ({...p, cta: e.target.value}))}
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                    />
                    <div className="md:col-span-2 flex justify-end gap-2">
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-lg"
                      >
                        Thêm vào Playbook
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {state.contentPillars
                    .filter((cp) =>
                      contentPillarFilter === 'all' ? true : cp.pillar === contentPillarFilter
                    )
                    .filter((cp) => {
                      if (contentSkuFilter === 'all') return true;
                      if (contentSkuFilter === 'CORE-LUMICUBE') {
                        return (
                          !cp.productSku ||
                          (cp.productSku !== 'TDM-AROMA-CRYSTAL' &&
                            cp.productSku !== 'TDM-SANDFLOW-LAMP' &&
                            cp.productSku !== 'REF-CRYSTAL-B2B')
                        );
                      }
                      return cp.productSku === contentSkuFilter;
                    })
                    .map((cp) => {
                      const variants = cp.variants && cp.variants.length > 0 ? cp.variants : null;
                      const activeVariantId =
                        selectedVariantByPillar[cp.id] || variants?.[0]?.id || '';
                      const activeVariant =
                        variants?.find((v) => v.id === activeVariantId) || variants?.[0];

                      const activeImageUrl = activeVariant?.imageUrl || cp.postImageUrl || '';
                      const resolvedImageUrl = resolveAssetSrc(activeImageUrl);
                      const activeHook = activeVariant?.hook || cp.hookFormula;
                      const activeCaption = activeVariant?.caption ?? cp.postCaption ?? '';
                      const activeCta = activeVariant?.cta || cp.cta;
                      const activeHashtags = activeVariant?.hashtags || cp.hashtags || '#thedaikymix #lumicube';
                      const activePrompt = activeVariant?.imagePrompt || cp.imagePrompt || '';

                      const isImgBusy = mediaBusyKey === `img:${cp.id}`;
                      const mediaErr = mediaErrorById[cp.id];
                      const fullPostCopy = [activeHook, activeCaption, activeCta, activeHashtags]
                        .filter(Boolean)
                        .join('\n\n');

                      return (
                        <div
                          key={cp.id}
                          className="border border-slate-200 rounded-xl p-5 space-y-4 flex flex-col justify-between bg-white"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-teal-700">
                                {PILLAR_LABEL[cp.pillar]}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono tabular-nums">
                                  {cp.weeklyCadence} bài/tuần · {cp.channel}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      contentPillars: prev.contentPillars.filter((x) => x.id !== cp.id),
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600"
                                  aria-label="Xóa góc nội dung"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <h4 className="text-base font-bold text-slate-900">{cp.title}</h4>

                            {/* Multi-variant Switcher */}
                            {variants && variants.length > 1 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {variants.map((v) => {
                                  const isSelected = v.id === activeVariant?.id;
                                  return (
                                    <button
                                      key={v.id}
                                      type="button"
                                      onClick={() =>
                                        setSelectedVariantByPillar((prev) => ({
                                          ...prev,
                                          [cp.id]: v.id,
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                        isSelected
                                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900'
                                      }`}
                                    >
                                      {v.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {/* Studio Marketing Image Ready-to-Post */}
                            <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100 relative">
                              {resolvedImageUrl ? (
                                <img
                                  src={resolvedImageUrl}
                                  alt={activeVariant ? `${cp.title} - ${activeVariant.label}` : cp.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-56 object-cover"
                                />
                              ) : (
                                <div className="w-full h-56 flex flex-col items-center justify-center text-slate-400 gap-2">
                                  <ImageIcon className="w-7 h-7" />
                                  <span className="text-xs">Chưa có ảnh — bấm Tạo lại Ảnh AI bên dưới</span>
                                </div>
                              )}
                            </div>

                            {/* Only Photo & Post Copy Actions (Video buttons completely removed) */}
                            <div className="flex flex-wrap items-center gap-2">
                              {resolvedImageUrl && (
                                <a
                                  href={resolvedImageUrl}
                                  download={`${activeVariant?.id || cp.id}-thedaikymix.jpg`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>Tải ảnh Up Post</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleGeneratePillarImage(cp, activeVariant)}
                                disabled={Boolean(mediaBusyKey)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                              >
                                {isImgBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                                )}
                                <span>{isImgBusy ? 'Đang tạo ảnh AI...' : 'Tạo lại Ảnh AI'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => copyText(fullPostCopy, 'trọn bộ Caption & Hashtags')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap ml-auto"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Bài Up Post</span>
                              </button>
                            </div>

                            {mediaErr && (
                              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                                {mediaErr}
                              </div>
                            )}

                            {/* Ready-to-Post Copy & Hashtags */}
                            <div className="space-y-1.5">
                              <p className="text-xs text-slate-700 italic bg-slate-50 px-3 py-2 rounded-lg">
                                Hook: {activeHook}
                              </p>
                              <textarea
                                rows={3}
                                value={activeCaption}
                                onChange={(e) => {
                                  const nextCaption = e.target.value;
                                  setState((prev) => ({
                                    ...prev,
                                    contentPillars: prev.contentPillars.map((item) => {
                                      if (item.id !== cp.id) return item;
                                      if (activeVariant && Array.isArray(item.variants)) {
                                        return {
                                          ...item,
                                          postCaption:
                                            activeVariant.id === item.variants[0]?.id
                                              ? nextCaption
                                              : item.postCaption,
                                          variants: item.variants.map((v) =>
                                            v.id === activeVariant.id ? {...v, caption: nextCaption} : v
                                          ),
                                        };
                                      }
                                      return {...item, postCaption: nextCaption};
                                    }),
                                  }));
                                }}
                                className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 leading-relaxed focus:outline-none focus:border-slate-900"
                              />
                              <div className="text-xs text-slate-600">
                                <strong className="text-slate-800">CTA:</strong> {activeCta}
                              </div>
                              <div className="text-[11px] font-mono text-teal-700">{activeHashtags}</div>
                            </div>

                            {/* Copyable Image Prompt */}
                            {activePrompt && (
                              <div className="pt-2 border-t border-slate-100">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="text-[11px] font-semibold text-slate-500">
                                    Prompt tạo ảnh AI (tiếng Anh chuẩn Studio)
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => copyText(activePrompt, 'Prompt tạo ảnh AI')}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-900"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>Copy Prompt</span>
                                  </button>
                                </div>
                                <div className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-2 leading-relaxed">
                                  {activePrompt}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>
          )}

          {/* MODULE 5: RETENTION FLYWHEEL & 90-DAY ROADMAP */}
          {activeModule === 'retention' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-['Plus_Jakarta_Sans',sans-serif] text-2xl font-bold tracking-tight text-slate-900">
                    Bánh đà Giữ chân Khách hàng & Lộ trình Thực thi 90 Ngày
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                    Chi phí bán cho khách cũ chỉ bằng 1/5 chi phí tìm khách mới. Kiểm toán lỗ hổng điểm chạm hiện tại và kích hoạt 3 kịch bản vòng đời sản phẩm LumiCube qua Zalo/Email.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTouchForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showTouchForm ? 'Đóng' : 'Thêm Điểm chạm CRM'}</span>
                </button>
              </div>

              {/* 1a. Retention Audit: Điểm chạm hiện có vs Thiếu / Yếu */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      1a. Kiểm toán Điểm chạm Retention Hiện tại (Audit)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Rà soát điểm chạm đã làm tốt, điểm còn yếu và lỗ hổng đang thiếu trong hệ thống chăm sóc sau mua của The Daiky Mix.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        Tốt: {state.retentionAudit.filter((a) => a.status === 'strong').length}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>
                        Cần tối ưu: {state.retentionAudit.filter((a) => a.status === 'weak').length}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>
                        Đang thiếu: {state.retentionAudit.filter((a) => a.status === 'missing').length}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {state.retentionAudit.map((audit) => {
                    const statusStyle =
                      audit.status === 'strong'
                        ? {
                            badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                            label: 'Đạt chuẩn',
                            Icon: CheckCircle2,
                          }
                        : audit.status === 'weak'
                          ? {
                              badge: 'bg-amber-50 text-amber-700 border-amber-200',
                              label: 'Cần tối ưu (Yếu)',
                              Icon: AlertTriangle,
                            }
                          : {
                              badge: 'bg-rose-50 text-rose-700 border-rose-200',
                              label: 'Đang thiếu',
                              Icon: XCircle,
                            };
                    const StatusIcon = statusStyle.Icon;

                    return (
                      <div
                        key={audit.id}
                        className="border border-slate-200 rounded-xl p-4 space-y-2.5 flex flex-col justify-between bg-slate-50/40"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{audit.touchpointName}</h4>
                            <select
                              value={audit.status}
                              onChange={(e) => {
                                const nextStatus = e.target.value as RetentionAuditItem['status'];
                                setState((prev) => ({
                                  ...prev,
                                  retentionAudit: prev.retentionAudit.map((item) =>
                                    item.id === audit.id ? {...item, status: nextStatus} : item
                                  ),
                                }));
                              }}
                              aria-label={`Trạng thái ${audit.touchpointName}`}
                              className={`px-2 py-0.5 text-[11px] font-semibold border rounded-md shrink-0 cursor-pointer ${statusStyle.badge}`}
                            >
                              <option value="strong">Đạt chuẩn</option>
                              <option value="weak">Yếu / Rời rạc</option>
                              <option value="missing">Đang thiếu</option>
                            </select>
                          </div>
                          <div className="flex items-start gap-1.5 text-xs text-slate-600 leading-relaxed">
                            <StatusIcon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-500" />
                            <span>{audit.evaluation}</span>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-slate-200/80 text-xs text-slate-800">
                          <strong className="text-teal-700">Hành động khắc phục:</strong> {audit.fixAction}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 1b. 3 Deep Lifecycle Retention Scripts (Zalo / Email) */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      1b. 3 Kịch bản Chăm sóc Khách hàng Chuyên sâu qua Zalo / Email (LumiCube Lifecycle)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Gắn chặt vòng đời đèn rêu bảo tồn 3–5 năm không cần tưới, nhu cầu tặng quà theo dịp lễ & nâng cấp phiên bản Pro Edition.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {state.retentionScripts.map((script, idx) => (
                    <div
                      key={script.id}
                      className="border border-slate-200 rounded-xl p-5 space-y-3 bg-white"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#0F172A] text-white font-mono text-xs font-bold">
                            0{idx + 1}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900">{script.title}</h4>
                          <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 font-mono text-[11px] font-semibold">
                            {script.triggerTiming}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            {script.channel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            copyText(script.messageTemplate, `tin nhắn mẫu "${script.title}"`)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 self-start md:self-auto"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Tin nhắn mẫu</span>
                        </button>
                      </div>

                      <div className="text-xs text-slate-700">
                        <strong className="text-slate-900">Mục tiêu:</strong> {script.objective}
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                          <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
                          <span>Nội dung tin nhắn dùng ngay (Zalo OA / Email)</span>
                        </div>
                        <textarea
                          rows={6}
                          value={script.messageTemplate}
                          onChange={(e) => {
                            const val = e.target.value;
                            setState((prev) => ({
                              ...prev,
                              retentionScripts: prev.retentionScripts.map((item) =>
                                item.id === script.id ? {...item, messageTemplate: val} : item
                              ),
                            }));
                          }}
                          className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-md p-2.5 leading-relaxed focus:outline-none focus:border-slate-900"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                        <div className="bg-teal-50/60 border border-teal-200/70 rounded-lg px-3 py-2 text-slate-800">
                          <strong className="text-teal-800">CTA:</strong> {script.cta}
                        </div>
                        <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700">
                          <strong className="text-slate-900">Chỉ số đo lường:</strong>{' '}
                          {script.metrics.join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {showTouchForm && (
                <form
                  onSubmit={handleAddTouchpoint}
                  className="bg-white border border-slate-300 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3"
                >
                  <input
                    type="text"
                    placeholder="Thời điểm (VD: Ngày 30)"
                    value={newTouch.dayOffset}
                    onChange={(e) => setNewTouch((p) => ({...p, dayOffset: e.target.value}))}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Sự kiện kích hoạt (VD: Hết 1 tháng dùng)"
                    value={newTouch.trigger}
                    onChange={(e) => setNewTouch((p) => ({...p, trigger: e.target.value}))}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Kênh gửi (Zalo OA / Email)"
                    value={newTouch.channel}
                    onChange={(e) => setNewTouch((p) => ({...p, channel: e.target.value}))}
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Mục tiêu điểm chạm"
                    value={newTouch.goal}
                    onChange={(e) => setNewTouch((p) => ({...p, goal: e.target.value}))}
                    className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <textarea
                    rows={2}
                    placeholder="Nội dung tin nhắn mẫu gửi khách..."
                    value={newTouch.messageTemplate}
                    onChange={(e) => setNewTouch((p) => ({...p, messageTemplate: e.target.value}))}
                    className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <div className="md:col-span-3 flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg"
                    >
                      Lưu điểm chạm
                    </button>
                  </div>
                </form>
              )}

              {/* CRM Flywheel Touchpoints */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {state.retentionTouches.map((rt) => (
                  <div key={rt.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs text-slate-500">
                        <strong className="text-slate-900">{rt.dayOffset}</strong> · {rt.channel} ·{' '}
                        <span className={rt.active ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                          {rt.active ? 'Đang kích hoạt' : 'Tạm dừng'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              retentionTouches: prev.retentionTouches.map((item) =>
                                item.id === rt.id ? {...item, active: !item.active} : item
                              ),
                            }))
                          }
                          className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50"
                        >
                          {rt.active ? 'Tạm dừng' : 'Bật'}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(rt.messageTemplate, 'kịch bản chăm sóc')}
                          className="p-1.5 text-slate-500 hover:text-slate-900"
                          aria-label="Sao chép kịch bản"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-bold text-slate-900">{rt.trigger}</div>
                      <div className="text-xs text-slate-600 mt-0.5">Mục tiêu: {rt.goal}</div>
                    </div>

                    <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                      {rt.messageTemplate}
                    </div>
                  </div>
                ))}
              </div>

              {/* 90-Day WIN Execution Roadmap */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                      Lộ trình Hành động 90 Ngày ({roadmapStats.done}/{roadmapStats.total} hoàn thành)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Chia nhỏ mục tiêu lớn thành việc làm theo từng tuần để đội ngũ tập trung dứt điểm.
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-sm font-bold text-teal-700">
                    {roadmapStats.pct}% Hoàn tất
                  </span>
                </div>

                {/* Add task */}
                <form onSubmit={handleAddRoadmapTask} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <select
                    value={newTaskPhase}
                    onChange={(e) => setNewTaskPhase(e.target.value as RoadmapTask['phase'])}
                    className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="phase_1">GĐ 1 (Tuần 1-4): Nền & Biên lãi</option>
                    <option value="phase_2">GĐ 2 (Tuần 5-8): Bứt phá Phễu & Ads</option>
                    <option value="phase_3">GĐ 3 (Tuần 9-12): Thương hiệu & LTV</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Nhập đầu việc cụ thể cần hoàn thành..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="md:col-span-5 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    placeholder="Tuần"
                    value={newTaskWeek}
                    onChange={(e) => setNewTaskWeek(e.target.value)}
                    className="md:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="md:col-span-2 px-3 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800 whitespace-nowrap"
                  >
                    + Thêm việc
                  </button>
                </form>

                {/* Grouped Phases */}
                {(
                  [
                    {key: 'phase_1', title: 'Giai đoạn 1 (Tuần 1–4): Khóa chặt Biên lãi & Nâng tỷ lệ chuyển đổi'},
                    {key: 'phase_2', title: 'Giai đoạn 2 (Tuần 5–8): Nhân rộng Creative thắng & Mạng lưới KOC'},
                    {key: 'phase_3', title: 'Giai đoạn 3 (Tuần 9–12): Tự động hóa CRM, B2B & Xây Moat Thương hiệu'},
                  ] as const
                ).map((phase) => {
                  const tasks = state.roadmap.filter((t) => t.phase === phase.key);
                  return (
                    <div key={phase.key} className="space-y-2 pt-2">
                      <h4 className="text-xs font-bold text-slate-700">{phase.title}</h4>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                        {tasks.length === 0 ? (
                          <div className="p-3 text-xs text-slate-400">Chưa có đầu việc trong giai đoạn này.</div>
                        ) : (
                          tasks.map((task) => (
                            <div
                              key={task.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                            >
                              <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={task.done}
                                  onChange={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      roadmap: prev.roadmap.map((r) =>
                                        r.id === task.id ? {...r, done: !r.done} : r
                                      ),
                                    }))
                                  }
                                  className="mt-0.5 w-4 h-4 accent-[#0F172A] rounded cursor-pointer"
                                />
                                <div className="min-w-0">
                                  <div
                                    className={`text-sm ${
                                      task.done ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                                    }`}
                                  >
                                    {task.title}
                                  </div>
                                  <div className="text-xs text-slate-500 mt-0.5">
                                    {task.dueWeek} · {task.impactArea}
                                  </div>
                                </div>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setState((prev) => ({
                                    ...prev,
                                    roadmap: prev.roadmap.filter((r) => r.id !== task.id),
                                  }))
                                }
                                className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                                aria-label="Xóa đầu việc"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Standalone Apps Script doPost Code Modal */}
      {showGasScriptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
                  Code Google Apps Script (`doPost`) gọi Gemini API bảo mật bằng Script Properties
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Phục vụ đồng thời nút &ldquo;AI Gợi ý hành động&rdquo; &amp; &ldquo;Mở công cụ xử lý&rdquo;. Không lộ API key trên trình duyệt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGasScriptModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                aria-label="Đóng modal code"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="gas-modal-url-input"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Dán URL Web App đã triển khai ([DÁN_URL_WEB_APP]):
                </label>
                <input
                  id="gas-modal-url-input"
                  type="url"
                  value={gasAiUrlInput}
                  onChange={(e) => saveGasAiUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3.5 py-2 text-xs font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                />
              </div>
              <pre className="p-4 rounded-lg bg-[#0F172A] text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed">
                <code>{GAS_DOPOST_AI_CODE}</code>
              </pre>
            </div>
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Lưu key tên <code className="font-mono text-slate-800">GEMINI_API_KEY</code> tại Project Settings &rarr; Script Properties.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => copyText(GAS_DOPOST_AI_CODE, 'code Apps Script doPost(e)')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-lg hover:bg-slate-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Toàn Bộ Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGasScriptModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 bg-white rounded-lg hover:bg-slate-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal (No window.confirm) */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-slate-900">
              Khôi phục bộ khung chiến lược mẫu?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Thao tác này sẽ đưa toàn bộ số liệu mô phỏng, thử nghiệm ICE và lộ trình 90 ngày về bộ dữ liệu mẫu ban đầu. Bạn nên tải file sao lưu JSON trước nếu đã nhập số liệu thực tế.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  setState({...DEFAULT_GROWTH_OS_STATE, updatedAt: new Date().toISOString()});
                  setShowResetConfirm(false);
                  showToast('Đã khôi phục dữ liệu mẫu mặc định.');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700"
              >
                Xác nhận khôi phục
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
