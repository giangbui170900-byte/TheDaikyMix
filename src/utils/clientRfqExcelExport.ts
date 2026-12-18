import {resolveAssetSrc} from './gasBridge';
import type {SupplierRfqDocument} from '../types/supplierRfq';

interface BrowserExcelWorkbook {
  creator: string;
  created: Date;
  addWorksheet: (name: string, opts?: Record<string, unknown>) => BrowserExcelWorksheet;
  addImage: (opts: {base64: string; extension: 'png' | 'jpeg'}) => number;
  xlsx: {writeBuffer: () => Promise<ArrayBuffer>};
}

interface BrowserExcelWorksheet {
  columns: Array<Record<string, unknown>>;
  autoFilter: unknown;
  mergeCells: (range: string) => void;
  getCell: (addr: string) => BrowserExcelCell;
  getRow: (rowNum: number) => BrowserExcelRow;
  addImage: (id: number, pos: Record<string, unknown>) => void;
}

interface BrowserExcelRow {
  height: number;
  values: unknown[];
  getCell: (col: number) => BrowserExcelCell;
  eachCell: (cb: (cell: BrowserExcelCell) => void) => void;
}

interface BrowserExcelCell {
  value: unknown;
  fill: unknown;
  font: unknown;
  alignment: unknown;
  border: unknown;
  numFmt: string;
}

interface BrowserExcelJsGlobal {
  Workbook: new () => BrowserExcelWorkbook;
}

async function ensureExcelJsGlobal(): Promise<BrowserExcelJsGlobal> {
  const win = window as unknown as {ExcelJS?: BrowserExcelJsGlobal};
  if (win.ExcelJS?.Workbook) {
    return win.ExcelJS;
  }

  const cdnUrls = [
    'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js',
    'https://unpkg.com/exceljs@4.4.0/dist/exceljs.min.js',
  ];

  for (const src of cdnUrls) {
    try {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error(`Không tải được thư viện ExcelJS từ ${src}`));
        document.head.appendChild(script);
      });
      if (win.ExcelJS?.Workbook) {
        return win.ExcelJS;
      }
    } catch {
      // try next CDN
    }
  }

  throw new Error('Không thể khởi tạo thư viện ExcelJS trong trình duyệt. Vui lòng kiểm tra kết nối mạng.');
}

async function resolveImageToBase64(
  imageSrc: string
): Promise<{base64: string; extension: 'png' | 'jpeg'} | null> {
  const resolved = resolveAssetSrc(imageSrc || '').trim();
  if (!resolved) return null;

  const dataMatch = resolved.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (dataMatch) {
    return {
      base64: resolved,
      extension: dataMatch[1].toLowerCase() === 'png' ? 'png' : 'jpeg',
    };
  }

  try {
    return await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const size = 320;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          const scale = Math.min(size / img.width, size / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
          resolve({
            base64: canvas.toDataURL('image/jpeg', 0.88),
            extension: 'jpeg',
          });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = resolved;
    });
  } catch {
    return null;
  }
}

export async function buildRfqExcelClientBlob(doc: SupplierRfqDocument): Promise<Blob> {
  const ExcelJS = await ensureExcelJsGlobal();
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'THE DAIKY MIX Procurement System (GAS)';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('RFQ_询价单', {
    views: [{state: 'frozen', ySplit: 6}],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
    },
  });

  sheet.columns = [
    {key: 'stt', width: 7},
    {key: 'sku', width: 20},
    {key: 'variantName', width: 32},
    {key: 'dimensions', width: 20},
    {key: 'image', width: 19},
    {key: 'moq', width: 14},
    {key: 'techSpecs', width: 42},
    {key: 'unitPriceCny', width: 16},
    {key: 'lineTotalCny', width: 17},
    {key: 'lineTotalVnd', width: 19},
    {key: 'supplierNote', width: 26},
  ];

  const NAVY = 'FF0D192B';
  const NAVY_ALT = 'FF142238';
  const GOLD = 'FFD6B779';
  const YELLOW_INPUT = 'FFFEF9C3';
  const BORDER_SLATE = 'FFCBD5E1';
  const SLATE_BG = 'FFF8FAFC';

  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = doc.titleBilingual || 'THE DAIKY MIX | YÊU CẦU BÁO GIÁ / 询价单';
  titleCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  titleCell.font = {name: 'Arial', size: 16, bold: true, color: {argb: GOLD}};
  titleCell.alignment = {horizontal: 'center', vertical: 'middle'};
  sheet.getRow(1).height = 36;

  sheet.mergeCells('A2:K2');
  const instrCell = sheet.getCell('A2');
  instrCell.value =
    doc.instructionBilingual ||
    'Nhà cung cấp vui lòng điền các ô màu vàng và báo giá bằng cả Nhân dân tệ (CNY/RMB) và Việt Nam đồng (VND) / 请填写黄色单元格，并同时提供人民币（CNY/RMB）和越南盾（VND）报价。';
  instrCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  instrCell.font = {name: 'Arial', size: 10, italic: true, color: {argb: 'FFF8FAFC'}};
  instrCell.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true};
  sheet.getRow(2).height = 24;

  sheet.mergeCells('A3:C3');
  sheet.getCell('A3').value = `Mã phiếu / 询价单号: ${doc.rfqCode}`;
  sheet.mergeCells('D3:F3');
  sheet.getCell('D3').value = `NCC / 供应商: ${doc.supplierName}`;
  sheet.mergeCells('G3:H3');
  sheet.getCell('G3').value = 'Tỷ giá quy đổi / 汇率 (1 CNY = VND):';
  sheet.getCell('G3').alignment = {horizontal: 'right', vertical: 'middle'};
  const fxCell = sheet.getCell('I3');
  fxCell.value = Number(doc.fxRateCnyToVnd) || 3620;
  fxCell.numFmt = '#,##0';
  fxCell.font = {name: 'Arial', size: 10, bold: true, color: {argb: NAVY_ALT}};
  fxCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: YELLOW_INPUT}};
  fxCell.alignment = {horizontal: 'center', vertical: 'middle'};
  sheet.mergeCells('J3:K3');
  sheet.getCell('J3').value = `Hạn báo giá / 截止日期: ${doc.quoteDeadline}`;

  for (let col = 1; col <= 11; col++) {
    const cell = sheet.getRow(3).getCell(col);
    if (col !== 9) {
      cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: SLATE_BG}};
      cell.font = {name: 'Arial', size: 9.5, bold: col <= 6, color: {argb: NAVY_ALT}};
    }
    cell.alignment = cell.alignment || {horizontal: 'left', vertical: 'middle'};
    cell.border = {
      top: {style: 'thin', color: {argb: BORDER_SLATE}},
      left: {style: 'thin', color: {argb: BORDER_SLATE}},
      bottom: {style: 'thin', color: {argb: BORDER_SLATE}},
      right: {style: 'thin', color: {argb: BORDER_SLATE}},
    };
  }
  sheet.getRow(3).height = 22;

  sheet.mergeCells('A4:F4');
  sheet.getCell('A4').value = `Quy cách đóng gói / 包装要求: ${doc.packagingStandard}`;
  sheet.mergeCells('G4:K4');
  sheet.getCell('G4').value = `Giao nhận & Liên hệ / 交货与联系: ${doc.shippingTerms} (${doc.supplierContact})`;
  for (let col = 1; col <= 11; col++) {
    const cell = sheet.getRow(4).getCell(col);
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFFFFFFF'}};
    cell.font = {name: 'Arial', size: 9, color: {argb: 'FF334155'}};
    cell.alignment = {horizontal: 'left', vertical: 'middle', wrapText: true};
    cell.border = {
      bottom: {style: 'thin', color: {argb: BORDER_SLATE}},
      left: {style: 'thin', color: {argb: BORDER_SLATE}},
      right: {style: 'thin', color: {argb: BORDER_SLATE}},
    };
  }
  sheet.getRow(4).height = 22;
  sheet.getRow(5).height = 8;

  const headers = [
    'STT\n序号',
    'Mã SKU\n产品编号',
    'Tên biến thể / Hạng mục\n产品/款式',
    'Kích thước\n尺寸',
    'Ảnh tham khảo\n参考图片',
    'MOQ yêu cầu\n需求起订量',
    'Yêu cầu kỹ thuật\n技术要求',
    'Đơn giá (CNY)\n单价 (元)',
    'Thành tiền (CNY)\n金额 (元)',
    'Tổng tiền (VND)\n总金额 (越南盾)',
    'Ghi chú NCC\n供应商备注',
  ];
  const headerRow = sheet.getRow(6);
  headerRow.values = headers;
  headerRow.height = 38;
  headerRow.eachCell((cell) => {
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
    cell.font = {name: 'Arial', size: 10, bold: true, color: {argb: 'FFFFFFFF'}};
    cell.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true};
    cell.border = {
      top: {style: 'medium', color: {argb: GOLD}},
      left: {style: 'thin', color: {argb: 'FF334155'}},
      bottom: {style: 'medium', color: {argb: GOLD}},
      right: {style: 'thin', color: {argb: 'FF334155'}},
    };
  });

  sheet.autoFilter = {
    from: {row: 6, column: 1},
    to: {row: 6 + Math.max(1, doc.items.length), column: 11},
  };

  const firstDataRow = 7;
  let runningCny = 0;
  const fx = Number(doc.fxRateCnyToVnd) || 3620;

  for (let idx = 0; idx < doc.items.length; idx++) {
    const item = doc.items[idx];
    const r = firstDataRow + idx;
    const row = sheet.getRow(r);
    row.height = 96;

    const parsedUnit = Number(String(item.unitPriceCny || '').replace(/,/g, ''));
    const hasPrice =
      Number.isFinite(parsedUnit) && parsedUnit > 0 && String(item.unitPriceCny).trim() !== '';
    const lineCnyResult = hasPrice ? item.moq * parsedUnit : 0;
    runningCny += lineCnyResult;

    row.getCell(1).value = idx + 1;
    row.getCell(2).value = item.sku;
    row.getCell(3).value = item.variantName;
    row.getCell(4).value = item.dimensions;
    row.getCell(5).value = '';
    row.getCell(6).value = Number(item.moq) || 0;
    row.getCell(7).value = item.techSpecs;
    row.getCell(8).value = hasPrice ? parsedUnit : null;
    row.getCell(9).value = {formula: `IF(ISNUMBER(H${r}), F${r}*H${r}, 0)`, result: lineCnyResult};
    row.getCell(10).value = {
      formula: `IF(ISNUMBER(I${r}), I${r}*$I$3, 0)`,
      result: Math.round(lineCnyResult * fx),
    };
    row.getCell(11).value = item.supplierNote || '';

    for (let col = 1; col <= 11; col++) {
      const cell = row.getCell(col);
      const isYellowInput = col === 8 || col === 11;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {argb: isYellowInput ? YELLOW_INPUT : idx % 2 === 0 ? 'FFFFFFFF' : SLATE_BG},
      };
      cell.font = {
        name: 'Arial',
        size: 9.5,
        bold: col === 2 || col === 9 || col === 10,
        color: {argb: NAVY_ALT},
      };
      cell.border = {
        top: {style: 'thin', color: {argb: BORDER_SLATE}},
        left: {style: 'thin', color: {argb: BORDER_SLATE}},
        bottom: {style: 'thin', color: {argb: BORDER_SLATE}},
        right: {style: 'thin', color: {argb: BORDER_SLATE}},
      };
      if (col === 1 || col === 2 || col === 4 || col === 5) {
        cell.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true};
      } else if (col === 6 || col === 8 || col === 9 || col === 10) {
        cell.alignment = {horizontal: 'right', vertical: 'middle', wrapText: true};
      } else {
        cell.alignment = {horizontal: 'left', vertical: 'middle', wrapText: true};
      }
    }

    row.getCell(6).numFmt = '#,##0';
    row.getCell(8).numFmt = '#,##0.00';
    row.getCell(9).numFmt = '#,##0.00';
    row.getCell(10).numFmt = '#,##0" ₫"';

    const imgInfo = await resolveImageToBase64(item.imageSrc);
    if (imgInfo) {
      const imageId = workbook.addImage({
        base64: imgInfo.base64,
        extension: imgInfo.extension,
      });
      sheet.addImage(imageId, {
        tl: {col: 4 + 0.08, row: r - 1 + 0.08},
        ext: {width: 108, height: 108},
        editAs: 'oneCell',
      });
    } else {
      row.getCell(5).value = '(Chưa có ảnh)';
    }
  }

  const lastDataRow = firstDataRow + Math.max(0, doc.items.length - 1);
  const totalRowNum = firstDataRow + doc.items.length;
  const totalRow = sheet.getRow(totalRowNum);
  totalRow.height = 28;
  sheet.mergeCells(`A${totalRowNum}:E${totalRowNum}`);
  totalRow.getCell(1).value = 'TỔNG CỘNG ĐƠN HÀNG DỰ KIẾN / 预计订单总计';

  if (doc.items.length > 0) {
    totalRow.getCell(6).value = {
      formula: `SUM(F${firstDataRow}:F${lastDataRow})`,
      result: doc.items.reduce((sum, it) => sum + (Number(it.moq) || 0), 0),
    };
    totalRow.getCell(9).value = {
      formula: `SUM(I${firstDataRow}:I${lastDataRow})`,
      result: runningCny,
    };
    totalRow.getCell(10).value = {
      formula: `SUM(J${firstDataRow}:J${lastDataRow})`,
      result: Math.round(runningCny * fx),
    };
  }
  totalRow.getCell(7).value =
    'Lưu ý: Báo giá chưa bao gồm phí ship nội địa TQ & thuế nhập khẩu (nếu có).';

  for (let col = 1; col <= 11; col++) {
    const cell = totalRow.getCell(col);
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY_ALT}};
    cell.font = {
      name: 'Arial',
      size: 10,
      bold: col !== 7,
      color: {argb: col === 9 || col === 10 ? GOLD : 'FFFFFFFF'},
    };
    cell.alignment = {
      horizontal: col === 1 ? 'right' : col >= 6 && col <= 10 && col !== 7 ? 'right' : 'left',
      vertical: 'middle',
      wrapText: true,
    };
    cell.border = {
      top: {style: 'medium', color: {argb: GOLD}},
      bottom: {style: 'medium', color: {argb: GOLD}},
      left: {style: 'thin', color: {argb: 'FF334155'}},
      right: {style: 'thin', color: {argb: 'FF334155'}},
    };
  }
  totalRow.getCell(6).numFmt = '#,##0';
  totalRow.getCell(9).numFmt = '¥#,##0.00';
  totalRow.getCell(10).numFmt = '#,##0" ₫"';

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
