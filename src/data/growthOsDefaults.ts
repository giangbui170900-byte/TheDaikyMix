import type {ContentPillarPlan, GrowthOsState} from '../types/growthOs';

export const GROWTH_OS_STORAGE_KEY = 'brand_growth_os_standalone_v1';

const IMG = {
  CUBE_HERO: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
  CUBE_CLOSEUP: '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
  GIFTBOX: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
  LINEUP: '/src/assets/images/daiky_gift_lineup_1795877878642.jpg',
  UNBOXING: '/src/assets/images/daiky_unboxing_hero_1795877876686.jpg',
  TOTE_CARDS: '/src/assets/images/daiky_tote_cards_1795877877853.jpg',
  SHIPPING: '/src/assets/images/daiky_shipping_packing_1795877878296.jpg',
  PLAQUE_DETAIL: '/src/assets/images/pkg_detail_plaque_1795877438947.jpg',
  DIY_TRAY: '/src/assets/images/pkg_diy_tray_1795877437206.jpg',
  STEP_QC: '/src/assets/images/pkg_step_qc_check_1796104165179.jpg',
  STEP_EPE: '/src/assets/images/pkg_step_qc_epe_1796104137550.jpg',
  STEP_CARDS_BAG: '/src/assets/images/pkg_step_cards_bag_1796104139713.jpg',
  STEP_CARTON: '/src/assets/images/pkg_step_carton_daiky_1796104164392.jpg',
  ARTISAN_STORY: '/src/assets/images/story_artisan_moss_craft_1796104142404.jpg',
  POST_AUTHORITY: '/src/assets/images/post_authority_craft_1796049698950.jpg',
  POST_STORY: '/src/assets/images/post_story_unboxing_1796049699666.jpg',
  POST_UGC: '/src/assets/images/post_ugc_desksetup_1796049701124.jpg',
  POST_OFFER: '/src/assets/images/post_offer_giftset_1796049700413.jpg',
  DIY_FLATLAY: '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
  NIGHT_DESK: '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
  SHIP_PROTECTION: '/src/assets/images/tdm_shipping_protection_1795875796537.jpg',
  BAGS_CREAM_NAVY: '/src/assets/images/sup_bags_cream_navy_1796104164690.jpg',
  PLAQUES_BRASS: '/src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg',
  NAVY_EPE_BOX: '/src/assets/images/sup_navy_epe_daiky_1796104138018.jpg',
  CARTONS_EPE: '/src/assets/images/sup_epe_corners_cartons_1796104141369.jpg',
  WOOD_BASE_LID: '/src/assets/images/sup_wood_lid_base_1796040175107.jpg',
  RAW_MOSS: '/src/assets/images/sup_raw_moss_bulk_1796040173949.jpg',
  RAW_CHARMS: '/src/assets/images/sup_resin_charms_raw_1796040174621.jpg',
  DRIFTWOOD_STONES: '/src/assets/images/sup_driftwood_stones_1796307679191.jpg',
  GLASS_SHAPES: '/src/assets/images/sup_glass_shapes_alt_1796104140640.jpg',
  WOOD_SHAPES: '/src/assets/images/sup_wood_multi_shapes_1796104163995.jpg',
  TOTE_CARTON: '/src/assets/images/sup_tote_cards_carton_1796040175665.jpg',
  USB_DIMMER: '/src/assets/images/sup_usb_dimmer_cord_1796307680335.jpg',
  SHARED_NAVY_BOX: '/src/assets/images/sup_shared_navy_box_epe_1796307681796.jpg',
  EMPTY_GLASS: '/src/assets/images/sup_empty_glass_cube_1796040174144.jpg',
  COUPLE_GIFT: '/src/assets/images/content_couple_anniversary_gift_1796371569741.jpg',
  BIRTHDAY_REVEAL: '/src/assets/images/content_birthday_desk_reveal_1796371569538.jpg',
  WORKSHOP_DIY: '/src/assets/images/content_workshop_group_diy_1796371570671.jpg',
  EXPRESS_DELIVERY: '/src/assets/images/content_flash_express_delivery_1796371570493.jpg',
  AROMA_HERO: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
  AROMA_GIFTSET: '/src/assets/images/aroma_crystal_giftset_1796274014886.jpg',
  AROMA_MATERIALS: '/src/assets/images/sup_aroma_glass_stones_oil_1796307679709.jpg',
  AROMA_EVENING: '/src/assets/images/content_aroma_evening_diffuser_1796371551716.jpg',
  AROMA_UNBOX: '/src/assets/images/content_aroma_gift_unbox_1796371552103.jpg',
  SANDFLOW_HERO: '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
  SANDFLOW_DETAIL: '/src/assets/images/sandflow_desk_detail_1796274013849.jpg',
  SANDFLOW_KIT: '/src/assets/images/sup_sandflow_turnkey_kit_1796307680791.jpg',
  SANDFLOW_ZEN_DESK: '/src/assets/images/content_sandflow_zen_desk_1796371553041.jpg',
  SANDFLOW_NIGHT: '/src/assets/images/content_sandflow_night_relax_1796371553746.jpg',
  CRYSTAL_B2B_HERO: '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
  CRYSTAL_B2B_KIT: '/src/assets/images/sup_crystal_b2b_turnkey_1796307681448.jpg',
  K9_EXEC_DESK: '/src/assets/images/content_k9_executive_desk_1796371553794.jpg',
  K9_B2B_GIFTSET: '/src/assets/images/content_k9_b2b_giftset_1796371568741.jpg',
};

const EXPANDED_CONTENT_PILLARS: ContentPillarPlan[] = [
  // =========================================================================
  // TRỤ CỘT 1: AUTHORITY — CHUYÊN MÔN, VẬT LIỆU & QUY TRÌNH ĐÓNG GÓI (8 BÀI)
  // =========================================================================
  {
    id: 'cp-auth-1',
    pillar: 'Authority',
    title: 'Giải mã vật liệu: Nắp gỗ óc chó LED âm 3000K & kính 3mm viền đen',
    hookFormula: '"Vì sao 2 hộp đèn rêu nhìn giống nhau trên ảnh nhưng độ bền & độ sang lại chênh nhau gấp 3 lần?"',
    channel: 'Facebook / Instagram / Shopee Feed',
    cta: 'Nhắn tin để The Daiky Mix tư vấn bản Standard hoặc Pro Edition phù hợp nhất.',
    weeklyCadence: 2,
    postImageUrl: IMG.POST_AUTHORITY,
    imagePrompt:
      'Macro studio photograph of LumiCube preserved moss lamp by The Daiky Mix: solid dark walnut wood top lid with recessed 3000K warm LED glow, 3mm crystal clear black-framed glass cube, Midnight Navy wooden base with laser-engraved gold brass nameplate, shot on 50mm f/2.8, warm ambient shadows, realistic wood grain and moss texture.',
    postCaption:
      'Khác biệt không nằm ở ảnh chụp mà ở từng chi tiết cầm trên tay: nắp gỗ óc chó thật khoét rãnh LED âm 3000K dịu mắt, kính siêu trong 3mm viền đen sắc nét và bảng đồng khắc tên riêng không phai màu.\n\nNhắn tin ngay để The Daiky Mix tư vấn bản khắc tên riêng cho không gian của bạn.',
    hashtags: '#thedaikymix #lumicube #quatangcaocap #decorbanlamviec #denngureubaoton',
    variants: [
      {
        id: 'cp-auth-1-v1',
        label: 'Bản 1 · Cận cảnh nắp gỗ & ánh sáng',
        imageUrl: IMG.POST_AUTHORITY,
        imagePrompt:
          'Close-up commercial photography of LumiCube walnut LED lid glowing warm 3000K over lush preserved reindeer moss inside black-rimmed glass cube, Midnight Navy wooden base on travertine desk, realistic textures.',
        hook: '"Vì sao 2 hộp đèn rêu nhìn giống nhau trên ảnh nhưng độ bền & độ sang lại chênh nhau gấp 3 lần?"',
        caption:
          'Khác biệt không nằm ở ảnh chụp mà ở từng chi tiết cầm trên tay:\n• Nắp gỗ óc chó thật khoét rãnh LED âm 3000K không lộ dây trắng thô.\n• Kính trắng siêu trong dày 3.0mm mài vát cạnh, viền đen mờ sắc nét.\n• Đế sơn lì Midnight Navy gắn bảng đồng khắc laser tên riêng sắc sảo.\n\nMột món quà giữ được độ tinh tế suốt 3–5 năm trên bàn làm việc.',
        cta: 'Inbox The Daiky Mix để xem ảnh thật từng phiên bản Standard & Pro Edition.',
        hashtags: '#thedaikymix #lumicube #vatlieuthat #decorbanlamviec #quatangcaocap',
      },
      {
        id: 'cp-auth-1-v2',
        label: 'Bản 2 · Soi chi tiết bảng đồng & dây dù',
        imageUrl: IMG.PLAQUE_DETAIL,
        imagePrompt:
          'Overhead detail shot of LumiCube packaging internals: cream tissue paper, brushed brass laser-engraved nameplate, braided USB dimmer cable with leather strap inside Midnight Navy gift box, natural daylight.',
        hook: '"Đừng chỉ nhìn mặt trước — hãy soi tới dây nguồn bọc dù & bảng đồng khắc laser bên trong."',
        caption:
          'Ở The Daiky Mix, trải nghiệm cao cấp bắt đầu từ những thứ nhỏ nhất người khác hay bỏ qua:\n• Dây USB bọc dù đen có đai da bấm nút gọn gàng, tích hợp dimmer chỉnh 3 mức sáng.\n• Bảng tên đồng/acrylic vàng khắc laser sâu, không lem như bút sơn viết tay.\n• Mọi linh kiện đều được kiểm định trước khi xuất xưởng.',
        cta: 'Đặt ngay để được khắc thông điệp riêng miễn phí trên bảng đồng.',
        hashtags: '#thedaikymix #lumicubepro #khactenlaser #quatangtinhte',
      },
      {
        id: 'cp-auth-1-v3',
        label: 'Bản 3 · Góc chụp Studio LumiCube Pro',
        imageUrl: IMG.CUBE_HERO,
        imagePrompt:
          'Hero studio photo of The Daiky Mix LumiCube Pro 12cm Deluxe Preserved Moss Lamp illuminated in warm 3000K light beside walnut grain desk surface, ultra crisp glass reflection, realistic photography.',
        hook: '"Ánh sáng 3000K từ nắp gỗ óc chó — thứ biến góc bàn đơn điệu thành góc nghỉ ngơi mỗi tối."',
        caption:
          'Không dùng đèn pin rời chói mắt, toàn bộ module LED 5V 3W của LumiCube được giấu âm trong rãnh CNC dưới nắp gỗ óc chó. Ánh sáng vàng ấm 3000K hắt đều xuống 3 tầng rêu bảo tồn, giúp mắt thư giãn sau 8 tiếng nhìn màn hình.',
        cta: 'Chọn LumiCube Standard 10cm hoặc Pro 12cm ngay hôm nay.',
        hashtags: '#thedaikymix #lumicube #anhsang3000k #desksetup #denngudep',
      },
    ],
  },
  {
    id: 'cp-auth-2',
    pillar: 'Authority',
    title: 'Rêu bảo tồn Glycerin: Vì sao xanh bền 3–5 năm mà không cần tưới nước?',
    hookFormula: '"Rêu thật 100% nhưng tuyệt đối KHÔNG tưới nước — đây là cách khoa học giữ màu xanh suốt 3–5 năm."',
    channel: 'Facebook / Blog / Instagram Carousel',
    cta: 'Lưu ngay bài viết này để hiểu đúng về rêu bảo tồn trước khi mua tặng.',
    weeklyCadence: 2,
    postImageUrl: IMG.RAW_MOSS,
    imagePrompt:
      'Editorial studio flatlay of natural preserved reindeer moss and pillow moss in multiple forest green shades on rustic oak workbench with brass tweezers and black-framed glass terrarium cube, authentic documentary photography.',
    postCaption:
      'Nhiều khách hỏi The Daiky Mix: "Rêu trong đèn là rêu giả hay rêu thật?". Câu trả lời là RÊU THẬT 100% (Reindeer Moss & Pillow Moss) được xử lý bằng công nghệ thay thế nhựa cây bằng Glycerin sinh học.\n\nNhờ đó rêu giữ được độ mềm xốp tự nhiên, không cần ánh nắng và xanh bền 3–5 năm trong phòng máy lạnh mà hoàn toàn không cần tưới.',
    hashtags: '#thedaikymix #reubaoton #preservedmoss #lumicube #kienthucquatang',
    variants: [
      {
        id: 'cp-auth-2-v1',
        label: 'Bản 1 · Cận cảnh phôi rêu nguyên liệu',
        imageUrl: IMG.RAW_MOSS,
        imagePrompt:
          'Close-up natural daylight shot of bulk preserved reindeer moss and cushion moss sorted by green tones on kraft paper, studio crafting workshop, realistic soft shadows.',
        hook: '"Rêu thật 100% nhưng tuyệt đối KHÔNG tưới nước — bí mật của công nghệ bảo tồn sinh học."',
        caption:
          'Rêu bảo tồn (Preserved Moss) không phải rêu nhựa. Sau khi thu hoạch, rêu tự nhiên được làm sạch và ngâm ủ dung dịch glycerin thực vật để khóa màu và giữ độ đàn hồi.\n• Không cần tưới nước hay phun sương.\n• Không phát sinh côn trùng hay nấm mốc.\n• Bền màu 3–5 năm ở điều kiện phòng trong nhà.',
        cta: 'Nhắn tin cho The Daiky Mix nếu bạn muốn xem bảng màu rêu thực tế.',
        hashtags: '#thedaikymix #reubaoton #lumicube #quatangbenvung',
      },
      {
        id: 'cp-auth-2-v2',
        label: 'Bản 2 · Cận cảnh thảm rêu bên trong kính',
        imageUrl: IMG.CUBE_CLOSEUP,
        imagePrompt:
          'Macro shot through clear 3mm glass showing layered preserved moss, miniature driftwood, river pebbles and matte resin charm under warm 3000K light, crisp focus, no plastic sheen.',
        hook: '"Tặng hoa tươi 3 ngày tàn — tặng khu rừng rêu thu nhỏ, 3 năm sau người nhận vẫn đặt trên bàn."',
        caption:
          'Lý do nhiều khách chuyển từ hoa tươi sang LumiCube của The Daiky Mix: chi phí tương đương một bó hoa đẹp, nhưng chiếc đèn rêu vừa trang trí góc bàn ban ngày, vừa làm đèn ngủ dịu mắt ban đêm suốt nhiều năm.',
        cta: 'Khám phá bộ sưu tập LumiCube Standard & Pro Edition ngay.',
        hashtags: '#thedaikymix #thayhoatuoi #quatangynghia #lumicube',
      },
    ],
  },
  {
    id: 'cp-auth-3',
    pillar: 'Authority',
    title: 'Quy trình đóng gói Bước 1–2: Kiểm tra QC 5 điểm & Lót khay xốp EPE cắt CNC',
    hookFormula: '"Mỗi chiếc LumiCube trước khi rời xưởng The Daiky Mix phải qua 5 bước kiểm định & lót khuôn EPE cắt CNC riêng."',
    channel: 'Facebook / Shopee / Zalo OA',
    cta: 'An tâm đặt hàng đi tỉnh với quy chuẩn chống sốc chuẩn xưởng.',
    weeklyCadence: 1,
    postImageUrl: IMG.STEP_QC,
    imagePrompt:
      'Authentic workshop photography of a craftsperson wearing cotton gloves wiping the 3mm glass cube of a lit LumiCube lamp with a microfiber cloth next to a printed QC checklist clipboard and brass plaque on wooden workbench.',
    postCaption:
      'Bước 1 & 2 trong quy trình đóng gói tại The Daiky Mix:\n1. Kiểm tra sản phẩm (QC): Test sáng LED 3000K 15 phút liên tục, lau sạch bề mặt kính 3mm bằng găng tay cotton, đối soát từng dấu tiếng Việt trên bảng đồng khắc tên.\n2. Đặt vào khay xốp EPE cắt CNC mật độ cao ôm khít 4 mặt bể kính và tách riêng khoang đựng dây USB dimmer.',
    hashtags: '#thedaikymix #quytrinhdonggoi #qcchuanxuong #lumicube #baohanh1doi1',
    variants: [
      {
        id: 'cp-auth-3-v1',
        label: 'Bản 1 · Bước 1: Kiểm tra QC & lau kính',
        imageUrl: IMG.STEP_QC,
        imagePrompt:
          'Workshop artisan wearing beige cotton gloves inspecting illuminated LumiCube moss lamp, wiping glass clean beside QC pass checklist clipboard, authentic natural window lighting.',
        hook: '"Không một hạt bụi, không một lỗi đèn nhỏ — Bước 1 Kiểm tra QC trước khi đóng hộp."',
        caption:
          'Trước khi đóng hộp, mỗi chiếc đèn LumiCube đều trải qua kiểm tra:\n• Độ bám chắc của rêu, gỗ lũa & charm (test nghiêng lắc 45°).\n• Độ sáng & nút dimmer 3 mức trên dây USB.\n• Độ chính xác từng ký tự khắc laser trên bảng đồng.',
        cta: 'Đặt hàng tại The Daiky Mix để nhận sản phẩm đã kiểm định 100%.',
        hashtags: '#thedaikymix #kiemdinhchatluong #lumicube #quatangchuan',
      },
      {
        id: 'cp-auth-3-v2',
        label: 'Bản 2 · Bước 2: Lót khay xốp EPE CNC vào hộp Navy',
        imageUrl: IMG.STEP_EPE,
        imagePrompt:
          'Craftsperson hands gently placing a glass moss cube lamp into a custom CNC-cut charcoal EPE foam tray inside a Midnight Navy rigid gift box stamped with gold THE DAIKY MIX logo, separate foam slot for braided USB cord.',
        hook: '"Khay xốp EPE cắt CNC vừa khít tới từng milimet — khóa chặt khối kính bên trong hộp Navy."',
        caption:
          'Sau khi qua vòng QC, khối LumiCube được đặt gọn vào lòng khay xốp EPE cắt CNC riêng theo đúng kích thước Standard 10cm hoặc Pro 12cm. Dây nguồn USB và phụ kiện nằm ở khoang tách biệt để tuyệt đối không va chạm vào mặt kính khi vận chuyển.',
        cta: 'Xem tiếp các bước đóng gói chuẩn quà tặng của The Daiky Mix.',
        hashtags: '#thedaikymix #epefoam #donggoichongsoc #hopquacaocap',
      },
    ],
  },
  {
    id: 'cp-auth-4',
    pillar: 'Authority',
    title: 'Quy trình đóng gói Bước 3–5: Hộp Navy ép kim → Bộ 2 thiệp → Túi giấy quai ruy băng',
    hookFormula: '"Mua quà tại The Daiky Mix: Bạn không cần tự mua hộp, không cần gói lại, nhận hàng là mang đi tặng ngay."',
    channel: 'Instagram / Facebook / Shopee',
    cta: 'Đặt trước 16h để kịp hoàn thiện trọn bộ hộp túi thiệp giao trong ngày.',
    weeklyCadence: 2,
    postImageUrl: IMG.STEP_CARDS_BAG,
    imagePrompt:
      'Editorial product photo on warm oak table: Midnight Navy rigid gift box with gold foil THE DAIKY MIX logo, hands holding two thick cream textured cards labeled FOR YOU and CARE CARD, beside a luxury cream paper gift bag with woven Midnight Navy ribbon handles.',
    postCaption:
      'Bước 3 → Bước 5 trong quy trình đóng gói quà tặng:\n• Bước 3: Đậy nắp hộp cứng Midnight Navy ép kim vàng ánh kim THE DAIKY MIX.\n• Bước 4: Đặt đủ bộ 2 thiệp (Thiệp viết lời chúc "For You" + Thiệp hướng dẫn "Care Card" có mã QR bảo hành).\n• Bước 5: Xếp ngay ngắn vào túi giấy mỹ thuật kem (hoặc Navy) quai dệt ruy băng chắc chắn.',
    hashtags: '#thedaikymix #fullgiftbox #foruyou #carecard #quatangchinhchu',
    variants: [
      {
        id: 'cp-auth-4-v1',
        label: 'Bản 1 · Bộ 2 Thiệp For You & Care Card + Túi kem',
        imageUrl: IMG.STEP_CARDS_BAG,
        imagePrompt:
          'Hands placing cream textured FOR YOU card and CARE CARD next to Midnight Navy gold-foil box and cream paper gift bag with navy ribbon handles on wooden desk.',
        hook: '"Mở nắp hộp Navy ra là thấy ngay bộ 2 thiệp: 1 thiệp trao lời chúc, 1 Care Card hướng dẫn bảo quản."',
        caption:
          'Mọi món quà từ The Daiky Mix đều kèm sẵn bộ 2 thiệp giấy mỹ thuật 300gsm:\n• Thiệp "For You" để bạn tự tay viết (hoặc nhờ shop viết hộ) lời chúc.\n• Thiệp "Care Card" giải thích cách giữ rêu bền 3–5 năm và quét QR kích hoạt bảo hành 1-1.',
        cta: 'Ghi chú lời chúc ngay khi đặt đơn để shop chuẩn bị trọn bộ giúp bạn.',
        hashtags: '#thedaikymix #carecard #foryoucard #quatangsinhnhat',
      },
      {
        id: 'cp-auth-4-v2',
        label: 'Bản 2 · Cận cảnh túi giấy Kem & Navy ép kim',
        imageUrl: IMG.BAGS_CREAM_NAVY,
        imagePrompt:
          'Studio photo of luxury cream and Midnight Navy textured paper gift bags side by side with woven navy ribbon handles and gold foil THE DAIKY MIX branding, clean neutral studio backdrop.',
        hook: '"Hai phiên bản túi giấy mỹ thuật Kem & Navy quai ruy băng dệt — cầm trên tay đã thấy sự trân trọng."',
        caption:
          'Túi giấy mỹ thuật định lượng 300gsm ép kim logo THE DAIKY MIX, sử dụng quai ruy băng dệt Midnight Navy bản 20mm chịu lực tốt và mềm tay khi xách đi tặng sinh nhật, kỷ niệm hay tri ân đối tác.',
        cta: 'Inbox để chọn phối màu túi Kem hoặc Navy cho đơn hàng của bạn.',
        hashtags: '#thedaikymix #tuigiaymynghe #hopquanavy #quatangcaocap',
      },
      {
        id: 'cp-auth-4-v3',
        label: 'Bản 3 · Trọn bộ Set Standard & Pro Edition',
        imageUrl: IMG.LINEUP,
        imagePrompt:
          'Clean architectural shelf display of The Daiky Mix Standard Edition and Pro Edition Deluxe Preserved Moss Lamp Midnight Navy gift boxes alongside cream and navy ribbon-handle gift bags and glowing moss cube.',
        hook: '"Đồng bộ từ Standard Edition tới Pro Edition — chỉn chu từ hộp Navy tới túi giấy quai ruy băng."',
        caption:
          'Dù bạn chọn phiên bản Standard 10cm hay Pro Edition 12cm, tiêu chuẩn nhận diện hộp cứng Navy + chữ vàng ánh kim + túi giấy quai ruy băng + bộ 2 thiệp vẫn luôn được giữ trọn vẹn.',
        cta: 'So sánh Standard vs Pro Edition và chọn mẫu phù hợp ngân sách.',
        hashtags: '#thedaikymix #standardedition #proedition #lumicube',
      },
    ],
  },
  {
    id: 'cp-auth-5',
    pillar: 'Authority',
    title: 'Quy trình đóng gói Bước 6–9: Thùng carton 5 lớp → Dán nhãn → Giao hàng → Khoảnh khắc mở hộp',
    hookFormula: '"Đặt đồ kính ship từ Nam ra Bắc có sợ vỡ? Xem cách The Daiky Mix bọc 4 lớp trước khi dán tem FRAGILE."',
    channel: 'Facebook / Shopee / CSKH',
    cta: 'Cam kết đổi mới 1-1 miễn phí trong 24h nếu vận chuyển phát sinh nứt vỡ.',
    weeklyCadence: 2,
    postImageUrl: IMG.STEP_CARTON,
    imagePrompt:
      'E-commerce fulfillment packing station: Midnight Navy gold-foil THE DAIKY MIX box wrapped in bubble wrap, secured with 4 white EPE foam corner protectors inside a 5-layer corrugated shipping carton with red FRAGILE sticker and shipping label.',
    postCaption:
      'Bước 6 → Bước 9 hoàn tất hành trình giao hàng nguyên vẹn:\n• Bước 6: Bọc màng xốp nổ quanh hộp Navy, chèn 4 góc xốp EPE trắng vào thùng carton 5 lớp sóng BC.\n• Bước 7: Niêm phong băng keo, dán tem đỏ FRAGILE (Hàng dễ vỡ) & phiếu vận đơn.\n• Bước 8–9: Giao tận tay khách hàng — mở thùng carton ra là hộp quà Navy vẫn phẳng phiu, nguyên vẹn sẵn sàng mang đi tặng.',
    hashtags: '#thedaikymix #chongsoc5lop #giaohangtoanquoc #baohanhvokinh',
    variants: [
      {
        id: 'cp-auth-5-v1',
        label: 'Bản 1 · Đóng thùng 5 lớp + góc xốp + tem Fragile',
        imageUrl: IMG.STEP_CARTON,
        imagePrompt:
          'Packing table showing hands taping a 5-layer corrugated carton containing a bubble-wrapped Midnight Navy THE DAIKY MIX box protected by 4 white foam corners, bright red FRAGILE label on front.',
        hook: '"4 góc xốp trắng + thùng 5 lớp + tem FRAGILE: Giữ hộp quà Navy phẳng đẹp như vừa lấy tại studio."',
        caption:
          'Nhiều shop gửi đồ thủy tinh chỉ bọc 1 lớp xốp hơi mỏng nên hộp quà bên trong bị móp góc. Tại The Daiky Mix, hộp cứng Navy luôn được bọc xốp nổ và kê 4 góc xốp định hình trong thùng carton 5 lớp chịu lực.',
        cta: 'Đặt ship toàn quốc an tâm 100% với chính sách bảo hành vỡ 1-1.',
        hashtags: '#thedaikymix #donggoichuan #thungcarton5lop #shipantoan',
      },
      {
        id: 'cp-auth-5-v2',
        label: 'Bản 2 · Cận cảnh lớp bảo vệ giao vận',
        imageUrl: IMG.SHIPPING,
        imagePrompt:
          'Warehouse packing photo showing bubble-wrapped Midnight Navy gift box, CNC EPE foam insert, and thick shipping carton ready for courier pickup, realistic warm workshop light.',
        hook: '"Tại sao tỷ lệ vỡ khi giao liên tỉnh của LumiCube gần như bằng 0%?"',
        caption:
          'Bí quyết nằm ở cấu trúc bảo vệ kép:\n1. Bên trong hộp Navy: Khay xốp EPE cắt CNC ôm sát bể kính.\n2. Bên ngoài hộp Navy: Màng xốp nổ + 4 góc xốp + thùng carton 5 lớp.\nNếu không may shipper làm vỡ trong quá trình vận chuyển, The Daiky Mix gửi bù bộ mới miễn phí trong 24h.',
        cta: 'Inbox để đặt giao hỏa tốc nội thành hoặc ship nhanh toàn quốc.',
        hashtags: '#thedaikymix #baohanh1doi1 #giaohoatoc #lumicube',
      },
      {
        id: 'cp-auth-5-v3',
        label: 'Bản 3 · Khoảnh khắc khách mở hộp nhận quà',
        imageUrl: IMG.UNBOXING,
        imagePrompt:
          'Warm natural light lifestyle photo of someone opening a crisp Midnight Navy THE DAIKY MIX box revealing the illuminated LumiCube preserved moss lamp inside custom dark EPE foam insert with woven bag beside.',
        hook: '"Khoảnh khắc mở hộp ra: hộp Navy còn nguyên nếp, đèn bật lên sáng ấm ngay giây đầu tiên."',
        caption:
          'Khâu đóng gói kỹ lưỡng không chỉ để chống vỡ — mà để bảo vệ trọn vẹn cảm xúc của người mở hộp. Từ chiếc túi giấy đặt gọn bên ngoài tới khoang xốp CNC bên trong đều chỉnh chu ngay khoảnh khắc mở nắp.',
        cta: 'Trải nghiệm ngay dịch vụ quà tặng trọn gói từ The Daiky Mix.',
        hashtags: '#thedaikymix #unboxing #khoanhkhacmohop #quatangynghia',
      },
    ],
  },
  {
    id: 'cp-auth-6',
    pillar: 'Authority',
    title: 'Hướng dẫn chăm sóc & bảo quản LumiCube bền đẹp 3–5 năm (Care Card Guide)',
    hookFormula: '"3 điều NÊN và 3 điều TUYỆT ĐỐI TRÁNH để chiếc đèn rêu LumiCube luôn xanh mướt 3–5 năm."',
    channel: 'Zalo OA / Facebook / Care Card QR',
    cta: 'Lưu bài viết này hoặc quét mã QR trên Care Card trong hộp để xem hướng dẫn chi tiết.',
    weeklyCadence: 1,
    postImageUrl: IMG.TOTE_CARDS,
    imagePrompt:
      'Clean flatlay on linen wood surface: cream gift bag with navy handles, FOR YOU card and CARE CARD by The Daiky Mix next to glowing moss terrarium cube, soft morning daylight.',
    postCaption:
      'Sở hữu đèn tiểu cảnh rêu bảo tồn LumiCube cực kỳ nhàn — bạn chỉ cần nhớ quy tắc 3 KHÔNG:\n1. KHÔNG tưới nước hoặc xịt ẩm trực tiếp lên rêu.\n2. KHÔNG đặt dưới ánh nắng mặt trời gắt chiếu trực tiếp (tránh bạc màu rêu tự nhiên).\n3. KHÔNG dùng hóa chất tẩy rửa mạnh lên mặt nắp gỗ óc chó.\n\nChỉ cần đặt ở bàn làm việc, kệ sách hoặc đầu giường — bật đèn USB 3000K mỗi tối và lau kính bằng khăn mềm khi cần.',
    hashtags: '#thedaikymix #carecard #cachchamsoc #lumicube #reubaoton',
    variants: [
      {
        id: 'cp-auth-6-v1',
        label: 'Bản 1 · Care Card & Phụ kiện hướng dẫn',
        imageUrl: IMG.TOTE_CARDS,
        imagePrompt:
          'Editorial flatlay of The Daiky Mix Care Card, For You greeting card, cream ribbon-handle tote bag, and glowing LumiCube moss lamp on warm oak desk.',
        hook: '"Mua đèn rêu về có cần tưới nước không? Đọc kỹ 3 quy tắc vàng trên Care Card này nhé!"',
        caption:
          'Rất nhiều bạn quen chăm cây thật nên vô tình xịt nước lên rêu bảo tồn. Thực tế rêu tại The Daiky Mix đã được bảo tồn glycerin nên chỉ cần giữ khô ráo tự nhiên ở nhiệt độ phòng.\n• Độ ẩm phòng lý tưởng: 40–70%.\n• Nguồn điện khuyên dùng: Cổng USB laptop hoặc củ sạc 5V-1A/2A.',
        cta: 'Cần hỗ trợ bảo hành hoặc tư vấn đặt vị trí đèn? Nhắn Zalo OA The Daiky Mix ngay.',
        hashtags: '#thedaikymix #carecard #huongdansudung #lumicube',
      },
      {
        id: 'cp-auth-6-v2',
        label: 'Bản 2 · Đặt bàn làm việc tránh nắng gắt',
        imageUrl: IMG.NIGHT_DESK,
        imagePrompt:
          'Cozy evening study and work desk featuring glowing 3000K LumiCube preserved moss lamp next to notebook and ceramic cup, peaceful warm indoor lighting.',
        hook: '"Đặt đúng chỗ — chiếc đèn rêu nhỏ có thể đồng hành cùng bạn qua nhiều năm làm việc."',
        caption:
          'Góc đặt đẹp và bền màu nhất cho LumiCube:\n• Góc bàn làm việc cạnh laptop.\n• Tab đầu giường dùng làm đèn ngủ ánh sáng vàng 3000K.\n• Kệ sách phòng khách hoặc quầy lễ tân studio.\nTuyệt đối tránh bệ cửa sổ nắng gắt trực tiếp buổi trưa.',
        cta: 'Chọn ngay phiên bản 10cm hoặc 12cm cho góc bàn của bạn.',
        hashtags: '#thedaikymix #gocbanlamviec #denngu3000k #lumicube',
      },
    ],
  },
  {
    id: 'cp-auth-7',
    pillar: 'Authority',
    title: 'So sánh Standard Edition (10cm) vs Pro Edition – Deluxe Preserved Moss Lamp (12cm)',
    hookFormula: '"Nên chọn LumiCube Standard 10cm hay nâng cấp lên Pro Edition 12cm? Xem ngay bảng so sánh thực tế."',
    channel: 'Shopee / Facebook / Tư vấn inbox',
    cta: 'Nhắn chiều ngang bàn làm việc hoặc ngân sách quà tặng để shop gợi ý đúng size.',
    weeklyCadence: 1,
    postImageUrl: IMG.LINEUP,
    imagePrompt:
      'Side-by-side studio comparison of Standard Edition 10cm box and Pro Edition 12cm Deluxe Preserved Moss Lamp box in Midnight Navy with gold foil and cream/navy paper gift bags on limestone shelf.',
    postCaption:
      'Cùng chuẩn nhận diện Midnight Navy nhưng mỗi phiên bản được thiết kế cho một nhu cầu riêng:\n• Standard Edition (10×10×10cm — 339.000đ): Gọn gàng đặt tab đầu giường, bàn học, quà sinh nhật bạn bè/đồng nghiệp.\n• Pro Edition (12×12×12cm — 449.000đ): Thể tích lớn hơn 72%, tạo chiều sâu rừng 3 tầng + Nắp óc chó Dimmer 3 mức sáng + 2 charm + Full Giftbox Deluxe tặng người yêu, sếp, kỷ niệm.',
    hashtags: '#thedaikymix #standardvspro #lumicube #quatangcaocap',
    variants: [
      {
        id: 'cp-auth-7-v1',
        label: 'Bản 1 · Đặt cạnh nhau Standard & Pro',
        imageUrl: IMG.LINEUP,
        imagePrompt:
          'Product lineup comparing The Daiky Mix Standard Edition and Pro Edition boxes with cream and navy ribbon bags and lit preserved moss cube on warm stone counter.',
        hook: '"Thể tích lớn hơn 72% + Dimmer 3 mức sáng — điểm nâng cấp đáng giá của bản Pro Edition 12cm."',
        caption:
          'Nếu bạn mua tặng người thân yêu hoặc tặng sếp/đối tác, Pro Edition 12cm mang lại ấn tượng thị giác rõ rệt nhờ chiều sâu tiểu cảnh 3 tầng rêu – lũa và nút chỉnh sáng dimmer tùy chỉnh theo tâm trạng.',
        cta: 'Inbox để xem video test sáng 3 mức của bản Pro Edition.',
        hashtags: '#thedaikymix #lumicubepro #quatangsep #quatangnguoiyeu',
      },
      {
        id: 'cp-auth-7-v2',
        label: 'Bản 2 · Chi tiết bảng đồng cá nhân hóa',
        imageUrl: IMG.PLAQUES_BRASS,
        imagePrompt:
          'Three luxury laser-engraved metal and gold acrylic nameplates reading THE DAIKY MIX, Happy Birthday, and CELEBRATION 2024 on dark slate stone in warm studio light.',
        hook: '"Cả 2 phiên bản đều được khắc tên bảng đồng / acrylic vàng sắc nét theo yêu cầu riêng."',
        caption:
          'Dù chọn Standard hay Pro Edition, bạn đều được miễn phí 100% dịch vụ khắc laser tên người nhận, ngày kỷ niệm hoặc thông điệp ngắn lên bảng đồng xước/acrylic vàng gắn mặt trước đế Navy.',
        cta: 'Gửi dòng chữ bạn muốn khắc để shop lên demo nhanh trong 5 phút.',
        hashtags: '#thedaikymix #khactenmienphi #bangdongkhaclaser #lumicube',
      },
    ],
  },
  {
    id: 'cp-auth-8',
    pillar: 'Authority',
    title: 'Bảng tên khắc Laser Fiber vs Bút viết tay: Vì sao không bao giờ phai mờ?',
    hookFormula: '"Đừng để lời chúc tặng người thương bị lem mờ sau 2 tuần — đây là công nghệ khắc bảng đồng tại The Daiky Mix."',
    channel: 'Facebook / Instagram / Shopee',
    cta: 'Đặt khắc tên riêng miễn phí cho mọi đơn hàng trong tuần này.',
    weeklyCadence: 1,
    postImageUrl: IMG.PLAQUES_BRASS,
    imagePrompt:
      'Macro studio photo of brushed brass plaques and gold mirror acrylic plaques finely laser-engraved with crisp dark typography on dark slate surface, artisanal craft studio background.',
    postCaption:
      'Thay vì dùng bút sơn trắng viết tay lên mặt kính (dễ bong tróc khi lau chùi hoặc phụ thuộc nét chữ), The Daiky Mix dùng máy khắc Laser Fiber lên thẻ đồng xước 0.8mm và acrylic gương vàng.\n• Nét chữ sâu, rõ từng dấu tiếng Việt.\n• Gắn cố định trong hốc phay CNC trên đế gỗ Midnight Navy.',
    hashtags: '#thedaikymix #khaclaser #quatangcanhanhoa #lumicube',
    variants: [
      {
        id: 'cp-auth-8-v1',
        label: 'Bản 1 · Bộ 3 mẫu bảng tên đồng & acrylic',
        imageUrl: IMG.PLAQUES_BRASS,
        imagePrompt:
          'Close-up photograph of brushed brass and gold acrylic laser-engraved plaques laid out on textured charcoal slate, warm sunlight from studio window.',
        hook: '"Khắc laser sâu 0.2mm lên bảng đồng xước — nét chữ bền theo năm tháng cùng món quà."',
        caption:
          'Bạn có thể tùy chọn:\n• Bảng đồng xước mờ: Hợp phong cách sang trọng, cổ điển, quà tặng sếp/kỷ niệm.\n• Bảng acrylic gương vàng: Nổi bật ánh kim, trẻ trung cho sinh nhật, tốt nghiệp.',
        cta: 'Nhắn nội dung tối đa 45 ký tự để The Daiky Mix khắc miễn phí cho bạn.',
        hashtags: '#thedaikymix #bangtendong #khaclaser #quatangdocdao',
      },
      {
        id: 'cp-auth-8-v2',
        label: 'Bản 2 · Gắn thực tế lên đế Navy & nắp gỗ',
        imageUrl: IMG.WOOD_BASE_LID,
        imagePrompt:
          'Workshop studio layout of Midnight Navy painted wooden base with recessed slot for brass nameplate beside CNC walnut lid with warm LED module.',
        hook: '"Rãnh phay CNC ôm khít bảng đồng ngay mặt trước đế gỗ Midnight Navy."',
        caption:
          'Phần đế gỗ của LumiCube được phay CNC hốc riêng vừa khít kích thước bảng tên, giúp bề mặt liền lạc phẳng mịn chứ không dán nổi thô cứng.',
        cta: 'Xem chi tiết cấu tạo đế gỗ & nắp LED của LumiCube.',
        hashtags: '#thedaikymix #chetaothucong #degonavy #lumicube',
      },
    ],
  },

  // =========================================================================
  // TRỤ CỘT 2: STORYTELLING — CÂU CHUYỆN THƯƠNG HIỆU & CẢM XÚC (8 BÀI)
  // =========================================================================
  {
    id: 'cp-story-1',
    pillar: 'Storytelling',
    title: 'Câu chuyện thương hiệu The Daiky Mix: Nguồn gốc, Triết lý & Vì sao chọn Rêu Bảo Tồn',
    hookFormula: '"Chúng tôi tạo ra The Daiky Mix từ một câu hỏi nhỏ: Làm sao để mang một mảng xanh bình yên vào góc bàn người thành thị bận rộn?"',
    channel: 'Facebook / Instagram / Trang Giới thiệu',
    cta: 'Đọc câu chuyện của The Daiky Mix và tìm góc bình yên cho riêng bạn.',
    weeklyCadence: 2,
    postImageUrl: IMG.ARTISAN_STORY,
    imagePrompt:
      'Authentic documentary photo of a Vietnamese craftsperson in an indigo linen shirt carefully arranging preserved green moss and natural driftwood inside a black-framed glass cube using bamboo tweezers on a warm weathered timber workbench with walnut LED lid beside.',
    postCaption:
      'The Daiky Mix ra đời từ triết lý "A Daily Dose of Calm" — mỗi ngày đều xứng đáng có một khoảnh khắc chậm lại.\n\nGiữa nhịp sống văn phòng 8–10 tiếng trước màn hình, ai cũng muốn có một mảng thiên nhiên nhỏ trên bàn, nhưng lại không có thời gian tưới cây hay sợ cây chết úa. Đó là lý do chúng tôi chọn RÊU BẢO TỒN tự nhiên — giữ nguyên sắc xanh dịu mắt 3–5 năm không cần tưới, kết hợp ánh đèn vàng 3000K ấm áp trong khối lập phương LumiCube.',
    hashtags: '#thedaikymix #cauchuyenthuonghieu #adailydoseofcalm #reubaoton #lumicube',
    variants: [
      {
        id: 'cp-story-1-v1',
        label: 'Bản 1 · Người làm & triết lý mảng xanh không tàn',
        imageUrl: IMG.ARTISAN_STORY,
        imagePrompt:
          'Documentary natural-light portrait of craftsperson hands placing moss and driftwood into black-rimmed glass terrarium cube with wooden tweezers, walnut LED lid resting on worn timber workbench.',
        hook: '"Giữa thành phố bận rộn, không phải ai cũng có thời gian chăm một chậu cây — nhưng ai cũng cần một mảng xanh."',
        caption:
          'Từ sự đồng cảm với những người trẻ làm việc khuya, người sáng lập The Daiky Mix bắt đầu thử nghiệm hàng chục loại rêu và gỗ lũa tự nhiên để tạo nên dòng đèn LumiCube.\n\nMỗi chiếc đèn là sự kết hợp giữa nguồn phôi kính tuyển chọn và bàn tay gia công tỉ mỉ tại Việt Nam — không ồn ào, chỉ nhẹ nhàng thắp sáng một góc bàn bình yên.',
        cta: 'Ghé gian hàng The Daiky Mix để chọn mẫu LumiCube mang dấu ấn của riêng bạn.',
        hashtags: '#thedaikymix #brandstory #nguoithucong #lumicube',
      },
      {
        id: 'cp-story-1-v2',
        label: 'Bản 2 · Vì sao chọn Rêu bảo tồn thay vì hoa tươi hay cây cảnh?',
        imageUrl: IMG.CUBE_HERO,
        imagePrompt:
          'Atmospheric editorial photograph of LumiCube Deluxe Preserved Moss Lamp glowing softly in warm 3000K light beside an open notebook on a calm wooden desk, authentic natural grain.',
        hook: '"Hoa tươi đẹp 3 ngày rồi héo. Cây thật thiếu nắng 2 tuần sẽ úa. Còn rêu bảo tồn ở lại bên bạn 3–5 năm."',
        caption:
          'Triết lý sản phẩm của The Daiky Mix gói gọn trong 3 chữ: Thật – Bền – Tinh tế.\n• Thật: Rêu tự nhiên, gỗ óc chó thật, kính siêu trong.\n• Bền: Xanh 3–5 năm không cần tưới nước.\n• Tinh tế: Gói trọn trong hộp cứng Midnight Navy sẵn sàng trở thành kỷ vật trao tay.',
        cta: 'Chia sẻ bài viết nếu bạn cũng yêu những món quà bền vững theo thời gian.',
        hashtags: '#thedaikymix #trietlythuonghieu #quatangbenvung #reubaoton',
      },
      {
        id: 'cp-story-1-v3',
        label: 'Bản 3 · Hộp quà Navy & lời hứa chỉnh chu',
        imageUrl: IMG.GIFTBOX,
        imagePrompt:
          'Luxury gift presentation of The Daiky Mix Midnight Navy gold-foil box, glowing moss cube lamp, cream ribbon paper bag, and greeting cards in warm natural afternoon sunlight.',
        hook: '"The Daiky Mix không chỉ bán một chiếc đèn ngủ — chúng tôi trao giải pháp tặng quà trọn vẹn."',
        caption:
          'Tên gọi "The Daiky Mix" mang ý nghĩa hòa trộn tinh tế giữa Thiên nhiên (rêu & lũa) + Ánh sáng ấm (gỗ & LED) + Dấu ấn cá nhân (khắc tên riêng). Để bất cứ khi nào bạn muốn nói lời cảm ơn, chúc mừng hay yêu thương, món quà đã sẵn sàng chỉnh chu nhất.',
        cta: 'Inbox The Daiky Mix để được tư vấn mẫu quà tặng phù hợp nhất.',
        hashtags: '#thedaikymix #quatangcaocap #lumicube #giftbox',
      },
    ],
  },
  {
    id: 'cp-story-2',
    pillar: 'Storytelling',
    title: 'Câu chuyện phía sau món quà cá nhân hóa — Khoảnh khắc thấy tên mình trên bảng đồng',
    hookFormula: '"Món quà đáng nhớ nhất không phải món đắt nhất, mà là món khiến người nhận thấy tên mình được trân trọng ngay giây đầu mở hộp."',
    channel: 'Instagram Reels / Facebook',
    cta: 'Nhắn tin để được khắc thông điệp riêng miễn phí tuần này.',
    weeklyCadence: 2,
    postImageUrl: IMG.POST_STORY,
    imagePrompt:
      'Emotional lifestyle photography of hands opening a Midnight Navy THE DAIKY MIX gift box on warm wood desk, revealing LumiCube preserved moss lamp glowing 3000K with personalized engraved brass plaque and cream FOR YOU card.',
    postCaption:
      'Có những món quà dù đắt tiền nhưng vẫn dễ bị quên trong góc tủ. Ngược lại, một chiếc đèn nhỏ có khắc đúng tên người nhận và ngày kỷ niệm trên bảng đồng lại được đặt ngay cạnh giường ngủ suốt nhiều năm.\n\nTừ hộp cứng Midnight Navy, khay xốp cắt CNC ôm khít đến chiếc thiệp "For You" — tất cả đã sẵn sàng để bạn trao gửi trọn vẹn.',
    hashtags: '#quatangsinhnhat #quatangynghia #unboxing #thedaikymix #giftbox',
    variants: [
      {
        id: 'cp-story-2-v1',
        label: 'Bản 1 · Khoảnh khắc mở hộp Midnight Navy',
        imageUrl: IMG.POST_STORY,
        imagePrompt:
          'Warm natural light shot of hands lifting lid of Midnight Navy gift box revealing LumiCube moss lamp, FOR YOU card and woven ribbon cream bag on oak table.',
        hook: '"Khoảnh khắc người nhận mở hộp và đọc dòng chữ khắc riêng trên bảng đồng..."',
        caption:
          'Mỗi đơn hàng tại The Daiky Mix đều có một câu chuyện riêng gửi gắm ở mục Ghi chú: có bạn khắc ngày yêu đầu tiên, có bạn khắc "Chúc mẹ luôn bình an", có nhóm bạn khắc biệt danh thân thương.\n\nTụi mình luôn đọc kỹ từng dòng để căn chỉnh kích thước chữ trên bảng đồng cho cân đối nhất.',
        cta: 'Gửi lời nhắn bạn muốn khắc vào inbox để The Daiky Mix tư vấn bố cục.',
        hashtags: '#thedaikymix #quatangcanhanhoa #khactenrieng #lumicube',
      },
      {
        id: 'cp-story-2-v2',
        label: 'Bản 2 · Cận cảnh bảng đồng khắc tên',
        imageUrl: IMG.PLAQUES_BRASS,
        imagePrompt:
          'Close-up studio photo of custom engraved brass nameplates reading THE DAIKY MIX, Happy Birthday, and CELEBRATION 2024 resting on dark slate stone.',
        hook: '"Chỉ 45 ký tự nhỏ trên bảng đồng — nhưng đủ giữ nguyên kỷ niệm của một ngày đặc biệt."',
        caption:
          'Bạn không cần phải là người giỏi nói lời hoa mỹ. Chỉ cần một tên gọi thân quen và một ngày kỷ niệm đáng nhớ khắc tinh xảo trên nền đồng xước vàng, chiếc LumiCube sẽ thay bạn nhắc nhớ mỗi tối khi bật đèn.',
        cta: 'Miễn phí khắc tên cho toàn bộ đơn Standard & Pro Edition.',
        hashtags: '#thedaikymix #khaclaser #kyniem #quatangnguoiyeu',
      },
    ],
  },
  {
    id: 'cp-story-3',
    pillar: 'Storytelling',
    title: 'Hành trình 1 đơn hàng: Từ đôi tay nghệ nhân lắp rêu đến khi tới tay người nhận',
    hookFormula: '"Một chiếc LumiCube nhỏ bé đi qua 7 công đoạn thủ công trước khi được thắp sáng trên bàn làm việc của bạn."',
    channel: 'Facebook / Instagram / Blog',
    cta: 'Theo dõi hậu trường xưởng nhỏ The Daiky Mix.',
    weeklyCadence: 1,
    postImageUrl: IMG.DRIFTWOOD_STONES,
    imagePrompt:
      'Artisan workshop behind-the-scenes: natural driftwood branches and washed river stones being matched with moss clusters beside black-framed glass cube and walnut wood LED lid.',
    postCaption:
      'Không phải sản phẩm dập khuôn công nghiệp 100%, mỗi chiếc LumiCube được sắp xếp bố cục rêu – lũa – sỏi bằng tay:\n1. Chọn cụm rêu tuần lộc & rêu bướu phối 2 tầng màu.\n2. Gọt tỉa cành lũa linh sam đã sấy khô.\n3. Cố định keo trung tính không mùi & test lắc nghiêng 45°.\n4. Khắc bảng đồng & test burn-in LED 3000K.\n5. Đóng gói 3 lớp chống sốc trong hộp cứng Navy.',
    hashtags: '#thedaikymix #haumai #thucongvietnam #lumicube #craftsmanship',
    variants: [
      {
        id: 'cp-story-3-v1',
        label: 'Bản 1 · Tuyển chọn gỗ lũa & sỏi suối tự nhiên',
        imageUrl: IMG.DRIFTWOOD_STONES,
        imagePrompt:
          'Craftsperson hands arranging green preserved moss and natural driftwood inside glass cube with bamboo tweezers on warm workshop table.',
        hook: '"Không có 2 chiếc LumiCube nào giống hệt nhau 100% — vì từng cành lũa và cụm rêu đều là tự nhiên."',
        caption:
          'Mỗi khúc gỗ lũa linh sam đều có đường vân và dáng uốn riêng. Người thợ phải xoay trở nhiều góc để tìm ra thế đứng hài hòa nhất cùng mảng rêu xanh trước khi cố định vào bể kính.',
        cta: 'Đặt riêng 1 tiểu cảnh độc bản cho góc bàn hoặc làm quà tặng.',
        hashtags: '#thedaikymix #tieucanhthucong #golua #reubaoton',
      },
      {
        id: 'cp-story-3-v2',
        label: 'Bản 2 · Kiểm tra QC & lau kính trước khi đóng hộp',
        imageUrl: IMG.STEP_QC,
        imagePrompt:
          'Quality control inspection in workshop: wiping clear glass of glowing LUMICUBE moss lamp with cotton gloves next to QC checklist.',
        hook: '"20 phút cuối cùng ở xưởng: lau từng góc kính, test đèn liên tục và kiểm tra từng dấu tiếng Việt."',
        caption:
          'Sự chỉn chu ở 20 phút cuối cùng quyết định 80% cảm xúc khi khách hàng mở hộp. Vì vậy tại The Daiky Mix, không có đơn hàng nào được bỏ qua bước kiểm định với găng tay cotton và bảng kiểm tra QC.',
        cta: 'An tâm trải nghiệm chất lượng thủ công chuẩn studio từ The Daiky Mix.',
        hashtags: '#thedaikymix #qcstudio #tinhchinh #lumicube',
      },
    ],
  },
  {
    id: 'cp-story-4',
    pillar: 'Storytelling',
    title: 'Khi người trẻ chọn khởi nghiệp từ một góc bàn & 1 sản phẩm làm thật',
    hookFormula: '"Không cần kho hàng nghìn mét vuông — The Daiky Mix bắt đầu từ mong muốn tạo ra một món quà thật sự có hồn."',
    channel: 'Facebook / Threads / Community',
    cta: 'Cảm ơn những vị khách đầu tiên đã tin tưởng đặt mua và gửi ảnh góc bàn về cho tiệm.',
    weeklyCadence: 1,
    postImageUrl: IMG.NIGHT_DESK,
    imagePrompt:
      'Evening home studio desk with warm 3000K LumiCube moss lamp glowing next to laptop, notebook, and craft tools, calm inspiring atmosphere.',
    postCaption:
      'Thị trường quà tặng online có rất nhiều sản phẩm giá rẻ đại trà dùng vài ngày là hỏng. Tụi mình chọn con đường khó hơn một chút: tự tìm nguồn phôi kính dày 3mm, đặt xưởng mộc Việt Nam phay CNC nắp gỗ óc chó giấu LED, và đầu tư hộp cứng Midnight Navy ép kim chuẩn chỉnh.\n\nCảm ơn từng đơn hàng đã giúp The Daiky Mix giữ vững tiêu chuẩn làm thật ngay từ những ngày đầu.',
    hashtags: '#thedaikymix #khoinghiepthucong #localbrand #lumicube',
    variants: [
      {
        id: 'cp-story-4-v1',
        label: 'Bản 1 · Ánh đèn góc bàn lúc 22h tối',
        imageUrl: IMG.NIGHT_DESK,
        imagePrompt:
          'Warm 3000K illuminated LumiCube preserved moss lamp sitting on wooden work desk beside open planner and ceramic mug at night.',
        hook: '"22h tối, khi góc phòng chỉ còn lại ánh sáng vàng ấm từ chiếc hộp rêu nhỏ..."',
        caption:
          'Mỗi đơn hàng tụi mình đóng đi đều được kiểm tra ánh sáng và đóng gói như chính món quà mình tự mang đi tặng bạn thân. Sự tử tế từ khâu nguyên liệu nhỏ nhất là cách The Daiky Mix đi đường dài.',
        cta: 'Ghé cửa hàng The Daiky Mix để xem các mẫu LumiCube mới nhất.',
        hashtags: '#thedaikymix #deskhealing #vietnamlocalbrand #lumicube',
      },
      {
        id: 'cp-story-4-v2',
        label: 'Bản 2 · Từ linh kiện rời tới thành phẩm hoàn chỉnh',
        imageUrl: IMG.DIY_FLATLAY,
        imagePrompt:
          'Clean overhead flatlay of glass cube, walnut LED lid, preserved moss bags, driftwood, river pebbles, brass tweezers, and resin bear charm on warm wood table.',
        hook: '"Từng gói rêu, cành lũa, nắp gỗ óc chó rời rạc — khi ghép lại đúng tỷ lệ sẽ thành cả một khu rừng."',
        caption:
          'Để tối ưu giá bán chỉ từ 269k–449k mà vẫn giữ vật liệu cao cấp, tụi mình kết hợp trực tiếp phôi kính chọn lọc và gia công gỗ CNC ngay tại Việt Nam.',
        cta: 'Khám phá Bộ Kit DIY hoặc bản lắp sẵn LumiCube Standard / Pro.',
        hashtags: '#thedaikymix #handmadekit #lumicube #quatangynghia',
      },
    ],
  },
  {
    id: 'cp-story-5',
    pillar: 'Storytelling',
    title: 'Khoảnh khắc mở hộp — Trải nghiệm trọn vẹn từ lớp thùng carton 5 lớp tới hộp Navy',
    hookFormula: '"Cảm giác bóc từng lớp đóng gói và mở nắp hộp Midnight Navy — mọi chi tiết đều được sắp đặt để tạo bất ngờ."',
    channel: 'Facebook / Instagram',
    cta: 'Tặng kèm trọn bộ hộp cứng, túi giấy quai ruy băng và 2 thiệp cho mọi đơn LumiCube.',
    weeklyCadence: 1,
    postImageUrl: IMG.UNBOXING,
    imagePrompt:
      'Authentic unboxing scene on warm wooden dining table: Midnight Navy THE DAIKY MIX box open showing LumiCube glowing inside fitted dark EPE foam tray beside cream ribbon-handle gift bag and FOR YOU card.',
    postCaption:
      'Khi tặng một món quà, 50% cảm xúc nằm ở khoảnh khắc mở hộp:\n1. Bóc thùng carton 5 lớp bên ngoài, thấy hộp cứng Midnight Navy ép chữ vàng ánh kim.\n2. Mở nắp hộp, hiện ra tờ giấy lụa kem và chiếc đèn LumiCube nằm êm trong khay xốp CNC.\n3. Đọc tấm thiệp "For You" viết tay và cắm USB bật sáng khu rừng rêu 3000K.',
    hashtags: '#thedaikymix #unboxingexperience #quatangcaocap #midnightnavy',
    variants: [
      {
        id: 'cp-story-5-v1',
        label: 'Bản 1 · Toàn cảnh mở hộp trên bàn gỗ',
        imageUrl: IMG.UNBOXING,
        imagePrompt:
          'Unboxing LumiCube from Midnight Navy box with CNC dark foam tray, cream gift bag and greeting card on sunlit timber desk.',
        hook: '"Một món quà tử tế bắt đầu từ cảm giác hồi hộp khi nhấc nắp hộp cứng Midnight Navy."',
        caption:
          'Không còn cảnh phải chạy đi mua thêm giấy gói hay túi đựng bên ngoài. Tất cả đều nằm gọn trong set quà tặng đồng bộ của The Daiky Mix.',
        cta: 'Đặt ngay để nhận trọn bộ trải nghiệm mở hộp chuẩn studio.',
        hashtags: '#thedaikymix #unboxing #quatangsinhnhat #lumicube',
      },
      {
        id: 'cp-story-5-v2',
        label: 'Bản 2 · Cầm thiệp For You & Care Card',
        imageUrl: IMG.STEP_CARDS_BAG,
        imagePrompt:
          'Hands holding FOR YOU and CARE CARD beside open Midnight Navy box and cream paper gift bag with navy handles.',
        hook: '"Tấm thiệp nhỏ đặt ngay trên lớp giấy lụa — nơi bạn viết những điều bình thường khó nói thành lời."',
        caption:
          'Đôi khi một câu chúc viết tay ngắn gọn trên tấm thiệp giấy mỹ thuật gân kem lại là thứ người nhận giữ lại lâu nhất bên cạnh chiếc đèn ngủ.',
        cta: 'Nhắn lời chúc của bạn khi đặt đơn, shop hỗ trợ viết thiệp nắn nót miễn phí.',
        hashtags: '#thedaikymix #thiepchucmung #quatangtinhte',
      },
    ],
  },
  {
    id: 'cp-story-6',
    pillar: 'Storytelling',
    title: '15 phút cuối tuần tự tay lắp Bộ Kit DIY LumiCube tặng người thương',
    hookFormula: '"Không khéo tay vẫn làm đẹp trong 15 phút: Cùng người thương xếp một khu rừng rêu nhỏ bằng Bộ Kit DIY."',
    channel: 'Facebook / Instagram / TikTok Photo',
    cta: 'Đặt ngay Bộ Kit DIY LumiCube 269k làm hoạt động hẹn hò cuối tuần.',
    weeklyCadence: 1,
    postImageUrl: IMG.DIY_TRAY,
    imagePrompt:
      'Overhead photo of open LumiCube DIY Kit compartment tray showing labeled pouches of preserved moss, river stones, natural driftwood, stainless curved tweezers, neutral glue, and 4-step illustrated instruction sheet.',
    postCaption:
      'Nếu bạn thích tự tay làm một món quà mang dấu ấn riêng mà ngại đi mua lỉnh kỉnh từng món nguyên liệu, Bộ Kit DIY của The Daiky Mix đã chia sẵn từng ngăn:\n• Bể kính 10×10cm + Nắp gỗ LED USB.\n• Rêu bảo tồn nhiều tông xanh + Gỗ lũa + Sỏi suối.\n• Nhíp cong inox, keo trung tính không mờ kính & tờ hướng dẫn 4 bước.',
    hashtags: '#thedaikymix #diykit #quatanghandmade #hendocuoituan #lumicube',
    variants: [
      {
        id: 'cp-story-6-v1',
        label: 'Bản 1 · Khay chia ngăn DIY sẵn sàng',
        imageUrl: IMG.DIY_TRAY,
        imagePrompt:
          'Organized DIY terrarium kit inside kraft compartmentalized box with labeled moss pouches, stones, tweezers, and instruction card.',
        hook: '"Mở khay DIY chia 5 ngăn ra — mọi thứ từ nhíp gắp tới rêu và lũa đã được định lượng sẵn."',
        caption:
          'Chẳng cần kinh nghiệm trồng cây hay dụng cụ phức tạp. Chỉ cần 15 phút cuối tuần, hai bạn có thể cùng nhau xếp sỏi, đặt lũa và bật sáng thành phẩm của riêng mình.',
        cta: 'Chọn phiên bản Kit DIY + Charm Gấu hoặc Mèo ngay hôm nay.',
        hashtags: '#thedaikymix #lumicubediy #quatangcouple #handmade',
      },
      {
        id: 'cp-story-6-v2',
        label: 'Bản 2 · Flatlay đầy đủ linh kiện DIY',
        imageUrl: IMG.DIY_FLATLAY,
        imagePrompt:
          'Flatlay on warm wood table showing all components of LumiCube DIY Kit neatly arranged around the black-rimmed glass cube.',
        hook: '"Món quà 269k nhưng giá trị nằm ở 15 phút bạn tự tay tạo hình từng cụm rêu."',
        caption:
          'Rất nhiều bạn sinh viên và cặp đôi chọn Bộ Kit DIY làm quà kỷ niệm tháng yêu nhau hoặc quà sinh nhật — vừa tiết kiệm chi phí, vừa có câu chuyện tự tay làm để kể.',
        cta: 'Đặt hàng Bộ Kit DIY The Daiky Mix giao nhanh toàn quốc.',
        hashtags: '#thedaikymix #diyterrarium #quatangsinhvien #lumicube',
      },
    ],
  },
  {
    id: 'cp-story-7',
    pillar: 'Storytelling',
    title: 'Quà tặng theo từng đối tượng: Tặng người yêu, tặng bạn thân, tặng sếp hay tự thưởng',
    hookFormula: '"Một khối lập phương ánh sáng ấm — nhưng mang 4 ý nghĩa khác nhau tùy người bạn trao gửi."',
    channel: 'Facebook / Instagram Carousel',
    cta: 'Nhắn đối tượng bạn muốn tặng để The Daiky Mix gợi ý chủ đề charm & lời khắc phù hợp.',
    weeklyCadence: 1,
    postImageUrl: IMG.COUPLE_GIFT,
    imagePrompt:
      'Warm romantic evening lifestyle photograph of a couple exchanging a Midnight Navy rigid gift box revealing an illuminated LumiCube preserved moss terrarium lamp with engraved brass plaque.',
    postCaption:
      'Gợi ý chọn mẫu LumiCube đúng gu người nhận:\n• Tặng Người yêu / Kỷ niệm: Bản Pro 12cm Couple Bear + khắc ngày kỷ niệm.\n• Tặng Bạn thân / Sinh nhật: Bản Standard 10cm Gấu & Bánh kem 3 nến.\n• Tặng Sếp / Đối tác / Tân gia: Tiểu cảnh Lũa Linh Sam & Rêu tối giản sang trọng.\n• Tự thưởng cho bản thân: Bản Desk Healing đặt cạnh laptop mỗi đêm.',
    hashtags: '#thedaikymix #goiyquatang #quatangsinhnhat #quatangsep #lumicube',
    variants: [
      {
        id: 'cp-story-7-v1',
        label: 'Bản 1 · Trao hộp quà Midnight Navy dịp kỷ niệm',
        imageUrl: IMG.COUPLE_GIFT,
        imagePrompt:
          'Warm lifestyle portrait of The Daiky Mix Navy rigid gift box, glowing moss lamp, and cream ribbon paper bag ready for gifting.',
        hook: '"Không lo tặng xong người nhận cất tủ — ai nhận cũng đặt ngay lên bàn làm việc hoặc đầu giường."',
        caption:
          'Điều khó nhất khi chọn quà tặng là tìm thứ vừa đẹp khi mở hộp, vừa hữu dụng mỗi ngày. LumiCube giải quyết trọn vẹn cả hai nhờ công năng đèn ngủ 3000K và mảng xanh không cần chăm.',
        cta: 'Inbox để nhận danh sách 20 mẫu câu chúc khắc bảng đồng hay nhất.',
        hashtags: '#thedaikymix #quatanghuyngia #lumicube #quatangynghia',
      },
      {
        id: 'cp-story-7-v2',
        label: 'Bản 2 · Chi tiết charm sinh nhật & desk healing',
        imageUrl: IMG.RAW_CHARMS,
        imagePrompt:
          'Studio photo of matte-painted miniature resin charms (bear with cake, reading cat, astronaut) beside small driftwood pieces and pebbles on warm stone.',
        hook: '"Tùy chọn charm sơn lì tinh tế: Gấu bánh kem, Mèo đọc sách, Phi hành gia hay chỉ Rêu & Lũa tối giản."',
        caption:
          'The Daiky Mix nói không với tượng nhựa bóng nhẫy rẻ tiền. Toàn bộ charm đều được sơn lì matte để hòa quyện tự nhiên cùng màu rêu và gỗ lũa.',
        cta: 'Chọn chủ đề charm yêu thích ngay tại trang sản phẩm.',
        hashtags: '#thedaikymix #charmresin #desksetup #lumicube',
      },
    ],
  },
  {
    id: 'cp-story-8',
    pillar: 'Storytelling',
    title: 'Khi một món quà trở thành người bạn đồng hành mỗi 22h tối trên góc bàn làm việc',
    hookFormula: '"Tắt đèn trần đi, chỉ bật công tắc Dimmer của LumiCube — bạn sẽ thấy tâm trạng dịu xuống rõ rệt."',
    channel: 'Instagram / Facebook',
    cta: 'Thử thói quen 15 phút đọc sách hoặc uống trà dưới ánh sáng vàng 3000K mỗi tối.',
    weeklyCadence: 1,
    postImageUrl: IMG.WOOD_BASE_LID,
    imagePrompt:
      'Warm evening detail of solid walnut wood LED lid with dimmer switch and Midnight Navy wooden base glowing warmly on wooden table at 10 PM.',
    postCaption:
      'Có những buổi tối đi làm về muộn, mắt mỏi rã rời vì ánh sáng xanh màn hình. Khoảnh khắc tắt hết đèn phòng, chỉ để lại ánh sáng vàng ấm 3000K xuyên qua thảm rêu xanh của LumiCube bên ly trà nóng — đó chính là "liều bình yên mỗi ngày" mà The Daiky Mix muốn gửi tới bạn.',
    hashtags: '#thedaikymix #adailydoseofcalm #chillnight #desksetup #lumicube',
    variants: [
      {
        id: 'cp-story-8-v1',
        label: 'Bản 1 · Nắp gỗ óc chó & Đế Navy phát sáng ấm 3000K',
        imageUrl: IMG.WOOD_BASE_LID,
        imagePrompt:
          'Warm cozy desk setup at 10 PM with glowing LumiCube moss cube lamp beside ceramic tea mug and notebook, soft ambient shadows.',
        hook: '"Tắt bớt ánh sáng trắng công nghiệp, giữ lại một góc rừng nhỏ sáng vàng 3000K."',
        caption:
          'Nhiệt màu 3000K giúp cơ thể thư giãn tự nhiên trước giờ ngủ mà không gây chói mắt như đèn LED trắng thông thường.',
        cta: 'Mang một chiếc LumiCube về góc bàn riêng của bạn hôm nay.',
        hashtags: '#thedaikymix #denngu3000k #goclambiec #lumicube',
      },
      {
        id: 'cp-story-8-v2',
        label: 'Bản 2 · Cận cảnh ánh sáng hắt xuống thảm rêu',
        imageUrl: IMG.CUBE_CLOSEUP,
        imagePrompt:
          'Macro evening shot of warm 3000K light illuminating layered preserved moss and wooden driftwood inside black-rimmed glass cube.',
        hook: '"Nhìn sâu vào khu rừng thu nhỏ 12cm — nơi mọi chi tiết đều tĩnh lặng và ấm áp."',
        caption:
          'Chỉ 12×12cm diện tích mặt bàn, nhưng mang lại một điểm tựa thị giác cực kỳ thư thái mỗi khi bạn ngẩng đầu khỏi màn hình máy tính.',
        cta: 'Xem phiên bản LumiCube Pro Edition 12cm có dimmer chỉnh sáng.',
        hashtags: '#thedaikymix #lumicubepro #mossart #healingdesk',
      },
    ],
  },

  // =========================================================================
  // TRỤ CỘT 3: SOCIAL PROOF — CHỨNG THỰC & UGC THẬT (8 BÀI)
  // =========================================================================
  {
    id: 'cp-ugc-1',
    pillar: 'SocialProof',
    title: 'Tổng hợp ảnh góc bàn thật từ 50+ khách hàng đã nhận LumiCube',
    hookFormula: '"Góc làm việc của khách trước và sau khi đặt thêm điểm nhấn ánh sáng ấm 3000K từ The Daiky Mix."',
    channel: 'Facebook Carousel / Trang sản phẩm / Shopee',
    cta: 'Gửi ảnh góc bàn của bạn cho The Daiky Mix để nhận ngay voucher 15% cho đơn kế tiếp.',
    weeklyCadence: 2,
    postImageUrl: IMG.POST_UGC,
    imagePrompt:
      'Authentic customer desk setup photograph: real apartment wooden desk at dusk with monitor, mechanical keyboard, coffee mug, and glowing The Daiky Mix LumiCube preserved moss lamp.',
    postCaption:
      '22h tối sau một ngày họp căng thẳng — chỉ cần bật công tắc đèn rêu nhỏ trên góc bàn, cả không gian làm việc lập tức dịu lại. Không cần chăm tưới cầu kỳ, chỉ cần một mảng xanh nhỏ tỏa sáng ấm 3000K.\n\nBạn thích bản bàn làm việc tối giản (Rêu & Lũa) hay bản có charm gấu? Bình luận bên dưới nhé!',
    hashtags: '#desksetup #goclamviec #chill #denngudep #thedaikymix',
    variants: [
      {
        id: 'cp-ugc-1-v1',
        label: 'Bản 1 · Góc bàn làm việc buổi tối',
        imageUrl: IMG.POST_UGC,
        imagePrompt:
          'Real customer evening desk setup with illuminated LumiCube moss lamp, tea mug, and notebook, warm natural grain.',
        hook: '"Feedback góc bàn lúc 10 giờ đêm của khách nhà The Daiky Mix: Nhỏ gọn nhưng đổi hẳn mood căn phòng."',
        caption:
          'Hơn 70% khách hàng phản hồi rằng chiếc đèn được bật đều đặn mỗi tối khi làm việc hoặc đọc sách — ánh sáng vàng ấm vừa đủ để không mỏi mắt.',
        cta: 'Chọn phiên bản phù hợp không gian bàn của bạn ngay hôm nay.',
        hashtags: '#thedaikymix #feedbackkhachhang #desksetup #lumicube',
      },
      {
        id: 'cp-ugc-1-v2',
        label: 'Bản 2 · Góc bàn cạnh laptop',
        imageUrl: IMG.NIGHT_DESK,
        imagePrompt:
          'Customer desk setup photo next to open laptop in warm dim room showing LumiCube glowing smoothly without screen glare.',
        hook: '"Đặt ngay cạnh màn hình laptop mà không hề bị chói mắt nhờ LED giấu âm trong nắp gỗ."',
        caption:
          'Nhờ thiết kế rãnh CNC giấu bóng LED sâu 8mm bên trong nắp gỗ óc chó, ánh sáng chỉ rọi thẳng xuống thảm rêu bên trong kính chứ không hắt ngang vào mắt người ngồi làm việc.',
        cta: 'Inbox để xem thêm ảnh thực tế từ khách hàng đã mua.',
        hashtags: '#thedaikymix #khongchoimat #lumicube #goclamviec',
      },
      {
        id: 'cp-ugc-1-v3',
        label: 'Bản 3 · Góc kệ sách & tab đầu giường',
        imageUrl: IMG.CUBE_HERO,
        imagePrompt:
          'Clean sunlit shelf setup featuring LumiCube Pro 12cm preserved moss lamp with engraved brass plaque on wooden base.',
        hook: '"Ban ngày là điểm nhấn decor xanh mướt, ban đêm là đèn ngủ 3000K ấm áp."',
        caption:
          'Ngay cả khi chưa bật đèn vào ban ngày, sắc xanh của rêu tuần lộc kết hợp gỗ óc chó và đế Midnight Navy đã đủ làm góc kệ trở nên nổi bật.',
        cta: 'Đặt ngay bản Standard hoặc Pro Edition giao trong 24h.',
        hashtags: '#thedaikymix #decorphongngu #lumicubepro',
      },
    ],
  },
  {
    id: 'cp-ugc-2',
    pillar: 'SocialProof',
    title: 'Chứng thực giao hàng liên tỉnh nguyên vẹn 100% & Đánh giá 5⭐ chống sốc',
    hookFormula: '"Khách ở Hà Nội, Đà Nẵng, Cần Thơ đặt đồ kính vẫn nhận nguyên vẹn 100% — xem ảnh thực tế khui thùng."',
    channel: 'Shopee / Facebook / Zalo OA',
    cta: 'Đặt ship toàn quốc — bảo hành bể vỡ 1 đổi 1 miễn phí trong 24h.',
    weeklyCadence: 2,
    postImageUrl: IMG.SHIP_PROTECTION,
    imagePrompt:
      'Real warehouse & delivery proof photo showing LumiCube safely seated in CNC EPE foam inside 5-layer carton with fragile seal and intact glass corners.',
    postCaption:
      'Lo ngại lớn nhất khi mua đèn kính online là vỡ góc hoặc xô lệch tiểu cảnh khi vận chuyển. Nhờ khay xốp EPE cắt CNC + 4 góc xốp + thùng carton 5 lớp, các đơn hàng giao từ Bắc vào Nam của The Daiky Mix đều giữ nguyên vẹn cả vỏ hộp quà bên trong.',
    hashtags: '#thedaikymix #giaotoanquoc #review5sao #donggoichongsoc #lumicube',
    variants: [
      {
        id: 'cp-ugc-2-v1',
        label: 'Bản 1 · Khay xốp EPE & Tem Dễ Vỡ',
        imageUrl: IMG.SHIP_PROTECTION,
        imagePrompt:
          'Close-up proof shot of custom black EPE foam protecting glass cube lamp inside shipping box with red FRAGILE label.',
        hook: '"Nhận thùng carton 5 lớp xong mở ra thấy hộp quà Navy còn nguyên góc cạnh — khách chấm ngay 5⭐."',
        caption:
          'Tỷ lệ hài lòng cao nhất từ khách ngoại tỉnh của The Daiky Mix luôn nhắc tới khâu đóng gói: không móp hộp quà, rêu và tượng bên trong giữ nguyên vị trí ban đầu.',
        cta: 'Yên tâm đặt tặng bạn bè ở tỉnh xa — shop hỗ trợ giao tận tay người nhận.',
        hashtags: '#thedaikymix #shipngoaitinh #chongsocchuan',
      },
      {
        id: 'cp-ugc-2-v2',
        label: 'Bản 2 · Đóng thùng gửi hàng đi tỉnh',
        imageUrl: IMG.STEP_CARTON,
        imagePrompt:
          'Fulfillment desk taping 5-layer shipping box with foam corner guards around Midnight Navy THE DAIKY MIX box.',
        hook: '"Mỗi đơn đi tỉnh đều được chèn đủ 4 góc xốp & quấn xốp hơi kín trước khi bàn giao shipper."',
        caption:
          'Dù đơn 1 hộp Standard hay 10 hộp quà doanh nghiệp, quy chuẩn thùng 5 lớp + 4 góc xốp EPE luôn được áp dụng đồng bộ 100%.',
        cta: 'Đặt ngay để nhận cam kết bảo hành vỡ 1 đổi 1.',
        hashtags: '#thedaikymix #baohanh1doi1 #lumicube',
      },
    ],
  },
  {
    id: 'cp-ugc-3',
    pillar: 'SocialProof',
    title: 'Review của người nhận quà sinh nhật khi thấy bảng tên khắc riêng',
    hookFormula: '"Phản hồi thật từ khách mua tặng sinh nhật: Bạn mình bật đèn chụp ảnh khoe ngay trong tối nhận quà."',
    channel: 'Facebook / Instagram Story',
    cta: 'Đặt trước 1–2 ngày để The Daiky Mix khắc tên & chuẩn bị hộp túi trọn gói.',
    weeklyCadence: 1,
    postImageUrl: IMG.BIRTHDAY_REVEAL,
    imagePrompt:
      'Morning desk reveal of a glowing LumiCube preserved moss lamp with engraved Happy Birthday brass plaque next to FOR YOU card and latte mug.',
    postCaption:
      '"Mình mua tặng sinh nhật bạn thân mà mở ra thấy hộp túi, thiệp và bảng đồng khắc tên xịn hơn mong đợi nhiều. Bạn mình đặt luôn ngay đầu giường bật mỗi tối!" — Trích phản hồi khách hàng đặt mẫu LumiCube Pro 12cm.',
    hashtags: '#thedaikymix #feedbacksinhnhat #quatangynghia #lumicubepro',
    variants: [
      {
        id: 'cp-ugc-3-v1',
        label: 'Bản 1 · Quà sinh nhật khắc Happy Birthday trên bàn',
        imageUrl: IMG.BIRTHDAY_REVEAL,
        imagePrompt:
          'Natural sunlit unboxing scene of Midnight Navy THE DAIKY MIX gift box and glowing moss cube lamp beside cream gift bag.',
        hook: '"Không chỉ đẹp trên ảnh — cầm hộp Navy và túi ruy băng trên tay mới thấy độ nặng tay và sang."',
        caption:
          'Hộp cứng carton lạnh 2mm bồi giấy Navy giữ form chắc chắn, khiến người tặng tự tin trao tay ngay cả trong những buổi tiệc sinh nhật trang trọng.',
        cta: 'Nhắn tin để xem mẫu khắc tên sinh nhật được chọn nhiều nhất.',
        hashtags: '#thedaikymix #quasinhnhat #unboxing #lumicube',
      },
      {
        id: 'cp-ugc-3-v2',
        label: 'Bản 2 · Combo quà sinh nhật gấu & bánh kem',
        imageUrl: IMG.POST_OFFER,
        imagePrompt:
          'Birthday gift set photo: LumiCube Pro lamp with miniature bear and birthday cake resin charm inside moss, flanked by Midnight Navy box, cream bag, and FOR YOU card.',
        hook: '"Mẫu Gấu & Bánh Kem 3 Nến khắc tên riêng — Best Seller cho mùa sinh nhật quanh năm."',
        caption:
          'Phối hợp rêu xanh hai tông + tượng gấu ôm bánh sinh nhật sơn lì + bảng đồng khắc "Happy Birthday [Tên]" là công thức quà tặng được khách chọn nhiều nhất tại The Daiky Mix.',
        cta: 'Đặt ngay để kịp giao sinh nhật tuần này.',
        hashtags: '#thedaikymix #quatangsinhnhat #lumicube #gaubanhkem',
      },
    ],
  },
  {
    id: 'cp-ugc-4',
    pillar: 'SocialProof',
    title: 'Feedback cặp đôi & sinh viên tự lắp Bộ Kit DIY LumiCube trong 15 phút',
    hookFormula: '"Lần đầu tự tay làm tiểu cảnh rêu nhưng thành phẩm lung linh không kém bản lắp sẵn!"',
    channel: 'Facebook / TikTok / Shopee',
    cta: 'Đặt ngay Bộ Kit DIY 269k về tự tay decor cuối tuần này.',
    weeklyCadence: 1,
    postImageUrl: IMG.WORKSHOP_DIY,
    imagePrompt:
      'Overhead natural daylight workshop photograph of two sets of DIY preserved moss terrarium lamp kits laid out for a couple activity on warm wood table.',
    postCaption:
      'Nhiều bạn sợ không khéo tay khi mua đồ DIY. Nhưng nhờ khay chia ngăn rõ ràng, keo trung tính dễ thao tác và hướng dẫn 4 bước trực quan, 98% khách hàng mua Bộ Kit DIY tại The Daiky Mix đều hoàn thiện đẹp ngay từ lần đầu tiên.',
    hashtags: '#thedaikymix #diyfeedback #kitdiy #quatanghandmade',
    variants: [
      {
        id: 'cp-ugc-4-v1',
        label: 'Bản 1 · Bộ đôi tự tay lắp DIY cuối tuần',
        imageUrl: IMG.WORKSHOP_DIY,
        imagePrompt:
          'DIY moss lamp kit flatlay with tweezers, moss pouches, pebbles, driftwood, and resin charm.',
        hook: '"Chỉ mất 15 phút xếp rêu, đặt gỗ lũa và tượng gấu — đậy nắp LED là sáng rực rỡ cả góc bàn."',
        caption:
          'Thích hợp cho buổi hẹn hò tự làm quà cho nhau hoặc quà tặng bạn bè dịp sinh nhật với mức giá siêu dễ tiếp cận chỉ 269.000đ.',
        cta: 'Nhấn đặt Bộ Kit DIY LumiCube ngay.',
        hashtags: '#thedaikymix #lumicubediy #quatang269k',
      },
      {
        id: 'cp-ugc-4-v2',
        label: 'Bản 2 · Khay giấy chia ngăn gọn gàng',
        imageUrl: IMG.DIY_TRAY,
        imagePrompt:
          'Close-up of compartmentalized DIY kit tray holding moss, stones, tweezers, and step-by-step guide.',
        hook: '"Mở hộp DIY ra không hề bừa bộn — từng túi rêu, sỏi, lũa đều được chia ngăn sạch sẽ."',
        caption:
          'Khách phản hồi thích nhất điểm này: không cần chuẩn bị thêm bất kỳ dụng cụ nào ở nhà vì nhíp cong, keo và hướng dẫn đều có sẵn trong khay.',
        cta: 'Inbox The Daiky Mix nếu bạn muốn thêm charm đôi cho Bộ Kit DIY.',
        hashtags: '#thedaikymix #diykit #handmade #quatangsinhvien',
      },
    ],
  },
  {
    id: 'cp-ugc-5',
    pillar: 'SocialProof',
    title: 'Nâng cấp từ Standard 10cm lên Pro Edition 12cm: Trải nghiệm thực tế của khách quen',
    hookFormula: '"Mua hộp 10cm về thích quá, tháng sau khách quay lại đặt thêm bản Pro 12cm tặng sinh nhật sếp."',
    channel: 'Facebook / Zalo OA',
    cta: 'Khách cũ quay lại mua bản Pro Edition được ưu đãi riêng & miễn phí khắc bảng đồng.',
    weeklyCadence: 1,
    postImageUrl: IMG.GLASS_SHAPES,
    imagePrompt:
      'Studio comparison of multiple clear glass terrarium shapes alongside Standard 10cm and Pro 12cm Midnight Navy setups.',
    postCaption:
      'Một vòng lặp quen thuộc tại The Daiky Mix: Khách mua thử bản Standard 10cm (339k) cho góc bàn cá nhân → ưng ý chất lượng gỗ óc chó & rêu bảo tồn → quay lại đặt bản Pro Edition 12cm (449k) có Dimmer 3 mức sáng để làm quà tặng sếp, người yêu hoặc tân gia.',
    hashtags: '#thedaikymix #khachquenquaylai #lumicubepro #nangcappro',
    variants: [
      {
        id: 'cp-ugc-5-v1',
        label: 'Bản 1 · So sánh form phôi kính 10cm & 12cm',
        imageUrl: IMG.GLASS_SHAPES,
        imagePrompt:
          'Standard Edition and Pro Edition LumiCube boxes displayed side by side with paper bags and illuminated cube.',
        hook: '"Khách cũ chia sẻ: Bản 10cm đặt bàn rất gọn, nhưng lên Pro 12cm nhìn khối rêu 3 tầng đã mắt hơn hẳn."',
        caption:
          'Sự chênh lệch giữa 10cm và 12cm không chỉ là 2cm cạnh kính — thể tích không gian bên trong tăng tới 72%, đủ chỗ cho 2 charm và bố cục tiểu cảnh có chiều sâu.',
        cta: 'Inbox mã đơn cũ của bạn để nhận ưu đãi nâng cấp lên Pro Edition.',
        hashtags: '#thedaikymix #standardtopro #lumicubepro',
      },
      {
        id: 'cp-ugc-5-v2',
        label: 'Bản 2 · Cận cảnh hoàn thiện bản Pro 12cm',
        imageUrl: IMG.CUBE_HERO,
        imagePrompt:
          'Hero shot of illuminated LumiCube Pro 12cm Deluxe Preserved Moss Lamp on wooden desk.',
        hook: '"Nút Dimmer chỉnh 3 mức sáng trên bản Pro — lý do khiến khách cũ mua thêm lần 2."',
        caption:
          'Mức sáng 100% khi làm việc, 60% khi đọc sách và 30% dịu nhẹ khi ngủ — nút dimmer trên dây USB giúp bản Pro linh hoạt cho mọi khung giờ trong ngày.',
        cta: 'Nâng cấp trải nghiệm ánh sáng với LumiCube Pro Edition.',
        hashtags: '#thedaikymix #dimmer3muc #lumicubepro',
      },
    ],
  },
  {
    id: 'cp-ugc-6',
    pillar: 'SocialProof',
    title: 'Dự án Quà tặng Doanh nghiệp (B2B): 30+ hộp LumiCube khắc logo & tên nhân sự',
    hookFormula: '"Khi HR chọn quà cho 30 nhân sự: Yêu cầu đẹp đồng đều, khắc tên từng người và giao đúng hẹn."',
    channel: 'Facebook / LinkedIn / Zalo B2B',
    cta: 'Nhắn số lượng dự kiến để The Daiky Mix gửi bảng chiết khấu doanh nghiệp & mẫu thử.',
    weeklyCadence: 1,
    postImageUrl: IMG.GIFTBOX,
    imagePrompt:
      'Corporate gifting setup showing multiple Midnight Navy THE DAIKY MIX boxes, cream paper gift bags, and illuminated LumiCube moss lamps ready for event delivery.',
    postCaption:
      'Vì sao các team HR & Agency chọn LumiCube của The Daiky Mix cho dịp sinh nhật nhân sự, onboarding hoặc tri ân khách hàng?\n• Hộp Navy + Túi giấy quai ruy băng sang trọng đồng bộ.\n• Khắc được cả Logo công ty lẫn tên riêng từng người nhận trên bảng đồng.\n• Không sợ héo hỏng nếu sự kiện dời lịch.',
    hashtags: '#thedaikymix #quatangdoanhnghiep #corporategifting #b2bgift #lumicube',
    variants: [
      {
        id: 'cp-ugc-6-v1',
        label: 'Bản 1 · Bộ hộp quà Navy chuẩn doanh nghiệp',
        imageUrl: IMG.GIFTBOX,
        imagePrompt:
          'Luxury corporate gift presentation featuring Midnight Navy gold-foil box, cream ribbon bag, and lit LumiCube.',
        hook: '"Thay vì bình giữ nhiệt hay sổ tay quen thuộc — một chiếc đèn rêu khắc tên riêng khiến nhân sự nhớ mãi."',
        caption:
          'Hỗ trợ đơn doanh nghiệp từ 10 – 200 bộ với tiến độ khắc bảng đồng và đóng gói 3–5 ngày làm việc, kèm hóa đơn chứng từ đầy đủ.',
        cta: 'Liên hệ Zalo B2B The Daiky Mix để nhận báo giá bậc số lượng.',
        hashtags: '#thedaikymix #quatangnhanvien #hrgifting',
      },
      {
        id: 'cp-ugc-6-v2',
        label: 'Bản 2 · Quy trình kiểm tra đồng loạt đơn B2B',
        imageUrl: IMG.STEP_QC,
        imagePrompt:
          'Craftsperson inspecting LumiCube lamps with QC checklist and stacked shipping cartons in studio workshop.',
        hook: '"Mỗi lô hàng B2B đều được test sáng đồng loạt và kiểm soát danh sách tên khắc từng hộp."',
        caption:
          'Cam kết 0% nhầm tên giữa các nhân sự nhờ quy trình đối soát mã đơn + bảng đồng laser trước khi đóng thùng carton 5 lớp.',
        cta: 'Đặt mẫu thử B2B ngay hôm nay.',
        hashtags: '#thedaikymix #b2b #kiemdinhchatluong',
      },
    ],
  },
  {
    id: 'cp-ugc-7',
    pillar: 'SocialProof',
    title: '5 câu hỏi khách hàng hỏi nhiều nhất trước khi đặt LumiCube (FAQ Chứng thực)',
    hookFormula: '"Có cần cắm điện suốt không? Rêu có bị mốc không? Khắc tên mất bao lâu? Giải đáp trọn bộ từ 100+ đơn hàng."',
    channel: 'Facebook / Shopee Mô tả / Zalo OA',
    cta: 'Còn câu hỏi nào khác? Bình luận hoặc nhắn tin để được giải đáp trong 2 phút.',
    weeklyCadence: 1,
    postImageUrl: IMG.CUBE_CLOSEUP,
    imagePrompt:
      'Crisp detail shot of illuminated LumiCube preserved moss cube showing 3mm black-framed glass, walnut top, and brass plaque on Midnight Navy base.',
    postCaption:
      'Tổng hợp 5 thắc mắc phổ biến nhất:\n1. Rêu có cần tưới không? -> KHÔNG, rêu bảo tồn glycerin xanh 3–5 năm.\n2. Đèn dùng pin hay dây? -> Dây USB 5V bọc dù dài 1.5m cắm laptop/củ sạc điện thoại/sạc dự phòng cực bền.\n3. Khắc tên mất bao lâu? -> Khắc laser trong ngày, miễn phí 100%.\n4. Đi tỉnh có vỡ không? -> Khay xốp CNC + thùng 5 lớp, vỡ đổi mới 1-1.\n5. Có hộp túi sẵn không? -> Có đủ hộp cứng Navy, túi giấy quai ruy băng & 2 thiệp.',
    hashtags: '#thedaikymix #faq #lumicube #giaidapthacmac',
    variants: [
      {
        id: 'cp-ugc-7-v1',
        label: 'Bản 1 · Cận cảnh cấu tạo giải đáp thắc mắc',
        imageUrl: IMG.CUBE_CLOSEUP,
        imagePrompt:
          'Detailed studio photo of LumiCube glass cube, walnut wood LED lid, and engraved brass nameplate.',
        hook: '"Đọc 30 giây là nắm trọn 5 thông số quan trọng nhất trước khi đặt LumiCube làm quà tặng."',
        caption:
          'Minh bạch từng thông số nguồn điện USB, độ bền rêu và chính sách bảo hành giúp bạn chốt quà tặng nhanh gọn không cần đắn đo.',
        cta: 'Inbox để đặt đơn ngay hôm nay.',
        hashtags: '#thedaikymix #thongsolumicube #quatangtinhte',
      },
      {
        id: 'cp-ugc-7-v2',
        label: 'Bản 2 · Trọn bộ phụ kiện & thiệp đi kèm',
        imageUrl: IMG.TOTE_CARDS,
        imagePrompt:
          'Full presentation of cream gift bag, FOR YOU & CARE CARD, and lit moss cube lamp.',
        hook: '"Mọi đơn đều có sẵn hộp cứng Navy + túi giấy + 2 thiệp — không phát sinh thêm chi phí gói quà."',
        caption:
          'Giá niêm yết đã bao gồm trọn bộ hộp túi quà tặng & khắc bảng đồng theo yêu cầu.',
        cta: 'Đặt ngay để kịp giao trong tuần này.',
        hashtags: '#thedaikymix #fullbox #mienphikhacten',
      },
    ],
  },
  {
    id: 'cp-ugc-8',
    pillar: 'SocialProof',
    title: 'Quà tặng Thầy Cô 20/11, Tân Gia & Mẹ: Ánh sáng ấm dịu mắt cho góc đọc sách',
    hookFormula: '"Không chỉ giới trẻ — bố mẹ và thầy cô rất thích đặt chiếc đèn rêu ánh sáng vàng ấm này trên bàn đọc sách."',
    channel: 'Facebook / Zalo OA',
    cta: 'Khắc lời tri ân trang trọng lên bảng đồng dành tặng Thầy Cô hoặc Bố Mẹ.',
    weeklyCadence: 1,
    postImageUrl: IMG.WOOD_SHAPES,
    imagePrompt:
      'Refined solid walnut wood bases and sculpted shapes paired with calm moss terrarium centerpiece for executive or parent reading desk.',
    postCaption:
      'Rất nhiều khách hàng của The Daiky Mix chọn mẫu Tiểu cảnh Lũa Linh Sam & Rêu Bướu (không gắn charm hoạt hình) để tặng Thầy Cô ngày 20/11, tặng Mẹ dịp 08/03 – 20/10 hoặc làm quà Tân gia.\n\nVẻ mộc mạc của gỗ óc chó, lũa tự nhiên và ánh sáng vàng ấm phù hợp với mọi lứa tuổi.',
    hashtags: '#thedaikymix #quatangthayco #quatangme #quatangia #lumicube',
    variants: [
      {
        id: 'cp-ugc-8-v1',
        label: 'Bản 1 · Đế & Nắp gỗ tinh giản tặng Thầy Cô & Bố Mẹ',
        imageUrl: IMG.WOOD_SHAPES,
        imagePrompt:
          'Refined natural moss and driftwood LumiCube lamp glowing softly on stone shelf.',
        hook: '"Phong cách Zen mộc mạc từ gỗ lũa & rêu xanh — món quà tri ân tinh tế dành cho Thầy Cô & Bố Mẹ."',
        caption:
          'Không phô trương nhưng rất bền bỉ và hữu dụng: đặt trên bàn soạn giáo án hoặc kệ phòng khách đều sang trọng.',
        cta: 'Nhắn The Daiky Mix gợi ý lời chúc tri ân khắc lên bảng đồng.',
        hashtags: '#thedaikymix #quatangtrian #lumicubezen',
      },
      {
        id: 'cp-ugc-8-v2',
        label: 'Bản 2 · Đóng hộp sang trọng sẵn sàng biếu tặng',
        imageUrl: IMG.STEP_CARDS_BAG,
        imagePrompt:
          'Midnight Navy box with gold logo, cream ribbon paper bag, FOR YOU & CARE CARD ready for respectful gifting.',
        hook: '"Hộp Navy ép kim kết hợp túi giấy kem quai ruy băng — trang trọng khi mang đi biếu tặng."',
        caption:
          'Tone màu xanh Midnight Navy & vàng Champagne mang lại cảm giác lịch sự, chững chạc khi tặng người lớn tuổi hoặc đối tác.',
        cta: 'Đặt trước dịp lễ để được ưu tiên khắc tên sớm.',
        hashtags: '#thedaikymix #hopquatang #quabieu',
      },
    ],
  },

  // =========================================================================
  // TRỤ CỘT 4: DIRECT OFFER — ƯU ĐÃI, CHUYỂN ĐỔI & NÂNG CẤP (8 BÀI)
  // =========================================================================
  {
    id: 'cp-offer-1',
    pillar: 'DirectOffer',
    title: 'Full Set Quà Sinh Nhật LumiCube Pro Edition (12cm) — Đặt trước 16h giao ngay trong ngày',
    hookFormula: '"Đặt trước 16h — hoàn thiện khắc tên bảng đồng và đóng gói quà chống sốc giao ngay trong ngày."',
    channel: 'Retargeting Ads / Zalo OA / Shopee',
    cta: 'Đặt ngay để giữ suất khắc tên miễn phí trong ngày hôm nay.',
    weeklyCadence: 2,
    postImageUrl: IMG.POST_OFFER,
    imagePrompt:
      'Commercial gift-set flatlay of The Daiky Mix LumiCube Pro 12cm Deluxe Preserved Moss Lamp (bear & birthday cake scene), Midnight Navy gold-foil rigid box, cream ribbon gift bag, FOR YOU and CARE CARD on clean light background.',
    postCaption:
      'TRỌN BỘ QUÀ TẶNG SINH NHẬT LUMICUBE PRO EDITION (449.000đ) — MUA VỀ TẶNG NGAY KHÔNG CẦN GÓI LẠI:\n• Đèn tiểu cảnh rêu LumiCube 12cm + Dimmer chỉnh 3 mức sáng.\n• Miễn phí khắc bảng đồng tên người nhận & ngày kỷ niệm.\n• Tặng kèm Hộp cứng Navy ép kim + Túi kem quai ruy băng + Bộ 2 Thiệp.\n• Bảo hành LED 12 tháng & Đổi mới 1-1 nếu vỡ kính khi vận chuyển.',
    hashtags: '#quasinhnhat #setquatang #thedaikymix #baohanh1doi1 #lumicubepro',
    variants: [
      {
        id: 'cp-offer-1-v1',
        label: 'Bản 1 · Flatlay Full Set Sinh Nhật Pro',
        imageUrl: IMG.POST_OFFER,
        imagePrompt:
          'Studio flatlay of LumiCube Pro 12cm birthday edition with Midnight Navy box, cream paper bag, and two cards.',
        hook: '"449.000đ cho trọn bộ quà sinh nhật Pro 12cm — khắc tên riêng 0đ & giao hỏa tốc trong ngày."',
        caption:
          'Không phát sinh phí hộp quà, không phụ thu khắc tên. Chỉ cần gửi tên người nhận, The Daiky Mix lo trọn gói từ A–Z.',
        cta: 'Inbox hoặc đặt trực tiếp tại Storefront The Daiky Mix.',
        hashtags: '#thedaikymix #lumicubepro #quasinhnhat #giaohoatoc',
      },
      {
        id: 'cp-offer-1-v2',
        label: 'Bản 2 · Hộp Navy & Túi kem sẵn sàng trao tay',
        imageUrl: IMG.GIFTBOX,
        imagePrompt:
          'LumiCube Pro 12cm glowing beside Midnight Navy gift box and cream ribbon bag in studio light.',
        hook: '"Mua quà phút chót vẫn kịp chỉn chu: Đặt trước 16h để kịp giao tiệc tối nay."',
        caption:
          'Xưởng luôn dựng sẵn 80% phôi rêu nền để chỉ cần thêm 15 phút gắn charm và khắc bảng đồng theo yêu cầu riêng của bạn.',
        cta: 'Nhắn tin ngay để kiểm tra khung giờ giao hỏa tốc nội thành.',
        hashtags: '#thedaikymix #giaotrongngay #quatangcaocap',
      },
    ],
  },
  {
    id: 'cp-offer-2',
    pillar: 'DirectOffer',
    title: 'LumiCube Standard Edition (10cm) — Món quà tinh tế chỉ 339.000đ dùng mỗi ngày',
    hookFormula: '"Dưới 350k chọn quà gì vừa sang, vừa khắc tên riêng, lại bền suốt 3–5 năm? Chọn ngay LumiCube Standard 10cm."',
    channel: 'TikTok Shop / Shopee / Facebook Ads',
    cta: 'Đặt bản Standard Edition 10cm ngay với giá ưu đãi tận xưởng 339.000đ.',
    weeklyCadence: 2,
    postImageUrl: IMG.EXPRESS_DELIVERY,
    imagePrompt:
      'Studio express dispatch photo of Midnight Navy rigid box tied with satin ribbon beside cream tote bag and hang tag ready for fast city delivery.',
    postCaption:
      'LumiCube Standard Edition (10×10×10cm) — Sản phẩm chủ lực giúp bạn trao món quà chuẩn studio với ngân sách hợp lý chỉ 339.000đ:\n• Đầy đủ nắp gỗ óc chó LED âm 3000K + dây USB.\n• Rêu thật bảo tồn 3–5 năm không cần tưới.\n• Tặng kèm khắc bảng đồng + Hộp cứng Navy + Túi giấy quai ruy băng + 2 Thiệp.',
    hashtags: '#thedaikymix #lumicubestandard #quatangduoi350k #decorbanlamviec',
    variants: [
      {
        id: 'cp-offer-2-v1',
        label: 'Bản 1 · Giao hỏa tốc 2h kèm đầy đủ hộp túi Standard',
        imageUrl: IMG.EXPRESS_DELIVERY,
        imagePrompt:
          'Close-up product photo of 10cm LumiCube Standard moss lamp with walnut wood top and engraved nameplate.',
        hook: '"Giá tốt hơn thị trường tới 35% nhưng vẫn giữ nguyên nắp gỗ óc chó LED âm & hộp quà Navy."',
        caption:
          'Nhờ tối ưu trực tiếp từ nguồn phôi và xưởng gỗ CNC Việt Nam, bản Standard 10cm giữ trọn vẹn trải nghiệm cao cấp ở mức giá 339.000đ.',
        cta: 'Chọn chủ đề Gấu Sinh Nhật, Phi Hành Gia hoặc Rêu Lũa ngay.',
        hashtags: '#thedaikymix #standard10cm #quatang339k',
      },
      {
        id: 'cp-offer-2-v2',
        label: 'Bản 2 · Đặt trên bàn làm việc ban đêm',
        imageUrl: IMG.NIGHT_DESK,
        imagePrompt:
          'Standard 10cm LumiCube glowing warmly next to laptop on evening study desk.',
        hook: '"Gọn vừa vặn 10×10cm cho mọi bàn học, bàn làm việc hay tab đầu giường nhỏ."',
        caption:
          'Kích thước 10×10×10cm giúp chiếc đèn dễ dàng hòa vào mọi không gian mà không chiếm diện tích làm việc.',
        cta: 'Đặt ngay LumiCube Standard Edition tại cửa hàng chính hãng.',
        hashtags: '#thedaikymix #denngunhogon #lumicube',
      },
    ],
  },
  {
    id: 'cp-offer-3',
    pillar: 'DirectOffer',
    title: 'Bộ Kit Tự Làm LumiCube DIY (269.000đ) — Quà Handmade trọn gói 15 phút',
    hookFormula: '"Chỉ 269.000đ có ngay trọn bộ tự làm đèn ngủ tiểu cảnh rêu: Đủ bể kính, nắp LED gỗ, rêu, lũa, charm và nhíp."',
    channel: 'Shopee / TikTok Shop / Facebook',
    cta: 'Đặt Bộ Kit DIY LumiCube ngay hôm nay để nhận kèm 2 thiệp & túi quà.',
    weeklyCadence: 1,
    postImageUrl: IMG.DIY_FLATLAY,
    imagePrompt:
      'Clean studio flatlay of complete LumiCube DIY Kit 269k: glass cube, walnut LED lid, moss pouches, driftwood, river stones, tweezers, neutral glue, and resin charm.',
    postCaption:
      'BỘ KIT TỰ LÀM LUMICUBE DIY (269.000đ) — MÓN QUÀ TỰ TAY LÀM Ý NGHĨA NHẤT:\n• Bể kính 10×10cm viền đen + Nắp gỗ óc chó LED USB.\n• Rêu tuần lộc & rêu bướu bảo tồn + Gỗ lũa + Sỏi suối.\n• 1 Charm resin tự chọn (Gấu hoặc Mèo) + Nhíp cong inox + Keo trung tính + Hướng dẫn 4 bước.',
    hashtags: '#thedaikymix #lumicubediy #kitdiy #quatang269k #handmade',
    variants: [
      {
        id: 'cp-offer-3-v1',
        label: 'Bản 1 · Flatlay trọn bộ Kit DIY',
        imageUrl: IMG.DIY_FLATLAY,
        imagePrompt:
          'Overhead studio photo of all LumiCube DIY Kit materials neatly laid out on oak surface.',
        hook: '"Không cần đi mua lẻ từng thứ — 1 hộp Kit DIY 269k đủ 100% vật tư làm ra chiếc đèn thật."',
        caption:
          'Phù hợp cho học sinh, sinh viên, cặp đôi thích tự tay chuẩn bị quà tặng hoặc hoạt động thư giãn cuối tuần.',
        cta: 'Chọn charm Gấu hoặc Mèo và đặt hàng ngay.',
        hashtags: '#thedaikymix #diyterrarium #quatanghandmade',
      },
      {
        id: 'cp-offer-3-v2',
        label: 'Bản 2 · Khay chia ngăn DIY gọn đẹp',
        imageUrl: IMG.DIY_TRAY,
        imagePrompt:
          'DIY Kit packed cleanly in 5-compartment kraft inner tray with labeled moss and stone packets.',
        hook: '"Đóng khay chia 5 ngăn sạch sẽ — mua làm quà tặng trực tiếp cho người thích tự decor cũng rất xịn."',
        caption:
          'Bạn có thể tự lắp xong rồi tặng, hoặc tặng nguyên bộ Kit DIY để người nhận tự trải nghiệm niềm vui sáng tạo.',
        cta: 'Đặt ngay Bộ Kit DIY The Daiky Mix giao toàn quốc.',
        hashtags: '#thedaikymix #diykit #quatangsinhvien',
      },
    ],
  },
  {
    id: 'cp-offer-4',
    pillar: 'DirectOffer',
    title: 'Ưu đãi Nâng cấp Standard → Pro Edition: Khối 12cm Deluxe & Dimmer 3 mức sáng',
    hookFormula: '"Chỉ thêm 110k từ bản Standard để nhận khối kính lớn hơn 72%, Dimmer 3 mức sáng & Fullbox Pro Edition."',
    channel: 'Upsell Giỏ hàng / Zalo OA Khách cũ',
    cta: 'Nhắn "NANG CAP PRO" để nhận ưu đãi riêng khi lên đời Pro Edition Deluxe.',
    weeklyCadence: 1,
    postImageUrl: IMG.CUBE_HERO,
    imagePrompt:
      'Premium studio photograph of LumiCube Pro Edition 12cm Deluxe Preserved Moss Lamp glowing brightly on desk, showcasing deep 3-layer moss forest and walnut dimmer lid.',
    postCaption:
      'Đừng bỏ lỡ 3 nâng cấp lớn khi chọn Pro Edition (12×12×12cm) thay vì Standard (10cm):\n1. Diện tích tiểu cảnh 3 tầng sâu rộng hơn 72% — phối được 2 charm & cành lũa lớn.\n2. Công tắc Dimmer chỉnh 3 mức sáng tiện lợi cả khi làm việc lẫn khi ngủ.\n3. Hộp cứng Midnight Navy bản Deluxe + Túi giấy cỡ lớn sang trọng hơn hẳn.',
    hashtags: '#thedaikymix #nangcappro #lumicubepro #deluxemosslamp',
    variants: [
      {
        id: 'cp-offer-4-v1',
        label: 'Bản 1 · LumiCube Pro Edition 12cm Deluxe',
        imageUrl: IMG.CUBE_HERO,
        imagePrompt:
          'Close-up hero view of 12cm LumiCube Pro Deluxe Preserved Moss Lamp illuminated in warm 3000K light.',
        hook: '"Chênh nhau chỉ 110k nhưng hiệu ứng ánh sáng và độ hoành tráng khi mở hộp khác biệt hoàn toàn."',
        caption:
          'Dành cho khách hàng muốn món quà tạo ấn tượng "wow" ngay khoảnh khắc mở nắp hộp Midnight Navy.',
        cta: 'Chọn nâng cấp lên Pro Edition ngay trong giỏ hàng.',
        hashtags: '#thedaikymix #proedition #quatangcaocap',
      },
      {
        id: 'cp-offer-4-v2',
        label: 'Bản 2 · Đặt cạnh hộp & túi Pro vs Standard',
        imageUrl: IMG.LINEUP,
        imagePrompt:
          'Side-by-side comparison of Standard Edition and Pro Edition boxes and bags from The Daiky Mix.',
        hook: '"Khách cũ từng mua Standard 10cm? Nhận ngay mã ưu đãi 15% khi đặt thêm bản Pro Edition 12cm."',
        caption:
          'Dùng bản 10cm ở văn phòng và bản 12cm Pro ở phòng ngủ hoặc làm quà tặng cho người đặc biệt.',
        cta: 'Inbox SĐT đơn cũ cho Zalo OA The Daiky Mix để lấy mã nâng cấp.',
        hashtags: '#thedaikymix #khachthanthiet #lumicubepro',
      },
    ],
  },
  {
    id: 'cp-offer-5',
    pillar: 'DirectOffer',
    title: 'Quà tặng Dịp Lễ & Kỷ niệm (Valentine, 08/03, 20/10, 20/11, Noel) — Giữ suất khắc tên sớm',
    hookFormula: '"Mùa lễ sắp tới đừng đợi sát ngày mới tìm quà — đặt trước tại The Daiky Mix để giữ suất khắc bảng đồng miễn phí."',
    channel: 'Facebook Ads / Zalo OA / Storefront',
    cta: 'Đặt trước ngay hôm nay và hẹn ngày giao chuẩn xác theo lịch tặng quà của bạn.',
    weeklyCadence: 1,
    postImageUrl: IMG.TOTE_CARTON,
    imagePrompt:
      'Complete seasonal gift packaging station with cream woven-handle tote bag, greeting cards, and 5-layer carton ready for holiday orders.',
    postCaption:
      'Vào các cao điểm lễ (Valentine, 08/03, 20/10, 20/11, Noel), xưởng khắc laser và đóng gói luôn quá tải trước ngày lễ 3–5 ngày.\n\nĐặt sớm tại The Daiky Mix để được:\n• Tùy chọn mẫu charm & dáng lũa đẹp nhất.\n• Khắc bảng đồng riêng miễn phí không giới hạn phong cách.\n• Hỗ trợ giữ đơn và giao đúng ngày bạn cần.',
    hashtags: '#thedaikymix #quatangdiple #quatang2010 #quatangnoel #lumicube',
    variants: [
      {
        id: 'cp-offer-5-v1',
        label: 'Bản 1 · Trọn bộ túi quà Kem, Thiệp & Thùng giao dịp lễ',
        imageUrl: IMG.TOTE_CARTON,
        imagePrompt:
          'Midnight Navy gift box, glowing moss lamp, cream bag and greeting card ready for seasonal occasion.',
        hook: '"Đặt trước lịch tặng quà — The Daiky Mix giữ suất khắc tên & hẹn giao đúng ngày bạn muốn."',
        caption:
          'Dù là quà 08/03, 20/10 cho mẹ/vợ, 20/11 cho thầy cô hay Secret Santa Noel, bộ hộp túi Midnight Navy luôn sẵn sàng nâng tầm món quà.',
        cta: 'Nhắn ngày tặng quà để shop lên lịch sản xuất ưu tiên.',
        hashtags: '#thedaikymix #quatangdip #datsom',
      },
      {
        id: 'cp-offer-5-v2',
        label: 'Bản 2 · Cặp túi Kem & Navy ép kim Gold',
        imageUrl: IMG.BAGS_CREAM_NAVY,
        imagePrompt:
          'Cream and Midnight Navy ribbon-handle luxury gift bags with gold THE DAIKY MIX lettering.',
        hook: '"Tùy chọn túi Kem thanh lịch hoặc túi Navy sang trọng cho từng dịp tặng quà."',
        caption:
          'Mỗi dịp lễ có thể phối màu túi và thiệp lời chúc riêng hoàn toàn đồng bộ.',
        cta: 'Inbox để đặt trước suất quà lễ ngay hôm nay.',
        hashtags: '#thedaikymix #tuigiaycaocap #quatang',
      },
    ],
  },
  {
    id: 'cp-offer-6',
    pillar: 'DirectOffer',
    title: 'Cam kết Vàng The Daiky Mix: Bảo hành LED 12 tháng & Đổi mới 1–1 nếu vỡ kính',
    hookFormula: '"Rủi ro bằng 0 khi đặt mua đèn kính online: Vỡ kính trong quá trình vận chuyển → Đổi mới 1-1 miễn phí trong 24h."',
    channel: 'Retargeting Ads / Trang sản phẩm',
    cta: 'Đặt hàng an tâm tuyệt đối với chính sách bảo hành 2 lớp từ The Daiky Mix.',
    weeklyCadence: 1,
    postImageUrl: IMG.SHIPPING,
    imagePrompt:
      'Careful shockproof packaging station with bubble-wrapped Midnight Navy box and EPE foam corners backed by 1-to-1 replacement guarantee.',
    postCaption:
      'Mọi đơn hàng LumiCube chính hãng từ The Daiky Mix đều đi kèm Care Card kích hoạt bảo hành:\n• Đổi mới 100% miễn phí trong 24h nếu xảy ra nứt vỡ kính khi giao hàng (chỉ cần quay video mở thùng).\n• Bảo hành hệ thống đèn LED 3000K & dây dimmer trong 12 tháng.\n• Hỗ trợ tư vấn bảo quản rêu trọn đời qua Zalo OA.',
    hashtags: '#thedaikymix #baohanh1doi1 #baohanh12thang #lumicube',
    variants: [
      {
        id: 'cp-offer-6-v1',
        label: 'Bản 1 · Đóng gói chống sốc & Bảo hành vỡ 1 đổi 1',
        imageUrl: IMG.SHIPPING,
        imagePrompt:
          'Artisan wearing cotton gloves performing final QC glass wipe and LED test on LumiCube lamp.',
        hook: '"Chúng tôi kiểm định từng bộ trước khi gửi, và chịu trách nhiệm 100% nếu vận chuyển phát sinh sự cố."',
        caption:
          'Chính sách đổi mới 1-1 ngay lập tức giúp bạn hoàn toàn an tâm kể cả khi đặt giao thẳng tới địa chỉ người nhận quà ở tỉnh khác.',
        cta: 'Đặt ngay với cam kết bảo hành trọn vẹn từ The Daiky Mix.',
        hashtags: '#thedaikymix #camketvang #shipantoan',
      },
      {
        id: 'cp-offer-6-v2',
        label: 'Bản 2 · Quy chuẩn thùng 5 lớp & 4 góc xốp',
        imageUrl: IMG.STEP_CARTON,
        imagePrompt:
          'Shipping carton 5-layer with white foam corners and red FRAGILE sticker protecting Navy gift box.',
        hook: '"Đóng 5 lớp chống sốc + bảo hành 1-1: Đảm bảo món quà nguyên vẹn đúng ngày kỷ niệm."',
        caption:
          'Hơn cả một cam kết trên giấy, toàn bộ quy trình đóng gói 3 lớp được thiết kế để hạn chế tối đa mọi rủi ro va đập.',
        cta: 'Trải nghiệm mua sắm quà tặng không lo rủi ro ngay.',
        hashtags: '#thedaikymix #chongsoc #lumicube',
      },
    ],
  },
  {
    id: 'cp-offer-7',
    pillar: 'DirectOffer',
    title: 'Combo Quà Tặng Đôi & Quà Tân Gia / Khai Trương khắc lời chúc Phong Thủy',
    hookFormula: '"Mua 2 hộp LumiCube giảm ngay 10% + Miễn phí thiết kế cặp bảng đồng khắc riêng cho Couple hoặc Tân Gia."',
    channel: 'Facebook / Zalo OA / Storefront',
    cta: 'Inbox để ghép Combo 2 hộp Standard / Pro hoặc Lũa Phong Thủy theo yêu cầu.',
    weeklyCadence: 1,
    postImageUrl: IMG.PLAQUE_DETAIL,
    imagePrompt:
      'Close-up luxury packaging detail: brushed brass engraved plaque, braided USB dimmer cord with leather strap, and Midnight Navy box interior.',
    postCaption:
      'ƯU ĐÃI COMBO 2 HỘP TẠI THE DAIKY MIX:\n• Combo Couple (2 hộp Standard hoặc 1 Standard + 1 Pro): Tiết kiệm ngay 10% tổng đơn.\n• Dòng Quà Tân Gia / Khai Trương: Tiểu cảnh Lũa Linh Sam & Rêu xanh mang sinh khí bàn trà, khắc bảng đồng "Khai Trương Hồng Phát" hoặc "An Khang Thịnh Vượng".',
    hashtags: '#thedaikymix #combocouple #quatangia #khaitruong #lumicube',
    variants: [
      {
        id: 'cp-offer-7-v1',
        label: 'Bản 1 · Chi tiết bảng đồng & dây dimmer sang trọng',
        imageUrl: IMG.PLAQUE_DETAIL,
        imagePrompt:
          'Interior packaging detail showing laser-engraved brass nameplate and leather-strapped braided USB dimmer cord.',
        hook: '"Cặp đèn LumiCube khắc tên 2 người hoặc lời chúc Tân Gia — món quà đôi trang nhã."',
        caption:
          'Mỗi hộp vẫn giữ đầy đủ túi giấy mỹ thuật, 2 thiệp và hộp cứng Navy riêng biệt để dễ dàng trao tặng.',
        cta: 'Nhắn "COMBO 2" cho The Daiky Mix để nhận báo giá ưu đãi ngay.',
        hashtags: '#thedaikymix #combouudai #lumicube',
      },
      {
        id: 'cp-offer-7-v2',
        label: 'Bản 2 · Combo quà tặng doanh nghiệp & cặp đôi',
        imageUrl: IMG.CARTONS_EPE,
        imagePrompt:
          'Multiple shipping cartons, CNC EPE foam trays, and white foam corners arranged cleanly for multi-box combo orders.',
        hook: '"Đóng thùng riêng cho đơn Combo 2 hộp — chống va đập tuyệt đối giữa 2 hộp quà."',
        caption:
          'Sử dụng thùng carton 5 lớp cỡ lớn (350×250×215mm) kèm vách ngăn xốp EPE cho mọi đơn Combo từ 2 bộ trở lên.',
        cta: 'Đặt Combo 2 hộp ngay hôm nay.',
        hashtags: '#thedaikymix #combouudai #donggoi2hop',
      },
    ],
  },
  {
    id: 'cp-offer-8',
    pillar: 'DirectOffer',
    title: 'Chương trình Khách hàng Thân thiết & Doanh nghiệp (Chiết khấu tới 20% + Quà tặng kèm)',
    hookFormula: '"Ưu đãi dành riêng cho khách đã từng mua tại The Daiky Mix & đơn hàng doanh nghiệp từ 10 bộ."',
    channel: 'Zalo OA / Email CRM / B2B Sales',
    cta: 'Nhắn mã đơn cũ hoặc số lượng dự kiến để nhận bảng giá ưu đãi ngay lập tức.',
    weeklyCadence: 1,
    postImageUrl: IMG.BAGS_CREAM_NAVY,
    imagePrompt:
      'Studio presentation of cream and Midnight Navy luxury paper bags with gold foil THE DAIKY MIX branding and navy ribbon handles.',
    postCaption:
      'CHÍNH SÁCH TRI ÂN KHÁCH HÀNG THÂN THIẾT & B2B:\n• Khách cũ quay lại mua lần 2+: Giảm ngay 15% + ưu tiên xử lý khắc tên nhanh.\n• Đơn nhóm / Doanh nghiệp từ 10–50+ bộ: Chiết khấu bậc 12–20% + miễn phí khắc logo doanh nghiệp lên bảng đồng & tag treo.',
    hashtags: '#thedaikymix #khachthanthiet #b2b #chietkhaudoanhnghiep #lumicube',
    variants: [
      {
        id: 'cp-offer-8-v1',
        label: 'Bản 1 · Đồng bộ túi quà Navy & Kem cho khách VIP',
        imageUrl: IMG.BAGS_CREAM_NAVY,
        imagePrompt:
          'Cream and Midnight Navy paper gift bags with gold foil logo and woven ribbon handles.',
        hook: '"Khách cũ quay lại chỉ cần đọc SĐT — giảm ngay 15% cho mọi đơn Standard, Pro & DIY."',
        caption:
          'Chi phí tốt hơn khi mua tặng những dịp tiếp theo trong năm, không giới hạn số lần sử dụng ưu đãi khách quen.',
        cta: 'Nhắn Zalo OA The Daiky Mix để kiểm tra hạng thành viên của bạn.',
        hashtags: '#thedaikymix #vipmember #uudaikhachcu',
      },
      {
        id: 'cp-offer-8-v2',
        label: 'Bản 2 · Bảng đồng khắc Logo & Tên riêng cho B2B',
        imageUrl: IMG.PLAQUES_BRASS,
        imagePrompt:
          'Laser-engraved brass and gold acrylic nameplates displaying brand logo and custom occasion text.',
        hook: '"Đơn doanh nghiệp từ 10 bộ: Khắc đồng thời Logo công ty & tên riêng từng người nhận."',
        caption:
          'Giải pháp quà tặng doanh nghiệp có độ cá nhân hóa cao nhưng vẫn giữ được tính đồng bộ thương hiệu sang trọng.',
        cta: 'Đăng ký nhận 1 bộ mẫu B2B thực tế tại văn phòng của bạn.',
        hashtags: '#thedaikymix #quatangcongty #khaclogo',
      },
    ],
  },

  // =========================================================================
  // 12 GÓC NỘI DUNG MỞ RỘNG CHO 3 SẢN PHẨM XƯƠNG SỐNG MỚI (2027)
  // =========================================================================
  {
    id: 'cp-aroma-auth',
    pillar: 'Authority',
    productSku: 'TDM-AROMA-CRYSTAL',
    title: '[LumiAroma] Cơ chế đá muối Himalaya & pha lê khuếch tán tinh dầu không cần nhiệt cao',
    hookFormula: '"Khác với máy xông phun sương gây ẩm mốc bàn làm việc — đèn đá muối LumiAroma khuếch tán hương dịu tự nhiên nhờ nhiệt ấm LED."',
    channel: 'Facebook / Instagram / Shopee',
    cta: 'Nhắn tin để chọn mùi tinh dầu Cam Quế hoặc Trà Trắng phù hợp phòng ngủ của bạn.',
    weeklyCadence: 2,
    postImageUrl: IMG.AROMA_MATERIALS,
    imagePrompt:
      'Clean studio flatlay of separated raw materials for LumiAroma diffuser lamp: fluted amber crystal cup, natural Himalayan salt stones, oak LED base, braided USB cord, and amber essential oil bottle.',
    postCaption:
      'Vì sao dân văn phòng và phòng ngủ máy lạnh chuộng LumiAroma hơn máy phun sương thông thường?\n• Không xả hơi nước ẩm ướt lên laptop, bàn gỗ hay ga giường.\n• Chỉ cần nhỏ 3–5 giọt tinh dầu tự nhiên lên đá muối Himalaya / đá thạch anh bên trong cốc kính — nhiệt ấm dịu nhẹ từ LED đế gỗ sồi giúp hương thơm lan tỏa êm ái suốt 6–8 tiếng.',
    hashtags: '#thedaikymix #lumiaroma #dendamuoi #khuechtantinhdau #decorphongngu',
    variants: [
      {
        id: 'cp-aroma-auth-v1',
        label: 'Bản 1 · Bộ phôi cốc đá muối & tinh dầu nguyên bản',
        imageUrl: IMG.AROMA_MATERIALS,
        imagePrompt:
          'Separated components flatlay of LumiAroma lamp showing amber fluted glass cup, salt crystal chunks, solid oak LED base, and oil bottle.',
        hook: '"Mổ xẻ trọn bộ linh kiện LumiAroma: Cốc kính hổ phách dày, đá muối thô tự nhiên và đế gỗ sồi LED dimmer."',
        caption:
          'Mọi chi tiết của LumiAroma đều tuyển chọn từ phôi xưởng chuẩn: cốc kính hổ phách tạo quầng sáng ấm, đá muối giữ hương bền và đế gỗ sồi tiện CNC đồng bộ.',
        cta: 'Đặt ngay LumiAroma kèm sẵn 1 chai tinh dầu nguyên chất 10ml.',
        hashtags: '#thedaikymix #lumiaroma #vatlieuthat',
      },
      {
        id: 'cp-aroma-auth-v2',
        label: 'Bản 2 · Dây USB bọc dù Dimmer chỉnh độ sáng',
        imageUrl: IMG.USB_DIMMER,
        imagePrompt:
          'Macro studio photo of braided nylon USB cable with inline dimmer switch and leather cord strap on oak surface.',
        hook: '"Tùy chỉnh 3 mức sáng ngay trên dây dù bọc — dùng như đèn ngủ dịu mắt hay đèn bàn thơm."',
        caption:
          'Dây nguồn USB 5V bọc dù cao cấp đi kèm nút chỉnh độ sáng dimmer giúp bạn chủ động ánh sáng trước khi chìm vào giấc ngủ.',
        cta: 'Xem chi tiết thông số kỹ thuật LumiAroma tại Storefront.',
        hashtags: '#thedaikymix #usbdimmer #lumiaroma',
      },
    ],
  },
  {
    id: 'cp-aroma-story',
    pillar: 'Storytelling',
    productSku: 'TDM-AROMA-CRYSTAL',
    title: '[LumiAroma] Nghi thức 15 phút thư giãn cuối ngày: Ánh sáng hổ phách + Hương Cam Quế ấm',
    hookFormula: '"Nhỏ 3 giọt tinh dầu lên đá tinh thể, hạ đèn xuống nấc thấp nhất — biến phòng ngủ thành góc spa tĩnh lặng."',
    channel: 'Instagram Reels / Threads / Facebook',
    cta: 'Mang trải nghiệm thư giãn 5 giác quan về đầu giường ngủ của bạn tối nay.',
    weeklyCadence: 2,
    postImageUrl: IMG.AROMA_EVENING,
    imagePrompt:
      'Atmospheric evening bedroom table photograph featuring illuminated amber crystal diffuser lamp on oak base with essential oil dropper bottle and linen hardcover book.',
    postCaption:
      'Sau 8 tiếng căng thẳng trước màn hình, cơ thể không chỉ cần ánh sáng dịu mà còn cần mùi hương quen thuộc để báo hiệu giờ nghỉ ngơi.\n\nMột giọt tinh dầu Cam Quế hoặc Trà Trắng nhỏ xuống lòng đá muối LumiAroma, ánh sáng 3000K len qua từng khe tinh thể tự nhiên — đó là món quà chăm sóc giấc ngủ nhẹ nhàng nhất bạn có thể tự tặng mình hoặc tặng người thương.',
    hashtags: '#thedaikymix #lumiaroma #chamsocgiacngu #selfcare #tinhdau',
    variants: [
      {
        id: 'cp-aroma-story-v1',
        label: 'Bản 1 · Góc tab đầu giường buổi tối cùng LumiAroma',
        imageUrl: IMG.AROMA_EVENING,
        imagePrompt:
          'Warm evening nightstand photography with glowing salt crystal aroma lamp and essential oil bottle.',
        hook: '"Khi căn phòng chỉ còn ánh sáng cam ấm từ khối đá tinh thể và mùi hương dịu nhẹ..."',
        caption:
          'Một món quà vừa đẹp ban ngày, vừa chữa lành cảm xúc mỗi đêm trước giờ ngủ.',
        cta: 'Đặt ngay LumiAroma làm quà sinh nhật hoặc quà cho phái nữ.',
        hashtags: '#thedaikymix #lumiaroma #quatangnu',
      },
    ],
  },
  {
    id: 'cp-aroma-ugc',
    pillar: 'SocialProof',
    productSku: 'TDM-AROMA-CRYSTAL',
    title: '[LumiAroma] Vì sao chị em văn phòng & khách tặng 08/03 – 20/10 chấm LumiAroma 5⭐?',
    hookFormula: '"Quà tặng 08/03, 20/10 hay sinh nhật bạn gái: Đẹp như nước hoa nhưng dùng làm đèn ngủ quanh năm không hết."',
    channel: 'Shopee / TikTok / Facebook',
    cta: 'Xem ảnh khách thật & chọn ngay mùi tinh dầu tặng kèm miễn phí.',
    weeklyCadence: 1,
    postImageUrl: IMG.AROMA_HERO,
    imagePrompt:
      'Studio hero product shot of illuminated LumiAroma crystal aroma diffuser lamp glowing warm amber light beside essential oil bottle.',
    postCaption:
      'Phản hồi phổ biến nhất từ khách hàng mua LumiAroma:\n• Mở hộp thơm dịu ngay nhờ lọ tinh dầu 10ml tặng kèm.\n• Không lo rơi rụng lá rêu hay cần kiêng nắng.\n• Đặt trong phòng ngủ điều hòa vừa tỏa hương vừa làm đèn ngủ không chói mắt.',
    hashtags: '#thedaikymix #reviewlumiaroma #quatang0803 #quatang2010',
    variants: [
      {
        id: 'cp-aroma-ugc-v1',
        label: 'Bản 1 · Ảnh thực tế LumiAroma phát sáng',
        imageUrl: IMG.AROMA_HERO,
        imagePrompt:
          'LumiAroma salt crystal diffuser lamp glowing on oak wood pedestal beside oil bottle.',
        hook: '"Hết tinh dầu đi kèm vẫn nhỏ tiếp được bất kỳ loại tinh dầu nguyên chất nào bạn thích."',
        caption:
          'Đá tinh thể giữ màu bền vĩnh viễn và có thể tái sử dụng hàng năm trời chỉ bằng việc châm thêm vài giọt tinh dầu yêu thích.',
        cta: 'Chọn Cốc Hổ Phách hoặc Pha Lê ngay tại Storefront.',
        hashtags: '#thedaikymix #lumiaroma #quatangsinhnhat',
      },
    ],
  },
  {
    id: 'cp-aroma-offer',
    pillar: 'DirectOffer',
    productSku: 'TDM-AROMA-CRYSTAL',
    title: '[LumiAroma] Full Set Quà Tặng Hộp Navy + Khay EPE CNC + Tinh Dầu 10ml chỉ 399.000đ',
    hookFormula: '"399.000đ cho trọn bộ LumiAroma chuẩn quà tặng: Đèn đá tinh thể + Tinh dầu 10ml + Hộp cứng Navy + Túi ruy băng."',
    channel: 'Retargeting Ads / TikTok Shop / Zalo OA',
    cta: 'Đặt ngay để nhận ưu đãi tặng kèm tinh dầu & khắc bảng đồng tên riêng.',
    weeklyCadence: 2,
    postImageUrl: IMG.AROMA_GIFTSET,
    imagePrompt:
      'Complete LumiAroma gift set presentation inside Midnight Navy rigid box with charcoal EPE CNC foam tray, cream ribbon bag, and essential oil bottle.',
    postCaption:
      'TRỌN BỘ QUÀ TẶNG LUMIAROMA (399.000đ):\n• Đèn đá muối / pha lê khuếch tán hương đế gỗ sồi LED 3000K.\n• Tặng kèm 01 lọ tinh dầu thiên nhiên 10ml (Cam Quế hoặc Trà Trắng).\n• Đóng gói đồng bộ Hộp cứng Midnight Navy + Khay EPE CNC + Túi giấy kem + 2 Thiệp + Bảo hành vỡ 1-1.',
    hashtags: '#thedaikymix #lumiaroma #setquatang399k #quatangcaocap',
    variants: [
      {
        id: 'cp-aroma-offer-v1',
        label: 'Bản 1 · Full Giftbox LumiAroma hộp Navy',
        imageUrl: IMG.AROMA_GIFTSET,
        imagePrompt:
          'Midnight Navy gift box presentation of LumiAroma crystal diffuser set with cream gift bag.',
        hook: '"Nhận hàng là mang đi tặng ngay — đủ hộp cứng Navy, khay chống sốc, túi giấy & tinh dầu."',
        caption:
          'Giữ nguyên tiêu chuẩn đóng gói 3 lớp chống sốc và bảo hành 1 đổi 1 của The Daiky Mix.',
        cta: 'Đặt ngay LumiAroma với giá ưu đãi 399.000đ.',
        hashtags: '#thedaikymix #lumiaroma #fullgiftbox',
      },
      {
        id: 'cp-aroma-offer-v2',
        label: 'Bản 2 · Cận cảnh khay xốp CNC bảo vệ tinh thể',
        imageUrl: IMG.AROMA_UNBOX,
        imagePrompt:
          'Studio photo of amber crystal diffuser lamp nested in CNC charcoal EPE tray inside Midnight Navy gold-border gift box.',
        hook: '"Khay EPE cắt CNC ôm khít khối đá muối & cốc kính — an tâm ship toàn quốc."',
        caption:
          'Đóng gói an toàn tuyệt đối cho các đơn tặng đi tỉnh xa.',
        cta: 'Đặt giao nhanh trong ngày hoặc ship toàn quốc ngay.',
        hashtags: '#thedaikymix #epefoam #lumiaroma',
      },
    ],
  },
  {
    id: 'cp-sand-auth',
    pillar: 'Authority',
    productSku: 'TDM-SANDFLOW-LAMP',
    title: '[LumiSand] Giải mã Tranh Cát 3D Borosilicate: Vì sao hạt cát rơi chậm tạo đúng dáng núi sa mạc?',
    hookFormula: '"Tỷ lệ nước tinh khiết, bọt khí và 3 lớp cát mịn tỷ trọng khác nhau tạo nên bức tranh không bao giờ lặp lại."',
    channel: 'Facebook / TikTok / Instagram',
    cta: 'Khám phá đĩa kính tranh cát xoay 360° LumiSand phiên bản 2027.',
    weeklyCadence: 2,
    postImageUrl: IMG.SANDFLOW_KIT,
    imagePrompt:
      'Clean component breakdown studio photo of LumiSand 3D moving sand lamp: circular 18cm glass sand disc, solid oak LED groove base, silicone stopper, and protective packaging.',
    postCaption:
      'Điểm khác biệt của LumiSand tại The Daiky Mix so với tranh cát khung nhựa giá rẻ:\n• Đĩa kính borosilicate Ø18cm viền trong suốt sắc nét.\n• Cát tự nhiên phân tách 3 tỷ trọng + nhũ ánh kim tạo độ sâu tầng núi 3D rõ ràng.\n• Đế gỗ sồi liền khối xẻ rãnh LED 3000K không lộ bóng chói mắt.',
    hashtags: '#thedaikymix #lumisand #tranhcat3d #decorbanlamviec',
    variants: [
      {
        id: 'cp-sand-auth-v1',
        label: 'Bản 1 · Cấu tạo đĩa kính & đế gỗ LED LumiSand',
        imageUrl: IMG.SANDFLOW_KIT,
        imagePrompt:
          'Component flatlay of LumiSand 3D sand art lamp glass disc and oak LED base.',
        hook: '"Kiểm định độ kín khí & tốc độ rơi cát chuẩn xác trước khi đóng hộp Midnight Navy."',
        caption:
          'Mỗi đĩa tranh cát đều được test xoay 360° và chỉnh bọt khí chuẩn xưởng để cát rơi chậm, không bị vón cục.',
        cta: 'Xem các phối màu Cát Xanh Biển Sâu & Vàng Sa Mạc.',
        hashtags: '#thedaikymix #lumisand #kiemdinhchatluong',
      },
      {
        id: 'cp-sand-auth-v2',
        label: 'Bản 2 · Chi tiết dòng cát chảy dưới ánh LED',
        imageUrl: IMG.SANDFLOW_DETAIL,
        imagePrompt:
          'Macro shot of 3D moving sand art glass lamp on wooden desk showing shimmering sand layers under warm LED base light.',
        hook: '"Mỗi lần lật đĩa kính là một ngọn núi cát mới hình thành ngay trước mắt."',
        caption:
          'Hiệu ứng chuyển động chậm giúp mắt và não bộ thả lỏng sau những phiên họp dài.',
        cta: 'Đặt ngay LumiSand 429.000đ cho góc bàn làm việc.',
        hashtags: '#thedaikymix #tranhcatchuyendong #lumisand',
      },
    ],
  },
  {
    id: 'cp-sand-story',
    pillar: 'Storytelling',
    productSku: 'TDM-SANDFLOW-LAMP',
    title: '[LumiSand] 3 phút nghỉ mắt giữa giờ làm: Lật nhẹ đĩa cát và nhìn những đỉnh núi hình thành',
    hookFormula: '"Mỗi lần bí ý tưởng hay mỏi mắt vì code/thiết kế, hãy xoay đĩa kính 180° — một bức tranh mới tự vẽ trong im lặng."',
    channel: 'Instagram / Facebook / Threads',
    cta: 'Mang một "góc thiền chuyển động" về đặt cạnh laptop của bạn.',
    weeklyCadence: 1,
    postImageUrl: IMG.SANDFLOW_NIGHT,
    imagePrompt:
      'Atmospheric evening photograph of LumiSand 3D sand art lamp glowing warmly over golden desert mountain layers next to open journal on dark wood desk.',
    postCaption:
      'Không ồn ào như màn hình thông báo, LumiSand vận hành bằng trọng lực và sự kiên nhẫn. Hàng nghìn hạt cát li ti trôi qua lớp bọt khí chậm rãi trong 3 phút để tạo nên dãy núi sa mạc độc bản — nhắc bạn dành một khoảng lặng nhỏ giữa ngày làm việc bận rộn.',
    hashtags: '#thedaikymix #lumisand #mindfulness #goclambiec',
    variants: [
      {
        id: 'cp-sand-story-v1',
        label: 'Bản 1 · Thư giãn buổi tối cùng núi cát Vàng Sa Mạc',
        imageUrl: IMG.SANDFLOW_NIGHT,
        imagePrompt:
          'Evening interior shot of Sahara Gold LumiSand lamp beside hardcover journal.',
        hook: '"Không một bức tranh cát nào giống bức nào — độc bản ở từng lần xoay."',
        caption:
          'Cực hợp cho các bạn làm sáng tạo, lập trình, kiến trúc hoặc quản lý cần giảm căng thẳng tinh thần tại bàn làm việc.',
        cta: 'Chọn phiên bản Cát Vàng Sa Mạc hoặc Xanh Biển Sâu.',
        hashtags: '#thedaikymix #lumisand #quatangnam',
      },
    ],
  },
  {
    id: 'cp-sand-ugc',
    pillar: 'SocialProof',
    productSku: 'TDM-SANDFLOW-LAMP',
    title: '[LumiSand] Setup bàn làm việc Nam / Dân Tech & Kiến trúc với Đèn Tranh Cát 3D',
    hookFormula: '"Khách nam & dân thiết kế chấm LumiSand ngay từ cái nhìn đầu tiên nhờ form tròn tối giản đặt cạnh màn hình."',
    channel: 'TikTok / Facebook / Cộng đồng Setup',
    cta: 'Đặt ngay LumiSand làm quà sinh nhật cho bạn trai, sếp nam hoặc đồng nghiệp tech.',
    weeklyCadence: 2,
    postImageUrl: IMG.SANDFLOW_ZEN_DESK,
    imagePrompt:
      'Modern architectural desk setup with Deep Ocean Blue LumiSand lamp glowing beside MacBook, wooden pen tray, and ceramic coffee mug.',
    postCaption:
      'Đặt quà cho bạn nam hoặc dân kỹ thuật/thiết kế luôn khó vì ít đồ vừa tinh tế vừa đỡ sến. LumiSand phiên bản Deep Ocean Blue kết hợp đế gỗ sồi giải quyết trọn vẹn bài toán này: tối giản, nam tính, có chiều sâu thị giác và đặt cạnh MacBook cực kỳ ăn nhập.',
    hashtags: '#thedaikymix #desksetup #quatangbantrai #lumisand',
    variants: [
      {
        id: 'cp-sand-ugc-v1',
        label: 'Bản 1 · Góc setup kiến trúc & laptop cùng LumiSand',
        imageUrl: IMG.SANDFLOW_ZEN_DESK,
        imagePrompt:
          'Desk setup of architect workspace with Deep Ocean Blue moving sand lamp beside laptop and notebook.',
        hook: '"Món quà tinh tế nhất cho bàn làm việc tối giản — không rườm rà nhưng hút mắt."',
        caption:
          'Phối hợp hoàn hảo cùng bàn gỗ, bàn phím cơ và màn hình rời.',
        cta: 'Inbox để chọn phối màu Cát Xanh Biển Sâu giao trong ngày.',
        hashtags: '#thedaikymix #desksetupvn #lumisand',
      },
    ],
  },
  {
    id: 'cp-sand-offer',
    pillar: 'DirectOffer',
    productSku: 'TDM-SANDFLOW-LAMP',
    title: '[LumiSand] Full Set Đèn Tranh Cát 3D Đế Gỗ LED + Hộp Navy CNC EPE 25mm — 429.000đ',
    hookFormula: '"429.000đ trọn bộ LumiSand Ø18cm: Đế gỗ sồi LED 3000K + Hộp cứng Midnight Navy + Khay xốp CNC 25mm chống sốc."',
    channel: 'Shopee / Facebook Ads / Storefront',
    cta: 'Đặt ngay LumiSand với chính sách bảo hành vỡ kính 1 đổi 1 trong 24h.',
    weeklyCadence: 1,
    postImageUrl: IMG.SANDFLOW_HERO,
    imagePrompt:
      'Hero studio shot of LumiSand 3D moving sand lamp illuminated on solid wood LED base with crisp mountain sand formation.',
    postCaption:
      'TRỌN BỘ LUMISAND 3D (429.000đ):\n• Đĩa kính borosilicate Ø18cm xoay 360° chống tràn khí.\n• Đế gỗ sồi nguyên khối LED 3000K dây USB bọc dù.\n• Đóng gói hộp cứng Midnight Navy + Khay EPE CNC dày 25mm + Túi giấy kem + 2 Thiệp + Đổi mới 1-1 nếu vỡ khi ship.',
    hashtags: '#thedaikymix #lumisand #quatang429k #baohanh1doi1',
    variants: [
      {
        id: 'cp-sand-offer-v1',
        label: 'Bản 1 · Hero Studio Đèn Tranh Cát LumiSand 429k',
        imageUrl: IMG.SANDFLOW_HERO,
        imagePrompt:
          'Studio hero shot of illuminated LumiSand 3D sand art lamp.',
        hook: '"Đĩa kính Ø18cm xoay 360° + Hộp cứng Navy dùng chung hệ sinh thái The Daiky Mix."',
        caption:
          'Lựa chọn quà tặng khác biệt hoàn toàn với nến thơm hay đồng hồ thông thường.',
        cta: 'Đặt hàng ngay tại Storefront chính hãng The Daiky Mix.',
        hashtags: '#thedaikymix #lumisand #quatangdocdao',
      },
      {
        id: 'cp-sand-offer-v2',
        label: 'Bản 2 · Khay hộp Navy dùng chung chuẩn chống sốc CNC',
        imageUrl: IMG.SHARED_NAVY_BOX,
        imagePrompt:
          'Midnight Navy rigid gift box with custom CNC charcoal EPE foam insert ensuring zero shock during delivery.',
        hook: '"Khay EPE CNC 25mm bảo vệ đĩa kính toàn phần khi giao liên tỉnh."',
        caption:
          'Yên tâm đặt gửi quà đi bất kỳ tỉnh thành nào trên toàn quốc.',
        cta: 'Đặt ngay hôm nay để nhận ưu đãi khắc thẻ đồng tên riêng.',
        hashtags: '#thedaikymix #donggoichongsoc #lumisand',
      },
    ],
  },
  {
    id: 'cp-k9-auth',
    pillar: 'Authority',
    productSku: 'REF-CRYSTAL-B2B',
    title: '[K9 B2B] Công nghệ Pha lê K9 Quang học Khắc Ngầm 3D & Đế Ống Bút Gỗ Óc Chó Cảm ứng',
    hookFormula: '"Khắc laser 3D ngay bên trong khối pha lê đặc — bề mặt bên ngoài trơn láng tuyệt đối, không bao giờ trầy mất hình."',
    channel: 'LinkedIn / Facebook B2B / Zalo',
    cta: 'Nhận tư vấn khắc logo doanh nghiệp & mẫu thử khối pha lê K9 10×6×6cm.',
    weeklyCadence: 1,
    postImageUrl: IMG.CRYSTAL_B2B_KIT,
    imagePrompt:
      'Studio technical photo of optical K9 3D laser-engraved crystal block next to solid walnut wood pen-holder LED base and brass pen.',
    postCaption:
      'Khối pha lê K9 quang học (độ trong suốt >98%, không bọt khí) sử dụng tia laser hội tụ khắc hàng trăm nghìn điểm ảnh ngay trong lòng khối thủy tinh — giúp logo doanh nghiệp hay hình ảnh Dải Ngân Hà / Hoa Sen phát sáng lơ lửng khi đặt lên đế gỗ óc chó tích hợp ống cắm bút.',
    hashtags: '#thedaikymix #phalek9 #khac3d #quatangdoanhnghiep #b2bgifting',
    variants: [
      {
        id: 'cp-k9-auth-v1',
        label: 'Bản 1 · Khối Pha lê K9 & Đế ống bút gỗ óc chó tách rời',
        imageUrl: IMG.CRYSTAL_B2B_KIT,
        imagePrompt:
          'Detailed flatlay of K9 crystal block and solid walnut pen-holder LED base.',
        hook: '"Hữu dụng gấp đôi so với cúp pha lê truyền thống: Vừa trưng bày logo, vừa làm ống bút & đèn bàn."',
        caption:
          'Khi tặng đối tác hoặc quản lý, sản phẩm không bị cất vào tủ kính mà nằm ngay trên bàn làm việc hàng ngày.',
        cta: 'Liên hệ Zalo B2B The Daiky Mix để gửi file logo test mẫu.',
        hashtags: '#thedaikymix #b2b #quatangdoitac',
      },
    ],
  },
  {
    id: 'cp-k9-story',
    pillar: 'Storytelling',
    productSku: 'REF-CRYSTAL-B2B',
    title: '[K9 B2B] Món quà Tri ân Sếp, Tân Gia & Ký kết Hợp đồng: Đẳng cấp trên bàn Giám đốc',
    hookFormula: '"Tặng đối tác hay cấp trên điều gì để vừa trang trọng như kỷ niệm chương, vừa thực tế dùng hàng ngày?"',
    channel: 'Facebook / LinkedIn / Website B2B',
    cta: 'Đặt mẫu khắc riêng tên Sếp hoặc ngày kỷ niệm thành lập công ty.',
    weeklyCadence: 1,
    postImageUrl: IMG.K9_EXEC_DESK,
    imagePrompt:
      'Executive office desk lifestyle photograph featuring glowing 3D laser-engraved K9 crystal lamp beside walnut pen cup with brass pens on slate mat.',
    postCaption:
      'Những dịp trọng đại như thăng chức, tân gia, ký kết đối tác hay kỷ niệm thành lập doanh nghiệp luôn cần một món quà có sức nặng thẩm mỹ. Khối pha lê K9 phát sáng trên đế gỗ óc chó liền ống cắm bút giữ cho dấu ấn thương hiệu hiện diện trang trọng ngay giữa bàn làm việc người nhận.',
    hashtags: '#thedaikymix #quatangsep #quatangiadoanhnghiep #k9crystal',
    variants: [
      {
        id: 'cp-k9-story-v1',
        label: 'Bản 1 · Trưng bày thực tế trên bàn Giám đốc',
        imageUrl: IMG.K9_EXEC_DESK,
        imagePrompt:
          'Luxury corporate executive desk featuring illuminated K9 crystal globe lamp and walnut pen holder.',
        hook: '"Trang trọng ở phòng họp, tinh tế trên bàn làm việc — món quà nâng tầm thiện cảm B2B."',
        caption:
          'Thiết kế kết hợp chất liệu gỗ óc chó ấm áp và pha lê quang học sắc sảo.',
        cta: 'Đặt lẻ 1 bộ tặng Sếp hoặc đặt lô B2B khắc logo riêng.',
        hashtags: '#thedaikymix #quatangcaocap #executivegift',
      },
    ],
  },
  {
    id: 'cp-k9-ugc',
    pillar: 'SocialProof',
    productSku: 'REF-CRYSTAL-B2B',
    title: '[K9 B2B] 2 phiên bản Pha lê K9 được đặt nhiều nhất: Dải Ngân Hà & Hoa Sen Phong Thủy',
    hookFormula: '"Dải Ngân Hà cho ngành Công nghệ/Khởi nghiệp — Hoa Sen Phong Thủy cho Tân Gia & Tri ân đối tác lớn."',
    channel: 'Facebook / Zalo B2B / Storefront',
    cta: 'Chọn mẫu sẵn hoặc gửi vector logo công ty để khắc 3D riêng từ 10 bộ.',
    weeklyCadence: 1,
    postImageUrl: IMG.CRYSTAL_B2B_HERO,
    imagePrompt:
      'Studio hero product shot of K9 3D crystal lamp with solid walnut wood pen-holder LED base and clean warm glow.',
    postCaption:
      'Dòng sản phẩm Pha lê K9 B2B tại The Daiky Mix đang dẫn đầu tỷ lệ hài lòng cho nhóm quà tặng trang trọng:\n• Mẫu Dải Ngân Hà / Trái Đất: Tặng sếp, đồng nghiệp chuyển việc, đối tác công nghệ.\n• Mẫu Hoa Sen Phong Thủy: Tặng tân gia, khai trương, tri ân khách VIP.\n• Hỗ trợ khắc logo công ty trực tiếp từ đơn hàng 10 bộ.',
    hashtags: '#thedaikymix #k9crystal #hoasenphongthuy #quatangb2b',
    variants: [
      {
        id: 'cp-k9-ugc-v1',
        label: 'Bản 1 · Ảnh thực tế Đèn Pha lê K9 Ống bút gỗ',
        imageUrl: IMG.CRYSTAL_B2B_HERO,
        imagePrompt:
          'Warm studio hero shot of K9 crystal lamp on walnut pen stand.',
        hook: '"Cầm nặng tay, pha lê trong suốt không bọt và hộp quà Navy ép kim sang trọng."',
        caption:
          'Đáp ứng đầy đủ tiêu chuẩn quà tặng doanh nghiệp & xuất hóa đơn chứng từ.',
        cta: 'Xem chi tiết kích thước & giá sỉ theo bậc số lượng.',
        hashtags: '#thedaikymix #quatangdoitac #k9crystal',
      },
    ],
  },
  {
    id: 'cp-k9-offer',
    pillar: 'DirectOffer',
    productSku: 'REF-CRYSTAL-B2B',
    title: '[K9 B2B] Bộ Quà Pha Lê K9 Khắc 3D Fullbox Navy — 489.000đ (Chiết khấu sỉ tới 20% từ 10 bộ)',
    hookFormula: '"Chỉ 489.000đ/bộ lẻ hoặc giá sỉ B2B ưu đãi 12–20% từ 10 bộ — kèm hộp Navy CNC, túi giấy & xuất hóa đơn."',
    channel: 'B2B Outbound / Zalo / Storefront',
    cta: 'Nhắn số lượng dự kiến để nhận báo giá & demo khắc logo miễn phí.',
    weeklyCadence: 1,
    postImageUrl: IMG.K9_B2B_GIFTSET,
    imagePrompt:
      'Corporate gift set presentation of K9 3D crystal galaxy lamp on walnut pen stand packed inside Midnight Navy gold-foil box with charcoal CNC foam and cream paper bag.',
    postCaption:
      'GÓI QUÀ TẶNG DOANH NGHIỆP K9 CRYSTAL B2B (489.000đ/bộ — Chiết khấu 12–20% theo SL):\n• Khối pha lê K9 10×6×6cm khắc 3D + Đế gỗ óc chó ống bút cảm ứng 21×7×11cm.\n• Trọn bộ Hộp cứng Midnight Navy CNC EPE + Túi giấy kem quai ruy băng + Thiệp.\n• Hỗ trợ khắc logo & thông điệp từng người nhận, xuất hóa đơn đầy đủ.',
    hashtags: '#thedaikymix #quatangdoanhnghiep #k9crystal #b2b2027',
    variants: [
      {
        id: 'cp-k9-offer-v1',
        label: 'Bản 1 · Full Giftbox Doanh nghiệp Pha lê K9',
        imageUrl: IMG.K9_B2B_GIFTSET,
        imagePrompt:
          'K9 crystal galaxy lamp in walnut pen stand inside open Midnight Navy box with cream ribbon gift bag.',
        hook: '"Từ 1 bộ tặng Sếp tới 100 bộ sự kiện công ty — giao trọn gói hộp túi chuẩn chỉnh."',
        caption:
          'Chủ động nguồn hàng Turnkey nhanh gọn, không lo trễ tiến độ sự kiện cuối quý.',
        cta: 'Inbox Zalo B2B The Daiky Mix để nhận bảng chiết khấu hôm nay.',
        hashtags: '#thedaikymix #corporategifting #k9b2b',
      },
    ],
  },
];

export const DEFAULT_GROWTH_OS_STATE: GrowthOsState = {
  profile: {
    brandName: 'The Daiky Mix',
    industry: 'Quà tặng Cao cấp & Decor Ánh sáng Thủ công',
    flagshipOffer: 'Đèn tiểu cảnh rêu bảo tồn LumiCube (Standard Edition & Pro Edition – Deluxe Preserved Moss Lamp)',
    targetAudience: 'Khách hàng 22–38 tuổi tại đô thị, mua làm quà tặng cá nhân hóa dịp sinh nhật/lễ hoặc decor góc bàn làm việc',
    northStarMetric: 'Số khách hàng quay lại mua tặng / nâng cấp lần 2 trong 60 ngày & Lợi nhuận đóng góp ròng (CM3)',
    corePromise: 'Món quà xanh bền 3–5 năm không cần tưới, hoàn thiện chuẩn studio trong hộp Navy ép kim & túi giấy quai ruy băng sẵn sàng trao tay.',
    differentiator: 'Nắp gỗ óc chó LED âm 3000K + Khắc laser bảng đồng miễn phí + Quy chuẩn đóng gói 3 lớp chống sốc bảo hành vỡ 1-1.',
    brandVoice: 'Chân thành, am hiểu vật liệu thật, tinh tế và tôn trọng từng khoảnh khắc mở hộp của người nhận.',
    signatureRitual: 'Hộp cứng xanh Navy chữ vàng ánh kim + Bộ 2 thiệp (For You viết tay & Care Card có QR bảo hành) + Túi giấy kem/navy quai ruy băng.',
  },
  pillars: {
    acquisitionScore: 6,
    conversionScore: 5,
    marginScore: 7,
    retentionScore: 4,
  },
  economics: {
    aov: 420000,
    cogs: 145000,
    platformFeePct: 11,
    fulfillmentCost: 32000,
    returnRatePct: 4,
    cac: 78000,
    repeatOrdersPerYear: 1.45,
    monthlyOrders: 280,
    fixedMonthlyCost: 24000000,
  },
  funnel: {
    monthlyVisitors: 18500,
    viewProductRatePct: 44,
    addToCartRatePct: 11.5,
    checkoutRatePct: 52,
    paidOrderRatePct: 68,
    repeat30DayRatePct: 14,
  },
  experiments: [
    {
      id: 'exp-1',
      title: 'Upsell Standard → Pro Edition (12cm Deluxe + Dimmer +69k/110k)',
      stage: 'Revenue',
      hypothesis: 'Nếu trình diễn rõ sự chênh lệch thể tích +72% và nút dimmer 3 mức sáng tại giỏ hàng, 35% khách chọn Standard sẽ nâng cấp lên Pro Edition.',
      metricTarget: 'Tăng AOV từ 389k lên 445k',
      impact: 9,
      confidence: 8,
      ease: 8,
      status: 'running',
      owner: 'Trưởng nhóm Kinh doanh',
      learningNote: 'Đang theo dõi 100 đơn đầu tiên để kiểm tra tỷ lệ chọn nâng cấp Pro Edition tại checkout.',
    },
    {
      id: 'exp-2',
      title: 'Bộ ảnh & Caption kể chuyện thương hiệu The Daiky Mix + Quy trình đóng gói 9 bước',
      stage: 'Acquisition',
      hypothesis: 'Thay ảnh sản phẩm đơn lẻ bằng bộ carousel quy trình QC → EPE CNC → Hộp Navy → Thiệp Care Card → Thùng 5 lớp giúp giảm rào cản sợ vỡ khi mua online.',
      metricTarget: 'Giảm CAC xuống dưới 65.000đ & tăng CTR > 2.2%',
      impact: 9,
      confidence: 8,
      ease: 8,
      status: 'backlog',
      owner: 'Brand & Content Team',
      learningNote: 'Đã chuẩn bị đủ 32 góc nội dung (8 góc/trụ cột) với 2–3 phiên bản ảnh/caption mỗi góc.',
    },
    {
      id: 'exp-3',
      title: 'Kích hoạt QR trên thiệp Care Card & vòng lặp Người nhận quà (Gift-Recipient Referral)',
      stage: 'Referral',
      hypothesis: '70% đơn LumiCube là mua tặng; nếu người nhận quà quét QR trên Care Card để kích hoạt bảo hành 1-1 và nhận voucher 15%, tỷ lệ chuyển đổi thành khách mua mới đạt 12%.',
      metricTarget: 'Tăng tỷ lệ giới thiệu & người nhận quay lại mua lên 12%',
      impact: 9,
      confidence: 8,
      ease: 9,
      status: 'backlog',
      owner: 'CSKH & CRM',
      learningNote: 'Gắn link Zalo OA / Landing kích hoạt bảo hành trực tiếp trên mặt sau Care Card.',
    },
    {
      id: 'exp-4',
      title: 'Tối ưu 3 cam kết giao hàng & ảnh thực tế ngay trên vùng đầu trang sản phẩm',
      stage: 'Activation',
      hypothesis: 'Khách hàng do dự vì sợ hàng ngoài đời không giống ảnh mẫu; bổ sung ảnh thật + cam kết đổi trả 1-1 ngay dưới nút mua sẽ giảm rớt giỏ.',
      metricTarget: 'Tăng Checkout Completion từ 68% lên 76%',
      impact: 8,
      confidence: 9,
      ease: 9,
      status: 'won',
      owner: 'UI & E-commerce',
      learningNote: 'Đã áp dụng chính thức: tỷ lệ hoàn tất thanh toán tăng +7.4% sau 14 ngày.',
    },
    {
      id: 'exp-5',
      title: 'Gói khách hàng doanh nghiệp (B2B Corporate Gifting tối thiểu 20 bộ)',
      stage: 'Revenue',
      hypothesis: 'Mở landing riêng cho nhân sự / HR đặt quà sinh nhật nhân viên và sự kiện công ty giúp ổn định dòng tiền ngoài mùa lễ.',
      metricTarget: 'Đạt 3 hợp đồng B2B/tháng',
      impact: 9,
      confidence: 7,
      ease: 5,
      status: 'backlog',
      owner: 'Founder / B2B Sales',
      learningNote: 'Chuẩn bị bộ hồ sơ năng lực PDF & bảng chiết khấu theo bậc số lượng.',
    },
  ],
  monthlyMarketingBudget: 35000000,
  channels: [
    {
      id: 'ch-1',
      name: 'TikTok Shop & Short Content Ads',
      bucket: '70_core',
      sharePct: 42,
      targetRoas: 3.4,
      targetCpa: 72000,
      primaryFormat: 'Carousel Ảnh Studio + Demo Ánh sáng 3000K + Livestream',
      winPlay: 'Dùng ảnh thật bật sáng ban đêm & quy trình đóng gói 3 lớp chống sốc để chốt đơn ngay.',
    },
    {
      id: 'ch-2',
      name: 'Meta Ads (Facebook / Instagram Conversion)',
      bucket: '70_core',
      sharePct: 28,
      targetRoas: 3.2,
      targetCpa: 78000,
      primaryFormat: 'Carousel câu chuyện & quy trình đóng gói + Retargeting 7 ngày',
      winPlay: 'Tách rõ 2 tệp: người tự mua decor góc bàn vs người mua tặng sinh nhật / kỷ niệm.',
    },
    {
      id: 'ch-3',
      name: 'Micro-KOC Seeding & Affiliate Hoa hồng cao',
      bucket: '20_scale',
      sharePct: 20,
      targetRoas: 4.5,
      targetCpa: 55000,
      primaryFormat: 'Ảnh & Review chân thực góc bàn làm việc 10k–50k followers',
      winPlay: 'Tặng sản phẩm mẫu khắc tên riêng của KOC để tạo nội dung tự nhiên không gượng gạo.',
    },
    {
      id: 'ch-4',
      name: 'PR Cộng đồng / B2B Outbound & Offline Pop-up',
      bucket: '10_experiment',
      sharePct: 10,
      targetRoas: 2.8,
      targetCpa: 90000,
      primaryFormat: 'Bài editorial câu chuyện thương hiệu & mẫu thử gửi HR doanh nghiệp',
      winPlay: 'Gửi 20 hộp quà mẫu Pro Edition tới các công ty agency / tech trước mùa sự kiện 30 ngày.',
    },
  ],
  contentPillars: EXPANDED_CONTENT_PILLARS,
  retentionAudit: [
    {
      id: 'ra-1',
      touchpointName: '1. Điểm chạm Xác nhận đơn & Tạo an tâm trước giao (T+0)',
      status: 'strong',
      evaluation:
        'Đã có tin mẫu gửi qua Zalo/SMS ngay sau khi xác nhận đơn, thông báo tiến độ khắc tên bảng đồng và test đèn trước khi đóng gói. Giúp giảm tỷ lệ hủy đơn COD và tăng cảm giác chuyên nghiệp.',
      fixAction: 'Bổ sung ảnh chụp thực tế bảng đồng đã khắc tên gửi qua Zalo trước khi niêm phong thùng 5 lớp để tăng 100% sự tin tưởng.',
    },
    {
      id: 'ra-2',
      touchpointName: '2. Thiệp Care Card & QR trong hộp quà (Trải nghiệm mở hộp)',
      status: 'weak',
      evaluation:
        'Hiện chỉ gộp chung vào mốc Ngày 3 với nội dung chung chung ("[Thương hiệu]"), chưa tách rõ hướng dẫn bảo quản rêu bảo tồn 3–5 năm KHÔNG TƯỚI NƯỚC và chưa tách luồng cho Người mua tặng vs Người được tặng.',
      fixAction: 'In QR riêng trên Care Card trỏ về trang Kích hoạt Bảo hành 1-1 & Hướng dẫn Rêu 3–5 năm; phân loại người nhận quà để thu thập lead mới (Gift-Recipient Capture).',
    },
    {
      id: 'ra-3',
      touchpointName: '3. Nhắc chăm sóc định kỳ theo vòng đời rêu bảo tồn (T+2/T+3 & T+90)',
      status: 'missing',
      evaluation:
        'Thiếu hoàn toàn điểm chạm giáo dục ngay sau khi giao hàng (T+2/T+3) — đây là giai đoạn khách dễ tưới nước nhầm hoặc đặt dưới nắng gắt làm hỏng rêu bảo tồn.',
      fixAction: 'Thêm kịch bản tự động T+2 gửi hướng dẫn "3 KHÔNG" bảo quản rêu 3–5 năm và kiểm tra tình trạng kính/LED ngay khi vừa khui hộp.',
    },
    {
      id: 'ra-4',
      touchpointName: '4. Điểm chạm Thu thập UGC & Vòng lặp Referral (T+14)',
      status: 'weak',
      evaluation:
        'Đã có mốc Ngày 14 tặng voucher 15%, nhưng chưa gắn với bối cảnh thật (ảnh góc bàn 22h tối) và chưa có cơ chế thưởng kép (Give 15% – Get 15%) cho cả người mua lẫn người nhận quà.',
      fixAction: 'Triển khai kịch bản T+14 kèm link gửi ảnh góc bàn 1 chạm qua Zalo OA để nhận mã giảm 15% cho đơn mua tặng tiếp theo hoặc chia sẻ bạn bè.',
    },
    {
      id: 'ra-5',
      touchpointName: '5. Upsell Nâng cấp Standard Edition (10cm) → Pro Edition (12cm Deluxe)',
      status: 'missing',
      evaluation:
        'Chưa có kịch bản phân tệp khách đã mua bản Standard 10cm (hoặc DIY Kit) để mời nâng cấp lên bản Pro Edition 12cm có Dimmer 3 mức sáng ở lần mua thứ 2.',
      fixAction: 'Gắn thẻ khách hàng Standard/DIY sau 21–30 ngày và gửi ưu đãi Trade-up (giảm 15% + khắc bảng đồng miễn phí) khi lên bản Pro 12cm.',
    },
    {
      id: 'ra-6',
      touchpointName: '6. Kích hoạt mua lại theo dịp lễ & sinh nhật (T+45 / Occasion CRM)',
      status: 'weak',
      evaluation:
        'Mốc Ngày 45 hiện đang ở trạng thái "Tạm dừng" (active: false), thông điệp còn chung chung, chưa gắn vào lịch dịp tặng quà Việt Nam (Sinh nhật người thân, 08/03, 20/10, 20/11, Noel) và chưa thu thập ngày sinh nhật cần nhắc.',
      fixAction: 'Kích hoạt mặc định luồng T+45 kết hợp form "Nhắc lịch tặng quà" (thu thập 2 dịp sinh nhật/kỷ niệm quan trọng của khách) để gửi nhắc trước 10 ngày.',
    },
  ],
  retentionScripts: [
    {
      id: 'rs-1',
      title: 'Kịch bản 1: Kích hoạt Care Card & Bảo vệ vòng đời Rêu 3–5 năm',
      objective: 'Xác nhận hàng nguyên vẹn (bảo hành vỡ 1-1), ngăn khách tưới nước làm hỏng rêu bảo tồn và kích hoạt quét QR Care Card.',
      triggerTiming: 'T+2 ngày sau giao thành công (hoặc ngay khi đối tác vận chuyển báo Đã giao)',
      channel: 'Zalo OA (Ưu tiên) + Email hậu mãi',
      messageTemplate:
        'Chào [Tên khách], The Daiky Mix kiểm tra thấy chiếc đèn LumiCube đã được giao tới bạn rồi ạ 🌿\n\nTrước khi đặt lên bàn, bạn dành 15 giây kiểm tra giúp shop nhé:\n1️⃣ Mặt kính 3mm và ánh đèn vàng 3000K đã sáng đều chưa? (Nếu có bất kỳ nứt vỡ khi ship, nhắn ảnh/video tại đây để shop ĐỔI MỚI 1-1 miễn phí trong 24h).\n2️⃣ Mẹo giữ rêu xanh bền 3–5 năm: Rêu đã được bảo tồn sinh học nên TUYỆT ĐỐI KHÔNG TƯỚI NƯỚC và tránh nắng gắt trực tiếp nhé.\n\nBạn có thể quét mã QR trên thiệp Care Card hoặc bấm nút bên dưới để kích hoạt Bảo hành LED 12 tháng của The Daiky Mix!',
      cta: 'Kích hoạt Bảo hành 12 Tháng & Xem Care Guide',
      metrics: [
        'Tỷ lệ mở tin nhắn Zalo / Email (Open Rate >= 75%)',
        'Tỷ lệ kích hoạt QR Care Card (>= 40%)',
        'Tỷ lệ khiếu nại hỏng rêu do tưới nhầm (< 0.5%)',
      ],
    },
    {
      id: 'rs-2',
      title: 'Kịch bản 2: Thu thập UGC Góc bàn & Nâng cấp Standard → Pro / Referral Người nhận quà',
      objective: 'Thu thập ảnh góc bàn thật làm Social Proof, mời khách Standard/DIY nâng cấp lên Pro Edition 12cm hoặc kích hoạt người nhận quà mua đơn đầu tiên.',
      triggerTiming: 'T+14 đến T+21 ngày sau khi giao hàng',
      channel: 'Zalo OA (Tin nhắn cá nhân hóa theo SKU đã mua) + Email',
      messageTemplate:
        'Chào [Tên khách], góc bàn làm việc cùng chiếc LumiCube tuần thứ 2 của bạn thế nào rồi ạ? ✨\n\nNếu bạn đang dùng bản Standard 10cm và muốn tặng thêm một món quà ấn tượng hơn cho người thân/sếp, The Daiky Mix gửi riêng bạn ĐẶC QUYỀN NÂNG CẤP PRO EDITION (12cm Deluxe — thể tích rộng hơn 72% & có Dimmer chỉnh 3 mức sáng):\n🎁 Giảm ngay 15% (tương đương 67.000đ) + Miễn phí khắc bảng đồng tên riêng.\n🎁 Hoặc chia sẻ mã [DAIKY-VIP15] cho bạn bè/người nhận quà để cả hai cùng nhận ưu đãi.\n\nChỉ cần gửi 1 tấm ảnh góc bàn thực tế của bạn trả lời tin nhắn này, mã ưu đãi sẽ được kích hoạt ngay!',
      cta: 'Gửi ảnh góc bàn & Nhận mã Nâng cấp Pro -15%',
      metrics: [
        'Tỷ lệ gửi lại ảnh/video UGC thực tế (>= 18%)',
        'Tỷ lệ nâng cấp Standard → Pro Edition (>= 8%)',
        'Số đơn phát sinh từ mã Referral người nhận quà',
      ],
    },
    {
      id: 'rs-3',
      title: 'Kịch bản 3: Nhắc mua tặng theo Dịp lễ & Sinh nhật sắp tới (Occasion Re-order)',
      objective: 'Biến khách mua 1 lần thành khách hàng mua quà định kỳ cho các dịp lễ Việt Nam (Sinh nhật, Valentine, 08/03, 20/10, 20/11, Noel) với đặc quyền giữ suất khắc tên sớm.',
      triggerTiming: 'T+45 ngày sau giao (hoặc T-10 ngày trước các dịp lễ lớn / ngày kỷ niệm đã lưu)',
      channel: 'Zalo OA Broadcast phân tệp + Email Campaign',
      messageTemplate:
        'Chào [Tên khách], sắp tới [Tên dịp lễ / Tháng sinh nhật] rồi — bạn đã chọn được món quà nào vừa tinh tế, vừa không lo đụng hàng chưa? 🎁\n\nVì bạn là khách hàng thân thiết của The Daiky Mix, tụi mình giữ sẵn cho bạn:\n✨ Suất khắc laser bảng đồng tên riêng ƯU TIÊN TRONG NGÀY (không chờ đợi mùa cao điểm).\n✨ Tặng kèm trọn bộ Hộp cứng Navy ép kim + Túi giấy quai ruy băng + Bộ 2 Thiệp sẵn sàng đi tặng.\n✨ Ưu đãi Khách quen giảm 12% cho bản Standard/Pro hoặc giảm 15% khi đặt Combo 2 hộp.\n\nNhắn lại cho shop tên người bạn sắp tặng để tụi mình gợi ý mẫu charm & câu khắc ý nghĩa nhất nhé!',
      cta: 'Giữ suất khắc tên sớm & Chọn mẫu Quà Dịp Lễ',
      metrics: [
        'Tỷ lệ khách quay lại mua lần 2 trong 60 ngày (Repeat Rate >= 22%)',
        'Giá trị đơn hàng trung bình đơn quay lại (Repeat AOV >= 449k)',
        'Doanh thu CRM đóng góp / Tổng doanh thu tháng (>= 25%)',
      ],
    },
  ],
  retentionTouches: [
    {
      id: 'rt-1',
      dayOffset: 'Ngày 0',
      trigger: 'Ngay sau khi xác nhận đơn hàng',
      channel: 'Zalo OA / SMS Tự động',
      goal: 'Giảm tỷ lệ hủy đơn & gửi ảnh xác nhận nội dung khắc tên bảng đồng',
      messageTemplate:
        'Xác nhận đơn [Mã Đơn] tại The Daiky Mix: Xưởng đang hoàn thiện khâu khắc tên bảng đồng và test đèn 3000K trước khi đóng khay EPE CNC + hộp Navy gửi bạn.',
      active: true,
    },
    {
      id: 'rt-2',
      dayOffset: 'Ngày 2–3',
      trigger: 'Đơn giao thành công (Kích hoạt Care Card)',
      channel: 'Thiệp Care Card QR + Zalo OA / Email',
      goal: 'Chống hiểu nhầm tưới nước (giữ rêu 3–5 năm) & kích hoạt bảo hành vỡ 1-1 / LED 12 tháng',
      messageTemplate:
        'Cảm ơn bạn đã chọn The Daiky Mix! Lưu ý: Rêu bảo tồn xanh 3–5 năm KHÔNG CẦN TƯỚI NƯỚC. Quét mã QR trên Care Card để kích hoạt bảo hành đổi mới 1-1 & xem mẹo đặt đèn đẹp.',
      active: true,
    },
    {
      id: 'rt-3',
      dayOffset: 'Ngày 14–21',
      trigger: 'Sau 2–3 tuần sử dụng',
      channel: 'Zalo OA / Email',
      goal: 'Thu thập ảnh UGC góc bàn, mời nâng cấp Standard → Pro 12cm & kích hoạt Referral người nhận quà',
      messageTemplate:
        'Góc bàn cùng LumiCube tuần này thế nào? Gửi 1 tấm ảnh feedback cho The Daiky Mix để nhận ngay voucher 15% nâng cấp lên bản Pro Edition 12cm hoặc tặng bạn bè.',
      active: true,
    },
    {
      id: 'rt-4',
      dayOffset: 'Ngày 45–60',
      trigger: 'Trước dịp lễ / sinh nhật người thân sắp tới',
      channel: 'Zalo OA / Email CRM',
      goal: 'Kích hoạt mua lại cho nhu cầu tặng quà mới & giữ suất khắc tên ưu tiên',
      messageTemplate:
        'Sắp đến dịp tặng quà đặc biệt? The Daiky Mix giữ sẵn cho bạn suất khắc laser bảng đồng ưu tiên trong ngày + ưu đãi khách quen 12–15% cho đơn quà tặng tiếp theo.',
      active: true,
    },
  ],
  roadmap: [
    {
      id: 'rm-1',
      phase: 'phase_1',
      title: 'Chuẩn hóa bảng Unit Economics: chốt ROAS hòa vốn & loại bỏ SKU biên lợi nhuận dưới 25%',
      impactArea: 'Lợi nhuận & Giá bán',
      dueWeek: 'Tuần 1-2',
      done: true,
    },
    {
      id: 'rm-2',
      phase: 'phase_1',
      title: 'Cấu trúc lại trang sản phẩm theo mô hình Chứng thực: ảnh thật khách hàng + quy trình đóng gói 9 bước + Upsell Pro 12cm',
      impactArea: 'Tỷ lệ chuyển đổi',
      dueWeek: 'Tuần 2-3',
      done: false,
    },
    {
      id: 'rm-3',
      phase: 'phase_1',
      title: 'Chuẩn hóa quy trình đóng gói Signature Unboxing (Hộp Navy + EPE CNC + 2 Thiệp For You/Care Card + Túi ruy băng + Carton 5 lớp)',
      impactArea: 'Thương hiệu & Truyền miệng',
      dueWeek: 'Tuần 3-4',
      done: false,
    },
    {
      id: 'rm-4',
      phase: 'phase_2',
      title: 'Phủ sóng 32 góc nội dung 4 trụ cột (8 bài/trụ cột × 2–3 phiên bản ảnh/caption) trên Facebook, Instagram, Shopee & Zalo',
      impactArea: 'Marketing & CAC',
      dueWeek: 'Tuần 5-6',
      done: false,
    },
    {
      id: 'rm-5',
      phase: 'phase_2',
      title: 'Kích hoạt mạng lưới 15 Micro-KOC chuyên ngách decor/quà tặng theo cơ chế tặng mẫu khắc tên + hoa hồng 18%',
      impactArea: 'Lưu lượng tự nhiên',
      dueWeek: 'Tuần 7-8',
      done: false,
    },
    {
      id: 'rm-6',
      phase: 'phase_3',
      title: 'Mở kênh B2B Corporate Gifting & tự động hóa chuỗi 3 kịch bản CRM Zalo/Email (T+2, T+14, T+45)',
      impactArea: 'LTV & Quy mô bền vững',
      dueWeek: 'Tuần 9-12',
      done: false,
    },
  ],
  competitorBenchmarks: [
    {
      id: 'comp-own',
      name: 'The Daiky Mix',
      isOwnBrand: true,
      priceRangeLabel: '269.000đ – 449.000đ',
      avgPriceVnd: 359000,
      personalizationPolicy: 'Miễn phí khắc bảng đồng/thông điệp riêng theo yêu cầu',
      priceValueScore: 9,
      packagingSpec: 'Hộp cứng Midnight Navy ép kim + Khay EPE CNC + Túi quai ruy băng + Bộ 2 thiệp',
      packagingScore: 9.5,
      warrantyPolicy: 'Bảo hành LED 12 tháng · Đổi mới 1-1 miễn phí nếu vỡ kính khi vận chuyển',
      warrantyScore: 9.5,
      winCounterMove: 'Định vị Quà tặng Studio chuẩn chỉn: mở hộp tặng ngay không cần bọc lại, an tâm tuyệt đối.',
    },
    {
      id: 'comp-lil-forest',
      name: 'Lil Forest',
      isOwnBrand: false,
      priceRangeLabel: '320.000đ – 580.000đ',
      avgPriceVnd: 440000,
      personalizationPolicy: 'Chủ yếu mẫu dựng sẵn, khắc/tùy chỉnh riêng tính phụ phí hoặc chờ lâu',
      priceValueScore: 7,
      packagingSpec: 'Hộp carton Kraft tiêu chuẩn + xốp chèn chống sốc cơ bản',
      packagingScore: 7,
      warrantyPolicy: 'Hỗ trợ đổi trả trong 3–7 ngày nếu khách có video khui hàng nguyên vẹn',
      warrantyScore: 7.5,
      winCounterMove: 'Thắng nhờ giá dễ tiếp cận hơn ~18%, tặng kèm khắc tên miễn phí và bộ hộp túi quà sang hơn.',
    },
    {
      id: 'comp-generic-tiktok',
      name: 'Shop Tiểu cảnh Phổ thông (TikTok/Shopee)',
      isOwnBrand: false,
      priceRangeLabel: '149.000đ – 249.000đ',
      avgPriceVnd: 199000,
      personalizationPolicy: 'Không hỗ trợ khắc tên hay thiết kế theo câu chuyện cá nhân',
      priceValueScore: 6,
      packagingSpec: 'Hộp carton mỏng đại trà, bọc xốp hơi rời dễ xô lệch khi giao xa',
      packagingScore: 4.5,
      warrantyPolicy: 'Không bảo hành đèn LED dài hạn; xử lý khiếu nại chậm hoặc hoàn một phần',
      warrantyScore: 4,
      winCounterMove: 'Không đấu giá rẻ; dùng ảnh so sánh hoàn thiện gỗ/kính/bao bì & bảo hành 1-1 để chốt khách mua tặng.',
    },
  ],
  updatedAt: new Date().toISOString(),
};
