import React, {useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Film,
  ImagePlus,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Video,
} from 'lucide-react';
import {useWorkspace} from '../context/WorkspaceContext';
import {resolveAssetSrc, useGasAssetsReady} from '../utils/gasBridge';
import {
  type BrandOverlayPosition,
  exportBrandedVideo,
} from '../utils/brandedVideoExporter';
import {renderStudioProductVideo} from '../utils/studioReelRenderer';
import type {ProductWorkspace} from '../types/system';

interface MultiSkuVideoStudioProps {
  onToast: (msg: string) => void;
}

type VideoConceptArchetype =
  | 'conversion'
  | 'showcase'
  | 'lifestyle'
  | 'detail'
  | 'problem_solution';

interface IsolatedSkuPreset {
  pureProductImages: string[];
  hookOverlay: string;
  ctaLine: string;
  negativePrompt: string;
  promptsByArchetype: Record<VideoConceptArchetype, string>;
}

interface SkuFinishedVideoState {
  status: 'idle' | 'rendering_studio' | 'generating_ai' | 'stamping_logo' | 'extending' | 'ready' | 'error';
  mode?: 'studio_reel' | 'gemini_omni';
  playableUrl?: string;
  rawAiUrl?: string;
  fileExtension?: 'mp4' | 'webm';
  interactionId?: string | null;
  durationLabel?: string;
  resolutionLabel?: string;
  progressPct?: number;
  error?: string;
  requiresPaidKey?: boolean;
}

const ARCHETYPE_OPTIONS: Array<{key: VideoConceptArchetype; label: string}> = [
  {key: 'conversion', label: 'E. Conversion (Hook 3s + Bán hàng TikTok)'},
  {key: 'showcase', label: 'A. Product Showcase (Tổng thể sản phẩm)'},
  {key: 'lifestyle', label: 'C. Lifestyle Bàn Làm Việc 3000K'},
  {key: 'detail', label: 'D. Detail & Quality (Cận cảnh vật liệu)'},
  {key: 'problem_solution', label: 'B. Problem - Solution (Giải pháp quà tặng)'},
];

const SHARED_NEGATIVE_PROMPT =
  'CGI plastic sheen, cartoon texture, distorted proportions, warped or misspelled THE DAIKY MIX brass text, extra deformed fingers, unnatural flickering LED light, white tangled USB cord, blurry glass edges, extra unrequested gift boxes cluttering the frame.';

// Strictly pure standalone product photographs per SKU (no mixed giftboxes or cross-SKU clutter)
const ISOLATED_SKU_PRESETS: Record<string, IsolatedSkuPreset> = {
  'TDM-CUBE-12-PRO': {
    pureProductImages: [
      '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
      '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
    ],
    hookOverlay: 'Đèn tiểu cảnh rêu 12cm · Dimmer 3 mức sáng',
    ctaLine: 'Đặt bản LumiCube Pro 12cm tại giỏ hàng góc trái',
    negativePrompt: SHARED_NEGATIVE_PROMPT,
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 commercial product video focusing solely on the isolated 12x12x12cm black-edged frameless glass moss terrarium cube shown in the reference photograph. Slow hand tap on the concealed walnut wood lid dimmer activating warm 3000K LED glow across preserved reindeer moss, driftwood, and miniature bear charm, smooth dolly orbit past the brushed brass THE DAIKY MIX plaque on the navy base.',
      showcase:
        'Realistic 9:16 commercial studio showcase of the standalone 12x12x12cm glass moss terrarium cube. Smooth slow orbital push-in highlighting the walnut wood lid, black-trimmed beveled glass, natural preserved moss depths, and engraved brass THE DAIKY MIX plaque.',
      lifestyle:
        'Authentic evening home-office desk scene in 9:16 framing featuring the isolated 12x12cm LumiCube Pro glowing softly at warm 3000K next to a clean wooden desk surface at dusk.',
      detail:
        'Macro 9:16 detail sequence focusing exclusively on the preserved green moss textures, driftwood grain, 3mm glass corners, walnut lid, and crisp brass THE DAIKY MIX nameplate.',
      problem_solution:
        '9:16 conversion clip showing calm instant warm ambiance when switching on the dimmable 12x12cm LumiCube Pro on a dark study desk.',
    },
  },
  'TDM-CUBE-10': {
    pureProductImages: [
      '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
      '/src/assets/images/content_birthday_desk_reveal_1796371569538.jpg',
    ],
    hookOverlay: 'LumiCube 10cm · Khắc bảng đồng tên riêng 339k',
    ctaLine: 'Ghi tên cần khắc vào ghi chú đơn hàng',
    negativePrompt: SHARED_NEGATIVE_PROMPT,
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 vertical commercial video focusing solely on the isolated 10x10x10cm black-edged glass moss terrarium cube from the reference photo. Smooth macro glide past the crisp brushed brass THE DAIKY MIX / HANDCRAFTED CALM plaque on the navy wood base while the concealed walnut-lid 3000K LED illuminates the moss landscape.',
      showcase:
        '9:16 realistic commercial showcase of the standalone 10x10x10cm LumiCube moss terrarium cube, gentle handheld pan showcasing walnut wood LED lid and navy base.',
      lifestyle:
        'Cozy 9:16 evening desk scene featuring only the glowing 10cm LumiCube glass cube beside an open notebook in warm 3000K light.',
      detail:
        'Macro 9:16 inspection shot of the 10cm glass seams, concealed walnut LED diffuser, preserved reindeer moss, and brushed brass nameplate.',
      problem_solution:
        '9:16 product highlight showing clean hidden USB dimmer lighting and laser-engraved brass nameplate craftsmanship on the 10cm cube.',
    },
  },
  'TDM-DIY-KIT': {
    pureProductImages: [
      '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
    ],
    hookOverlay: 'Bộ Kit Tự Làm Đèn Rêu 15 Phút · 269k',
    ctaLine: 'Chọn Bộ Kit Tự Làm DIY ở giỏ hàng ngay',
    negativePrompt: SHARED_NEGATIVE_PROMPT,
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 vertical DIY product video based strictly on the standalone DIY kit flatlay photo. Natural hands gently picking up the stainless steel curved tweezers to place preserved green moss, pebbles, and miniature charm into the 10x10cm glass cube, placing the walnut LED lid on top and turning on warm 3000K glow.',
      showcase:
        '9:16 studio flatlay-to-hero motion highlighting each real accessory of the DIY moss cube kit neatly arranged on a clean light wood table.',
      lifestyle:
        'Relaxed weekend afternoon clip in 9:16 format of hands calmly crafting the DIY moss lamp on a sunlit wooden table.',
      detail:
        'Macro 9:16 close-up of curved stainless steel tweezers gripping preserved reindeer moss and placing decorative pebbles inside the glass cube.',
      problem_solution:
        '9:16 step-by-step clean assembly showing pre-portioned moss, gravel, and driftwood pouches assembling smoothly in minutes.',
    },
  },
  'TDM-AROMA-CRYSTAL': {
    pureProductImages: [
      '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
      '/src/assets/images/content_aroma_evening_diffuser_1796371551716.jpg',
    ],
    hookOverlay: 'Khuếch tán tinh dầu không nước · An toàn cạnh laptop',
    ctaLine: 'Đặt Đèn Thạch Anh LumiAroma kèm tinh dầu 30ml',
    negativePrompt: SHARED_NEGATIVE_PROMPT + ', ultrasonic mist steam spray, plastic water tank',
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 vertical product video focusing solely on the standalone LumiAroma borosilicate glass diffuser lamp filled with raw amber quartz crystals and pink Himalayan salt stones on the walnut & navy base with THE DAIKY MIX brass plaque. Natural hand slowly drops 3 drops of clear essential oil onto the warm 3000K glowing crystals (no steam).',
      showcase:
        '9:16 realistic studio orbit around the isolated LumiAroma crystal diffuser lamp glowing at warm 3000K with crisp light refracting through amber quartz.',
      lifestyle:
        'Calm 9:16 evening desk scene featuring the glowing LumiAroma crystal lamp next to a clean notebook, radiating soothing amber warmth.',
      detail:
        'Macro 9:16 shot of raw amber quartz crystal facets catching 3000K LED uplight inside thick borosilicate glass and the engraved brass plaque.',
      problem_solution:
        '9:16 waterless aromatherapy demonstration showing clean crystal oil diffusion without moisture or mist around wooden desks.',
    },
  },
  'TDM-SANDFLOW-LAMP': {
    pureProductImages: [
      '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
      '/src/assets/images/content_sandflow_night_relax_1796371553746.jpg',
    ],
    hookOverlay: 'Mỗi lần lật là 1 bức tranh cát núi 3D độc bản',
    ctaLine: 'Chốt ngay Đèn Tranh Cát 3D LumiSand Zen',
    negativePrompt: SHARED_NEGATIVE_PROMPT + ', clumped frozen sand, oval deformed frame',
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 vertical product video focusing solely on the isolated circular 18cm LumiSand Zen moving sand art lamp shown in the reference photo. Authentic hand rotates the clear round glass sand disc and places it onto the walnut 3000K LED base with brass THE DAIKY MIX plaque as fine navy, gold, and ivory mineral sand cascades slowly into sculpted 3D mountain ridges.',
      showcase:
        '9:16 serene commercial showcase of the standalone 18cm circular sandflow glass lamp glowing softly on its dark walnut LED base.',
      lifestyle:
        'Minimalist 9:16 evening desk relaxation shot focusing on the luminous circular moving sand lamp casting gentle warm light.',
      detail:
        'Macro 9:16 close-up through clear tempered glass of fine navy and gold sand curtains settling smoothly over micro-bubbles into layered dunes.',
      problem_solution:
        '9:16 calm visual reset: smoothly flipping the circular sand art frame over onto the 3000K LED base to watch natural sand dunes form.',
    },
  },
  'REF-CRYSTAL-B2B': {
    pureProductImages: [
      '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
      '/src/assets/images/content_k9_executive_desk_1796371553794.jpg',
    ],
    hookOverlay: 'Khối Pha Lê K9 Khắc Laser 3D · Ống Bút Gỗ B2B',
    ctaLine: 'Đặt mẫu hoặc báo giá quà tặng doanh nghiệp ngay',
    negativePrompt: SHARED_NEGATIVE_PROMPT + ', cloudy acrylic, deformed text',
    promptsByArchetype: {
      conversion:
        'Realistic 9:16 commercial video focusing solely on the standalone K9 optical crystal 3D laser-engraved block resting on its solid walnut wood touch base with integrated pen holder. Hand taps the base touch switch as warm uplighting illuminates the crisp 3D internal engraving inside the rectangular crystal.',
      showcase:
        '9:16 executive commercial orbit around the isolated K9 crystal block and solid walnut pen-holder LED base.',
      lifestyle:
        'Refined 9:16 executive wooden desk scene showcasing the luminous K9 3D crystal lamp with a sleek pen resting in its integrated walnut holder.',
      detail:
        'Macro 9:16 optical glass refraction shot highlighting sharp 3D internal laser points and oiled walnut grain.',
      problem_solution:
        '9:16 B2B gifting showcase demonstrating touch-activated warm lighting and custom corporate logo presentation on the walnut base.',
    },
  },
};

function buildIsolatedFallback(product: ProductWorkspace): IsolatedSkuPreset {
  const cover = product.coverImage || '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg';
  return {
    pureProductImages: [cover],
    hookOverlay: `${product.name.slice(0, 38)} · ${product.sellingPrice.toLocaleString('vi-VN')}đ`,
    ctaLine: `Đặt hàng mã ${product.sku} chính hãng THE DAIKY MIX`,
    negativePrompt: SHARED_NEGATIVE_PROMPT,
    promptsByArchetype: {
      conversion: `Realistic 9:16 vertical product video focusing solely on the isolated ${product.name} (${product.sku}, ${product.dimensions}) shown in the reference photograph. Warm 3000K studio lighting, authentic material textures, crisp silhouette.`,
      showcase: `Realistic 9:16 studio showcase orbiting slowly around the isolated ${product.name} on a clean wooden surface.`,
      lifestyle: `Realistic 9:16 evening lifestyle desk scene featuring only the isolated ${product.name} glowing softly at 3000K.`,
      detail: `Macro 9:16 commercial inspection shot of ${product.name} craftsmanship and finishes.`,
      problem_solution: `Realistic 9:16 product demonstration of ${product.name} in natural daily use.`,
    },
  };
}

export default function MultiSkuVideoStudio({onToast}: MultiSkuVideoStudioProps) {
  const {products, brandDna} = useWorkspace();
  useGasAssetsReady();

  const uploadRef = useRef<HTMLInputElement | null>(null);
  const candidateProducts = useMemo(() => {
    const active = products.filter((p) => p.status !== 'archived' && p.status !== 'discontinued');
    return active.length > 0 ? active : products;
  }, [products]);

  const [focusedSku, setFocusedSku] = useState<string>(
    () => candidateProducts[0]?.sku || 'TDM-CUBE-12-PRO',
  );
  const [selectedRefBySku, setSelectedRefBySku] = useState<Record<string, string>>({});
  const [uploadedPurePhotoBySku, setUploadedPurePhotoBySku] = useState<Record<string, string[]>>({});

  const [archetype, setArchetype] = useState<VideoConceptArchetype>('conversion');
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [durationSec, setDurationSec] = useState<10 | 12 | 15>(12);
  const [logoPosition, setLogoPosition] = useState<BrandOverlayPosition>('top-left-outro');
  const [showSkuFooter, setShowSkuFooter] = useState(true);

  const [promptOverrides, setPromptOverrides] = useState<Record<string, string>>({});
  const [hookOverrides, setHookOverrides] = useState<Record<string, string>>({});
  const [videoStates, setVideoStates] = useState<Record<string, SkuFinishedVideoState>>({});

  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStatusLine, setBatchStatusLine] = useState('');
  const stopBatchRef = useRef(false);

  const activeSkuProduct = useMemo(
    () => candidateProducts.find((p) => p.sku === focusedSku) || candidateProducts[0],
    [candidateProducts, focusedSku],
  );

  const getPreset = (product: ProductWorkspace): IsolatedSkuPreset =>
    ISOLATED_SKU_PRESETS[product.sku] || buildIsolatedFallback(product);

  const getCandidateSinglePhotos = (product: ProductWorkspace): string[] => {
    const preset = getPreset(product);
    const list: string[] = [];
    const seen = new Set<string>();
    const add = (src?: string) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      list.push(src);
    };
    add(product.coverImage);
    preset.pureProductImages.forEach(add);
    (uploadedPurePhotoBySku[product.sku] || []).forEach(add);
    return list;
  };

  const getSelectedSinglePhoto = (product: ProductWorkspace): string => {
    const photos = getCandidateSinglePhotos(product);
    const chosen = selectedRefBySku[product.sku];
    return chosen && photos.includes(chosen) ? chosen : photos[0];
  };

  const handleUploadSingleProductPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSkuProduct) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      const sku = activeSkuProduct.sku;
      setUploadedPurePhotoBySku((prev) => ({
        ...prev,
        [sku]: [dataUrl, ...(prev[sku] || [])],
      }));
      setSelectedRefBySku((prev) => ({...prev, [sku]: dataUrl}));
      onToast(`Đã gắn ảnh sản phẩm riêng cho ${sku}.`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Mode 1: Deterministic Studio Video Renderer (Always produces finished branded video from the single isolated photo)
  const handleCreateStudioFinishedVideo = async (product: ProductWorkspace): Promise<boolean> => {
    const preset = getPreset(product);
    const singlePhoto = getSelectedSinglePhoto(product);
    const hookText = (hookOverrides[product.sku] ?? preset.hookOverlay).trim();

    setVideoStates((prev) => ({
      ...prev,
      [product.sku]: {
        status: 'rendering_studio',
        mode: 'studio_reel',
        progressPct: 1,
        error: undefined,
      },
    }));

    try {
      const result = await renderStudioProductVideo({
        productImageUrl: resolveAssetSrc(singlePhoto),
        sku: product.sku,
        productTitle: product.name,
        sellingPriceVnd: product.sellingPrice,
        dimensions: product.dimensions,
        highlights: product.highlights,
        hookOverlay: hookText,
        ctaLine: preset.ctaLine,
        brandName: brandDna.brandName || 'THE DAIKY MIX',
        brandTagline: 'HANDCRAFTED CALM',
        customLogoDataUrl: brandDna.logoDataUrl,
        aspectRatio,
        durationSec,
        logoPosition,
        showSkuFooter,
        onProgress: (pct) => {
          setVideoStates((prev) => ({
            ...prev,
            [product.sku]: {...prev[product.sku], progressPct: pct},
          }));
        },
      });

      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          status: 'ready',
          mode: 'studio_reel',
          playableUrl: result.url,
          fileExtension: result.extension,
          durationLabel: `${result.durationSec}s`,
          resolutionLabel: aspectRatio === '9:16' ? '720×1280' : '1280×720',
          progressPct: 100,
        },
      }));
      return true;
    } catch (err) {
      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          status: 'error',
          mode: 'studio_reel',
          error: err instanceof Error ? err.message : 'Không kết xuất được video từ ảnh sản phẩm.',
        },
      }));
      return false;
    }
  };

  // Mode 2: Generative AI Video via Gemini Omni 1.2 Flash (uses strictly 1 isolated product photo + stamps THE DAIKY MIX logo)
  const handleCreateAiFinishedVideo = async (product: ProductWorkspace): Promise<boolean> => {
    const preset = getPreset(product);
    const singlePhoto = getSelectedSinglePhoto(product);
    const prompt = (promptOverrides[product.sku] || preset.promptsByArchetype[archetype]).trim();
    const hookText = (hookOverrides[product.sku] ?? preset.hookOverlay).trim();

    setVideoStates((prev) => ({
      ...prev,
      [product.sku]: {
        status: 'generating_ai',
        mode: 'gemini_omni',
        error: undefined,
        requiresPaidKey: false,
      },
    }));

    try {
      const resp = await fetch('/api/ai/generate-video', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          sku: product.sku,
          productName: product.name,
          prompt,
          negativePrompt: preset.negativePrompt,
          aspectRatio,
          duration: `${durationSec}s`,
          resolution: '720p',
          referenceImages: [singlePhoto],
        }),
      });
      const data = (await resp.json()) as {
        videoDataUrl?: string;
        interactionId?: string;
        duration?: string;
        resolution?: string;
        error?: string;
        requiresPaidKey?: boolean;
      };

      if (!resp.ok || !data.videoDataUrl) {
        setVideoStates((prev) => ({
          ...prev,
          [product.sku]: {
            status: 'error',
            mode: 'gemini_omni',
            error: data.error || 'Model Gemini Omni chưa trả về video.',
            requiresPaidKey: Boolean(data.requiresPaidKey || resp.status === 402),
          },
        }));
        return false;
      }

      // Immediately stamp official THE DAIKY MIX brand logo onto the AI output to deliver finished branded video
      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          status: 'stamping_logo',
          mode: 'gemini_omni',
          rawAiUrl: data.videoDataUrl,
          interactionId: data.interactionId || null,
          progressPct: 5,
        },
      }));

      const branded = await exportBrandedVideo({
        videoUrl: data.videoDataUrl,
        sku: product.sku,
        productTitle: product.name,
        sellingPriceVnd: product.sellingPrice,
        hookOverlay: hookText,
        ctaLine: preset.ctaLine,
        brandName: brandDna.brandName || 'THE DAIKY MIX',
        brandTagline: 'HANDCRAFTED CALM',
        customLogoDataUrl: brandDna.logoDataUrl,
        position: logoPosition,
        showSkuFooter,
        onProgress: (pct) => {
          setVideoStates((prev) => ({
            ...prev,
            [product.sku]: {...prev[product.sku], progressPct: pct},
          }));
        },
      });

      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          status: 'ready',
          mode: 'gemini_omni',
          playableUrl: branded.url,
          rawAiUrl: data.videoDataUrl,
          fileExtension: branded.extension,
          interactionId: data.interactionId || null,
          durationLabel: data.duration || `${durationSec}s`,
          resolutionLabel: data.resolution || '720p',
          progressPct: 100,
        },
      }));
      return true;
    } catch (err) {
      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          status: 'error',
          mode: 'gemini_omni',
          error: err instanceof Error ? err.message : 'Lỗi kết nối máy chủ tạo video AI.',
        },
      }));
      return false;
    }
  };

  const handleExtendAiVideo = async (product: ProductWorkspace) => {
    const cur = videoStates[product.sku];
    if (!cur?.interactionId) return;
    const preset = getPreset(product);
    const hookText = (hookOverrides[product.sku] ?? preset.hookOverlay).trim();

    setVideoStates((prev) => ({
      ...prev,
      [product.sku]: {...prev[product.sku], status: 'extending', error: undefined},
    }));

    try {
      const resp = await fetch('/api/ai/extend-video', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          previousInteractionId: cur.interactionId,
          aspectRatio,
          duration: '10s',
          prompt: `Continue smoothly showcasing only ${product.name} in warm 3000K lighting with authentic commercial framing.`,
        }),
      });
      const data = (await resp.json()) as {
        videoDataUrl?: string;
        interactionId?: string;
        error?: string;
        requiresPaidKey?: boolean;
      };
      if (!resp.ok || !data.videoDataUrl) {
        setVideoStates((prev) => ({
          ...prev,
          [product.sku]: {
            ...prev[product.sku],
            status: 'ready',
            error: data.error || 'Không nối dài được video AI.',
            requiresPaidKey: Boolean(data.requiresPaidKey || resp.status === 402),
          },
        }));
        return;
      }

      const branded = await exportBrandedVideo({
        videoUrl: data.videoDataUrl,
        sku: product.sku,
        productTitle: product.name,
        sellingPriceVnd: product.sellingPrice,
        hookOverlay: hookText,
        ctaLine: preset.ctaLine,
        brandName: brandDna.brandName || 'THE DAIKY MIX',
        brandTagline: 'HANDCRAFTED CALM',
        customLogoDataUrl: brandDna.logoDataUrl,
        position: logoPosition,
        showSkuFooter,
      });

      const prevSec = Number(String(cur.durationLabel || '12s').replace(/\D/g, '')) || 12;
      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          ...prev[product.sku],
          status: 'ready',
          playableUrl: branded.url,
          rawAiUrl: data.videoDataUrl,
          fileExtension: branded.extension,
          interactionId: data.interactionId || cur.interactionId,
          durationLabel: `${Math.min(30, prevSec + 10)}s`,
        },
      }));
      onToast(`Đã nối dài +10s & đóng dấu logo xong cho ${product.sku}.`);
    } catch (err) {
      setVideoStates((prev) => ({
        ...prev,
        [product.sku]: {
          ...prev[product.sku],
          status: 'ready',
          error: err instanceof Error ? err.message : 'Lỗi kết nối khi nối dài video.',
        },
      }));
    }
  };

  const handleBatchRenderAllSkus = async (mode: 'studio_reel' | 'gemini_omni') => {
    stopBatchRef.current = false;
    setBatchRunning(true);
    let ok = 0;

    for (let i = 0; i < candidateProducts.length; i++) {
      if (stopBatchRef.current) break;
      const prod = candidateProducts[i];
      setFocusedSku(prod.sku);
      setBatchStatusLine(
        `Đang xử lý riêng mã ${prod.sku} (${i + 1}/${candidateProducts.length})...`,
      );
      const success =
        mode === 'studio_reel'
          ? await handleCreateStudioFinishedVideo(prod)
          : await handleCreateAiFinishedVideo(prod);
      if (success) ok++;
    }

    setBatchRunning(false);
    setBatchStatusLine('');
    onToast(`Đã xuất thành phẩm riêng biệt cho ${ok}/${candidateProducts.length} SKU.`);
  };

  const readySkus = useMemo(
    () => candidateProducts.filter((p) => Boolean(videoStates[p.sku]?.playableUrl)),
    [candidateProducts, videoStates],
  );

  if (!activeSkuProduct) return null;

  const preset = getPreset(activeSkuProduct);
  const purePhotos = getCandidateSinglePhotos(activeSkuProduct);
  const activePhoto = getSelectedSinglePhoto(activeSkuProduct);
  const activeHook = hookOverrides[activeSkuProduct.sku] ?? preset.hookOverlay;
  const activePrompt = promptOverrides[activeSkuProduct.sku] ?? preset.promptsByArchetype[archetype];
  const vState = videoStates[activeSkuProduct.sku] || {status: 'idle'};
  const isBusy =
    vState.status === 'rendering_studio' ||
    vState.status === 'generating_ai' ||
    vState.status === 'stamping_logo' ||
    vState.status === 'extending';

  return (
    <div className="space-y-5">
      {/* Top Studio Header & Batch Bar */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/16 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0F172A]/10 pb-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
              <Film className="w-4 h-4 text-[#D97706]" />
              <span className="uppercase tracking-wider font-mono text-[11px] text-[#0F172A]/70">
                THE DAIKY MIX · Xưởng Video Sản Phẩm Độc Lập Từng SKU
              </span>
            </div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              Sản Xuất Video Thành Phẩm Có Logo — Tách Riêng Từng Sản Phẩm
            </h1>
            <p className="text-xs text-[#0F172A]/70 leading-relaxed">
              Mỗi sản phẩm được tách thành khu vực làm việc riêng biệt và chỉ sử dụng đúng{' '}
              <strong className="text-[#0F172A]">1 ảnh sản phẩm đơn nguyên bản</strong> (không gộp chung bao bì hay SKU khác) để đảm bảo hình dáng chính xác 100% và xuất thẳng file thành phẩm gắn logo{' '}
              <strong className="text-[#0F172A]">THE DAIKY MIX</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {batchRunning ? (
              <button
                type="button"
                onClick={() => {
                  stopBatchRef.current = true;
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#DC2626] text-white text-xs font-bold hover:bg-[#B91C1C]"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Dừng chạy hàng loạt</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleBatchRenderAllSkus('studio_reel')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#F5B731] text-xs font-bold hover:bg-[#1E293B]"
                >
                  <Video className="w-4 h-4" />
                  <span>Xuất Thành Phẩm Tất Cả {candidateProducts.length} SKU</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleBatchRenderAllSkus('gemini_omni')}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#0F172A] bg-white text-[#0F172A] text-xs font-bold hover:bg-[#F8FAFC]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Chạy AI Video Tất Cả SKU</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Isolated SKU Tabs */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-[#0F172A]/70 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Chọn từng sản phẩm riêng biệt để dựng &amp; xuất video thành phẩm:</span>
            </span>
            <span className="font-mono tabular-nums">
              Đã hoàn tất: <strong>{readySkus.length}/{candidateProducts.length}</strong> video
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {candidateProducts.map((prod) => {
              const isCurrent = prod.sku === activeSkuProduct.sku;
              const st = videoStates[prod.sku];
              const thumb = getSelectedSinglePhoto(prod);
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => setFocusedSku(prod.sku)}
                  className={`text-left rounded-lg border p-2 transition-colors flex flex-col gap-1.5 ${
                    isCurrent
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#0F172A] border-[#0F172A]/16 hover:border-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <img
                      src={resolveAssetSrc(thumb)}
                      alt={prod.sku}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded object-cover shrink-0 border border-black/10 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10.5px] font-bold truncate">{prod.sku}</div>
                      <div
                        className={`text-[10px] font-mono tabular-nums ${
                          isCurrent ? 'text-[#F5B731]' : 'text-[#0F172A]/65'
                        }`}
                      >
                        {prod.sellingPrice.toLocaleString('vi-VN')}đ
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] font-semibold truncate">{prod.name}</div>
                  {st?.playableUrl && (
                    <div className="text-[10px] font-mono text-[#16A34A] font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" /> Đã ra thành phẩm
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Render Format Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-2 border-t border-[#0F172A]/10">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-[#0F172A]/75 block">
              Cấu trúc Video Marketing
            </span>
            <select
              value={archetype}
              onChange={(e) => setArchetype(e.target.value as VideoConceptArchetype)}
              className="w-full px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-white text-xs font-semibold text-[#0F172A]"
            >
              {ARCHETYPE_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#0F172A]/75 block">Tỷ lệ khung</span>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as '9:16' | '16:9')}
                className="w-full px-2 py-1.5 rounded-md border border-[#0F172A]/20 bg-white text-xs font-mono font-semibold text-[#0F172A]"
              >
                <option value="9:16">9:16 (TikTok)</option>
                <option value="16:9">16:9 (Web)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-[#0F172A]/75 block">Thời lượng</span>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value) as 10 | 12 | 15)}
                className="w-full px-2 py-1.5 rounded-md border border-[#0F172A]/20 bg-white text-xs font-mono font-semibold text-[#0F172A]"
              >
                <option value={15}>15 giây</option>
                <option value={12}>12 giây</option>
                <option value={10}>10 giây</option>
              </select>
            </label>
          </div>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-[#0F172A]/75 block">
              Vị trí Logo THE DAIKY MIX
            </span>
            <select
              value={logoPosition}
              onChange={(e) => setLogoPosition(e.target.value as BrandOverlayPosition)}
              className="w-full px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-white text-xs font-semibold text-[#0F172A]"
            >
              <option value="top-left-outro">Góc trên trái + Outro 1.8s THE DAIKY MIX</option>
              <option value="top-left">Góc trên trái (không Outro)</option>
              <option value="top-right">Góc trên phải</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] pt-4 cursor-pointer">
            <input
              type="checkbox"
              checked={showSkuFooter}
              onChange={(e) => setShowSkuFooter(e.target.checked)}
              className="rounded border-[#0F172A]/30"
            />
            <span>Đóng thẻ Mã SKU &amp; Giá bán ở góc dưới video</span>
          </label>
        </div>

        {batchRunning && batchStatusLine && (
          <div className="bg-[#0F172A] text-white px-4 py-2.5 rounded-lg flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#F5B731]" />
              {batchStatusLine}
            </span>
            <span className="font-mono text-[11px] text-[#F5B731]">Tách riêng từng mã SKU</span>
          </div>
        )}
      </section>

      {/* Isolated Single-SKU Workspace */}
      <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/16 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-[#0F172A] text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#F5B731]">
              <span>{activeSkuProduct.sku}</span>
              <span>·</span>
              <span>{activeSkuProduct.dimensions}</span>
              <span>·</span>
              <span>{activeSkuProduct.sellingPrice.toLocaleString('vi-VN')}đ</span>
            </div>
            <h2 className="text-base font-bold mt-0.5">{activeSkuProduct.name}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy || batchRunning}
              onClick={() => handleCreateStudioFinishedVideo(activeSkuProduct)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5B731] text-[#0F172A] text-xs font-bold hover:bg-[#eab308] disabled:opacity-50"
            >
              {vState.status === 'rendering_studio' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>Xuất Video Thành Phẩm (Ảnh Gốc + Logo)</span>
            </button>

            <button
              type="button"
              disabled={isBusy || batchRunning}
              onClick={() => handleCreateAiFinishedVideo(activeSkuProduct)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/25 bg-white/10 text-white text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
            >
              {vState.status === 'generating_ai' || vState.status === 'stamping_logo' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B731]" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#F5B731]" />
              )}
              <span>Tạo Video AI Chuyển Động (Gemini Omni)</span>
            </button>
          </div>
        </div>

        <div className="p-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Left: Isolated Single Product Photo Picker + Copy + AI Prompt */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  <span>Chọn 1 ảnh sản phẩm đơn duy nhất cho {activeSkuProduct.sku} (bỏ riêng, không trộn bao bì)</span>
                </span>
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadSingleProductPhoto}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#0F172A]/20 text-xs font-semibold hover:border-[#0F172A]"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Tải ảnh riêng của {activeSkuProduct.sku}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {purePhotos.map((src, idx) => {
                  const chosen = activePhoto === src;
                  return (
                    <button
                      key={`${activeSkuProduct.sku}-single-${idx}`}
                      type="button"
                      onClick={() =>
                        setSelectedRefBySku((prev) => ({...prev, [activeSkuProduct.sku]: src}))
                      }
                      className={`relative rounded-lg overflow-hidden border-2 transition-all ${
                        chosen
                          ? 'border-[#0F172A] ring-2 ring-[#F5B731]'
                          : 'border-[#0F172A]/15 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={resolveAssetSrc(src)}
                        alt={`${activeSkuProduct.sku} photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-28 h-28 object-cover bg-[#F8FAFC]"
                      />
                      {chosen && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0F172A] text-[#F5B731] text-[10px] font-bold">
                          Đang chọn
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-bold text-[#0F172A]">
                Nội dung chữ Hook 3 giây đầu (hiển thị trên video thành phẩm)
              </span>
              <input
                type="text"
                value={activeHook}
                onChange={(e) =>
                  setHookOverrides((prev) => ({...prev, [activeSkuProduct.sku]: e.target.value}))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0F172A]/20 text-xs text-[#0F172A]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A]">
                  Prompt AI Video (Tiếng Anh · Chỉ dẫn đúng 1 sản phẩm {activeSkuProduct.sku})
                </span>
                {promptOverrides[activeSkuProduct.sku] && (
                  <button
                    type="button"
                    onClick={() =>
                      setPromptOverrides((prev) => {
                        const next = {...prev};
                        delete next[activeSkuProduct.sku];
                        return next;
                      })
                    }
                    className="text-[11px] text-[#0F172A]/60 hover:text-[#0F172A] underline"
                  >
                    Khôi phục mặc định
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={activePrompt}
                onChange={(e) =>
                  setPromptOverrides((prev) => ({
                    ...prev,
                    [activeSkuProduct.sku]: e.target.value,
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-[#0F172A]/20 text-xs leading-relaxed text-[#0F172A]"
              />
            </label>

            {vState.error && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/35 text-[#991B1B] text-xs space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Lỗi từ API AI Video (Gemini Omni 1.2 Flash)</span>
                </div>
                <p className="leading-relaxed">{vState.error}</p>
                {vState.requiresPaidKey && (
                  <p className="font-semibold">
                    Key hiện tại là Free Tier (hạn mức 0 cho Omni Video). Hãy chọn API Key có Billing trong AI Studio, hoặc bấm nút vàng{' '}
                    <span className="underline">“Xuất Video Thành Phẩm (Ảnh Gốc + Logo)”</span> để xuất ngay video thành phẩm 9:16 từ ảnh gốc của sản phẩm.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Finished Video Player & Direct Download */}
          <div className="space-y-3">
            <div
              className={`relative rounded-xl overflow-hidden bg-[#0F172A] border border-[#0F172A]/25 ${
                aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'
              }`}
            >
              {vState.playableUrl ? (
                <video
                  key={vState.playableUrl}
                  src={vState.playableUrl}
                  controls
                  playsInline
                  loop
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center text-white space-y-3">
                  <img
                    src={resolveAssetSrc(activePhoto)}
                    alt={activeSkuProduct.sku}
                    referrerPolicy="no-referrer"
                    className="w-36 h-36 rounded-lg object-cover border border-[#F5B731]/40"
                  />
                  {isBusy ? (
                    <div className="space-y-1.5">
                      <Loader2 className="w-6 h-6 animate-spin text-[#F5B731] mx-auto" />
                      <div className="text-xs font-bold">
                        {vState.status === 'rendering_studio'
                          ? `Đang dựng video thành phẩm... ${vState.progressPct ?? 0}%`
                          : vState.status === 'stamping_logo'
                            ? `Đang đóng logo THE DAIKY MIX... ${vState.progressPct ?? 0}%`
                            : 'Đang chạy Gemini Omni Flash AI...'}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#F5B731]">
                        {activeSkuProduct.sku} · Sẵn sàng xuất video
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Bấm nút vàng “Xuất Video Thành Phẩm (Ảnh Gốc + Logo)” để tạo ngay video {aspectRatio} ({durationSec}s) có logo THE DAIKY MIX.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {vState.playableUrl && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono text-[#0F172A]/75 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[#16A34A] font-bold">
                    <Check className="w-3.5 h-3.5" />
                    {vState.mode === 'gemini_omni' ? 'Video AI + Logo' : 'Video Thành Phẩm + Logo'}
                  </span>
                  <span>
                    {vState.durationLabel} · {vState.resolutionLabel}
                  </span>
                </div>

                <a
                  href={vState.playableUrl}
                  download={`${activeSkuProduct.sku}_THE_DAIKY_MIX_thanh_pham.${vState.fileExtension || 'webm'}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#0F172A] text-[#F5B731] text-xs font-bold hover:bg-[#1E293B]"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải Video Thành Phẩm (.{vState.fileExtension || 'webm'})</span>
                </a>

                {vState.mode === 'gemini_omni' && vState.rawAiUrl && (
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={vState.rawAiUrl}
                      download={`${activeSkuProduct.sku}_AI_raw.mp4`}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-[#0F172A]/20 text-[11px] font-semibold text-[#0F172A] hover:border-[#0F172A]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Bản AI gốc</span>
                    </a>
                    <button
                      type="button"
                      disabled={!vState.interactionId || isBusy}
                      onClick={() => handleExtendAiVideo(activeSkuProduct)}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded border border-[#0F172A]/20 text-[11px] font-semibold text-[#0F172A] hover:border-[#0F172A] disabled:opacity-45"
                    >
                      {vState.status === 'extending' ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Nối +10s</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Finished Videos Library Strip Across All Separate SKUs */}
      {readySkus.length > 0 && (
        <section className="bg-[#FFFFFF]/95 border border-[#0F172A]/16 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A]">
            Kho Video Thành Phẩm Đã Xuất Theo Từng SKU ({readySkus.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {readySkus.map((prod) => {
              const st = videoStates[prod.sku];
              if (!st?.playableUrl) return null;
              return (
                <div
                  key={`ready-${prod.sku}`}
                  className="border border-[#0F172A]/15 rounded-lg overflow-hidden bg-[#F8FAFC] flex flex-col"
                >
                  <div className="bg-[#0F172A] aspect-[9/16] max-h-[340px]">
                    <video
                      src={st.playableUrl}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2 bg-white">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-[#0F172A]">{prod.sku}</div>
                      <div className="text-[11px] text-[#0F172A]/70 truncate">{prod.name}</div>
                    </div>
                    <a
                      href={st.playableUrl}
                      download={`${prod.sku}_THE_DAIKY_MIX_thanh_pham.${st.fileExtension || 'webm'}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#0F172A] text-[#F5B731] text-xs font-bold shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
