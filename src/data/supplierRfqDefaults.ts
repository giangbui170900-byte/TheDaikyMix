import type {
  DashboardGuideStep,
  RfqCatalogPreset,
  SupplierRfqWorkspaceState,
  TechGlossaryChip,
} from '../types/supplierRfq';

export const SUPPLIER_RFQ_STORAGE_KEY = 'tdm_supplier_rfq_workspace_v1';

export const RFQ_CATALOG_PRESETS: RfqCatalogPreset[] = [
  {
    presetId: 'preset-aroma-crystal',
    group: 'canonical',
    sku: 'TDM-AROMA-CRYSTAL',
    label: 'LumiAroma — Đèn Khuếch Tán Đá Thạch Anh',
    variantName: 'Đèn Khuếch Tán Đá Thạch Anh Tự Nhiên (Bản Đế Gỗ Óc Chó)\n天然水晶香薰灯（黑胡桃木底座款）',
    dimensions: '100 × 100 × 135 mm (Đế Ø100×28mm)',
    imageSrc: '/src/assets/images/sup_aroma_glass_stones_oil_1796307679709.jpg',
    defaultMoq: 50,
    techSpecs:
      'Ly thủy tinh borosilicate dày 3mm · Đế gỗ óc chó liền khối gắn LED 3000K cổng Type-C có nút chỉnh sáng · Đá muối Himalaya / Thạch anh trắng-cam 350g (túi hút chân không riêng) · Kèm lọ tinh dầu 10ml đóng seal chống tràn (có MSDS) · Không in chữ Trung Quốc lên đế gỗ.',
    referenceUnitPriceCny: '36.50',
  },
  {
    presetId: 'preset-sandflow-lamp',
    group: 'canonical',
    sku: 'TDM-SANDFLOW-LAMP',
    label: 'LumiSand Zen — Đèn Tranh Cát Chuyển Động 3D',
    variantName: 'Đèn Tranh Cát Chuyển Động 3D Xoay 360° (Đế Óc Chó + Viền LED)\n3D动态流沙画台灯（黑胡桃木底座+环形LED）',
    dimensions: '180 × 45 × 200 mm (Đĩa kính Ø175mm)',
    imageSrc: '/src/assets/images/sup_sandflow_turnkey_kit_1796307680791.jpg',
    defaultMoq: 50,
    techSpecs:
      'Kính cường lực 2 lớp siêu trong ép gioăng silicone kín tuyệt đối (test lật 50 lần không rò bọt khí/nước) · Cát mịn ánh kim 2 tầng màu · Đế gỗ óc chó / hợp kim đen mờ · Dây USB Type-C 1.5m có dimmer 3 màu sáng · Kèm 1 kim tiêm bơm chỉnh bọt khí + sách HDSD tiếng Anh/không chữ.',
    referenceUnitPriceCny: '42.00',
  },
  {
    presetId: 'preset-crystal-b2b',
    group: 'canonical',
    sku: 'REF-CRYSTAL-B2B',
    label: 'Pha Lê Khắc Laser 3D K9 (Đế LED & Quà Doanh Nghiệp)',
    variantName: 'Quả Cầu / Khối Pha Lê K9 Khắc Laser 3D + Đế Gỗ LED / Ống Bút B2B\nK9水晶3D内雕摆件（LED木底座 / 企业定制款）',
    dimensions: '80 × 80 × 105 mm (Cầu Ø80mm · Đế 70×20mm)',
    imageSrc: '/src/assets/images/sup_crystal_b2b_turnkey_1796307681448.jpg',
    defaultMoq: 30,
    techSpecs:
      'Pha lê quang học K9 Grade A không tì vết, không bọt khí · Khắc laser 3D bên trong độ phân giải cao (nhận file .DXF/.STL logo doanh nghiệp & thiên hà) · Đế gỗ óc chó LED 3000K ấm hoặc kèm khay cắm bút · Khăn lau microfiber đi kèm · Đóng tách khoang chống trầy.',
    referenceUnitPriceCny: '39.00',
  },
  {
    presetId: 'preset-cube-12-pro',
    group: 'canonical',
    sku: 'TDM-CUBE-12-PRO',
    label: 'LumiCube 12cm Pro — Phôi Kính & Nắp Gỗ LED Âm',
    variantName: 'Bộ Phôi Hồ Kính Vuông 12cm Kính Siêu Trong + Nắp Đế Gỗ Óc Chó LED\n12cm超白玻璃方缸 + 黑胡桃木LED底座盖',
    dimensions: '120 × 120 × 135 mm (Kính dày 3.5mm)',
    imageSrc: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    defaultMoq: 100,
    techSpecs:
      'Bể kính siêu trong mài xiết cạnh 45° dán keo trong không lem · Nắp gỗ óc chó Bắc Mỹ bo góc R4, khoét lỗ thông khí Ø4mm + rãnh âm gắn mạch LED 3000K 5V Type-C · Chừa mặt phẳng trước 45×18mm gắn bảng đồng thương hiệu.',
    referenceUnitPriceCny: '28.50',
  },
  {
    presetId: 'preset-cube-10',
    group: 'canonical',
    sku: 'TDM-CUBE-10',
    label: 'LumiCube 10cm Standard — Phôi Kính & Nắp Gỗ',
    variantName: 'Bộ Phôi Hồ Kính Vuông 10cm + Nắp Gỗ Óc Chó LED Âm\n10cm超白玻璃方缸 + 黑胡桃木LED灯盖',
    dimensions: '100 × 100 × 115 mm (Kính dày 3mm)',
    imageSrc: '/src/assets/images/sup_empty_glass_cube_1796040174144.jpg',
    defaultMoq: 100,
    techSpecs:
      'Kính siêu trong 3mm dán keo UV không bọt khí · Dung sai nắp gỗ ≤ 0.8mm để đậy khít miệng kính · LED ánh sáng vàng ấm 3000K dây 1.2m có công tắc.',
    referenceUnitPriceCny: '21.00',
  },
  {
    presetId: 'preset-diy-kit',
    group: 'canonical',
    sku: 'TDM-DIY-KIT',
    label: 'LumiCube DIY Kit — Bộ Vật Tư Tự Lắp',
    variantName: 'Combo Vật Tư DIY Tiểu Cảnh Rêu Bảo Tồn (Hũ Kính + Phụ Kiện)\nDIY微景观材料包（玻璃方缸+苔藓配件）',
    dimensions: '100 × 100 × 110 mm (Kèm 6 túi vật tư)',
    imageSrc: '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
    defaultMoq: 50,
    techSpecs:
      'Gồm phôi kính 10cm + sỏi suối 120g + lũa mini xử lý chống mốc + rêu tuần lộc bảo tồn 3 màu đóng túi zip hút ẩm + nhíp gắp cong inox 16cm + tượng resin mini.',
    referenceUnitPriceCny: '18.50',
  },
  {
    presetId: 'preset-pkg-navy-a',
    group: 'packaging',
    sku: 'PKG-NAVY-EPE-A',
    label: 'Hộp Cứng Navy Ép Kim + Khay EPE CNC (Option A)',
    variantName: 'Hộp Cứng Âm Dương Midnight Navy Ép Kim Vàng + Khay Xốp EPE CNC\n午夜蓝天地盖礼盒（烫金Logo+定制EPE珍珠棉内托）',
    dimensions: '165 × 165 × 195 mm (Carton lạnh 2.2mm)',
    imageSrc: '/src/assets/images/sup_shared_navy_box_epe_1796307681796.jpg',
    defaultMoq: 200,
    techSpecs:
      'Carton lạnh 2.2mm bồi giấy mỹ thuật Midnight Navy (#142238) · Ép kim nhũ vàng Champagne logo "THE DAIKY MIX" nắp trên · Khay EPE đen mật độ 24kg/m³ cắt CNC 25mm 2 khoang (1 khoang sản phẩm + 1 khoang dây USB/phụ kiện).',
    referenceUnitPriceCny: '8.20',
  },
  {
    presetId: 'preset-pkg-kraft-b',
    group: 'packaging',
    sku: 'PKG-KRAFT-WIN-B',
    label: 'Hộp Kraft Cửa Sổ + Ruy Băng Navy (Option B)',
    variantName: 'Hộp Kraft 400gsm Cửa Sổ Mica + Đai Ruy Băng Midnight Navy\n牛皮纸开窗礼盒（400g加厚+午夜蓝丝带）',
    dimensions: '150 × 150 × 165 mm',
    imageSrc: '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
    defaultMoq: 300,
    techSpecs:
      'Giấy Kraft nâu 400gsm cán mờ nhẹ, cửa sổ PVC/PET trong suốt chống trầy · Bế sẵn khay lót carton tổ ong bên trong · Kèm ruy băng lụa Midnight Navy rộng 20mm in nhũ THE DAIKY MIX.',
    referenceUnitPriceCny: '4.60',
  },
  {
    presetId: 'preset-wood-lid',
    group: 'component',
    sku: 'CMP-WALNUT-LED-BASE',
    label: 'Phụ kiện: Đế / Nắp Gỗ Óc Chó Gắn LED 3000K',
    variantName: 'Đế / Nắp Gỗ Óc Chó Bắc Mỹ Phay CNC Âm Đèn LED 3000K Type-C\n北美黑胡桃木CNC灯座/灯盖（3000K暖光Type-C）',
    dimensions: '120 × 120 × 22 mm (Hoặc Ø100×28mm)',
    imageSrc: '/src/assets/images/sup_wood_lid_base_1796040175107.jpg',
    defaultMoq: 100,
    techSpecs:
      'Gỗ óc chó tự nhiên sơn dầu lau 2 lớp giữ vân gỗ mịn, đồng màu giữa các lô · Mạch LED 5V 3W ánh sáng 3000K tuổi thọ >20.000h · Dây bọc dù/đen dài 1.5m tích hợp nút tăng giảm độ sáng.',
    referenceUnitPriceCny: '12.50',
  },
  {
    presetId: 'preset-brass-plaque',
    group: 'component',
    sku: 'CMP-BRASS-PLAQUE',
    label: 'Phụ kiện: Bảng Đồng Khắc Laser Tên Riêng 40×14mm',
    variantName: 'Tem Nhãn Đồng Xước Vàng / Nhôm Anod Đế Keo 3M Chuyên Dụng\n拉丝黄铜/金属铭牌（40×14mm带3M背胶）',
    dimensions: '40 × 14 × 0.8 mm',
    imageSrc: '/src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg',
    defaultMoq: 200,
    techSpecs:
      'Đồng thau xước mờ mạ chống oxy hóa, bo 4 góc R1.5mm · Mặt sau dán sẵn băng keo 3M 467MP bám chắc trên gỗ và thủy tinh · Giao phôi trơn hoặc khắc sẵn logo "THE DAIKY MIX".',
    referenceUnitPriceCny: '1.80',
  },
];

export const TECH_GLOSSARY_CHIPS: TechGlossaryChip[] = [
  {
    id: 'gl-walnut',
    labelVi: '+ Gỗ óc chó Bắc Mỹ',
    snippetBilingual: 'Gỗ óc chó tự nhiên phủ dầu mờ đều màu / 北美黑胡桃木哑光清漆（色差小）',
  },
  {
    id: 'gl-glass',
    labelVi: '+ Kính siêu trong 3mm',
    snippetBilingual: 'Kính siêu trong 3mm không bọt khí, mài cạnh an toàn / 3mm超白玻璃（无气泡、安全磨边）',
  },
  {
    id: 'gl-led',
    labelVi: '+ LED 3000K Type-C Dimmer',
    snippetBilingual: 'LED vàng ấm 3000K 5V cổng Type-C có chiết áp / 3000K暖光Type-C带调光开关',
  },
  {
    id: 'gl-epe',
    labelVi: '+ Khay xốp EPE CNC 25mm',
    snippetBilingual: 'Khay xốp EPE đen 24kg/m³ cắt CNC 25mm ôm khít / 定制25mm高密度黑色EPE珍珠棉CNC内托',
  },
  {
    id: 'gl-nochinese',
    labelVi: '+ Không in chữ Trung Quốc',
    snippetBilingual: 'Sản phẩm & bao bì không in chữ Trung Quốc, giữ nhãn thương hiệu riêng / 产品及包装无中文标识，中性或定制Logo',
  },
  {
    id: 'gl-foil',
    labelVi: '+ Ép kim Logo Navy',
    snippetBilingual: 'Ép kim nhũ vàng Champagne sắc nét trên nền Midnight Navy / 午夜蓝底烫香槟金Logo（线条清晰）',
  },
  {
    id: 'gl-qc-drop',
    labelVi: '+ Test rơi & bù 2% linh kiện',
    snippetBilingual: 'Chịu test thả rơi 50cm, kèm bù 2% phụ kiện dự phòng / 通过50cm跌落测试，额外附带2%易损配件备用',
  },
  {
    id: 'gl-msds',
    labelVi: '+ Kèm MSDS & Chứng nhận',
    snippetBilingual: 'Cung cấp bảng MSDS tinh dầu & thông số điện 5V USB / 需提供精油MSDS安全报告及5V电气参数',
  },
];

export const DEFAULT_RFQ_WORKSPACE_STATE: SupplierRfqWorkspaceState = {
  activeDocId: 'rfq-20261205-main',
  updatedAt: '2026-12-05T08:00:00.000Z',
  documents: [
    {
      id: 'rfq-20261205-main',
      rfqCode: 'TDM-RFQ-202612-01',
      titleBilingual: 'THE DAIKY MIX | YÊU CẦU BÁO GIÁ ĐẶT MẪU & LÔ 1 / 询价单（打样及首单）',
      instructionBilingual:
        'Nhà cung cấp vui lòng điền các ô màu vàng và báo giá bằng cả Nhân dân tệ (CNY/RMB) và Việt Nam đồng (VND) / 请填写黄色单元格，并同时提供人民币（CNY/RMB）和越南盾（VND）报价。',
      supplierName: 'Xưởng Turnkey Decor 1688 · Thâm Quyến / 义乌·深圳合作工厂',
      supplierContact: 'WeChat: DaikySourcing · Hotline: 09xx.xxx.xxx',
      shippingTerms: 'Giao kho Bằng Tường / CIF Hải Phòng – HCM (Đóng kiện gỗ chống vỡ)',
      packagingStandard: 'Option A: Hộp cứng Midnight Navy ép kim + Khay EPE CNC 25mm',
      quoteDeadline: '2026-12-12',
      fxRateCnyToVnd: 3620,
      createdAt: '2026-12-05T08:00:00.000Z',
      updatedAt: '2026-12-05T08:00:00.000Z',
      items: [
        {
          id: 'item-1',
          sku: 'TDM-AROMA-CRYSTAL',
          variantName:
            'Đèn Khuếch Tán Đá Thạch Anh Tự Nhiên (Đế Gỗ Óc Chó LED)\n天然水晶香薰灯（黑胡桃木LED底座款）',
          dimensions: '100 × 100 × 135 mm',
          imageSrc: '/src/assets/images/sup_aroma_glass_stones_oil_1796307679709.jpg',
          moq: 50,
          techSpecs:
            'Ly thủy tinh borosilicate dày 3mm · Đế gỗ óc chó liền khối gắn LED 3000K Type-C · Đá thạch anh 350g đóng túi riêng + 1 lọ tinh dầu 10ml (có MSDS) · Không in chữ Trung Quốc.',
          unitPriceCny: '36.50',
          supplierNote: '',
        },
        {
          id: 'item-2',
          sku: 'TDM-SANDFLOW-LAMP',
          variantName:
            'Đèn Tranh Cát Chuyển Động 3D Xoay 360° (Đế Óc Chó + LED)\n3D动态流沙画台灯（黑胡桃木底座+环形LED）',
          dimensions: '180 × 45 × 200 mm',
          imageSrc: '/src/assets/images/sup_sandflow_turnkey_kit_1796307680791.jpg',
          moq: 50,
          techSpecs:
            'Kính cường lực 2 lớp ép gioăng silicone kín tuyệt đối (test lật 50 lần 0 rò nước) · Cát ánh kim 2 màu · Đèn LED 3 chế độ Type-C · Kèm kim tiêm chỉnh bọt khí.',
          unitPriceCny: '42.00',
          supplierNote: '',
        },
        {
          id: 'item-3',
          sku: 'REF-CRYSTAL-B2B',
          variantName:
            'Pha Lê K9 Khắc Laser 3D + Đế Gỗ LED / Quà Doanh Nghiệp B2B\nK9水晶3D内雕摆件（LED木底座 / 企业定制款）',
          dimensions: '80 × 80 × 105 mm',
          imageSrc: '/src/assets/images/sup_crystal_b2b_turnkey_1796307681448.jpg',
          moq: 30,
          techSpecs:
            'Pha lê K9 quang học không tì vết, không bọt khí · Khắc laser 3D theo file logo .DXF/.STL · Đế gỗ óc chó LED ấm 3000K · Kèm khăn lau microfiber.',
          unitPriceCny: '39.00',
          supplierNote: '',
        },
        {
          id: 'item-4',
          sku: 'PKG-NAVY-EPE-A',
          variantName:
            'Hộp Cứng Midnight Navy Ép Kim THE DAIKY MIX + Khay EPE CNC\n午夜蓝天地盖礼盒（烫金Logo+25mm EPE珍珠棉内托）',
          dimensions: '165 × 165 × 195 mm',
          imageSrc: '/src/assets/images/sup_shared_navy_box_epe_1796307681796.jpg',
          moq: 200,
          techSpecs:
            'Carton lạnh 2.2mm bồi giấy Midnight Navy #142238 · Ép kim champagne THE DAIKY MIX mặt nắp · Khay EPE đen 24kg/m³ cắt CNC 2 khoang ôm khít.',
          unitPriceCny: '8.20',
          supplierNote: '',
        },
      ],
    },
  ],
};

export const EXECUTIVE_DASHBOARD_STEPS: DashboardGuideStep[] = [
  {
    stepNumber: '01',
    title: 'Chuẩn bị Tab Trung Gian `_Calc` & Tham số Bộ lọc (`A1:P2`)',
    targetRange: 'Sheet _Calc & Dashboard!A1:P2',
    summary:
      'Không bao giờ vẽ biểu đồ trực tiếp lên bảng giao dịch `Orders` hay `Finance`. Hãy tạo 1 tab phụ tên `_Calc` để gom số liệu theo tháng, đồng thời khóa thanh điều khiển ở `Dashboard!A1:P2`.',
    actions: [
      'Trong file Google Sheets `The Daiky Mix SMART SHOP MANAGER DATABASE_1`, bấm dấu `+` tạo mới tab `_Calc` (kéo ra cuối cùng bên phải, có thể Hide sau khi hoàn tất).',
      'Trên tab `Dashboard`, bôi đen `A1:P2`, tô nền `#142238` (Midnight Navy), kẻ viền dưới dày màu `#D6B779` (Champagne Gold), chữ tiêu đề `A1:K2` căn trái 16pt Bold.',
      'Tạo ô chọn **Tháng lọc** tại `M1` (`Data -> Data validation -> Dropdown`: `All`, `2026-12`, `2027-01`... hoặc lấy danh sách 6 tháng gần nhất), **Kênh bán** tại `O1` (`All`, `Shopee`, `TikTok`, `Storefront`, `Zalo B2B`), và **Tỷ giá CNY/VND** tại `O2` (nhập `3620`).',
    ],
    formulas: [
      {
        cellOrRange: '_Calc!A2:A7',
        purpose: 'Danh sách 6 tháng hiển thị trục ngang cho Biểu đồ Combo (định dạng Text YYYY-MM)',
        formula: '={"2026-07";"2026-08";"2026-09";"2026-10";"2026-11";"2026-12"}',
        sourceTabs: 'Tham số thời gian chuẩn',
      },
      {
        cellOrRange: '_Calc!B2 (Kéo xuống B7)',
        purpose: 'Doanh thu thuần theo tháng (loại bỏ đơn Hủy/Cancelled) từ sheet Orders',
        formula: '=SUMIFS(Orders!$F$2:$F, Orders!$C$2:$C, ">="&A2&"-01", Orders!$C$2:$C, "<="&A2&"-31", Orders!$E$2:$E, "<>cancelled")',
        sourceTabs: 'Orders (C: order_date, E: status, F: total_amount)',
      },
      {
        cellOrRange: '_Calc!C2 (Kéo xuống C7)',
        purpose: 'Tổng Chi phí & Giá vốn (COGS + Chi phí vận hành) từ OrderItems & Finance',
        formula: '=SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$E$2:$E, ">="&A2&"-01", Finance!$E$2:$E, "<="&A2&"-31")',
        sourceTabs: 'Finance (B: type, D: amount, E: transaction_date)',
      },
      {
        cellOrRange: '_Calc!D2 (Kéo xuống D7)',
        purpose: 'Biên lợi nhuận ròng (%) cho đường kẻ Champagne Gold trục phụ 0%–50%',
        formula: '=IF(B2>0, (B2-C2)/B2, 0)',
        sourceTabs: '_Calc (tính từ B & C)',
      },
    ],
  },
  {
    stepNumber: '02',
    title: 'Dựng 5 Thẻ KPI Điều Hành Hàng Đầu (`A3:P6`)',
    targetRange: 'Dashboard!A3:P6',
    summary:
      'Gồm 5 khối ngang bằng nhau phân bổ đều từ cột A đến P: (1) Gross Revenue `A3:C6`, (2) Net Profit & Margin `D3:F6`, (3) Cashflow Balance `G3:I6`, (4) Orders & Reserved `J3:L6`, (5) Storefront CVR `M3:P6`.',
    actions: [
      'Mỗi thẻ dùng nền `#FFFFFF`, viền ngoài 1px màu `#CBD5E1`, chừa 1 cột/khoảng hở mảnh hoặc dùng padding trong bảng; dòng 3 là nhãn IN HOA nhỏ (`10pt #475569`), dòng 4 là số chính lớn (`18pt Bold JetBrains Mono`), dòng 5 là chỉ số phụ so sánh.',
      'Đặt định dạng số `#,##0" đ"` hoặc `0.0,"M VND"` để tránh tràn số khi doanh thu tăng.',
    ],
    formulas: [
      {
        cellOrRange: 'Dashboard!A4 (Gross Revenue)',
        purpose: 'Tổng Doanh thu theo Tháng & Kênh đang chọn ở M1/O1',
        formula: '=SUMIFS(Orders!$F$2:$F, Orders!$E$2:$E, "<>cancelled", Orders!$C$2:$C, IF($M$1="All","*",$M$1&"*"), Orders!$I$2:$I, IF($O$1="All","*",$O$1))',
        sourceTabs: 'Orders (C: order_date, E: status, F: total_amount, I: channel)',
      },
      {
        cellOrRange: 'Dashboard!D4 (Net Profit)',
        purpose: 'Lợi nhuận ròng = Thu bán hàng − Chi phí Finance trong kỳ lọc',
        formula: '=A4 - SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$E$2:$E, IF($M$1="All","*",$M$1&"*"))',
        sourceTabs: 'Orders & Finance',
      },
      {
        cellOrRange: 'Dashboard!D5 (Net Margin %)',
        purpose: 'Tỷ suất lợi nhuận ròng hiển thị bên dưới Net Profit',
        formula: '=IF(A4>0, TEXT(D4/A4,"0.0%") & " Net Margin", "0.0%")',
        sourceTabs: 'Dashboard!A4, D4',
      },
      {
        cellOrRange: 'Dashboard!G4 (Cashflow Balance)',
        purpose: 'Số dư Dòng tiền Thu − Chi thực nhận trên sổ cái Finance',
        formula: '=SUMIF(Finance!$B$2:$B,"INCOME",Finance!$D$2:$D) - SUMIF(Finance!$B$2:$B,"EXPENSE",Finance!$D$2:$D)',
        sourceTabs: 'Finance (B: type, D: amount)',
      },
      {
        cellOrRange: 'Dashboard!J4 (Orders & Reserved)',
        purpose: 'Tổng số đơn hợp lệ & tổng SL đang giữ chỗ từ bảng Reservations',
        formula: '=COUNTIFS(Orders!$E$2:$E,"<>cancelled", Orders!$C$2:$C, IF($M$1="All","*",$M$1&"*")) & " Orders"',
        sourceTabs: 'Orders & Reservations',
      },
      {
        cellOrRange: 'Dashboard!J5 (Reserved & Low Stock)',
        purpose: 'Đếm số SP giữ kho active & số SKU chạm ngưỡng đặt lại',
        formula: '=SUMIF(Reservations!$E$2:$E,"active",Reservations!$D$2:$D) & " Reserved | " & COUNTIF(Dashboard!I20:I25,"<>Healthy") & " Alert SKU"',
        sourceTabs: 'Reservations & Dashboard Tồn kho',
      },
      {
        cellOrRange: 'Dashboard!M4 (Storefront Views)',
        purpose: 'Tổng lượt xem trang Storefront từ bảng StoreAnalytics',
        formula: '=IFERROR(VLOOKUP("page_views", StoreAnalytics!$A$2:$B, 2, FALSE), 0)',
        sourceTabs: 'StoreAnalytics (A: metric, B: count)',
      },
    ],
  },
  {
    stepNumber: '03',
    title: 'Tạo Biểu Đồ Kết Hợp Combo Chart (`A8:H16`)',
    targetRange: 'Dashboard!A8:H16',
    summary:
      'Hiển thị 6 tháng gần nhất: Cột Midnight Navy (Doanh thu), Cột Steel Blue (COGS & OpEx) và Đường Champagne Gold (Net Margin %) nằm ở trục tung bên phải (0%–50%).',
    actions: [
      'Bôi đen vùng `_Calc!A1:D7` → chọn menu `Insert -> Chart`.',
      'Trong `Chart Editor -> Setup -> Chart type`, chọn **Combo chart** (`Biểu đồ kết hợp`).',
      'Chuyển sang tab `Customize -> Series`: đặt Series `Revenue` màu `#142238` (Columns), `COGS & OpEx` màu `#4A77A8` (Columns), và `Net Margin %` đổi sang **Line**, chọn **Right axis** (Trục phải).',
      'Vào `Customize -> Right vertical axis`: khóa Min = `0`, Max = `0.5` (50%) để đường biên lãi không bị vọt méo trục.',
      'Cắt biểu đồ dán đặt gọn vào vùng `Dashboard!A8:H16`.',
    ],
    formulas: [
      {
        cellOrRange: '_Calc!A1:D1',
        purpose: 'Tiêu đề 4 cột nguồn cho Combo Chart',
        formula: '={"Tháng","Revenue","COGS & OpEx","Net Margin %"}',
        sourceTabs: '_Calc',
      },
    ],
  },
  {
    stepNumber: '04',
    title: 'Dựng Biểu Đồ Donut Kênh Bán (`I8:L16`) & Phễu Storefront (`M8:P16`)',
    targetRange: 'Dashboard!I8:P16',
    summary:
      'Nửa phải hàng biểu đồ tách thành 2 khung cân đối: Tỷ trọng 4 kênh bán (Shopee, TikTok, Storefront, Zalo B2B) và Phễu chuyển đổi Storefront (Views → Cart → Checkout → Paid).',
    actions: [
      'Tại `_Calc!F1:G5`, tạo bảng 4 kênh bán chuẩn và dùng `SUMIFS` lấy doanh thu từng kênh từ `Orders`.',
      'Chèn `Pie chart -> Donut chart` (Donut hole 50%), tô 4 mảnh theo thứ tự Navy đậm `#142238` → Xanh Sapphire `#1D4E89` → Xám Lam `#6488B4` → Xanh nhạt `#B8CCE4`, kéo đặt vào `I8:L16`.',
      'Tại `M8:P16`, lấy 4 chỉ số từ `StoreAnalytics` (`page_views`, `add_to_cart`, `checkout_start`, `orders_completed`) kết hợp hàm `SPARKLINE(..., {"charttype","bar";"max",MAX($N$10:$N$13);"color1","#142238"})` để tạo Phễu ngang siêu nét không bị lỗi co giãn!',
    ],
    formulas: [
      {
        cellOrRange: '_Calc!G2 (Shopee / TikTok / Storefront / Zalo B2B)',
        purpose: 'Tính tổng doanh thu từng kênh bán theo bảng Orders',
        formula: '=SUMIFS(Orders!$F$2:$F, Orders!$I$2:$I, "*"&F2&"*", Orders!$E$2:$E, "<>cancelled")',
        sourceTabs: 'Orders (F: total_amount, I: channel)',
      },
      {
        cellOrRange: 'Dashboard!O10:O13 (Phễu Storefront)',
        purpose: 'Vẽ thanh ngang Phễu chuyển đổi mượt ngay trong ô Google Sheets',
        formula: '=SPARKLINE(N10, {"charttype","bar"; "max",$N$10; "color1","#142238"})',
        sourceTabs: 'StoreAnalytics (page_views, add_to_cart, checkout_start, orders_completed)',
      },
    ],
  },
  {
    stepNumber: '05',
    title: 'Bảng Giám Sát Tồn Kho 6 SKU Chuẩn & Giữ Chỗ (`A18:I26`)',
    targetRange: 'Dashboard!A18:I26',
    summary:
      'Tính tồn kho thực dựa trên lịch sử Nhập/Xuất (`Inventory`), trừ lượng đang giữ chỗ chờ thanh toán (`Reservations`), đối chiếu `min_stock` (`Products`) để bật cảnh báo tức thì.',
    actions: [
      'Điền danh sách 6 SKU chuẩn vào `A20:A25`: `TDM-CUBE-12-PRO`, `TDM-CUBE-10`, `TDM-DIY-KIT`, `TDM-AROMA-CRYSTAL`, `TDM-SANDFLOW-LAMP`, `REF-CRYSTAL-B2B`.',
      'Gắn các công thức bên dưới vào cột `On Hand` (`D`), `Reserved` (`E`), `Available` (`F`), `Min` (`G`), và `Status` (`I`).',
      'Vào `Format -> Conditional formatting` áp cho dải `I20:I25`: Text is exactly `Healthy` → nền xanh nhạt `#DCFCE7` chữ `#166534`; `Reorder` → nền vàng `#FEF3C7` chữ `#92400E`; `Low Stock` → nền đỏ nhạt `#FEE2E2` chữ `#991B1B`.',
    ],
    formulas: [
      {
        cellOrRange: 'Dashboard!D20 (On Hand - Tồn thực tế)',
        purpose: 'Tổng Nhập (IN) trừ Tổng Xuất (OUT) + Điều chỉnh (ADJUST) theo đúng SKU',
        formula: '=SUMIFS(Inventory!$D$2:$D, Inventory!$B$2:$B, A20, Inventory!$C$2:$C, "IN") - SUMIFS(Inventory!$D$2:$D, Inventory!$B$2:$B, A20, Inventory!$C$2:$C, "OUT")',
        sourceTabs: 'Inventory (B: sku, C: type, D: quantity)',
      },
      {
        cellOrRange: 'Dashboard!E20 (Reserved - Đang giữ chỗ)',
        purpose: 'Tổng số lượng hàng đang giữ chỗ chưa nhả trên sheet Reservations',
        formula: '=SUMIFS(Reservations!$D$2:$D, Reservations!$C$2:$C, A20, Reservations!$E$2:$E, "active")',
        sourceTabs: 'Reservations (C: sku, D: quantity, E: status)',
      },
      {
        cellOrRange: 'Dashboard!F20 (Available - Khả dụng bán)',
        purpose: 'Tồn khả dụng thực sự = On Hand − Reserved',
        formula: '=MAX(0, D20 - E20)',
        sourceTabs: 'Dashboard!D20, E20',
      },
      {
        cellOrRange: 'Dashboard!G20 (Min Stock)',
        purpose: 'Kéo ngưỡng tồn tối thiểu từ bảng Products',
        formula: '=IFERROR(VLOOKUP(A20, {Products!$B$2:$B, Products!$H$2:$H}, 2, FALSE), 15)',
        sourceTabs: 'Products (B: sku, H: min_stock)',
      },
      {
        cellOrRange: 'Dashboard!I20 (Semantic Status)',
        purpose: 'Tự động gắn nhãn Healthy / Reorder / Low Stock',
        formula: '=IF(F20 < G20, "Low Stock", IF(F20 <= G20*1.25, "Reorder", "Healthy"))',
        sourceTabs: 'Dashboard!F20, G20',
      },
    ],
  },
  {
    stepNumber: '06',
    title: 'Khối Cơ Cấu Chi Phí `Finance` & Action Queue (`J18:P26`)',
    targetRange: 'Dashboard!J18:P26',
    summary:
      'Lấp đầy hoàn chỉnh nửa dưới bên phải để biến bảng tồn kho thành màn hình ra quyết định: theo dõi 4 nhóm chi phí lớn và tự động liệt kê 3 việc cần xử lý ngay.',
    actions: [
      'Từ hàng 20–23 (`J20:P23`): liệt kê 4 nhóm chi phí (`Inventory / Nhập hàng`, `Ads / Quảng cáo`, `Packaging / Hộp Navy & EPE`, `Shipping / Vận chuyển`), dùng `SUMIFS` tính % từ `Finance` và chèn hàm `SPARKLINE` vẽ thanh ngang tỷ trọng màu Navy/Steel Blue.',
      'Từ hàng 24–26 (`J24:P26`): dùng hàm động `IF` để tự động cảnh báo dòng SKU nào đang `Low Stock`, số đơn giữ chỗ `active` quá hạn, và nhắc xác nhận đơn B2B.',
    ],
    formulas: [
      {
        cellOrRange: 'Dashboard!L20 (Chi phí từng nhóm Finance)',
        purpose: 'Lấy tổng chi phí từng hạng mục trên tổng chi phí tháng',
        formula: '=IFERROR(SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$C$2:$C, "*"&J20&"*") / SUMIF(Finance!$B$2:$B,"EXPENSE",Finance!$D$2:$D), 0)',
        sourceTabs: 'Finance (B: type, C: category, D: amount)',
      },
      {
        cellOrRange: 'Dashboard!M20 (Thanh Data Bar ngang)',
        purpose: 'Vẽ thanh tỷ trọng chi phí tự động bằng SPARKLINE',
        formula: '=SPARKLINE(L20, {"charttype","bar"; "max",1; "color1","#142238"})',
        sourceTabs: 'Dashboard!L20',
      },
      {
        cellOrRange: 'Dashboard!K24 (Cảnh báo nhập hàng động)',
        purpose: 'Tự động nhắc SKU nào có Available dưới Min Stock',
        formula: '=IFERROR("Nhập gấp: " & TEXTJOIN(", ", TRUE, FILTER(A20:A25, I20:I25="Low Stock")), "Tất cả 6 SKU đang đủ hàng an toàn")',
        sourceTabs: 'Dashboard!A20:I25',
      },
    ],
  },
  {
    stepNumber: '07',
    title: 'Hoàn Thiện In Ấn, Khóa Vùng Bảo Vệ & Tự Động Hóa 1-Click',
    targetRange: 'Toàn bộ Sheet Dashboard',
    summary:
      'Bước cuối giúp Dashboard không bao giờ bị nhân viên vô tình xóa nhầm công thức và luôn đẹp sắc nét khi xem trên laptop lẫn xuất PDF gửi họp.',
    actions: [
      'Vào menu `View -> Show -> Gridlines`: Tắt bỏ đường lưới mặc định trên sheet `Dashboard` để các thẻ KPI và bảng viền trắng nổi bật chuẩn Executive.',
      'Chọn toàn bộ vùng chứa công thức (`A3:L26`, trừ 3 ô bộ lọc `M1`, `O1`, `O2`) → chuột phải → `View more cell actions -> Protect range` để khóa công thức.',
      'Nếu muốn tự động sinh toàn bộ cấu trúc `_Calc` + `Dashboard` V2 trong 5 giây thay vì gõ tay từng ô, hãy bấm nút **Copy Script GAS** bên dưới và chạy 1 lần trong `Extensions -> Apps Script`.',
    ],
    formulas: [],
  },
];

export const EXECUTIVE_DASHBOARD_GAS_SCRIPT = `/**
 * THE DAIKY MIX — TỰ ĐỘNG DỰNG EXECUTIVE COMMAND DASHBOARD V2.0
 * Hướng dẫn: Mở Google Sheets "The Daiky Mix SMART SHOP MANAGER DATABASE_1"
 * -> Extensions -> Apps Script -> Dán code này -> Chọn hàm buildExecutiveDashboard -> Run.
 */
function buildExecutiveDashboard() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Tạo hoặc làm mới sheet _Calc (lớp tính toán trung gian cho Biểu đồ)
  var calc = ss.getSheetByName('_Calc') || ss.insertSheet('_Calc');
  calc.clear();
  calc.getRange('A1:D1').setValues([['Thang', 'Revenue', 'COGS & OpEx', 'Net Margin %']]);
  var months = [['2026-07'], ['2026-08'], ['2026-09'], ['2026-10'], ['2026-11'], ['2026-12']];
  calc.getRange('A2:A7').setValues(months);
  for (var r = 2; r <= 7; r++) {
    calc.getRange('B' + r).setFormula('=SUMIFS(Orders!$F$2:$F, Orders!$C$2:$C, ">="&A' + r + '&"-01", Orders!$C$2:$C, "<="&A' + r + '&"-31", Orders!$E$2:$E, "<>cancelled")');
    calc.getRange('C' + r).setFormula('=SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$E$2:$E, ">="&A' + r + '&"-01", Finance!$E$2:$E, "<="&A' + r + '&"-31")');
    calc.getRange('D' + r).setFormula('=IF(B' + r + '>0, (B' + r + '-C' + r + ')/B' + r + ', 0)');
  }
  calc.getRange('B2:C7').setNumberFormat('#,##0');
  calc.getRange('D2:D7').setNumberFormat('0.0%');

  // Bảng tỷ trọng kênh bán trong _Calc (F1:G5)
  calc.getRange('F1:G1').setValues([['Kênh bán', 'Doanh thu']]);
  var channels = [['Shopee'], ['TikTok'], ['Storefront'], ['Zalo']];
  calc.getRange('F2:F5').setValues(channels);
  for (var c = 2; c <= 5; c++) {
    calc.getRange('G' + c).setFormula('=SUMIFS(Orders!$F$2:$F, Orders!$I$2:$I, "*"&F' + c + '&"*", Orders!$E$2:$E, "<>cancelled")');
  }
  calc.getRange('G2:G5').setNumberFormat('#,##0');

  // 2. Dựng trang Dashboard V2 chuẩn A1:P26
  var dash = ss.getSheetByName('Dashboard') || ss.insertSheet('Dashboard', 0);
  dash.clear();
  dash.setHiddenGridlines(true);

  // Header Midnight Navy (#142238) + Champagne Gold (#D6B779)
  dash.getRange('A1:P2').setBackground('#142238').setFontColor('#FFFFFF').setVerticalAlignment('middle');
  dash.getRange('A1:K2').merge().setValue('THE DAIKY MIX | EXECUTIVE COMMAND DASHBOARD')
    .setFontColor('#D6B779').setFontSize(15).setFontWeight('bold');
  dash.getRange('L1').setValue('Period:').setHorizontalAlignment('right').setFontColor('#CBD5E1');
  dash.getRange('M1').setValue('All').setBackground('#FFFFFF').setFontColor('#142238').setFontWeight('bold').setHorizontalAlignment('center');
  dash.getRange('N1').setValue('Channel:').setHorizontalAlignment('right').setFontColor('#CBD5E1');
  dash.getRange('O1').setValue('All').setBackground('#FFFFFF').setFontColor('#142238').setFontWeight('bold').setHorizontalAlignment('center');
  dash.getRange('N2').setValue('FX VND/CNY:').setHorizontalAlignment('right').setFontColor('#CBD5E1');
  dash.getRange('O2').setValue(3620).setBackground('#FFFFFF').setFontColor('#142238').setFontWeight('bold').setNumberFormat('#,##0');
  dash.getRange('A2:P2').setBorder(null, null, true, null, null, null, '#D6B779', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  // Dropdown validation cho Period & Channel
  var periodRule = SpreadsheetApp.newDataValidation().requireValueInList(['All', '2026-12', '2027-01', '2027-02', '2027-03'], true).build();
  dash.getRange('M1').setDataValidation(periodRule);
  var channelRule = SpreadsheetApp.newDataValidation().requireValueInList(['All', 'Shopee', 'TikTok', 'Storefront', 'Zalo'], true).build();
  dash.getRange('O1').setDataValidation(channelRule);

  // 5 KPI Cards (Row 4-6)
  var kpiSpecs = [
    ['A', 'C', 'GROSS REVENUE', '=SUMIFS(Orders!$F$2:$F, Orders!$E$2:$E, "<>cancelled", Orders!$C$2:$C, IF($M$1="All","*",$M$1&"*"), Orders!$I$2:$I, IF($O$1="All","*",$O$1))', '#,##0" đ"', '="Kênh: " & $O$1 & " | Kỳ: " & $M$1'],
    ['D', 'F', 'NET PROFIT & MARGIN', '=A5 - SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$E$2:$E, IF($M$1="All","*",$M$1&"*"))', '#,##0" đ"', '=IF(A5>0, TEXT(D5/A5,"0.0%") & " Net Margin", "0.0%")'],
    ['G', 'I', 'CASHFLOW BALANCE', '=SUMIF(Finance!$B$2:$B,"INCOME",Finance!$D$2:$D) - SUMIF(Finance!$B$2:$B,"EXPENSE",Finance!$D$2:$D)', '#,##0" đ"', '="Thu-Chi sổ cái Finance"'],
    ['J', 'L', 'ORDERS & RESERVED', '=COUNTIFS(Orders!$E$2:$E,"<>cancelled", Orders!$C$2:$C, IF($M$1="All","*",$M$1&"*")) & " Orders"', '@', '=SUMIF(Reservations!$E$2:$E,"active",Reservations!$D$2:$D) & " Reserved | " & COUNTIF(I20:I25,"<>Healthy") & " Alert"'],
    ['M', 'P', 'STOREFRONT VIEWS', '=IFERROR(VLOOKUP("page_views", StoreAnalytics!$A$2:$B, 2, FALSE), 0)', '#,##0" views"', '="Đo trực tiếp từ StoreAnalytics"']
  ];

  kpiSpecs.forEach(function(k) {
    dash.getRange(k[0] + '4:' + k[1] + '4').merge().setValue(k[2]).setFontSize(9).setFontWeight('bold').setFontColor('#475569').setHorizontalAlignment('center');
    dash.getRange(k[0] + '5:' + k[1] + '5').merge().setFormula(k[3]).setNumberFormat(k[4]).setFontSize(15).setFontWeight('bold').setFontColor('#142238').setHorizontalAlignment('center');
    dash.getRange(k[0] + '6:' + k[1] + '6').merge().setFormula(k[5]).setFontSize(9).setFontColor('#15803D').setHorizontalAlignment('center');
    dash.getRange(k[0] + '4:' + k[1] + '6').setBackground('#FFFFFF').setBorder(true, true, true, true, false, false, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  });

  // Bảng Tồn kho 6 SKU Chuẩn (A18:I25)
  dash.getRange('A18:I18').merge().setValue('6 SKU INVENTORY & RESERVATION ALERTS').setBackground('#142238').setFontColor('#FFFFFF').setFontWeight('bold');
  dash.getRange('A19:I19').setValues([['SKU', 'Product Line', '', 'On Hand', 'Reserved', 'Available', 'Min', 'Gap', 'Status']])
    .setBackground('#F1F5F9').setFontWeight('bold').setFontColor('#142238');
  dash.getRange('B19:C19').merge();

  var skus = [
    ['TDM-CUBE-12-PRO', 'LumiCube Moss 12cm Pro'],
    ['TDM-CUBE-10', 'LumiCube Moss 10cm Standard'],
    ['TDM-DIY-KIT', 'LumiCube DIY Kit'],
    ['TDM-AROMA-CRYSTAL', 'LumiAroma Đá Thạch Anh'],
    ['TDM-SANDFLOW-LAMP', 'LumiSand Đèn Tranh Cát 3D'],
    ['REF-CRYSTAL-B2B', 'Pha Lê Khắc Laser 3D K9 B2B']
  ];
  for (var i = 0; i < skus.length; i++) {
    var row = 20 + i;
    dash.getRange('B' + row + ':C' + row).merge();
    dash.getRange('A' + row).setValue(skus[i][0]).setFontWeight('bold');
    dash.getRange('B' + row).setValue(skus[i][1]);
    dash.getRange('D' + row).setFormula('=SUMIFS(Inventory!$D$2:$D, Inventory!$B$2:$B, A' + row + ', Inventory!$C$2:$C, "IN") - SUMIFS(Inventory!$D$2:$D, Inventory!$B$2:$B, A' + row + ', Inventory!$C$2:$C, "OUT")');
    dash.getRange('E' + row).setFormula('=SUMIFS(Reservations!$D$2:$D, Reservations!$C$2:$C, A' + row + ', Reservations!$E$2:$E, "active")');
    dash.getRange('F' + row).setFormula('=MAX(0, D' + row + '-E' + row + ')');
    dash.getRange('G' + row).setFormula('=IFERROR(VLOOKUP(A' + row + ', {Products!$B$2:$B, Products!$H$2:$H}, 2, FALSE), 15)');
    dash.getRange('H' + row).setFormula('=F' + row + '-G' + row);
    dash.getRange('I' + row).setFormula('=IF(F' + row + '<G' + row + ', "Low Stock", IF(F' + row + '<=G' + row + '*1.25, "Reorder", "Healthy"))');
  }
  dash.getRange('A19:I25').setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);

  // Conditional Formatting cho cột Status (I20:I25)
  var statusRange = dash.getRange('I20:I25');
  var rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Healthy').setBackground('#DCFCE7').setFontColor('#166534').setRanges([statusRange]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Reorder').setBackground('#FEF3C7').setFontColor('#92400E').setRanges([statusRange]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Low Stock').setBackground('#FEE2E2').setFontColor('#991B1B').setRanges([statusRange]).build()
  ];
  dash.setConditionalFormatRules(rules);

  // Bảng Cơ cấu Chi phí & Action Queue (J18:P25)
  dash.getRange('J18:P18').merge().setValue('FINANCE COST STRUCTURE & ACTION QUEUE').setBackground('#142238').setFontColor('#FFFFFF').setFontWeight('bold');
  var costCats = ['Inventory', 'Ads', 'Packaging', 'Shipping'];
  for (var j = 0; j < costCats.length; j++) {
    var crow = 19 + j;
    dash.getRange('J' + crow).setValue(costCats[j]).setFontWeight('bold');
    dash.getRange('K' + crow).setFormula('=IFERROR(SUMIFS(Finance!$D$2:$D, Finance!$B$2:$B, "EXPENSE", Finance!$C$2:$C, "*"&J' + crow + '&"*")/SUMIF(Finance!$B$2:$B,"EXPENSE",Finance!$D$2:$D), 0)').setNumberFormat('0.0%');
    dash.getRange('L' + crow + ':P' + crow).merge().setFormula('=SPARKLINE(K' + crow + ', {"charttype","bar";"max",1;"color1","#142238"})');
  }
  dash.getRange('J23').setValue('P1 Restock').setFontWeight('bold').setFontColor('#991B1B');
  dash.getRange('K23:P23').merge().setFormula('=IFERROR("Nhập gấp SKU: "&TEXTJOIN(", ",TRUE,FILTER(A20:A25,I20:I25="Low Stock")), "Đủ hàng 6/6 SKU chuẩn")');
  dash.getRange('J24').setValue('Stock Lock').setFontWeight('bold').setFontColor('#92400E');
  dash.getRange('K24:P24').merge().setFormula('="Có "&COUNTIF(Reservations!$E$2:$E,"active")&" phiếu giữ kho đang active — kiểm tra đơn chưa thu tiền"');
  dash.getRange('J25').setValue('B2B / FX').setFontWeight('bold').setFontColor('#142238');
  dash.getRange('K25:P25').merge().setFormula('="Tỷ giá áp dụng: 1 CNY = "&TEXT($O$2,"#,##0")&" đ"');
  dash.getRange('J19:P25').setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);

  // Chèn Biểu đồ Combo (A8:H16) & Donut Kênh bán (I8:L16)
  dash.getCharts().forEach(function(ch) { dash.removeChart(ch); });
  var comboChart = dash.newChart()
    .setChartType(Charts.ChartType.COMBO)
    .addRange(calc.getRange('A1:D7'))
    .setPosition(8, 1, 0, 0)
    .setOption('title', 'Monthly Revenue, COGS & Net Margin %')
    .setOption('series', {
      0: { type: 'bars', color: '#142238', targetAxisIndex: 0 },
      1: { type: 'bars', color: '#4A77A8', targetAxisIndex: 0 },
      2: { type: 'line', color: '#D6B779', targetAxisIndex: 1 }
    })
    .setOption('width', 560)
    .setOption('height', 220)
    .build();
  dash.insertChart(comboChart);

  var donutChart = dash.newChart()
    .setChartType(Charts.ChartType.PIE)
    .addRange(calc.getRange('F1:G5'))
    .setPosition(8, 9, 0, 0)
    .setOption('title', 'Sales Channel Mix')
    .setOption('pieHole', 0.5)
    .setOption('colors', ['#142238', '#1D4E89', '#6488B4', '#D6B779'])
    .setOption('width', 320)
    .setOption('height', 220)
    .build();
  dash.insertChart(donutChart);

  SpreadsheetApp.flush();
}
`;
