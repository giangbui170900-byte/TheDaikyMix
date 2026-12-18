import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type {
  FengShuiTimelineState,
  TimelineManualDoc,
  TimelineMilestone,
  TimelineStatus,
} from './src/types/fengShuiTimeline';
import {formatShortVnDate, formatVnDate, getDayCanChi} from './src/utils/canChi';

const STATUS_LABEL: Record<TimelineStatus, string> = {
  planned: 'Đã lên lịch',
  in_progress: 'Đang triển khai',
  completed: 'Đã hoàn thành',
  awaiting_auspicious: 'Chờ giờ đẹp',
};

const FONT_REGULAR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';

function resolveFont(preferred: string, fallback = 'Helvetica'): string {
  return fs.existsSync(preferred) ? preferred : fallback;
}

export async function buildTimelinePdfBuffer(
  state: FengShuiTimelineState,
  milestonesInput?: TimelineMilestone[]
): Promise<Buffer> {
  const milestones = Array.isArray(milestonesInput) && milestonesInput.length > 0 ? milestonesInput : state.milestones;
  const phaseMap = new Map(state.phases.map((p) => [p.id, p]));

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margins: {top: 38, bottom: 44, left: 36, right: 36},
      bufferPages: true,
      info: {
        Title: `${state.projectName} — Timeline Phong Thủy (${state.profile.canChiYear} ${state.profile.birthYear})`,
        Author: 'THE DAIKY MIX',
      },
    });

    const fRegular = resolveFont(FONT_REGULAR, 'Helvetica');
    const fBold = resolveFont(FONT_BOLD, 'Helvetica-Bold');
    const fMono = resolveFont(FONT_MONO, 'Courier');

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageW = doc.page.width; // ~841.89
    const pageH = doc.page.height; // ~595.28
    const left = 36;
    const right = 36;
    const contentW = pageW - left - right; // ~769.89
    const maxY = pageH - 50;

    // COVER BANNER
    doc.rect(left, 32, contentW, 74).fill('#142238');
    doc.rect(left, 106, contentW, 3).fill('#D6B779');

    doc.font(fBold).fontSize(8.5).fillColor('#D6B779');
    doc.text(
      `HỒ SƠ PHONG THỦY ${state.profile.canChiYear.toUpperCase()} ${state.profile.birthYear} · ${state.profile.napAm.toUpperCase()}`,
      left + 16,
      44,
      {width: contentW - 32}
    );

    doc.font(fBold).fontSize(16.5).fillColor('#FFFFFF');
    doc.text(state.projectName, left + 16, 60, {width: contentW - 32});

    doc.font(fRegular).fontSize(9).fillColor('#CBD5E1');
    doc.text(
      `Khung thời gian: ${state.horizonLabel}  ·  Hành hợp: Thủy (Navy) – Kim (Trắng Bạc / Vàng Ánh Kim) – Mộc (Xanh Rêu)  ·  Giờ vàng: Thìn (07–09h), Tỵ (09–11h), Hợi (21–23h)`,
      left + 16,
      84,
      {width: contentW - 32}
    );

    // PHONG THUY SUMMARY BOX
    let y = 118;
    doc.roundedRect(left, y, contentW, 44, 4).fillAndStroke('#F1F5F9', '#CBD5E1');
    doc.font(fBold).fontSize(8.5).fillColor('#142238');
    doc.text(
      `Kim chỉ nam Ngũ hành (${state.profile.canChiYear} ${state.profile.birthYear}): `,
      left + 12,
      y + 9,
      {continued: true}
    );
    doc.font(fRegular).fillColor('#334155').text(state.profile.businessSynergyNote, {width: contentW - 24});

    // SECTION 1: GANTT CHART (13 MONTHS T12/2026 -> T12/2027)
    y += 56;
    doc.font(fBold).fontSize(11).fillColor('#142238').text('1. BIỂU ĐỒ GANTT TỔNG THỂ (THÁNG 12/2026 – THÁNG 12/2027)', left, y);
    y += 18;

    const MONTHS = [
      'T12/26', 'T01/27', 'T02/27', 'T03/27', 'T04/27', 'T05/27',
      'T06/27', 'T07/27', 'T08/27', 'T09/27', 'T10/27', 'T11/27', 'T12/27',
    ];
    const labelW = 285;
    const ganttW = contentW - labelW;
    const mColW = ganttW / MONTHS.length;
    const startMs = Date.UTC(2026, 11, 1);
    const endMs = Date.UTC(2027, 11, 31, 23, 59, 59);
    const spanMs = endMs - startMs;

    const drawGanttHeader = (atY: number) => {
      doc.rect(left, atY, contentW, 22).fill('#0F1E33');
      doc.font(fBold).fontSize(7.8).fillColor('#FFFFFF');
      doc.text('Cột mốc & Ngày Can Chi', left + 8, atY + 7, {width: labelW - 12});
      MONTHS.forEach((m, i) => {
        doc.font(fMono).fontSize(7.5).fillColor(i === 0 ? '#D6B779' : '#E2E8F0');
        doc.text(m, left + labelW + i * mColW, atY + 7, {width: mColW, align: 'center'});
      });
      return atY + 22;
    };

    y = drawGanttHeader(y);
    const gRowH = 21;

    milestones.forEach((m, idx) => {
      if (y + gRowH > maxY) {
        doc.addPage();
        y = drawGanttHeader(38);
      }

      doc.rect(left, y, contentW, gRowH).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
      doc.moveTo(left, y + gRowH).lineTo(left + contentW, y + gRowH).lineWidth(0.5).stroke('#E2E8F0');

      MONTHS.forEach((_, mi) => {
        const gx = left + labelW + mi * mColW;
        doc.moveTo(gx, y).lineTo(gx, y + gRowH).lineWidth(0.4).stroke('#E2E8F0');
      });

      const cc = getDayCanChi(m.startDate);
      const shortTitle = m.title.length > 46 ? `${m.title.slice(0, 44)}…` : m.title;
      doc.font(fBold).fontSize(7.2).fillColor('#0F1E33').text(`${String(idx + 1).padStart(2, '0')}. ${shortTitle}`, left + 6, y + 3.5, {
        width: labelW - 10,
        lineBreak: false,
      });

      const subColor = cc.compatibility === 'dai_cat' ? '#B45309' : cc.compatibility === 'cat' ? '#0369A1' : '#64748B';
      doc.font(fMono).fontSize(6.5).fillColor(subColor).text(
        `${formatShortVnDate(m.startDate)}–${formatShortVnDate(m.endDate)} · ${cc.fullCanChi} (${cc.compatibilityLabel})`,
        left + 6,
        y + 12.2,
        {width: labelW - 10, lineBreak: false}
      );

      const parseDate = (iso: string) => {
        const [yy, mm, dd] = iso.split('-').map(Number);
        return Date.UTC(yy || 2026, (mm || 12) - 1, dd || 1);
      };
      const sMs = Math.max(startMs, parseDate(m.startDate));
      const eMs = Math.min(endMs, Math.max(sMs + 86400000 * 4, parseDate(m.endDate)));
      const bx = left + labelW + ((sMs - startMs) / spanMs) * ganttW;
      const bw = Math.max(8, ((eMs - sMs) / spanMs) * ganttW);

      const barFill =
        m.status === 'completed'
          ? '#1E5631'
          : m.elementFocus === 'Kim'
            ? '#B89347'
            : m.elementFocus === 'Mộc'
              ? '#2E5A44'
              : '#142238';
      doc.roundedRect(bx, y + 5, bw, 11, 2.5).fill(barFill);
      y += gRowH;
    });

    // SECTION 2: DETAILED PHASES & MILESTONES TABLE
    doc.addPage();
    y = 38;
    doc.font(fBold).fontSize(11).fillColor('#142238').text('2. BẢNG CHI TIẾT CÁC GIAI ĐOẠN & CỘT MỐC PHONG THỦY', left, y);
    y += 18;

    const cols = [
      {label: 'STT', w: 28},
      {label: 'Giai đoạn', w: 92},
      {label: 'Tên Cột mốc & Kết quả bàn giao', w: 222},
      {label: 'Thời gian', w: 72},
      {label: 'Can Chi & Đánh giá', w: 112},
      {label: 'Giờ Vàng & Hành', w: 102},
      {label: 'Phụ trách / KPI', w: 141.89},
    ];

    const drawTableHeader = (atY: number) => {
      doc.rect(left, atY, contentW, 22).fill('#142238');
      let cx = left;
      cols.forEach((c) => {
        doc.font(fBold).fontSize(7.5).fillColor('#FFFFFF').text(c.label, cx + 4, atY + 7, {
          width: c.w - 8,
          lineBreak: false,
        });
        cx += c.w;
      });
      return atY + 22;
    };

    y = drawTableHeader(y);

    milestones.forEach((m, idx) => {
      const phase = phaseMap.get(m.phaseId);
      const cc = getDayCanChi(m.startDate);

      const colTexts = [
        String(idx + 1).padStart(2, '0'),
        `${phase?.code || ''}\n${phase?.name.split('·')[0]?.trim() || ''}`,
        `${m.title}\nBàn giao: ${m.deliverable}`,
        `${formatVnDate(m.startDate)}\n→ ${formatVnDate(m.endDate)}`,
        `${cc.fullCanChi} (${cc.dayElement})\n${cc.compatibilityLabel} · ${cc.relationTag}`,
        `Hành ${m.elementFocus}\n${m.recommendedHour}`,
        `${m.owner} · ${STATUS_LABEL[m.status]}\nKPI: ${m.kpiTarget}`,
      ];

      let maxRowH = 26;
      colTexts.forEach((txt, ci) => {
        doc.font(ci === 3 || ci === 4 ? fMono : fRegular).fontSize(7.2);
        const h = doc.heightOfString(txt, {width: cols[ci].w - 8}) + 10;
        if (h > maxRowH) maxRowH = h;
      });

      if (y + maxRowH > maxY) {
        doc.addPage();
        y = drawTableHeader(38);
      }

      doc.rect(left, y, contentW, maxRowH).fill(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
      doc.moveTo(left, y + maxRowH).lineTo(left + contentW, y + maxRowH).lineWidth(0.5).stroke('#CBD5E1');

      let cx = left;
      colTexts.forEach((txt, ci) => {
        doc.font(ci === 3 ? fMono : ci === 0 ? fBold : fRegular).fontSize(7.2);
        doc.fillColor(ci === 4 && cc.compatibility === 'dai_cat' ? '#B45309' : '#1E293B');
        doc.text(txt, cx + 4, y + 5, {width: cols[ci].w - 8});
        cx += cols[ci].w;
      });
      y += maxRowH;
    });

    // Safe Footer pass without causing extra trailing blank pages
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      const savedMargins = doc.page.margins;
      doc.page.margins = {top: 0, bottom: 0, left: 0, right: 0};
      doc.font(fRegular).fontSize(7.5).fillColor('#64748B');
      doc.text(
        `THE DAIKY MIX · Timeline Phong Thủy ${state.profile.canChiYear} ${state.profile.birthYear} (${state.profile.napAm})`,
        left,
        pageH - 26,
        {lineBreak: false}
      );
      doc.text(`Trang ${i + 1} / ${range.count}`, pageW - right - 90, pageH - 26, {
        width: 90,
        align: 'right',
        lineBreak: false,
      });
      doc.page.margins = savedMargins;
    }

    doc.end();
  });
}

export async function buildTimelineDocxBuffer(
  state: FengShuiTimelineState,
  milestonesInput?: TimelineMilestone[]
): Promise<Buffer> {
  const milestones = Array.isArray(milestonesInput) && milestonesInput.length > 0 ? milestonesInput : state.milestones;
  const phaseMap = new Map(state.phases.map((p) => [p.id, p]));

  const borderThin = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  const cellBorders = {
    top: borderThin,
    bottom: borderThin,
    left: borderThin,
    right: borderThin,
  };

  const phaseRows = [
    new TableRow({
      tableHeader: true,
      children: ['Mã', 'Giai đoạn & Tên Phong thủy', 'Khung thời gian', 'Hành', 'Mục tiêu & Chỉ tiêu KPI'].map(
        (h, i) =>
          new TableCell({
            shading: {type: ShadingType.CLEAR, fill: '142238'},
            borders: cellBorders,
            width: {size: [8, 26, 16, 8, 42][i], type: WidthType.PERCENTAGE},
            children: [
              new Paragraph({
                children: [new TextRun({text: h, bold: true, color: 'FFFFFF', size: 18, font: 'Plus Jakarta Sans'})],
              }),
            ],
          })
      ),
    }),
    ...state.phases.map(
      (p, idx) =>
        new TableRow({
          children: [
            p.code,
            `${p.name}\n(${p.fengShuiTitle})`,
            p.dateRangeLabel,
            p.element,
            `${p.objective}\nKPI: ${p.focusKpi}`,
          ].map(
            (val, ci) =>
              new TableCell({
                shading: {type: ShadingType.CLEAR, fill: idx % 2 === 0 ? 'FFFFFF' : 'F8FAFC'},
                borders: cellBorders,
                width: {size: [8, 26, 16, 8, 42][ci], type: WidthType.PERCENTAGE},
                children: [
                  new Paragraph({
                    children: [new TextRun({text: val, size: 17, color: '1E293B', font: 'Plus Jakarta Sans'})],
                  }),
                ],
              })
          ),
        })
    ),
  ];

  const milestoneRows = [
    new TableRow({
      tableHeader: true,
      children: [
        'STT',
        'Cột mốc & Kết quả bàn giao',
        'Ngày BĐ – KT',
        'Can Chi & Đánh giá',
        'Giờ Hoàng Đạo & Hành',
        'Phụ trách · SKU · KPI',
      ].map(
        (h, i) =>
          new TableCell({
            shading: {type: ShadingType.CLEAR, fill: '142238'},
            borders: cellBorders,
            width: {size: [5, 31, 14, 16, 16, 18][i], type: WidthType.PERCENTAGE},
            children: [
              new Paragraph({
                children: [new TextRun({text: h, bold: true, color: 'FFFFFF', size: 17, font: 'Plus Jakarta Sans'})],
              }),
            ],
          })
      ),
    }),
    ...milestones.map((m, idx) => {
      const phase = phaseMap.get(m.phaseId);
      const cc = getDayCanChi(m.startDate);
      const cells = [
        String(idx + 1).padStart(2, '0'),
        `[${phase?.code || ''}] ${m.title}\nBàn giao: ${m.deliverable}\nPhong thủy: ${m.fengShuiNote}`,
        `${formatVnDate(m.startDate)}\n→ ${formatVnDate(m.endDate)}`,
        `${cc.fullCanChi} (${cc.dayElement})\n${cc.compatibilityLabel}\n${cc.relationTag}`,
        `Hành ${m.elementFocus}\n${m.recommendedHour}`,
        `${m.owner}\nSKU: ${m.targetSku}\nKPI: ${m.kpiTarget}\n[${STATUS_LABEL[m.status]}]`,
      ];

      return new TableRow({
        children: cells.map(
          (val, ci) =>
            new TableCell({
              shading: {type: ShadingType.CLEAR, fill: idx % 2 === 0 ? 'FFFFFF' : 'F8FAFC'},
              borders: cellBorders,
              width: {size: [5, 31, 14, 16, 16, 18][ci], type: WidthType.PERCENTAGE},
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: val,
                      size: 16,
                      bold: ci === 0,
                      color: ci === 3 && cc.compatibility === 'dai_cat' ? 'B45309' : '1E293B',
                      font: 'Plus Jakarta Sans',
                    }),
                  ],
                }),
              ],
            })
        ),
      });
    }),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {orientation: PageOrientation.LANDSCAPE},
            margin: {top: 720, bottom: 720, left: 720, right: 720},
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `THE DAIKY MIX · Timeline Phong Thủy ${state.profile.canChiYear} ${state.profile.birthYear}`,
                    size: 16,
                    color: '64748B',
                    font: 'Plus Jakarta Sans',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({text: 'Trang ', size: 16, color: '64748B'}),
                  new TextRun({children: [PageNumber.CURRENT], size: 16, color: '64748B'}),
                  new TextRun({text: ' / ', size: 16, color: '64748B'}),
                  new TextRun({children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B'}),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            children: [
              new TextRun({
                text: state.projectName,
                bold: true,
                size: 32,
                color: '142238',
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Paragraph({
            spacing: {after: 180},
            children: [
              new TextRun({
                text: `Bản mệnh chủ dự án: ${state.profile.canChiYear} (${state.profile.birthYear}) — ${state.profile.napAm} · Khung thời gian: ${state.horizonLabel}`,
                size: 20,
                color: 'B45309',
                bold: true,
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Paragraph({
            spacing: {after: 180},
            children: [
              new TextRun({
                text: `Tương hợp Ngũ hành thương hiệu: ${state.profile.businessSynergyNote}`,
                size: 18,
                color: '334155',
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Paragraph({
            spacing: {before: 120, after: 120},
            children: [
              new TextRun({
                text: `• Màu hợp mệnh: ${state.profile.luckyColors.join(' · ')}\n• Giờ Hoàng Đạo vượng Thủy/Kim: ${state.profile.goldenHours.join(' | ')}\n• Ngày Đại Cát: ${state.profile.harmoniousBranches.join(', ')} · Lưu ý tránh khởi sự lớn: ${state.profile.clashingBranch}`,
                size: 17,
                color: '1E293B',
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: {before: 240, after: 120},
            children: [
              new TextRun({
                text: '1. Tổng quan 5 Giai đoạn Ngũ hành (12/2026 – 12/2027)',
                bold: true,
                size: 24,
                color: '142238',
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Table({
            width: {size: 100, type: WidthType.PERCENTAGE},
            rows: phaseRows,
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            spacing: {before: 280, after: 120},
            children: [
              new TextRun({
                text: '2. Bảng Timeline Điều phối & Ngày Giờ Hoàng Đạo Chi tiết',
                bold: true,
                size: 24,
                color: '142238',
                font: 'Plus Jakarta Sans',
              }),
            ],
          }),
          new Table({
            width: {size: 100, type: WidthType.PERCENTAGE},
            rows: milestoneRows,
          }),
        ],
      },
    ],
  });

  const {Packer} = await import('docx');
  return Packer.toBuffer(doc);
}

export async function buildManualPdfBuffer(manual: TimelineManualDoc): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'portrait',
      margins: {top: 44, bottom: 48, left: 42, right: 42},
      bufferPages: true,
      info: {
        Title: manual.title || 'Sổ tay Tự Sửa Code — Web Timeline',
        Author: 'THE DAIKY MIX',
      },
    });

    const fRegular = resolveFont(FONT_REGULAR, 'Helvetica');
    const fBold = resolveFont(FONT_BOLD, 'Helvetica-Bold');
    const fMono = resolveFont(FONT_MONO, 'Courier');

    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const left = 42;
    const contentW = doc.page.width - 84;
    const maxY = doc.page.height - 54;

    doc.rect(left, 36, contentW, 74).fill('#142238');
    doc.rect(left, 110, contentW, 3).fill('#D6B779');
    doc.font(fBold).fontSize(8.5).fillColor('#D6B779');
    doc.text('THE DAIKY MIX · BẢN MỆNH ẤT DẬU 2005 (TUYỀN TRUNG THỦY)', left + 14, 46, {width: contentW - 28});
    doc.font(fBold).fontSize(15).fillColor('#FFFFFF');
    doc.text(manual.title || 'Sổ tay Tự Sửa Code', left + 14, 62, {width: contentW - 28});
    doc.font(fRegular).fontSize(8.5).fillColor('#CBD5E1');
    doc.text(manual.subtitle || '', left + 14, 86, {width: contentW - 28});

    let y = 126;
    const ensureSpace = (needed: number) => {
      if (y + needed > maxY) {
        doc.addPage();
        y = 44;
      }
    };

    manual.sections.forEach((sec, idx) => {
      ensureSpace(64);
      doc.font(fBold).fontSize(8.2).fillColor('#9A6B16');
      doc.text(`${String(idx + 1).padStart(2, '0')} · ${sec.category}`, left, y, {width: contentW});
      y = doc.y + 2;

      doc.font(fBold).fontSize(11).fillColor('#142238');
      doc.text(sec.title, left, y, {width: contentW});
      y = doc.y + 3;
      doc.rect(left, y, contentW, 1.2).fill('#D6B779');
      y += 6;

      doc.font(fMono).fontSize(7.8).fillColor('#1D4E89');
      doc.text(`File: ${sec.targetFile || '—'}  |  Vị trí: ${sec.lineRange || '—'}`, left, y, {width: contentW});
      y = doc.y + 5;

      if (sec.summary?.trim()) {
        doc.font(fRegular).fontSize(8.8);
        const h = doc.heightOfString(sec.summary, {width: contentW});
        ensureSpace(h + 6);
        doc.fillColor('#1E293B').text(sec.summary, left, y, {width: contentW, lineGap: 1.5});
        y = doc.y + 6;
      }

      const drawCodeBox = (label: string, code: string, accent: string, bg: string) => {
        if (!code?.trim()) return;
        doc.font(fBold).fontSize(8);
        ensureSpace(24);
        doc.fillColor('#142238').text(label, left, y, {width: contentW});
        y = doc.y + 3;

        doc.font(fMono).fontSize(7.5);
        const boxH = doc.heightOfString(code.trim(), {width: contentW - 18, lineGap: 1.4}) + 12;
        if (y + boxH > maxY) {
          doc.addPage();
          y = 44;
        }
        doc.rect(left, y, contentW, boxH).fillAndStroke(bg, '#CBD5E1');
        doc.rect(left, y, 3, boxH).fill(accent);
        doc.fillColor('#0F172A').text(code.trim(), left + 10, y + 6, {width: contentW - 18, lineGap: 1.4});
        y += boxH + 7;
      };

      drawCodeBox('Code hiện tại / Tham chiếu:', sec.currentCode, '#64748B', '#F8FAFC');
      drawCodeBox('Code mới / Thao tác thay thế:', sec.newCode, '#142238', '#F1F5F9');

      if (sec.notes?.trim()) {
        doc.font(fRegular).fontSize(8.2);
        const nh = doc.heightOfString(`Lưu ý: ${sec.notes.trim()}`, {width: contentW - 18}) + 10;
        ensureSpace(nh + 6);
        doc.rect(left, y, contentW, nh).fill('#FBF8F1');
        doc.rect(left, y, 3, nh).fill('#D6B779');
        doc.fillColor('#334155').text(`Lưu ý: ${sec.notes.trim()}`, left + 10, y + 5, {width: contentW - 18});
        y += nh + 10;
      } else {
        y += 6;
      }
    });

    const range = doc.bufferedPageRange();
    for (let p = 0; p < range.count; p++) {
      doc.switchToPage(p);
      doc.font(fRegular).fontSize(7.8).fillColor('#64748B');
      doc.text(
        `THE DAIKY MIX · ${manual.title}   |   Trang ${p + 1} / ${range.count}`,
        left,
        doc.page.height - 32,
        {width: contentW, align: 'center'}
      );
    }

    doc.end();
  });
}

export async function buildManualDocxBuffer(manual: TimelineManualDoc): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [
    new Table({
      width: {size: 100, type: WidthType.PERCENTAGE},
      rows: [
        new TableRow({
          children: [
            new TableCell({
              shading: {type: ShadingType.CLEAR, fill: '142238'},
              margins: {top: 200, bottom: 200, left: 240, right: 240},
              borders: {
                top: {style: BorderStyle.NONE},
                left: {style: BorderStyle.NONE},
                right: {style: BorderStyle.NONE},
                bottom: {style: BorderStyle.SINGLE, size: 20, color: 'D6B779'},
              },
              children: [
                new Paragraph({
                  spacing: {after: 60},
                  children: [
                    new TextRun({
                      text: 'THE DAIKY MIX · BẢN MỆNH ẤT DẬU 2005 (TUYỀN TRUNG THỦY)',
                      bold: true,
                      color: 'D6B779',
                      size: 17,
                      font: 'Arial',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: {after: 60},
                  children: [
                    new TextRun({
                      text: manual.title || 'Sổ tay Tự Sửa Code',
                      bold: true,
                      color: 'FFFFFF',
                      size: 30,
                      font: 'Arial',
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: manual.subtitle || '',
                      color: 'CBD5E1',
                      size: 18,
                      font: 'Arial',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    new Paragraph({text: '', spacing: {after: 120}}),
  ];

  manual.sections.forEach((sec, idx) => {
    children.push(
      new Paragraph({
        spacing: {before: 180, after: 40},
        children: [
          new TextRun({
            text: `${String(idx + 1).padStart(2, '0')} · ${sec.category}`,
            bold: true,
            color: '9A6B16',
            size: 18,
            font: 'Arial',
          }),
        ],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: {before: 0, after: 80},
        border: {bottom: {style: BorderStyle.SINGLE, size: 6, color: 'D6B779'}},
        children: [
          new TextRun({
            text: sec.title,
            bold: true,
            color: '142238',
            size: 24,
            font: 'Arial',
          }),
        ],
      }),
      new Paragraph({
        spacing: {after: 80},
        children: [
          new TextRun({text: 'File cần mở: ', bold: true, color: '475569', size: 18, font: 'Arial'}),
          new TextRun({text: sec.targetFile || '—', font: 'Consolas', bold: true, color: '1D4E89', size: 18}),
          new TextRun({text: '   |   Vị trí: ', bold: true, color: '475569', size: 18, font: 'Arial'}),
          new TextRun({text: sec.lineRange || '—', font: 'Consolas', color: '142238', size: 18}),
        ],
      })
    );

    if (sec.summary?.trim()) {
      children.push(
        new Paragraph({
          spacing: {after: 100},
          children: [new TextRun({text: sec.summary.trim(), color: '1E293B', size: 20, font: 'Arial'})],
        })
      );
    }

    const pushCodeBox = (label: string, code: string, fillHex: string, borderHex: string) => {
      if (!code?.trim()) return;
      children.push(
        new Paragraph({
          spacing: {before: 60, after: 40},
          children: [new TextRun({text: label, bold: true, color: '142238', size: 18, font: 'Arial'})],
        }),
        new Table({
          width: {size: 100, type: WidthType.PERCENTAGE},
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  shading: {type: ShadingType.CLEAR, fill: fillHex},
                  margins: {top: 90, bottom: 90, left: 130, right: 130},
                  borders: {
                    top: {style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1'},
                    bottom: {style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1'},
                    right: {style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1'},
                    left: {style: BorderStyle.SINGLE, size: 14, color: borderHex},
                  },
                  children: code
                    .trim()
                    .split('\n')
                    .map(
                      (line) =>
                        new Paragraph({
                          spacing: {before: 0, after: 20},
                          children: [new TextRun({text: line || ' ', font: 'Consolas', size: 17, color: '0F172A'})],
                        })
                    ),
                }),
              ],
            }),
          ],
        })
      );
    };

    pushCodeBox('Code hiện tại / Tham chiếu:', sec.currentCode, 'F8FAFC', '64748B');
    pushCodeBox('Code mới / Thao tác thay thế:', sec.newCode, 'F1F5F9', '142238');

    if (sec.notes?.trim()) {
      children.push(
        new Paragraph({
          spacing: {before: 80, after: 120},
          shading: {type: ShadingType.CLEAR, fill: 'FBF8F1'},
          border: {left: {style: BorderStyle.SINGLE, size: 14, color: 'D6B779'}},
          indent: {left: 100},
          children: [
            new TextRun({text: 'Lưu ý: ', bold: true, color: '142238', size: 19, font: 'Arial'}),
            new TextRun({text: sec.notes.trim(), color: '334155', size: 19, font: 'Arial'}),
          ],
        })
      );
    }
  });

  const doc = new Document({
    sections: [
      {
        properties: {page: {margin: {top: 850, right: 800, bottom: 850, left: 800}}},
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'THE DAIKY MIX · Sổ tay Tự Sửa Code Web Timeline (Ất Dậu 2005)',
                    size: 16,
                    color: '64748B',
                    font: 'Arial',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({text: 'Trang ', size: 16, color: '64748B', font: 'Arial'}),
                  new TextRun({children: [PageNumber.CURRENT], bold: true, size: 16, color: '142238', font: 'Arial'}),
                  new TextRun({text: ' / ', size: 16, color: '64748B', font: 'Arial'}),
                  new TextRun({children: [PageNumber.TOTAL_PAGES], bold: true, size: 16, color: '142238', font: 'Arial'}),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const {Packer} = await import('docx');
  return Packer.toBuffer(doc);
}
