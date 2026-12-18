import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import type {SupplierRfqDocument} from './src/types/supplierRfq';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ResolvedImage {
  buffer: Buffer;
  extension: 'png' | 'jpeg';
}

function resolveImageForExcel(imageSrc: string): ResolvedImage | null {
  if (!imageSrc) return null;
  const trimmed = imageSrc.trim();

  // 1. Base64 data URL (uploaded via client canvas normalizer)
  const dataMatch = trimmed.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (dataMatch) {
    const ext = dataMatch[1].toLowerCase() === 'png' ? 'png' : 'jpeg';
    return {
      buffer: Buffer.from(dataMatch[2], 'base64'),
      extension: ext,
    };
  }

  // 2. Local project file path (/src/assets/images/... or /assets/... -> public/assets/...)
  const cleanRel = trimmed.replace(/^\/+/, '');
  const candidatePaths = [
    path.resolve(__dirname, cleanRel),
    path.resolve(__dirname, 'public', cleanRel),
    path.resolve(__dirname, 'dist', cleanRel),
  ];

  for (const absPath of candidatePaths) {
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      const ext = absPath.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';
      return {
        buffer: fs.readFileSync(absPath),
        extension: ext,
      };
    }
  }

  return null;
}

export async function buildRfqExcelBuffer(doc: SupplierRfqDocument): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'THE DAIKY MIX Procurement System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('RFQ_询价单', {
    views: [{state: 'frozen', ySplit: 6}],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9, // A4
    },
  });

  // 11 Columns matching exact bilingual layout from attached Excel template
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

  // Row 1: Main Bilingual Banner Title
  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = doc.titleBilingual || 'THE DAIKY MIX | YÊU CẦU BÁO GIÁ / 询价单';
  titleCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  titleCell.font = {
    name: 'Arial',
    size: 16,
    bold: true,
    color: {argb: GOLD},
  };
  titleCell.alignment = {horizontal: 'center', vertical: 'middle'};
  sheet.getRow(1).height = 36;

  // Row 2: Bilingual Supplier Instruction
  sheet.mergeCells('A2:K2');
  const instrCell = sheet.getCell('A2');
  instrCell.value =
    doc.instructionBilingual ||
    'Nhà cung cấp vui lòng điền các ô màu vàng và báo giá bằng cả Nhân dân tệ (CNY/RMB) và Việt Nam đồng (VND) / 请填写黄色单元格，并同时提供人民币（CNY/RMB）和越南盾（VND）报价。';
  instrCell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  instrCell.font = {
    name: 'Arial',
    size: 10,
    italic: true,
    color: {argb: 'FFF8FAFC'},
  };
  instrCell.alignment = {horizontal: 'center', vertical: 'middle', wrapText: true};
  sheet.getRow(2).height = 24;

  // Row 3: RFQ Metadata Strip (with exact FX Rate cell at I3 so VND formulas reference $I$3)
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

  // Row 4: Packaging & Shipping Terms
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

  // Row 5: Blank breathing spacer
  sheet.getRow(5).height = 8;

  // Row 6: Table Header Row (Midnight Navy #0D192B + White Bold Text)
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

  // Enable AutoFilter cleanly on header row A6:K6
  sheet.autoFilter = {
    from: {row: 6, column: 1},
    to: {row: 6 + Math.max(1, doc.items.length), column: 11},
  };

  const firstDataRow = 7;
  let runningCny = 0;
  const fx = Number(doc.fxRateCnyToVnd) || 3620;

  doc.items.forEach((item, idx) => {
    const r = firstDataRow + idx;
    const row = sheet.getRow(r);
    row.height = 96; // Sized to frame 110x110px embedded product photo cleanly

    const parsedUnit = Number(String(item.unitPriceCny || '').replace(/,/g, ''));
    const hasPrice = Number.isFinite(parsedUnit) && parsedUnit > 0 && String(item.unitPriceCny).trim() !== '';
    const lineCnyResult = hasPrice ? item.moq * parsedUnit : 0;
    runningCny += lineCnyResult;

    row.getCell(1).value = idx + 1;
    row.getCell(2).value = item.sku;
    row.getCell(3).value = item.variantName;
    row.getCell(4).value = item.dimensions;
    row.getCell(5).value = ''; // Embedded image anchors directly here
    row.getCell(6).value = Number(item.moq) || 0;
    row.getCell(7).value = item.techSpecs;
    row.getCell(8).value = hasPrice ? parsedUnit : null;
    row.getCell(9).value = {
      formula: `IF(ISNUMBER(H${r}), F${r}*H${r}, 0)`,
      result: lineCnyResult,
    };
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

    // Embed product photo directly inside Column E (zero-indexed col = 4, row = r - 1)
    const imgInfo = resolveImageForExcel(item.imageSrc);
    if (imgInfo) {
      const imageId = workbook.addImage({
        base64: `data:image/${imgInfo.extension};base64,${imgInfo.buffer.toString('base64')}`,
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
  });

  // Summary Total Row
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
  totalRow.getCell(7).value = 'Lưu ý: Báo giá chưa bao gồm phí ship nội địa TQ & thuế nhập khẩu (nếu có).';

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
  return Buffer.from(arrayBuffer);
}

export async function buildExecutiveDashboardTemplateXlsxBuffer(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'THE DAIKY MIX Executive Suite';
  workbook.created = new Date();

  const NAVY = 'FF142238';
  const GOLD = 'FFD6B779';
  const BORDER = 'FFCBD5E1';
  const SLATE_BG = 'FFF8FAFC';

  // Tab 1: Dashboard
  const dash = workbook.addWorksheet('Dashboard', {
    views: [{showGridLines: false}],
    pageSetup: {orientation: 'landscape', fitToPage: true, fitToWidth: 1},
  });

  dash.columns = Array.from({length: 16}, () => ({width: 13}));
  dash.mergeCells('A1:K2');
  dash.getCell('A1').value = 'THE DAIKY MIX | EXECUTIVE COMMAND DASHBOARD (V2.0)';
  dash.getCell('A1').font = {name: 'Arial', size: 15, bold: true, color: {argb: GOLD}};
  dash.getCell('A1').alignment = {horizontal: 'left', vertical: 'middle'};

  dash.getCell('L1').value = 'Period:';
  dash.getCell('M1').value = 'All';
  dash.getCell('N1').value = 'Channel:';
  dash.getCell('O1').value = 'All';
  dash.getCell('N2').value = 'FX VND/CNY:';
  dash.getCell('O2').value = 3620;
  dash.getCell('O2').numFmt = '#,##0';

  for (let r = 1; r <= 2; r++) {
    for (let c = 1; c <= 16; c++) {
      const cell = dash.getRow(r).getCell(c);
      const isControl = (r === 1 && (c === 13 || c === 15)) || (r === 2 && c === 15);
      cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: isControl ? 'FFFFFFFF' : NAVY}};
      if (!isControl && r === 1 && c > 11) {
        cell.font = {name: 'Arial', size: 9.5, color: {argb: 'FFCBD5E1'}};
        cell.alignment = {horizontal: 'right', vertical: 'middle'};
      } else if (!isControl && r === 2 && c === 14) {
        cell.font = {name: 'Arial', size: 9.5, color: {argb: 'FFCBD5E1'}};
        cell.alignment = {horizontal: 'right', vertical: 'middle'};
      } else if (isControl) {
        cell.font = {name: 'Arial', size: 10, bold: true, color: {argb: NAVY}};
        cell.alignment = {horizontal: 'center', vertical: 'middle'};
      }
      if (r === 2) {
        cell.border = {bottom: {style: 'medium', color: {argb: GOLD}}};
      }
    }
    dash.getRow(r).height = 24;
  }

  // KPI Strip Row 4-6
  const kpiCards = [
    {s: 'A', e: 'C', label: 'GROSS REVENUE', formula: 'SUM(_Calc!B2:B7)', fmt: '#,##0" đ"', sub: '+18.4% MoM (Mẫu đối chiếu)'},
    {s: 'D', e: 'F', label: 'NET PROFIT (CM2)', formula: 'SUM(_Calc!B2:B7)-SUM(_Calc!C2:C7)', fmt: '#,##0" đ"', sub: 'Mục tiêu CM2 ≥ 36%'},
    {s: 'G', e: 'I', label: 'CASHFLOW BALANCE', formula: 'SUM(_Calc!B2:B7)-SUM(_Calc!C2:C7)', fmt: '#,##0" đ"', sub: 'Thu − Chi thực tế'},
    {s: 'J', e: 'L', label: 'ORDERS & RESERVED', formula: 'SUM(_Calc!F2:F5)', fmt: '#,##0" Orders"', sub: '32 Reserved · Theo dõi kho'},
    {s: 'M', e: 'P', label: 'STOREFRONT VIEWS', formula: '_Calc!I2', fmt: '#,##0" Views"', sub: 'Từ StoreAnalytics'},
  ];

  kpiCards.forEach((k) => {
    dash.mergeCells(`${k.s}4:${k.e}4`);
    dash.mergeCells(`${k.s}5:${k.e}5`);
    dash.mergeCells(`${k.s}6:${k.e}6`);
    dash.getCell(`${k.s}4`).value = k.label;
    dash.getCell(`${k.s}4`).font = {name: 'Arial', size: 9, bold: true, color: {argb: 'FF475569'}};
    dash.getCell(`${k.s}4`).alignment = {horizontal: 'center', vertical: 'middle'};

    dash.getCell(`${k.s}5`).value = {formula: k.formula, result: 0};
    dash.getCell(`${k.s}5`).numFmt = k.fmt;
    dash.getCell(`${k.s}5`).font = {name: 'Arial', size: 14, bold: true, color: {argb: NAVY}};
    dash.getCell(`${k.s}5`).alignment = {horizontal: 'center', vertical: 'middle'};

    dash.getCell(`${k.s}6`).value = k.sub;
    dash.getCell(`${k.s}6`).font = {name: 'Arial', size: 9, color: {argb: 'FF15803D'}};
    dash.getCell(`${k.s}6`).alignment = {horizontal: 'center', vertical: 'middle'};
  });

  // 6 SKU Inventory Table (A9:I16) + Finance Cost Table (J9:P16)
  dash.mergeCells('A9:I9');
  dash.getCell('A9').value = '6 SKU INVENTORY & RESERVATION ALERTS';
  dash.getCell('A9').fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  dash.getCell('A9').font = {name: 'Arial', size: 10, bold: true, color: {argb: 'FFFFFFFF'}};

  dash.mergeCells('J9:P9');
  dash.getCell('J9').value = 'FINANCE COST STRUCTURE & ACTION QUEUE';
  dash.getCell('J9').fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: NAVY}};
  dash.getCell('J9').font = {name: 'Arial', size: 10, bold: true, color: {argb: 'FFFFFFFF'}};

  dash.mergeCells('B10:C10');
  dash.getRow(10).getCell(1).value = 'SKU';
  dash.getRow(10).getCell(2).value = 'Product Line';
  dash.getRow(10).getCell(4).value = 'On Hand';
  dash.getRow(10).getCell(5).value = 'Reserved';
  dash.getRow(10).getCell(6).value = 'Available';
  dash.getRow(10).getCell(7).value = 'Min';
  dash.getRow(10).getCell(8).value = 'Gap';
  dash.getRow(10).getCell(9).value = 'Status';

  for (let c = 1; c <= 9; c++) {
    const cell = dash.getRow(10).getCell(c);
    cell.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: 'FFF1F5F9'}};
    cell.font = {name: 'Arial', size: 9.5, bold: true, color: {argb: NAVY}};
    cell.border = {bottom: {style: 'thin', color: {argb: BORDER}}};
  }

  const sampleSkus: Array<[string, string, number, number, number]> = [
    ['TDM-CUBE-12-PRO', 'LumiCube Moss 12cm Pro', 64, 8, 20],
    ['TDM-CUBE-10', 'LumiCube Moss 10cm', 38, 4, 20],
    ['TDM-DIY-KIT', 'LumiCube DIY Kit', 22, 5, 20],
    ['TDM-AROMA-CRYSTAL', 'LumiAroma Đá Thạch Anh', 14, 3, 15],
    ['TDM-SANDFLOW-LAMP', 'LumiSand Đèn Tranh Cát 3D', 45, 2, 15],
    ['REF-CRYSTAL-B2B', 'Pha Lê Khắc Laser 3D K9 B2B', 50, 10, 20],
  ];

  sampleSkus.forEach((s, i) => {
    const r = 11 + i;
    dash.mergeCells(`B${r}:C${r}`);
    const row = dash.getRow(r);
    row.getCell(1).value = s[0];
    row.getCell(2).value = s[1];
    row.getCell(4).value = s[2];
    row.getCell(5).value = s[3];
    row.getCell(6).value = {formula: `MAX(0, D${r}-E${r})`, result: s[2] - s[3]};
    row.getCell(7).value = s[4];
    row.getCell(8).value = {formula: `F${r}-G${r}`, result: s[2] - s[3] - s[4]};
    const avail = s[2] - s[3];
    const st = avail < s[4] ? 'Low Stock' : avail <= s[4] * 1.25 ? 'Reorder' : 'Healthy';
    row.getCell(9).value = {
      formula: `IF(F${r}<G${r},"Low Stock",IF(F${r}<=G${r}*1.25,"Reorder","Healthy"))`,
      result: st,
    };
    row.getCell(9).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: {argb: st === 'Healthy' ? 'FFDCFCE7' : st === 'Reorder' ? 'FFFEF3C7' : 'FFFEE2E2'},
    };
    row.getCell(9).font = {
      name: 'Arial',
      size: 9.5,
      bold: true,
      color: {argb: st === 'Healthy' ? 'FF166534' : st === 'Reorder' ? 'FF92400E' : 'FF991B1B'},
    };
    for (let c = 1; c <= 9; c++) {
      row.getCell(c).border = {
        top: {style: 'thin', color: {argb: BORDER}},
        left: {style: 'thin', color: {argb: BORDER}},
        bottom: {style: 'thin', color: {argb: BORDER}},
        right: {style: 'thin', color: {argb: BORDER}},
      };
    }
  });

  const costItems: Array<[string, number, string]> = [
    ['Inventory Import (1688/VN)', 0.46, '46.0%'],
    ['Ads (Shopee / TikTok / FB)', 0.22, '22.0%'],
    ['Packaging (Navy + EPE CNC)', 0.12, '12.0%'],
    ['Shipping & Operations', 0.20, '20.0%'],
  ];
  costItems.forEach((ci, idx) => {
    const r = 10 + idx;
    dash.mergeCells(`J${r}:L${r}`);
    dash.mergeCells(`N${r}:P${r}`);
    dash.getCell(`J${r}`).value = ci[0];
    dash.getCell(`M${r}`).value = ci[1];
    dash.getCell(`M${r}`).numFmt = '0.0%';
    dash.getCell(`N${r}`).value = ci[2];
    for (let c = 10; c <= 16; c++) {
      dash.getRow(r).getCell(c).fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: SLATE_BG}};
      dash.getRow(r).getCell(c).border = {bottom: {style: 'thin', color: {argb: BORDER}}};
    }
  });

  dash.getCell('J14').value = 'P1 Restock';
  dash.mergeCells('K14:P14');
  dash.getCell('K14').value = 'Nhập gấp TDM-AROMA-CRYSTAL (Available 11 < Min 15)';
  dash.getCell('J15').value = 'B2B Order';
  dash.mergeCells('K15:P15');
  dash.getCell('K15').value = 'Xác nhận đơn 50 bộ REF-CRYSTAL-B2B xuất hóa đơn VAT';
  dash.getCell('J16').value = 'Stock Lock';
  dash.mergeCells('K16:P16');
  dash.getCell('K16').value = 'Kiểm tra phiếu giữ kho Reservations vượt 30 phút';

  // Tab 2: _Calc Staging Table
  const calc = workbook.addWorksheet('_Calc');
  calc.columns = [
    {header: 'Tháng', width: 14},
    {header: 'Revenue (VND)', width: 18},
    {header: 'COGS & OpEx (VND)', width: 18},
    {header: 'Net Margin %', width: 14},
    {header: 'Kênh bán', width: 16},
    {header: 'Số đơn', width: 12},
    {header: 'Doanh thu Kênh', width: 18},
    {header: 'Storefront Metric', width: 20},
    {header: 'Giá trị', width: 14},
  ];

  const calcRows = [
    ['2026-07', 112000000, 74000000, 0.339, 'Shopee', 173, 78288000, 'page_views', 28450],
    ['2026-08', 128000000, 82500000, 0.355, 'TikTok Shop', 111, 50328000, 'add_to_cart', 2390],
    ['2026-09', 146500000, 93200000, 0.364, 'Storefront', 78, 35416000, 'checkout_start', 980],
    ['2026-10', 158000000, 100400000, 0.365, 'Zalo B2B', 50, 22368000, 'orders_completed', 882],
    ['2026-11', 157400000, 99100000, 0.370, '', '', '', '', ''],
    ['2026-12', 186400000, 118200000, 0.366, '', '', '', '', ''],
  ];
  calcRows.forEach((r, idx) => {
    const row = calc.addRow(r);
    const excelR = idx + 2;
    row.getCell(4).value = {formula: `IF(B${excelR}>0,(B${excelR}-C${excelR})/B${excelR},0)`, result: r[3] as number};
    row.getCell(2).numFmt = '#,##0';
    row.getCell(3).numFmt = '#,##0';
    row.getCell(4).numFmt = '0.0%';
    row.getCell(7).numFmt = '#,##0';
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
