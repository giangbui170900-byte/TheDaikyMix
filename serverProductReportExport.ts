import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import PDFDocument from 'pdfkit';
import {
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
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
  MarketDifferentiationRow,
  ReportProductSpec,
  ReportUserReviewState,
  ReportViewMode,
  SupplierVettingStep,
  WinWinBusinessModel,
} from './src/types/productReport';
import {
  DEFAULT_REPORT_REVIEW_STATE,
  DEFAULT_RMB_TO_VND,
  MARKET_DIFFERENTIATION_ROWS,
  REPORT_PRODUCTS,
  SUPPLIER_VETTING_STEPS,
  WIN_WIN_MODELS,
} from './src/data/productReportData';
import {
  getDimensionalWeightGram,
  getProductModeCogsVnd,
} from './src/utils/productReportFinance';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FONT_REGULAR = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';

const DECISION_LABEL: Record<string, string> = {
  approved_sample: 'Duyệt nhập mẫu',
  watchlist: 'Theo dõi thêm',
  rejected: 'Tạm loại',
};

function resolveFont(preferred: string, fallback = 'Helvetica'): string {
  return fs.existsSync(preferred) ? preferred : fallback;
}

function fmtVnd(amount: number): string {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')}đ`;
}

function resolveImageFile(src: string): string | null {
  if (!src || src.startsWith('data:')) return null;
  const rel = src.replace(/^\/+/, '');
  const candidates = [
    path.resolve(__dirname, rel),
    path.resolve(__dirname, 'public', rel),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

export interface ProductReportExportPayload {
  products?: ReportProductSpec[];
  marketRows?: MarketDifferentiationRow[];
  winWinModels?: WinWinBusinessModel[];
  vettingSteps?: SupplierVettingStep[];
  reviewState?: ReportUserReviewState;
  mode?: ReportViewMode;
  rmbRate?: number;
}

export async function buildProductReportPdfBuffer(
  payload?: ProductReportExportPayload
): Promise<Buffer> {
  const products =
    Array.isArray(payload?.products) && payload.products.length > 0
      ? payload.products
      : REPORT_PRODUCTS;
  const marketRows =
    Array.isArray(payload?.marketRows) && payload.marketRows.length > 0
      ? payload.marketRows
      : MARKET_DIFFERENTIATION_ROWS;
  const winWinModels =
    Array.isArray(payload?.winWinModels) && payload.winWinModels.length > 0
      ? payload.winWinModels
      : WIN_WIN_MODELS;
  const vettingSteps =
    Array.isArray(payload?.vettingSteps) && payload.vettingSteps.length > 0
      ? payload.vettingSteps
      : SUPPLIER_VETTING_STEPS;
  const reviewState = payload?.reviewState || DEFAULT_REPORT_REVIEW_STATE;
  const isPartner = payload?.mode === 'partner';
  const rmbRate = Number(payload?.rmbRate || DEFAULT_RMB_TO_VND);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'portrait',
      margins: {top: 40, bottom: 44, left: 36, right: 36},
      bufferPages: true,
      info: {
        Title: isPartner
          ? 'THE DAIKY MIX — Hồ sơ Sản phẩm & Hợp tác B2B/Creator'
          : 'THE DAIKY MIX — Báo cáo Chiến lược Sản phẩm Mới & Mô hình Win-to-Win',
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

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const left = 36;
    const contentW = pageW - left * 2;
    const maxY = pageH - 52;

    let y = 34;
    const ensureSpace = (needed: number) => {
      if (y + needed > maxY) {
        doc.addPage();
        y = 40;
      }
    };

    // COVER BANNER
    doc.rect(left, y, contentW, 82).fill('#142238');
    doc.rect(left, y + 79, contentW, 3).fill('#D6B779');
    doc.font(fBold).fontSize(8.5).fillColor('#D6B779');
    doc.text(
      isPartner
        ? 'THE DAIKY MIX · HỒ SƠ HỢP TÁC B2B & CREATOR (ĐÃ ẨN GIÁ VỐN NỘI BỘ)'
        : 'THE DAIKY MIX · EXECUTIVE PRODUCT INTELLIGENCE REPORT',
      left + 16,
      y + 14,
      {width: contentW - 32}
    );
    doc.font(fBold).fontSize(15).fillColor('#FFFFFF');
    doc.text(
      isPartner
        ? 'Danh mục Quà tặng Cá nhân hóa & Chương trình Win-to-Win'
        : 'Báo cáo Sản phẩm Mới, So sánh Đặt sẵn vs Tự ghép, SWOT & Duyệt NCC',
      left + 16,
      y + 29,
      {width: contentW - 32}
    );
    doc.font(fRegular).fontSize(8.5).fillColor('#CBD5E1');
    doc.text(
      isPartner
        ? `Trọn bộ 6 dòng sản phẩm quà tặng · Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`
        : `4 dòng từ 11 ảnh gửi kèm + 2 sản phẩm mới (Non-LumiCube) · Tỷ giá tính: ${rmbRate.toLocaleString('vi-VN')}đ/RMB · ${new Date().toLocaleDateString('vi-VN')}`,
      left + 16,
      y + 54,
      {width: contentW - 32}
    );
    y += 98;

    // SECTION I: PRODUCT PROFILES + PHOTOS
    doc.font(fBold).fontSize(12).fillColor('#142238');
    doc.text('I. Hồ sơ Chi tiết 6 Dòng Sản phẩm & Hình ảnh Minh họa', left, y);
    y = doc.y + 4;
    doc.rect(left, y, contentW, 1.5).fill('#D6B779');
    y += 10;

    products.forEach((p, idx) => {
      ensureSpace(isPartner ? 185 : 255);
      const decision = DECISION_LABEL[reviewState.decisions[p.id] || 'watchlist'] || 'Theo dõi thêm';
      const note = reviewState.notes[p.id] || '';
      const strategy = reviewState.sourcingStrategyBySku?.[p.id] || p.turnkeyVsHybrid.recommendedMode;
      const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
      const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);

      doc.font(fBold).fontSize(8).fillColor('#9A6B16');
      doc.text(
        isPartner
          ? `${idx + 1}. ${p.groupLabel}  ·  ${p.code}`
          : `${idx + 1}. ${p.groupLabel}  ·  ${p.code}  ·  [${decision}]`,
        left,
        y,
        {width: contentW}
      );
      y = doc.y + 2;

      doc.font(fBold).fontSize(11.5).fillColor('#142238');
      doc.text(p.name, left, y, {width: contentW});
      y = doc.y + 3;

      const textStartX = left + 166;
      const textW = contentW - 166;
      const cardTop = y;

      const mainImgPath = resolveImageFile(p.gallery[0]?.src || '');
      if (mainImgPath) {
        try {
          doc.image(mainImgPath, left, cardTop, {fit: [152, 114]});
        } catch {
          doc.rect(left, cardTop, 152, 114).stroke('#CBD5E1');
        }
      }

      doc.font(fRegular).fontSize(8.3).fillColor('#334155');
      doc.text(p.tagline, textStartX, cardTop, {width: textW});
      let ty = doc.y + 4;

      doc.font(fMono).fontSize(7.8).fillColor('#142238');
      if (isPartner) {
        doc.text(
          `Giá bán lẻ: ${fmtVnd(p.retailPriceVnd)}  |  Giá B2B (≥50 hộp): ${fmtVnd(p.b2bPriceVnd)}  |  Khắc tên/Logo: 0đ`,
          textStartX,
          ty,
          {width: textW}
        );
      } else {
        doc.text(
          `1688: ${p.rmbMin}–${p.rmbMax} ¥  |  Đặt sẵn: ${fmtVnd(turnkeyVnd)} vs Tự ghép: ${fmtVnd(hybridVnd)}  |  Bán lẻ: ${fmtVnd(p.retailPriceVnd)} · CM2: ${p.estimatedCm2Pct}%`,
          textStartX,
          ty,
          {width: textW}
        );
      }
      ty = doc.y + 4;

      doc.font(fRegular).fontSize(8).fillColor('#334155');
      doc.text(
        isPartner
          ? `Kích thước: ${p.dimensions} (${p.weightGram}g)`
          : `Kích thước: ${p.dimensions} (${p.weightGram}g thật / ${getDimensionalWeightGram(p)}g quy đổi)`,
        textStartX,
        ty,
        {width: textW}
      );
      ty = doc.y + 2;
      doc.text(`Vật liệu: ${p.materials}`, textStartX, ty, {width: textW});
      ty = doc.y + 2;
      doc.text(`Điểm mạnh: ${p.highlights[0] || ''}`, textStartX, ty, {width: textW});
      if (!isPartner) {
        ty = doc.y + 2;
        doc.fillColor('#B91C1C').text(`Rủi ro cần kiểm: ${p.riskWarnings[0] || ''}`, textStartX, ty, {width: textW});
      }
      ty = doc.y + 3;

      y = Math.max(cardTop + 120, ty + 4);

      if (!isPartner) {
        doc.font(fBold).fontSize(8).fillColor('#142238');
        doc.text(
          `Chiến lược chọn (${strategy === 'turnkey' ? 'Đặt làm sẵn 1688' : 'Tự ghép VN'} · Tiết kiệm ${p.turnkeyVsHybrid.hybridLeadDays - p.turnkeyVsHybrid.turnkeyLeadDays} ngày): ${p.turnkeyVsHybrid.actionNote}`,
          left,
          y,
          {width: contentW}
        );
        y = doc.y + 4;

        doc.font(fMono).fontSize(7.6).fillColor('#1D4E89');
        doc.text(`Từ khóa 1688: ${p.keywords1688.join('  |  ')}`, left, y, {width: contentW});
        y = doc.y + 4;

        doc.font(fRegular).fontSize(8).fillColor('#334155');
        doc.text(
          `SWOT cốt lõi — SO: ${p.swot.actions.so}  |  WT (Hóa giải rủi ro): ${p.swot.actions.wt}`,
          left,
          y,
          {width: contentW}
        );
        y = doc.y + 4;

        const logs = reviewState.supplierLogs?.[p.id] || [];
        if (logs.length > 0) {
          doc.font(fRegular).fontSize(7.8).fillColor('#1D4E89');
          doc.text(
            `Xưởng đã lưu: ${logs.map((l) => `${l.shopName} (${l.quotedRmb} RMB / MOQ ${l.moq})`).join(' · ')}`,
            left,
            y,
            {width: contentW}
          );
          y = doc.y + 4;
        }

        if (note) {
          doc.font(fBold).fontSize(8).fillColor('#142238');
          doc.text(`Ghi chú đánh giá: ${note}`, left, y, {width: contentW});
          y = doc.y + 4;
        }
      }

      doc.rect(left, y + 2, contentW, 0.7).fill('#E2E8F0');
      y += 10;
    });

    // SECTION II: MARKET DIFFERENTIATION
    ensureSpace(160);
    doc.font(fBold).fontSize(12).fillColor('#142238');
    doc.text('II. Điểm Khác biệt Thị trường (4 Phân khúc)', left, y);
    y = doc.y + 4;
    doc.rect(left, y, contentW, 1.5).fill('#D6B779');
    y += 10;

    marketRows.forEach((row) => {
      ensureSpace(64);
      doc.font(fBold).fontSize(8.5).fillColor('#142238').text(row.criterion, left, y, {width: contentW});
      y = doc.y + 2;
      doc.font(fRegular).fontSize(8).fillColor('#475569');
      doc.text(`· Giá rẻ TMĐT: ${row.cheapGeneric}`, left + 8, y, {width: contentW - 8});
      y = doc.y + 1;
      doc.text(`· Nhóm A (Gửi kèm): ${row.attachedGroupSummary}`, left + 8, y, {width: contentW - 8});
      y = doc.y + 1;
      doc.fillColor('#142238').text(`· Nhóm B (Mới đề xuất): ${row.newProposalSummary}`, left + 8, y, {
        width: contentW - 8,
      });
      y = doc.y + 6;
    });

    // SECTION III: 4 WIN-TO-WIN MODELS
    ensureSpace(140);
    doc.font(fBold).fontSize(12).fillColor('#142238');
    doc.text('III. 4 Mô hình Kinh doanh Win-to-Win', left, y);
    y = doc.y + 4;
    doc.rect(left, y, contentW, 1.5).fill('#D6B779');
    y += 10;

    winWinModels.forEach((m) => {
      ensureSpace(88);
      doc.font(fBold).fontSize(9.2).fillColor('#142238').text(m.title, left, y, {width: contentW});
      y = doc.y + 2;
      doc.font(fRegular).fontSize(8).fillColor('#334155');
      if (!isPartner) {
        doc.text(`· THE DAIKY MIX thắng: ${m.theDaikyMixWins.join(' ')}`, left + 8, y, {width: contentW - 8});
        y = doc.y + 2;
      }
      doc.text(`· Đối tác / Khách thắng: ${m.partnerWins.join(' ')}`, left + 8, y, {width: contentW - 8});
      y = doc.y + 2;
      doc.fillColor('#9A6B16').text(`· Bảo vệ đôi bên: ${m.fairnessGuardrails.join(' ')}`, left + 8, y, {
        width: contentW - 8,
      });
      y = doc.y + 8;
    });

    // SECTION IV: TURNKEY VS HYBRID + 7-STEP SUPPLIER VETTING (INTERNAL ONLY)
    if (!isPartner) {
      ensureSpace(150);
      doc.font(fBold).fontSize(12).fillColor('#142238');
      doc.text('IV. So sánh Đặt Làm Sẵn (1688) vs Tự Ghép Tại VN & Quy trình Duyệt NCC', left, y);
      y = doc.y + 4;
      doc.rect(left, y, contentW, 1.5).fill('#D6B779');
      y += 10;

      products.forEach((p) => {
        ensureSpace(48);
        const tv = p.turnkeyVsHybrid;
        const tVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
        const hVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);
        doc.font(fBold).fontSize(8.2).fillColor('#142238');
        doc.text(
          `${p.code}: Đặt sẵn ${fmtVnd(tVnd)} (${tv.turnkeyLeadDays}d, ${tv.turnkeyMinutesPerUnit}p) vs Tự ghép ${fmtVnd(hVnd)} (${tv.hybridLeadDays}d, ${tv.hybridMinutesPerUnit}p) -> ${tv.verdictLabel}`,
          left,
          y,
          {width: contentW}
        );
        y = doc.y + 2;
        doc.font(fRegular).fontSize(7.8).fillColor('#334155');
        doc.text(tv.actionNote, left + 8, y, {width: contentW - 8});
        y = doc.y + 5;
      });

      y += 4;
      vettingSteps.forEach((s) => {
        ensureSpace(64);
        const doneSkus = products
          .filter((p) => Boolean(reviewState.vettingBySku?.[p.id]?.[s.stepNo]))
          .map((p) => p.code);
        const badge = doneSkus.length > 0 ? `[Đạt ở: ${doneSkus.join(', ')}]` : '[Chưa test SKU nào]';
        doc.font(fBold).fontSize(8.5).fillColor('#142238');
        doc.text(`${s.stepNo}: ${s.title}  ${badge}`, left, y, {width: contentW});
        y = doc.y + 2;
        doc.font(fRegular).fontSize(8).fillColor('#334155');
        doc.text(`Cách kiểm: ${s.checkFocus}`, left + 8, y, {width: contentW - 8});
        y = doc.y + 1;
        doc.text(`Tiêu chuẩn đạt: ${s.passCriteria}`, left + 8, y, {width: contentW - 8});
        y = doc.y + 1;
        doc.fillColor('#B91C1C').text(`Loại ngay nếu: ${s.redFlagToReject}`, left + 8, y, {width: contentW - 8});
        y = doc.y + 7;
      });
    }

    const range = doc.bufferedPageRange();
    for (let p = 0; p < range.count; p++) {
      doc.switchToPage(p);
      doc.font(fRegular).fontSize(7.8).fillColor('#64748B');
      doc.text(
        isPartner
          ? `THE DAIKY MIX · Hồ sơ Quà tặng & Hợp tác B2B/KOC   |   Trang ${p + 1} / ${range.count}`
          : `THE DAIKY MIX · Báo cáo Chiến lược Sản phẩm Mới   |   Trang ${p + 1} / ${range.count}`,
        left,
        doc.page.height - 32,
        {width: contentW, align: 'center'}
      );
    }

    doc.end();
  });
}

export async function buildProductReportDocxBuffer(
  payload?: ProductReportExportPayload
): Promise<Buffer> {
  const products =
    Array.isArray(payload?.products) && payload.products.length > 0
      ? payload.products
      : REPORT_PRODUCTS;
  const marketRows =
    Array.isArray(payload?.marketRows) && payload.marketRows.length > 0
      ? payload.marketRows
      : MARKET_DIFFERENTIATION_ROWS;
  const winWinModels =
    Array.isArray(payload?.winWinModels) && payload.winWinModels.length > 0
      ? payload.winWinModels
      : WIN_WIN_MODELS;
  const vettingSteps =
    Array.isArray(payload?.vettingSteps) && payload.vettingSteps.length > 0
      ? payload.vettingSteps
      : SUPPLIER_VETTING_STEPS;
  const reviewState = payload?.reviewState || DEFAULT_REPORT_REVIEW_STATE;
  const rmbRate = Number(payload?.rmbRate || DEFAULT_RMB_TO_VND);

  const children: (Paragraph | Table)[] = [
    new Table({
      width: {size: 100, type: WidthType.PERCENTAGE},
      rows: [
        new TableRow({
          children: [
            new TableCell({
              shading: {type: ShadingType.CLEAR, fill: '142238'},
              margins: {top: 220, bottom: 220, left: 260, right: 260},
              borders: {
                top: {style: BorderStyle.NONE},
                left: {style: BorderStyle.NONE},
                right: {style: BorderStyle.NONE},
                bottom: {style: BorderStyle.SINGLE, size: 22, color: 'D6B779'},
              },
              children: [
                new Paragraph({
                  spacing: {after: 60},
                  children: [
                    new TextRun({
                      text: 'THE DAIKY MIX · BÁO CÁO CHIẾN LƯỢC SẢN PHẨM MỚI (NÂNG CẤP)',
                      bold: true,
                      color: 'D6B779',
                      size: 18,
                      font: 'Arial',
                    }),
                  ],
                }),
                new Paragraph({
                  spacing: {after: 60},
                  children: [
                    new TextRun({
                      text: 'Thẩm định 4 Dòng Gửi Kèm (11 Ảnh), 2 SP Mới (Non-LumiCube) & So sánh Đặt sẵn vs Tự ghép',
                      bold: true,
                      color: 'FFFFFF',
                      size: 28,
                      font: 'Arial',
                    }),
                  ],
                }),
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `Bao gồm Hình ảnh Chi tiết, Khác biệt Thị trường, SWOT, 4 Mô hình Win-to-Win, Quy trình Duyệt NCC theo SKU & Bảng Chi phí (Tỷ giá ${rmbRate.toLocaleString('vi-VN')}đ/RMB)`,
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
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: {before: 120, after: 100},
      children: [
        new TextRun({
          text: 'I. Hồ sơ Chi tiết Sản phẩm & Hình ảnh Minh họa',
          bold: true,
          color: '142238',
          size: 26,
          font: 'Arial',
        }),
      ],
    }),
  ];

  products.forEach((p, idx) => {
    const decision = DECISION_LABEL[reviewState.decisions[p.id] || 'watchlist'] || 'Theo dõi thêm';
    const note = reviewState.notes[p.id] || '';
    const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
    const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);

    children.push(
      new Paragraph({
        spacing: {before: 140, after: 40},
        children: [
          new TextRun({
            text: `${idx + 1}. ${p.groupLabel} · ${p.code} · [${decision}]`,
            bold: true,
            color: '9A6B16',
            size: 18,
            font: 'Arial',
          }),
        ],
      }),
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: {after: 60},
        children: [
          new TextRun({text: p.name, bold: true, color: '142238', size: 24, font: 'Arial'}),
        ],
      }),
      new Paragraph({
        spacing: {after: 80},
        children: [
          new TextRun({text: p.tagline, color: '475569', size: 20, font: 'Arial'}),
        ],
      })
    );

    const imgFile = resolveImageFile(p.gallery[0]?.src || '');
    if (imgFile) {
      try {
        const imgBuf = fs.readFileSync(imgFile);
        const imgType = imgFile.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
        children.push(
          new Paragraph({
            spacing: {after: 60},
            children: [
              new ImageRun({
                data: imgBuf,
                transformation: {width: 300, height: 225},
                type: imgType,
              }),
            ],
          }),
          new Paragraph({
            spacing: {after: 100},
            children: [
              new TextRun({
                text: `${p.gallery[0].figLabel} — ${p.gallery[0].caption}`,
                italics: true,
                color: '64748B',
                size: 17,
                font: 'Arial',
              }),
            ],
          })
        );
      } catch {
        // Skip unreadable image silently
      }
    }

    children.push(
      new Paragraph({
        spacing: {after: 60},
        children: [
          new TextRun({
            text: `Kích thước: ${p.dimensions} (${p.weightGram}g / quy đổi ${getDimensionalWeightGram(p)}g)  |  1688: ${p.rmbMin}–${p.rmbMax} RMB  |  Đặt sẵn: ${fmtVnd(turnkeyVnd)} vs Tự ghép: ${fmtVnd(hybridVnd)}  |  Bán lẻ: ${fmtVnd(p.retailPriceVnd)} (B2B: ${fmtVnd(p.b2bPriceVnd)})  |  CM2: ${p.estimatedCm2Pct}%`,
            bold: true,
            color: '142238',
            size: 19,
            font: 'Arial',
          }),
        ],
      }),
      new Paragraph({
        spacing: {after: 60},
        children: [
          new TextRun({
            text: p.turnkeyVsHybrid.actionNote,
            bold: true,
            color: '15803D',
            size: 18,
            font: 'Arial',
          }),
        ],
      }),
      new Paragraph({
        spacing: {after: 60},
        children: [
          new TextRun({
            text: `Từ khóa tìm nguồn 1688: ${p.keywords1688.join('  |  ')}`,
            color: '1D4E89',
            size: 18,
            font: 'Arial',
          }),
        ],
      })
    );

    children.push(
      new Table({
        width: {size: 100, type: WidthType.PERCENTAGE},
        rows: [
          new TableRow({
            children: ['Hạng mục chi phí', 'Nguồn cung', 'Giá RMB', 'Ước tính VNĐ'].map(
              (hdr) =>
                new TableCell({
                  shading: {type: ShadingType.CLEAR, fill: '142238'},
                  margins: {top: 80, bottom: 80, left: 100, right: 100},
                  children: [
                    new Paragraph({
                      children: [new TextRun({text: hdr, bold: true, color: 'FFFFFF', size: 18, font: 'Arial'})],
                    }),
                  ],
                })
            ),
          }),
          ...p.costBreakdown.map(
            (c) =>
              new TableRow({
                children: [c.item, c.source, c.rmbRange || '—', fmtVnd(c.vndCost)].map(
                  (cellText) =>
                    new TableCell({
                      margins: {top: 70, bottom: 70, left: 100, right: 100},
                      children: [
                        new Paragraph({
                          children: [new TextRun({text: cellText, color: '1E293B', size: 18, font: 'Arial'})],
                        }),
                      ],
                    })
                ),
              })
          ),
        ],
      }),
      new Paragraph({
        spacing: {before: 80, after: 40},
        children: [
          new TextRun({
            text: `SWOT — Điểm mạnh: ${p.swot.strengths.join(' ')} | Điểm yếu: ${p.swot.weaknesses.join(' ')} | Chiến lược SO: ${p.swot.actions.so} | Hóa giải WT: ${p.swot.actions.wt}`,
            color: '334155',
            size: 18,
            font: 'Arial',
          }),
        ],
      })
    );

    if (note) {
      children.push(
        new Paragraph({
          spacing: {after: 100},
          children: [
            new TextRun({
              text: `Ghi chú đánh giá nội bộ: ${note}`,
              bold: true,
              color: '1D4E89',
              size: 18,
              font: 'Arial',
            }),
          ],
        })
      );
    }
  });

  // SECTION II: TURNKEY VS HYBRID TABLE
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: {before: 200, after: 100},
      children: [
        new TextRun({
          text: 'II. So Sánh Đặt Làm Sẵn (Turnkey 1688) vs Tự Ghép Tại VN (Hybrid)',
          bold: true,
          color: '142238',
          size: 26,
          font: 'Arial',
        }),
      ],
    }),
    new Table({
      width: {size: 100, type: WidthType.PERCENTAGE},
      rows: [
        new TableRow({
          children: ['Mã SKU', 'Đặt làm sẵn', 'Tự ghép VN', 'Nhanh & Dễ hơn', 'Note Hành Động'].map(
            (hdr) =>
              new TableCell({
                shading: {type: ShadingType.CLEAR, fill: '142238'},
                margins: {top: 80, bottom: 80, left: 80, right: 80},
                children: [
                  new Paragraph({
                    children: [new TextRun({text: hdr, bold: true, color: 'FFFFFF', size: 17, font: 'Arial'})],
                  }),
                ],
              })
          ),
        }),
        ...products.map((p) => {
          const tv = p.turnkeyVsHybrid;
          return new TableRow({
            children: [
              p.code,
              `${fmtVnd(getProductModeCogsVnd(p, 'turnkey', rmbRate))} (${tv.turnkeyLeadDays}d / ${tv.turnkeyMinutesPerUnit}p)`,
              `${fmtVnd(getProductModeCogsVnd(p, 'hybrid', rmbRate))} (${tv.hybridLeadDays}d / ${tv.hybridMinutesPerUnit}p)`,
              tv.verdictLabel,
              tv.actionNote,
            ].map(
              (val, colIdx) =>
                new TableCell({
                  margins: {top: 70, bottom: 70, left: 80, right: 80},
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: val,
                          bold: colIdx === 0 || colIdx === 3,
                          color: colIdx === 3 ? '15803D' : '1E293B',
                          size: 16,
                          font: 'Arial',
                        }),
                      ],
                    }),
                  ],
                })
            ),
          });
        }),
      ],
    })
  );

  // SECTION III: MARKET DIFFERENTIATION
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: {before: 200, after: 100},
      children: [
        new TextRun({text: 'III. Điểm Khác biệt Thị trường', bold: true, color: '142238', size: 26, font: 'Arial'}),
      ],
    }),
    new Table({
      width: {size: 100, type: WidthType.PERCENTAGE},
      rows: [
        new TableRow({
          children: ['Tiêu chí', 'Hàng giá rẻ TMĐT', 'Hàng ngoại cao cấp', 'Nhóm A (Gửi kèm)', 'Nhóm B (Mới đề xuất)'].map(
            (hdr) =>
              new TableCell({
                shading: {type: ShadingType.CLEAR, fill: '142238'},
                margins: {top: 80, bottom: 80, left: 90, right: 90},
                children: [
                  new Paragraph({
                    children: [new TextRun({text: hdr, bold: true, color: 'FFFFFF', size: 17, font: 'Arial'})],
                  }),
                ],
              })
          ),
        }),
        ...marketRows.map(
          (row) =>
            new TableRow({
              children: [
                row.criterion,
                row.cheapGeneric,
                row.importedLuxury,
                row.attachedGroupSummary,
                row.newProposalSummary,
              ].map(
                (val, colIdx) =>
                  new TableCell({
                    margins: {top: 70, bottom: 70, left: 90, right: 90},
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: val,
                            bold: colIdx === 0 || colIdx === 4,
                            color: '1E293B',
                            size: 17,
                            font: 'Arial',
                          }),
                        ],
                      }),
                    ],
                  })
              ),
            })
        ),
      ],
    })
  );

  // SECTION IV: 4 WIN-TO-WIN MODELS
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: {before: 200, after: 100},
      children: [
        new TextRun({
          text: 'IV. 4 Mô hình Kinh doanh Win-to-Win',
          bold: true,
          color: '142238',
          size: 26,
          font: 'Arial',
        }),
      ],
    })
  );

  winWinModels.forEach((m) => {
    children.push(
      new Paragraph({
        spacing: {before: 100, after: 40},
        children: [new TextRun({text: m.title, bold: true, color: '142238', size: 22, font: 'Arial'})],
      }),
      new Paragraph({
        spacing: {after: 40},
        children: [
          new TextRun({text: `THE DAIKY MIX nhận: ${m.theDaikyMixWins.join(' ')}`, color: '334155', size: 18, font: 'Arial'}),
        ],
      }),
      new Paragraph({
        spacing: {after: 40},
        children: [
          new TextRun({text: `Đối tác / Khách nhận: ${m.partnerWins.join(' ')}`, color: '15803D', size: 18, font: 'Arial'}),
        ],
      }),
      new Paragraph({
        spacing: {after: 80},
        children: [
          new TextRun({
            text: `Nguyên tắc công bằng: ${m.fairnessGuardrails.join(' ')}`,
            color: '9A6B16',
            size: 18,
            font: 'Arial',
          }),
        ],
      })
    );
  });

  // SECTION V: 7-STEP SUPPLIER VETTING
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: {before: 200, after: 100},
      children: [
        new TextRun({
          text: 'V. Quy trình 7 Bước Tìm & Duyệt Nhà Cung Cấp 1688 / Xưởng VN',
          bold: true,
          color: '142238',
          size: 26,
          font: 'Arial',
        }),
      ],
    }),
    new Table({
      width: {size: 100, type: WidthType.PERCENTAGE},
      rows: [
        new TableRow({
          children: ['Bước', 'Nội dung kiểm tra', 'Tiêu chuẩn đạt', 'Dấu hiệu loại ngay'].map(
            (hdr) =>
              new TableCell({
                shading: {type: ShadingType.CLEAR, fill: '142238'},
                margins: {top: 80, bottom: 80, left: 90, right: 90},
                children: [
                  new Paragraph({
                    children: [new TextRun({text: hdr, bold: true, color: 'FFFFFF', size: 17, font: 'Arial'})],
                  }),
                ],
              })
          ),
        }),
        ...vettingSteps.map(
          (s) =>
            new TableRow({
              children: [s.stepNo, `${s.title} — ${s.checkFocus}`, s.passCriteria, s.redFlagToReject].map(
                (val, cIdx) =>
                  new TableCell({
                    margins: {top: 70, bottom: 70, left: 90, right: 90},
                    children: [
                      new Paragraph({
                        children: [
                          new TextRun({
                            text: val,
                            bold: cIdx === 0,
                            color: cIdx === 3 ? 'B91C1C' : '1E293B',
                            size: 17,
                            font: 'Arial',
                          }),
                        ],
                      }),
                    ],
                  })
              ),
            })
        ),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {size: {orientation: PageOrientation.PORTRAIT}},
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: 'THE DAIKY MIX · Báo cáo Chiến lược Sản phẩm Mới & Win-to-Win',
                    color: '64748B',
                    size: 16,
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
                children: [
                  new TextRun({text: 'Trang ', color: '64748B', size: 16, font: 'Arial'}),
                  new TextRun({children: [PageNumber.CURRENT], color: '64748B', size: 16, font: 'Arial'}),
                  new TextRun({text: ' / ', color: '64748B', size: 16, font: 'Arial'}),
                  new TextRun({children: [PageNumber.TOTAL_PAGES], color: '64748B', size: 16, font: 'Arial'}),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(doc);
}
