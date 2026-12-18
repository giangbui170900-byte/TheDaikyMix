import type {FengShuiTimelineState, TimelineMilestone, TimelineStatus} from '../types/fengShuiTimeline';
import {formatShortVnDate, formatVnDate, getDayCanChi} from './canChi';
import {callGas, isRunningInGas} from './gasBridge';

const STATUS_LABEL: Record<TimelineStatus, string> = {
  planned: 'Đã lên lịch',
  in_progress: 'Đang triển khai',
  completed: 'Đã hoàn thành',
  awaiting_auspicious: 'Chờ giờ đẹp',
};

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPrintableHtml(state: FengShuiTimelineState, milestones: TimelineMilestone[]): string {
  const phaseMap = new Map(state.phases.map((p) => [p.id, p]));
  const rowsHtml = milestones
    .map((m, idx) => {
      const phase = phaseMap.get(m.phaseId);
      const cc = getDayCanChi(m.startDate);
      return `<tr>
        <td style="text-align:center;font-weight:700;">${String(idx + 1).padStart(2, '0')}</td>
        <td><strong>${escapeHtml(phase?.code || '')}</strong><br/>${escapeHtml(phase?.element || '')}</td>
        <td><strong>${escapeHtml(m.title)}</strong><br/><span style="color:#475569;">Bàn giao: ${escapeHtml(m.deliverable)}</span></td>
        <td style="white-space:nowrap;">${escapeHtml(formatVnDate(m.startDate))}<br/>→ ${escapeHtml(formatVnDate(m.endDate))}</td>
        <td><strong>${escapeHtml(cc.fullCanChi)}</strong> (${escapeHtml(cc.dayElement)})<br/>${escapeHtml(cc.compatibilityLabel)} · ${escapeHtml(cc.relationTag)}</td>
        <td>Hành ${escapeHtml(m.elementFocus)}<br/>${escapeHtml(m.recommendedHour)}</td>
        <td>${escapeHtml(m.owner)} · ${escapeHtml(STATUS_LABEL[m.status] || m.status)}<br/>KPI: ${escapeHtml(m.kpiTarget)}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F1E33; font-size: 10.5px; margin: 0; }
  .banner { background: #142238; color: #FFFFFF; padding: 14px 18px; border-bottom: 3px solid #D6B779; margin-bottom: 12px; }
  .eyebrow { color: #D6B779; font-size: 9px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 4px; }
  h1 { margin: 0 0 4px; font-size: 17px; }
  .sub { color: #CBD5E1; font-size: 10px; }
  .note { background: #F1F5F9; border: 1px solid #CBD5E1; padding: 8px 12px; margin-bottom: 12px; font-size: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #142238; color: #FFFFFF; text-align: left; padding: 7px 6px; font-size: 9.5px; border: 1px solid #142238; }
  td { padding: 6px; border: 1px solid #CBD5E1; vertical-align: top; line-height: 1.4; }
  tr:nth-child(even) td { background: #F8FAFC; }
</style>
</head>
<body>
  <div class="banner">
    <div class="eyebrow">HỒ SƠ PHONG THỦY ${escapeHtml(state.profile.canChiYear.toUpperCase())} ${state.profile.birthYear} · ${escapeHtml(state.profile.napAm.toUpperCase())}</div>
    <h1>${escapeHtml(state.projectName)}</h1>
    <div class="sub">Khung thời gian: ${escapeHtml(state.horizonLabel)} · Màu hợp: Midnight Navy · Trắng Bạc · Vàng Ánh Kim · Xanh Rêu</div>
  </div>
  <div class="note"><strong>Kim chỉ nam Ngũ hành:</strong> ${escapeHtml(state.profile.businessSynergyNote)}</div>
  <table>
    <thead>
      <tr>
        <th style="width:32px;text-align:center;">STT</th>
        <th style="width:72px;">Giai đoạn</th>
        <th>Cột mốc &amp; Kết quả bàn giao</th>
        <th style="width:82px;">Thời gian</th>
        <th style="width:125px;">Can Chi &amp; Hợp tuổi</th>
        <th style="width:115px;">Giờ Vàng &amp; Hành</th>
        <th style="width:135px;">Phụ trách / KPI</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;
}

function csvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTimelineCsv(state: FengShuiTimelineState, milestones: TimelineMilestone[]): void {
  const phaseMap = new Map(state.phases.map((p) => [p.id, p]));
  const headers = [
    'STT',
    'Giai đoạn',
    'Hành Giai đoạn',
    'Tên Cột mốc / Công việc',
    'Ngày bắt đầu',
    'Ngày kết thúc',
    'Can Chi khởi sự',
    'Đánh giá Phong thủy (Ất Dậu 2005)',
    'Giờ Hoàng Đạo gợi ý',
    'Ngũ hành trọng tâm',
    'Người phụ trách',
    'SKU liên quan',
    'Thành phẩm bàn giao',
    'Chỉ tiêu KPI',
    'Ưu tiên',
    'Trạng thái',
    'Lưu ý Phong thủy',
  ];

  const rows = milestones.map((m, idx) => {
    const phase = phaseMap.get(m.phaseId);
    const cc = getDayCanChi(m.startDate);
    return [
      idx + 1,
      phase?.name || m.phaseId,
      phase?.element || m.elementFocus,
      m.title,
      formatVnDate(m.startDate),
      formatVnDate(m.endDate),
      `${cc.fullCanChi} (${cc.dayElement})`,
      `${cc.compatibilityLabel} · ${cc.relationTag}`,
      m.recommendedHour,
      m.elementFocus,
      m.owner,
      m.targetSku,
      m.deliverable,
      m.kpiTarget,
      m.priority,
      STATUS_LABEL[m.status] || m.status,
      m.fengShuiNote,
    ]
      .map(csvCell)
      .join(',');
  });

  const bom = '\uFEFF';
  const csvContent = `${bom}${headers.map(csvCell).join(',')}\r\n${rows.join('\r\n')}`;
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.csv');
}

function escapeIcsText(str: string): string {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function extractStartHourMinute(recommendedHour: string): {hh: string; mm: string} {
  const match = recommendedHour.match(/(\d{1,2}):(\d{2})/);
  if (match) {
    return {hh: match[1].padStart(2, '0'), mm: match[2].padStart(2, '0')};
  }
  return {hh: '09', mm: '00'};
}

export function exportTimelineIcs(state: FengShuiTimelineState, milestones: TimelineMilestone[]): void {
  const phaseMap = new Map(state.phases.map((p) => [p.id, p]));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//THE DAIKY MIX//Feng Shui Timeline 2026-2027//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${state.projectName} (${state.profile.canChiYear} ${state.profile.birthYear})`)}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  milestones.forEach((m) => {
    const phase = phaseMap.get(m.phaseId);
    const cc = getDayCanChi(m.startDate);
    const {hh, mm} = extractStartHourMinute(m.recommendedHour);
    const startCompact = m.startDate.replace(/-/g, '');
    const endHourNum = Math.min(23, Number(hh) + 2);
    const endHour = String(endHourNum).padStart(2, '0');

    const descParts = [
      `Giai đoạn: ${phase?.name || ''}`,
      `Can Chi ngày khởi sự: ${cc.fullCanChi} (${cc.compatibilityLabel} - ${cc.relationTag})`,
      `Giờ Hoàng Đạo: ${m.recommendedHour}`,
      `Phụ trách: ${m.owner} | SKU: ${m.targetSku}`,
      `Bàn giao: ${m.deliverable}`,
      `KPI: ${m.kpiTarget}`,
      `Ghi chú Phong thủy: ${m.fengShuiNote}`,
      `Hạn hoàn thành giai đoạn: ${formatVnDate(m.endDate)}`,
    ];

    lines.push(
      'BEGIN:VEVENT',
      `UID:${m.id}@thedaikymix.timeline`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${startCompact}T${hh}${mm}00`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${startCompact}T${endHour}${mm}00`,
      `SUMMARY:${escapeIcsText(`[${cc.compatibilityLabel}] ${m.title}`)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      `CATEGORIES:${escapeIcsText(`${m.elementFocus},${m.priority}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`Nhắc lịch Hoàng Đạo: ${m.title}`)}`,
      'TRIGGER:-PT2H',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8;'});
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_Lich_HoangDao_AtDau2005_2026_2027.ics');
}

export async function exportTimelinePng(
  state: FengShuiTimelineState,
  milestones: TimelineMilestone[]
): Promise<void> {
  const MONTHS = [
    {key: '2026-12', label: 'T12/26'},
    {key: '2027-01', label: 'T01/27'},
    {key: '2027-02', label: 'T02/27'},
    {key: '2027-03', label: 'T03/27'},
    {key: '2027-04', label: 'T04/27'},
    {key: '2027-05', label: 'T05/27'},
    {key: '2027-06', label: 'T06/27'},
    {key: '2027-07', label: 'T07/27'},
    {key: '2027-08', label: 'T08/27'},
    {key: '2027-09', label: 'T09/27'},
    {key: '2027-10', label: 'T10/27'},
    {key: '2027-11', label: 'T11/27'},
    {key: '2027-12', label: 'T12/27'},
  ];

  const width = 2400;
  const rowH = 54;
  const headerH = 210;
  const tableHeaderH = 58;
  const footerH = 74;
  const height = headerH + tableHeaderH + Math.max(1, milestones.length) * rowH + footerH;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ xuất ảnh Canvas.');

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#142238';
  ctx.fillRect(0, 0, width, 162);

  ctx.fillStyle = '#D6B779';
  ctx.fillRect(0, 162, width, 5);

  ctx.fillStyle = '#D6B779';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `BẢN MỆNH ${state.profile.canChiYear.toUpperCase()} ${state.profile.birthYear} · ${state.profile.napAm.toUpperCase()}`,
    64,
    50
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(state.projectName, 64, 98);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `Lộ trình ${state.horizonLabel}  ·  Màu hợp mệnh: Midnight Navy · Trắng Bạc · Vàng Ánh Kim · Xanh Rêu LumiCube`,
    64,
    134
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(`Tổng số mốc: ${milestones.length}  ·  Giờ vàng: Thìn (07-09h) · Tỵ (09-11h) · Hợi (21-23h)`, width - 64, 96);
  ctx.fillStyle = '#D6B779';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Ngày Đại Cát: Thìn (Nhị hợp) · Tỵ & Sửu (Tam hợp Kim cục) · Tránh khởi sự lớn ngày Mão', width - 64, 132);
  ctx.textAlign = 'left';

  const leftColW = 790;
  const ganttLeft = leftColW + 24;
  const ganttRight = width - 48;
  const ganttW = ganttRight - ganttLeft;
  const colW = ganttW / MONTHS.length;

  const thY = headerH - 22;
  ctx.fillStyle = '#0F1E33';
  ctx.fillRect(48, thY, width - 96, tableHeaderH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CỘT MỐC DỰ ÁN & CAN CHI NGÀY KHỞI SỰ', 72, thY + 35);

  ctx.textAlign = 'center';
  MONTHS.forEach((m, i) => {
    const x = ganttLeft + i * colW + colW / 2;
    ctx.fillStyle = i === 0 ? '#D6B779' : '#E2E8F0';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(m.label, x, thY + 35);
  });
  ctx.textAlign = 'left';

  const startMs = Date.UTC(2026, 11, 1);
  const endMs = Date.UTC(2027, 11, 31, 23, 59, 59);
  const totalSpan = endMs - startMs;

  const parseDateMs = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return Date.UTC(y || 2026, (m || 12) - 1, d || 1);
  };

  milestones.forEach((item, idx) => {
    const y = thY + tableHeaderH + idx * rowH;
    ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F1F5F9';
    ctx.fillRect(48, y, width - 96, rowH);

    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(48, y + rowH - 1, width - 96, 1);

    MONTHS.forEach((_, mi) => {
      const gx = ganttLeft + mi * colW;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(gx, y, 1, rowH);
    });

    const cc = getDayCanChi(item.startDate);
    const titleShort = item.title.length > 56 ? `${item.title.slice(0, 54)}…` : item.title;

    ctx.fillStyle = '#0F1E33';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${String(idx + 1).padStart(2, '0')}. ${titleShort}`, 68, y + 23);

    ctx.fillStyle = cc.compatibility === 'dai_cat' ? '#B45309' : cc.compatibility === 'cat' ? '#0369A1' : '#475569';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(
      `${formatShortVnDate(item.startDate)}–${formatShortVnDate(item.endDate)} · ${cc.fullCanChi} (${cc.compatibilityLabel}) · Hành ${item.elementFocus}`,
      68,
      y + 43
    );

    const sMs = Math.max(startMs, parseDateMs(item.startDate));
    const eMs = Math.min(endMs, Math.max(sMs + 86400000 * 3, parseDateMs(item.endDate)));
    const barX = ganttLeft + ((sMs - startMs) / totalSpan) * ganttW;
    const barW = Math.max(16, ((eMs - sMs) / totalSpan) * ganttW);

    const barColor =
      item.status === 'completed'
        ? '#1E5631'
        : item.elementFocus === 'Kim'
          ? '#B89347'
          : item.elementFocus === 'Mộc'
            ? '#2E5A44'
            : '#142238';

    ctx.fillStyle = barColor;
    ctx.beginPath();
    ctx.roundRect(barX, y + 14, barW, 24, 6);
    ctx.fill();

    if (barW > 78) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillText(item.targetSku.split('·')[0].trim().slice(0, 14), barX + 8, y + 30);
    }
  });

  const fy = height - footerH + 38;
  ctx.fillStyle = '#475569';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `THE DAIKY MIX · Hồ sơ Phong thủy Tuyền Trung Thủy (Ất Dậu 2005) · Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`,
    64,
    fy
  );

  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Không tạo được file PNG.'));
        return;
      }
      triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_Gantt_AtDau2005.png');
      resolve();
    }, 'image/png');
  });
}

export async function exportTimelinePdf(
  state: FengShuiTimelineState,
  milestones: TimelineMilestone[]
): Promise<void> {
  if (isRunningInGas()) {
    const html = buildPrintableHtml(state, milestones);
    const b64 = await callGas<string>('exportTimelinePdfBase64', html);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], {type: 'application/pdf'});
    triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.pdf');
    return;
  }

  const res = await fetch('/api/timeline/export/pdf', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({state, milestones}),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || 'Không thể xuất file PDF từ máy chủ.');
  }
  const blob = await res.blob();
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.pdf');
}

export async function exportTimelineDocx(
  state: FengShuiTimelineState,
  milestones: TimelineMilestone[]
): Promise<void> {
  if (isRunningInGas()) {
    const html = buildPrintableHtml(state, milestones);
    const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">${html.replace(/^<!DOCTYPE html>\s*<html[^>]*>/i, '')}`;
    const blob = new Blob(['\uFEFF', wordHtml], {type: 'application/msword;charset=utf-8;'});
    triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.doc');
    return;
  }

  const res = await fetch('/api/timeline/export/docx', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({state, milestones}),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || 'Không thể xuất file Word từ máy chủ.');
  }
  const blob = await res.blob();
  triggerBlobDownload(blob, 'THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.docx');
}
