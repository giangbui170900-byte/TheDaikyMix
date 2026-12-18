export type GrowthModuleKey =
  | 'compass'
  | 'economics'
  | 'experiments'
  | 'omnichannel'
  | 'retention';

export type FunnelStage =
  | 'Acquisition'
  | 'Activation'
  | 'Revenue'
  | 'Retention'
  | 'Referral';

export type ExperimentStatus = 'backlog' | 'running' | 'won' | 'lost';

export interface BrandProfile {
  brandName: string;
  industry: string;
  flagshipOffer: string;
  targetAudience: string;
  northStarMetric: string;
  corePromise: string;
  differentiator: string;
  brandVoice: string;
  signatureRitual: string;
}

export interface DiagnosticPillars {
  acquisitionScore: number; // 1-10
  conversionScore: number; // 1-10
  marginScore: number; // 1-10
  retentionScore: number; // 1-10
}

export interface UnitEconomicsInputs {
  aov: number;
  cogs: number;
  platformFeePct: number;
  fulfillmentCost: number;
  returnRatePct: number;
  cac: number;
  repeatOrdersPerYear: number;
  monthlyOrders: number;
  fixedMonthlyCost: number;
}

export interface FunnelMetrics {
  monthlyVisitors: number;
  viewProductRatePct: number;
  addToCartRatePct: number;
  checkoutRatePct: number;
  paidOrderRatePct: number;
  repeat30DayRatePct: number;
}

export interface GrowthExperiment {
  id: string;
  title: string;
  stage: FunnelStage;
  hypothesis: string;
  metricTarget: string;
  impact: number; // 1-10
  confidence: number; // 1-10
  ease: number; // 1-10
  status: ExperimentStatus;
  owner: string;
  learningNote: string;
}

export interface ChannelAllocation {
  id: string;
  name: string;
  bucket: '70_core' | '20_scale' | '10_experiment';
  sharePct: number;
  targetRoas: number;
  targetCpa: number;
  primaryFormat: string;
  winPlay: string;
}

export interface ContentPostVariant {
  id: string;
  label: string;
  imageUrl: string;
  imagePrompt: string;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string;
}

export interface ContentPillarPlan {
  id: string;
  pillar: 'Authority' | 'Storytelling' | 'SocialProof' | 'DirectOffer';
  productSku?: string;
  title: string;
  hookFormula: string;
  channel: string;
  cta: string;
  weeklyCadence: number;
  postImageUrl?: string;
  imagePrompt?: string;
  postCaption?: string;
  hashtags?: string;
  variants?: ContentPostVariant[];
}

export interface RetentionAuditItem {
  id: string;
  touchpointName: string;
  status: 'strong' | 'weak' | 'missing';
  evaluation: string;
  fixAction: string;
}

export interface RetentionLifecycleScript {
  id: string;
  title: string;
  objective: string;
  triggerTiming: string;
  channel: string;
  messageTemplate: string;
  cta: string;
  metrics: string[];
}

export interface AiIceSuggestion {
  title: string;
  stage: FunnelStage;
  hypothesis: string;
  metricTarget: string;
  impact: number;
  confidence: number;
  ease: number;
  rationale: string;
  actionSteps: string[];
  generatedAt?: string;
}

export interface AiActionPlaybook {
  title: string;
  targetModule: GrowthModuleKey;
  bottleneckLabel: string;
  rootDiagnosis: string;
  executionChecklist: string[];
  quickWinScript: string;
  kpiWatch: string;
  generatedAt: string;
  sourceMode: 'gas_dopost' | 'gas_internal' | 'express';
}

export interface RetentionTouchpoint {
  id: string;
  dayOffset: string;
  trigger: string;
  channel: string;
  goal: string;
  messageTemplate: string;
  active: boolean;
}

export interface RoadmapTask {
  id: string;
  phase: 'phase_1' | 'phase_2' | 'phase_3';
  title: string;
  impactArea: string;
  dueWeek: string;
  done: boolean;
}

export interface CompetitorBenchmark {
  id: string;
  name: string;
  isOwnBrand?: boolean;
  priceRangeLabel: string;
  avgPriceVnd: number;
  personalizationPolicy: string;
  priceValueScore: number; // 1-10
  packagingSpec: string;
  packagingScore: number; // 1-10
  warrantyPolicy: string;
  warrantyScore: number; // 1-10
  winCounterMove: string;
}

export interface GrowthOsState {
  profile: BrandProfile;
  pillars: DiagnosticPillars;
  economics: UnitEconomicsInputs;
  funnel: FunnelMetrics;
  experiments: GrowthExperiment[];
  monthlyMarketingBudget: number;
  channels: ChannelAllocation[];
  contentPillars: ContentPillarPlan[];
  retentionTouches: RetentionTouchpoint[];
  retentionAudit: RetentionAuditItem[];
  retentionScripts: RetentionLifecycleScript[];
  roadmap: RoadmapTask[];
  competitorBenchmarks: CompetitorBenchmark[];
  gasAiWebAppUrl?: string;
  latestAiIce?: AiIceSuggestion | null;
  latestActionPlaybook?: AiActionPlaybook | null;
  updatedAt: string;
}
