import type {TimelineMilestone, TimelineNotificationItem} from '../types/fengShuiTimeline';
import {formatShortVnDate, getDayCanChi} from './canChi';

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1 || 2026, (m1 || 12) - 1, d1 || 1);
  const t2 = Date.UTC(y2 || 2026, (m2 || 12) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86_400_000);
}

export function buildTimelineNotifications(
  milestones: TimelineMilestone[],
  todayIso: string
): TimelineNotificationItem[] {
  const items: TimelineNotificationItem[] = [];

  for (const m of milestones) {
    if (m.status === 'completed') continue;

    const cc = getDayCanChi(m.startDate);
    const daysToEnd = diffDaysIso(todayIso, m.endDate);
    const daysToStart = diffDaysIso(todayIso, m.startDate);

    // 1. Overdue milestones
    if (daysToEnd < 0) {
      const overdueDays = Math.abs(daysToEnd);
      items.push({
        id: `overdue:${m.id}:${m.endDate}`,
        kind: 'overdue',
        kicker: `Quá hạn ${overdueDays} ngày · ${m.priority}`,
        title: m.title,
        meta: `Hạn ${formatShortVnDate(m.endDate)} · ${m.targetSku} · ${m.owner}`,
        milestoneId: m.id,
        targetIsoDate: m.endDate,
        isWarning: true,
        urgencyRank: 1,
      });
      continue;
    }

    // 2. Upcoming start or deadline within 7 days
    if ((daysToStart >= 0 && daysToStart <= 7) || (daysToEnd >= 0 && daysToEnd <= 7)) {
      const isStartingSoon = daysToStart >= 0 && daysToStart <= 7;
      const dayLabel = isStartingSoon
        ? daysToStart === 0
          ? 'Khởi sự hôm nay'
          : `Khởi sự sau ${daysToStart} ngày`
        : daysToEnd === 0
          ? 'Đến hạn hôm nay'
          : `Còn ${daysToEnd} ngày hết hạn`;

      items.push({
        id: `upcoming:${m.id}:${m.startDate}:${m.endDate}`,
        kind: 'upcoming',
        kicker: `${dayLabel} · ${cc.compatibilityLabel}`,
        title: m.title,
        meta: `${formatShortVnDate(m.startDate)}–${formatShortVnDate(m.endDate)} · ${m.recommendedHour}`,
        milestoneId: m.id,
        targetIsoDate: m.startDate,
        isWarning: cc.compatibility === 'luu_y',
        urgencyRank: 2,
      });
      continue;
    }

    // 3. In-progress or awaiting auspicious timing
    if (m.status === 'in_progress' || m.status === 'awaiting_auspicious') {
      const statusText = m.status === 'in_progress' ? 'Đang triển khai' : 'Chờ giờ đẹp';
      items.push({
        id: `active:${m.id}:${m.status}`,
        kind: 'active',
        kicker: `${statusText} · Hành ${m.elementFocus}`,
        title: m.title,
        meta: `${formatShortVnDate(m.startDate)}–${formatShortVnDate(m.endDate)} · ${m.kpiTarget}`,
        milestoneId: m.id,
        targetIsoDate: m.startDate,
        isWarning: false,
        urgencyRank: 3,
      });
    }
  }

  // 4. Today's Can-Chi insight for At Dau 2005
  const todayCc = getDayCanChi(todayIso);
  const isClashDay = todayCc.compatibility === 'luu_y';
  items.push({
    id: `canchi:${todayIso}`,
    kind: 'canchi',
    kicker: isClashDay
      ? `Lưu ý Lục Xung hôm nay · ${todayCc.fullCanChi}`
      : `Nhịp Can Chi hôm nay · ${todayCc.fullCanChi} (${todayCc.compatibilityLabel})`,
    title: isClashDay
      ? `Ngày ${todayCc.fullCanChi} (${todayCc.relationTag}) — Ưu tiên xử lý nội bộ, hạn chế ký mới`
      : `Ngày ${todayCc.fullCanChi} · ${todayCc.relationTag}`,
    meta: `Giờ vàng: ${todayCc.bestHours.slice(0, 2).join(' · ')}`,
    targetIsoDate: todayIso,
    isWarning: isClashDay,
    urgencyRank: isClashDay ? 0 : 4,
  });

  return items.sort((a, b) => a.urgencyRank - b.urgencyRank || (a.targetIsoDate || '').localeCompare(b.targetIsoDate || ''));
}
