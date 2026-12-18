export type TimelineStatus = 'planned' | 'in_progress' | 'completed' | 'awaiting_auspicious';

export type TimelinePriority = 'Trọng tâm' | 'Cao' | 'Bình thường';

export type ElementFocus = 'Thủy' | 'Kim' | 'Mộc';

export type CompatibilityLevel = 'dai_cat' | 'cat' | 'binh_hoa' | 'luu_y';

export type TimelinePhaseId =
  | 'p1_khoi_thuy_12_2026'
  | 'p2_kim_sinh_q1_2027'
  | 'p3_tinh_luu_q2_2027'
  | 'p4_duong_moc_q3_2027'
  | 'p5_dai_hai_q4_2027';

export interface TimelinePhase {
  id: TimelinePhaseId;
  code: string;
  name: string;
  fengShuiTitle: string;
  dateRangeLabel: string;
  element: ElementFocus;
  objective: string;
  focusKpi: string;
}

export interface TimelineMilestone {
  id: string;
  phaseId: TimelinePhaseId;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  owner: string;
  targetSku: string;
  elementFocus: ElementFocus;
  recommendedHour: string;
  fengShuiNote: string;
  deliverable: string;
  kpiTarget: string;
  priority: TimelinePriority;
  status: TimelineStatus;
}

export interface FengShuiOwnerProfile {
  ownerName: string;
  birthYear: number;
  canChiYear: string;
  napAm: string;
  element: string;
  luckyColors: string[];
  avoidColors: string[];
  luckyNumbers: number[];
  luckyDirections: string[];
  goldenHours: string[];
  harmoniousBranches: string[];
  clashingBranch: string;
  businessSynergyNote: string;
}

export interface ManualSection {
  id: string;
  category: string;
  title: string;
  targetFile: string;
  lineRange: string;
  summary: string;
  currentCode: string;
  newCode: string;
  notes: string;
}

export interface TimelineManualDoc {
  title: string;
  subtitle: string;
  updatedAt: string;
  sections: ManualSection[];
}

export interface FengShuiTimelineState {
  projectName: string;
  horizonLabel: string;
  profile: FengShuiOwnerProfile;
  phases: TimelinePhase[];
  milestones: TimelineMilestone[];
  manual?: TimelineManualDoc;
  readNotificationIds?: string[];
  updatedAt: string;
}

export type TimelineNotificationKind = 'overdue' | 'upcoming' | 'active' | 'canchi';

export interface TimelineNotificationItem {
  id: string;
  kind: TimelineNotificationKind;
  kicker: string;
  title: string;
  meta: string;
  milestoneId?: string;
  targetIsoDate?: string;
  isWarning?: boolean;
  urgencyRank: number;
}

export interface CanChiDayInfo {
  isoDate: string;
  can: string;
  chi: string;
  fullCanChi: string;
  dayElement: 'Mộc' | 'Hỏa' | 'Thổ' | 'Kim' | 'Thủy';
  compatibility: CompatibilityLevel;
  compatibilityLabel: string;
  relationTag: string;
  bestHours: string[];
  guidance: string;
}
