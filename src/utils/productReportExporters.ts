import type {
  MarketDifferentiationRow,
  ReportProductSpec,
  ReportUserReviewState,
  ReportViewMode,
  SupplierVettingStep,
  WinWinBusinessModel,
} from '../types/productReport';
import {callGas, isRunningInGas} from './gasBridge';
import {
  getBillableWeightKg,
  getDimensionalWeightGram,
  getProductModeCogsVnd,
} from './productReportFinance';

const DECISION_LABELS: Record<string, string> = {
  approved_sample: 'Duyệt nhập mẫu',
  watchlist: 'Theo dõi thêm',
  rejected: 'Tạm loại',
};

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsv(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function fmtVnd(amount: number): string {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')}đ`;
}

function buildPrintableHtml(
  products: ReportProductSpec[],
  marketRows: MarketDifferentiationRow[],
  winWinModels: WinWinBusinessModel[],
  vettingSteps: SupplierVettingStep[],
  reviewState: ReportUserReviewState,
  mode: ReportViewMode = 'internal',
  rmbRate = 3700
): string {
  const isPartner = mode === 'partner';

  const prodSections = products
    .map((p, idx) => {
      const dec = DECISION_LABELS[reviewState.decisions[p.id] || 'watchlist'] || 'Theo dõi thêm';
      const note = reviewState.notes[p.id] || '';
      const strategy = reviewState.sourcingStrategyBySku?.[p.id] || p.turnkeyVsHybrid.recommendedMode;
      const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
      const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);

      if (isPartner) {
        return `
          <div style="page-break-inside:avoid;margin-bottom:16px;border:1px solid #cbd5e1;border-radius:8px;padding:12px;">
            <div style="font-size:10px;color:#9a6b16;font-weight:bold;text-transform:uppercase;">
              ${idx + 1}. ${escapeHtml(p.groupLabel)} · Mã ${escapeHtml(p.code)}
            </div>
            <h3 style="margin:4px 0 4px;color:#142238;font-size:15px;">${escapeHtml(p.name)}</h3>
            <p style="margin:0 0 8px;font-size:11px;color:#475569;">${escapeHtml(p.tagline)}</p>
            <p style="margin:0 0 6px;font-size:10.5px;color:#334155;">
              <b>Kích thước:</b> ${escapeHtml(p.dimensions)} · <b>Khối lượng:</b> ${p.weightGram}g ·
              <b>Giá bán lẻ niêm yết:</b> ${fmtVnd(p.retailPriceVnd)} · <b>Giá B2B (≥50 hộp):</b> ${fmtVnd(p.b2bPriceVnd)}
            </p>
            <p style="margin:0;font-size:10.5px;color:#334155;">
              <b>Vật liệu:</b> ${escapeHtml(p.materials)} · <b>Điểm nhấn:</b> ${escapeHtml(p.highlights.join(' · '))}
            </p>
          </div>
        `;
      }

      const costsHtml = p.costBreakdown
        .map(
          (c) => `
          <tr>
            <td>${escapeHtml(c.item)}</td>
            <td>${escapeHtml(c.source)}</td>
            <td>${escapeHtml(c.rmbRange || '—')}</td>
            <td style="text-align:right;font-family:monospace;">${fmtVnd(c.vndCost)}</td>
          </tr>`
        )
        .join('');

      return `
        <div style="page-break-inside:avoid;margin-bottom:18px;border:1px solid #cbd5e1;border-radius:8px;padding:12px;">
          <div style="font-size:10px;color:#9a6b16;font-weight:bold;text-transform:uppercase;">
            ${idx + 1}. ${escapeHtml(p.groupLabel)} · Mã ${escapeHtml(p.code)} · ${escapeHtml(dec)}
          </div>
          <h3 style="margin:4px 0 4px;color:#142238;font-size:15px;">${escapeHtml(p.name)}</h3>
          <p style="margin:0 0 8px;font-size:11px;color:#475569;">${escapeHtml(p.tagline)}</p>
          <p style="margin:0 0 8px;font-size:10.5px;color:#334155;">
            <b>Kích thước:</b> ${escapeHtml(p.dimensions)} · <b>Khối lượng:</b> ${p.weightGram}g (Quy đổi: ${getDimensionalWeightGram(p)}g) ·
            <b>Giá 1688:</b> ${p.rmbMin}–${p.rmbMax} RMB · <b>Đặt sẵn vs Tự ghép:</b> ${fmtVnd(turnkeyVnd)} vs ${fmtVnd(hybridVnd)} ·
            <b>Giá lẻ / B2B:</b> ${fmtVnd(p.retailPriceVnd)} / ${fmtVnd(p.b2bPriceVnd)} · <b>CM2:</b> ${p.estimatedCm2Pct}%
          </p>
          <p style="margin:0 0 8px;font-size:10.5px;color:#142238;background:#fbf8f1;padding:6px 8px;border-radius:6px;">
            <b>Chiến lược (${strategy === 'turnkey' ? 'Đặt sẵn 1688' : 'Tự ghép VN'}):</b> ${escapeHtml(p.turnkeyVsHybrid.actionNote)}
          </p>
          <p style="margin:0 0 8px;font-size:10.5px;color:#142238;">
            <b>Từ khóa tìm nguồn 1688:</b> ${escapeHtml(p.keywords1688.join('  |  '))}
          </p>
          <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:8px;">
            <thead>
              <tr style="background:#142238;color:#fff;">
                <th style="padding:5px;text-align:left;">Hạng mục</th>
                <th style="padding:5px;text-align:left;">Nguồn</th>
                <th style="padding:5px;text-align:left;">Giá RMB</th>
                <th style="padding:5px;text-align:right;">VNĐ</th>
              </tr>
            </thead>
            <tbody>${costsHtml}</tbody>
          </table>
          <div style="font-size:10px;color:#334155;">
            <b>SWOT &amp; Hành động:</b> SO: ${escapeHtml(p.swot.actions.so)} | WT: ${escapeHtml(p.swot.actions.wt)}
            ${note ? `<br/><b>Ghi chú duyệt mẫu:</b> ${escapeHtml(note)}` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const marketHtml = marketRows
    .map(
      (r) => `
      <tr>
        <td style="padding:6px;border:1px solid #cbd5e1;font-weight:bold;">${escapeHtml(r.criterion)}</td>
        <td style="padding:6px;border:1px solid #cbd5e1;">${escapeHtml(r.cheapGeneric)}</td>
        <td style="padding:6px;border:1px solid #cbd5e1;">${escapeHtml(r.importedLuxury)}</td>
        <td style="padding:6px;border:1px solid #cbd5e1;">${escapeHtml(r.attachedGroupSummary)}</td>
        <td style="padding:6px;border:1px solid #cbd5e1;background:#fbf8f1;">${escapeHtml(r.newProposalSummary)}</td>
      </tr>`
    )
    .join('');

  const winWinHtml = winWinModels
    .map(
      (m) => `
      <div style="page-break-inside:avoid;margin-bottom:12px;border:1px solid #cbd5e1;border-radius:8px;padding:10px;">
        <h4 style="margin:0 0 4px;color:#142238;font-size:13px;">${escapeHtml(m.title)}</h4>
        <div style="font-size:10.5px;color:#64748b;margin-bottom:6px;">${escapeHtml(m.subtitle)}</div>
        ${
          !isPartner
            ? `<div style="font-size:10.5px;color:#1e293b;"><b>THE DAIKY MIX thắng:</b> ${escapeHtml(m.theDaikyMixWins.join(' · '))}</div>`
            : ''
        }
        <div style="font-size:10.5px;color:#15803d;margin-top:4px;"><b>Đối tác / Khách thắng:</b> ${escapeHtml(m.partnerWins.join(' · '))}</div>
      </div>`
    )
    .join('');

  const vettingHtml = !isPartner
    ? `
      <h2 style="color:#142238;font-size:16px;border-bottom:2px solid #d6b779;padding-bottom:4px;margin-top:18px;">
        3. Quy trình 7 Bước Duyệt Nhà Cung Cấp 1688 (Trạng thái Theo SKU)
      </h2>
      <ul style="font-size:10.5px;color:#334155;padding-left:18px;">
        ${vettingSteps
          .map(
            (s) =>
              `<li style="margin-bottom:6px;"><b>${escapeHtml(s.stepNo)} — ${escapeHtml(s.title)}:</b> ${escapeHtml(s.passCriteria)} <i>(Loại ngay: ${escapeHtml(s.redFlagToReject)})</i></li>`
          )
          .join('')}
      </ul>`
    : '';

  return `<!doctype html>
  <html lang="vi">
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #0f1e33; padding: 18px; line-height: 1.45; }
      td, th { border: 1px solid #cbd5e1; padding: 5px; }
    </style>
  </head>
  <body>
    <div style="background:#142238;color:#fff;padding:16px 20px;border-radius:10px;border-bottom:4px solid #d6b779;margin-bottom:18px;">
      <div style="font-size:10px;color:#d6b779;font-weight:bold;letter-spacing:1px;">THE DAIKY MIX · ${
        isPartner ? 'PARTNER & B2B PITCH DECK (ĐÃ ẨN GIÁ VỐN)' : 'NEW PRODUCT STRATEGIC REPORT (NỘI BỘ)'
      }</div>
      <h1 style="margin:4px 0;font-size:20px;">Báo cáo Chiến lược Sản phẩm Mới, SWOT &amp; Mô hình Win-to-Win</h1>
      <div style="font-size:11px;color:#cbd5e1;">Bao gồm 4 dòng sản phẩm đính kèm &amp; 2 dòng sản phẩm mới hoàn toàn (Không phải LumiCube)</div>
    </div>

    <h2 style="color:#142238;font-size:16px;border-bottom:2px solid #d6b779;padding-bottom:4px;">1. Hồ sơ Chi tiết 6 Dòng Sản phẩm</h2>
    ${prodSections}

    <h2 style="color:#142238;font-size:16px;border-bottom:2px solid #d6b779;padding-bottom:4px;margin-top:18px;">2. Điểm Khác biệt Thị trường &amp; 4 Mô hình Win-to-Win</h2>
    <table style="width:100%;border-collapse:collapse;font-size:10px;margin-bottom:14px;">
      <thead>
        <tr style="background:#142238;color:#fff;">
          <th>Tiêu chí</th>
          <th>Hàng giá rẻ TMĐT</th>
          <th>Thương hiệu Ngoại</th>
          <th>Nhóm A (Gửi kèm)</th>
          <th>Nhóm B (Mới đề xuất)</th>
        </tr>
      </thead>
      <tbody>${marketHtml}</tbody>
    </table>
    ${winWinHtml}
    ${vettingHtml}
  </body>
  </html>`;
}

export async function exportProductReportPdf(
  products: ReportProductSpec[],
  marketRows: MarketDifferentiationRow[],
  winWinModels: WinWinBusinessModel[],
  vettingSteps: SupplierVettingStep[],
  reviewState: ReportUserReviewState,
  mode: ReportViewMode = 'internal',
  rmbRate = 3700
): Promise<void> {
  const filename =
    mode === 'partner'
      ? 'THE_DAIKY_MIX_Ho_So_San_Pham_Doi_Tac_B2B_KOC.pdf'
      : 'THE_DAIKY_MIX_04_Bao_Cao_San_Pham_Moi.pdf';

  if (isRunningInGas()) {
    const html = buildPrintableHtml(
      products,
      marketRows,
      winWinModels,
      vettingSteps,
      reviewState,
      mode,
      rmbRate
    );
    const b64 = await callGas<string>('exportProductReportPdfBase64', html);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    downloadBlob(new Blob([bytes], {type: 'application/pdf'}), filename);
    return;
  }

  const res = await fetch('/api/report/export/pdf', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      products,
      marketRows,
      winWinModels,
      vettingSteps,
      reviewState,
      mode,
      rmbRate,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Không thể xuất file PDF Báo cáo sản phẩm.');
  }
  const blob = await res.blob();
  downloadBlob(blob, filename);
}

export async function exportProductReportDocx(
  products: ReportProductSpec[],
  marketRows: MarketDifferentiationRow[],
  winWinModels: WinWinBusinessModel[],
  vettingSteps: SupplierVettingStep[],
  reviewState: ReportUserReviewState,
  mode: ReportViewMode = 'internal',
  rmbRate = 3700
): Promise<void> {
  if (isRunningInGas()) {
    const html = buildPrintableHtml(
      products,
      marketRows,
      winWinModels,
      vettingSteps,
      reviewState,
      mode,
      rmbRate
    );
    const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office/word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8" /></head><body>${html}</body></html>`;
    downloadBlob(
      new Blob(['\uFEFF', wordHtml], {type: 'application/msword;charset=utf-8'}),
      mode === 'partner'
        ? 'THE_DAIKY_MIX_Ho_So_Doi_Tac.doc'
        : 'THE_DAIKY_MIX_04_Bao_Cao_San_Pham_Moi.doc'
    );
    return;
  }

  const res = await fetch('/api/report/export/docx', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      products,
      marketRows,
      winWinModels,
      vettingSteps,
      reviewState,
      mode,
      rmbRate,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Không thể xuất file Word (.docx) Báo cáo sản phẩm.');
  }
  const blob = await res.blob();
  downloadBlob(blob, 'THE_DAIKY_MIX_04_Bao_Cao_San_Pham_Moi.docx');
}

export function exportProductReportCsv(
  products: ReportProductSpec[],
  reviewState: ReportUserReviewState,
  rmbRate = 3700
): void {
  const headers = [
    'Mã SKU',
    'Nhóm',
    'Tên sản phẩm',
    'Trạng thái duyệt',
    'Chiến lược chọn',
    'COGS Đặt sẵn (VNĐ)',
    'COGS Tự ghép VN (VNĐ)',
    'Chênh lệch (VNĐ)',
    'Ngày về Đặt sẵn',
    'Ngày về Tự ghép',
    'Giá 1688 (RMB)',
    'Cân nặng thật (g)',
    'Cân quy đổi (g)',
    'Cân tính cước (kg)',
    'Giá bán lẻ (VNĐ)',
    'Giá B2B >=50 (VNĐ)',
    'CM2 dự kiến (%)',
    'Dự phòng lỗi/hoàn (%)',
    'Từ khóa 1688',
    'Ghi chú hành động',
    'Xưởng đã lưu',
  ];

  const rows = products.map((p) => {
    const strategy = reviewState.sourcingStrategyBySku[p.id] || p.turnkeyVsHybrid.recommendedMode;
    const turnkeyVnd = getProductModeCogsVnd(p, 'turnkey', rmbRate);
    const hybridVnd = getProductModeCogsVnd(p, 'hybrid', rmbRate);
    const logs = (reviewState.supplierLogs[p.id] || [])
      .map((l) => `${l.shopName} (${l.quotedRmb} RMB / MOQ ${l.moq}): ${l.url1688}`)
      .join(' | ');

    return [
      p.code,
      p.group === 'new_proposal' ? 'Nhóm B (Mới hoàn toàn)' : 'Nhóm A (Ảnh gửi kèm)',
      p.name,
      DECISION_LABELS[reviewState.decisions[p.id] || 'watchlist'] || 'Theo dõi thêm',
      strategy === 'turnkey' ? 'Đặt làm sẵn 1688' : 'Tự ghép tại VN',
      turnkeyVnd,
      hybridVnd,
      hybridVnd - turnkeyVnd,
      p.turnkeyVsHybrid.turnkeyLeadDays,
      p.turnkeyVsHybrid.hybridLeadDays,
      `${p.rmbMin}-${p.rmbMax} RMB`,
      p.weightGram,
      getDimensionalWeightGram(p),
      getBillableWeightKg(p),
      p.retailPriceVnd,
      p.b2bPriceVnd,
      p.estimatedCm2Pct,
      p.defectAndReturnPct,
      p.keywords1688.join(' | '),
      p.turnkeyVsHybrid.actionNote,
      logs,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = `\uFEFF${headers.map(escapeCsv).join(',')}\n${rows.join('\n')}`;
  downloadBlob(
    new Blob([csvContent], {type: 'text/csv;charset=utf-8'}),
    'THE_DAIKY_MIX_BOM_NguonHang_1688.csv'
  );
}

export function buildStudioSpecPayload(
  product: ReportProductSpec,
  strategy: 'turnkey' | 'hybrid',
  rmbRate = 3700
): string {
  const cogs = getProductModeCogsVnd(product, strategy, rmbRate);
  return JSON.stringify(
    {
      skuCode: product.code,
      name: product.name,
      category: 'Đèn & Quà tặng Cá nhân hóa',
      sourcingMode: strategy === 'turnkey' ? 'Đặt làm sẵn 1688 + Khắc bảng đồng VN' : 'Hybrid Tự ghép VN',
      dimensions: product.dimensions,
      weightGram: product.weightGram,
      costPriceVnd: cogs,
      retailPriceVnd: product.retailPriceVnd,
      b2bPriceVnd: product.b2bPriceVnd,
      materials: product.materials,
      tagline: product.tagline,
      copyrightSafety: product.copyrightSafety,
      actionNote: product.turnkeyVsHybrid.actionNote,
    },
    null,
    2
  );
}
