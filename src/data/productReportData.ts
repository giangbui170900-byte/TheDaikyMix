import type {
  AliWangWangScript,
  MarketDifferentiationRow,
  ReportProductSpec,
  ReportUserReviewState,
  ScoringWeights,
  SupplierVettingStep,
  WinWinBusinessModel,
} from '../types/productReport';

export const PRODUCT_REPORT_STORAGE_KEY = 'tdm_product_report_review_v2';

export const DEFAULT_RMB_TO_VND = 3700;

export const DEFAULT_SCORING_WEIGHTS: ScoringWeights = {
  margin: 25,
  copyright: 25,
  shipping: 20,
  ltv: 15,
  dna: 15,
};

export const ALIWANGWANG_CHAT_SCRIPTS: AliWangWangScript[] = [
  {
    id: 'real_video',
    title: '01. Xin Ảnh & Video Quay Mộc Thật Tại Xưởng',
    useCase: 'Gửi ngay lần chat đầu để loại shop thương mại dùng ảnh render ảo',
    chineseText:
      '你好，我是越南礼品品牌采购，想先拿样品测试。请发一下这款产品的实物实拍图和通电工作视频（不要精修图），谢谢！',
    vietnameseMeaning:
      'Xin chào, tôi là bên thu mua thương hiệu quà tặng Việt Nam muốn nhập mẫu test trước. Vui lòng gửi giúp tôi ảnh chụp thực tế và video quay sản phẩm đang bật chạy (không dùng ảnh chỉnh sửa), cảm ơn!',
  },
  {
    id: 'blank_moq',
    title: '02. Hỏi Phôi Trơn Không Bản Quyền & MOQ Nhập Thử',
    useCase: 'Dành cho Hộp NFC, Đèn Khối Ảnh YW-104 & Pha lê B2B để né gậy bản quyền',
    chineseText:
      '我们需要空白无任何明星图案的中性款式（可自己定制），请问拿3个样品和后期10-30个小批量起订价分别是多少？',
    vietnameseMeaning:
      'Chúng tôi cần bản phôi trơn trung tính không in hình nghệ sĩ/bản quyền (để tự tùy biến). Xin báo giá lấy 3 mẫu test và giá nhập lô nhỏ 10–30 bộ là bao nhiêu?',
  },
  {
    id: 'wood_crate_spare',
    title: '03. Yêu Cầu Đóng Kiện Gỗ + Xốp EPE + Bù 2% Linh Kiện',
    useCase: 'Chốt trước khi thanh toán cho Pha lê, Đèn Thạch Anh & Tranh Cát',
    chineseText:
      '因为要发国际物流到越南，麻烦每个单独用加厚珍珠棉包装，外箱一定要打木架。另外请随货赠送2%易损配件（如USB线/NFC卡/小零件），感谢支持！',
    vietnameseMeaning:
      'Vì hàng cần đi vận chuyển quốc tế về Việt Nam, vui lòng bọc riêng từng hộp bằng xốp EPE dày và bên ngoài bắt buộc đóng kiện gỗ. Ngoài ra tặng kèm giúp 2% phụ kiện dự phòng (dây USB/thẻ NFC/chi tiết nhỏ).',
  },
  {
    id: 'qc_tolerance',
    title: '04. Khóa Dung Sai Gỗ/Kính & Bắt Buộc Test 5V Trước Xuất Xưởng',
    useCase: 'Đàm phán đặt làm sẵn nguyên cụm (Turnkey) để về VN không phải sửa lại',
    chineseText:
      '请确认木底座与灯体尺寸公差控制在±0.5mm内，全部采用5V USB安全供电。发货前请务必逐个测试灯光、不漏液和配件完整再封箱。',
    vietnameseMeaning:
      'Xác nhận giúp dung sai kích thước đế gỗ và thân đèn nằm trong ±0.5mm, toàn bộ dùng nguồn 5V USB an toàn. Trước khi gửi bắt buộc test từng cái về ánh sáng, không rò nước và đủ phụ kiện mới niêm phong.',
  },
];

export const REPORT_PRODUCTS: ReportProductSpec[] = [
  // =========================================================================
  // NHÓM A: 4 DÒNG SẢN PHẨM TỪ 11 ẢNH ĐÍNH KÈM CỦA BẠN
  // =========================================================================
  {
    id: 'ref-nfc-box',
    code: 'REF-NFC-BOX',
    group: 'attached',
    groupLabel: 'Nhóm A · Sản phẩm đính kèm (4 ảnh)',
    name: 'Hộp Nhạc NFC Xoay Phát Sáng Acrylic Kèm 9 Thẻ Nhạc',
    englishRef: 'NFC Rotating Luminous Music Box + 9 NFC Mini Cards',
    tagline: 'Sân khấu thu nhỏ phát sáng, xoay nhân vật và chạm thẻ NFC phát từng bài nhạc riêng',
    dimensions: '15 × 12 × 13cm (cả giá đỡ 9 thẻ bên hông)',
    packageBoxCm: {l: 20, w: 17, h: 16},
    weightGram: 480,
    materials: 'Hộp mica acrylic đen in UV + cụm motor xoay + mạch loa NFC + 9 thẻ NFC mini + figure standee 2mm',
    coreMechanism:
      'Đặt từng thẻ NFC lên vùng đọc mặt trước để phát bài hát tương ứng; trục giữa tự xoay figure dưới ánh đèn sân khấu LED ấm.',
    targetSegment: 'Fan K-pop / Hip-hop / Indie, cặp đôi lưu kỷ niệm 9 bài hát yêu thích, quà sinh nhật Gen Z (16–26 tuổi)',
    differentiationNote:
      'Khác hoàn toàn dòng tĩnh: kết hợp nghe nhạc trực tiếp bằng thẻ vật lý tạo trải nghiệm "cắm băng cassette" cổ điển cực hút người trẻ.',
    gallery: [
      {
        src: '/assets/aistudio/IMG_5300_b2c92f5e.jpeg',
        figLabel: 'Fig. A1.1',
        caption: 'Phiên bản Street Dance Battle: 4 standee vũ công, khay đựng 9 thẻ NFC bên hông và nút vinyl phát nhạc.',
      },
      {
        src: '/assets/aistudio/IMG_5299_ffad986b.jpeg',
        figLabel: 'Fig. A1.2',
        caption: 'Tính năng tùy biến gương mặt nhân vật chỉ từ 1 ảnh chính diện; tích hợp 3 chức năng Nhạc + Xoay + Đèn.',
      },
      {
        src: '/assets/aistudio/IMG_5302_0ad8f29f.jpeg',
        figLabel: 'Fig. A1.3',
        caption: 'Phiên bản Band nhạc 5 thành viên nền hồng pastel: khe băng cassette mặt trước & 9 thẻ NFC nhạc riêng.',
      },
      {
        src: '/assets/aistudio/IMG_5301_c0f4e832.jpeg',
        figLabel: 'Fig. A1.4',
        caption: 'Góc nhìn từ trên xuống cụm sân khấu xoay, đèn hắt backdrop và khay 9 thẻ bài hát.',
      },
    ],
    highlights: [
      'Trải nghiệm vật lý độc đáo: 9 thẻ NFC phát 9 bài nhạc hoặc lời nhắn ghi âm khác nhau.',
      'Có thể nhận custom gương mặt cặp đôi / nhóm bạn thân lên figure thay vì dùng hình idol có bản quyền.',
      'Hiệu ứng quay video TikTok rất bắt mắt nhờ đèn sân khấu, chuyển động xoay và âm thanh.',
    ],
    riskWarnings: [
      'CẤM bán sẵn hình idol/ca sĩ nổi tiếng khi chưa có bản quyền vì dễ bị sàn Shopee/TikTok khóa gian hàng.',
      'Linh kiện điện tử phức tạp (loa + motor xoay + đầu đọc NFC): tỷ lệ lỗi kỹ thuật cao hơn đèn tĩnh, cần test 100% trước khi giao.',
      'Standee acrylic rời dễ gãy ngàm nếu không chèn mút riêng từng chi tiết.',
    ],
    rmbWholesaleRange: '48 – 68 RMB / bộ (tùy cấu hình pin sạc & số thẻ)',
    rmbMin: 48,
    rmbMax: 68,
    importShippingVnd: 32000,
    vnFinishingPackagingVnd: 28000,
    totalCogsVnd: 265000,
    retailPriceVnd: 499000,
    b2bPriceVnd: 429000,
    platformFeePct: 20,
    estimatedCm2Pct: 26.9,
    defectAndReturnPct: 3.5,
    moqTierDiscountPct: {moq10: 0, moq50: 6, moq200: 12},
    repeatOrders12m: 0.4,
    repeatOrderProfitVnd: 45000,
    repeatPotentialScore: 'Trung bình (mua thêm bộ thẻ NFC / quà tặng bạn bè)',
    shippingSafetyScore: 'Khá tốt (acrylic không vỡ như kính, nhưng cần chống gãy figure)',
    copyrightSafety: 'Cần ảnh khách tự gửi',
    recommendedPriority: 'Làm Theo Đơn Cá Nhân Hóa / B2B',
    costBreakdown: [
      {item: 'Cụm hộp nhạc xoay + loa + đầu đọc NFC + 9 thẻ trắng/in', source: 'Xưởng Thâm Quyến / Nghĩa Ô (1688)', rmbRange: '48 – 65 RMB', vndCost: 205000},
      {item: 'Cước vận chuyển Trung–Việt + bảo hiểm linh kiện điện tử', source: 'Line TMĐT / Ghép lô', vndCost: 32000},
      {item: 'Hộp cứng bảo vệ + xốp định hình + cáp sạc + thẻ HDSD VN', source: 'Xưởng bao bì VN', vndCost: 28000},
    ],
    keywords1688: [
      'NFC旋转发光音乐盒 定制',
      'NFC音乐卡片盒 亚克力 摆件',
      'NFC唱片机 音乐盒 礼物',
    ],
    swot: {
      strengths: [
        'Tương tác đa giác quan (âm thanh + chuyển động xoay + ánh sáng), khác biệt rõ với đèn ngủ thông thường.',
        'Cho phép nạp lời chúc ghi âm hoặc bài hát kỷ niệm của riêng cặp đôi vào thẻ NFC.',
      ],
      weaknesses: [
        'Giá vốn nhập cao (~265k), chứa pin/motor/chip nên tỷ lệ bảo hành điện tử cao hơn hàng tĩnh.',
        'Thời gian xử lý đơn custom mặt nhân vật chậm hơn 2–3 ngày so với hàng sẵn.',
      ],
      opportunities: [
        'Đánh tệp Fanclub, kỷ niệm nhóm bạn tốt nghiệp, quà cưới/kỷ niệm ghi âm giọng nói.',
        'Tạo bộ sưu tập nhân vật thiết kế độc quyền của THE DAIKY MIX (chibi bản quyền riêng).',
      ],
      threats: [
        'Rủi ro quét bản quyền thương hiệu/hình ảnh nghệ sĩ trên sàn TMĐT rất gắt.',
        'Các shop Trung Quốc đổ bộ bán phá giá mẫu phổ thông không custom.',
      ],
      actions: {
        so: 'Biến 9 thẻ NFC thành "9 Lời Nhắn Ghi Âm Sinh Nhật / Kỷ Niệm Của Bạn" + nhân vật vẽ chibi theo ảnh khách gửi.',
        wo: 'Chỉ nhận đặt trước (Pre-order 3–5 ngày) hoặc nhập sẵn phôi hộp nhạc chưa lắp figure để không đọng vốn.',
        st: 'Tuyệt đối không dùng tên ca sĩ/album gốc trên tiêu đề Shopee; chỉ dùng ảnh demo nhân vật nguyên bản của shop.',
        wt: 'Áp dụng quy trình test đọc cả 9 thẻ NFC và chạy motor 10 phút liên tục trước khi niêm phong hộp.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 48,
      turnkeyRmbMax: 65,
      turnkeyCogsVnd: 265000,
      hybridCogsVnd: 355000,
      turnkeyLeadDays: 10,
      hybridLeadDays: 22,
      turnkeyMinutesPerUnit: 4,
      hybridMinutesPerUnit: 35,
      turnkeyEaseScore: 8,
      hybridEaseScore: 3,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đặt làm sẵn 100% rẻ & nhanh hơn hẳn',
      actionNote:
        'NOTE THỰC HIỆN: Tuyệt đối KHÔNG mua mạch NFC, loa và motor rời về tự hàn tại VN (vừa đắt hơn ~90k/bộ vừa lỗi mạch cao). Hãy ĐẶT LÀM SẴN toàn bộ cụm hộp nhạc phôi trơn tại Thâm Quyến/1688; tại VN chỉ nạp nhạc vào thẻ NFC (2 phút/hộp) hoặc gắn standee ảnh khách.',
      turnkeySummary: 'Nhập sẵn hộp nhạc xoay + 9 thẻ trắng đồng bộ từ 1 xưởng 1688 (~265k về kho, 4 phút kiểm tra & nạp nhạc tại VN).',
      hybridSummary: 'Tự mua rời mạch NFC + loa + motor + cắt mica + tự hàn lắp tại VN (~355k+, tốn 35 phút/hộp, rủi ro chập mạch rất cao).',
    },
    scoringBaseline: {
      marginScore: 68,
      copyrightScore: 55,
      shippingScore: 64,
      ltvScore: 62,
      dnaScore: 66,
    },
  },
  {
    id: 'ref-photo-cube',
    code: 'REF-PHOTO-CUBE',
    group: 'attached',
    groupLabel: 'Nhóm A · Sản phẩm đính kèm (5 ảnh)',
    name: 'Đèn Khối Lập Phương In Ảnh & Lời Chúc Đế Gỗ LED (Mã YW-104)',
    englishRef: 'Custom Printed Acrylic Photo Cube Lamp on Wooden LED Base',
    tagline: 'Khối đèn lập phương 5 mặt in ảnh kỷ niệm / typography nghệ thuật rọi sáng từ đế gỗ',
    dimensions: '10 × 10 × 10cm (khối acrylic) + đế gỗ 12 × 12 × 2.5cm',
    packageBoxCm: {l: 15, w: 15, h: 14},
    weightGram: 390,
    materials: '5 tấm acrylic đen/mờ ghép ngàm in UV + đế gỗ sáng màu gắn đèn LED hắt đáy dùng dây USB',
    coreMechanism:
      'Ánh sáng LED vàng ấm từ khe đế gỗ xuyên qua các chi tiết trong suốt / bán trong suốt của 5 mặt hình ảnh và nắp trên.',
    targetSegment: 'Học sinh sinh viên, quà kỷ niệm tình yêu, trang trí phòng ngủ fan âm nhạc (ngân sách dễ tiếp cận 239k–289k)',
    differentiationNote:
      'Mẫu đèn in ảnh lắp ghép gọn nhẹ (mã tham chiếu YW-104 trong ảnh bạn gửi), giá nhập rẻ nhất trong 4 mẫu gửi kèm.',
    gallery: [
      {
        src: '/assets/aistudio/IMG_5298_ad33f70c.jpeg',
        figLabel: 'Fig. A2.1',
        caption: 'Biến thể chân dung 2 mặt & câu trích dẫn khắc sáng trên nắp khối lập phương.',
      },
      {
        src: '/assets/aistudio/IMG_5297_a62540b1.jpeg',
        figLabel: 'Fig. A2.2',
        caption: 'Biến thể ghép nhiều khung ảnh vuông dạng Album Collage rực sáng viền đế.',
      },
      {
        src: '/assets/aistudio/IMG_5296_227d1576.jpeg',
        figLabel: 'Fig. A2.3',
        caption: 'Biến thể tông phim điện ảnh tối giản (mã thùng tham chiếu YW-104).',
      },
      {
        src: '/assets/aistudio/IMG_5295_472b4faa.jpeg',
        figLabel: 'Fig. A2.4',
        caption: 'Biến thể chữ viết tay Neon nghệ thuật & thông điệp truyền cảm hứng — an toàn bản quyền nhất.',
      },
      {
        src: '/assets/aistudio/IMG_5294_4616fc52.jpeg',
        figLabel: 'Fig. A2.5',
        caption: 'Biến thể Concert kỷ niệm nhiều khoảnh khắc; lưu ý bản gốc lộ dây USB trắng.',
      },
    ],
    highlights: [
      'Giá nhập rất nhẹ (~125k đã về VN), dễ làm sản phẩm mồi kéo đơn số lượng trên TikTok/Shopee.',
      'Trọng lượng nhẹ, tháo rời phẳng hoặc lắp sẵn đều ít vỡ hơn thủy tinh.',
      'Rất hợp phiên bản chữ viết tay/ảnh kỷ niệm cá nhân (như mẫu Fig. A2.4) để né hoàn toàn rủi ro bản quyền.',
    ],
    riskWarnings: [
      'Mối nối răng cưa 5 tấm acrylic ở góc nhìn gần kém sang hơn kính liền và nếu làm dây USB trắng rẻ tiền sẽ giảm giá trị cảm nhận.',
      'In UV số lượng 1 cái theo ảnh khách tại VN có thể đội chi phí nếu chưa liên kết được xưởng in phẳng UV gần kho.',
    ],
    rmbWholesaleRange: '18 – 28 RMB / bộ (phôi đế gỗ + tấm in sẵn hoặc phôi trắng)',
    rmbMin: 18,
    rmbMax: 28,
    importShippingVnd: 18000,
    vnFinishingPackagingVnd: 24000,
    totalCogsVnd: 125000,
    retailPriceVnd: 269000,
    b2bPriceVnd: 219000,
    platformFeePct: 20,
    estimatedCm2Pct: 33.5,
    defectAndReturnPct: 1.0,
    moqTierDiscountPct: {moq10: 0, moq50: 7, moq200: 14},
    repeatOrders12m: 0.3,
    repeatOrderProfitVnd: 35000,
    repeatPotentialScore: 'Thấp–Trung bình (mua dịp kỷ niệm mới)',
    shippingSafetyScore: 'Rất tốt (nhựa acrylic bền, gần như 0% vỡ)',
    copyrightSafety: 'Cần ảnh khách tự gửi',
    recommendedPriority: 'Làm Theo Đơn Cá Nhân Hóa / B2B',
    costBreakdown: [
      {item: 'Đế gỗ LED vuông + 5 tấm acrylic cắt laser + in UV mẫu', source: 'Nghĩa Ô / Quảng Đông (1688)', rmbRange: '18 – 26 RMB', vndCost: 83000},
      {item: 'Cước vận chuyển Trung–Việt', source: 'Line ghép bao', vndCost: 18000},
      {item: 'Đóng gói hộp quà + xốp bọc + thay dây bọc dù (khuyến nghị nâng cấp)', source: 'VN', vndCost: 24000},
    ],
    keywords1688: [
      '亚克力照片小夜灯 魔方 木底座',
      '来图定制 发光相框 立体魔方灯',
      '演唱会应援 亚克力小夜灯 定制',
    ],
    swot: {
      strengths: [
        'Vốn nhập thấp nhất trong bộ 4 mẫu, dễ tiếp cận mức giá <270k trên sàn.',
        'Đóng gói ship tỉnh an toàn gần như tuyệt đối.',
      ],
      weaknesses: [
        'Cảm giác vật liệu acrylic răng cưa & dây USB trắng ở bản gốc 1688 nhìn hơi "phổ thông", chưa đủ sang bằng phân khúc cao cấp.',
      ],
      opportunities: [
        'Kết hợp máy in ảnh/UV phẳng đối tác VN để nhận "In 5 ảnh kỷ niệm của bạn giao trong 24h" — chuyển hoàn toàn sang quà tặng cá nhân hóa.',
      ],
      threats: [
        'Rất dễ bị các shop Trung Quốc bán xuyên biên giới trực tiếp với giá 150k–190k nếu shop chỉ bán mẫu in sẵn đại trà.',
      ],
      actions: {
        so: 'Định vị là "Đèn Ký Ức 5 Mặt In Ảnh & Chữ Viết Tay Của Riêng Bạn" (mẫu Fig. A2.4), đặt riêng hộp quà chuẩn để vượt mặt hàng cross-border trần.',
        wo: 'Thương lượng xưởng VN hoặc chọn mẫu đế gỗ tối màu + dây dù đen/kem thay cho dây trắng phổ thông.',
        st: 'Không nhập sẵn hình ca sĩ; dùng ảnh lifestyle của cặp đôi/bạn thân hoặc artwork câu chúc độc quyền của shop.',
        wt: 'Dán phim bảo vệ chống trầy mặt acrylic hai chiều và hướng dẫn khách bóc seal khi mở hộp để giảm khiếu nại xước mặt.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 18,
      turnkeyRmbMax: 26,
      turnkeyCogsVnd: 125000,
      hybridCogsVnd: 165000,
      turnkeyLeadDays: 8,
      hybridLeadDays: 14,
      turnkeyMinutesPerUnit: 3,
      hybridMinutesPerUnit: 18,
      turnkeyEaseScore: 9,
      hybridEaseScore: 5,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đặt phôi làm sẵn 1688 rẻ hơn ~40k/cái',
      actionNote:
        'NOTE THỰC HIỆN: Phôi đế gỗ LED + bộ 5 tấm mica cắt ngàm trên 1688 chỉ 18–26 RMB (rẻ hơn ~40k so với cắt mica & làm đế gỗ lẻ tại VN). Hãy ĐẶT SẴN phôi đế gỗ + tấm nền câu chúc chữ viết tay (Fig. A2.4) từ xưởng; chỉ thuê in phẳng UV tại VN khi có đơn in ảnh cá nhân lấy gấp 24h.',
      turnkeySummary: 'Nhập sẵn bộ đế gỗ LED + tấm in typography gốc (~125k về kho, đóng gói giao ngay trong 3 phút).',
      hybridSummary: 'Đặt xưởng VN làm đế gỗ LED + cắt laser 5 tấm acrylic + in UV lẻ từng bộ (~165k+, tốn 18 phút/bộ).',
    },
    scoringBaseline: {
      marginScore: 78,
      copyrightScore: 60,
      shippingScore: 95,
      ltvScore: 45,
      dnaScore: 62,
    },
  },
  {
    id: 'ref-crystal-b2b',
    code: 'REF-CRYSTAL-B2B',
    group: 'attached',
    groupLabel: 'Nhóm A · Sản phẩm đính kèm (1 ảnh)',
    name: 'Đèn Khối Pha Lê Khắc Laser 3D Kèm Ống Cắm Bút Gỗ B2B',
    englishRef: '3D Laser Engraved Crystal Block + Solid Wood Touch Pen Holder',
    tagline: 'Quà tặng để bàn doanh nghiệp sang trọng: khối pha lê K9 khắc công trình 3D + ống cắm bút khắc logo',
    dimensions: 'Đế 21×7×11cm · Khối K9 10×6×6cm',
    packageBoxCm: {l: 25, w: 15, h: 12},
    weightGram: 950,
    materials: 'Pha lê quang học K9 khắc laser ngầm 3D + gỗ sồi/dẻ gai nguyên khối + công tắc chạm cảm ứng kim loại',
    coreMechanism:
      'Chạm nhẹ nút cảm ứng âm trên mặt gỗ để bật tắt và đổi cường độ LED hắt xuyên qua họa tiết 3D bên trong khối pha lê đặc.',
    targetSegment:
      'Doanh nghiệp B2B (kỷ niệm 5–20 năm thành lập, quà tri ân đối tác, sự kiện BĐS/Ngân hàng, quà tặng sếp nam)',
    differentiationNote:
      'Sản phẩm thuần công năng văn phòng + kỷ niệm cột mốc doanh nghiệp, nặng tay và sang trọng nhất cho kênh B2B.',
    gallery: [
      {
        src: '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
        figLabel: 'Fig. A3.1',
        caption: 'Ảnh Studio sạch thương hiệu THE DAIKY MIX: Khối pha lê K9 khắc 3D kết hợp ống cắm bút gỗ cảm ứng & hộp Navy CNC.',
      },
      {
        src: '/assets/aistudio/IMG_5286_883dc7d8.jpeg',
        figLabel: 'Fig. A3.2',
        caption: 'Mẫu thực tế tham chiếu từ xưởng Phố Giang: khối pha lê khắc mô hình & ống bút gỗ có nút chạm cảm ứng.',
      },
    ],
    highlights: [
      'Cực kỳ ăn điểm với bộ phận Thu mua / HR doanh nghiệp nhờ bề mặt khắc logo rộng trên cả pha lê lẫn ống bút gỗ.',
      'Tính hữu dụng thật (đựng bút + đèn bàn làm việc), giữ thương hiệu đối tác hiện diện mỗi ngày.',
      'An toàn bản quyền 100% vì khắc chính logo hoặc tòa nhà công ty khách đặt; phù hợp đánh sóng Quà Tết / Tân gia Q1/2027.',
    ],
    riskWarnings: [
      'Trọng lượng nặng (~0.95–1.1kg/bộ), nếu vận chuyển đường bộ/air sai quy cách cước sẽ đội thêm 25k–45k/bộ.',
      'Bắt buộc chuẩn bị phương án hóa đơn VAT đầu vào chính ngạch khi chào thầu đơn B2B doanh nghiệp (30–200 bộ).',
      'Khắc 3D trong pha lê bắt buộc làm tại xưởng có máy laser 3D nội khối (1688 MOQ thường 10–30 bộ khi dựng file 3D tòa nhà riêng).',
    ],
    rmbWholesaleRange: '36 – 58 RMB / bộ (tùy size pha lê & có khắc file 3D riêng hay không)',
    rmbMin: 36,
    rmbMax: 58,
    importShippingVnd: 45000,
    vnFinishingPackagingVnd: 32000,
    totalCogsVnd: 245000,
    retailPriceVnd: 489000,
    b2bPriceVnd: 399000,
    platformFeePct: 14,
    estimatedCm2Pct: 35.9,
    defectAndReturnPct: 1.0,
    moqTierDiscountPct: {moq10: 0, moq50: 8, moq200: 15},
    repeatOrders12m: 1.3,
    repeatOrderProfitVnd: 120000,
    repeatPotentialScore: 'Cao ở kênh B2B (đặt lặp lại cho nhân sự mới / hội nghị hàng năm)',
    shippingSafetyScore: 'Cần xốp EPE mật độ cao vì pha lê đặc nặng dễ nứt góc nếu rơi',
    copyrightSafety: 'An toàn 100%',
    recommendedPriority: 'Ưu tiên Nhập Mẫu Đợt 1',
    costBreakdown: [
      {item: 'Khối pha lê K9 khắc 3D + đế gỗ cảm ứng liền ống bút', source: 'Xưởng Phố Giang Chiết Giang (1688)', rmbRange: '36 – 52 RMB', vndCost: 168000},
      {item: 'Cước vận chuyển hàng nặng ~1kg Trung–Việt', source: 'Line nặng tiết kiệm', vndCost: 45000},
      {item: 'Khắc logo bổ sung tại VN + hộp quà định hình mút cứng', source: 'Xưởng VN', vndCost: 32000},
    ],
    keywords1688: [
      '3D内雕水晶笔筒 实木发光底座 定制',
      '水晶发光摆件 企业周年庆礼品 刻字',
      '创意实木笔筒 台灯 商务伴手礼定制',
    ],
    swot: {
      strengths: [
        'Độ nặng tay & hoàn thiện công nghiệp cao, tạo ấn tượng ngay khi cầm tặng sếp/đối tác.',
        'Khả năng nhận đơn B2B 30–100+ bộ với biên lợi nhuận ổn định, thu cọc 50% giúp xoay vòng vốn tinh gọn 1–2 người.',
      ],
      weaknesses: [
        'Khó bán lẻ ngẫu hứng ở mức giá 489k nếu chưa gắn câu chuyện quà tặng sếp/tân gia.',
        'Thời gian đặt file 3D từ xưởng TQ mất 7–12 ngày.',
      ],
      opportunities: [
        'Đẩy mạnh chào gói "Quà Tết Tri Ân & Vinh Danh Nhân Sự" tới công ty Tech, BĐS, Ngân hàng ngay từ tháng 01/2027.',
        'Áp dụng quy chuẩn khắc 2 nấc: đơn lẻ Hỏa tốc 2h dùng phôi câu chúc khắc sẵn; đơn khắc tên riêng gom file 15h00 gửi xưởng laser.',
      ],
      threats: [
        'Rủi ro vỡ cạnh pha lê nếu đơn vị vận chuyển ném hàng hoặc thiếu chứng từ VAT cho khách công ty.',
      ],
      actions: {
        so: 'Nhập 3 mẫu thật trong tháng 12/2026 từ tối thiểu 3 xưởng Phố Giang kèm Golden Sample màu gỗ óc chó để làm hộp mẫu chào HR doanh nghiệp.',
        wo: 'Chỉ nhận dựng file khắc 3D bên trong pha lê cho lô >= 20 bộ; dưới 20 bộ dùng phôi họa tiết sẵn + khắc tên riêng lên ống bút gỗ (gom đơn lúc 15h00 hàng ngày).',
        st: 'Đầu tư khuôn xốp EPE dày 25mm ôm khít tách rời khối pha lê khỏi phần đế gỗ và chốt trước tuyến vận chuyển chính ngạch có VAT cho đơn B2B.',
        wt: 'Yêu cầu xưởng 1688 báo giá theo bậc số lượng (10 / 30 / 100 bộ) và gửi video thả test đóng gói ở độ cao 40cm.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 36,
      turnkeyRmbMax: 52,
      turnkeyCogsVnd: 245000,
      hybridCogsVnd: 295000,
      turnkeyLeadDays: 12,
      hybridLeadDays: 24,
      turnkeyMinutesPerUnit: 5,
      hybridMinutesPerUnit: 25,
      turnkeyEaseScore: 8,
      hybridEaseScore: 4,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đặt làm sẵn cụm Pha lê + Đế gỗ rẻ hơn ~50k/cái',
      actionNote:
        'NOTE THỰC HIỆN: ĐẶT LÀM SẴN trọn bộ Pha lê 3D + Đế gỗ cảm ứng từ xưởng Phố Giang (tiết kiệm ~50k/bộ & hợp team 1–2 người). Tại VN tách 2 nấc: phân loại Hỏa tốc 2h gắn câu chúc khắc sẵn; phân loại Khắc tên riêng gom file lúc 15h00 hàng ngày gửi xưởng laser (chuẩn bị 1–2 ngày).',
      turnkeySummary: 'Đặt xưởng TQ làm trọn khối pha lê 3D + đế gỗ cảm ứng (~245k về kho), về VN chỉ khắc laser tên lên ống bút trong 5 phút.',
      hybridSummary: 'Nhập khối pha lê lẻ về tự tiện ống bút gỗ & đấu nút chạm cảm ứng LED tại VN (~295k+, chậm hơn ~12 ngày).',
    },
    scoringBaseline: {
      marginScore: 86,
      copyrightScore: 98,
      shippingScore: 76,
      ltvScore: 78,
      dnaScore: 84,
    },
  },
  {
    id: 'ref-piano-3d',
    code: 'REF-PIANO-3D',
    group: 'attached',
    groupLabel: 'Nhóm A · Sản phẩm đính kèm (1 ảnh)',
    name: 'Hộp Nhạc Gỗ Ghép Hình 3D Đàn Piano Vũ Điệu Cánh Bướm',
    englishRef: '3D Wooden Mechanical Butterfly Grand Piano Music Box',
    tagline: 'Mô hình cơ khí cắt laser đàn Piano cổ điển có cánh bướm vỗ nhịp theo tiếng hộp nhạc dây cót',
    dimensions: '18 × 14 × 17cm (sau khi lắp hoàn chỉnh)',
    packageBoxCm: {l: 24, w: 18, h: 6},
    weightGram: 620,
    materials: 'Gỗ ép basswood in họa tiết UV đa lớp + hộp nhạc dây cót cơ khí + trục cam truyền động cánh bướm',
    coreMechanism:
      'Vặn cót dưới đáy đàn: nhạc vang lên đồng thời cụm trục cam đẩy đôi cánh bướm vỗ lên xuống và các chi tiết trang trí chuyển động.',
    targetSegment: 'Người yêu mô hình DIY tỉ mỉ, quà tặng giáo viên âm nhạc / học sinh 20/11, quà Giáng Sinh mang phong cách cổ điển',
    differentiationNote:
      'Thuần thủ công cơ khí gỗ nghệ thuật mang cảm hứng châu Âu cổ điển — khác hẳn phong cách tối giản hiện đại.',
    gallery: [
      {
        src: '/assets/aistudio/IMG_5303_8a6a8390.png',
        figLabel: 'Fig. A4.1',
        caption: 'Hộp nhạc mô hình đàn Piano cánh bướm hoa văn cổ điển trong không gian Giáng Sinh ấm cúng.',
      },
    ],
    highlights: [
      'Giá trị trưng bày và tính giải trí cao khi khách tự ghép (hoặc nhận thành phẩm).',
      'Dễ tạo nội dung timelapse lắp ráp & chuyển động cánh bướm dịp Noel / 20/11.',
    ],
    riskWarnings: [
      'Nếu bán dạng kit tự ghép: khách thiếu kiên nhẫn dễ làm gãy chi tiết gỗ mảnh -> đánh giá 3–4 sao đòi bù mảnh.',
      'Nếu shop lắp sẵn giao đi: chi tiết cánh bướm và giá nhạc rất mảnh, tỷ lệ gãy khi giao hàng liên tỉnh cao.',
      'Cạnh tranh trực tiếp với các thương hiệu puzzle gỗ lớn (Robotime/Rolife) đã có đại lý chính hãng tại VN.',
    ],
    rmbWholesaleRange: '45 – 68 RMB / bộ (hộp kit phẳng tại xưởng)',
    rmbMin: 45,
    rmbMax: 68,
    importShippingVnd: 28000,
    vnFinishingPackagingVnd: 22000,
    totalCogsVnd: 245000,
    retailPriceVnd: 469000,
    b2bPriceVnd: 399000,
    platformFeePct: 20,
    estimatedCm2Pct: 27.8,
    defectAndReturnPct: 4.5,
    moqTierDiscountPct: {moq10: 0, moq50: 6, moq200: 12},
    repeatOrders12m: 0.2,
    repeatOrderProfitVnd: 25000,
    repeatPotentialScore: 'Thấp (khách mua 1 mẫu trưng bày)',
    shippingSafetyScore: 'Dạng Kit phẳng rất an toàn; dạng lắp sẵn dễ gãy cánh',
    copyrightSafety: 'An toàn 100%',
    recommendedPriority: 'Cân nhắc Khâu Đóng Gói',
    costBreakdown: [
      {item: 'Bộ kit gỗ cắt laser in UV + cụm nhạc dây cót + giấy ráp/sáp', source: 'Chiết Giang / Giang Tô (1688)', rmbRange: '45 – 65 RMB', vndCost: 195000},
      {item: 'Cước vận chuyển Trung–Việt', source: 'Line ghép hộp phẳng', vndCost: 28000},
      {item: 'Tem nhãn tiếng Việt + hướng dẫn phụ trợ + túi quà', source: 'VN', vndCost: 22000},
    ],
    keywords1688: [
      '3D立体木质拼图 蝴蝶钢琴 音乐盒',
      '八音盒 机械木质拼装模型 礼物',
      '古典钢琴 木制手工DIY 音乐盒',
    ],
    swot: {
      strengths: [
        'Cơ chế cánh bướm vỗ kết hợp nhạc không cần dùng điện/pin, giàu tính hoài niệm.',
        'Đóng hộp dạng vỉ gỗ phẳng nên cực gọn kho và không lo vỡ khi nhập từ 1688.',
      ],
      weaknesses: [
        'Khó giữ đồng nhất nhận diện "Midnight Navy + Tối giản" của THE DAIKY MIX vì hoa văn quá cầu kỳ.',
        'Không dễ khắc tên cá nhân hóa trực tiếp nếu không chế thêm thẻ bảng đồng rời.',
      ],
      opportunities: [
        'Chạy thời vụ ngắn dịp Giáng Sinh và 20/11 cho tệp khách thích đồ gỗ thủ công.',
      ],
      threats: [
        'Hàng nhái kém chất lượng giá 250k trên sàn cắt bớt khớp chuyển động hoặc kẹt bánh răng.',
      ],
      actions: {
        so: 'Bán dưới dạng hộp quà "Bộ Lắp Ráp Thư Giãn Cuối Tuần" kèm thẻ hướng dẫn mẹo lắp không gãy bằng tiếng Việt.',
        wo: 'Chỉ bán dạng hộp Kit phẳng nguyên seal (hoặc chỉ giao lắp sẵn nội thành Hỏa Tốc) để tránh rủi ro gãy cánh.',
        st: 'Tặng kèm tuýp keo gỗ & bảng đồng khắc tên dán lên cạnh đàn để tạo dấu ấn riêng của THE DAIKY MIX.',
        wt: 'Kiểm tra kỹ nhà cung cấp có gửi kèm 1–2 chi tiết dự phòng cho các khớp nhỏ nhất trong vỉ gỗ.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 45,
      turnkeyRmbMax: 65,
      turnkeyCogsVnd: 245000,
      hybridCogsVnd: 365000,
      turnkeyLeadDays: 9,
      hybridLeadDays: 25,
      turnkeyMinutesPerUnit: 2,
      hybridMinutesPerUnit: 45,
      turnkeyEaseScore: 9,
      hybridEaseScore: 2,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đặt làm sẵn 100% rẻ hơn ~120k & nhanh gấp 3x',
      actionNote:
        'NOTE THỰC HIỆN: Mẫu cơ khí 3D có hàng trăm khớp gỗ ép & bánh răng cót, tuyệt đối chỉ ĐẶT LÀM SẴN nguyên bộ vỉ Kit phẳng từ 1688 (tiết kiệm >120k/hộp và giảm 45 phút công lắp). Tại VN chỉ dán tem & kẹp HDSD tiếng Việt trong 2 phút.',
      turnkeySummary: 'Nhập sẵn nguyên hộp Kit phẳng cắt laser + in UV sẵn từ xưởng TQ (~245k, 2 phút dán tem VN).',
      hybridSummary: 'Tự cắt laser gỗ ép in UV + nhập cụm cót lẻ + đóng vỉ tại VN (~365k+, tốn nhiều công & sai khớp).',
    },
    scoringBaseline: {
      marginScore: 62,
      copyrightScore: 92,
      shippingScore: 55,
      ltvScore: 35,
      dnaScore: 52,
    },
  },

  // =========================================================================
  // NHÓM B: 2 SẢN PHẨM MỚI ĐỀ XUẤT HOÀN TOÀN (KHÔNG PHẢI LUMICUBE, KHÔNG MỞ RỘNG TỪ 4 MẪU TRÊN)
  // =========================================================================
  {
    id: 'new-aroma-crystal',
    code: 'TDM-AROMA-CRYSTAL',
    group: 'new_proposal',
    groupLabel: 'Nhóm B · Đề xuất Mới Hoàn Toàn (Non-LumiCube)',
    name: 'Đèn Khuếch Tán Tinh Dầu Đá Thạch Anh & Muối Hồng LumiAroma',
    englishRef: 'Walnut & Brass Aromatherapy Salt/Quartz Diffuser Lamp',
    tagline: 'Ánh sáng ấm 3000K + hương tinh dầu tự nhiên trên đá khoáng — tạo doanh thu mua lại định kỳ (Refill LTV)',
    dimensions: '11×11×13.5cm',
    packageBoxCm: {l: 18, w: 18, h: 16},
    weightGram: 760,
    materials:
      'Cốc thủy tinh borosilicate dày 3.5mm + 250g đá thạch anh trắng & muối hồng Himalaya + đế gỗ óc chó Navy LED âm 3000K + bảng đồng THE DAIKY MIX + lọ tinh dầu 30ml',
    coreMechanism:
      'Nhiệt dịu nhẹ từ LED âm kết hợp bề mặt xốp của đá khoáng giúp khuếch tán tinh dầu không cần dùng nước hay đốt nến — cực an toàn cạnh laptop và giấy tờ.',
    targetSegment: 'Dân văn phòng 22–38 tuổi, khách mua quà tân gia / sinh nhật / 08/03 / 20/10, người thích không gian làm việc thơm dịu & thư giãn',
    differentiationNote:
      'KHÁC BIỆT 100%: Không rêu (khác LumiCube), không hộp nhạc NFC, không in ảnh idol, không pha lê 3D khắc tòa nhà, không gỗ ghép cơ khí. Đây là dòng Scent & Ambient Lighting có vòng đời mua lại tinh dầu refill!',
    gallery: [
      {
        src: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
        figLabel: 'Fig. B1.1',
        caption: 'Phiên bản chính: Đế gỗ óc chó phối chân Midnight Navy gắn bảng đồng khắc laser THE DAIKY MIX, cốc đá thạch anh hắt sáng 3000K.',
      },
      {
        src: '/src/assets/images/aroma_crystal_giftset_1796274014886.jpg',
        figLabel: 'Fig. B1.2',
        caption: 'Trọn bộ Giftset: Đèn đá khoáng + chai tinh dầu hổ phách 30ml trong hộp cứng Navy lót khay EPE cắt CNC.',
      },
    ],
    highlights: [
      'Giải quyết bài toán LTV thấp của đồ decor: khách dùng hết lọ tinh dầu 30ml sau 3–4 tháng sẽ quay lại mua thêm mùi mới (Trà Trắng / Tuyết Tùng) với biên lãi tinh dầu tới 65%.',
      'Hòa hợp hoàn toàn bản mệnh Tuyền Trung Thủy 2005 và dùng chung được 1 cỡ hộp cứng Navy với Đèn Tranh Cát (chỉ đổi khay EPE) để tối ưu MOQ bao bì.',
      'An toàn bản quyền tuyệt đối 100% — đóng hộp cực nhanh (3 phút/đơn), lý tưởng cho team 1–2 người mở bán bùng nổ dịp Tết & Valentine 2027.',
    ],
    riskWarnings: [
      'Cần tách túi zip đựng đá khoáng riêng khỏi cốc thủy tinh khi đóng gói trong khay EPE để đá không va vào thành cốc lúc ship.',
      'Bắt buộc có giấy kiểm định / MSDS tinh dầu tự nhiên và tem nhãn phụ tiếng Việt rõ nguồn gốc trên chai 30ml trước khi mở bán số lượng lớn.',
    ],
    rmbWholesaleRange: '24 – 36 RMB (cốc kính + đế LED gỗ + túi đá chưa tính tinh dầu VN)',
    rmbMin: 24,
    rmbMax: 36,
    importShippingVnd: 20000,
    vnFinishingPackagingVnd: 43000,
    totalCogsVnd: 168000,
    retailPriceVnd: 399000,
    b2bPriceVnd: 339000,
    platformFeePct: 20,
    estimatedCm2Pct: 37.9,
    defectAndReturnPct: 0.5,
    moqTierDiscountPct: {moq10: 0, moq50: 8, moq200: 15},
    repeatOrders12m: 2.4,
    repeatOrderProfitVnd: 195000,
    repeatPotentialScore: 'CỰC CAO (tái mua lọ tinh dầu 99k–139k định kỳ mỗi 3 tháng)',
    shippingSafetyScore: 'Rất an toàn khi đặt cốc vào hốc EPE CNC và bọc túi đá ở ngăn phụ',
    copyrightSafety: 'An toàn 100%',
    recommendedPriority: 'Ưu tiên Nhập Mẫu Đợt 1',
    costBreakdown: [
      {item: 'Cốc kính borosilicate dày + túi 250g đá thạch anh & muối hồng + đế gỗ LED 3000K', source: '1688 Turnkey (Chiết Giang)', rmbRange: '24 – 32 RMB', vndCost: 105000},
      {item: 'Cước vận chuyển lô cốc kính & đá', source: 'Line ghép kiện gỗ', vndCost: 20000},
      {item: 'Chai tinh dầu 30ml nhãn riêng (MSDS) + bảng đồng + hộp Navy EPE CNC', source: 'NCC Tinh dầu & Bao bì VN', vndCost: 43000},
    ],
    keywords1688: [
      '扩香石小夜灯 实木底座 喜马拉雅盐石',
      '晶石无火香薰夜灯 玻璃杯 伴手礼',
      '扩香水晶灯 实木USB台灯 礼盒',
    ],
    swot: {
      strengths: [
        'Tạo dòng doanh thu tái mua tự nhiên (Refill tinh dầu) và thời gian hoàn thiện chỉ 3 phút/đơn — chuẩn xương sống cho team 1–2 người.',
        'Dùng chung 1 cỡ hộp cứng Midnight Navy với Đèn Tranh Cát (chỉ đổi khay EPE) giúp gom sản lượng đặt bao bì MOQ 100 hộp rất nhẹ vốn.',
      ],
      weaknesses: [
        'Cảm quan mùi hương mang tính cá nhân (cần chọn sẵn 2 mùi dễ dùng nhất: Trà Trắng & Gỗ Thông/Tuyết Tùng).',
      ],
      opportunities: [
        'Dùng tháng 12/2026 nhập 3 mẫu thật + xin MSDS tinh dầu; đánh mạnh Tết (tân gia), Valentine 14/02 & 08/03/2027.',
        'Chia 2 phân loại giao hàng: Hỏa tốc 2h gắn bảng đồng câu chúc khắc sẵn; Khắc tên riêng gom đơn 15h00 mỗi ngày.',
      ],
      threats: [
        'Cốc thủy tinh trơn dễ lệch tông màu gỗ giữa các xưởng nếu không gửi Golden Sample gỗ óc chó đối chứng.',
      ],
      actions: {
        so: 'Tặng kèm voucher -30% mua chai tinh dầu Refill lần 2 trong Care Card và bật phân loại Hỏa tốc 2h bằng 5 mẫu bảng đồng câu chúc khắc sẵn.',
        wo: 'Đặt 2 mùi "an toàn quốc dân" (White Tea & Cedarwood) kèm chứng từ MSDS đầy đủ; thiết kế chung 1 kích thước hộp cứng Navy với mã Tranh Cát.',
        st: 'Gửi Golden Sample màu gỗ óc chó cho xưởng 1688 và gắn bảng đồng THE DAIKY MIX để tách biệt hẳn với đèn đá muối 120k.',
        wt: 'Stress-test mẫu bật 8 tiếng/ngày trong 7 ngày tại kho + tách túi đá khoáng vào khoang phụ EPE để triệt tiêu 100% vỡ kính.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 24,
      turnkeyRmbMax: 32,
      turnkeyCogsVnd: 168000,
      hybridCogsVnd: 185000,
      turnkeyLeadDays: 9,
      hybridLeadDays: 19,
      turnkeyMinutesPerUnit: 3,
      hybridMinutesPerUnit: 8,
      turnkeyEaseScore: 9,
      hybridEaseScore: 7,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đợt 1 (<100 bộ) Đặt sẵn rẻ hơn ~17k & nhanh hơn 10 ngày',
      actionNote:
        'NOTE THỰC HIỆN: Lô 1 (<100 bộ) ĐẶT LÀM SẴN cụm Cốc + Đá + Đế gỗ LED từ 1 xưởng 1688 (~168k COGS gồm tinh dầu VN có MSDS & hộp cứng Navy dùng chung size với Tranh Cát). Tại VN chỉ mất 3 phút bỏ hộp; Hỏa tốc 2h dùng bảng đồng chúc sẵn, khắc tên riêng gom file 15h00.',
      turnkeySummary: 'Nhập bộ Cốc + Đá + Đế gỗ đèn có sẵn từ 1 xưởng 1688 (~168k đã gồm tinh dầu 30ml & hộp VN, 3 phút bỏ hộp).',
      hybridSummary: 'Nhập cốc + đá TQ, tự tiện đế gỗ óc chó sơn Navy tại xưởng mộc VN để đồng bộ tuyệt đối màu gỗ (~185k, mất 19 ngày phối 2 xưởng).',
    },
    scoringBaseline: {
      marginScore: 88,
      copyrightScore: 100,
      shippingScore: 92,
      ltvScore: 96,
      dnaScore: 96,
    },
  },
  {
    id: 'new-sandflow-lamp',
    code: 'TDM-SANDFLOW-LAMP',
    group: 'new_proposal',
    groupLabel: 'Nhóm B · Đề xuất Mới Hoàn Toàn (Non-LumiCube)',
    name: 'Đèn Tranh Cát Thủy Tinh Chuyển Động 3D LumiSand Zen',
    englishRef: 'Walnut Frame Kinetic Moving Sand Art Rim Lamp',
    tagline: 'Bức tranh núi cát biến đổi độc bản sau mỗi lần lật xoay — chuẩn Hành Thủy vượng khí bàn làm việc',
    dimensions: 'Ø 18cm · Đế 19×5.5×4.5cm',
    packageBoxCm: {l: 23, w: 22, h: 9},
    weightGram: 710,
    materials:
      '2 lớp kính cường lực ép kín chứa nước cất + cát khoáng Navy/Gold/Trắng + viền gỗ óc chó + vòng LED 3000K giấu rãnh + bảng đồng khắc laser',
    coreMechanism:
      'Mỗi lần nhấc đĩa kính xoay ngược 180°, bọt khí giữ nhịp cho dòng cát mịn rơi chậm tạo thành bức tranh đồi núi mới không bao giờ lặp lại, hắt sáng viền LED ấm.',
    targetSegment:
      'Dân văn phòng, lập trình viên/designer giải tỏa căng thẳng (stress relief), quà tặng sếp/đồng nghiệp nam, khách thích phong thủy Hành Thủy',
    differentiationNote:
      'KHÁC BIỆT 100%: Hiệu ứng thị giác động (Kinetic Art) thuần Thủy–Kim, không dùng rêu, không nhạc NFC, không in ảnh idol. Cực kỳ dễ giữ chân người xem trên TikTok trong 3 giây đầu.',
    gallery: [
      {
        src: '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
        figLabel: 'Fig. B2.1',
        caption: 'Thiết kế chuẩn THE DAIKY MIX: Đĩa tranh cát tông Deep Navy · Champagne Gold · Trắng trên đế gỗ óc chó LED 3000K và bảng đồng THE DAIKY MIX.',
      },
      {
        src: '/src/assets/images/sandflow_desk_detail_1796274013849.jpg',
        figLabel: 'Fig. B2.2',
        caption: 'Phối cảnh bàn làm việc buổi tối bên laptop: ánh vàng ấm tạo chiều sâu thư giãn, không chói mắt.',
      },
    ],
    highlights: [
      'Tỷ lệ giữ chân người xem Video ngắn (3s Hook Rate) cao vượt trội — mũi nhọn kéo traffic tự nhiên & KOC nhanh nhất cho team 1–2 người.',
      'Chuẩn phong thủy Tuyền Trung Thủy 2005 (Nước + Kim loại cát vàng + Gỗ khung tròn) và dùng chung 1 cỡ hộp cứng Navy với Đèn Thạch Anh.',
      'Món quà trung tính phù hợp cho cả Nam giới, Sếp, Khách kỹ tính dịp Tết & Valentine 2027.',
    ],
    riskWarnings: [
      'Bắt buộc Stress-test 7 ngày tại kho trước khi gửi KOC: lật đĩa 20 lần kiểm tra rò gioăng silicon, bọt khí, và phơi thử nhiệt nóng lạnh để tránh cát bị treo.',
      'Cần đóng gói khay EPE CNC ôm sát 2 mặt đĩa kính tròn (dùng chung vỏ hộp cứng Navy với TDM-AROMA-CRYSTAL để tiết kiệm MOQ).',
    ],
    rmbWholesaleRange: '28 – 42 RMB / bộ (đĩa kính + khung gỗ + chân đế LED)',
    rmbMin: 28,
    rmbMax: 42,
    importShippingVnd: 24000,
    vnFinishingPackagingVnd: 33000,
    totalCogsVnd: 195000,
    retailPriceVnd: 429000,
    b2bPriceVnd: 369000,
    platformFeePct: 20,
    estimatedCm2Pct: 34.5,
    defectAndReturnPct: 2.0,
    moqTierDiscountPct: {moq10: 0, moq50: 7, moq200: 14},
    repeatOrders12m: 0.7,
    repeatOrderProfitVnd: 90000,
    repeatPotentialScore: 'Trung bình–Cao (mua thêm tặng sếp, bạn đồng nghiệp sau khi để bàn)',
    shippingSafetyScore: 'Tốt nếu đặt trong khay EPE CNC ôm sát 2 mặt đĩa tròn',
    copyrightSafety: 'An toàn 100%',
    recommendedPriority: 'Ưu tiên Nhập Mẫu Đợt 1',
    costBreakdown: [
      {item: 'Đĩa kính tranh cát 18cm (nước + cát Navy/Gold) + khung/đế gỗ LED', source: 'Xưởng Chiết Giang / Phật Sơn (1688)', rmbRange: '28 – 38 RMB', vndCost: 138000},
      {item: 'Cước vận chuyển kiện gỗ bảo vệ kính', source: 'Line ghép kiện gỗ', vndCost: 24000},
      {item: 'Bảng đồng khắc laser THE DAIKY MIX + hộp cứng Navy EPE CNC 25mm + ống tiêm chỉnh khí', source: 'VN', vndCost: 33000},
    ],
    keywords1688: [
      '实木流沙画台灯 小夜灯 创意礼物',
      '3D动态流沙画摆件 木框 发光底座',
      '深海蓝流沙画 解压桌面摆件 定制logo',
    ],
    swot: {
      strengths: [
        'Tác phẩm động duy nhất thay đổi hình dáng mỗi lần lật -> tính viral tự nhiên trên TikTok Reels rất cao, 3 phút hoàn thiện tại kho.',
        'Đánh thẳng vào tệp Nam giới / B2B / Tech Desk Setup — dùng chung vỏ hộp cứng Navy với TDM-AROMA-CRYSTAL giúp tối ưu vốn.',
      ],
      weaknesses: [
        'Khách mới dùng lần đầu có thể chưa biết cách điều chỉnh bọt khí bên trong đĩa cát nếu thời tiết thay đổi nóng/lạnh.',
      ],
      opportunities: [
        'Tháng 12/2026 nhập 3 mẫu thật test 7 ngày, gửi sớm cho 5–8 KOC quay video mở sóng Valentine 14/02 & 08/03/2027.',
        'Áp dụng phân loại Hỏa tốc 2h (gắn sẵn bảng đồng câu chúc quốc dân) song song phân loại Khắc tên riêng (gom đơn lúc 15h00).',
      ],
      threats: [
        'Hàng tranh cát khung nhựa 89k–139k trôi nổi trên sàn chất lượng kém (cát vón cục, rò nước).',
      ],
      actions: {
        so: 'Gửi kèm sẵn tờ hướng dẫn "3 bước chỉnh bọt khí chuẩn núi non" + ống nhỏ điều chỉnh khí từ xưởng để khách trải nghiệm như chuyên gia.',
        wo: 'Chỉ nhập dòng khung gỗ thật + gửi Golden Sample màu gỗ óc chó cho xưởng 1688 để đồng bộ màu gỗ với Đèn Thạch Anh.',
        st: 'Quay video so sánh trực tiếp độ mịn cát & độ trong kính cường lực so với loại khung nhựa rẻ tiền.',
        wt: 'Stress-test lật 20 lần + để nắng nhẹ/phòng lạnh trong 7 ngày tại kho (tháng 12/2026) trước khi phát mẫu cho KOC.',
      },
    },
    turnkeyVsHybrid: {
      turnkeyRmbMin: 28,
      turnkeyRmbMax: 38,
      turnkeyCogsVnd: 195000,
      hybridCogsVnd: 235000,
      turnkeyLeadDays: 10,
      hybridLeadDays: 21,
      turnkeyMinutesPerUnit: 3,
      hybridMinutesPerUnit: 15,
      turnkeyEaseScore: 9,
      hybridEaseScore: 4,
      recommendedMode: 'turnkey',
      cheaperAndFasterIsTurnkey: true,
      verdictLabel: 'Đặt sẵn đĩa cát + khung gỗ LED rẻ hơn ~40k & tránh nứt kính',
      actionNote:
        'NOTE THỰC HIỆN: ĐẶT LÀM SẴN 100% cụm đĩa cát Navy/Gold + khung gỗ LED tại xưởng 1688 (~195k, tiết kiệm ~40k & tránh nứt kính). Thiết kế dùng chung 1 cỡ hộp cứng Navy với Đèn Thạch Anh (chỉ đổi khay EPE); tại VN dán bảng đồng (3 phút), phân loại Hỏa tốc 2h gắn câu chúc sẵn.',
      turnkeySummary: 'Đặt làm sẵn trọn bộ Đĩa cát phối màu Navy/Gold + Khung gỗ LED đồng bộ tại 1688 (~195k, 3 phút gắn bảng đồng tại VN).',
      hybridSummary: 'Nhập đĩa kính cát trần về tự phay khung gỗ gắn LED tại VN (~235k+, dễ lệch dung sai kẹt kính & chậm 11 ngày).',
    },
    scoringBaseline: {
      marginScore: 84,
      copyrightScore: 100,
      shippingScore: 80,
      ltvScore: 72,
      dnaScore: 94,
    },
  },
];

export const MARKET_DIFFERENTIATION_ROWS: MarketDifferentiationRow[] = [
  {
    criterion: 'Chất liệu & Cảm nhận thẩm mỹ',
    cheapGeneric: 'Nhựa ABS/PVC mỏng, mica cắt răng cưa lộ khớp, dây USB trắng thô.',
    importedLuxury: 'Thương hiệu ngoại giá cao nhưng thiết kế đóng cứng, ít bản địa hóa lời chúc tiếng Việt.',
    attachedGroupSummary: 'Đa dạng trải nghiệm (âm nhạc NFC, in ảnh UV, pha lê 3D, gỗ cơ khí) — cần chọn lọc & bọc lại bao bì.',
    newProposalSummary: 'Gỗ óc chó thật + Kính borosilicate/cường lực + Bảng đồng khắc laser Navy–Gold đồng bộ 100% DNA.',
  },
  {
    criterion: 'Tính cá nhân hóa & Dấu ấn người tặng',
    cheapGeneric: 'Không có hoặc in decal giấy dễ bong tróc.',
    importedLuxury: 'Khắc rất hạn chế, MOQ cao, phụ thu 150k–250k/mẫu.',
    attachedGroupSummary: 'Rất mạnh (in ảnh cá nhân, thẻ NFC nạp nhạc riêng, khắc logo trên ống bút gỗ B2B).',
    newProposalSummary: 'Bảng đồng khắc tên/lời chúc miễn phí + thiệp thiết kế sẵn, hoàn thiện trong 2 phút tại kho.',
  },
  {
    criterion: 'Rủi ro bản quyền & An toàn sàn TMĐT',
    cheapGeneric: 'Bán tràn lan ảnh idol/nhân vật hoạt hình dễ bị quét gậy bản quyền.',
    importedLuxury: 'An toàn nhưng giá bán quá cao so với ngân sách quà sinh nhật 300k–450k.',
    attachedGroupSummary: 'Cao ở mẫu NFC Idol & Đèn Album nếu không chuyển sang ảnh khách tự gửi / nhân vật gốc.',
    newProposalSummary: 'An toàn 100% mọi nền tảng (Shopee, TikTok Ads, Facebook, hợp đồng B2B) không lo vi phạm hình ảnh.',
  },
  {
    criterion: 'Độ bền đóng gói & Ship liên tỉnh',
    cheapGeneric: 'Hộp carton mỏng, tỷ lệ vỡ/gãy cao (5–12%).',
    importedLuxury: 'Đóng gói đẹp nhưng phí ship & đổi trả lâu.',
    attachedGroupSummary: 'Đèn khối ảnh bền nhất; Piano gỗ 3D dễ gãy cánh nếu lắp sẵn; Pha lê 3D nặng cần EPE dày.',
    newProposalSummary: 'Dùng chuẩn hộp cứng Navy + khay mút EPE cắt CNC riêng từng hốc -> tỷ lệ vỡ mục tiêu <0.5%.',
  },
  {
    criterion: 'Vòng đời doanh thu & Mua lại (LTV)',
    cheapGeneric: 'Mua 1 lần rồi thôi, cạnh tranh hạ giá từng nghìn đồng.',
    importedLuxury: 'Chu kỳ mua lại 12–18 tháng mới phát sinh.',
    attachedGroupSummary: 'Hộp nhạc NFC (mua thêm thẻ/quà bạn bè) & Pha lê B2B (đặt lặp lại hàng năm).',
    newProposalSummary: 'Đèn Tinh dầu Đá khoáng tạo doanh thu Refill tinh dầu mỗi 3 tháng (biên lãi 65%), không phụ thuộc Ads mãi.',
  },
];

export const WIN_WIN_MODELS: WinWinBusinessModel[] = [
  {
    id: 'd2c_ecom',
    title: '01. Bán lẻ D2C & Sàn TMĐT (Shopee · TikTok Shop)',
    subtitle: 'Minh bạch giá trị thực — Chuyển đổi người mua quà băn khoăn thành khách hàng trung thành',
    theDaikyMixWins: [
      'Biên lãi ròng sau Ads/phí sàn đạt 27%–34% nhờ định vị giá tầm trung-cao (339k–499k) thay vì đua giá 150k.',
      'Khắc tên cá nhân hóa giúp sản phẩm không thể bị đối thủ sao chép giá rẻ cùng một mã SKU.',
      'Chuyển khách từ Sàn sang Zalo Care Card T+2 để xây tệp mua lại dịp lễ & refill tinh dầu không tốn thêm CAC.',
    ],
    partnerWins: [
      'Người mua quà nhận được trọn gói Hộp Navy + Túi + 2 Thiệp + Khắc tên 0đ: cầm đi tặng ngay không mất thêm công gói.',
      'Được xem ảnh sản phẩm thực tế đã khắc tên qua Zalo trước khi niêm phong gửi đi.',
      'Bảo hành bể vỡ 1 đổi 1 hỏa tốc miễn phí giúp xóa bỏ 100% nỗi lo mua đồ thủy tinh online.',
    ],
    fairnessGuardrails: [
      'Không "ảo giá" rồi giảm giả 50%; giữ giá bán nhất quán giữa Website Storefront & Sàn.',
      'Ảnh chụp thật 100% đúng kích thước và phụ kiện nhận được trong hộp.',
    ],
    defaultCommissionOrDiscountPct: 20,
    recommendedSkus: ['TDM-AROMA-CRYSTAL', 'TDM-SANDFLOW-LAMP', 'REF-PHOTO-CUBE'],
  },
  {
    id: 'koc_affiliate',
    title: '02. Hợp tác KOC · Micro-Affiliate & Creator Fandom',
    subtitle: 'Không rủi ro chi phí cố định — KOC có quà độc bản quay video, Shop có đơn thật bền vững',
    theDaikyMixWins: [
      'Chỉ trả hoa hồng khi có đơn thành công (CPS), không mất ngân sách booking 3–10 triệu rủi ro 0 đơn.',
      'Thu về kho video gốc chân thực (góc bàn làm việc, ASMR lật tranh cát, test thẻ NFC phát nhạc) để chạy Ads chuyển đổi.',
    ],
    partnerWins: [
      'Nhận miễn phí 1 sản phẩm mẫu khắc tên/kênh riêng của KOC trị giá 399k–499k để sử dụng thật.',
      'Hoa hồng 15%–18% trên giá bán + thưởng thêm theo bậc 20 / 50 đơn tháng.',
      'Với nhóm sáng tạo có fan (Podcast/Nhạc Indie/Vẽ minh họa): cung cấp bản Đèn Ảnh hoặc Hộp NFC in artwork chính chủ của Creator -> cùng chia lợi nhuận sạch 100% bản quyền.',
    ],
    fairnessGuardrails: [
      'Ký xác nhận đối soát đơn minh bạch hàng tuần; không cắt hoa hồng khi khách áp mã giảm giá của shop.',
      'Cung cấp sẵn kịch bản 3 giây đầu & góc ánh sáng đẹp để KOC dễ lên xu hướng ngay video đầu tiên.',
    ],
    defaultCommissionOrDiscountPct: 16,
    recommendedSkus: ['TDM-SANDFLOW-LAMP', 'TDM-AROMA-CRYSTAL', 'REF-NFC-BOX'],
  },
  {
    id: 'b2b_corporate',
    title: '03. Quà tặng Doanh nghiệp B2B & Sự kiện (HR · Tech · Agency)',
    subtitle: 'Giải pháp quà tặng công nghệ–thư giãn sẵn hộp cứng sang trọng, giá chiết khấu theo bậc số lượng',
    theDaikyMixWins: [
      'Doanh thu cục lớn (30–200 hộp/đơn) ổn định dòng tiền trước các mùa cao điểm Q3 Trung Thu & Q4 Tất Niên.',
      'Thu cọc 50% trước khi nhập lô & gia công logo -> không bị đọng vốn cá nhân.',
    ],
    partnerWins: [
      'Doanh nghiệp được làm mẫu duyệt thực tế có khắc logo riêng trước khi sản xuất hàng loạt.',
      'Chiết khấu bậc thang rõ ràng 12%–24% theo số lượng, miễn phí khắc bảng đồng + ép kim/dán nhãn hộp sự kiện.',
      'Đủ chứng từ, giao đúng hẹn 1 điểm hoặc chia địa chỉ gửi thẳng từng nhân sự làm việc từ xa (Remote Gifting).',
    ],
    fairnessGuardrails: [
      'Chốt rõ thời gian Lead-time (12–18 ngày với mẫu nhập tùy biến, 5–7 ngày với mẫu sẵn kho gắn logo VN).',
      'Luôn chuẩn bị dư 2%–3% hộp dự phòng để đổi ngay trong 24h nếu giao nhận có sơ suất.',
    ],
    defaultCommissionOrDiscountPct: 18,
    recommendedSkus: ['REF-CRYSTAL-B2B', 'TDM-AROMA-CRYSTAL', 'TDM-SANDFLOW-LAMP'],
  },
  {
    id: 'supplier_vn',
    title: '04. Liên kết Nguồn hàng 1688 & Xưởng Gỗ / Bao bì Việt Nam',
    subtitle: 'Chuẩn hóa quy cách ngay từ bản vẽ để Xưởng làm nhanh ít lỗi, Shop ép được giá vốn tốt',
    theDaikyMixWins: [
      'Đặt làm sẵn phần lõi + khung hoàn thiện ở những mẫu 1688 có khuôn chuẩn (tiết kiệm 15%–32% giá vốn), chỉ giữ khâu bảng đồng khắc tên & hộp cứng tại xưởng VN.',
      'Giảm 12%–18% tổng COGS khi gộp sản lượng dùng chung kích thước hộp & đế gỗ giữa nhiều SKU.',
    ],
    partnerWins: [
      'Xưởng mộc & xưởng bao bì Việt Nam nhận được đơn hàng lặp lại đều đặn theo tháng/quý với đúng 1–2 file CNC chuẩn, không phải sửa rập liên tục.',
      'Thanh toán đúng hạn sòng phẳng giúp xưởng ưu tiên tiến độ vào mùa cao điểm Noel/Tết/08-03.',
    ],
    fairnessGuardrails: [
      'Hai bên thống nhất bảng dung sai QC bằng số đo cụ thể (±0.5mm đế gỗ, test LED 100% trước khi rời xưởng).',
      'Không ép giá quá mức khiến xưởng giảm chất lượng gỗ/mút xốp; tăng lợi ích qua cam kết sản lượng gộp quý.',
    ],
    defaultCommissionOrDiscountPct: 12,
    recommendedSkus: ['TDM-AROMA-CRYSTAL', 'TDM-SANDFLOW-LAMP', 'REF-CRYSTAL-B2B'],
  },
];

export const SUPPLIER_VETTING_STEPS: SupplierVettingStep[] = [
  {
    stepNo: 'Bước 01',
    title: 'Lọc Xưởng Sản Xuất Gốc (源头工厂) vs Shop Thương Mại',
    checkFocus:
      'Xem huy hiệu 1688 "实力商家 / 超级工厂", địa chỉ cụm công nghiệp (Phố Giang - Pha lê, Thâm Quyến - Điện tử NFC, Chiết Giang - Gỗ/Đèn) và số năm hoạt động >= 3 năm.',
    passCriteria: 'Tỷ lệ khách quay lại (回头率) >= 25%, danh mục bán tập trung 1 ngành hàng cốt lõi.',
    redFlagToReject: 'Shop đăng bán thập cẩm đủ mọi mặt hàng không liên quan, mới mở < 1 năm, ảnh chỉ copy ghép lại.',
  },
  {
    stepNo: 'Bước 02',
    title: 'Xác minh Ảnh & Video Quay Mộc Tại Xưởng (Thật 100%)',
    checkFocus:
      'Chat AliWangWang hỏi trực tiếp: "请发一张实物实拍图和视频" (Vui lòng gửi ảnh/video quay thực tế sản phẩm đang chạy).',
    passCriteria: 'Video rõ ánh sáng thực tế, thấy rõ mối nối gỗ, độ nhạy nút cảm ứng / thẻ NFC, và tem thông số nguồn 5V.',
    redFlagToReject: 'Lảng tránh, chỉ gửi lại ảnh render quảng cáo đã chỉnh sửa quá đà.',
  },
  {
    stepNo: 'Bước 03',
    title: 'Kiểm tra Pháp Lý, Bản Quyền & Nguồn Điện An Toàn (5V USB)',
    checkFocus:
      'Với hàng NFC/Đèn ảnh: hỏi rõ bản trắng không in hình nghệ sĩ ("空白定制款"). Với mọi đèn: bắt buộc dùng nguồn 5V USB an toàn, không dùng phích cắm 220V trực tiếp thiếu chuẩn.',
    passCriteria: 'Có bản phôi trơn để tự custom tại VN hoặc nhận file thiết kế riêng từ shop từ MOQ nhỏ (10–30 cái).',
    redFlagToReject: 'Ép mua lô in sẵn hình ca sĩ/logo thương hiệu nổi tiếng nước ngoài.',
  },
  {
    stepNo: 'Bước 04',
    title: 'Nhập Test Mẫu Vật Lý (1–3 Bộ / Mẫu) Trước Khi Chốt Lô',
    checkFocus:
      'Đo kích thước thực tế bằng thước kẹp, cân trọng lượng đóng gói cả bìa và so sánh trọng lượng quy đổi (D×R×C)/6000 để tính chính xác cước Trung–Việt.',
    passCriteria: 'Dung sai khớp kính/gỗ <= 1mm, đèn không nóng đế sau 3 giờ bật liên tục, không nhấp nháy.',
    redFlagToReject: 'Dây nguồn lỏng lẻo, keo nến lem nhem, gỗ sần xước dăm chưa đánh mịn.',
  },
  {
    stepNo: 'Bước 05',
    title: 'Stress Test Chuyên Biệt Theo Từng Dòng Sản Phẩm',
    checkFocus:
      'NFC Box: chạm đọc 9 thẻ liên tục & test xoay êm không ồn. Tranh cát: lật 10 lần + phơi nắng nhẹ kiểm tra rò nước. Pha lê/Đá: test thả rơi hộp mẫu ở độ cao 40cm.',
    passCriteria: '0 lỗi rò nước, 0 tiếng motor rít, thẻ NFC nhận ngay dưới 0.5 giây, rơi nhẹ không sứt cạnh.',
    redFlagToReject: 'Cát đóng cục không chảy hết, motor kêu to, mạch NFC chập chờn.',
  },
  {
    stepNo: 'Bước 06',
    title: 'Đàm Phán Bậc Giá (MOQ), Đóng Kiện Gỗ & Đền Bù Hỏng Vỡ',
    checkFocus:
      'Chốt rõ 3 nấc giá (10 cái / 50 cái / 200 cái), yêu cầu "打木架" (đóng kiện gỗ) đối với pha lê/thủy tinh/tranh cát, và điều khoản bù phụ kiện lỗi theo đơn kế tiếp.',
    passCriteria:
      'Xưởng cam kết đóng mút riêng từng đơn vị + bổ sung miễn phí 2% phụ kiện dự phòng (dây, thẻ NFC, chi tiết gỗ mảnh).',
    redFlagToReject: 'Đóng bao dứa không xốp bảo vệ cho hàng thủy tinh hoặc từ chối mọi trách nhiệm lỗi kỹ thuật xuất xưởng.',
  },
  {
    stepNo: 'Bước 07',
    title: 'Chốt Chiến Lược Đặt Làm Sẵn (Turnkey) vs Tự Ghép VN (Hybrid)',
    checkFocus:
      'So sánh tổng chi phí + thời gian: những mã đặt sẵn 1688 rẻ & nhanh hơn (Tranh cát, Pha lê B2B, NFC, Piano, Lô 1 Thạch Anh) chỉ giữ khâu bảng đồng khắc tên & hộp cứng tại VN <= 24h.',
    passCriteria: 'Thời gian hoàn thiện khắc tên & đóng hộp tại kho VN <= 5 phút/đơn, dễ đổi/bổ sung vật tư khi có đơn gấp.',
    redFlagToReject: 'Ôm tự lắp ráp hoặc tự tiện đế riêng khi sản lượng <100 bộ làm đội giá vốn 15%–32% và trễ tiến độ bán.',
  },
];

const buildDefaultVettingBySku = (): Record<string, Record<string, boolean>> => ({
  'new-aroma-crystal': {
    'Bước 01': true,
    'Bước 02': true,
    'Bước 03': true,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  'new-sandflow-lamp': {
    'Bước 01': true,
    'Bước 02': false,
    'Bước 03': true,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  'ref-crystal-b2b': {
    'Bước 01': true,
    'Bước 02': true,
    'Bước 03': false,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  'ref-photo-cube': {
    'Bước 01': true,
    'Bước 02': false,
    'Bước 03': false,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  'ref-nfc-box': {
    'Bước 01': true,
    'Bước 02': false,
    'Bước 03': false,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  'ref-piano-3d': {
    'Bước 01': false,
    'Bước 02': false,
    'Bước 03': false,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
});

export const DEFAULT_REPORT_REVIEW_STATE: ReportUserReviewState = {
  decisions: {
    'new-aroma-crystal': 'approved_sample',
    'new-sandflow-lamp': 'approved_sample',
    'ref-crystal-b2b': 'approved_sample',
    'ref-photo-cube': 'watchlist',
    'ref-nfc-box': 'watchlist',
    'ref-piano-3d': 'rejected',
  },
  notes: {
    'new-aroma-crystal':
      'NOTE: Đợt 1 (<100 bộ) đặt làm sẵn cụm cốc + đá + đế từ xưởng 1688 để tiết kiệm ~17k/bộ & mở bán nhanh; test 2 mùi Trà Trắng & Tuyết Tùng.',
    'new-sandflow-lamp':
      'NOTE: Đặt làm sẵn 100% đĩa cát phối Navy/Gold + khung gỗ LED tại 1688 (tránh lệch rãnh kính); VN chỉ dán bảng đồng 3 phút.',
    'ref-crystal-b2b':
      'NOTE: Đặt sẵn pha lê 3D + đế gỗ cảm ứng từ Phố Giang; VN chỉ khắc laser tên lên ống bút gỗ trong 5 phút.',
    'ref-photo-cube':
      'NOTE: Đặt sẵn phôi đế gỗ + tấm typography Fig. A2.4; chỉ thuê in UV thêm tại VN nếu khách đặt ảnh cá nhân.',
    'ref-nfc-box':
      'NOTE: Đặt sẵn cụm hộp nhạc xoay trơn tại Thâm Quyến; tại VN nạp thẻ NFC bằng điện thoại (2 phút).',
    'ref-piano-3d':
      'Tạm loại khỏi đợt đầu do dễ gãy cánh bướm khi ship & khó cá nhân hóa bảng đồng; nếu nhập chỉ lấy Kit phẳng làm sẵn.',
  },
  vettingChecked: {
    'Bước 01': true,
    'Bước 02': true,
    'Bước 03': false,
    'Bước 04': false,
    'Bước 05': false,
    'Bước 06': false,
    'Bước 07': false,
  },
  vettingBySku: buildDefaultVettingBySku(),
  supplierLogs: {
    'new-aroma-crystal': [
      {
        id: 'log-aroma-1',
        shopName: 'Xưởng Chiết Giang (Gợi ý tìm nguồn 1688)',
        url1688: 'https://s.1688.com/selloffer/offer_search.htm?keywords=%E6%89%A9%E9%A6%99%E7%9F%B3%E5%B0%8F%E5%A4%9C%E7%81%AF',
        quotedRmb: 28,
        moq: 20,
        note: 'Bản Turnkey gồm cốc kính dày + 250g đá thạch anh + đế gỗ LED 5V USB',
      },
    ],
  },
  sourcingStrategyBySku: {
    'new-aroma-crystal': 'turnkey',
    'new-sandflow-lamp': 'turnkey',
    'ref-crystal-b2b': 'turnkey',
    'ref-photo-cube': 'turnkey',
    'ref-nfc-box': 'turnkey',
    'ref-piano-3d': 'turnkey',
  },
  scoringWeights: DEFAULT_SCORING_WEIGHTS,
  compareSkuIds: ['new-aroma-crystal', 'new-sandflow-lamp', 'ref-crystal-b2b'],
  updatedAt: '2026-12-03T00:00:00.000Z',
};
