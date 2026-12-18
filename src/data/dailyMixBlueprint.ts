export interface ProductBlueprintSpec {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  dimensions: string;
  cost_price: number;
  selling_price: number;
  competitor_price: string;
  min_stock: number;
  initial_stock: number;
  bomItems: Array<{part: string; source: string; cost: number}>;
  highlights: string[];
  image: string;
}

export interface CommercialAsset {
  id: string;
  title: string;
  group: 'packaging' | 'product';
  role: string;
  channel: string;
  ratio: string;
  src: string;
  notes: string;
}

export interface SupplierSource {
  id: string;
  material: string;
  channel: string;
  region: string;
  keywordOrContact: string;
  moq: string;
  unitPriceRange: string;
  riskNote: string;
}

export interface QcStep {
  id: string;
  step: string;
  criteria: string;
  tolerance: string;
  tools: string;
}

export interface BudgetLine {
  id: string;
  category: string;
  item: string;
  amount: number;
  note: string;
}

export interface TikTokScript {
  id: string;
  title: string;
  angle: string;
  duration: string;
  targetSku: string;
  hook0to3s: string;
  scenes: Array<{time: string; visual: string; audioText: string}>;
  caption: string;
  hashtags: string;
}

export interface RoadmapTask {
  id: string;
  week: 1 | 2 | 3 | 4;
  phase: string;
  title: string;
  owner: string;
  deliverable: string;
  priority: 'Cao' | 'Trung bình';
}

export interface PackagingOptionSpec {
  id: 'option_a_navy' | 'option_b_kraft';
  code: string;
  name: string;
  tagline: string;
  applicableSkus: string[];
  costRangeVnd: string;
  components: string[];
  useCase: string;
  image: string;
}

export const PACKAGING_OPTIONS: PackagingOptionSpec[] = [
  {
    id: 'option_a_navy',
    code: 'Option A · Flagship Navy',
    name: 'Hộp Cứng Âm Dương Midnight Navy + Khay EPE CNC Chuyên Dụng',
    tagline: 'Chuẩn quà tặng cao cấp dùng chung 1 ngôn ngữ Navy–Champagne Gold cho toàn bộ 6 SKU',
    applicableSkus: [
      'TDM-CUBE-12-PRO',
      'TDM-CUBE-10',
      'TDM-DIY-KIT',
      'TDM-AROMA-CRYSTAL',
      'TDM-SANDFLOW-LAMP',
      'REF-CRYSTAL-B2B',
    ],
    costRangeVnd: '23.000đ – 38.000đ / bộ',
    components: [
      'Hộp cứng carton lạnh 2.0–2.2mm bồi giấy mỹ thuật Midnight Navy (#0F172A) ép kim THE DAIKY MIX',
      'Khay xốp EPE đen mật độ 24kg/m³ cắt CNC 20–25mm tách riêng khoang thủy tinh/pha lê & dây USB',
      'Túi giấy mỹ thuật Kem/Navy quai ruy băng dệt + Bộ 2 Thiệp (For You + Care Card QR)',
      'Đóng vận chuyển ngoài: màng xốp hơi + 8 góc xốp EPE + thùng carton 5 lớp dán tem Fragile',
    ],
    useCase: 'Dành cho đơn quà tặng sinh nhật, kỷ niệm, giao liên tỉnh Shopee/TikTok & B2B cao cấp.',
    image: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
  },
  {
    id: 'option_b_kraft',
    code: 'Option B · Eco-Boutique Kraft Window',
    name: 'Hộp Kraft Cửa Sổ Trưng Bày + Nơ Ruy Băng Navy + Khay Tổ Ong',
    tagline: 'Quy cách thay thế tối ưu chi phí cho đơn giao nhanh nội thành, Workshop DIY & lô B2B ngân sách mềm',
    applicableSkus: [
      'TDM-DIY-KIT',
      'TDM-CUBE-10',
      'TDM-AROMA-CRYSTAL',
      'TDM-SANDFLOW-LAMP',
      'REF-CRYSTAL-B2B',
    ],
    costRangeVnd: '14.000đ – 21.000đ / bộ',
    components: [
      'Hộp Kraft nâu dày 400gsm có cửa sổ mica trong suốt nhìn thấy sản phẩm bên trong',
      'Đai ruy băng lụa Midnight Navy in chữ THE DAIKY MIX + thẻ treo Hang Tag ép kim',
      'Khay lót giấy carton tổ ong / bế rãnh định hình chống xô lệch thân thiện môi trường',
      'Bộ 2 Thiệp tiêu chuẩn THE DAIKY MIX (For You & Care Card QR)',
    ],
    useCase: 'Phù hợp đơn Hỏa tốc 2h nội thành, workshop trải nghiệm DIY và đơn doanh nghiệp tối ưu ngân sách.',
    image: '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
  },
];

export const COMMERCIAL_ASSETS: CommercialAsset[] = [
  {
    id: 'asset-main-cube',
    title: 'LumiCube 12 Pro — Ảnh chủ lực Studio',
    group: 'product',
    role: 'Ảnh bìa TDM-CUBE-12-PRO / Shopee / Storefront',
    channel: 'Shopee · Facebook · Storefront',
    ratio: '1:1',
    src: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    notes: 'Nắp gỗ óc chó LED âm, đế Midnight Navy khắc laser bảng đồng vàng THE DAIKY MIX.',
  },
  {
    id: 'asset-gift-set',
    title: 'Full Gift Set — Hộp cứng Navy & Túi vải (Option A)',
    group: 'packaging',
    role: 'Ảnh chuẩn Option A dùng chung toàn hệ 6 SKU',
    channel: 'Shopee · TikTok · Facebook',
    ratio: '4:3',
    src: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
    notes: 'Hộp âm dương ép kim THE DAIKY MIX, khay xốp EPE định hình, túi kem quai vải, 2 thiệp.',
  },
  {
    id: 'asset-pkg-unboxing',
    title: 'Bao bì Hộp cứng Navy & Khay xốp EPE CNC mở nắp',
    group: 'packaging',
    role: 'Ảnh trải nghiệm mở hộp & thông số xưởng CNC',
    channel: 'Shopee · Gửi xưởng in & CNC',
    ratio: '4:3',
    src: '/src/assets/images/daiky_unboxing_hero_1795877876686.jpg',
    notes: 'Hộp nắp rời Midnight Navy ép kim champagne THE DAIKY MIX, khoang EPE cắt máy ôm khít kính và ngăn đựng dây USB riêng.',
  },
  {
    id: 'asset-pkg-lineup',
    title: 'Bộ đôi Bao bì Standard 10cm & Pro 12cm (Hộp + Túi)',
    group: 'packaging',
    role: 'Ảnh so sánh 2 phân loại Standard vs Pro trên Shopee',
    channel: 'Shopee · Catalog',
    ratio: '4:3',
    src: '/src/assets/images/daiky_gift_lineup_1795877878642.jpg',
    notes: 'Đồng bộ nhận diện hộp cứng Navy ép kim THE DAIKY MIX + túi kem/navy quai dệt cho cả bản Standard và bản Pro.',
  },
  {
    id: 'asset-pkg-tote-cards',
    title: 'Túi giấy kem quai dệt & Bộ 2 Thiệp Chúc Mừng / Care Card',
    group: 'packaging',
    role: 'Ảnh cận cảnh phụ kiện quà tặng đi kèm',
    channel: 'Shopee · Instagram · Facebook',
    ratio: '4:3',
    src: '/src/assets/images/daiky_tote_cards_1795877877853.jpg',
    notes: 'Giấy mỹ thuật định lượng dày, tag treo Navy ép chữ THE DAIKY MIX, kèm thiệp viết tay và card hướng dẫn bảo quản.',
  },
  {
    id: 'asset-pkg-detail-plaque',
    title: 'Cận cảnh Giấy lụa lót hộp, Bảng đồng & Dây dimmer đai da',
    group: 'packaging',
    role: 'Ảnh chi tiết hoàn thiện cao cấp bên trong hộp',
    channel: 'Shopee · TikTok · Facebook',
    ratio: '4:3',
    src: '/src/assets/images/pkg_detail_plaque_1795877438947.jpg',
    notes: 'Giấy nến/lụa kem bọc lót sang trọng, bảng đồng khắc laser sắc nét, dây USB bọc dù cuộn đai nút bấm.',
  },
  {
    id: 'asset-pkg-diy-tray',
    title: 'Bao bì Hộp khay chia ngăn cho Bộ Kit Tự Làm DIY',
    group: 'packaging',
    role: 'Ảnh mở hộp SKU TDM-DIY-KIT 269k',
    channel: 'Shopee · TikTok Shop',
    ratio: '4:3',
    src: '/src/assets/images/pkg_diy_tray_1795877437206.jpg',
    notes: 'Khay giấy định hình chia ngăn đựng túi zip rêu, sỏi, gỗ lũa, nhíp gắp, tờ hướng dẫn 4 bước và bể kính.',
  },
  {
    id: 'asset-pkg-shipping-layers',
    title: 'Quy chuẩn Đóng gói Gửi Tỉnh (Góc xốp + Xốp nổ + Carton 5 lớp)',
    group: 'packaging',
    role: 'Ảnh cam kết chống sốc vận chuyển xa trên Shopee',
    channel: 'Shopee · CSKH',
    ratio: '4:3',
    src: '/src/assets/images/daiky_shipping_packing_1795877878296.jpg',
    notes: 'Hộp quà Navy THE DAIKY MIX bọc xốp hơi kín, chèn 4 góc xốp chống va đập trong thùng carton 5 lớp dán tem Fragile.',
  },
  {
    id: 'asset-night-desk',
    title: 'Ánh sáng thực tế bàn làm việc ban đêm (LumiCube)',
    group: 'product',
    role: 'Ảnh 3 Shopee / Video Hook Decor',
    channel: 'TikTok · Shopee · Facebook',
    ratio: '1:1',
    src: '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
    notes: 'Nhiệt màu 3000K vàng ấm thực tế không chói mắt, đặt cạnh laptop.',
  },
  {
    id: 'asset-closeup',
    title: 'LumiCube Standard 10cm — Cận cảnh gỗ óc chó & rêu thật',
    group: 'product',
    role: 'Ảnh bìa TDM-CUBE-10 / Chứng minh chất lượng',
    channel: 'Shopee · Facebook · Storefront',
    ratio: '4:3',
    src: '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
    notes: 'Khác biệt rõ ràng với bảng đồng THE DAIKY MIX, nắp gỗ óc chó LED âm liền khối.',
  },
  {
    id: 'asset-diy-flatlay',
    title: 'Bộ Kit Tự Làm DIY — Đầy đủ phụ kiện',
    group: 'product',
    role: 'Ảnh bìa TDM-DIY-KIT / Chi tiết linh kiện DIY',
    channel: 'Shopee · TikTok Shop · Storefront',
    ratio: '4:3',
    src: '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
    notes: 'Đóng gói sẵn từng túi rêu, lũa, sỏi, tượng resin, nhíp và hướng dẫn.',
  },
  {
    id: 'asset-packing',
    title: 'Mút EPE định hình lòng hộp & Tem Dễ Vỡ',
    group: 'packaging',
    role: 'Ảnh bổ sung quy trình đóng gói kho',
    channel: 'Shopee · CSKH',
    ratio: '4:3',
    src: '/src/assets/images/tdm_shipping_protection_1795875796537.jpg',
    notes: 'Mút EPE ôm 4 mặt + xốp hơi + thùng carton 5 lớp + tem Dễ Vỡ.',
  },
  {
    id: 'asset-aroma-hero',
    title: 'Đèn Tinh Dầu Thạch Anh LumiAroma — Ảnh Studio Chính Hãng',
    group: 'product',
    role: 'Ảnh bìa TDM-AROMA-CRYSTAL / Storefront / Shopee',
    channel: 'Storefront · Shopee · Facebook',
    ratio: '1:1',
    src: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
    notes: 'Cốc thủy tinh borosilicate chứa đá thạch anh & muối hồng Himalaya trên đế gỗ óc chó LED 3000K + bảng đồng THE DAIKY MIX.',
  },
  {
    id: 'asset-pkg-epe-aroma',
    title: 'Hộp Navy & Khay EPE CNC — Mã TDM-AROMA-CRYSTAL (Tách khoang đá & tinh dầu)',
    group: 'packaging',
    role: 'Thông số khay EPE CNC 22mm cho cốc kính + chai 30ml',
    channel: 'Xưởng CNC · Shopee · CSKH',
    ratio: '4:3',
    src: '/src/assets/images/pkg_epe_aroma_crystal_1796403490765.jpg',
    notes: 'Khay EPE CNC tách biệt hốc tròn cho cốc kính borosilicate, hốc túi đá muối zip và hốc chai tinh dầu 30ml chống va chạm.',
  },
  {
    id: 'asset-sandflow-hero',
    title: 'Đèn Tranh Cát 3D LumiSand Zen — Ảnh Studio Sạch THE DAIKY MIX',
    group: 'product',
    role: 'Ảnh bìa TDM-SANDFLOW-LAMP / Storefront / Shopee',
    channel: 'Storefront · Shopee · TikTok',
    ratio: '1:1',
    src: '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
    notes: 'Đĩa kính Ø18cm dòng cát Navy–Gold chuẩn thương hiệu trên đế gỗ óc chó gắn bảng đồng THE DAIKY MIX.',
  },
  {
    id: 'asset-pkg-epe-sandflow',
    title: 'Hộp Navy & Khay EPE CNC Phẳng 25mm — Mã TDM-SANDFLOW-LAMP',
    group: 'packaging',
    role: 'Thông số khay EPE CNC bảo vệ đĩa kính tròn Ø18cm',
    channel: 'Xưởng CNC · Shopee · Giao tỉnh',
    ratio: '4:3',
    src: '/src/assets/images/pkg_epe_sandflow_flat_1796403491931.jpg',
    notes: 'Cắt CNC âm tròn bảo vệ 2 mặt kính cường lực và rãnh tách riêng chân đế gỗ LED + ống tiêm chỉnh khí.',
  },
  {
    id: 'asset-crystal-b2b-hero',
    title: 'Đèn Khối Pha Lê K9 & Ống Cắm Bút Gỗ B2B — Ảnh Studio Sạch',
    group: 'product',
    role: 'Ảnh bìa REF-CRYSTAL-B2B / Storefront / Hồ sơ Doanh nghiệp',
    channel: 'Storefront · LinkedIn · B2B Pitch',
    ratio: '1:1',
    src: '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
    notes: 'Khối pha lê K9 chữ nhật 10×6×6cm khắc laser 3D nội khối đặt trên đế gỗ 21×7×11cm tích hợp ống cắm bút cảm ứng.',
  },
  {
    id: 'asset-pkg-epe-crystal-b2b',
    title: 'Hộp Navy & Khay EPE CNC 2 Khoang Nặng — Mã REF-CRYSTAL-B2B',
    group: 'packaging',
    role: 'Thông số khay EPE CNC 25mm tách khối K9 & đế gỗ B2B',
    channel: 'Xưởng CNC · B2B Fulfillment',
    ratio: '4:3',
    src: '/src/assets/images/pkg_epe_crystal_b2b_1796403491900.jpg',
    notes: 'Tách rời hoàn toàn khối pha lê K9 đặc và đế ống bút gỗ trong khay EPE mật độ cao chịu tải 1.1kg.',
  },
  {
    id: 'asset-pkg-alt-kraft',
    title: 'Option B — Bao bì Thay thế Hộp Kraft Cửa Sổ & Ruy Băng Navy',
    group: 'packaging',
    role: 'Quy cách đóng gói thứ 2 (Hỏa tốc / Workshop / B2B mềm)',
    channel: 'Storefront · Workshop · B2B',
    ratio: '4:3',
    src: '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
    notes: 'Phương án bao bì thay thế thân thiện môi trường: hộp kraft cửa sổ trong suốt + ruy băng lụa Midnight Navy + khay tổ ong.',
  },
];

export const COMPETITOR_MATRIX = [
  {
    criterion: 'Kích thước hộp kính chủ lực',
    competitorLilForest: '10×10×10cm (hoặc 15cm giá rất cao)',
    competitorGenericShopee: '8–10cm mica hoặc kính mỏng',
    theDailyMix: '10×10cm & 12×12cm kính 3mm viền đen mờ',
  },
  {
    criterion: 'Hệ thống đèn ngủ',
    competitorLilForest: 'Cục đèn gỗ tròn đặt rời trên nắp, lộ dây USB trắng',
    competitorGenericShopee: 'Dây đom đóm pin cúc áo hoặc không kèm đèn',
    theDailyMix: 'Nắp gỗ óc chó tích hợp LED âm 3000K + dimmer chỉnh sáng',
  },
  {
    criterion: 'Cá nhân hóa lời chúc',
    competitorLilForest: 'Viết tay bút sơn trắng lên kính (dễ lem, chậm đơn)',
    competitorGenericShopee: 'Không có hoặc dán decal giấy thường',
    theDailyMix: 'Bảng tên kim loại/acrylic vàng khắc laser sắc nét (làm trong 2 phút)',
  },
  {
    criterion: 'Đóng gói & Bảo hành ship',
    competitorLilForest: 'Túi kraft + nơ voan, chống sốc cơ bản',
    competitorGenericShopee: 'Hộp carton thường, dễ xô lệch charm khi vận chuyển',
    theDailyMix: 'Hộp cứng Navy + khay mút EPE cắt CNC + bảo hành vỡ 1 đổi 1',
  },
  {
    criterion: 'Giá bán thực tế (Size 10–12cm)',
    competitorLilForest: '499.000đ – 699.000đ (Sale ~520k–599k)',
    competitorGenericShopee: '150.000đ – 350.000đ (chất lượng thấp)',
    theDailyMix: '339.000đ (10cm) · 449.000đ (12cm Pro) — Tối ưu nhất phân khúc',
  },
];

export const SKU_BLUEPRINTS: ProductBlueprintSpec[] = [
  {
    id: 'bp-12',
    sku: 'TDM-CUBE-12-PRO',
    name: 'Đèn Ngủ Tiểu Cảnh Rêu LumiCube Pro 12cm (Full Giftbox)',
    category: 'Đèn tiểu cảnh cao cấp',
    supplier: '1688 + Xưởng Mộc CNC VN',
    dimensions: '12×12×12cm',
    cost_price: 230000,
    selling_price: 449000,
    competitor_price: '650.000đ – 749.000đ',
    min_stock: 5,
    initial_stock: 15,
    image: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    highlights: [
      'Kích thước 12×12cm lớn hơn hẳn mẫu đối thủ 10cm, tạo chiều sâu rừng rêu 3 tầng.',
      'Nắp gỗ óc chó có dimmer chỉnh 3 mức sáng + hộp cứng ép kim Midnight Navy sang trọng.',
    ],
    bomItems: [
      {part: 'Bể kính 12×12cm dày 3mm vát cạnh viền đen mờ', source: '1688 (đóng kiện gỗ)', cost: 62000},
      {part: 'Đế gỗ Navy + Nắp gỗ óc chó LED âm có dimmer', source: 'Xưởng mộc CNC VN', cost: 68000},
      {part: 'Bảng tên đồng/acrylic vàng khắc laser cá nhân hóa', source: 'Xưởng khắc laser VN', cost: 10000},
      {part: 'Rêu tuần lộc & rêu bướu 45g + lũa chọn lọc + 2 charm', source: '1688 + vựa lũa', cost: 28000},
      {part: 'Keo chuyên dụng + vật tư cố định', source: 'Nội địa', cost: 4000},
      {part: 'Hộp cứng ép kim Navy + khay xốp EPE CNC + túi kem + 2 thiệp', source: 'Xưởng bao bì VN', cost: 38000},
      {part: 'Nhân công tạo hình & QC 15 phút', source: 'Nội bộ / CTV', cost: 20000},
    ],
  },
  {
    id: 'bp-10',
    sku: 'TDM-CUBE-10',
    name: 'Đèn Ngủ Tiểu Cảnh Rêu LumiCube Standard 10cm',
    category: 'Đèn tiểu cảnh lắp sẵn',
    supplier: '1688 + Xưởng Mộc VN',
    dimensions: '10×10×10cm',
    cost_price: 165000,
    selling_price: 339000,
    competitor_price: '520.000đ – 599.000đ',
    min_stock: 8,
    initial_stock: 20,
    image: '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
    highlights: [
      'Đánh trực diện vào mẫu 10×10cm của Lil Forest với giá bán thấp hơn 35–38%.',
      'Nắp gỗ LED âm liền khối + đế Midnight Navy khắc bảng tên vàng sắc nét.',
    ],
    bomItems: [
      {part: 'Hộp kính lập phương 10×10cm viền đen mở nắp', source: '1688 (đóng kiện gỗ)', cost: 45000},
      {part: 'Đế gỗ Navy + Nắp gỗ tích hợp thanh LED USB', source: 'Xưởng mộc CNC VN', cost: 48000},
      {part: 'Bảng tên kim loại/acrylic vàng khắc laser theo tên', source: 'Xưởng khắc laser VN', cost: 8000},
      {part: 'Rêu bảo tồn 30g + lũa + sỏi + hoa khô + charm resin', source: '1688 + vựa lũa', cost: 23000},
      {part: 'Keo trung tính + vật tư cố định chống rơi', source: 'Nội địa', cost: 3000},
      {part: 'Hộp quà + khay xốp EPE + túi quai vải + ruy băng + thiệp', source: 'Xưởng bao bì VN', cost: 23000},
      {part: 'Nhân công lắp phôi & hoàn thiện', source: 'Nội bộ / CTV', cost: 15000},
    ],
  },
  {
    id: 'bp-diy',
    sku: 'TDM-DIY-KIT',
    name: 'Bộ Kit Tự Làm Tiểu Cảnh Rêu LumiCube DIY 10cm',
    category: 'Bộ Kit DIY Quà tặng',
    supplier: '1688 + Xưởng Mộc VN',
    dimensions: '10×10×10cm',
    cost_price: 135000,
    selling_price: 269000,
    competitor_price: '320.000đ – 390.000đ',
    min_stock: 10,
    initial_stock: 15,
    image: '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
    highlights: [
      'Sản phẩm mồi kéo traffic Shopee giá dưới 270k, không lo lệch bố cục khi ship xa.',
      'Đóng sẵn túi kraft chia định lượng rêu, lũa, sỏi, 1 tượng resin, nhíp gắp và hướng dẫn.',
    ],
    bomItems: [
      {part: 'Hộp kính lập phương 10×10cm viền đen', source: '1688 (đóng kiện gỗ)', cost: 45000},
      {part: 'Nắp gỗ LED USB cơ bản + dây bọc dù', source: 'Xưởng mộc VN + 1688 LED', cost: 40000},
      {part: 'Rêu bảo tồn + lũa + sỏi + 1 charm + nhíp + keo', source: 'Sỉ hỗn hợp', cost: 20000},
      {part: 'Hộp đóng gói + khay chia ngăn + 2 thiệp hướng dẫn', source: 'Xưởng bao bì VN', cost: 15000},
      {part: 'Nhân công chia túi & kiểm đếm', source: 'Nội bộ', cost: 15000},
    ],
  },
  {
    id: 'bp-aroma-crystal',
    sku: 'TDM-AROMA-CRYSTAL',
    name: 'Đèn Khuếch Tán Tinh Dầu Đá Thạch Anh & Muối Hồng LumiAroma',
    category: 'Đèn Tinh Dầu & Pha Lê',
    supplier: '1688 Turnkey + NCC Tinh dầu & Bao bì VN',
    dimensions: '11×11×13.5cm',
    cost_price: 168000,
    selling_price: 399000,
    competitor_price: '480.000đ – 580.000đ',
    min_stock: 8,
    initial_stock: 20,
    image: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
    highlights: [
      'Khuếch tán hương tinh dầu không dùng nước an toàn cạnh laptop + tạo doanh thu Refill 3 tháng/lần.',
      'Dùng chung kích thước vỏ hộp Navy hoặc Option B Kraft Window, khay EPE CNC tách khoang đá & tinh dầu.',
    ],
    bomItems: [
      {part: 'Cốc kính borosilicate + 250g đá thạch anh & muối hồng + đế gỗ LED 3000K', source: '1688 Turnkey', cost: 105000},
      {part: 'Cước vận chuyển TQ–VN (đóng kiện gỗ)', source: 'Line ghép kiện', cost: 20000},
      {part: 'Chai tinh dầu thiên nhiên 30ml có MSDS + tem phụ VN', source: 'NCC Tinh dầu VN', cost: 18000},
      {part: 'Bảng đồng khắc tên + hộp Navy + khay EPE CNC 22mm + túi & 2 thiệp', source: 'Xưởng bao bì VN', cost: 25000},
    ],
  },
  {
    id: 'bp-sandflow-lamp',
    sku: 'TDM-SANDFLOW-LAMP',
    name: 'Đèn Tranh Cát Thủy Tinh Chuyển Động 3D LumiSand Zen',
    category: 'Đèn Decor Chuyển Động',
    supplier: '1688 Turnkey + Xưởng Bao bì VN',
    dimensions: 'Ø 18cm · Đế 19×5.5×4.5cm',
    cost_price: 195000,
    selling_price: 429000,
    competitor_price: '540.000đ – 650.000đ',
    min_stock: 6,
    initial_stock: 15,
    image: '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
    highlights: [
      'Đĩa kính cường lực Ø18cm xoay 360° tạo bức tranh núi cát Navy–Gold độc bản mỗi lần đảo chiều.',
      'Hook video TikTok cực mạnh, đóng hộp Navy khay EPE CNC phẳng 25mm hoặc Option B Kraft Window.',
    ],
    bomItems: [
      {part: 'Đĩa kính tranh cát Ø18cm + chân đế gỗ óc chó LED 3000K + ống chỉnh khí', source: '1688 Turnkey', cost: 138000},
      {part: 'Cước vận chuyển TQ–VN (đóng kiện gỗ)', source: 'Line ghép kiện', cost: 24000},
      {part: 'Bảng đồng khắc tên THE DAIKY MIX + tờ HDSD chỉnh khí', source: 'Xưởng VN', cost: 8000},
      {part: 'Hộp cứng Navy dùng chung size + khay EPE CNC phẳng 25mm + túi & thiệp', source: 'Xưởng bao bì VN', cost: 25000},
    ],
  },
  {
    id: 'bp-crystal-b2b',
    sku: 'REF-CRYSTAL-B2B',
    name: 'Đèn Khối Pha Lê Khắc Laser 3D Kèm Ống Cắm Bút Gỗ B2B',
    category: 'Quà Tặng K9 & B2B',
    supplier: 'Xưởng 1688 Phố Giang + Laser & Bao bì VN',
    dimensions: 'Đế 21×7×11cm · Khối K9 10×6×6cm',
    cost_price: 245000,
    selling_price: 489000,
    competitor_price: '620.000đ – 790.000đ',
    min_stock: 10,
    initial_stock: 20,
    image: '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
    highlights: [
      'Khối pha lê K9 10×6×6cm khắc laser 3D nội khối kết hợp đế gỗ sồi/óc chó liền ống cắm bút cảm ứng.',
      'Chủ lực quà tặng B2B doanh nghiệp, sếp & tân gia — nhận khắc logo từ 10 bộ, xuất chứng từ đầy đủ.',
    ],
    bomItems: [
      {part: 'Khối pha lê K9 khắc 3D + đế gỗ cảm ứng liền ống cắm bút', source: 'Xưởng Phố Giang 1688', cost: 168000},
      {part: 'Cước vận chuyển hàng nặng (~1kg) + đóng kiện gỗ', source: 'Line nặng TQ–VN', cost: 42000},
      {part: 'Khắc logo/tên lên ống bút gỗ + hộp Navy CNC EPE 25mm + túi', source: 'Xưởng VN', cost: 35000},
    ],
  },
];

export const SUPPLIER_SOURCES: SupplierSource[] = [
  {
    id: 'sup-glass',
    material: 'Bể kính lập phương viền đen (10cm & 12cm)',
    channel: '1688.com (Order chính ngạch/tiểu ngạch) hoặc Kho thủy sinh Thanh Trì (HN) / Q.10 (HCM)',
    region: 'Quảng Đông (TQ) / HN / HCM',
    keywordOrContact: '方形黑边玻璃微景观盒',
    moq: '30 – 50 cái/size',
    unitPriceRange: '42.000đ – 65.000đ (đã gồm ship TQ-VN)',
    riskNote: 'Bắt buộc yêu cầu xưởng đóng khung gỗ bên ngoài thùng (打木架) để tránh vỡ góc kính.',
  },
  {
    id: 'sup-wood-led',
    material: 'Đế gỗ sơn Navy + Nắp gỗ óc chó khoét rãnh LED âm',
    channel: 'Xưởng mộc CNC quà tặng tại Thạch Thất (HN) hoặc Hóc Môn / Bình Dương (HCM)',
    region: 'Việt Nam (Gia công trực tiếp)',
    keywordOrContact: 'Gia công đế đèn gỗ CNC + Dây LED USB 5V 3000K dimmer',
    moq: '50 bộ (tách dây LED nhập 1688)',
    unitPriceRange: '45.000đ – 68.000đ / bộ hoàn chỉnh',
    riskNote: 'Chốt trước đường kính lòng lọt thỏm vừa khít hộp kính (+1.5mm dung sai).',
  },
  {
    id: 'sup-moss',
    material: 'Rêu bảo tồn (Reindeer Moss, Pillow Moss nhiều tông xanh)',
    channel: 'Tổng kho nguyên liệu Moss Art TP.HCM / Hà Nội hoặc nhập kg từ 1688',
    region: 'Côn Minh (TQ) / Tổng kho VN',
    keywordOrContact: '永生苔藓 驯鹿苔 批发',
    moq: '2 – 5 kg (1kg làm được 22–32 hộp)',
    unitPriceRange: '140.000đ – 250.000đ / kg',
    riskNote: 'Chọn rêu bảo tồn không mùi hắc, không nhuộm lem màu lên ngón tay khi cầm.',
  },
  {
    id: 'sup-resin',
    material: 'Charm Resin (Gấu, Bánh kem, Mèo, Phi hành gia) & Lũa linh sam',
    channel: '1688 + Chợ Lớn / Hàng Mã + Vựa lũa thủy sinh',
    region: 'Nghĩa Ô (TQ) / VN',
    keywordOrContact: '微景观树脂摆件 迷你小熊 生日蛋糕',
    moq: '20 – 50 con/mẫu',
    unitPriceRange: '3.000đ – 8.000đ / charm',
    riskNote: 'Ưu tiên charm sơn lì màu tự nhiên, không sơn bóng nhẫy để tránh cảm giác đồ chơi rẻ tiền.',
  },
  {
    id: 'sup-pack',
    material: 'Hộp cứng Navy, Xốp EPE cắt CNC, Túi giấy quai vải, Bảng tên khắc laser',
    channel: 'Xưởng in bao bì carton & xưởng cắt laser mica/kim loại địa phương',
    region: 'Hà Nội / TP.HCM',
    keywordOrContact: 'Hộp cứng nắp âm dương + Cắt CNC mút xốp EPE 20mm',
    moq: '100 hộp / bảng tên làm theo lô tuần',
    unitPriceRange: '23.000đ – 38.000đ / full bộ',
    riskNote: 'Đo chính xác kích thước hộp kính thực tế trước khi xuất file cắt xốp EPE.',
  },
];

export const QC_CHECKLIST: QcStep[] = [
  {
    id: 'qc-1',
    step: '1. Kiểm tra phôi kính & mối hàn viền',
    criteria: 'Kính trong không xước dăm, mối hàn đen đều, bản lề nắp mở gập nhẹ không cấn cạnh.',
    tolerance: 'Không nứt mẻ, khe hở mép < 0.8mm',
    tools: 'Đèn soi bề mặt + thước kẹp',
  },
  {
    id: 'qc-2',
    step: '2. Test burn-in hệ thống LED (15 phút)',
    criteria: 'Ánh sáng vàng ấm 3000K đều khắp khoang rêu, nút dimmer chỉnh 3 mức mượt, dây không nóng.',
    tolerance: 'Lỗi nhấp nháy = loại 100%',
    tools: 'Sạc dự phòng 5V test đồng loạt 10 bộ/lượt',
  },
  {
    id: 'qc-3',
    step: '3. Kiểm định độ bám rêu, lũa & charm (Shake Test)',
    criteria: 'Keo silicon trung tính không bốc hơi làm mờ kính; lắc nhẹ 3 chiều charm và lũa không xê dịch.',
    tolerance: '0mm xê dịch khi nghiêng 45°',
    tools: 'Test nghiêng lắc thủ công trước đóng hộp',
  },
  {
    id: 'qc-4',
    step: '4. Đối soát bảng tên khắc laser cá nhân hóa',
    criteria: 'Đúng từng dấu tiếng Việt, tên riêng, ngày kỷ niệm so với ghi chú đơn hàng Shopee/Zalo.',
    tolerance: 'Sai sót chính tả = 0%',
    tools: 'Phiếu đơn hàng in kèm mã đơn',
  },
  {
    id: 'qc-5',
    step: '5. Kiểm tra chống sốc 2 lớp & niêm phong giao vận',
    criteria: 'Bể kính lọt khít mút EPE, dây USB cuộn gọn ngăn phụ, đủ 2 thiệp + tem Dễ Vỡ ngoài thùng 5 lớp.',
    tolerance: 'Thả rơi tự do cao 40cm không vỡ kính mẫu',
    tools: 'Thùng carton 5 lớp + màng xốp hơi',
  },
];

export const STARTUP_BUDGET: BudgetLine[] = [
  {
    id: 'bud-1',
    category: 'Nhập hàng',
    item: 'Lô hàng mở bán đầu tiên (45 bộ: 20 Cube 10 + 15 Cube 12 Pro + 10 DIY Kit)',
    amount: 7950000,
    note: 'Đã tính dự phòng 600k phụ kiện & nguyên liệu dư',
  },
  {
    id: 'bud-2',
    category: 'Đóng gói',
    item: 'Lô bao bì tối thiểu 100 bộ (Hộp Navy, xốp EPE CNC, túi quai vải, thiệp, ruy băng)',
    amount: 2800000,
    note: 'Đặt 100 bộ để ép giá bao bì xuống mức tối ưu, dùng cho 2–3 tháng',
  },
  {
    id: 'bud-3',
    category: 'Sản xuất',
    item: 'Dụng cụ thi công (Nhíp gắp dài, súng keo, keo trung tính, nguồn test LED)',
    amount: 950000,
    note: 'Không mua máy laser vội — thuê gia công bảng tên theo tuần để tiết kiệm vốn',
  },
  {
    id: 'bud-4',
    category: 'Quảng cáo',
    item: 'Marketing mở bán 30 ngày (5 mẫu gửi KOC Micro Affiliate + Shopee Search Ads)',
    amount: 3000000,
    note: '900k hàng mẫu KOC (hoa hồng 12%) + 2.1 triệu Ads từ khóa ngách (~70k/ngày)',
  },
  {
    id: 'bud-5',
    category: 'Khác',
    item: 'Quỹ dự phòng bảo hành đổi mới 1–1 & chi phí phát sinh',
    amount: 1300000,
    note: 'Đảm bảo gửi bù hỏa tốc ngay lập tức nếu shipper làm vỡ, giữ rating 5.0 sao',
  },
];

export const SHOPEE_SEO_COPY = {
  titles: [
    {
      sku: 'TDM-CUBE-10',
      title: 'Đèn Ngủ Tiểu Cảnh Rêu Bảo Tồn LumiCube 10cm THE DAIKY MIX - Khắc Tên Quà Tặng Sinh Nhật Không Cần Tưới Nước',
    },
    {
      sku: 'TDM-CUBE-12-PRO',
      title: 'Hộp Đèn Rêu Bất Tử LumiCube Pro 12cm THE DAIKY MIX - Quà Tặng Kỷ Niệm, Decor Bàn Làm Việc Kèm Hộp Quà Navy',
    },
    {
      sku: 'TDM-DIY-KIT',
      title: 'Bộ Kit Tự Làm Tiểu Cảnh Terrarium Rêu Bảo Tồn Kèm Đèn LED Gỗ THE DAIKY MIX - Quà Tặng Thủ Công Ý Nghĩa',
    },
  ],
  descriptionTemplate: `[THE DAIKY MIX — A DAILY DOSE OF CALM]
Đèn Ngủ Tiểu Cảnh Rêu Bảo Tồn LumiCube Cá Nhân Hóa — Món quà giữ trọn màu xanh 3–5 năm KHÔNG CẦN TƯỚI NƯỚC.

VÌ SAO LUMICUBE CỦA THE DAIKY MIX KHÁC BIỆT HOÀN TOÀN?
1. NẮP GỖ ÓC CHÓ TÍCH HỢP LED ÂM (3000K): Không dùng cục đèn tròn đặt rời lộ dây trắng kém thẩm mỹ. Ánh sáng vàng ấm dịu mắt kèm công tắc chỉnh sáng, dùng cổng USB cắm laptop/củ sạc cực tiện.
2. BẢNG TÊN KHẮC LASER SẮC NÉT THEO YÊU CẦU: Khắc tên người nhận, lời chúc sinh nhật, kỷ niệm lên thẻ vàng champagne gắn cố định trên đế gỗ Midnight Navy (không lem mờ như bút viết tay).
3. RÊU BẢO TỒN TỰ NHIÊN 100%: Được xử lý công nghệ giữ ẩm sinh học, mềm mịn, xanh tươi 3–5 năm trong phòng máy lạnh mà không cần ánh nắng hay tưới nước.
4. BỘ QUÀ TẶNG SẴN SÀNG ĐI TẶNG: Bao gồm Hộp cứng Midnight Navy + Khay xốp EPE chống sốc + Túi xách quai vải + Thiệp chúc mừng + Card hướng dẫn.

HƯỚNG DẪN ĐẶT KHẮC TÊN (MIỄN PHÍ):
- Bước 1: Chọn phân loại Kích thước (10cm / 12cm Pro) & Chủ đề tiểu cảnh (Sinh nhật / Desk Healing / Couple / May mắn).
- Bước 2: Nhắn tin nội dung muốn khắc (tối đa 45 ký tự) vào mục "Ghi chú" khi đặt hoặc gửi qua Chat Shopee ngay sau khi lên đơn.

CAM KẾT TỪ THE DAIKY MIX:
- Đóng gói 2 lớp mút xốp EPE định hình + thùng 5 lớp.
- BẢO HÀNH BỂ VỠ 1 ĐỔI 1 MIỄN PHÍ trong 24h (chỉ cần quay video mở hộp).`,
};

export const TIKTOK_LAUNCH_SCRIPTS: TikTokScript[] = [
  {
    id: 'tk-1',
    title: 'Kịch bản 1: Đập hộp & Bật đèn "Góc bàn chill 339k"',
    angle: 'Hook giá tốt + Hiệu ứng ánh sáng thực tế',
    duration: '22 giây',
    targetSku: 'TDM-CUBE-10 / 12-PRO',
    hook0to3s: 'Tắt đèn phòng tối om -> tay chạm nhẹ công tắc bật sáng chiếc hộp rêu xanh rì bên cạnh laptop.',
    scenes: [
      {time: '0–3s', visual: 'Cận cảnh phòng tối -> Bật đèn LumiCube bừng sáng ánh vàng ấm.', audioText: '"Nếu phải chọn 1 món quà sinh nhật dưới 350k mà người nhận dùng mỗi ngày, mình chọn chiếc hộp rừng nhỏ này."'},
      {time: '3–10s', visual: 'Quay chậm cận cảnh rêu mềm, gỗ lũa thật và bảng tên vàng khắc chữ sắc nét.', audioText: '"Rêu thật 100% đã bảo tồn nên không cần tưới nước, để bàn máy lạnh 3-5 năm vẫn xanh mướt."'},
      {time: '10–17s', visual: 'Chỉ tay lên nắp gỗ óc chó LED âm liền khối (nhấn mạnh không lộ dây trắng).', audioText: '"Điểm ăn tiền là nắp gỗ LED âm giấu dây siêu gọn, tối làm đèn ngủ chill cực kỳ luôn."'},
      {time: '17–22s', visual: 'Đặt hộp vào túi vải quai kem thắt nơ Navy, chèn text giá 339k.', audioText: '"Có sẵn hộp quà, túi xách và khắc tên miễn phí ở giỏ hàng góc trái nha!"'},
    ],
    caption: 'Đem cả khu rừng nhỏ đặt lên bàn làm việc, tối bật lên làm đèn ngủ siêu dịu mắt. Không cần tưới nước, khắc tên miễn phí theo yêu cầu.',
    hashtags: '#thedaikymix #lumicube #quatangsinhnhat #decorbanlamviec #terrarium #reubaoton',
  },
  {
    id: 'tk-2',
    title: 'Kịch bản 2: So sánh thẳng điểm nâng cấp (Không chê tên đối thủ)',
    angle: 'Chứng minh chất lượng phần cứng vượt trội',
    duration: '25 giây',
    targetSku: 'TDM-CUBE-12-PRO',
    hook0to3s: 'Cầm 2 nắp đèn trên tay: 1 kiểu dây thò rời vs Nắp gỗ óc chó LED âm liền khối của THE DAIKY MIX.',
    scenes: [
      {time: '0–4s', visual: 'Cận cảnh thao tác đặt nắp gỗ óc chó khít rịt lên bể kính 12cm.', audioText: '"Tại sao cùng là đèn rêu tiểu cảnh nhưng tụi mình làm nắp gỗ LED âm thay vì đặt cục đèn rời?"'},
      {time: '4–12s', visual: 'Quay cận 360° không thấy bóng LED chói mắt, ánh sáng hắt đều xuống chú gấu & bánh kem.', audioText: '"Khi đèn giấu âm bên trong, ánh sáng rọi đều cả khu rừng rêu mà không bị chói vào màn hình máy tính."'},
      {time: '12–19s', visual: 'Cận cảnh bảng tên khắc laser vàng champagne trên đế Navy.', audioText: '"Lời chúc cũng được khắc laser lên thẻ đồng chứ không viết tay bằng bút xóa nên để mấy năm vẫn nét căng."'},
      {time: '19–25s', visual: 'Mở hộp Navy thấy khay mút xốp EPE ôm khít.', audioText: '"Đóng xốp định hình 2 lớp, nhận hàng mà vỡ kính shop gửi bù cái mới ngay không cần nói nhiều."'},
    ],
    caption: 'Tối ưu từng chi tiết nhỏ từ nắp đèn giấu dây tới bảng tên khắc laser để món quà của bạn trọn vẹn nhất.',
    hashtags: '#quatangynghia #denngu #desksetup #thedaikymix #quatangnguoiyeu',
  },
  {
    id: 'tk-3',
    title: 'Kịch bản 3: ASMR tự tay làm hộp rêu từ Bộ Kit DIY 269k',
    angle: 'Sản phẩm mồi dễ viral với tệp cặp đôi & học sinh sinh viên',
    duration: '28 giây',
    targetSku: 'TDM-DIY-KIT',
    hook0to3s: 'Đổ hộp DIY Kit lên bàn gỗ: từng túi kraft rêu, đá, lũa và nhíp gắp gọn gàng.',
    scenes: [
      {time: '0–3s', visual: 'Flatlay mở từng túi rêu xanh, sỏi suối, tượng gấu mini.', audioText: '"Tự tay làm một khu rừng tặng sinh nhật người thương chỉ mất 15 phút với bộ Kit 269k này."'},
      {time: '3–18s', visual: 'ASMR tiếng kéo túi kraft, tiếng rải sỏi, gắp nhúm rêu xếp tầng và đặt tượng gấu.', audioText: '(Nhạc lo-fi nhẹ + giữ tiếng sỏi/rêu ASMR tự nhiên, chạy phụ đề hướng dẫn 4 bước trên màn hình)'},
      {time: '18–28s', visual: 'Đậy nắp gỗ óc chó, cắm dây USB bật đèn và cất vào hộp quà.', audioText: '"Làm xong đậy nắp đèn lại là thành món quà có 1-0-2 tự tay bạn làm luôn!"'},
    ],
    caption: 'Quà tự tay làm luôn mang ý nghĩa đặc biệt nhất. Bộ Kit DIY có đủ từ bể kính, đèn LED gỗ, rêu bảo tồn tới hộp quà.',
    hashtags: '#diy #terrariumdiy #quatanghandmade #thedaikymix #giftideas',
  },
  {
    id: 'tk-4',
    title: 'Kịch bản 4: Test thả rơi & Đóng gói chống sốc đi tỉnh',
    angle: 'Xử lý rào cản lớn nhất khi mua đồ kính online',
    duration: '20 giây',
    targetSku: 'All SKUs',
    hook0to3s: 'Cảnh đóng nắp hộp cứng chứa bể kính đặt trong xốp EPE dày 2cm.',
    scenes: [
      {time: '0–4s', visual: 'Lắc mạnh hộp quà đã đóng khay EPE.', audioText: '"Mua bể kính online sợ nhất là vỡ? Coi tụi mình đóng đơn cho khách ở tỉnh nè."'},
      {time: '4–14s', visual: 'Cho xem cấu trúc: Khay mút EPE ôm 4 cạnh -> hộp cứng Navy -> cuộn xốp hơi -> thùng 5 lớp + tem Dễ Vỡ.', audioText: '"Bên trong bọc xốp định hình cắt máy ôm sát 4 cạnh, bên ngoài thêm 3 vòng xốp nổ và thùng 5 lớp."'},
      {time: '14–20s', visual: 'Ảnh feedback khách nhận hàng nguyên vẹn 5 sao.', audioText: '"Giao toàn quốc từ Nam ra Bắc, nếu có sự cố vỡ kính shop gửi bù 1-1 miễn phí trong 24h nha!"'},
    ],
    caption: 'Mua đồ thủy tinh decor online cứ yên tâm khoản vận chuyển ở THE DAIKY MIX nhé.',
    hashtags: '#donggoichongsoc #shopeehaul #quatangsinhnhat #thedaikymix',
  },
  {
    id: 'tk-5',
    title: 'Kịch bản 5: SV mới ra trường làm gì để kiếm thêm thu nhập? (Storytelling)',
    angle: 'Kể chuyện người thật việc thật · Hút tương tác & kéo follow tự nhiên',
    duration: '30 giây',
    targetSku: 'TDM-CUBE-10 / DIY-KIT',
    hook0to3s: 'Ngồi trước bàn làm việc buổi tối, vừa bật sáng hộp đèn rêu LumiCube vừa hiện chữ: "Mới ra trường lương 7–8 triệu thì làm thêm gì?".',
    scenes: [
      {time: '0–4s', visual: 'Cận cảnh bàn học/bàn làm việc ban đêm, bật đèn LumiCube bên cạnh laptop.', audioText: '"Sinh viên mới ra trường đi làm văn phòng lương cơ bản chưa dư dả thì buổi tối làm gì để kiếm thêm thu nhập?"'},
      {time: '4–12s', visual: 'Quay nhanh cảnh khui thùng nguyên liệu: bể kính 1688, nắp gỗ CNC xưởng mộc VN, túi rêu bảo tồn.', audioText: '"Mình chọn bắt đầu nhỏ từ đúng một ngách quà tặng decor: tự tìm nguồn bể kính, đặt xưởng mộc Việt làm nắp đèn LED âm rồi tự tay lắp tiểu cảnh rêu."'},
      {time: '12–22s', visual: 'Quay cảnh lắp rêu, gắn bảng tên khắc laser và xếp gọn vào hộp cứng Navy.', audioText: '"Không cần ôm hàng trăm triệu, vốn gọn mà mỗi hộp bán ra vừa có lãi thật vừa giải tỏa stress sau giờ làm."'},
      {time: '22–30s', visual: 'Xếp 4–5 hộp quà đã bọc chống sốc chuẩn bị giao ship, gắn giỏ hàng góc trái.', audioText: '"Mỗi tối gói vài đơn đều đặn cũng thêm được một khoản kha khá cuối tháng. Ai thích mẫu đèn này ghé giỏ hàng ủng hộ shop nhỏ của mình nha!"'},
    ],
    caption: 'Mới ra trường chưa có nhiều vốn thì cứ bắt đầu từ 1 sản phẩm làm thật, chỉn chu thật. Cảm ơn mọi người đã ủng hộ tiệm nhỏ THE DAIKY MIX!',
    hashtags: '#sinhvienmoiratruong #kiemthemthunhap #khoinghiepvonsieunho #sidehustle #thedaikymix #decorbanlamviec',
  },
  {
    id: 'tk-6',
    title: 'Kịch bản 6: Đi tìm nguồn hàng (Shop Source) làm Đèn Tiểu Cảnh vốn gọn',
    angle: 'Chia sẻ nguồn sỉ & quy trình tạo ra sản phẩm · Xây uy tín chủ shop',
    duration: '28 giây',
    targetSku: 'All SKUs',
    hook0to3s: 'Trải toàn bộ linh kiện rời lên bàn (bể kính, gỗ óc chó, rêu, sỏi, xốp EPE) trước khi lắp thành phẩm.',
    scenes: [
      {time: '0–4s', visual: 'Flatlay toàn bộ linh kiện thô cạnh chiếc LumiCube hoàn chỉnh đã sáng đèn.', audioText: '"Từ đống nguyên liệu rời này, mình tạo ra một sản phẩm quà tặng bán chạy như thế nào?"'},
      {time: '4–13s', visual: 'Chỉ từng món: bể kính 3mm viền đen, nắp gỗ óc chó khoét rãnh LED, rêu bảo tồn 3–5 năm.', audioText: '"Kính và rêu mình nhập tận gốc, còn phần đế gỗ và nắp đèn LED âm đặt trực tiếp xưởng mộc Việt Nam gia công để giấu dây gọn đẹp hơn."'},
      {time: '13–22s', visual: 'Cận cảnh khay xốp CNC ôm khít bể kính + hộp cứng Navy + túi xách.', audioText: '"Khâu bao bì mình cũng cắt khay xốp chống sốc riêng để đi tỉnh không vỡ, khách cầm đi tặng là sang luôn."'},
      {time: '22–28s', visual: 'Cảnh chốt đơn trên app & đóng thùng carton dán tem Dễ Vỡ.', audioText: '"Làm chuẩn từ nguồn hàng nên giá tới tay khách chỉ từ 269k–339k thôi, bấm giỏ hàng xem thử nhé!"'},
    ],
    caption: 'Minh bạch từ nguồn hàng đến đóng gói để mỗi món quà tới tay bạn đều xứng đáng từng đồng. Tham khảo các mẫu LumiCube ở giỏ hàng nhé!',
    hashtags: '#nguonhang #shopsource #sanxuat #lumicube #quatangsinhnhat #thedaikymix',
  },
];

export const LAUNCH_ROADMAP: RoadmapTask[] = [
  {
    id: 'rm-1',
    week: 1,
    phase: 'Tuần 1 · Nguồn hàng & Chốt mẫu',
    title: 'Đặt mẫu bể kính 10cm & 12cm từ 1688 (yêu cầu đóng kiện gỗ) + test thử 2 xưởng mộc VN làm nắp LED âm',
    owner: 'Founder',
    deliverable: '3 mẫu phôi kính + đế gỗ đạt dung sai <1.5mm',
    priority: 'Cao',
  },
  {
    id: 'rm-2',
    week: 1,
    phase: 'Tuần 1 · Nguồn hàng & Chốt mẫu',
    title: 'Chốt xưởng in hộp cứng Navy, cắt CNC mút xốp EPE và test gửi thử 1 đơn bưu điện liên tỉnh',
    owner: 'Founder',
    deliverable: 'Đơn test đi tỉnh nguyên vẹn 100%',
    priority: 'Cao',
  },
  {
    id: 'rm-3',
    week: 2,
    phase: 'Tuần 2 · Sản xuất lô đầu & Studio Media',
    title: 'Lắp sẵn phôi nền rêu cố định 80% cho 35 bộ (chỉ chừa vị trí gắn charm + bảng tên theo đơn để giao nhanh)',
    owner: 'Sản xuất',
    deliverable: '35 phôi sẵn sàng + 10 bộ DIY Kit đóng túi',
    priority: 'Cao',
  },
  {
    id: 'rm-4',
    week: 2,
    phase: 'Tuần 2 · Sản xuất lô đầu & Studio Media',
    title: 'Xuất bộ 9 ảnh Shopee + quay đủ 4 video TikTok mẫu từ Product & Content Studio',
    owner: 'Content',
    deliverable: 'Bộ ảnh 1:1 & 4 video dọc 9:16 sẵn sàng',
    priority: 'Cao',
  },
  {
    id: 'rm-5',
    week: 3,
    phase: 'Tuần 3 · Mở bán Shopee & Kéo Review 5⭐',
    title: 'Đăng đủ 3 SKU lên Shopee chuẩn SEO, cài Combo Mua Kèm, Voucher bậc thang & bật Giao Hỏa Tốc',
    owner: 'E-commerce',
    deliverable: 'Gian hàng Shopee live với 3 SKU hoàn chỉnh',
    priority: 'Cao',
  },
  {
    id: 'rm-6',
    week: 3,
    phase: 'Tuần 3 · Mở bán Shopee & Kéo Review 5⭐',
    title: 'Gửi 5 mẫu tặng KOC Micro (hoa hồng Affiliate 12%) + triển khai seeding lấy 15 đánh giá 5⭐ có ảnh/video',
    owner: 'Marketing',
    deliverable: 'Tối thiểu 15 review 5⭐ trên 3 SKU',
    priority: 'Cao',
  },
  {
    id: 'rm-7',
    week: 4,
    phase: 'Tuần 4 · Chạy Ads & Tối ưu lợi nhuận',
    title: 'Bật Shopee Search Ads ngân sách 70k/ngày cho từ khóa ngách chuyển đổi cao, tắt từ khóa đốt tiền sau 72h',
    owner: 'E-commerce',
    deliverable: 'ROAS thực tế ≥ 6.5 – 8.0',
    priority: 'Cao',
  },
  {
    id: 'rm-8',
    week: 4,
    phase: 'Tuần 4 · Chạy Ads & Tối ưu lợi nhuận',
    title: 'Đối soát dòng tiền tháng đầu trên web THE DAIKY MIX, chốt tỷ lệ đơn mỗi SKU để đặt lô hàng thứ 2',
    owner: 'Founder',
    deliverable: 'Báo cáo lãi ròng & vòng quay tồn kho tháng 1',
    priority: 'Trung bình',
  },
];

export type CameraMotion = 'zoomIn' | 'zoomOut' | 'panLeft' | 'panRight';

export interface ViralVideoTemplate {
  id: string;
  name: string;
  hookAngle: string;
  targetSku: string;
  ctaPrice: string;
  images: string[];
  motions: CameraMotion[];
  captions: string[];
  voiceScript: string;
}

export const VIRAL_VIDEO_TEMPLATES: ViralVideoTemplate[] = [
  {
    id: 'viral-1',
    name: 'Viral 1 · Hook "Quà sinh nhật dưới 350k dùng mỗi ngày"',
    hookAngle: 'Emotional Gift Hook · Tỷ lệ click giỏ hàng cao nhất',
    targetSku: 'TDM-CUBE-10',
    ctaPrice: '339.000đ · Khắc tên miễn phí',
    images: [
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[9].src,
      COMMERCIAL_ASSETS[2].src,
      COMMERCIAL_ASSETS[1].src,
    ],
    motions: ['zoomIn', 'panRight', 'zoomOut', 'panLeft'],
    captions: [
      'Quà sinh nhật dưới 350k dùng mỗi ngày, không bao giờ héo',
      'Nắp gỗ óc chó LED âm 3000K giấu dây siêu gọn',
      'Khắc tên laser sắc nét trên bảng đồng sang trọng',
      'Kèm sẵn hộp cứng Navy & túi xách đi tặng ngay',
    ],
    voiceScript:
      'Nếu đang tìm một món quà sinh nhật dưới ba trăm năm mươi nghìn mà người nhận dùng mỗi ngày, đừng bỏ qua hộp đèn rêu LumiCube này nhé. Rêu thật bảo tồn xanh mướt từ ba đến năm năm không cần tưới nước. Nắp gỗ LED âm giấu dây gọn gàng, khắc tên miễn phí theo yêu cầu và đóng sẵn hộp quà cao cấp.',
  },
  {
    id: 'viral-2',
    name: 'Viral 2 · Hook "Đừng tặng hoa tươi 3 ngày tàn nữa!"',
    hookAngle: 'Pain-Point Contrast · Giữ chân người xem 3 giây đầu',
    targetSku: 'TDM-CUBE-12-PRO',
    ctaPrice: '449.000đ · Xanh 3–5 năm',
    images: [
      COMMERCIAL_ASSETS[0].src,
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[5].src,
      COMMERCIAL_ASSETS[4].src,
    ],
    motions: ['zoomOut', 'zoomIn', 'panLeft', 'panRight'],
    captions: [
      'Đừng tặng bó hoa vài trăm nghìn rồi 3 ngày phải bỏ!',
      'Tặng cả khu rừng nhỏ xanh mướt 3–5 năm không cần tưới',
      'Tối bật làm đèn ngủ vàng ấm dịu mắt cực chill',
      'Khắc lời chúc riêng · Đổi mới 1–1 nếu vỡ khi ship',
    ],
    voiceScript:
      'Thay vì mua bó hoa vài trăm nghìn chỉ chơi được ba ngày, sao bạn không tặng hẳn một khu rừng mini phát sáng như thế này? Rêu thật xử lý sinh học nên không cần nắng, không cần tưới nước vẫn xanh êm suốt nhiều năm. Buổi tối bật lên làm đèn ngủ bàn làm việc cực dịu mắt.',
  },
  {
    id: 'viral-3',
    name: 'Viral 3 · Hook "Góc bàn chill 12 giờ đêm" (Desk Setup)',
    hookAngle: 'Aesthetic Healing · Dễ lên xu hướng tệp dân văn phòng',
    targetSku: 'TDM-CUBE-12-PRO',
    ctaPrice: '449.000đ · Dimmer 3 mức sáng',
    images: [
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[0].src,
      COMMERCIAL_ASSETS[9].src,
      COMMERCIAL_ASSETS[3].src,
    ],
    motions: ['panRight', 'zoomIn', 'zoomOut', 'zoomIn'],
    captions: [
      'Thứ khiến mình muốn ngồi vào bàn làm việc mỗi tối',
      'Ánh sáng 3000K rọi đều tầng rêu xanh, không chói màn hình',
      'Chỉnh được 3 mức sáng nhẹ nhàng bằng cổng USB tiện lợi',
      'Bản Pro 12cm rộng hơn hẳn mẫu phổ thông 10cm',
    ],
    voiceScript:
      'Đây là món decor nhỏ nhưng thay đổi hoàn toàn cảm giác góc bàn làm việc mỗi tối của mình. Ánh sáng vàng ba nghìn K từ nắp gỗ óc chó hắt xuống lớp rêu tuần lộc xanh mướt, có nút chỉnh ba mức sáng dịu nhẹ không làm chói mắt khi dùng máy tính.',
  },
  {
    id: 'viral-4',
    name: 'Viral 4 · So sánh nâng cấp: Nắp LED âm vs Đèn rời lộ dây',
    hookAngle: 'Hardware Proof · Đập tan so sánh giá rẻ',
    targetSku: 'TDM-CUBE-12-PRO',
    ctaPrice: 'Giá tận xưởng chỉ từ 339k',
    images: [
      COMMERCIAL_ASSETS[9].src,
      COMMERCIAL_ASSETS[0].src,
      COMMERCIAL_ASSETS[5].src,
      COMMERCIAL_ASSETS[2].src,
    ],
    motions: ['zoomIn', 'panLeft', 'zoomOut', 'panRight'],
    captions: [
      'Cùng là đèn rêu nhưng vì sao LumiCube trông sang gấp đôi?',
      '1. Nắp gỗ óc chó LED âm liền khối, không thò cục đèn rời',
      '2. Bảng tên khắc laser nét căng, không viết bút xóa dễ lem',
      '3. Giá tối ưu hơn thị trường tới 35% nhờ làm trực tiếp',
    ],
    voiceScript:
      'Cùng là hộp đèn tiểu cảnh rêu nhưng nhìn kỹ bạn sẽ thấy điểm khác biệt ăn tiền của nhà The Daiky Mix. Toàn bộ đèn được giấu âm gọn gàng trong nắp gỗ óc chó thay vì đặt cục đèn rời lộ dây. Lời chúc khắc laser sắc nét lên thẻ đồng chứ không viết tay nên bền đẹp mãi với thời gian.',
  },
  {
    id: 'viral-5',
    name: 'Viral 5 · Quà kỷ niệm & Tỏ tình khắc tên cá nhân hóa',
    hookAngle: 'Couple & Anniversary · Nhu cầu khắc tên riêng',
    targetSku: 'TDM-CUBE-10 / 12-PRO',
    ctaPrice: 'Khắc tên 0đ · Ship hỏa tốc',
    images: [
      COMMERCIAL_ASSETS[5].src,
      COMMERCIAL_ASSETS[1].src,
      COMMERCIAL_ASSETS[4].src,
      COMMERCIAL_ASSETS[0].src,
    ],
    motions: ['zoomOut', 'zoomIn', 'panRight', 'zoomOut'],
    captions: [
      'Món quà kỷ niệm mang dấu ấn riêng không đụng hàng ai',
      'Khắc tên hai đứa + ngày kỷ niệm miễn phí lên bảng đồng',
      'Đế sơn Midnight Navy kết hợp hộp quà & túi vải lịch sự',
      'Nhắn nội dung khắc ngay ở mục Ghi chú khi đặt đơn nha',
    ],
    voiceScript:
      'Muốn tặng người thương một món quà không đụng hàng thì nhớ lưu ngay em LumiCube khắc tên riêng này nhé. Bên mình khắc laser miễn phí tên hai bạn hoặc ngày kỷ niệm lên bảng đồng gắn trên đế gỗ xanh navy, đặt trong hộp cứng có túi vải đi kèm cực kỳ chỉn chu.',
  },
  {
    id: 'viral-6',
    name: 'Viral 6 · Bộ Kit Tự Làm DIY 269k chỉ mất 15 phút',
    hookAngle: 'DIY ASMR Viral · SKU mồi kéo traffic cực mạnh',
    targetSku: 'TDM-DIY-KIT',
    ctaPrice: 'Chỉ 269.000đ · Full Bộ Kit DIY',
    images: [
      COMMERCIAL_ASSETS[6].src,
      COMMERCIAL_ASSETS[10].src,
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[4].src,
    ],
    motions: ['panLeft', 'zoomIn', 'panRight', 'zoomOut'],
    captions: [
      'Tự tay lắp một khu rừng tặng người thương chỉ 269k',
      'Đủ sẵn rêu bảo tồn, gỗ lũa, sỏi, tượng resin và nhíp gắp',
      'Kèm sẵn hộp kính viền đen + nắp gỗ đèn LED USB hoàn chỉnh',
      'Ai cũng làm đẹp ngay từ lần đầu nhờ hướng dẫn 4 bước',
    ],
    voiceScript:
      'Tự tay làm một món quà tặng người đặc biệt chưa bao giờ dễ đến thế với bộ Kit DIY chỉ hai trăm sáu mươi chín nghìn. Trong hộp chuẩn bị đầy đủ bể kính, nắp đèn gỗ, rêu bảo tồn, gỗ lũa, sỏi, tượng mini và nhíp gắp. Bạn chỉ mất mười lăm phút sắp xếp là xong ngay thành phẩm lung linh.',
  },
  {
    id: 'viral-7',
    name: 'Viral 7 · Đóng gói chống sốc đi tỉnh — Vỡ 1 đổi 1',
    hookAngle: 'Trust & Objection Crusher · Chốt đơn khách ngoại tỉnh',
    targetSku: 'All SKUs',
    ctaPrice: 'Bảo hành vỡ 1 đổi 1 · Toàn quốc',
    images: [
      COMMERCIAL_ASSETS[7].src,
      COMMERCIAL_ASSETS[2].src,
      COMMERCIAL_ASSETS[11].src,
      COMMERCIAL_ASSETS[1].src,
    ],
    motions: ['zoomIn', 'panRight', 'zoomOut', 'zoomIn'],
    captions: [
      'Mua hộp kính decor online sợ nhất lúc mở hàng bị vỡ?',
      'Khay xốp EPE cắt CNC dày 2cm ôm sát 4 góc bể kính',
      'Bọc thêm xốp hơi & thùng carton 5 lớp chịu lực đi toàn quốc',
      'Vỡ kính hoặc lỗi đèn — gửi bù cái mới miễn phí trong 24h',
    ],
    voiceScript:
      'Nhiều bạn thích hộp đèn kính lắm nhưng ngại đặt online vì sợ vận chuyển đi tỉnh bị vỡ. Yên tâm nha, mỗi đơn ở The Daiky Mix đều nằm gọn trong khay mút xốp EPE cắt máy ôm khít bốn mặt, bên ngoài bọc thêm xốp nổ và thùng carton năm lớp. Nếu có rủi ro bể vỡ, shop đổi mới hoàn toàn trong hai mươi bốn giờ.',
  },
  {
    id: 'viral-8',
    name: 'Viral 8 · 3 lý do LumiCube 12 Pro liên tục cháy hàng',
    hookAngle: 'FOMO Review · Kéo đơn bản Pro lợi nhuận cao',
    targetSku: 'TDM-CUBE-12-PRO',
    ctaPrice: '449.000đ · Full Giftbox Pro',
    images: [
      COMMERCIAL_ASSETS[0].src,
      COMMERCIAL_ASSETS[3].src,
      COMMERCIAL_ASSETS[2].src,
      COMMERCIAL_ASSETS[8].src,
    ],
    motions: ['zoomIn', 'zoomOut', 'panLeft', 'panRight'],
    captions: [
      '3 lý do phiên bản LumiCube Pro 12cm luôn được chọn nhiều nhất',
      '1. Khối kính 12cm lớn vượt trội tạo tiểu cảnh rừng 3 tầng sâu',
      '2. Bộ quà tặng 4 món hoàn chỉnh không tốn thêm tiền gói quà',
      '3. Giá chỉ 449k — tiết kiệm gần một nửa so với hàng thủ công',
    ],
    voiceScript:
      'Ba lý do khiến phiên bản LumiCube Pro mười hai centimet luôn là lựa chọn số một khi đi tặng sếp hoặc người yêu. Đầu tiên là kích thước lớn tạo chiều sâu rừng rêu ba tầng cực kỳ hút mắt. Thứ hai là bộ quà tặng hộp cứng ép kim và túi vải sang trọng. Và thứ ba là mức giá chỉ bốn trăm bốn mươi chín nghìn cực kỳ hợp lý.',
  },
  {
    id: 'viral-9',
    name: 'Viral 9 · "SV mới ra trường làm gì để kiếm thêm thu nhập?"',
    hookAngle: 'Storytelling Khởi nghiệp vốn nhỏ · Kéo view & follow cực mạnh',
    targetSku: 'TDM-CUBE-10 / DIY-KIT',
    ctaPrice: 'Ủng hộ shop nhỏ · Từ 269k',
    images: [
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[10].src,
      COMMERCIAL_ASSETS[2].src,
      COMMERCIAL_ASSETS[1].src,
    ],
    motions: ['zoomIn', 'panRight', 'zoomOut', 'panLeft'],
    captions: [
      'Sinh viên mới ra trường làm gì để kiếm thêm thu nhập?',
      'Tự tìm nguồn kính, rêu & đặt xưởng mộc làm nắp đèn LED âm',
      'Vốn gọn nhưng mỗi hộp quà hoàn thiện đều tự tay làm chỉn chu',
      'Buổi tối gói vài đơn đều đặn · Ghé giỏ hàng ủng hộ mình nha!',
    ],
    voiceScript:
      'Sinh viên mới ra trường đi làm lương văn phòng chưa dư dả thì làm gì để kiếm thêm thu nhập? Mình chọn bắt đầu từ một ngách quà tặng nhỏ: tự tìm nguồn bể kính, rêu bảo tồn, đặt xưởng mộc Việt Nam làm nắp gỗ đèn LED âm rồi tự tay lắp ghép mỗi tối. Vốn gọn nhẹ, không cần mặt bằng, mỗi ngày gói vài đơn chỉn chu gửi khách cũng có thêm nguồn thu nhập ổn định.',
  },
  {
    id: 'viral-10',
    name: 'Viral 10 · Shop Source: Từ nguyên liệu thô đến hộp quà 339k',
    hookAngle: 'Hậu trường nguồn hàng (Shop Source) · Tăng uy tín thương hiệu',
    targetSku: 'TDM-CUBE-10 / 12-PRO',
    ctaPrice: 'Giá tận xưởng · Từ 269k–449k',
    images: [
      COMMERCIAL_ASSETS[6].src,
      COMMERCIAL_ASSETS[9].src,
      COMMERCIAL_ASSETS[5].src,
      COMMERCIAL_ASSETS[7].src,
    ],
    motions: ['panLeft', 'zoomIn', 'panRight', 'zoomOut'],
    captions: [
      'Hành trình tự tìm nguồn hàng tạo ra chiếc đèn rêu LumiCube',
      'Phối hợp nguồn kính 1688 + nắp gỗ óc chó gia công tại Việt Nam',
      'Khắc laser bảng tên sắc nét + hộp cứng Navy đóng gói chống sốc',
      'Giá trực tiếp từ xưởng tới tay bạn chỉ từ 269 nghìn!',
    ],
    voiceScript:
      'Đây là cách một bạn trẻ mới ra trường tự tìm nguồn hàng để tạo ra dòng đèn rêu LumiCube. Bể kính và rêu bảo tồn nhập tận gốc, còn phần đế gỗ và nắp đèn LED âm giấu dây được đặt riêng tại xưởng mộc Việt Nam. Nhờ tự tối ưu từ khâu nguồn hàng đến đóng gói chống sốc, giá đến tay khách cực kỳ dễ chịu chỉ từ hai trăm sáu mươi chín nghìn.',
  },
  {
    id: 'viral-11',
    name: 'Viral 11 · 1 buổi tối gói đơn kiếm thêm thu nhập sau giờ làm',
    hookAngle: 'Side Hustle POV · Chạm đúng tâm lý dân văn phòng trẻ',
    targetSku: 'TDM-DIY-KIT / CUBE-10',
    ctaPrice: 'Ship toàn quốc · Đổi mới 1-1',
    images: [
      COMMERCIAL_ASSETS[8].src,
      COMMERCIAL_ASSETS[4].src,
      COMMERCIAL_ASSETS[11].src,
      COMMERCIAL_ASSETS[3].src,
    ],
    motions: ['zoomOut', 'zoomIn', 'panLeft', 'panRight'],
    captions: [
      'Tan làm 6h tối, 8h tối mình biến góc phòng thành xưởng gói quà',
      'Xếp rêu, gắn bảng tên khắc riêng & thắt nơ từng hộp cho khách',
      'Chèn khay xốp EPE chống sốc 2 lớp đi tỉnh an toàn tuyệt đối',
      'Cảm ơn từng đơn hàng đã giúp người trẻ có thêm động lực!',
    ],
    voiceScript:
      'Tan làm về nhà thay vì lướt điện thoại hết buổi tối, mình dành hai tiếng lắp từng chiếc đèn rêu tiểu cảnh gửi khách. Từ khâu kiểm tra ánh sáng vàng ấm, gắn bảng tên khắc tên riêng cho tới chèn xốp chống sốc hai lớp đều tự tay làm tỉ mỉ. Cảm ơn từng đơn hàng của các bạn đã giúp hành trình kiếm thêm thu nhập sau khi ra trường của mình thêm vững vàng.',
  },
];


