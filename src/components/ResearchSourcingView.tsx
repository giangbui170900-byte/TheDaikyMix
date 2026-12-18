import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowUpRight,
  Calendar,
  Check,
  Compass,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {COMMERCIAL_ASSETS, QC_CHECKLIST} from '../data/dailyMixBlueprint';
import {DEFAULT_FINANCE_CONFIG, SEASONAL_STRATEGY_CALENDAR} from '../data/systemDefaults';
import type {DiscoveryIdea, SeasonalEvent, SupplierEntry, SupplierVariantSpec} from '../types/system';
import {postApiJson} from '../utils/apiClient';
import {resolveAssetSrc, useGasAssetsReady} from '../utils/gasBridge';
import {generateSafeId} from '../utils/mediaUtils';

interface ResearchSourcingViewProps {
  onToast: (msg: string) => void;
}

type ResearchSubTab = 'market_qc' | 'suppliers' | 'discovery';

interface SeasonFilterGroup {
  key: string;
  label: string;
  keywords: string[];
}

const SEASON_FILTER_GROUPS: SeasonFilterGroup[] = [
  {key: 'all', label: 'Tất cả dịp lễ VN', keywords: []},
  {key: 'tet', label: 'Tết & Khai xuân', keywords: ['tết', 'khai xuân', 'khai trương', 'tài lộc']},
  {key: 'valentine', label: 'Valentine 14/02 & Thất Tịch', keywords: ['valentine', '14/02', 'thất tịch', 'couple']},
  {key: 'women', label: '08/03 · Ngày của Mẹ · 20/10', keywords: ['08/03', '8/3', '20/10', 'ngày của mẹ', 'phụ nữ']},
  {key: 'grad_kids', label: '01/06 · Tốt nghiệp · Tựu trường', keywords: ['01/06', 'tốt nghiệp', 'tựu trường', 'thiếu nhi', 'cử nhân']},
  {key: 'vulan_304', label: 'Vu Lan · 30/04 – 01/05 · Tân gia', keywords: ['vu lan', '30/04', '01/05', 'tân gia', 'bình an']},
  {key: 'autumn', label: 'Trung Thu · Halloween · 11/11', keywords: ['trung thu', 'halloween', '11/11', 'thỏ ngọc']},
  {key: 'teacher', label: 'Nhà giáo VN 20/11', keywords: ['20/11', 'nhà giáo', 'thầy cô']},
  {key: 'noel', label: 'Giáng Sinh Noel 24/12', keywords: ['noel', 'giáng sinh', '24/12']},
  {key: 'birthday', label: 'Sinh nhật quanh năm', keywords: ['sinh nhật', 'quanh năm', 'evergreen']},
];

const TECH_SPEC_TEMPLATES: Array<{label: string; specs: string}> = [
  {
    label: 'Phôi kính rỗng 10/12cm',
    specs:
      '• Bể kính rỗng: 100×100×100mm (Standard/DIY) & 120×120×120mm (Pro), dung sai ±0.8mm\n• Kính trắng siêu trong dày 3.0mm mài vát cạnh, viền hợp kim đen mờ 2.5mm\n• Đóng gói khung gỗ (打木架) + chèn mút góc giữa từng bể',
  },
  {
    label: 'Đế Navy & Nắp Óc chó',
    specs:
      '• Đế gỗ sơn PU lì Navy: 112×112×26mm (10cm) & 134×134×28mm (12cm), phay rãnh bảng đồng\n• Nắp gỗ óc chó khoét LED âm: 106×106×16mm (10cm) & 126×126×18mm (12cm), rãnh Ø55×8mm\n• LED tròn Ø50mm 5V 3W, nhiệt màu 3000K vàng ấm, dây thoát rãnh sau',
  },
  {
    label: 'Rêu bảo tồn Glycerin',
    specs:
      '• Rêu tuần lộc cụm 50–90mm + Rêu bướu Ø40–80mm + Rêu tấm dày 15–25mm\n• Bảo tồn glycerin tự nhiên bền màu 3–5 năm, độ ẩm <12%, không mùi hóa chất\n• Đóng thùng carton 400×300×250mm lót túi hút ẩm kiện 1kg / 2kg / 5kg',
  },
  {
    label: 'Charm Resin & Gỗ lũa',
    specs:
      '• Charm Resin sơn lì matte: Cao 28–42mm × rộng 22–32mm, không bọt khí\n• Gỗ lũa linh sam đã tẩy vỏ sấy khô: Dài 55–95mm × ngang 25–45mm\n• Sỏi suối tự nhiên hạt 4–10mm đã rửa sạch bụi',
  },
  {
    label: 'Hộp Navy + Túi + Carton',
    specs:
      '• Hộp cứng Navy ép kim: 185×155×150mm (10cm) & 210×175×175mm (12cm), khay EPE CNC dày 22mm\n• Túi giấy kem quai dệt Navy: 220×190×150mm (10cm) & 245×215×175mm (12cm) + 2 thiệp 90×120mm\n• Thùng carton 5 lớp: 225×200×185mm (10cm) & 250×220×210mm (12cm) + 4 góc xốp 50×50×50mm',
  },
];

const SUPPLIER_QUICK_GALLERY: Array<{id: string; title: string; src: string}> = [
  {id: 'raw-glass', title: 'Phôi bể kính rỗng 10cm & 12cm', src: '/src/assets/images/sup_empty_glass_cube_1796040174144.jpg'},
  {id: 'raw-glass-alt', title: 'Phôi bể kính Tall Tower & Desk Wide', src: '/src/assets/images/sup_glass_shapes_alt_1796104140640.jpg'},
  {id: 'raw-wood', title: 'Đế gỗ Navy & Nắp óc chó khoét LED', src: '/src/assets/images/sup_wood_lid_base_1796040175107.jpg'},
  {id: 'raw-wood-shapes', title: 'Đế & Nắp gỗ Tròn Zen / Ngang Desk Wide', src: '/src/assets/images/sup_wood_multi_shapes_1796104163995.jpg'},
  {id: 'raw-moss', title: 'Rêu tuần lộc & rêu bướu nguyên liệu', src: '/src/assets/images/sup_raw_moss_bulk_1796040173949.jpg'},
  {id: 'raw-charm', title: 'Charm resin, gỗ lũa & sỏi tự nhiên', src: '/src/assets/images/sup_resin_charms_raw_1796040174621.jpg'},
  {id: 'raw-box', title: 'Hộp Navy rỗng & Khay mút EPE CNC', src: '/src/assets/images/sup_navy_epe_daiky_1796104138018.jpg'},
  {id: 'raw-bags', title: 'Túi giấy Kem & Midnight Navy quai ruy băng', src: '/src/assets/images/sup_bags_cream_navy_1796104164690.jpg'},
  {id: 'raw-plaques', title: 'Bảng đồng & Acrylic vàng khắc laser', src: '/src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg'},
  {id: 'raw-cartons', title: 'Thùng Carton 5 lớp & Góc xốp EPE', src: '/src/assets/images/sup_epe_corners_cartons_1796104141369.jpg'},
  {id: 'raw-tote', title: 'Túi giấy kem + 2 thiệp + Thùng 5 lớp', src: '/src/assets/images/sup_tote_cards_carton_1796040175665.jpg'},
  {id: 'step-epe', title: 'Khay xốp CNC chống sốc', src: '/src/assets/images/pkg_step_qc_epe_1796104137550.jpg'},
  {id: 'step-cards-bag', title: 'Bộ 2 thiệp & Hang tag túi', src: '/src/assets/images/pkg_step_cards_bag_1796104139713.jpg'},
  {id: 'step-carton', title: 'Thùng Carton THE DAIKY MIX', src: '/src/assets/images/pkg_step_carton_daiky_1796104164392.jpg'},
  ...COMMERCIAL_ASSETS.map((a) => ({id: a.id, title: a.title, src: a.src})),
];

export default function ResearchSourcingView({onToast}: ResearchSourcingViewProps) {
  useGasAssetsReady();

  const {
    activeProductScope,
    products,
    activeProduct,
    brandDna,
    updateProductWorkspace,
    suppliers,
    saveSupplier,
    deleteSupplier,
    discoveries,
    saveDiscovery,
    deleteDiscovery,
    createProductWorkspace,
    setActiveProductScope,
  } = useWorkspace();

  const [subTab, setSubTab] = useState<ResearchSubTab>('market_qc');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [supplierFilter, setSupplierFilter] = useState<'all' | '1688' | 'vn' | 'verified_quote'>('all');
  const [supplierScopeOverride, setSupplierScopeOverride] = useState<'auto' | 'all'>('auto');
  const [nicheFilter, setNicheFilter] = useState<string>('all');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [lightboxSupplier, setLightboxSupplier] = useState<SupplierEntry | null>(null);
  const [lightboxVariant, setLightboxVariant] = useState<SupplierVariantSpec | null>(null);
  const [bomSyncing, setBomSyncing] = useState(false);

  const discoveryTopRef = useRef<HTMLDivElement | null>(null);

  // Supplier Modal state
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupId, setEditingSupId] = useState<string | null>(null);
  const [supName, setSupName] = useState('');
  const [supMaterial, setSupMaterial] = useState('');
  const [supChannelType, setSupChannelType] = useState<'1688' | 'vn' | 'hybrid'>('1688');
  const [supChannelDetail, setSupChannelDetail] = useState('');
  const [supRegion, setSupRegion] = useState('');
  const [supCategory, setSupCategory] = useState('Phôi kính');
  const [supKeyword, setSupKeyword] = useState('');
  const [supMoq, setSupMoq] = useState('30 – 50 cái');
  const [supPrice, setSupPrice] = useState('');
  const [supShipping, setSupShipping] = useState('');
  const [supLeadTime, setSupLeadTime] = useState('7–12 ngày');
  const [supOem, setSupOem] = useState(true);
  const [supVerification, setSupVerification] = useState<'verified_quote' | 'estimated' | 'sample_ordered'>('estimated');
  const [supRisk, setSupRisk] = useState('');
  const [supProductSkus, setSupProductSkus] = useState<string[]>(['ALL']);
  const [supTargetImageUrl, setSupTargetImageUrl] = useState<string>(COMMERCIAL_ASSETS[0]?.src || '');
  const [supTechSpecs, setSupTechSpecs] = useState('');
  const [supVariants, setSupVariants] = useState<SupplierVariantSpec[]>([]);

  // Discovery + AI state
  const [aiSeasonPrompt, setAiSeasonPrompt] = useState('');
  const [aiDiscLoading, setAiDiscLoading] = useState(false);

  // Competitor Comparison Modal state
  const [compModalOpen, setCompModalOpen] = useState(false);
  const [editingCompIdx, setEditingCompIdx] = useState<number | null>(null);
  const [compCriterion, setCompCriterion] = useState('');
  const [compPrimary, setCompPrimary] = useState('');
  const [compGeneric, setCompGeneric] = useState('');
  const [compDaikyMix, setCompDaikyMix] = useState('');

  const openCompetitorModal = (idx?: number) => {
    if (typeof idx === 'number' && activeProduct.competitors[idx]) {
      const row = activeProduct.competitors[idx];
      setEditingCompIdx(idx);
      setCompCriterion(row.criterion);
      setCompPrimary(row.competitorPrimary);
      setCompGeneric(row.competitorGeneric);
      setCompDaikyMix(row.theDaikyMix);
    } else {
      setEditingCompIdx(null);
      setCompCriterion('');
      setCompPrimary('');
      setCompGeneric('');
      setCompDaikyMix('');
    }
    setCompModalOpen(true);
  };

  const handleSaveCompetitorForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compCriterion.trim()) {
      onToast('Vui lòng nhập tên Tiêu chí cạnh tranh.');
      return;
    }
    const rowData = {
      criterion: compCriterion.trim(),
      competitorPrimary: compPrimary.trim() || 'Chưa cập nhật',
      competitorGeneric: compGeneric.trim() || 'Chưa cập nhật',
      theDaikyMix: compDaikyMix.trim() || 'Chưa cập nhật',
    };
    const next =
      editingCompIdx !== null
        ? activeProduct.competitors.map((r, i) => (i === editingCompIdx ? rowData : r))
        : [...activeProduct.competitors, rowData];
    await updateProductWorkspace(activeProduct.id, {competitors: next});
    setCompModalOpen(false);
    onToast(editingCompIdx !== null ? 'Đã cập nhật tiêu chí so sánh.' : 'Đã thêm tiêu chí so sánh mới.');
  };

  const handleDeleteCompetitorRow = async (idx: number) => {
    const next = activeProduct.competitors.filter((_, i) => i !== idx);
    await updateProductWorkspace(activeProduct.id, {competitors: next});
    onToast('Đã xóa dòng tiêu chí so sánh.');
  };

  const checkedQc = activeProduct.qcState || {};
  const qcDoneCount = QC_CHECKLIST.filter((q) => checkedQc[q.id]).length;

  const toggleQc = (id: string) => {
    const next = {...checkedQc, [id]: !checkedQc[id]};
    try {
      localStorage.setItem('tdm_qc_checked_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    updateProductWorkspace(activeProduct.id, {qcState: next});
  };

  const resetQc = () => {
    try {
      localStorage.removeItem('tdm_qc_checked_v1');
    } catch {
      // ignore
    }
    updateProductWorkspace(activeProduct.id, {qcState: {}});
    onToast(`Đã đặt lại checklist QC cho ${activeProduct.sku}.`);
  };

  const handleCopy = (id: string, text: string, toastLabel?: string) => {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedId(id);
        onToast(toastLabel || `Đã sao chép: ${text}`);
        window.setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => onToast('Không thể sao chép tự động.'));
  };

  const handleCopyInquiryToSupplier = (sup: SupplierEntry) => {
    const skus = sup.productSkus?.length ? sup.productSkus.join(', ') : 'Tất cả sản phẩm THE DAIKY MIX';
    const specBlock =
      sup.techSpecs?.trim() ||
      `• Tiêu chuẩn gia công theo mẫu THE DAIKY MIX\n• Ghi chú QC: ${sup.riskNote || 'Đúng kích thước & không lỗi bề mặt'}`;
    const variantLines =
      sup.variants && sup.variants.length > 0
        ? [
            '• Danh sách biến thể cần báo giá:',
            ...sup.variants.map(
              (v, idx) =>
                `  ${idx + 1}) ${v.name} [${v.sku}] — Kích thước: ${v.dimensions} | MOQ: ${v.moq} | Lead time: ${v.leadTime} | Giá tham chiếu: ${v.unitPriceRange}\n     Yêu cầu: ${v.techSpecs}`,
            ),
          ].join('\n')
        : '';
    const payload = [
      `[${brandDna.brandName.toUpperCase()} — YÊU CẦU THÔNG SỐ & BÁO GIÁ VẬT TƯ]`,
      `• Tên vật tư: ${sup.material}`,
      `• Áp dụng cho SKU: ${skus}`,
      `• Kênh / Nhà cung cấp: ${sup.channelDetail} (${sup.region})`,
      `• Từ khóa / Mã tham chiếu: ${sup.keywordOrContact || 'Theo ảnh mẫu đính kèm'}`,
      `• Số lượng dự kiến (MOQ): ${sup.moq} · Lead time mục tiêu: ${sup.leadTime}`,
      `• Thông số kỹ thuật đạt chuẩn:\n${specBlock}`,
      ...(variantLines ? [variantLines] : []),
      `• Lưu ý đóng gói / QC bắt buộc: ${sup.riskNote || 'Kiểm tra mẫu trước khi sản xuất hàng loạt'}`,
    ].join('\n');
    handleCopy(`spec-${sup.id}`, payload, `Đã copy thông số kỹ thuật "${sup.material}" để gửi NCC!`);
  };

  const handleCopyVariantInquiry = (sup: SupplierEntry, variant: SupplierVariantSpec) => {
    const payload = [
      `[${brandDna.brandName.toUpperCase()} — YÊU CẦU BÁO GIÁ BIẾN THỂ VẬT TƯ]`,
      `• Vật tư gốc: ${sup.material}`,
      `• Biến thể yêu cầu: ${variant.name}`,
      `• Mã SKU áp dụng: ${variant.sku}`,
      `• Kích thước & Dung sai: ${variant.dimensions}`,
      `• MOQ: ${variant.moq} · Lead time: ${variant.leadTime} · Giá mục tiêu: ${variant.unitPriceRange}`,
      `• Thông số kỹ thuật riêng:\n${variant.techSpecs}`,
      `• Nhà cung cấp / Từ khóa: ${sup.channelDetail} (${sup.keywordOrContact})`,
      `• Lưu ý QC bắt buộc: ${sup.riskNote || 'Kiểm tra mẫu đạt chuẩn trước khi sản xuất lô'}`,
    ].join('\n');
    handleCopy(
      `var-${variant.id}`,
      payload,
      `Đã copy thông số biến thể "${variant.name}" để gửi NCC!`,
    );
  };

  const downloadQcCsv = () => {
    const rows = [
      ['SKU', 'Bước kiểm định', 'Tiêu chuẩn đạt', 'Dung sai cho phép', 'Dụng cụ', 'Trạng thái'],
      ...QC_CHECKLIST.map((item) => [
        activeProduct.sku,
        item.step,
        item.criteria,
        item.tolerance,
        item.tools,
        checkedQc[item.id] ? 'Đạt' : 'Chưa kiểm',
      ]),
    ];
    const csv =
      '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `THE_DAIKY_MIX_${activeProduct.sku}_QC_Checklist.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Đã tải xuống file Checklist QC (.csv).');
  };

  const openSupplierModal = (sup?: SupplierEntry) => {
    if (sup) {
      setEditingSupId(sup.id);
      setSupName(sup.name);
      setSupMaterial(sup.material);
      setSupChannelType(sup.channelType);
      setSupChannelDetail(sup.channelDetail);
      setSupRegion(sup.region);
      setSupCategory(sup.category);
      setSupKeyword(sup.keywordOrContact);
      setSupMoq(sup.moq);
      setSupPrice(sup.unitPriceRange);
      setSupShipping(sup.shippingMethod);
      setSupLeadTime(sup.leadTime);
      setSupOem(sup.oemSupport);
      setSupVerification(sup.verificationStatus);
      setSupRisk(sup.riskNote);
      setSupProductSkus(sup.productSkus?.length ? sup.productSkus : ['ALL']);
      setSupTargetImageUrl(sup.targetImageUrl || COMMERCIAL_ASSETS[0]?.src || '');
      setSupTechSpecs(sup.techSpecs || '');
      setSupVariants(Array.isArray(sup.variants) ? sup.variants.map((v) => ({...v})) : []);
    } else {
      setEditingSupId(null);
      setSupName('');
      setSupMaterial('');
      setSupChannelType('1688');
      setSupChannelDetail('');
      setSupRegion('Quảng Đông / VN');
      setSupCategory('Charm & Lũa');
      setSupKeyword('');
      setSupMoq('30 cái');
      setSupPrice('Chưa chốt báo giá chính thức');
      setSupShipping('Line bộ TQ-VN');
      setSupLeadTime('7–12 ngày');
      setSupOem(false);
      setSupVerification('estimated');
      setSupRisk('');
      setSupProductSkus(activeProductScope !== 'global' ? [activeProduct.sku] : ['ALL']);
      setSupTargetImageUrl(SUPPLIER_QUICK_GALLERY[0].src);
      setSupTechSpecs(
        `• Kích thước chuẩn: ${activeProduct.dimensions || '100×100×100mm'}\n• Vật liệu: ${activeProduct.productDna?.materials || 'Theo chuẩn THE DAIKY MIX'}\n• QC bắt buộc: Không trầy xước, sai số < ±0.8mm`,
      );
      setSupVariants([]);
    }
    setSupplierModalOpen(true);
  };

  const addEmptyVariantRow = () => {
    setSupVariants((prev) => [
      ...prev,
      {
        id: generateSafeId('var'),
        name: '',
        sku: activeProductScope !== 'global' ? activeProduct.sku : 'ALL',
        dimensions: '',
        targetImageUrl: supTargetImageUrl || SUPPLIER_QUICK_GALLERY[0].src,
        techSpecs: '',
        moq: supMoq || '50 cái',
        leadTime: supLeadTime || '5–7 ngày',
        unitPriceRange: supPrice || '',
      },
    ]);
  };

  const updateVariantRow = (idx: number, field: keyof SupplierVariantSpec, value: string) => {
    setSupVariants((prev) => prev.map((v, i) => (i === idx ? {...v, [field]: value} : v)));
  };

  const removeVariantRow = (idx: number) => {
    setSupVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleModalSku = (sku: string) => {
    if (sku === 'ALL') {
      setSupProductSkus(['ALL']);
      return;
    }
    setSupProductSkus((prev) => {
      const clean = prev.filter((item) => item !== 'ALL');
      if (clean.includes(sku)) {
        const next = clean.filter((item) => item !== sku);
        return next.length > 0 ? next : ['ALL'];
      }
      return [...clean, sku];
    });
  };

  const handleUploadTargetImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSupTargetImageUrl(reader.result);
        onToast('Đã tải ảnh mẫu lên biểu mẫu (sẽ tự nén gọn khi lưu Cloud).');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSupplierForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim() || !supMaterial.trim()) {
      onToast('Vui lòng nhập Tên nhà cung cấp & Vật tư.');
      return;
    }
    const cleanVariants = supVariants
      .filter((v) => v.name.trim() || v.dimensions.trim())
      .map((v) => ({
        ...v,
        name: v.name.trim() || 'Biến thể tiêu chuẩn',
        sku: v.sku.trim() || 'ALL',
        dimensions: v.dimensions.trim() || 'Theo tiêu chuẩn',
        targetImageUrl: v.targetImageUrl.trim() || supTargetImageUrl.trim(),
        techSpecs: v.techSpecs.trim(),
        moq: v.moq.trim() || supMoq.trim() || 'Thỏa thuận',
        leadTime: v.leadTime.trim() || supLeadTime.trim() || '5–10 ngày',
        unitPriceRange: v.unitPriceRange.trim() || supPrice.trim() || 'Chưa chốt giá',
      }));
    await saveSupplier({
      id: editingSupId || undefined,
      name: supName.trim(),
      material: supMaterial.trim(),
      channelType: supChannelType,
      channelDetail: supChannelDetail.trim() || supName.trim(),
      region: supRegion.trim() || 'Việt Nam',
      category: supCategory.trim() || 'Khác',
      keywordOrContact: supKeyword.trim(),
      moq: supMoq.trim() || 'Thỏa thuận',
      unitPriceRange: supPrice.trim() || 'Chưa xác minh báo giá',
      shippingMethod: supShipping.trim() || 'Nội địa / Line TQ-VN',
      leadTime: supLeadTime.trim() || '5–10 ngày',
      oemSupport: supOem,
      qualityRating: supVerification === 'verified_quote' ? 'Đã đối soát thực tế' : 'Ước tính tham khảo',
      verificationStatus: supVerification,
      riskNote: supRisk.trim(),
      productSkus: supProductSkus.length > 0 ? supProductSkus : ['ALL'],
      targetImageUrl: supTargetImageUrl.trim() || COMMERCIAL_ASSETS[0]?.src || '',
      techSpecs: supTechSpecs.trim(),
      variants: cleanVariants,
    });
    setSupplierModalOpen(false);
    onToast(editingSupId ? 'Đã cập nhật nhà cung cấp.' : 'Đã thêm nhà cung cấp vào danh bạ.');
  };

  // Create or link supplier entries automatically from activeProduct's BOM items
  const handleSyncSuppliersFromBom = async () => {
    if (!activeProduct.bomItems || activeProduct.bomItems.length === 0) {
      onToast(`Sản phẩm ${activeProduct.sku} chưa có bảng BOM.`);
      return;
    }
    setBomSyncing(true);
    try {
      let createdCount = 0;
      let linkedCount = 0;

      for (const bom of activeProduct.bomItems) {
        const partNorm = bom.part.toLowerCase();
        const partHead = partNorm.split('(')[0].trim().slice(0, 18);

        const matched = suppliers.find((s) => {
          const matNorm = s.material.toLowerCase();
          return (
            matNorm.includes(partHead) ||
            partNorm.includes(matNorm.split('(')[0].trim().slice(0, 14)) ||
            (partNorm.includes('kính') && s.category.toLowerCase().includes('kính')) ||
            ((partNorm.includes('nắp gỗ') || partNorm.includes('đế gỗ') || partNorm.includes('led')) &&
              s.category.toLowerCase().includes('gỗ')) ||
            (partNorm.includes('rêu') && s.category.toLowerCase().includes('rêu')) ||
            ((partNorm.includes('hộp') || partNorm.includes('bao bì') || partNorm.includes('bảng tên')) &&
              s.category.toLowerCase().includes('bao bì'))
          );
        });

        if (matched) {
          const curSkus = matched.productSkus || [];
          if (!curSkus.includes('ALL') && !curSkus.includes(activeProduct.sku)) {
            await saveSupplier({
              ...matched,
              productSkus: [...curSkus, activeProduct.sku],
            });
            linkedCount++;
          }
        } else {
          const is1688 = bom.source.toLowerCase().includes('1688');
          const defaultImg = partNorm.includes('kính')
            ? '/src/assets/images/sup_empty_glass_cube_1796040174144.jpg'
            : partNorm.includes('gỗ') || partNorm.includes('led')
              ? '/src/assets/images/sup_wood_lid_base_1796040175107.jpg'
              : partNorm.includes('rêu')
                ? '/src/assets/images/sup_raw_moss_bulk_1796040173949.jpg'
                : partNorm.includes('túi')
                  ? '/src/assets/images/sup_bags_cream_navy_1796104164690.jpg'
                  : partNorm.includes('thùng') || partNorm.includes('xốp góc')
                    ? '/src/assets/images/sup_epe_corners_cartons_1796104141369.jpg'
                    : partNorm.includes('thiệp')
                      ? '/src/assets/images/daiky_tote_cards_1795877877853.jpg'
                      : partNorm.includes('bảng đồng') || partNorm.includes('bảng tên')
                        ? '/src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg'
                        : partNorm.includes('hộp') || partNorm.includes('epe')
                          ? '/src/assets/images/sup_navy_epe_daiky_1796104138018.jpg'
                          : '/src/assets/images/sup_resin_charms_raw_1796040174621.jpg';
          await saveSupplier({
            name: is1688 ? 'Xưởng nguồn 1688 đề xuất' : 'Xưởng gia công VN theo BOM',
            material: bom.part,
            channelType: is1688 ? '1688' : 'vn',
            channelDetail: `${bom.source} · Theo BOM ${activeProduct.sku}`,
            region: is1688 ? 'Quảng Đông / Chiết Giang (TQ)' : 'Hà Nội / TP.HCM (VN)',
            category: bom.source || 'Vật tư BOM',
            keywordOrContact: `${bom.part} OEM ${activeProduct.dimensions || ''}`.trim(),
            moq: '30 – 50 bộ',
            unitPriceRange: `${Number(bom.cost || 0).toLocaleString('vi-VN')}đ / đơn vị`,
            shippingMethod: is1688 ? 'Line bộ TQ-VN' : 'Giao nhanh nội địa',
            leadTime: is1688 ? '7–12 ngày' : '3–5 ngày',
            oemSupport: true,
            qualityRating: 'Ước tính từ BOM',
            verificationStatus: 'estimated',
            riskNote: 'Kiểm tra mẫu thực tế & đối chiếu đúng kích thước trước khi chốt lô.',
            productSkus: [activeProduct.sku],
            targetImageUrl: defaultImg,
            techSpecs: [
              `• Hạng mục BOM: ${bom.part}`,
              `• Áp dụng SKU: ${activeProduct.sku} (${activeProduct.dimensions})`,
              `• Chất liệu định hướng: ${activeProduct.productDna?.materials || 'Theo Product DNA'}`,
              `• Mức giá mục tiêu BOM: ${Number(bom.cost || 0).toLocaleString('vi-VN')}đ`,
            ].join('\n'),
          });
          createdCount++;
        }
      }

      if (createdCount === 0 && linkedCount === 0) {
        onToast(`Tất cả vật tư BOM của ${activeProduct.sku} đã có sẵn trong Danh bạ NCC.`);
      } else {
        onToast(
          `Đã đồng bộ BOM ${activeProduct.sku}: tạo mới ${createdCount} vật tư & liên kết ${linkedCount} NCC sẵn có.`,
        );
      }
    } finally {
      setBomSyncing(false);
    }
  };

  const handleGenerateDiscoveryAi = async (customPrompt?: string) => {
    const promptText =
      (customPrompt ?? aiSeasonPrompt).trim() ||
      'Đề xuất 3 mẫu sản phẩm mới kết hợp Charm Resin (tốt nghiệp, cung hoàng đạo, Noel/Tết, couple) và Lũa linh sam / Moss Art';
    setAiDiscLoading(true);
    try {
      const json = await postApiJson<{
        data?: {ideas?: Array<Omit<DiscoveryIdea, 'id' | 'ownerId' | 'workspaceId' | 'status'>>};
        error?: string;
      }>(
        '/api/ai/research-product',
        {
          mode: 'seasonal_concepts',
          prompt: promptText,
          context: {brand: brandDna.brandName, activeProduct: activeProduct.name},
        },
        {
          gasFn: 'aiResearchProduct',
          label: 'AI Đề xuất Ý tưởng Mùa vụ',
        },
      );
      if (!json.data?.ideas) {
        onToast(json.error || 'Không tạo được ý tưởng sản phẩm mới.');
        return;
      }
      for (const idea of json.data.ideas) {
        await saveDiscovery({
          title: idea.title,
          niche: idea.niche || 'Resin Charms',
          seasonTag: idea.seasonTag || 'Quanh năm',
          targetPriceVnd: Number(idea.targetPriceVnd || 349000),
          estimatedCostVnd: Number(idea.estimatedCostVnd || 165000),
          demandScore: Number(idea.demandScore || 85),
          summary: idea.summary || '',
          suggestedMaterials: Array.isArray(idea.suggestedMaterials) ? idea.suggestedMaterials : [],
          status: 'idea',
        });
      }
      setAiSeasonPrompt('');
      onToast(`AI đã thêm ${json.data.ideas.length} ý tưởng sản phẩm mới vào Discovery.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Lỗi kết nối AI.');
    } finally {
      setAiDiscLoading(false);
    }
  };

  const handleConvertIdeaToWorkspace = async (idea: DiscoveryIdea) => {
    const prodId = generateSafeId('prod');
    const sku = `TDM-${idea.niche.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X')}-${Date.now().toString().slice(-3)}`;
    await createProductWorkspace({
      id: prodId,
      sku,
      name: idea.title,
      category: idea.niche,
      status: 'research',
      dimensions: '10×10cm / 12×12cm',
      supplierSummary: '1688 + Xưởng gia công VN',
      costPrice: idea.estimatedCostVnd || 165000,
      sellingPrice: idea.targetPriceVnd || 349000,
      competitorPriceRange: `${Math.round((idea.targetPriceVnd || 349000) * 1.25).toLocaleString('vi-VN')}đ`,
      minStock: 6,
      initialStock: 15,
      productDna: {
        positioning: `${idea.niche} · Dịp ${idea.seasonTag}`,
        targetAudience: 'Khách hàng tìm quà tặng decor cá nhân hóa theo mùa & dịp đặc biệt',
        usp: idea.summary.slice(0, 180),
        materials: (idea.suggestedMaterials || []).join(', ') || 'Rêu bảo tồn, charm resin, gỗ óc chó',
        colorPalette: `${brandDna.primaryColor}, ${brandDna.accentColor}`,
        packagingSpecs: brandDna.packagingStandard,
        toneOfVoice: brandDna.voiceTone,
        lightingAndDetail: 'Ánh sáng 3000K vàng ấm tự nhiên',
      },
      financeConfig: {...DEFAULT_FINANCE_CONFIG},
      bomItems: [
        {id: `${prodId}-b1`, part: 'Phôi chính & Vật liệu nền', source: '1688', cost: Math.round((idea.estimatedCostVnd || 165000) * 0.55)},
        {id: `${prodId}-b2`, part: 'Gia công & Hộp quà Navy VN', source: 'Xưởng VN', cost: Math.round((idea.estimatedCostVnd || 165000) * 0.45)},
      ],
      budgetLines: [
        {
          id: `${prodId}-bud1`,
          category: 'Nhập hàng',
          item: `Lô thử nghiệm ${sku} (15 bộ)`,
          amount: (idea.estimatedCostVnd || 165000) * 15,
          note: `Chuyển từ Discovery (${idea.seasonTag})`,
        },
      ],
      competitors: [...activeProduct.competitors],
      highlights: [idea.summary],
      qcState: {},
      roadmapDone: {},
      roadmapNotes: {},
      roadmapCustomTasks: [],
    });
    await saveDiscovery({...idea, status: 'converted', linkedProductId: prodId});
    setActiveProductScope(prodId);
    onToast(`Đã chuyển ý tưởng thành Product Workspace: ${sku}`);
  };

  const matchesProductScope = (sup: SupplierEntry): boolean => {
    if (activeProductScope === 'global' || supplierScopeOverride === 'all') return true;
    const skuList = sup.productSkus || [];
    if (skuList.includes('ALL') || skuList.includes(activeProduct.sku)) return true;
    const text = `${sup.material} ${sup.channelDetail} ${sup.techSpecs || ''}`.toLowerCase();
    return text.includes(activeProduct.sku.toLowerCase());
  };

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (!matchesProductScope(s)) return false;
      if (supplierFilter === '1688') return s.channelType === '1688' || s.channelType === 'hybrid';
      if (supplierFilter === 'vn') return s.channelType === 'vn' || s.channelType === 'hybrid';
      if (supplierFilter === 'verified_quote') return s.verificationStatus === 'verified_quote';
      return true;
    });
  }, [suppliers, supplierFilter, activeProductScope, supplierScopeOverride, activeProduct.sku]);

  const filteredDiscoveries = useMemo(() => {
    const seasonObj = SEASON_FILTER_GROUPS.find((g) => g.key === seasonFilter);
    return discoveries.filter((d) => {
      const matchNiche = nicheFilter === 'all' || d.niche.toLowerCase().includes(nicheFilter.toLowerCase());
      if (!matchNiche) return false;
      if (!seasonObj || seasonObj.key === 'all') return true;
      const haystack = `${d.seasonTag} ${d.title} ${d.summary}`.toLowerCase();
      return seasonObj.keywords.some((kw) => haystack.includes(kw));
    });
  }, [discoveries, nicheFilter, seasonFilter]);

  const matchEventToSeasonKey = (ev: SeasonalEvent): string => {
    const text = `${ev.name} ${ev.timing}`.toLowerCase();
    for (const grp of SEASON_FILTER_GROUPS) {
      if (grp.key === 'all') continue;
      if (grp.keywords.some((kw) => text.includes(kw))) return grp.key;
    }
    return 'all';
  };

  const handleFilterDiscoveryByEvent = (ev: SeasonalEvent) => {
    const matchedKey = matchEventToSeasonKey(ev);
    setSeasonFilter(matchedKey);
    setNicheFilter('all');
    discoveryTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    onToast(`Đang lọc Concept phù hợp cho dịp: ${ev.name}`);
  };

  const handleQuickCreateIdeaFromEvent = async (ev: SeasonalEvent) => {
    await saveDiscovery({
      title: `${ev.suggestedConcepts[0] || ev.name} — Bản theo mùa`,
      niche: ev.suggestedConcepts.join(' ').toLowerCase().includes('lũa')
        ? 'Gỗ lũa'
        : ev.suggestedConcepts.join(' ').toLowerCase().includes('moss')
          ? 'Moss Art'
          : 'Resin Charms',
      seasonTag: ev.name,
      targetPriceVnd: 379000,
      estimatedCostVnd: 175000,
      demandScore: 90,
      summary: `${ev.targetAngles.join('. ')}. Chủ động chốt phôi 1688 & chạy Studio trước ${ev.peakLeadDays} ngày.`,
      suggestedMaterials: [...ev.suggestedConcepts, 'Hộp cứng Navy THE DAIKY MIX', 'Bảng đồng khắc tên'],
      status: 'idea',
    });
    const matchedKey = matchEventToSeasonKey(ev);
    if (matchedKey !== 'all') setSeasonFilter(matchedKey);
    discoveryTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    onToast(`Đã thêm Concept "${ev.name}" vào danh sách Discovery.`);
  };

  return (
    <div className="space-y-5">
      {/* Module Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
          {[
            {key: 'market_qc', label: `01. Đối thủ & QC (${activeProduct.sku})`, icon: ShieldCheck},
            {key: 'suppliers', label: `02. Danh bạ Nhà cung cấp (${filteredSuppliers.length})`, icon: Store},
            {key: 'discovery', label: `03. Product Discovery & Lịch Mùa Vụ (${discoveries.length})`, icon: Compass},
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setSubTab(t.key as ResearchSubTab)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                  subTab === t.key ? 'bg-[#0F172A] text-[#FFFFFF]' : 'text-[#0F172A]/70 hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tab 1: Competitor Matrix + QC Checklist (Scoped to activeProduct) */}
      {subTab === 'market_qc' && (
        <div className="space-y-6">
          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  01. Phân tích thị trường & So sánh đối thủ — {activeProduct.sku}
                </h2>
                <p className="text-xs text-[#0F172A]/65 mt-0.5">
                  {activeProduct.name} · Giá bán mục tiêu {activeProduct.sellingPrice.toLocaleString('vi-VN')}đ (Đối thủ: {activeProduct.competitorPriceRange || 'Chưa cập nhật'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCompetitorModal()}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm tiêu chí so sánh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px]">
                <thead>
                  <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                    <th className="py-3 px-4 w-[180px]">Tiêu chí cạnh tranh</th>
                    <th className="py-3 px-4">Đối thủ chính</th>
                    <th className="py-3 px-4">Shop phổ thông Shopee</th>
                    <th className="py-3 px-4 bg-[#1E293B]">Giải pháp THE DAIKY MIX</th>
                    <th className="py-3 px-3 text-right w-[88px]">Sửa / Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                  {activeProduct.competitors.map((row, idx) => (
                    <tr key={`${row.criterion}-${idx}`} className="hover:bg-[#0F172A]/[0.02]">
                      <td className="py-3 px-4 font-bold text-[#0F172A]">{row.criterion}</td>
                      <td className="py-3 px-4 text-[#0F172A]/75">{row.competitorPrimary}</td>
                      <td className="py-3 px-4 text-[#0F172A]/65">{row.competitorGeneric}</td>
                      <td className="py-3 px-4 font-semibold text-[#0F172A] bg-[#0F172A]/[0.025]">
                        {row.theDaikyMix}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openCompetitorModal(idx)}
                            title="Sửa tiêu chí so sánh"
                            className="p-1.5 rounded-md border border-[#0F172A]/15 text-[#0F172A]/70 hover:border-[#0F172A] hover:text-[#0F172A]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCompetitorRow(idx)}
                            title="Xóa tiêu chí so sánh"
                            className="p-1.5 rounded-md border border-[#0F172A]/15 text-[#0F172A]/55 hover:border-[#DC2626] hover:text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {activeProduct.competitors.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-xs text-[#0F172A]/55">
                        Chưa có tiêu chí so sánh nào. Bấm "Thêm tiêu chí so sánh" để nhập bảng phân tích đối thủ.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#0F172A]/10">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0F172A]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    02. Quy trình kiểm định chất lượng (QC) 5 bước — {activeProduct.sku}
                  </h2>
                  <p className="text-xs text-[#0F172A]/65 mt-0.5">
                    Tiến độ kiểm tra lô hiện tại: <strong className="tabular-nums">{qcDoneCount}/{QC_CHECKLIST.length}</strong> bước đạt chuẩn (đồng bộ Real-time)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetQc}
                  className="px-3 py-1.5 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap shrink-0"
                >
                  Đặt lại QC
                </button>
                <button
                  type="button"
                  onClick={downloadQcCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Checklist QC (.csv)</span>
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#0F172A]/10 mt-1">
              {QC_CHECKLIST.map((item) => {
                const done = Boolean(checkedQc[item.id]);
                return (
                  <label
                    key={item.id}
                    className="py-3.5 flex items-start gap-3.5 cursor-pointer hover:bg-[#0F172A]/[0.02] px-2 rounded-md transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => toggleQc(item.id)}
                      className="mt-0.5 w-4 h-4 accent-[#0F172A] rounded cursor-pointer shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-bold ${
                            done ? 'line-through text-[#0F172A]/45' : 'text-[#0F172A]'
                          }`}
                        >
                          {item.step}
                        </span>
                        <span className="text-xs font-mono text-[#0F172A]/65">
                          Dung sai: {item.tolerance} · Dụng cụ: {item.tools}
                        </span>
                      </div>
                      <p className="text-xs text-[#0F172A]/75 mt-1 leading-relaxed">{item.criteria}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Sub-tab 2: Supplier Directory CRUD + Target Photo + Detailed Tech Specs */}
      {subTab === 'suppliers' && (
        <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#0F172A]/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Store className="w-4 h-4 text-[#0F172A]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Danh bạ Nguồn hàng sỉ, Ảnh mẫu & Thông số gửi NCC
                  </h2>
                  <p className="text-xs text-[#0F172A]/65 mt-0.5">
                    Quản lý tên vật tư, kênh mua 1688/VN, từ khóa, <strong className="text-[#0F172A]">ảnh đạt mục tiêu</strong> và <strong className="text-[#0F172A]">thông số kỹ thuật đa dạng</strong> đồng bộ theo từng sản phẩm hoặc toàn dự án.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeProductScope !== 'global' && (
                  <button
                    type="button"
                    disabled={bomSyncing}
                    onClick={handleSyncSuppliersFromBom}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#0F172A]/25 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${bomSyncing ? 'animate-spin' : ''}`} />
                    <span>Đồng bộ vật tư từ BOM {activeProduct.sku}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openSupplierModal()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm Nhà cung cấp</span>
                </button>
              </div>
            </div>

            {/* Scope + Source Channel Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#0F172A]/5 rounded-lg">
                {[
                  {key: 'all', label: 'Tất cả nguồn'},
                  {key: '1688', label: 'Nhập 1688'},
                  {key: 'vn', label: 'Xưởng VN'},
                  {key: 'verified_quote', label: 'Đã xác minh'},
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setSupplierFilter(tab.key as typeof supplierFilter)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      supplierFilter === tab.key
                        ? 'bg-[#0F172A] text-[#FFFFFF]'
                        : 'text-[#0F172A]/65 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs">
                {activeProductScope === 'global' ? (
                  <span className="px-2.5 py-1 rounded-md bg-[#0F172A]/5 font-semibold text-[#0F172A]">
                    Phạm vi Global: Hiển thị vật tư cho toàn bộ {products.length} sản phẩm
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setSupplierScopeOverride('auto')}
                      className={`px-2.5 py-1 rounded-md font-semibold border ${
                        supplierScopeOverride === 'auto'
                          ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                          : 'bg-[#FFFFFF] text-[#0F172A]/70 border-[#0F172A]/20'
                      }`}
                    >
                      Vật tư của {activeProduct.sku}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupplierScopeOverride('all')}
                      className={`px-2.5 py-1 rounded-md font-semibold border ${
                        supplierScopeOverride === 'all'
                          ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                          : 'bg-[#FFFFFF] text-[#0F172A]/70 border-[#0F172A]/20'
                      }`}
                    >
                      Tất cả sản phẩm ({suppliers.length})
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1320px]">
              <thead>
                <tr className="bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wide">
                  <th className="py-2.5 px-3.5 w-[210px]">Vật tư / Nhà cung cấp</th>
                  <th className="py-2.5 px-3 w-[126px]">Ảnh đạt mục tiêu</th>
                  <th className="py-2.5 px-3.5 w-[310px]">Thông số kỹ thuật gửi NCC</th>
                  <th className="py-2.5 px-3.5 w-[180px]">Kênh & Khu vực</th>
                  <th className="py-2.5 px-3 w-[180px]">Từ khóa / Liên hệ</th>
                  <th className="py-2.5 px-3 w-[140px]">MOQ & Lead time</th>
                  <th className="py-2.5 px-3 w-[155px]">Đơn giá & Xác minh</th>
                  <th className="py-2.5 px-3.5 w-[170px]">Rủi ro & Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0F172A]/10 text-[13px]">
                {filteredSuppliers.map((sup) => {
                  const resolvedImg = resolveAssetSrc(sup.targetImageUrl || '');
                  const skuBadges = sup.productSkus?.length ? sup.productSkus : ['ALL'];
                  const variants = Array.isArray(sup.variants) ? sup.variants : [];
                  return (
                    <React.Fragment key={sup.id}>
                      <tr className="hover:bg-[#0F172A]/[0.02] align-top bg-white">
                        {/* 1. Vật tư & SKU badges */}
                        <td className="py-3 px-3.5">
                          <div className="font-bold text-[#0F172A]">{sup.material}</div>
                          <div className="text-xs text-[#0F172A]/65 mt-0.5">
                            {sup.name} · {sup.category} {sup.oemSupport ? '· OEM/CNC' : ''}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {skuBadges.map((sku) => (
                              <span
                                key={sku}
                                className="inline-block px-1.5 py-0.5 rounded bg-[#0F172A]/7 text-[10px] font-mono font-semibold text-[#0F172A]/80"
                              >
                                {sku === 'ALL' ? 'Mọi sản phẩm' : sku}
                              </span>
                            ))}
                            {variants.length > 0 && (
                              <span className="inline-block px-1.5 py-0.5 rounded bg-teal-50 border border-teal-200 text-[10px] font-mono font-semibold text-teal-800">
                                {variants.length} biến thể kích thước
                              </span>
                            )}
                          </div>
                        </td>

                        {/* 2. Ảnh đạt mục tiêu */}
                        <td className="py-3 px-3">
                          {resolvedImg ? (
                            <button
                              type="button"
                              onClick={() => {
                                setLightboxVariant(null);
                                setLightboxSupplier(sup);
                              }}
                              className="group relative w-20 h-20 rounded-lg overflow-hidden border border-[#0F172A]/18 bg-[#F8FAFC] block"
                              title="Bấm để phóng to ảnh đạt mục tiêu"
                            >
                              <img
                                src={resolvedImg}
                                alt={sup.material}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-[#0F172A]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#FFFFFF]">
                                <ZoomIn className="w-4 h-4" />
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openSupplierModal(sup)}
                              className="w-20 h-20 rounded-lg border border-dashed border-[#0F172A]/25 flex flex-col items-center justify-center text-[10px] text-[#0F172A]/55 hover:border-[#0F172A]"
                            >
                              <ImageIcon className="w-4 h-4 mb-0.5" />
                              <span>Gắn ảnh</span>
                            </button>
                          )}
                        </td>

                        {/* 3. Thông số kỹ thuật gửi NCC */}
                        <td className="py-3 px-3.5 text-xs">
                          <div className="bg-[#0F172A]/[0.03] border border-[#0F172A]/10 rounded-md p-2 text-[11px] leading-relaxed text-[#0F172A]/85 whitespace-pre-line max-h-28 overflow-y-auto">
                            {sup.techSpecs?.trim() || 'Chưa bổ sung thông số chi tiết. Bấm Sửa hoặc chèn mẫu.'}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyInquiryToSupplier(sup)}
                            className="mt-1.5 inline-flex items-center gap-1 px-2 py-1 rounded border border-[#0F172A]/20 bg-[#FFFFFF] hover:border-[#0F172A] text-[11px] font-semibold text-[#0F172A]"
                          >
                            {copiedId === `spec-${sup.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-[#16A34A]" />
                                <span>Đã copy gửi NCC</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy trọn bộ gửi NCC</span>
                              </>
                            )}
                          </button>
                        </td>

                        {/* 4. Kênh & Khu vực */}
                        <td className="py-3 px-3.5 text-xs text-[#0F172A]/75">
                          <div className="font-medium text-[#0F172A]">{sup.channelDetail}</div>
                          <div className="text-[11px] text-[#0F172A]/55 mt-0.5">
                            {sup.region} · {sup.shippingMethod}
                          </div>
                        </td>

                        {/* 5. Từ khóa / Liên hệ */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <code className="font-mono text-xs text-[#0F172A] bg-[#0F172A]/5 px-2 py-1 rounded max-w-[140px] truncate">
                              {sup.keywordOrContact || '—'}
                            </code>
                            {sup.keywordOrContact && (
                              <button
                                type="button"
                                onClick={() => handleCopy(sup.id, sup.keywordOrContact)}
                                title="Copy từ khóa / liên hệ"
                                className="p-1.5 rounded-md border border-[#0F172A]/15 hover:border-[#0F172A]"
                              >
                                {copiedId === sup.id ? (
                                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 6. MOQ & Lead time */}
                        <td className="py-3 px-3 text-xs tabular-nums">
                          <div className="font-semibold text-[#0F172A]">MOQ: {sup.moq}</div>
                          <div className="text-[#0F172A]/60 mt-0.5">Lead time: {sup.leadTime}</div>
                        </td>

                        {/* 7. Đơn giá & Xác minh */}
                        <td className="py-3 px-3 text-xs">
                          <div className="font-bold tabular-nums text-[#0F172A]">{sup.unitPriceRange}</div>
                          <div
                            className={`text-[11px] font-semibold mt-0.5 ${
                              sup.verificationStatus === 'verified_quote'
                                ? 'text-[#16A34A]'
                                : sup.verificationStatus === 'sample_ordered'
                                  ? 'text-[#2563EB]'
                                  : 'text-[#D97706]'
                            }`}
                          >
                            {sup.verificationStatus === 'verified_quote'
                              ? '● Báo giá đã xác minh'
                              : sup.verificationStatus === 'sample_ordered'
                                ? '● Đã đặt hàng mẫu'
                                : '● Ước tính tham khảo'}
                          </div>
                        </td>

                        {/* 8. Rủi ro & Thao tác */}
                        <td className="py-3 px-3.5 text-xs">
                          <div className="text-[#0F172A]/75 mb-2 line-clamp-3">{sup.riskNote}</div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openSupplierModal(sup)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#0F172A]/20 hover:border-[#0F172A] text-[11px] font-semibold"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Sửa</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                deleteSupplier(sup.id);
                                onToast('Đã xóa nhà cung cấp.');
                              }}
                              className="p-1 rounded border border-[#0F172A]/15 hover:border-[#DC2626] text-[#0F172A]/55 hover:text-[#DC2626]"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Variant Sub-rows */}
                      {variants.map((variant, vIdx) => {
                        const varImg = resolveAssetSrc(variant.targetImageUrl || sup.targetImageUrl || '');
                        return (
                          <tr
                            key={variant.id || `${sup.id}-v-${vIdx}`}
                            className="bg-[#F8FAFC] hover:bg-[#0F172A]/[0.03] align-top border-l-4 border-l-teal-600/70"
                          >
                            <td className="py-2.5 pl-6 pr-3.5">
                              <div className="flex items-start gap-1.5">
                                <span className="text-[11px] font-mono text-teal-700 font-bold shrink-0">
                                  ↳ #{vIdx + 1}
                                </span>
                                <div>
                                  <div className="text-xs font-bold text-[#0F172A]">{variant.name}</div>
                                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[#0F172A] text-[#FFFFFF] text-[10px] font-mono font-semibold">
                                      {variant.sku}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[10px] font-mono font-semibold">
                                      {variant.dimensions}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-2.5 px-3">
                              {varImg ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLightboxSupplier(sup);
                                    setLightboxVariant(variant);
                                  }}
                                  className="group relative w-16 h-16 rounded-md overflow-hidden border border-[#0F172A]/18 bg-white block"
                                  title={`Phóng to ảnh mẫu: ${variant.name}`}
                                >
                                  <img
                                    src={varImg}
                                    alt={variant.name}
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute inset-0 bg-[#0F172A]/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#FFFFFF]">
                                    <ZoomIn className="w-3.5 h-3.5" />
                                  </span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#0F172A]/40">—</span>
                              )}
                            </td>

                            <td className="py-2.5 px-3.5 text-xs">
                              <div className="text-[11px] text-[#0F172A]/85 leading-relaxed">
                                {variant.techSpecs || 'Theo tiêu chuẩn chung của vật tư'}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyVariantInquiry(sup, variant)}
                                className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded border border-teal-600/30 bg-white hover:border-teal-700 text-[10px] font-semibold text-teal-800"
                              >
                                {copiedId === `var-${variant.id}` ? (
                                  <>
                                    <Check className="w-3 h-3 text-[#16A34A]" />
                                    <span>Đã copy biến thể</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy thông số biến thể</span>
                                  </>
                                )}
                              </button>
                            </td>

                            <td className="py-2.5 px-3.5 text-[11px] text-[#0F172A]/60">
                              Cùng NCC: <span className="font-semibold text-[#0F172A]/80">{sup.name}</span>
                            </td>

                            <td className="py-2.5 px-3 text-[11px] font-mono text-[#0F172A]/60">
                              SKU: {variant.sku}
                            </td>

                            <td className="py-2.5 px-3 text-[11px] tabular-nums">
                              <div className="font-semibold text-[#0F172A]">MOQ: {variant.moq}</div>
                              <div className="text-[#0F172A]/60">Lead: {variant.leadTime}</div>
                            </td>

                            <td className="py-2.5 px-3 text-[11px] font-bold tabular-nums text-teal-800">
                              {variant.unitPriceRange}
                            </td>

                            <td className="py-2.5 px-3.5 text-[11px] text-[#0F172A]/55">
                              Biến thể chuẩn QC THE DAIKY MIX
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
                {filteredSuppliers.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 px-4 text-center text-xs text-[#0F172A]/60">
                      Chưa có nhà cung cấp riêng cho bộ lọc hiện tại. Bấm "Đồng bộ vật tư từ BOM {activeProduct.sku}" hoặc "Thêm Nhà cung cấp".
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Sub-tab 3: Product Discovery & Full Vietnamese Seasonal Strategy Calendar */}
      {subTab === 'discovery' && (
        <div className="space-y-6">
          <section
            ref={discoveryTopRef}
            className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg p-5 space-y-4"
          >
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  Khám phá Sản phẩm mới & Chiến lược Ngách Thủ công / Decor
                </h2>
                <p className="text-xs text-[#0F172A]/65 mt-0.5">
                  Tổng hợp đầy đủ Concept theo mọi dịp lễ Việt Nam (Tết, Valentine, 08/03, 30/04, 01/06, Tốt nghiệp, Vu Lan, Trung Thu, 20/10, Halloween, 20/11, Noel, Sinh nhật) across Charm Resin, Gỗ lũa, Moss Art & Quà tặng.
                </p>
              </div>

              {/* Filter Row 1: Niche */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#0F172A]/60 uppercase mr-1">Ngách:</span>
                {['all', 'Resin Charms', 'Gỗ lũa', 'Moss Art', 'Quà tặng'].map((niche) => (
                  <button
                    key={niche}
                    type="button"
                    onClick={() => setNicheFilter(niche)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border ${
                      nicheFilter === niche
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/18 hover:border-[#0F172A]'
                    }`}
                  >
                    {niche === 'all' ? 'Tất cả ngách' : niche}
                  </button>
                ))}
              </div>

              {/* Filter Row 2: Vietnamese Holidays & Seasons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#0F172A]/60 uppercase mr-1">Mùa vụ:</span>
                {SEASON_FILTER_GROUPS.map((grp) => (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => setSeasonFilter(grp.key)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border ${
                      seasonFilter === grp.key
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A]/70 border-[#0F172A]/15 hover:border-[#0F172A]'
                    }`}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 bg-[#0F172A]/[0.03] border border-[#0F172A]/12 rounded-lg p-3">
              <input
                type="text"
                value={aiSeasonPrompt}
                onChange={(e) => setAiSeasonPrompt(e.target.value)}
                placeholder="VD: Gợi ý 3 sản phẩm Charm Resin Cung Hoàng Đạo + Lũa Linh Sam cho mùa Tốt nghiệp, 20/11 & Noel..."
                className="flex-1 min-w-[240px] px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
              />
              <button
                type="button"
                disabled={aiDiscLoading}
                onClick={() => handleGenerateDiscoveryAi()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{aiDiscLoading ? 'AI đang nghiên cứu...' : 'AI Gợi ý Concept Mới'}</span>
              </button>
            </div>

            {filteredDiscoveries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredDiscoveries.map((idea) => (
                  <div
                    key={idea.id}
                    className="border border-[#0F172A]/14 rounded-lg p-4 space-y-2.5 flex flex-col justify-between bg-[#FFFFFF]"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-[#0F172A]">
                          {idea.niche} · {idea.seasonTag}
                        </span>
                        <span className="font-mono font-bold text-[#16A34A] tabular-nums shrink-0">
                          Nhu cầu {idea.demandScore}/100
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A]">{idea.title}</h3>
                      <p className="text-xs text-[#0F172A]/75 leading-relaxed">{idea.summary}</p>
                      <div className="text-xs font-mono tabular-nums text-[#0F172A]">
                        Giá vốn dự kiến: <strong>{idea.estimatedCostVnd.toLocaleString('vi-VN')}đ</strong> · Giá bán:{' '}
                        <strong>{idea.targetPriceVnd.toLocaleString('vi-VN')}đ</strong>
                      </div>
                      <div className="text-[11px] text-[#0F172A]/60">
                        Vật tư: {idea.suggestedMaterials.join(' · ')}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#0F172A]/10 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#0F172A]/60 uppercase">
                        {idea.status === 'converted' ? 'Đã tạo Workspace' : idea.status}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConvertIdeaToWorkspace(idea)}
                          className="px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B]"
                        >
                          Khởi tạo Product Workspace
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDiscovery(idea.id)}
                          className="p-1.5 rounded-md border border-[#0F172A]/15 text-[#0F172A]/50 hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-[#0F172A]/20 rounded-lg p-6 text-center space-y-2">
                <p className="text-xs font-semibold text-[#0F172A]/70">
                  Không có Concept nào khớp đồng thời Ngách & Mùa vụ đang chọn.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setNicheFilter('all');
                    setSeasonFilter('all');
                  }}
                  className="px-3 py-1.5 rounded-md bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            )}
          </section>

          {/* Complete Vietnamese Seasonal Strategy Calendar (13 Milestones) */}
          <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0F172A]" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Lịch Chiến lược Sản phẩm Theo Mùa Vụ (Seasonal Calendar — {SEASONAL_STRATEGY_CALENDAR.length} Dịp Lễ Việt Nam)
                  </h2>
                  <p className="text-xs text-[#0F172A]/65">
                    Chủ động chốt phôi 1688 & lên chiến dịch Studio trước cao điểm 20–35 ngày cho mọi dịp lễ Việt Nam.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
              {SEASONAL_STRATEGY_CALENDAR.map((ev) => (
                <div
                  key={ev.id}
                  className="border border-[#0F172A]/12 rounded-lg p-3.5 space-y-2 text-xs flex flex-col justify-between bg-[#FFFFFF]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-[#0F172A]">{ev.name}</span>
                      <span className="font-mono text-[11px] font-semibold text-[#D97706] shrink-0">
                        Chốt trước {ev.peakLeadDays} ngày
                      </span>
                    </div>
                    <div className="text-[#0F172A]/60">{ev.timing}</div>
                    <div className="text-[#0F172A]/85">
                      <strong>Góc bán:</strong> {ev.targetAngles.join(' · ')}
                    </div>
                    <div className="text-[#0F172A]">
                      <strong>Concept gợi ý:</strong> {ev.suggestedConcepts.join(', ')}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#0F172A]/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleFilterDiscoveryByEvent(ev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#0F172A]/20 hover:border-[#0F172A] text-[11px] font-semibold text-[#0F172A]"
                    >
                      <ArrowUpRight className="w-3 h-3" />
                      <span>Lọc Concept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickCreateIdeaFromEvent(ev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0F172A] text-[#FFFFFF] hover:bg-[#1E293B] text-[11px] font-semibold"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tạo Concept dịp này</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Target Reference Image Lightbox */}
      {lightboxSupplier && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/70 p-4 flex items-center justify-center"
          onClick={() => {
            setLightboxSupplier(null);
            setLightboxVariant(null);
          }}
        >
          <div
            className="bg-[#FFFFFF] rounded-xl border border-[#0F172A]/20 max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#0F172A]/10 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  {lightboxVariant ? lightboxVariant.name : lightboxSupplier.material}
                </h3>
                <p className="text-xs text-[#0F172A]/60">
                  {lightboxVariant
                    ? `${lightboxVariant.sku} · ${lightboxVariant.dimensions} · ${lightboxVariant.unitPriceRange}`
                    : `Ảnh đạt mục tiêu QC · ${lightboxSupplier.name} (${lightboxSupplier.unitPriceRange})`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLightboxSupplier(null);
                  setLightboxVariant(null);
                }}
                className="p-1.5 rounded-md border border-[#0F172A]/15 hover:border-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <img
                src={resolveAssetSrc(
                  (lightboxVariant?.targetImageUrl || lightboxSupplier.targetImageUrl) || '',
                )}
                alt={lightboxVariant?.name || lightboxSupplier.material}
                className="w-full rounded-lg border border-[#0F172A]/12 object-cover max-h-80"
              />
              <div className="space-y-3 text-xs">
                <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {lightboxVariant ? 'Thông số biến thể gửi NCC' : 'Thông số kỹ thuật gửi NCC'}
                  </span>
                </div>
                <div className="bg-[#0F172A]/[0.03] border border-[#0F172A]/10 rounded-lg p-3 whitespace-pre-line leading-relaxed text-[#0F172A]/85 max-h-56 overflow-y-auto">
                  {lightboxVariant
                    ? [
                        `• Kích thước: ${lightboxVariant.dimensions}`,
                        `• MOQ: ${lightboxVariant.moq} · Lead time: ${lightboxVariant.leadTime}`,
                        `• Giá tham chiếu: ${lightboxVariant.unitPriceRange}`,
                        `• Yêu cầu kỹ thuật:\n${lightboxVariant.techSpecs}`,
                      ].join('\n')
                    : lightboxSupplier.techSpecs || 'Chưa có thông số.'}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    lightboxVariant
                      ? handleCopyVariantInquiry(lightboxSupplier, lightboxVariant)
                      : handleCopyInquiryToSupplier(lightboxSupplier)
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-semibold"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>
                    {lightboxVariant ? 'Copy thông số biến thể gửi NCC' : 'Copy trọn bộ thông số gửi NCC'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Add/Edit Modal */}
      {supplierModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 p-4 flex items-center justify-center overflow-y-auto">
          <form
            onSubmit={handleSaveSupplierForm}
            className="bg-[#FFFFFF] rounded-xl border border-[#0F172A]/15 max-w-3xl w-full p-5 space-y-4 text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#0F172A]/10 pb-2.5">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editingSupId ? 'Cập nhật Nhà cung cấp & Thông số' : 'Thêm Nhà cung cấp & Vật tư mới'}
              </h3>
              <button
                type="button"
                onClick={() => setSupplierModalOpen(false)}
                className="px-2.5 py-1 border border-[#0F172A]/20 rounded-md font-semibold"
              >
                Đóng
              </button>
            </div>

            {/* Applicable Products Checkboxes */}
            <div className="bg-[#0F172A]/[0.03] border border-[#0F172A]/12 rounded-lg p-3 space-y-2">
              <span className="font-bold text-[#0F172A] block">Áp dụng cho Sản phẩm (SKU)</span>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#0F172A]/20 bg-[#FFFFFF] cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={supProductSkus.includes('ALL')}
                    onChange={() => toggleModalSku('ALL')}
                    className="accent-[#0F172A]"
                  />
                  <span>Toàn bộ SP (Global)</span>
                </label>
                {products.map((p) => (
                  <label
                    key={p.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#0F172A]/20 bg-[#FFFFFF] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={!supProductSkus.includes('ALL') && supProductSkus.includes(p.sku)}
                      onChange={() => toggleModalSku(p.sku)}
                      className="accent-[#0F172A]"
                    />
                    <span className="font-mono font-semibold">{p.sku}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Tên xưởng / Shop nguồn *</span>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Vật tư cung cấp *</span>
                <input
                  type="text"
                  required
                  value={supMaterial}
                  onChange={(e) => setSupMaterial(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Kênh nhập</span>
                <select
                  value={supChannelType}
                  onChange={(e) => setSupChannelType(e.target.value as '1688' | 'vn' | 'hybrid')}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
                >
                  <option value="1688">1688 / Nhập khẩu TQ</option>
                  <option value="vn">Xưởng / Kho Việt Nam</option>
                  <option value="hybrid">Kết hợp 1688 + VN</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Trạng thái xác minh báo giá</span>
                <select
                  value={supVerification}
                  onChange={(e) => setSupVerification(e.target.value as SupplierEntry['verificationStatus'])}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF]"
                >
                  <option value="estimated">Ước tính tham khảo</option>
                  <option value="sample_ordered">Đã đặt hàng mẫu</option>
                  <option value="verified_quote">Báo giá đã xác minh thực tế</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Từ khóa tìm nguồn / SĐT / Link</span>
                <input
                  type="text"
                  value={supKeyword}
                  onChange={(e) => setSupKeyword(e.target.value)}
                  className="w-full px-3 py-2 font-mono border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Khu vực</span>
                <input
                  type="text"
                  value={supRegion}
                  onChange={(e) => setSupRegion(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">MOQ (Số lượng tối thiểu)</span>
                <input
                  type="text"
                  value={supMoq}
                  onChange={(e) => setSupMoq(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Đơn giá mục tiêu / báo giá</span>
                <input
                  type="text"
                  value={supPrice}
                  onChange={(e) => setSupPrice(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/75">Lead time giao hàng</span>
                <input
                  type="text"
                  value={supLeadTime}
                  onChange={(e) => setSupLeadTime(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
              <label className="flex items-center gap-2 pt-5 font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={supOem}
                  onChange={(e) => setSupOem(e.target.checked)}
                  className="accent-[#0F172A]"
                />
                <span>Hỗ trợ gia công OEM / Khắc logo riêng</span>
              </label>

              {/* Target Image Selector */}
              <div className="sm:col-span-2 border border-[#0F172A]/12 rounded-lg p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0F172A]">Ảnh đạt mục tiêu (gửi NCC đối chiếu)</span>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#0F172A]/25 bg-[#FFFFFF] cursor-pointer font-semibold hover:border-[#0F172A]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Tải ảnh từ máy</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadTargetImage}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  {supTargetImageUrl && (
                    <img
                      src={resolveAssetSrc(supTargetImageUrl)}
                      alt="Preview"
                      className="w-16 h-16 rounded-lg object-cover border border-[#0F172A]/15 shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    value={supTargetImageUrl}
                    onChange={(e) => setSupTargetImageUrl(e.target.value)}
                    placeholder="Dán link ảnh hoặc chọn nhanh từ Bộ ảnh Studio bên dưới..."
                    className="flex-1 px-3 py-2 border border-[#0F172A]/20 rounded-lg font-mono text-[11px]"
                  />
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {SUPPLIER_QUICK_GALLERY.map((asset) => {
                    const active = supTargetImageUrl === asset.src;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => setSupTargetImageUrl(asset.src)}
                        title={asset.title}
                        className={`w-12 h-12 rounded-md overflow-hidden border-2 shrink-0 ${
                          active ? 'border-[#0F172A]' : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={resolveAssetSrc(asset.src)}
                          alt={asset.title}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Technical Specs Editor + Templates */}
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0F172A]">Thông số kỹ thuật đa dạng gửi NCC</span>
                  <div className="flex flex-wrap gap-1">
                    {TECH_SPEC_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() =>
                          setSupTechSpecs((prev) => (prev.trim() ? `${prev.trim()}\n${tpl.specs}` : tpl.specs))
                        }
                        className="px-2 py-0.5 rounded bg-[#0F172A]/6 hover:bg-[#0F172A] hover:text-[#FFFFFF] text-[10px] font-semibold"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={supTechSpecs}
                  onChange={(e) => setSupTechSpecs(e.target.value)}
                  placeholder="Nhập kích thước mm, dung sai ±, độ dày vật liệu, nhiệt màu LED, quy cách đóng gói..."
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg leading-relaxed"
                />
              </div>

              {/* Variants Editor */}
              <div className="sm:col-span-2 border border-[#0F172A]/14 rounded-lg p-3 space-y-2.5 bg-[#0F172A]/[0.02]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#0F172A]">
                      Biến thể kích thước / quy cách ({supVariants.length})
                    </span>
                    <span className="block text-[11px] text-[#0F172A]/60">
                      Tách từng biến thể riêng biệt với kích thước mm, ảnh mẫu & đơn giá riêng cho NCC.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addEmptyVariantRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Thêm biến thể</span>
                  </button>
                </div>

                {supVariants.length > 0 && (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {supVariants.map((variant, idx) => (
                      <div
                        key={variant.id || idx}
                        className="bg-[#FFFFFF] border border-[#0F172A]/12 rounded-lg p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2"
                      >
                        <div className="sm:col-span-2 flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[11px] text-teal-800">
                            Biến thể #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeVariantRow(idx)}
                            className="text-[11px] text-rose-600 hover:underline font-semibold"
                          >
                            Xóa biến thể
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Tên biến thể (VD: Cube 10 Standard)"
                          value={variant.name}
                          onChange={(e) => updateVariantRow(idx, 'name', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Mã SKU (VD: TDM-CUBE-10)"
                          value={variant.sku}
                          onChange={(e) => updateVariantRow(idx, 'sku', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Kích thước D×R×C mm (VD: 100×100×100mm, ±0.8mm)"
                          value={variant.dimensions}
                          onChange={(e) => updateVariantRow(idx, 'dimensions', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs font-mono"
                        />
                        <input
                          type="text"
                          placeholder="Đơn giá ước tính / báo giá"
                          value={variant.unitPriceRange}
                          onChange={(e) => updateVariantRow(idx, 'unitPriceRange', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs"
                        />
                        <input
                          type="text"
                          placeholder="MOQ biến thể"
                          value={variant.moq}
                          onChange={(e) => updateVariantRow(idx, 'moq', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Lead time biến thể"
                          value={variant.leadTime}
                          onChange={(e) => updateVariantRow(idx, 'leadTime', e.target.value)}
                          className="px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs"
                        />
                        <input
                          type="text"
                          placeholder="URL ảnh mẫu riêng cho biến thể"
                          value={variant.targetImageUrl}
                          onChange={(e) => updateVariantRow(idx, 'targetImageUrl', e.target.value)}
                          className="sm:col-span-2 px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-[11px] font-mono"
                        />
                        <textarea
                          rows={2}
                          placeholder="Thông số kỹ thuật riêng gửi NCC..."
                          value={variant.techSpecs}
                          onChange={(e) => updateVariantRow(idx, 'techSpecs', e.target.value)}
                          className="sm:col-span-2 px-2.5 py-1.5 border border-[#0F172A]/18 rounded text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="block space-y-1 sm:col-span-2">
                <span className="font-semibold text-[#0F172A]/75">Lưu ý rủi ro & Ghi chú đàm phán</span>
                <textarea
                  rows={2}
                  value={supRisk}
                  onChange={(e) => setSupRisk(e.target.value)}
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#0F172A]/10">
              <button
                type="button"
                onClick={() => setSupplierModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#0F172A]/20 font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-bold"
              >
                Lưu Nhà cung cấp
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Competitor Criterion Add / Edit Modal */}
      {compModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/45 p-4 flex items-center justify-center">
          <form
            onSubmit={handleSaveCompetitorForm}
            className="bg-[#FFFFFF] border border-[#0F172A]/15 rounded-xl max-w-lg w-full p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#0F172A]/10 pb-3">
              <h3 className="text-sm font-bold text-[#0F172A]">
                {editingCompIdx !== null
                  ? `Sửa tiêu chí so sánh — ${activeProduct.sku}`
                  : `Thêm tiêu chí so sánh đối thủ — ${activeProduct.sku}`}
              </h3>
              <button
                type="button"
                onClick={() => setCompModalOpen(false)}
                className="w-7 h-7 rounded-md grid place-items-center text-[#0F172A]/60 hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]">Tiêu chí cạnh tranh *</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={compCriterion}
                  onChange={(e) => setCompCriterion(e.target.value)}
                  placeholder="VD: Chất liệu kính & độ bền đèn LED"
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/80">Đối thủ chính (Shop lớn / Mall)</span>
                <input
                  type="text"
                  value={compPrimary}
                  onChange={(e) => setCompPrimary(e.target.value)}
                  placeholder="VD: Giá 499k–699k, giao chậm 3–5 ngày"
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]/80">Shop phổ thông Shopee</span>
                <input
                  type="text"
                  value={compGeneric}
                  onChange={(e) => setCompGeneric(e.target.value)}
                  placeholder="VD: Nhựa mica mỏng, dây LED pin cúc áo"
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-[#0F172A]">Giải pháp / Ưu thế của THE DAIKY MIX *</span>
                <textarea
                  rows={2}
                  required
                  value={compDaikyMix}
                  onChange={(e) => setCompDaikyMix(e.target.value)}
                  placeholder="VD: Kính 3mm viền đen + nắp gỗ óc chó LED 3000K liền khối + khắc tên miễn phí"
                  className="w-full px-3 py-2 border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#0F172A]/10 text-xs">
              <button
                type="button"
                onClick={() => setCompModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#0F172A]/20 font-semibold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-bold hover:bg-[#1E293B]"
              >
                {editingCompIdx !== null ? 'Lưu cập nhật' : 'Thêm tiêu chí'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
