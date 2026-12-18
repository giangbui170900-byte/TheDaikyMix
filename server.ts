import 'dotenv/config';
import express, {type NextFunction, type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {type GenerateContentResponse, GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import {
  buildManualDocxBuffer,
  buildManualPdfBuffer,
  buildTimelineDocxBuffer,
  buildTimelinePdfBuffer,
} from './serverTimelineExport';
import {
  buildProductReportDocxBuffer,
  buildProductReportPdfBuffer,
} from './serverProductReportExport';
import {DEFAULT_FENG_SHUI_TIMELINE_STATE} from './src/data/fengShuiTimelineDefaults';
import {DEFAULT_TIMELINE_MANUAL} from './src/data/timelineManualDefault';
import {DEFAULT_REPORT_REVIEW_STATE} from './src/data/productReportData';
import {DEFAULT_RFQ_WORKSPACE_STATE} from './src/data/supplierRfqDefaults';
import {
  buildExecutiveDashboardTemplateXlsxBuffer,
  buildRfqExcelBuffer,
} from './serverRfqExport';
import {
  askWorkforceAgent,
  readWorkforceStateFile,
  runAiWorkforceCycle,
  writeWorkforceStateFile,
} from './serverWorkforce';
import type {
  ShopLiveSnapshot,
  WorkforceEventLog,
  WorkforceProposal,
  WorkforceState,
} from './src/types/workforce';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_VOICES = new Set(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir']);
const ALLOWED_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);

function getGeminiClient(apiVersion?: string): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? {apiVersion} : {}),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): {status: number; message: string; requiresPaidKey: boolean} {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  const isBillingOrQuota =
    lower.includes('billing') ||
    lower.includes('quota') ||
    lower.includes('permission') ||
    lower.includes('403') ||
    lower.includes('429') ||
    lower.includes('paid');
  return {
    status: isBillingOrQuota ? 402 : 502,
    message: isBillingOrQuota
      ? `Model AI trả phí cần API Key đã bật Billing hoặc đã đạt giới hạn quota. Chi tiết: ${raw}`
      : raw,
    requiresPaidKey: isBillingOrQuota,
  };
}

function safeJsonParse<T>(rawText: string): T | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function generateJsonWithFallback(ai: GoogleGenAI, prompt: string): Promise<GenerateContentResponse> {
  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
  let lastErr: unknown = null;
  for (const model of models) {
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error(`AI timeout after 45s on ${model}`)), 45_000);
      });
      return await Promise.race([
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        }),
        timeoutPromise,
      ]);
    } catch (err) {
      lastErr = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isTransient =
        msg.includes('503') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('overloaded') ||
        msg.includes('timeout');
      if (!isTransient) {
        throw err;
      }
    }
  }
  throw lastErr;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '15mb'}));
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && req.path.startsWith('/api/')) {
      const message = err instanceof Error ? err.message : 'Dữ liệu JSON gửi lên không hợp lệ.';
      res.status(400).json({error: message});
      return;
    }
    next(err);
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      models: {
        researchAndCopy: 'gemini-4-hydrogen',
        tts: 'gemini-3.8-flash-lite-tts',
        image: 'gemini-3.1-flash-lite-image',
        omniVideo: 'gemini-omni-1.2-flash',
      },
    });
  });

  // 1. Server-side Vietnamese Voiceover generation via Gemini TTS
  app.post('/api/tts', async (req, res) => {
    try {
      const text = String(req.body?.text || '').trim();
      const requestedVoice = String(req.body?.voiceName || 'Zephyr').trim();
      const style = String(
        req.body?.style ||
          'Natural, warm, engaging Vietnamese product reviewer for TikTok Shop and Reels, clear pronunciation, gentle enthusiasm',
      ).trim();

      if (!text) {
        res.status(400).json({error: 'Vui lòng nhập lời thoại cần đọc.'});
        return;
      }

      if (text.length > 2000) {
        res.status(400).json({error: 'Lời thoại quá dài (tối đa 2000 ký tự).'});
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets để tạo giọng đọc AI.',
        });
        return;
      }

      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Zephyr';

      let response: GenerateContentResponse | undefined;
      const attempts: Array<() => Promise<GenerateContentResponse>> = [
        () =>
          getGeminiClient('v1alpha')!.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text,
                    speechMetadata: {style},
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {voiceName},
                },
              },
            },
          }),
        () =>
          getGeminiClient('v1beta')!.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [{role: 'user', parts: [{text}]}],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {voiceName},
                },
              },
            },
          }),
        () =>
          ai.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: `Đọc tự nhiên bằng tiếng Việt, giọng truyền cảm rõ ràng như review sản phẩm TikTok Shop: "${text}"`,
            config: {
              responseModalities: ['AUDIO'],
            },
          }),
      ];

      let lastErr: unknown = null;
      for (const runAttempt of attempts) {
        try {
          const candidate = await runAttempt();
          const hasAudio = Boolean(
            candidate?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data,
          );
          if (hasAudio) {
            response = candidate;
            break;
          }
        } catch (err) {
          lastErr = err;
        }
      }

      if (!response && lastErr) {
        throw lastErr;
      }

      const base64Audio =
        response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Không nhận được dữ liệu âm thanh từ dịch vụ tạo giọng nói.',
        });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        voiceName,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // 2. AI Market Research, Product Init, Seasonal Discovery & Diagnostics
  app.post('/api/ai/research-product', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const mode = String(req.body?.mode || 'init_product');
      const promptInput = String(req.body?.prompt || '').trim();
      const contextData = req.body?.context || {};

      if (!promptInput && mode !== 'diagnostics') {
        res.status(400).json({error: 'Vui lòng nhập tên hoặc ý tưởng sản phẩm cần AI phân tích.'});
        return;
      }

      let systemPrompt = '';
      if (mode === 'diagnostics') {
        systemPrompt = `Bạn là Giám đốc Vận hành TMĐT tại Việt Nam cho thương hiệu THE DAIKY MIX.
Hãy phân tích số liệu vận hành thực tế sau và trả về đúng JSON (không markdown thừa):
${JSON.stringify(contextData)}

Trả về JSON theo cấu trúc:
{
  "summary": "Nhận định tổng quan 2-3 câu ngắn gọn, thực tế",
  "proposals": [
    {
      "issue": "Vấn đề phát hiện từ số liệu",
      "rootCause": "Nguyên nhân gốc rễ",
      "proposal": "Đề xuất cải tiến cụ thể",
      "actions": "Hành động triển khai tuần tới",
      "kpiTarget": "KPI đo lường sau cải tiến"
    }
  ]
}`;
      } else if (mode === 'seasonal_concepts') {
        systemPrompt = `Bạn là Giám đốc Nghiên cứu & Phát triển Sản phẩm Mới (R&D Lab) của thương hiệu THE DAIKY MIX tại Việt Nam.
Chủ đề/mùa vụ yêu cầu: "${promptInput}"
Ngữ cảnh & danh sách SKU đang có (TUYỆT ĐỐI KHÔNG TRÙNG LẶP): ${JSON.stringify(contextData)}

QUY TẮC BẮT BUỘC:
- KHÔNG được đề xuất các sản phẩm trùng lặp hoặc biến thể nhỏ của 6 SKU hiện hữu: LumiCube rêu 10cm/12cm/DIY (TDM-CUBE-10, TDM-CUBE-12-PRO, TDM-DIY-KIT), Đèn tinh dầu đá thạch anh (TDM-AROMA-CRYSTAL), Đèn tranh cát chuyển động 3D (TDM-SANDFLOW-LAMP), Đèn khối pha lê 3D ống cắm bút B2B (REF-CRYSTAL-B2B).
- Hãy nghiên cứu 3 ý tưởng sản phẩm decor/quà tặng ánh sáng HOÀN TOÀN MỚI (ví dụ: Đèn nấm thủy tinh thổi Amber, Đèn sứa quang học, Đèn tháp đá Selenite, Đồng hồ cát LED đế gỗ, Khung đèn hoa ép 2 lớp kính, Loa đèn bàn gốm/gỗ...).
- Phù hợp đóng gói Hộp cứng Midnight Navy + khay EPE CNC hoặc Hộp Kraft cửa sổ + nơ Navy.

Trả về đúng JSON:
{
  "ideas": [
    {
      "title": "Tên ý tưởng sản phẩm mới rõ ràng",
      "niche": "Ambient Lighting | Kinetic Art | Natural Mineral | Botanical Glass | Focus Desk Gift",
      "seasonTag": "Tên mùa / dịp bán",
      "targetPriceVnd": 399000,
      "estimatedCostVnd": 175000,
      "demandScore": 90,
      "summary": "Mô tả chi tiết cấu tạo, lý do khác biệt 100% ngoài 6 SKU hiện tại và góc bán hàng",
      "suggestedMaterials": ["vật tư 1", "vật tư 2", "vật tư 3"]
    }
  ]
}`;
      } else {
        systemPrompt = `Bạn là Giám đốc Sản phẩm & Chuỗi cung ứng TMĐT cho thương hiệu THE DAIKY MIX (Việt Nam).
Hãy nghiên cứu và khởi tạo cấu trúc dữ liệu hoàn chỉnh cho sản phẩm mới: "${promptInput}".
Brand DNA tham chiếu: ${JSON.stringify(contextData)}

Lưu ý thực tế: Tách nguồn sỉ 1688 (phôi/linh kiện) và gia công tại Việt Nam (gỗ CNC, bao bì, khắc laser). Số liệu giá vốn/giá bán bằng VNĐ hợp lý thị trường Shopee/TikTok Shop Việt Nam.
Trả về đúng JSON:
{
  "sku": "TDM-NEW-01",
  "name": "Tên sản phẩm thương mại rõ ràng",
  "category": "Danh mục sản phẩm",
  "dimensions": "Kích thước thực tế (VD: 12x12x14cm)",
  "supplierSummary": "1688 + Xưởng gia công VN",
  "costPrice": 175000,
  "sellingPrice": 369000,
  "competitorPriceRange": "480.000đ - 620.000đ",
  "minStock": 8,
  "initialStock": 20,
  "highlights": ["Điểm khác biệt 1", "Điểm khác biệt 2"],
  "productDna": {
    "positioning": "Định vị phân khúc & giá trị",
    "targetAudience": "Chân dung khách hàng mục tiêu",
    "usp": "Lợi thế cạnh tranh cốt lõi",
    "materials": "Chất liệu cấu tạo chi tiết",
    "colorPalette": "Bảng màu chuẩn sản phẩm",
    "packagingSpecs": "Quy cách đóng gói & chống sốc",
    "toneOfVoice": "Giọng văn truyền thông",
    "lightingAndDetail": "Ánh sáng & chi tiết hoàn thiện"
  },
  "bomItems": [
    {"part": "Thành phần 1", "source": "1688 / VN", "cost": 55000},
    {"part": "Thành phần 2", "source": "Xưởng VN", "cost": 45000},
    {"part": "Bao bì & Hộp quà", "source": "Xưởng bao bì VN", "cost": 30000},
    {"part": "Nhân công lắp ráp & QC", "source": "Nội bộ", "cost": 18000}
  ],
  "budgetLines": [
    {"category": "Nhập hàng", "item": "Lô sản xuất thử nghiệm 20 bộ", "amount": 3500000, "note": "Có thể chỉnh sửa tự do"},
    {"category": "Quảng cáo", "item": "Ngân sách test KOC & Shopee Ads", "amount": 1500000, "note": "Gợi ý AI — tùy chỉnh tự do"}
  ],
  "competitors": [
    {"criterion": "Chất liệu & Độ hoàn thiện", "competitorPrimary": "Đối thủ giá cao", "competitorGeneric": "Hàng phổ thông giá rẻ", "theDaikyMix": "Giải pháp tối ưu của THE DAIKY MIX"},
    {"criterion": "Đóng gói & Bảo hành", "competitorPrimary": "Túi đơn giản", "competitorGeneric": "Dễ vỡ khi ship", "theDaikyMix": "Hộp cứng + xốp EPE + 1 đổi 1"}
  ],
  "riskSuggestions": [
    {"title": "Rủi ro chính của sản phẩm", "description": "Mô tả rủi ro", "category": "sourcing", "probability": 3, "impact": 4, "mitigation": "Cách xử lý"}
  ]
}`;
      }

      const response = await generateJsonWithFallback(ai, systemPrompt);

      const text = response.text || '';
      const parsed = safeJsonParse<Record<string, unknown>>(text);
      if (!parsed) {
        res.status(502).json({error: 'AI trả về định dạng chưa hợp lệ, vui lòng thử lại.'});
        return;
      }

      res.json({
        data: parsed,
        model: 'gemini-4-hydrogen',
        estimatedCostVnd: 150,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // 3. AI Auto Content Engine — Daily Research, Calendar, Deduplicated Scripts & Prompts
  app.post('/api/ai/content-plan', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const product = req.body?.product;
      const brandDna = req.body?.brandDna;
      const imageCount = Math.min(5, Math.max(1, Number(req.body?.imageCount || 3)));
      const videoCount = Math.min(5, Math.max(1, Number(req.body?.videoCount || 3)));
      const existingHooks = Array.isArray(req.body?.existingHooks)
        ? (req.body.existingHooks as string[]).slice(0, 30)
        : [];

      if (!product?.name) {
        res.status(400).json({error: 'Thiếu thông tin Product DNA để lên kế hoạch nội dung.'});
        return;
      }

      const prompt = `Bạn là Giám đốc Sáng tạo & Content Marketing TMĐT cho thương hiệu ${brandDna?.brandName || 'THE DAIKY MIX'}.
Hãy tự nghiên cứu chủ đề mới hôm nay và tạo chính xác ${imageCount} concept ẢNH MARKETING + ${videoCount} kịch bản VIDEO MARKETING hoàn chỉnh cho sản phẩm sau:

SẢN PHẨM (Product DNA):
${JSON.stringify({
  sku: product.sku,
  name: product.name,
  sellingPrice: product.sellingPrice,
  productDna: product.productDna,
  highlights: product.highlights,
})}

BRAND DNA:
${JSON.stringify(brandDna || {})}

DANH SÁCH HOOK/CHỦ ĐỀ ĐÃ DÙNG TRƯỚC ĐÓ (BẮT BUỘC KHÔNG TRÙNG LẶP):
${JSON.stringify(existingHooks)}

YÊU CẦU CHẤT LƯỢNG:
1. Ảnh marketing: Mô tả bối cảnh chụp ảnh thương mại thực tế như studio/lifestyle thật (ánh sáng 3000K, bề mặt gỗ thật, tay người cầm hoặc bàn làm việc thật), hạn chế tối đa cảm giác AI nhựa/giả.
2. Video marketing: Đủ nhiều cảnh quay (0-3s Hook mở đầu/MC giới thiệu -> Cận cảnh chất liệu -> Demo công dụng/tính năng -> Lifestyle sử dụng -> CTA), không chỉ ghép ảnh tĩnh. Kèm lời thoại tiếng Việt tự nhiên đọc review ~18-28 giây.
3. Không lặp bất kỳ hook nào trong danh sách đã dùng.

Trả về đúng JSON:
{
  "researchInsight": "Xu hướng tìm kiếm & góc đánh tâm lý khách hàng hôm nay",
  "imageConcepts": [
    {
      "title": "Tên ảnh marketing",
      "topic": "Chủ đề truyền thông",
      "channel": "Shopee | TikTok | Facebook",
      "hook": "Headline ngắn trên ảnh",
      "caption": "Caption đăng bài hoàn chỉnh",
      "cta": "Lời kêu gọi hành động",
      "hashtags": "#thedaikymix #...",
      "visualPrompt": "Detailed English commercial photography prompt grounded in the exact product materials, colors, warm 3000K lighting, natural textures, realistic photography, no fake CGI look"
    }
  ],
  "videoConcepts": [
    {
      "title": "Tên video marketing",
      "topic": "Góc tiếp cận video",
      "channel": "TikTok | Reels | Shopee Video",
      "hook": "Hook 3 giây đầu giữ chân người xem",
      "scenes": [
        {"time": "0-3s", "visual": "MC/nhân vật cầm sản phẩm hoặc cảnh quay mở đầu", "subtitle": "Phụ đề ngắn gọn"},
        {"time": "3-10s", "visual": "Cận cảnh chi tiết vật liệu & logo", "subtitle": "Phụ đề cận cảnh"},
        {"time": "10-18s", "visual": "Demo bật đèn/công dụng thực tế", "subtitle": "Phụ đề demo"},
        {"time": "18-24s", "visual": "Bối cảnh lifestyle + đóng hộp quà & CTA", "subtitle": "Phụ đề CTA"}
      ],
      "voiceScript": "Lời thoại tiếng Việt đầy đủ, tự nhiên cho MC/voiceover đọc xuyên suốt video",
      "caption": "Caption đăng video",
      "cta": "Nhấn giỏ hàng góc trái để đặt khắc tên miễn phí",
      "hashtags": "#thedaikymix #quatang #decor"
    }
  ]
}`;

      const response = await generateJsonWithFallback(ai, prompt);

      const parsed = safeJsonParse<Record<string, unknown>>(response.text || '');
      if (!parsed) {
        res.status(502).json({error: 'Không parse được kế hoạch nội dung từ Gemini.'});
        return;
      }

      const rawImages = Array.isArray(parsed.imageConcepts)
        ? parsed.imageConcepts
        : Array.isArray(parsed.images)
          ? parsed.images
          : [];
      const rawVideos = Array.isArray(parsed.videoConcepts)
        ? parsed.videoConcepts
        : Array.isArray(parsed.videos)
          ? parsed.videos
          : [];

      const images = rawImages.map((img: unknown, idx: number) => {
        const item = (img && typeof img === 'object' ? img : {}) as Record<string, unknown>;
        return {
          title: String(item.title || `Ảnh marketing #${idx + 1}`),
          topic: String(item.topic || 'Sản phẩm & Lifestyle'),
          channel: String(item.channel || 'Shopee / Facebook'),
          hook: String(item.hook || ''),
          caption: String(item.caption || ''),
          cta: String(item.cta || 'Đặt ngay hôm nay'),
          hashtags: String(item.hashtags || '#thedaikymix'),
          visualPrompt: String(item.visualPrompt || item.prompt || `${product.name} studio lifestyle photo`),
        };
      });

      const videos = rawVideos.map((vid: unknown, idx: number) => {
        const item = (vid && typeof vid === 'object' ? vid : {}) as Record<string, unknown>;
        const rawScenes = Array.isArray(item.scenes) ? item.scenes : [];
        const scenes = rawScenes.map((sc: unknown, sIdx: number) => {
          const s = (sc && typeof sc === 'object' ? sc : {}) as Record<string, unknown>;
          return {
            stage: String(s.stage || s.time || `Cảnh ${sIdx + 1}`),
            durationSec: Number(s.durationSec || 5),
            visualDirection: String(s.visualDirection || s.visual || ''),
            subtitle: String(s.subtitle || ''),
          };
        });
        return {
          title: String(item.title || `Video marketing #${idx + 1}`),
          topic: String(item.topic || 'Review sản phẩm'),
          channel: String(item.channel || 'TikTok / Shopee Video'),
          hook: String(item.hook || ''),
          scenes,
          voiceScript: String(item.voiceScript || ''),
          caption: String(item.caption || ''),
          cta: String(item.cta || 'Nhấn giỏ hàng góc trái để đặt hàng'),
          hashtags: String(item.hashtags || '#thedaikymix #tiktokshop'),
        };
      });

      res.json({
        researchInsight: String(parsed.researchInsight || ''),
        images,
        videos,
        data: parsed,
        model: 'gemini-4-hydrogen',
        estimatedCostVnd: 220,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // 4. Server-side Commercial Image Generation (Product Design / Packaging / Marketing Photo)
  app.post('/api/ai/generate-image', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const prompt = String(req.body?.prompt || '').trim();
      const aspectRatioRaw = String(req.body?.aspectRatio || '1:1').trim();
      const aspectRatio = ALLOWED_RATIOS.has(aspectRatioRaw) ? aspectRatioRaw : '1:1';

      if (!prompt) {
        res.status(400).json({error: 'Thiếu mô tả ảnh cần tạo.'});
        return;
      }

      const fullPrompt = `${prompt}. Shot on full-frame DSLR 50mm f/2.8, authentic studio & lifestyle commercial product photography, realistic wood/glass/moss/resin textures, soft shadows, crisp focus, no distorted text, no plastic AI sheen.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: [{role: 'user', parts: [{text: fullPrompt}]}],
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: {aspectRatio},
        },
      });

      const parts = response.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (!imgPart?.inlineData?.data) {
        res.status(502).json({error: 'Model tạo ảnh không trả về dữ liệu hình ảnh.'});
        return;
      }

      const imgMime = imgPart.inlineData.mimeType || 'image/png';
      res.json({
        imageDataUrl: `data:${imgMime};base64,${imgPart.inlineData.data}`,
        imageBase64: imgPart.inlineData.data,
        mimeType: imgMime,
        model: 'gemini-3.1-flash-lite-image',
        estimatedCostVnd: 950,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  function resolveLocalImagePart(imgRef: string): {type: 'image'; mime_type: string; data: string} | null {
    const trimmed = String(imgRef || '').trim();
    if (!trimmed) return null;

    const dataMatch = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (dataMatch) {
      const mime = dataMatch[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : dataMatch[1].toLowerCase();
      return {
        type: 'image',
        mime_type: mime,
        data: dataMatch[2],
      };
    }

    const cleanedRel = trimmed.replace(/^\/+/, '');
    const candidates = [
      path.resolve(__dirname, cleanedRel),
      path.resolve(__dirname, 'public', cleanedRel),
    ];
    const allowedRoots = [
      path.resolve(__dirname, 'src', 'assets'),
      path.resolve(__dirname, 'public', 'assets'),
    ];

    for (const candidate of candidates) {
      const isAllowed = allowedRoots.some((root) => candidate.startsWith(root + path.sep));
      if (!isAllowed) continue;
      if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) continue;

      const ext = path.extname(candidate).toLowerCase();
      const mime =
        ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.jpg' || ext === '.jpeg'
              ? 'image/jpeg'
              : null;
      if (!mime) continue;

      const bytes = fs.readFileSync(candidate);
      return {
        type: 'image',
        mime_type: mime,
        data: bytes.toString('base64'),
      };
    }
    return null;
  }

  function extractVideoOutputFromInteraction(interaction: unknown): {
    data: string | null;
    uri: string | null;
    mimeType: string;
  } | null {
    const obj = (interaction && typeof interaction === 'object' ? interaction : {}) as {
      id?: string;
      output_video?: {data?: string; uri?: string; mime_type?: string} | null;
      outputs?: Array<Record<string, unknown>>;
      steps?: Array<{type?: string; content?: Array<Record<string, unknown>>}>;
    };

    if (obj.output_video && (obj.output_video.data || obj.output_video.uri)) {
      return {
        data: obj.output_video.data ? String(obj.output_video.data) : null,
        uri: obj.output_video.uri ? String(obj.output_video.uri) : null,
        mimeType: String(obj.output_video.mime_type || 'video/mp4'),
      };
    }

    const fromOutputs = (obj.outputs || []).find((o) => o.type === 'video');
    if (fromOutputs && (fromOutputs.data || fromOutputs.uri)) {
      return {
        data: fromOutputs.data ? String(fromOutputs.data) : null,
        uri: fromOutputs.uri ? String(fromOutputs.uri) : null,
        mimeType: String(fromOutputs.mime_type || 'video/mp4'),
      };
    }

    for (const step of obj.steps || []) {
      if (step.type !== 'model_output' || !Array.isArray(step.content)) continue;
      const vid = step.content.find((c) => c.type === 'video' && (c.data || c.uri));
      if (vid) {
        return {
          data: vid.data ? String(vid.data) : null,
          uri: vid.uri ? String(vid.uri) : null,
          mimeType: String(vid.mime_type || 'video/mp4'),
        };
      }
    }

    return null;
  }

  function normalizeDuration(raw: unknown, fallback = '12s', maxSec = 15): string {
    const str = String(raw || fallback).trim().toLowerCase();
    const match = str.match(/^(\d{1,2})s?$/);
    const num = match ? Number(match[1]) : 12;
    const clamped = Math.max(3, Math.min(maxSec, num));
    return `${clamped}s`;
  }

  async function runOmniInteractionWithVersionFallback(
    payload: Record<string, unknown>,
  ): Promise<unknown> {
    const versions: Array<string | undefined> = ['v1beta', 'v1alpha', undefined];
    let lastErr: unknown = null;
    for (const ver of versions) {
      const client = getGeminiClient(ver);
      if (!client) continue;
      try {
        return await client.interactions.create(
          payload as unknown as Parameters<GoogleGenAI['interactions']['create']>[0],
          {timeout: 300000},
        );
      } catch (err) {
        lastErr = err;
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        const shouldTryNextVersion =
          msg.includes('404') || msg.includes('not found') || msg.includes('v1beta');
        if (!shouldTryNextVersion) {
          throw err;
        }
      }
    }
    throw lastErr;
  }

  // 5. Server-side Real AI Video Generation via Gemini Omni Flash Interactions API (Image-to-Video)
  app.post('/api/ai/generate-video', async (req, res) => {
    try {
      const ai = getGeminiClient('v1beta') || getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const rawPrompt = String(req.body?.prompt || '').trim();
      const negativePrompt = String(req.body?.negativePrompt || '').trim();
      const sku = String(req.body?.sku || '').trim();
      const aspectRatio = req.body?.aspectRatio === '16:9' ? '16:9' : '9:16';
      const duration = normalizeDuration(req.body?.duration, '10s', 15);
      const rawResolution = String(req.body?.resolution || '720p').trim().toLowerCase();
      const resolution =
        rawResolution === '1080p' || rawResolution === '360p' || rawResolution === '720p'
          ? rawResolution
          : '720p';

      if (!rawPrompt) {
        res.status(400).json({error: 'Thiếu kịch bản mô tả video cần tạo.'});
        return;
      }

      const rawRefs = Array.isArray(req.body?.referenceImages) ? req.body.referenceImages : [];
      const imageParts: Array<{type: 'image'; mime_type: string; data: string}> = [];
      for (const ref of rawRefs) {
        if (imageParts.length >= 6) break;
        const resolved = resolveLocalImagePart(String(ref || ''));
        if (resolved) imageParts.push(resolved);
      }

      const fidelityClause =
        imageParts.length > 0
          ? `Use the ${imageParts.length} attached reference product photograph(s) as the strict physical ground truth. Preserve the exact product shape, proportions, materials, textures, LED warm 3000K lighting, and any visible "THE DAIKY MIX" brass/gold brand plaque without distortion, extra parts, or plastic CGI sheen.`
          : 'Maintain authentic realistic studio commercial cinematography, natural materials, and accurate shadows.';
      const negativeClause = negativePrompt ? ` Strictly avoid: ${negativePrompt}.` : '';
      const fullPrompt = `${fidelityClause} ${rawPrompt}${negativeClause}`;

      const inputPayload =
        imageParts.length > 0
          ? [...imageParts, {type: 'text' as const, text: fullPrompt}]
          : fullPrompt;

      const interaction = await runOmniInteractionWithVersionFallback({
        model: 'gemini-omni-1.2-flash',
        input: inputPayload,
        background: false,
        store: true,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio,
          duration,
          resolution,
        },
      });

      const extracted = extractVideoOutputFromInteraction(interaction);
      if (!extracted) {
        res.status(502).json({
          error: 'Model Omni không trả về clip video trong phản hồi.',
        });
        return;
      }

      const interactionId = String((interaction as unknown as {id?: string}).id || '');
      const videoDataUrl = extracted.data
        ? `data:${extracted.mimeType};base64,${extracted.data}`
        : extracted.uri
          ? `/api/ai/video-proxy?uri=${encodeURIComponent(extracted.uri)}`
          : null;

      res.json({
        sku: sku || null,
        interactionId: interactionId || null,
        videoDataUrl,
        videoUri: extracted.uri,
        mimeType: extracted.mimeType,
        referenceCount: imageParts.length,
        duration,
        resolution,
        aspectRatio,
        model: 'gemini-omni-1.2-flash',
        estimatedCostVnd: 4500,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // 5a. Extend an existing stored Omni Flash video (+3s to +10s, up to 30s total)
  app.post('/api/ai/extend-video', async (req, res) => {
    try {
      const ai = getGeminiClient('v1beta') || getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const previousInteractionId = String(req.body?.previousInteractionId || '').trim();
      const prompt = String(
        req.body?.prompt ||
          'Continue smoothly with a calm slow camera pull-back revealing the full product on the warm wooden desk alongside the THE DAIKY MIX nameplate, ending with steady commercial hero framing.',
      ).trim();
      const aspectRatio = req.body?.aspectRatio === '16:9' ? '16:9' : '9:16';
      const duration = normalizeDuration(req.body?.duration, '10s', 10);

      if (!previousInteractionId) {
        res.status(400).json({error: 'Thiếu previousInteractionId để nối dài video.'});
        return;
      }

      const interaction = await runOmniInteractionWithVersionFallback({
        model: 'gemini-omni-1.2-flash',
        previous_interaction_id: previousInteractionId,
        input: prompt,
        background: false,
        store: true,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio,
          duration,
        },
      });

      const extracted = extractVideoOutputFromInteraction(interaction);
      if (!extracted) {
        res.status(502).json({error: 'Model Omni không trả về đoạn video nối dài.'});
        return;
      }

      const interactionId = String((interaction as unknown as {id?: string}).id || '');
      const videoDataUrl = extracted.data
        ? `data:${extracted.mimeType};base64,${extracted.data}`
        : extracted.uri
          ? `/api/ai/video-proxy?uri=${encodeURIComponent(extracted.uri)}`
          : null;

      res.json({
        interactionId: interactionId || null,
        videoDataUrl,
        videoUri: extracted.uri,
        mimeType: extracted.mimeType,
        duration,
        aspectRatio,
        model: 'gemini-omni-1.2-flash',
        estimatedCostVnd: 4500,
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // Same-origin proxy for Google-hosted video URIs so <video> and <canvas> logo export work cleanly
  app.get('/api/ai/video-proxy', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(500).json({error: 'Thiếu GEMINI_API_KEY.'});
        return;
      }
      const rawUri = String(req.query.uri || '').trim();
      if (
        !rawUri.startsWith('https://generativelanguage.googleapis.com/') &&
        !rawUri.startsWith('https://aiplatform.googleapis.com/')
      ) {
        res.status(400).json({error: 'URI video không hợp lệ.'});
        return;
      }
      const upstream = await fetch(rawUri, {
        headers: {'x-goog-api-key': apiKey},
      });
      if (!upstream.ok) {
        res.status(upstream.status).json({error: `Không tải được video nguồn (${upstream.status}).`});
        return;
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'video/mp4');
      const arrBuf = await upstream.arrayBuffer();
      res.send(Buffer.from(arrBuf));
    } catch (err) {
      res.status(502).json({error: err instanceof Error ? err.message : 'Lỗi proxy video.'});
    }
  });

  // 5b. Brand & Growth OS: AI Bottleneck Action & ICE Experiment Recommendation
  app.post('/api/growth/suggest-ice', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const body = req.body || {};
      const profile = body.profile || {};
      const weakestPillar = body.weakestPillar || {};
      const pillars = body.pillars || {};
      const economics = body.economics || {};
      const computedEcon = body.computedEcon || {};
      const experiments = Array.isArray(body.experiments) ? body.experiments : [];

      const prompt = [
        'Bạn là Chuyên gia Tăng trưởng & Chiến lược Thương hiệu D2C/E-commerce.',
        'Hãy phân tích toàn bộ dữ liệu thực tế sau đây từ Brand & Growth OS của thương hiệu và đề xuất CHÍNH XÁC MỘT (1) thử nghiệm ICE cụ thể cần triển khai ngay tuần này để gỡ điểm nghẽn yếu nhất.',
        '',
        `Thương hiệu: ${String(profile.brandName || 'The Daiky Mix')}`,
        `Ngành hàng: ${String(profile.industry || '')}`,
        `Sản phẩm chủ lực: ${String(profile.flagshipOffer || '')}`,
        `Khách hàng mục tiêu: ${String(profile.targetAudience || '')}`,
        `Điểm nghẽn yếu nhất hiện tại: ${String(weakestPillar.label || '')} (${Number(weakestPillar.score || 0)}/10)`,
        `Điểm 4 trụ cột: Thu hút=${pillars.acquisitionScore}/10, Chuyển đổi=${pillars.conversionScore}/10, Biên lãi=${pillars.marginScore}/10, Giữ chân=${pillars.retentionScore}/10`,
        '',
        'Dữ liệu Unit Economics:',
        `- AOV: ${economics.aov}đ, COGS: ${economics.cogs}đ, Phí sàn: ${economics.platformFeePct}%, Đóng gói/Ship: ${economics.fulfillmentCost}đ, Tỷ lệ hoàn: ${economics.returnRatePct}%`,
        `- CAC: ${economics.cac}đ, CM2: ${Math.round(Number(computedEcon.cm2 || 0))}đ, CM3 (lãi ròng/đơn): ${Math.round(Number(computedEcon.cm3 || 0))}đ`,
        `- ROAS hòa vốn: ${Number(computedEcon.breakEvenRoas || 0).toFixed(2)}x, LTV:CAC = ${Number(computedEcon.ltvCacRatio || 0).toFixed(2)}x, Lãi ròng tháng: ${Math.round(Number(computedEcon.monthlyNetProfit || 0))}đ`,
        '',
        'Các thử nghiệm ICE đã/đang có (KHÔNG đề xuất trùng lặp):',
        ...experiments.slice(0, 10).map((ex: Record<string, unknown>) => `- [${ex.status}] (${ex.stage}) ${ex.title} -> ${ex.metricTarget} (${ex.learningNote || ''})`),
        '',
        'Yêu cầu trả về JSON đúng schema với tiếng Việt sắc bén, số liệu gắn trực tiếp với Unit Economics ở trên, không chung chung.',
      ].join('\n');

      let response: GenerateContentResponse | null = null;
      let lastErr: unknown = null;
      const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      for (const model of models) {
        try {
          response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
              ...(model === 'gemini-4-hydrogen'
                ? {thinkingConfig: {thinkingLevel: ThinkingLevel.LOW}}
                : {}),
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: {type: Type.STRING, description: 'Tên thử nghiệm ICE cụ thể, ngắn gọn, hành động được ngay'},
                  stage: {
                    type: Type.STRING,
                    enum: ['Acquisition', 'Activation', 'Revenue', 'Retention', 'Referral'],
                  },
                  hypothesis: {type: Type.STRING, description: 'Giả thuyết gắn trực tiếp với số liệu CM2/CM3/CAC/ROAS'},
                  metricTarget: {type: Type.STRING, description: 'Chỉ số mục tiêu định lượng rõ ràng'},
                  impact: {type: Type.INTEGER, description: 'Điểm Impact từ 1 đến 10'},
                  confidence: {type: Type.INTEGER, description: 'Điểm Confidence từ 1 đến 10'},
                  ease: {type: Type.INTEGER, description: 'Điểm Ease từ 1 đến 10'},
                  rationale: {type: Type.STRING, description: 'Lý do chọn thử nghiệm này dựa trên Unit Economics & Backlog hiện có'},
                  actionSteps: {
                    type: Type.ARRAY,
                    items: {type: Type.STRING},
                    description: 'Đúng 3 bước thực thi cụ thể trong 7 ngày tới',
                  },
                },
                required: ['title', 'stage', 'hypothesis', 'metricTarget', 'impact', 'confidence', 'ease', 'rationale', 'actionSteps'],
              },
            },
          });
          break;
        } catch (err) {
          lastErr = err;
          const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
          const isTransient =
            msg.includes('503') ||
            msg.includes('unavailable') ||
            msg.includes('high demand') ||
            msg.includes('overloaded');
          if (!isTransient) throw err;
        }
      }
      if (!response) throw lastErr;

      const parsed = safeJsonParse<Record<string, unknown>>(response.text || '');
      if (!parsed || !parsed.title) {
        res.status(502).json({error: 'AI không trả về đề xuất thử nghiệm ICE hợp lệ.'});
        return;
      }

      const validStages = new Set(['Acquisition', 'Activation', 'Revenue', 'Retention', 'Referral']);
      const stage = validStages.has(String(parsed.stage)) ? String(parsed.stage) : 'Conversion' === String(parsed.stage) ? 'Activation' : 'Revenue';

      res.json({
        ok: true,
        suggestion: {
          title: String(parsed.title),
          stage,
          hypothesis: String(parsed.hypothesis || ''),
          metricTarget: String(parsed.metricTarget || ''),
          impact: Math.min(10, Math.max(1, Math.round(Number(parsed.impact || 8)))),
          confidence: Math.min(10, Math.max(1, Math.round(Number(parsed.confidence || 8)))),
          ease: Math.min(10, Math.max(1, Math.round(Number(parsed.ease || 7)))),
          rationale: String(parsed.rationale || ''),
          actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps.map(String).slice(0, 4) : [],
        },
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // 5c. Brand & Growth OS: AI Bottleneck Deep-Dive Action Playbook ("Mở công cụ xử lý")
  app.post('/api/growth/action-playbook', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }

      const body = req.body || {};
      const profile = body.profile || {};
      const weakestPillar = body.weakestPillar || {};
      const economics = body.economics || {};
      const computedEcon = body.computedEcon || {};

      const prompt = [
        'Bạn là Giám đốc Tăng trưởng TMĐT tại Việt Nam cho thương hiệu THE DAIKY MIX.',
        `Hãy tạo KẾ HOẠCH XỬ LÝ CHUYÊN SÂU cho điểm nghẽn yếu nhất hiện tại: ${String(weakestPillar.label || '')} (${Number(weakestPillar.score || 0)}/10).`,
        `Module đích: ${String(weakestPillar.targetModule || 'retention')}`,
        `Thương hiệu: ${String(profile.brandName || 'The Daiky Mix')} — ${String(profile.flagshipOffer || '')}`,
        `Unit Economics: AOV=${economics.aov}đ, COGS=${economics.cogs}đ, CAC=${economics.cac}đ, CM2=${Math.round(Number(computedEcon.cm2 || 0))}đ, CM3=${Math.round(Number(computedEcon.cm3 || 0))}đ, LTV:CAC=${Number(computedEcon.ltvCacRatio || 0).toFixed(2)}x.`,
        'Trả JSON đúng schema bằng tiếng Việt thực chiến: tiêu đề kế hoạch, chẩn đoán gốc, 4 đầu việc cụ thể làm trong 48h tới, 1 mẫu kịch bản/offer hành động nhanh, và KPI đo lường.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {type: Type.STRING},
              rootDiagnosis: {type: Type.STRING},
              executionChecklist: {type: Type.ARRAY, items: {type: Type.STRING}},
              quickWinScript: {type: Type.STRING},
              kpiWatch: {type: Type.STRING},
            },
            required: ['title', 'rootDiagnosis', 'executionChecklist', 'quickWinScript', 'kpiWatch'],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown>>(response.text || '');
      if (!parsed || !parsed.title) {
        res.status(502).json({error: 'AI chưa trả về kế hoạch xử lý hợp lệ, vui lòng thử lại.'});
        return;
      }

      res.json({
        ok: true,
        playbook: {
          title: String(parsed.title),
          targetModule: String(weakestPillar.targetModule || 'retention'),
          bottleneckLabel: String(weakestPillar.label || 'Điểm nghẽn chính'),
          rootDiagnosis: String(parsed.rootDiagnosis || ''),
          executionChecklist: Array.isArray(parsed.executionChecklist)
            ? parsed.executionChecklist.map(String).slice(0, 5)
            : [],
          quickWinScript: String(parsed.quickWinScript || ''),
          kpiWatch: String(parsed.kpiWatch || ''),
          generatedAt: new Date().toISOString(),
          sourceMode: 'express',
        },
      });
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  // =========================================================================
  // 6. UNIFIED STOREFRONT + SMART SHOP CENTRAL API ENGINE
  // =========================================================================
  const DATA_DIR = path.resolve(__dirname, '.data');
  const STORE_FILE = path.join(DATA_DIR, 'store-state.json');

  interface StoreVariant {
    id: string;
    label: string;
    skuSuffix?: string;
    priceDelta?: number;
    dimensions?: string;
  }

  interface CentralProduct {
    id: string;
    sku: string;
    name: string;
    category: string;
    supplier: string;
    cost_price: number;
    selling_price: number;
    min_stock: number;
    stock: number;
    publishStatus: 'draft' | 'published' | 'hidden' | 'out_of_stock' | 'discontinued';
    description: string;
    image: string;
    gallery: string[];
    dimensions: string;
    highlights: string[];
    variants: StoreVariant[];
    dropshipMode: boolean;
    updatedAt: string;
  }

  interface CentralOrder {
    id: string;
    order_code: string;
    order_date: string;
    customer: string;
    sku: string;
    product_name: string;
    quantity: number;
    unit_price: number;
    total_amount: number;
    status: string;
    channel: 'Website' | 'Shopee' | 'TikTok' | 'Direct';
    phone: string;
    address: string;
    province: string;
    ward: string;
    note: string;
    payment_method: 'COD' | 'BANK_TRANSFER';
    payment_status: 'unpaid' | 'pending_verification' | 'paid' | 'refunded';
    fulfillment_status: string;
    carrier: string;
    tracking_no: string;
    idempotency_key: string;
    subtotal: number;
    shipping_fee: number;
    discount_amount: number;
    items: Array<{
      sku: string;
      product_name: string;
      variant?: string;
      quantity: number;
      unit_price: number;
      line_total: number;
      engraving_note?: string;
    }>;
    status_history: Array<{status: string; at: string; actor: string; note?: string}>;
    updated_at: string;
  }

  interface CentralReservation {
    id: string;
    order_code: string;
    sku: string;
    quantity: number;
    status: 'active' | 'committed' | 'released' | 'expired';
    expires_at: string;
    created_at: string;
  }

  interface CentralAuditLog {
    id: string;
    actor: string;
    action: string;
    entity: string;
    timestamp: string;
    result: 'success' | 'warning' | 'error';
    detail?: string;
  }

  interface CentralAnalytics {
    pageViews: number;
    productViews: number;
    addToCartCount: number;
    checkoutStartedCount: number;
    ordersCompletedCount: number;
    lastUpdatedAt: string;
  }

  interface CentralFinanceRecord {
    id: string;
    type: 'INCOME' | 'EXPENSE';
    category: string;
    amount: number;
    transaction_date: string;
    note: string;
  }

  interface CentralStoreState {
    gasBridgeUrl: string;
    lastSyncedAt: string;
    products: CentralProduct[];
    orders: CentralOrder[];
    finance: CentralFinanceRecord[];
    reservations: CentralReservation[];
    auditLogs: CentralAuditLog[];
    analytics: CentralAnalytics;
  }

  const createSeedStoreState = (): CentralStoreState => {
    const nowIso = new Date().toISOString();
    return {
      gasBridgeUrl: '',
      lastSyncedAt: nowIso,
      products: [
        {
          id: 'sp-tdm-cube-12-pro',
          sku: 'TDM-CUBE-12-PRO',
          name: 'Đèn Ngủ Tiểu Cảnh Rêu LumiCube Pro 12cm (Full Giftbox)',
          category: 'Đèn tiểu cảnh cao cấp',
          supplier: '1688 + Xưởng Mộc CNC VN',
          cost_price: 230000,
          selling_price: 449000,
          min_stock: 5,
          stock: 15,
          publishStatus: 'published',
          description:
            'Phiên bản LumiCube Pro 12cm cỡ lớn với nắp gỗ óc chó LED âm 3000K có dimmer chỉnh 3 mức sáng, đế Midnight Navy khắc bảng đồng cá nhân hóa và hệ sinh thái rêu bảo tồn thật xanh bền 3–5 năm không cần tưới nước.',
          image: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
          gallery: [
            '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
            '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
            '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
          ],
          dimensions: '12×12×12cm',
          highlights: [
            'Nắp gỗ óc chó LED âm 3000K + dimmer chỉnh sáng qua cổng USB.',
            'Tặng kèm khắc tên laser miễn phí trên thẻ đồng/acrylic vàng.',
            'Hộp cứng Midnight Navy + khay xốp EPE CNC + túi kem quai dệt + 2 thiệp.',
          ],
          variants: [
            {id: 'v-bday', label: 'Option A · Hộp Navy · Chủ đề Sinh nhật', priceDelta: 0},
            {id: 'v-healing', label: 'Option A · Hộp Navy · Chủ đề Desk Healing', priceDelta: 0},
            {id: 'v-couple', label: 'Option A · Hộp Navy · Couple Kỷ niệm (2 Gấu)', priceDelta: 20000},
          ],
          dropshipMode: false,
          updatedAt: nowIso,
        },
        {
          id: 'sp-tdm-cube-10',
          sku: 'TDM-CUBE-10',
          name: 'Đèn Ngủ Tiểu Cảnh Rêu LumiCube Standard 10cm',
          category: 'Đèn tiểu cảnh lắp sẵn',
          supplier: '1688 + Xưởng Mộc VN',
          cost_price: 165000,
          selling_price: 339000,
          min_stock: 8,
          stock: 20,
          publishStatus: 'published',
          description:
            'Mẫu LumiCube Standard 10cm nhỏ gọn đặt bàn làm việc, kệ sách hoặc tab đầu giường. Kết hợp rêu tuần lộc thật, lũa linh sam, charm resin sơn lì và ánh sáng vàng ấm 3000K thư giãn.',
          image: '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
          gallery: [
            '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
            '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
            '/src/assets/images/daiky_unboxing_hero_1795877876686.jpg',
            '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
          ],
          dimensions: '10×10×10cm',
          highlights: [
            'Rêu bảo tồn tự nhiên không cần ánh nắng hay tưới nước.',
            'Đóng gói chống sốc 2 lớp (Hộp Navy EPE CNC hoặc Kraft Window), bảo hành vỡ kính 1 đổi 1 trong 24h.',
            'Sẵn sàng đi tặng với bộ thiệp & túi quà chuẩn THE DAIKY MIX.',
          ],
          variants: [
            {id: 'v-std-bday', label: 'Option A · Hộp Navy (Gấu Sinh nhật)', priceDelta: 0},
            {id: 'v-std-astro', label: 'Option A · Hộp Navy (Phi hành gia)', priceDelta: 10000},
            {id: 'v-std-kraft', label: 'Option B · Hộp Kraft Window + Nơ Navy', priceDelta: -15000},
          ],
          dropshipMode: false,
          updatedAt: nowIso,
        },
        {
          id: 'sp-tdm-diy-kit',
          sku: 'TDM-DIY-KIT',
          name: 'Bộ Kit Tự Làm Tiểu Cảnh Rêu LumiCube DIY 10cm',
          category: 'Bộ Kit DIY Quà tặng',
          supplier: '1688 + Xưởng Mộc VN',
          cost_price: 135000,
          selling_price: 269000,
          min_stock: 10,
          stock: 15,
          publishStatus: 'published',
          description:
            'Trọn bộ tự tay decor món quà ý nghĩa chỉ trong 15 phút: Bể kính viền đen 10cm, nắp gỗ LED USB, rêu bảo tồn phân tầng màu, lũa linh sam, sỏi suối, nhíp gắp dài và charm resin chọn lọc.',
          image: '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
          gallery: [
            '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
            '/src/assets/images/pkg_diy_tray_1795877437206.jpg',
            '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
          ],
          dimensions: '10×10×10cm',
          highlights: [
            'Đầy đủ phụ kiện, keo trung tính an toàn không làm mờ kính.',
            'Kèm video QR hướng dẫn bố cục từng bước cực dễ làm.',
            'Hỗ trợ đóng gói Option A Hộp Navy hoặc Option B Kraft Window cho Workshop/DIY.',
          ],
          variants: [
            {id: 'v-diy-bear', label: 'Option A · Bộ Kit + Charm Gấu Resin', priceDelta: 0},
            {id: 'v-diy-cat', label: 'Option A · Bộ Kit + Charm Mèo Đọc Sách', priceDelta: 0},
            {id: 'v-diy-kraft', label: 'Option B · Kraft Window + Nơ Navy (Workshop)', priceDelta: -10000},
          ],
          dropshipMode: true,
          updatedAt: nowIso,
        },
        {
          id: 'sp-tdm-aroma-crystal',
          sku: 'TDM-AROMA-CRYSTAL',
          name: 'Đèn Khuếch Tán Tinh Dầu Đá Thạch Anh & Muối Hồng LumiAroma',
          category: 'Đèn Tinh Dầu & Pha Lê',
          supplier: '1688 Turnkey + NCC Tinh dầu & Bao bì VN',
          cost_price: 168000,
          selling_price: 399000,
          min_stock: 8,
          stock: 20,
          publishStatus: 'published',
          description:
            'Tinh thể đá thạch anh trắng & muối hồng tự nhiên trong cốc thủy tinh borosilicate dày 3.5mm trên đế gỗ óc chó LED 3000K giúp khuếch tán tinh dầu không cần nước. Tặng kèm chai tinh dầu 30ml (MSDS) và hộp Navy khay EPE CNC.',
          image: '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
          gallery: [
            '/src/assets/images/aroma_crystal_hero_1796274013009.jpg',
            '/src/assets/images/pkg_epe_aroma_crystal_1796403490765.jpg',
            '/src/assets/images/content_aroma_evening_diffuser_1796371551716.jpg',
            '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
          ],
          dimensions: '11×11×13.5cm',
          highlights: [
            'Chai tinh dầu thiên nhiên 30ml (Trà Trắng / Tuyết Tùng) có kiểm định MSDS.',
            'Không khói, không lửa, an toàn đặt đầu giường & cạnh laptop làm việc.',
            'Hộp Navy khay EPE CNC tách khoang đá & chai 30ml hoặc Option B Kraft Window.',
          ],
          variants: [
            {id: 'v-aroma-whitetea', label: 'Option A · Hộp Navy · Tinh dầu Trà Trắng 30ml', priceDelta: 0},
            {id: 'v-aroma-cedar', label: 'Option A · Hộp Navy · Tinh dầu Gỗ Tuyết Tùng 30ml', priceDelta: 0},
            {id: 'v-aroma-kraft', label: 'Option B · Kraft Window + Nơ Navy', priceDelta: -15000},
          ],
          dropshipMode: false,
          updatedAt: nowIso,
        },
        {
          id: 'sp-tdm-sandflow-lamp',
          sku: 'TDM-SANDFLOW-LAMP',
          name: 'Đèn Tranh Cát Thủy Tinh Chuyển Động 3D LumiSand Zen',
          category: 'Đèn Decor Chuyển Động',
          supplier: '1688 Turnkey + Xưởng Bao bì VN',
          cost_price: 195000,
          selling_price: 429000,
          min_stock: 6,
          stock: 15,
          publishStatus: 'published',
          description:
            'Tranh cát 3D borosilicate Ø18cm xoay 360° tạo dòng chảy núi cát Navy–Gold độc bản mỗi lần đảo chiều, kết hợp chân đế gỗ óc chó LED 3000K và bảng đồng THE DAIKY MIX.',
          image: '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
          gallery: [
            '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg',
            '/src/assets/images/pkg_epe_sandflow_flat_1796403491931.jpg',
            '/src/assets/images/content_sandflow_zen_desk_1796371553041.jpg',
            '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
          ],
          dimensions: 'Ø 18cm · Đế 19×5.5×4.5cm',
          highlights: [
            'Kính cường lực 2 lớp trong suốt kèm ống chỉnh bọt khí chuẩn xưởng.',
            'Chân đế gỗ óc chó LED 3000K dịu mắt, gắn bảng đồng khắc tên THE DAIKY MIX.',
            'Hộp Navy khay xốp CNC phẳng 25mm chống vỡ tuyệt đối khi ship toàn quốc.',
          ],
          variants: [
            {id: 'v-sand-navy-gold', label: 'Option A · Hộp Navy · Cát Navy & Vàng Champagne', priceDelta: 0},
            {id: 'v-sand-gold', label: 'Option A · Hộp Navy · Cát Sa Mạc Vàng Ấm', priceDelta: 0},
            {id: 'v-sand-kraft', label: 'Option B · Kraft Window + Nơ Navy', priceDelta: -15000},
          ],
          dropshipMode: false,
          updatedAt: nowIso,
        },
        {
          id: 'sp-ref-crystal-b2b',
          sku: 'REF-CRYSTAL-B2B',
          name: 'Đèn Khối Pha Lê Khắc Laser 3D Kèm Ống Cắm Bút Gỗ B2B',
          category: 'Quà Tặng K9 & B2B',
          supplier: 'Xưởng 1688 Phố Giang + Laser & Bao bì VN',
          cost_price: 245000,
          selling_price: 489000,
          min_stock: 10,
          stock: 20,
          publishStatus: 'published',
          description:
            'Khối pha lê quang học K9 chữ nhật 10×6×6cm khắc laser 3D nội khối (Dải Ngân Hà / Hoa Sen / Công trình B2B) đặt trên đế gỗ óc chó 21×7×11cm tích hợp ống cắm bút cảm ứng chạm 3 mức sáng.',
          image: '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
          gallery: [
            '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg',
            '/src/assets/images/pkg_epe_crystal_b2b_1796403491900.jpg',
            '/src/assets/images/content_k9_b2b_giftset_1796371568741.jpg',
            '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
          ],
          dimensions: 'Đế 21×7×11cm · Khối K9 10×6×6cm',
          highlights: [
            'Khắc laser 3D vĩnh viễn bên trong lòng khối pha lê K9 siêu trong.',
            'Đế gỗ liền ống cắm bút + nút chạm cảm ứng, hỗ trợ khắc logo doanh nghiệp từ 10 bộ.',
            'Hộp cứng Navy khay EPE CNC 25mm tách riêng 2 khoang pha lê & đế gỗ.',
          ],
          variants: [
            {id: 'v-k9-galaxy', label: 'Option A · Hộp Navy · Khối K9 Dải Ngân Hà', priceDelta: 0},
            {id: 'v-k9-lotus', label: 'Option A · Hộp Navy · Khối K9 Hoa Sen Phong Thủy', priceDelta: 0},
            {id: 'v-k9-b2b', label: 'Option A · Khắc Logo Doanh Nghiệp Riêng (B2B)', priceDelta: 30000},
          ],
          dropshipMode: false,
          updatedAt: nowIso,
        },
      ],
      orders: [],
      finance: [],
      reservations: [],
      auditLogs: [
        {
          id: 'audit-init',
          actor: 'System',
          action: 'INIT_UNIFIED_STORE',
          entity: 'StoreCatalog',
          timestamp: nowIso,
          result: 'success',
          detail: 'Khởi tạo nguồn dữ liệu trung tâm 6 SKU chuẩn cho Storefront & SMART SHOP',
        },
      ],
      analytics: {
        pageViews: 0,
        productViews: 0,
        addToCartCount: 0,
        checkoutStartedCount: 0,
        ordersCompletedCount: 0,
        lastUpdatedAt: nowIso,
      },
    };
  };

  function readStoreState(): CentralStoreState {
    try {
      if (!fs.existsSync(STORE_FILE)) {
        const seed = createSeedStoreState();
        writeStoreState(seed);
        return seed;
      }
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8')) as Partial<CentralStoreState>;
      const seed = createSeedStoreState();
      const state: CentralStoreState = {
        gasBridgeUrl: String(parsed.gasBridgeUrl || ''),
        lastSyncedAt: String(parsed.lastSyncedAt || seed.lastSyncedAt),
        products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : seed.products,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        finance: Array.isArray(parsed.finance) ? parsed.finance : [],
        reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : seed.auditLogs,
        analytics: parsed.analytics ? {...seed.analytics, ...parsed.analytics} : seed.analytics,
      };
      // Expire timed-out active reservations automatically
      const nowMs = Date.now();
      let changed = false;
      if (!state.auditLogs.some((l) => l.id === 'audit-seed-unify-6skus-v3')) {
        const seedBySku = new Map(seed.products.map((sp) => [sp.sku.toUpperCase(), sp]));
        const brokenImageTokens = [
          'sandflow_lamp_hero_1796274011919',
          'sandflow_lamp_hero_1796274013819',
          'ref_crystal_led_ball_1796273986431',
          'IMG_5286_883dc7d8',
          'crystal_b2b_hero.jpg',
        ];
        const nextProducts: CentralProduct[] = state.products.map((existing) => {
          const skuKey = String(existing.sku || '').trim().toUpperCase();
          const canonical = seedBySku.get(skuKey);
          if (!canonical) return existing;
          const imgStr = String(existing.image || '');
          const hasBrokenImg = !imgStr || brokenImageTokens.some((tok) => imgStr.includes(tok));
          const isLegacyCrystal =
            skuKey === 'REF-CRYSTAL-B2B' &&
            (String(existing.name || '').includes('Quả Cầu') || Number(existing.cost_price) === 148000);
          return {
            ...existing,
            name: canonical.name,
            category: canonical.category,
            supplier: canonical.supplier,
            dimensions: canonical.dimensions,
            cost_price: isLegacyCrystal || !existing.cost_price ? canonical.cost_price : existing.cost_price,
            selling_price: isLegacyCrystal || !existing.selling_price ? canonical.selling_price : existing.selling_price,
            description: isLegacyCrystal ? canonical.description : existing.description || canonical.description,
            image: hasBrokenImg ? canonical.image : existing.image,
            gallery: hasBrokenImg || !existing.gallery?.length ? canonical.gallery : existing.gallery,
            highlights: isLegacyCrystal || !existing.highlights?.length ? canonical.highlights : existing.highlights,
            variants: isLegacyCrystal || !existing.variants?.length ? canonical.variants : existing.variants,
            updatedAt: new Date(nowMs).toISOString(),
          };
        });
        const existingSkus = new Set(nextProducts.map((p) => String(p.sku || '').trim().toUpperCase()));
        seed.products.forEach((sp) => {
          if (!existingSkus.has(sp.sku.toUpperCase())) {
            nextProducts.push(sp);
          }
        });
        state.products = nextProducts;
        state.auditLogs = [
          {
            id: 'audit-seed-unify-6skus-v3',
            actor: 'System',
            action: 'UNIFY_CANONICAL_6_SKUS',
            entity: 'StoreCatalog',
            timestamp: new Date(nowMs).toISOString(),
            result: 'success',
            detail: 'Chuẩn hóa đồng bộ 6 SKU, ảnh Studio sạch & thông số kích thước/giá vốn',
          },
          ...state.auditLogs,
        ];
        changed = true;
      }
      state.reservations.forEach((r) => {
        if (r.status === 'active' && r.expires_at && Date.parse(r.expires_at) < nowMs) {
          r.status = 'expired';
          changed = true;
        }
      });
      if (changed) writeStoreState(state);
      return state;
    } catch {
      const seed = createSeedStoreState();
      writeStoreState(seed);
      return seed;
    }
  }

  function writeStoreState(state: CentralStoreState): void {
    fs.mkdirSync(DATA_DIR, {recursive: true});
    const tmp = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
  }

  function isAllowedGasUrl(rawUrl: string): boolean {
    if (!rawUrl) return false;
    try {
      const parsed = new URL(rawUrl.trim());
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com')
      );
    } catch {
      return false;
    }
  }

  function computeReservedBySku(reservations: CentralReservation[]): Record<string, number> {
    const nowMs = Date.now();
    const map: Record<string, number> = {};
    reservations.forEach((r) => {
      if (r.status !== 'active') return;
      if (r.expires_at && Date.parse(r.expires_at) < nowMs) return;
      const sku = r.sku.toUpperCase();
      map[sku] = (map[sku] || 0) + Number(r.quantity || 0);
    });
    return map;
  }

  function toPublicProductDto(p: CentralProduct, reservedMap: Record<string, number>) {
    const reserved = reservedMap[p.sku.toUpperCase()] || 0;
    const availableQty = Math.max(0, Number(p.stock || 0) - reserved);
    const stockStatus =
      availableQty > (p.min_stock || 5)
        ? 'in_stock'
        : availableQty > 0
          ? 'low_stock'
          : p.dropshipMode
            ? 'backorder'
            : 'out_of_stock';
    const stockLabel =
      stockStatus === 'in_stock'
        ? 'Còn hàng sẵn kho'
        : stockStatus === 'low_stock'
          ? 'Còn ít hàng tại xưởng'
          : stockStatus === 'backorder'
            ? 'Còn nhận đơn – xác nhận nguồn hàng'
            : 'Tạm hết hàng';
    // Strictly omit cost_price, supplier, and internal operational notes
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      category: p.category,
      selling_price: Number(p.selling_price || 0),
      publishStatus: p.publishStatus,
      stockStatus,
      stockLabel,
      availableQty,
      description: p.description,
      image: p.image,
      gallery: p.gallery?.length ? p.gallery : [p.image].filter(Boolean),
      dimensions: p.dimensions,
      highlights: p.highlights || [],
      variants: p.variants || [],
      dropshipMode: Boolean(p.dropshipMode),
    };
  }

  function maskPiiValue(str: string): string {
    const s = str.trim();
    if (!s) return '';
    if (s.length <= 4) return `${s[0]}***`;
    return `${s.slice(0, 2)}***${s.slice(-2)}`;
  }

  // Lightweight in-memory rate limiter for public storefront routes
  const rateBuckets = new Map<string, {count: number; resetAt: number}>();
  function checkRateLimit(bucketKey: string, maxRequests: number, windowMs = 60_000): boolean {
    const now = Date.now();
    const cur = rateBuckets.get(bucketKey);
    if (!cur || cur.resetAt < now) {
      rateBuckets.set(bucketKey, {count: 1, resetAt: now + windowMs});
      return true;
    }
    if (cur.count >= maxRequests) return false;
    cur.count += 1;
    return true;
  }

  // Public Storefront: Published Product Catalog (No cost_price, no supplier)
  app.get('/api/store/products', (_req, res) => {
    const state = readStoreState();
    const reservedMap = computeReservedBySku(state.reservations);
    const products = state.products
      .filter((p) => p.publishStatus === 'published')
      .map((p) => toPublicProductDto(p, reservedMap));
    res.json({
      ok: true,
      products,
      lastSyncedAt: state.lastSyncedAt,
    });
  });

  app.get('/api/store/products/:sku', (req, res) => {
    const skuParam = String(req.params.sku || '').trim().toUpperCase();
    const state = readStoreState();
    const reservedMap = computeReservedBySku(state.reservations);
    const found = state.products.find(
      (p) => p.publishStatus === 'published' && (p.sku.toUpperCase() === skuParam || p.id === req.params.sku),
    );
    if (!found) {
      res.status(404).json({error: 'Sản phẩm không tồn tại hoặc chưa mở bán công khai.'});
      return;
    }
    res.json({ok: true, product: toPublicProductDto(found, reservedMap)});
  });

  // Public Storefront: Create Website Order (Server-authoritative pricing, stock reservation, idempotent)
  app.post('/api/store/orders', async (req, res) => {
    const ipKey = `order:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 20, 60_000)) {
      res.status(429).json({error: 'Quá nhiều yêu cầu đặt hàng. Vui lòng thử lại sau 1 phút.'});
      return;
    }

    const body = req.body || {};
    const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 100);
    if (idempotencyKey.length < 8) {
      res.status(400).json({error: 'Thiếu mã chống trùng đơn hợp lệ (idempotencyKey).'});
      return;
    }

    const state = readStoreState();
    const existing = state.orders.find((o) => o.idempotency_key === idempotencyKey);
    if (existing) {
      res.json({
        ok: true,
        deduplicated: true,
        receipt: {
          orderCode: existing.order_code,
          orderDate: existing.order_date,
          status: existing.status,
          paymentMethod: existing.payment_method,
          paymentStatus: existing.payment_status,
          subtotal: existing.subtotal,
          shippingFee: existing.shipping_fee,
          totalAmount: existing.total_amount,
          items: existing.items,
          createdAt: existing.updated_at,
        },
      });
      return;
    }

    const customerName = String(body.customerName || '').trim().slice(0, 120);
    const phone = String(body.phone || '').replace(/\s+/g, '').slice(0, 16);
    const address = String(body.address || '').trim().slice(0, 240);
    const province = String(body.province || '').trim().slice(0, 80);
    const ward = String(body.ward || '').trim().slice(0, 80);
    const note = String(body.note || '').trim().slice(0, 400);
    const paymentMethod: 'COD' | 'BANK_TRANSFER' =
      body.paymentMethod === 'BANK_TRANSFER' ? 'BANK_TRANSFER' : 'COD';
    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 20) : [];

    if (customerName.length < 2) {
      res.status(400).json({error: 'Vui lòng nhập họ tên người nhận hợp lệ.'});
      return;
    }
    if (!/^0\d{8,10}$/.test(phone)) {
      res.status(400).json({error: 'Số điện thoại Việt Nam phải bắt đầu bằng 0 và gồm 9–11 chữ số.'});
      return;
    }
    if (address.length < 5 || !province) {
      res.status(400).json({error: 'Vui lòng nhập đầy đủ địa chỉ nhận hàng và Tỉnh/Thành phố.'});
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({error: 'Giỏ hàng đang trống.'});
      return;
    }

    const reservedMap = computeReservedBySku(state.reservations);
    const preparedItems: CentralOrder['items'] = [];
    let subtotal = 0;

    for (const rawIt of rawItems) {
      const sku = String(rawIt?.sku || '').trim().toUpperCase();
      const qty = Math.floor(Number(rawIt?.quantity || 0));
      if (!sku || !Number.isFinite(qty) || qty < 1 || qty > 50) {
        res.status(400).json({error: 'Số lượng sản phẩm không hợp lệ (1–50).'});
        return;
      }

      const prod = state.products.find((p) => p.sku.toUpperCase() === sku);
      if (!prod || prod.publishStatus !== 'published') {
        res.status(400).json({error: `Sản phẩm ${sku} hiện không còn mở bán công khai.`});
        return;
      }

      const alreadyRequestedSameSku = preparedItems
        .filter((pi) => pi.sku.toUpperCase() === sku)
        .reduce((s, pi) => s + pi.quantity, 0);
      const avail = Math.max(0, Number(prod.stock || 0) - (reservedMap[sku] || 0) - alreadyRequestedSameSku);
      if (!prod.dropshipMode && avail < qty) {
        res.status(409).json({
          error: `Sản phẩm "${prod.name}" chỉ còn ${avail} bộ khả dụng.`,
        });
        return;
      }

      // Compute price strictly from server catalog (ignore any client price!)
      let unitPrice = Number(prod.selling_price || 0);
      const variantLabel = String(rawIt?.variant || '').trim().slice(0, 120);
      if (variantLabel && Array.isArray(prod.variants)) {
        const matched = prod.variants.find((v) => v.label === variantLabel || v.id === variantLabel);
        if (matched && Number.isFinite(Number(matched.priceDelta))) {
          unitPrice = Math.max(0, unitPrice + Number(matched.priceDelta));
        }
      }

      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      preparedItems.push({
        sku: prod.sku,
        product_name: variantLabel ? `${prod.name} (${variantLabel})` : prod.name,
        variant: variantLabel || undefined,
        quantity: qty,
        unit_price: unitPrice,
        line_total: lineTotal,
        engraving_note: String(rawIt?.engraving_note || '').trim().slice(0, 80) || undefined,
      });
    }

    const shippingFee = subtotal >= 500_000 ? 0 : 30_000;
    const totalAmount = subtotal + shippingFee;
    const nowIso = new Date().toISOString();
    const orderDate = nowIso.slice(0, 10);
    const stamp = nowIso.replace(/[-:T.Z]/g, '').slice(2, 12);
    const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
    const orderCode = `TDM-${stamp}-${rand}`;
    const orderId = `ord_web_${Date.now()}_${rand}`;
    const paymentStatus = paymentMethod === 'BANK_TRANSFER' ? 'pending_verification' : 'unpaid';

    const newOrder: CentralOrder = {
      id: orderId,
      order_code: orderCode,
      order_date: orderDate,
      customer: customerName,
      sku: preparedItems[0].sku,
      product_name:
        preparedItems.length > 1
          ? `${preparedItems[0].product_name} (+${preparedItems.length - 1} SP)`
          : preparedItems[0].product_name,
      quantity: preparedItems.reduce((s, it) => s + it.quantity, 0),
      unit_price: preparedItems[0].unit_price,
      total_amount: totalAmount,
      status: 'new',
      channel: 'Website',
      phone,
      address,
      province,
      ward,
      note,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      fulfillment_status: 'pending',
      carrier: '',
      tracking_no: '',
      idempotency_key: idempotencyKey,
      subtotal,
      shipping_fee: shippingFee,
      discount_amount: 0,
      items: preparedItems,
      status_history: [
        {
          status: 'new',
          at: nowIso,
          actor: 'WebsiteStorefront',
          note: `Khách đặt đơn ${paymentMethod === 'BANK_TRANSFER' ? '(Chờ kiểm tra CK)' : '(COD)'}`,
        },
      ],
      updated_at: nowIso,
    };

    state.orders.unshift(newOrder);
    const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();
    preparedItems.forEach((it, idx) => {
      state.reservations.push({
        id: `res_${orderId}_${idx}`,
        order_code: orderCode,
        sku: it.sku,
        quantity: it.quantity,
        status: 'active',
        expires_at: expiresAt,
        created_at: nowIso,
      });
    });

    state.analytics.ordersCompletedCount += 1;
    state.analytics.lastUpdatedAt = nowIso;
    state.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actor: 'WebsiteCustomer',
      action: 'CREATE_STORE_ORDER',
      entity: orderCode,
      timestamp: nowIso,
      result: 'success',
      detail: `${totalAmount.toLocaleString('vi-VN')}đ · ${paymentMethod} · ${preparedItems.length} dòng SP`,
    });
    if (state.auditLogs.length > 250) state.auditLogs.length = 250;
    state.lastSyncedAt = nowIso;
    writeStoreState(state);

    // Optional mirror into linked Google Apps Script backend (SSRF allowlisted)
    if (state.gasBridgeUrl && isAllowedGasUrl(state.gasBridgeUrl)) {
      fetch(state.gasBridgeUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          action: 'createStoreOrder',
          payload: {
            idempotencyKey,
            customerName,
            phone,
            address,
            province,
            ward,
            note,
            paymentMethod,
            items: preparedItems,
          },
        }),
      }).catch(() => {
        // Non-fatal: order is already safely saved in central server store for SMART SHOP pull
      });
    }

    res.status(201).json({
      ok: true,
      receipt: {
        orderCode,
        orderDate,
        status: 'new',
        paymentMethod,
        paymentStatus,
        subtotal,
        shippingFee,
        totalAmount,
        items: preparedItems,
        createdAt: nowIso,
        bankTransferInfo:
          paymentMethod === 'BANK_TRANSFER'
            ? {
                bankName: 'MB Bank (Ngân hàng Quân Đội)',
                accountNo: '0909888686',
                accountName: 'THE DAIKY MIX STUDIO',
                transferContent: `TDM ${orderCode}`,
              }
            : undefined,
      },
    });
  });

  // Public Storefront: Masked Order Lookup (requires Order Code + Phone verification)
  app.get('/api/store/orders/lookup', (req, res) => {
    const ipKey = `lookup:${req.ip || 'local'}`;
    if (!checkRateLimit(ipKey, 30, 60_000)) {
      res.status(429).json({error: 'Quá nhiều lượt tra cứu. Vui lòng thử lại sau.'});
      return;
    }

    const orderCode = String(req.query.orderCode || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').replace(/\s+/g, '');
    if (!orderCode || phone.length < 4) {
      res.status(400).json({error: 'Vui lòng nhập Mã đơn hàng và Số điện thoại (tối thiểu 4 số cuối).'});
      return;
    }

    const state = readStoreState();
    const ord = state.orders.find((o) => o.order_code.toUpperCase() === orderCode);
    if (!ord || !ord.phone) {
      res.status(404).json({error: 'Không tìm thấy đơn hàng khớp với thông tin đã cung cấp.'});
      return;
    }

    const phoneOk = ord.phone === phone || (phone.length === 4 && ord.phone.endsWith(phone));
    if (!phoneOk) {
      res.status(403).json({error: 'Số điện thoại xác thực không khớp với đơn hàng.'});
      return;
    }

    res.json({
      ok: true,
      order: {
        orderCode: ord.order_code,
        orderDate: ord.order_date,
        status: ord.status,
        paymentMethod: ord.payment_method,
        paymentStatus: ord.payment_status,
        maskedCustomer: maskPiiValue(ord.customer),
        maskedPhone: `${ord.phone.slice(0, 3)}****${ord.phone.slice(-3)}`,
        maskedAddress: `${ord.ward ? `***, ${ord.ward}, ` : '***, '}${ord.province}`,
        subtotal: ord.subtotal,
        shippingFee: ord.shipping_fee,
        totalAmount: ord.total_amount,
        carrier: ord.carrier || '',
        trackingNo: ord.tracking_no || '',
        items: ord.items,
        statusHistory: ord.status_history || [],
        updatedAt: ord.updated_at,
      },
    });
  });

  // Public Storefront: Funnel Analytics Events
  app.post('/api/store/events', (req, res) => {
    const ev = String(req.body?.event || '').trim();
    const state = readStoreState();
    const nowIso = new Date().toISOString();
    if (ev === 'page_view') state.analytics.pageViews += 1;
    else if (ev === 'product_view') state.analytics.productViews += 1;
    else if (ev === 'add_to_cart') state.analytics.addToCartCount += 1;
    else if (ev === 'checkout_started') state.analytics.checkoutStartedCount += 1;
    state.analytics.lastUpdatedAt = nowIso;
    writeStoreState(state);
    res.json({ok: true});
  });

  // SMART SHOP Manager Bridge: Pull Website orders, reservations, analytics & audit logs
  app.get('/api/shop/bridge-state', (_req, res) => {
    const state = readStoreState();
    const reservedBySku = computeReservedBySku(state.reservations);
    res.json({
      ok: true,
      lastSyncedAt: state.lastSyncedAt,
      gasBridgeConnected: isAllowedGasUrl(state.gasBridgeUrl),
      products: state.products.map((p) => ({
        ...p,
        reserved_stock: reservedBySku[p.sku.toUpperCase()] || 0,
      })),
      orders: state.orders,
      finance: state.finance,
      reservations: state.reservations.slice(0, 120),
      auditLogs: state.auditLogs.slice(0, 150),
      storeAnalytics: state.analytics,
    });
  });

  // SMART SHOP Manager Bridge: Sync Finance Records (bidirectional with AI Workforce)
  app.post('/api/shop/sync-finance', (req, res) => {
    const body = req.body || {};
    const incoming = Array.isArray(body.finance) ? body.finance : [];
    const mode = String(body.mode || 'upsert').toLowerCase();
    const state = readStoreState();
    const nowIso = new Date().toISOString();

    const byId = new Map<string, CentralFinanceRecord>(
      mode === 'replace' ? [] : state.finance.map((f) => [f.id, f]),
    );
    for (const item of incoming) {
      const id = String(item?.id || '').trim();
      if (!id) continue;
      byId.set(id, {
        id,
        type: item?.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
        category: String(item?.category || 'Khác').slice(0, 100),
        amount: Math.max(0, Number(item?.amount || 0)),
        transaction_date: String(item?.transaction_date || nowIso.slice(0, 10)).slice(0, 20),
        note: String(item?.note || '').slice(0, 300),
      });
    }
    state.finance = Array.from(byId.values()).sort((a, b) =>
      b.transaction_date.localeCompare(a.transaction_date),
    );
    state.lastSyncedAt = nowIso;
    writeStoreState(state);
    res.json({ok: true, finance: state.finance, lastSyncedAt: nowIso});
  });

  // SMART SHOP Manager Bridge: Push updated Products / Publish visibility / GAS URL -> Storefront
  app.post('/api/shop/sync-products', (req, res) => {
    const body = req.body || {};
    const incomingProducts = Array.isArray(body.products) ? body.products : [];
    const gasUrlCandidate = String(body.gasBridgeUrl || '').trim();
    const actor = String(body.actor || 'ShopManager').slice(0, 80);

    const state = readStoreState();
    const nowIso = new Date().toISOString();

    if (gasUrlCandidate && isAllowedGasUrl(gasUrlCandidate)) {
      state.gasBridgeUrl = gasUrlCandidate;
    }

    if (incomingProducts.length > 0) {
      const isUpsertMode = String(body.mode || 'replace').trim().toLowerCase() === 'upsert';
      const existingBySku = new Map(state.products.map((p) => [p.sku.toUpperCase(), p]));
      const nextProductsMap = isUpsertMode
        ? new Map<string, CentralProduct>(existingBySku)
        : new Map<string, CentralProduct>();

      for (const item of incomingProducts) {
        const sku = String(item?.sku || '').trim().toUpperCase();
        if (!sku) continue;
        const prev = existingBySku.get(sku);
        const pubRaw = String(item.publishStatus || prev?.publishStatus || 'published');
        const validPub: CentralProduct['publishStatus'] =
          pubRaw === 'draft' ||
          pubRaw === 'hidden' ||
          pubRaw === 'out_of_stock' ||
          pubRaw === 'discontinued'
            ? pubRaw
            : 'published';

        nextProductsMap.set(sku, {
          id: String(item.id || prev?.id || `sp_${sku.toLowerCase()}`),
          sku,
          name: String(item.name || prev?.name || sku).slice(0, 200),
          category: String(item.category || prev?.category || 'Đèn tiểu cảnh').slice(0, 120),
          supplier: String(item.supplier || prev?.supplier || '').slice(0, 160),
          cost_price: Math.max(0, Number(item.cost_price ?? prev?.cost_price ?? 0)),
          selling_price: Math.max(0, Number(item.selling_price ?? prev?.selling_price ?? 0)),
          min_stock: Math.max(0, Number(item.min_stock ?? prev?.min_stock ?? 5)),
          stock:
            item.preserveExistingStock && prev
              ? Math.max(0, Number(prev.stock ?? 0))
              : Math.max(0, Number(item.stock ?? prev?.stock ?? 0)),
          publishStatus: validPub,
          description: String(item.description ?? prev?.description ?? '').slice(0, 1500),
          image: String(item.image || prev?.image || '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg'),
          gallery: Array.isArray(item.gallery) && item.gallery.length ? item.gallery : prev?.gallery || [],
          dimensions: String(item.dimensions || prev?.dimensions || '').slice(0, 80),
          highlights: Array.isArray(item.highlights) ? item.highlights : prev?.highlights || [],
          variants: Array.isArray(item.variants) ? item.variants : prev?.variants || [],
          dropshipMode: Boolean(item.dropshipMode ?? prev?.dropshipMode ?? false),
          updatedAt: nowIso,
        });
      }
      if (nextProductsMap.size > 0) {
        state.products = Array.from(nextProductsMap.values());
      }
    }

    state.lastSyncedAt = nowIso;
    state.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actor,
      action: 'SYNC_PRODUCTS_CATALOG',
      entity: `${state.products.length} SKUs`,
      timestamp: nowIso,
      result: 'success',
      detail: `Đã đồng bộ danh mục Storefront (${state.products.filter((p) => p.publishStatus === 'published').length} sản phẩm đang mở bán)`,
    });
    if (state.auditLogs.length > 250) state.auditLogs.length = 250;
    writeStoreState(state);

    res.json({
      ok: true,
      lastSyncedAt: nowIso,
      orders: state.orders,
      reservations: state.reservations.slice(0, 120),
      auditLogs: state.auditLogs.slice(0, 150),
      storeAnalytics: state.analytics,
    });
  });

  // SMART SHOP Manager Bridge: Update Order Status / Fulfillment / Payment Reconciliation
  app.post('/api/shop/orders/action', (req, res) => {
    const body = req.body || {};
    const orderCode = String(body.orderCode || body.orderId || '').trim();
    const nextStatus = body.status ? String(body.status) : undefined;
    const nextPayment = body.paymentStatus ? String(body.paymentStatus) : undefined;
    const carrier = body.carrier !== undefined ? String(body.carrier).slice(0, 80) : undefined;
    const trackingNo = body.trackingNo !== undefined ? String(body.trackingNo).slice(0, 80) : undefined;
    const note = body.note ? String(body.note).slice(0, 240) : '';
    const actor = String(body.actor || 'ShopManager').slice(0, 80);

    const state = readStoreState();
    const ord = state.orders.find((o) => o.order_code === orderCode || o.id === orderCode);
    if (!ord) {
      res.status(404).json({error: 'Không tìm thấy đơn hàng Website trên server trung tâm.'});
      return;
    }

    const nowIso = new Date().toISOString();
    if (nextStatus) {
      ord.status = nextStatus;
      ord.status_history = ord.status_history || [];
      ord.status_history.push({status: nextStatus, at: nowIso, actor, note});
      if (['cancelled', 'rejected', 'returned', 'refunded'].includes(nextStatus)) {
        state.reservations.forEach((r) => {
          if (r.order_code === ord.order_code && r.status === 'active') r.status = 'released';
        });
      } else if (['shipped', 'shipping', 'delivered', 'completed'].includes(nextStatus)) {
        state.reservations.forEach((r) => {
          if (r.order_code === ord.order_code && r.status === 'active') {
            r.status = 'committed';
            const prod = state.products.find((p) => p.sku.toUpperCase() === r.sku.toUpperCase());
            if (prod) prod.stock = Math.max(0, Number(prod.stock || 0) - Number(r.quantity || 0));
          }
        });
      }
    }
    if (nextPayment && ['unpaid', 'pending_verification', 'paid', 'refunded'].includes(nextPayment)) {
      ord.payment_status = nextPayment as CentralOrder['payment_status'];
    }
    if (carrier !== undefined) ord.carrier = carrier;
    if (trackingNo !== undefined) ord.tracking_no = trackingNo;
    ord.updated_at = nowIso;

    state.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      actor,
      action: nextPayment ? 'RECONCILE_ORDER_PAYMENT' : 'UPDATE_ORDER_FULFILLMENT',
      entity: ord.order_code,
      timestamp: nowIso,
      result: 'success',
      detail: [nextStatus && `status=${nextStatus}`, nextPayment && `payment=${nextPayment}`, trackingNo && `tracking=${trackingNo}`]
        .filter(Boolean)
        .join(' · '),
    });
    if (state.auditLogs.length > 250) state.auditLogs.length = 250;
    state.lastSyncedAt = nowIso;
    writeStoreState(state);

    res.json({ok: true, order: ord, reservations: state.reservations.slice(0, 120), auditLogs: state.auditLogs.slice(0, 150)});
  });

  // Standalone Feng Shui Project Timeline persistence & file export APIs
  const timelineStatePath = path.resolve(__dirname, '.data', 'timeline-state.json');

  app.get('/api/timeline/state', (_req, res) => {
    try {
      if (fs.existsSync(timelineStatePath)) {
        const raw = fs.readFileSync(timelineStatePath, 'utf8');
        res.json({ok: true, state: JSON.parse(raw)});
        return;
      }
    } catch {
      // Fallback to default state
    }
    res.json({ok: true, state: DEFAULT_FENG_SHUI_TIMELINE_STATE});
  });

  app.post('/api/timeline/state', (req, res) => {
    try {
      const nextState = req.body?.state || req.body;
      if (!nextState || !Array.isArray(nextState.milestones)) {
        res.status(400).json({error: 'Dữ liệu Timeline không hợp lệ.'});
        return;
      }
      fs.mkdirSync(path.dirname(timelineStatePath), {recursive: true});
      const payload = {...nextState, updatedAt: new Date().toISOString()};
      fs.writeFileSync(timelineStatePath, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ok: true, updatedAt: payload.updatedAt});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Không thể lưu Timeline.'});
    }
  });

  app.post('/api/timeline/export/pdf', async (req, res) => {
    try {
      const state = req.body?.state || DEFAULT_FENG_SHUI_TIMELINE_STATE;
      const milestones = Array.isArray(req.body?.milestones) ? req.body.milestones : state.milestones;
      const pdfBuf = await buildTimelinePdfBuffer(state, milestones);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.pdf"');
      res.send(pdfBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo file PDF.'});
    }
  });

  app.post('/api/timeline/export/docx', async (req, res) => {
    try {
      const state = req.body?.state || DEFAULT_FENG_SHUI_TIMELINE_STATE;
      const milestones = Array.isArray(req.body?.milestones) ? req.body.milestones : state.milestones;
      const docxBuf = await buildTimelineDocxBuffer(state, milestones);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="THE_DAIKY_MIX_Timeline_AtDau2005_2026_2027.docx"');
      res.send(docxBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo file Word.'});
    }
  });

  app.post('/api/timeline/manual/export/pdf', async (req, res) => {
    try {
      const manual = req.body?.manual || DEFAULT_TIMELINE_MANUAL;
      const pdfBuf = await buildManualPdfBuffer(manual);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="THE_DAIKY_MIX_SoTay_SuaCode_Timeline.pdf"');
      res.send(pdfBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo PDF Sổ tay.'});
    }
  });

  app.post('/api/timeline/manual/export/docx', async (req, res) => {
    try {
      const manual = req.body?.manual || DEFAULT_TIMELINE_MANUAL;
      const docxBuf = await buildManualDocxBuffer(manual);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="THE_DAIKY_MIX_SoTay_SuaCode_Timeline.docx"');
      res.send(docxBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo Word Sổ tay.'});
    }
  });

  // Standalone New Product Strategic Report persistence & PDF/Word export APIs
  const productReportReviewPath = path.resolve(__dirname, '.data', 'product-report-review.json');

  app.get('/api/report/review-state', (_req, res) => {
    try {
      if (fs.existsSync(productReportReviewPath)) {
        const raw = fs.readFileSync(productReportReviewPath, 'utf8');
        res.json({ok: true, state: JSON.parse(raw)});
        return;
      }
    } catch {
      // Fallback to default review state
    }
    res.json({ok: true, state: DEFAULT_REPORT_REVIEW_STATE});
  });

  app.post('/api/report/review-state', (req, res) => {
    try {
      const nextState = req.body?.state || req.body;
      if (!nextState || !nextState.decisions || !nextState.vettingChecked) {
        res.status(400).json({error: 'Dữ liệu đánh giá sản phẩm không hợp lệ.'});
        return;
      }
      fs.mkdirSync(path.dirname(productReportReviewPath), {recursive: true});
      const payload = {...nextState, updatedAt: new Date().toISOString()};
      fs.writeFileSync(productReportReviewPath, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ok: true, updatedAt: payload.updatedAt});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Không thể lưu trạng thái đánh giá.'});
    }
  });

  app.post('/api/report/export/pdf', async (req, res) => {
    try {
      const pdfBuf = await buildProductReportPdfBuffer(req.body || {});
      const isPartner = req.body?.mode === 'partner';
      const fileName = isPartner
        ? 'THE_DAIKY_MIX_Ho_So_San_Pham_Doi_Tac_B2B_KOC.pdf'
        : 'THE_DAIKY_MIX_04_Bao_Cao_San_Pham_Moi.pdf';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.send(pdfBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo file PDF Báo cáo sản phẩm.'});
    }
  });

  app.post('/api/report/export/docx', async (req, res) => {
    try {
      const docxBuf = await buildProductReportDocxBuffer(req.body || {});
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="THE_DAIKY_MIX_04_Bao_Cao_San_Pham_Moi.docx"');
      res.send(docxBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo file Word Báo cáo sản phẩm.'});
    }
  });

  // Bilingual Supplier RFQ Excel Builder & Executive Dashboard V2 Template APIs
  const supplierRfqStatePath = path.resolve(__dirname, '.data', 'supplier-rfq-state.json');

  app.get('/api/rfq/state', (_req, res) => {
    try {
      if (fs.existsSync(supplierRfqStatePath)) {
        const raw = fs.readFileSync(supplierRfqStatePath, 'utf8');
        res.json({ok: true, state: JSON.parse(raw)});
        return;
      }
    } catch {
      // Fallback to default state
    }
    res.json({ok: true, state: DEFAULT_RFQ_WORKSPACE_STATE});
  });

  app.post('/api/rfq/state', (req, res) => {
    try {
      const nextState = req.body?.state || req.body;
      if (!nextState || !Array.isArray(nextState.documents)) {
        res.status(400).json({error: 'Dữ liệu phiếu Yêu cầu Báo giá không hợp lệ.'});
        return;
      }
      fs.mkdirSync(path.dirname(supplierRfqStatePath), {recursive: true});
      const payload = {...nextState, updatedAt: new Date().toISOString()};
      fs.writeFileSync(supplierRfqStatePath, JSON.stringify(payload, null, 2), 'utf8');
      res.json({ok: true, updatedAt: payload.updatedAt});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Không thể lưu phiếu RFQ.'});
    }
  });

  app.post('/api/rfq/export/xlsx', async (req, res) => {
    try {
      const doc = req.body?.document || req.body;
      if (!doc || !Array.isArray(doc.items)) {
        res.status(400).json({error: 'Thiếu danh sách dòng sản phẩm để xuất Excel.'});
        return;
      }
      const xlsxBuf = await buildRfqExcelBuffer(doc);
      const safeCode = String(doc.rfqCode || 'THE_DAIKY_MIX_RFQ').replace(/[^a-zA-Z0-9_-]/g, '_');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${safeCode}_SongNgu_AnhMau.xlsx"`);
      res.send(xlsxBuf);
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi tạo file Excel RFQ.'});
    }
  });

  app.post('/api/rfq/export/dashboard-xlsx', async (_req, res) => {
    try {
      const xlsxBuf = await buildExecutiveDashboardTemplateXlsxBuffer();
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="THE_DAIKY_MIX_Dashboard_V2_Template.xlsx"'
      );
      res.send(xlsxBuf);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Lỗi tạo file Excel mẫu Dashboard V2.',
      });
    }
  });

  // Serve standalone GAS source files as raw plain text for easy Ctrl+A -> Ctrl+C deployment
  const gasTextDirs: Record<string, {dir: string; files: string[]}> = {
    'technical-manual': {
      dir: path.resolve(__dirname, 'gas-technical-manual-only'),
      files: ['Code.gs', 'Shell.html', 'TechnicalManualApp.html'],
    },
    'supplier-rfq': {
      dir: path.resolve(__dirname, 'gas-supplier-rfq-only'),
      files: ['Code.gs', 'Shell.html', 'SupplierRfqApp.html'],
    },
    timeline: {
      dir: path.resolve(__dirname, 'gas-timeline-only'),
      files: ['Code.gs', 'Shell.html', 'TimelineApp.html'],
    },
  };

  app.get('/gas-text/:app/:file', (req, res) => {
    const entry = gasTextDirs[req.params.app];
    if (!entry || !entry.files.includes(req.params.file)) {
      res.status(404).type('text/plain; charset=utf-8').send('Not found');
      return;
    }
    const target = path.join(entry.dir, req.params.file);
    if (!fs.existsSync(target)) {
      res.status(404).type('text/plain; charset=utf-8').send('File not built yet');
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.sendFile(target);
  });

  // =========================================================================
  // 7. THE DAIKY MIX — AI WORKFORCE COMMAND CENTER (MULTI-AGENT + APPROVAL)
  // =========================================================================
  const workforceStatePath = path.resolve(__dirname, '.data', 'workforce-state.json');

  function buildLiveSnapshotFromCentral(clientSnapshot?: Partial<ShopLiveSnapshot>): ShopLiveSnapshot {
    const store = readStoreState();
    const reservedMap = computeReservedBySku(store.reservations);

    // Merge products (server is primary truth; enrich with any extra client-only SKUs)
    const prodBySku = new Map<string, ShopLiveSnapshot['products'][number]>(
      store.products.map((p) => [
        p.sku.toUpperCase(),
        {
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category,
          supplier: p.supplier,
          cost_price: Number(p.cost_price || 0),
          selling_price: Number(p.selling_price || 0),
          min_stock: Number(p.min_stock || 0),
          stock: Number(p.stock || 0),
          reserved_stock: reservedMap[p.sku.toUpperCase()] || 0,
          publishStatus: String(p.publishStatus || 'published'),
        },
      ]),
    );
    if (Array.isArray(clientSnapshot?.products)) {
      for (const cp of clientSnapshot.products) {
        const key = String(cp?.sku || '').trim().toUpperCase();
        if (!key || prodBySku.has(key)) continue;
        prodBySku.set(key, {
          id: String(cp.id || `sp_${key}`),
          sku: cp.sku,
          name: String(cp.name || cp.sku),
          category: String(cp.category || 'Decor'),
          supplier: String(cp.supplier || ''),
          cost_price: Number(cp.cost_price || 0),
          selling_price: Number(cp.selling_price || 0),
          min_stock: Number(cp.min_stock || 5),
          stock: Number(cp.stock || 0),
          reserved_stock: Number(cp.reserved_stock || 0),
          publishStatus: String(cp.publishStatus || 'published'),
        });
      }
    }

    // Merge orders (server + any client orders not yet on server)
    const ordByCode = new Map<string, ShopLiveSnapshot['orders'][number]>(
      store.orders.map((o) => [
        o.order_code.toUpperCase(),
        {
          id: o.id,
          order_code: o.order_code,
          order_date: o.order_date,
          customer: o.customer,
          sku: o.sku,
          product_name: o.product_name,
          quantity: Number(o.quantity || 1),
          total_amount: Number(o.total_amount || 0),
          status: o.status,
          channel: o.channel,
          payment_method: o.payment_method,
          payment_status: o.payment_status,
          note: o.note,
        },
      ]),
    );
    if (Array.isArray(clientSnapshot?.orders)) {
      for (const co of clientSnapshot.orders) {
        const key = String(co?.order_code || '').trim().toUpperCase();
        if (!key || ordByCode.has(key)) continue;
        ordByCode.set(key, co);
      }
    }

    // Merge finance (server + client local/Firestore finance)
    const finById = new Map(store.finance.map((f) => [f.id, f]));
    if (Array.isArray(clientSnapshot?.finance)) {
      for (const cf of clientSnapshot.finance) {
        if (!cf?.id || finById.has(cf.id)) continue;
        finById.set(cf.id, {
          id: cf.id,
          type: cf.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
          category: String(cf.category || 'Khác'),
          amount: Number(cf.amount || 0),
          transaction_date: String(cf.transaction_date || new Date().toISOString().slice(0, 10)),
          note: String(cf.note || ''),
        });
      }
    }

    const pv = Number(store.analytics.pageViews || 0);
    const oc = Number(store.analytics.ordersCompletedCount || 0);
    return {
      syncedAt: store.lastSyncedAt,
      products: Array.from(prodBySku.values()),
      orders: Array.from(ordByCode.values()),
      finance: Array.from(finById.values()),
      analytics: {
        pageViews: pv,
        productViews: Number(store.analytics.productViews || 0),
        addToCartCount: Number(store.analytics.addToCartCount || 0),
        checkoutStartedCount: Number(store.analytics.checkoutStartedCount || 0),
        ordersCompletedCount: oc,
        conversionRatePct: pv > 0 ? Math.round((oc / pv) * 1000) / 10 : 0,
      },
    };
  }

  app.get('/api/workforce/state', (_req, res) => {
    const state = readWorkforceStateFile(workforceStatePath);
    const liveSnapshot = buildLiveSnapshotFromCentral();
    res.json({ok: true, state, liveSnapshot});
  });

  app.put('/api/workforce/state', (req, res) => {
    try {
      const next = req.body?.state as Partial<WorkforceState> | undefined;
      if (!next || !Array.isArray(next.agents)) {
        res.status(400).json({error: 'Dữ liệu Workforce State không hợp lệ.'});
        return;
      }
      const current = readWorkforceStateFile(workforceStatePath);
      const merged: WorkforceState = {
        ...current,
        ...next,
        agents: Array.isArray(next.agents) ? next.agents : current.agents,
        eventLogs: Array.isArray(next.eventLogs) ? next.eventLogs : current.eventLogs,
        proposals: Array.isArray(next.proposals) ? next.proposals : current.proposals,
        customerInbox: Array.isArray(next.customerInbox) ? next.customerInbox : current.customerInbox,
        agentChats: Array.isArray(next.agentChats) ? next.agentChats : current.agentChats,
      };
      writeWorkforceStateFile(workforceStatePath, merged);
      res.json({ok: true, state: merged});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi lưu trạng thái AI Workforce.'});
    }
  });

  app.post('/api/workforce/run-cycle', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }
      const directive = String(req.body?.directive || '').trim();
      if (directive.length < 4) {
        res.status(400).json({error: 'Vui lòng nhập chỉ thị điều hành cụ thể cho Giám đốc AI.'});
        return;
      }

      const currentState = readWorkforceStateFile(workforceStatePath);
      if (Array.isArray(req.body?.customerInbox)) {
        currentState.customerInbox = req.body.customerInbox;
      }
      const liveSnapshot = buildLiveSnapshotFromCentral(req.body?.shopSnapshot);

      const {nextState, cycleId} = await runAiWorkforceCycle({
        ai,
        generateJsonWithFallback,
        directive,
        snapshot: liveSnapshot,
        currentState,
      });

      writeWorkforceStateFile(workforceStatePath, nextState);
      res.json({ok: true, cycleId, state: nextState, liveSnapshot});
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  app.post('/api/workforce/agent-ask', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({error: 'Chưa cấu hình GEMINI_API_KEY trong Settings > Secrets.'});
        return;
      }
      const agentId = String(req.body?.agentId || '').trim();
      const question = String(req.body?.question || '').trim();
      if (!agentId || question.length < 2) {
        res.status(400).json({error: 'Thiếu agentId hoặc nội dung câu hỏi/chỉ thị.'});
        return;
      }

      const currentState = readWorkforceStateFile(workforceStatePath);
      const agent = currentState.agents.find((a) => a.id === agentId);
      if (!agent) {
        res.status(404).json({error: 'Không tìm thấy AI Agent được chọn.'});
        return;
      }
      const liveSnapshot = buildLiveSnapshotFromCentral(req.body?.shopSnapshot);

      const result = await askWorkforceAgent({
        ai,
        generateJsonWithFallback,
        agent,
        question,
        snapshot: liveSnapshot,
        currentState,
      });

      const nowIso = new Date().toISOString();
      const humanMsg = {
        id: `msg_h_${Date.now()}`,
        agentId: agent.id,
        agentName: agent.name,
        department: agent.department,
        sender: 'human' as const,
        text: question,
        timestamp: nowIso,
      };
      const agentMsg = {
        id: `msg_a_${Date.now() + 1}`,
        agentId: agent.id,
        agentName: agent.name,
        department: agent.department,
        sender: 'agent' as const,
        text: result.replyText,
        suggestedFollowUp: result.suggestedFollowUp,
        timestamp: new Date(Date.now() + 500).toISOString(),
      };
      const askLog: WorkforceEventLog = {
        id: `evt_ask_${Date.now()}`,
        cycleId: 'direct_ask',
        eventType: 'DIRECT_ASK',
        fromAgentId: agent.id,
        fromAgentName: agent.name,
        toAgentName: 'Chủ shop',
        department: agent.department,
        summary: `Trao đổi trực tiếp với ${agent.name}`,
        detail: `${question} -> ${result.replyText.slice(0, 220)}`,
        timestamp: nowIso,
      };

      const nextState: WorkforceState = {
        ...currentState,
        agentChats: [...currentState.agentChats, humanMsg, agentMsg].slice(-60),
        eventLogs: [askLog, ...currentState.eventLogs].slice(0, 120),
        proposals: result.optionalProposal
          ? [result.optionalProposal, ...currentState.proposals].slice(0, 40)
          : currentState.proposals,
      };
      writeWorkforceStateFile(workforceStatePath, nextState);
      res.json({ok: true, state: nextState, reply: agentMsg, createdProposal: result.optionalProposal || null});
    } catch (err) {
      const info = classifyGeminiError(err);
      res.status(info.status).json({error: info.message, requiresPaidKey: info.requiresPaidKey});
    }
  });

  app.post('/api/workforce/review-proposal', (req, res) => {
    try {
      const proposalId = String(req.body?.proposalId || '').trim();
      const decision = req.body?.decision === 'reject' ? 'reject' : 'approve';
      const humanNote = String(req.body?.humanNote || '').trim().slice(0, 300);
      const actor = String(req.body?.actor || 'Chủ shop').slice(0, 80);
      const editedPayload = req.body?.editedPayload || {};

      const wfState = readWorkforceStateFile(workforceStatePath);
      const propIndex = wfState.proposals.findIndex((p) => p.id === proposalId);
      if (propIndex < 0) {
        res.status(404).json({error: 'Không tìm thấy đề xuất cần phê duyệt.'});
        return;
      }
      const prop = wfState.proposals[propIndex];
      if (prop.status !== 'pending') {
        res.status(409).json({error: `Đề xuất này đã được xử lý (${prop.status}).`});
        return;
      }

      const nowIso = new Date().toISOString();
      const finalPayload = {...prop.mutationPayload, ...editedPayload};
      const updatedProp: WorkforceProposal = {
        ...prop,
        status: decision === 'approve' ? 'approved' : 'rejected',
        mutationPayload: finalPayload,
        reviewedAt: nowIso,
        reviewedBy: actor,
        humanNote: humanNote || undefined,
      };

      const storeState = readStoreState();
      let appliedSummary = '';
      let createdFinanceRecord: CentralFinanceRecord | null = null;
      let updatedProductRecord: CentralProduct | null = null;
      let updatedOrderRecord: CentralOrder | null = null;

      if (decision === 'approve') {
        if (prop.actionType === 'UPDATE_PRODUCT_PRICE' && finalPayload.sku) {
          const skuKey = String(finalPayload.sku).trim().toUpperCase();
          const prod = storeState.products.find((p) => p.sku.toUpperCase() === skuKey);
          if (!prod) {
            res.status(404).json({error: `Không tìm thấy SKU ${skuKey} trong kho trung tâm.`});
            return;
          }
          const nextPrice = Math.max(1000, Math.round(Number(finalPayload.newSellingPrice || prod.selling_price)));
          const prevPrice = prod.selling_price;
          prod.selling_price = nextPrice;
          prod.updatedAt = nowIso;
          updatedProductRecord = prod;
          appliedSummary = `Cập nhật giá bán ${prod.sku}: ${prevPrice.toLocaleString('vi-VN')}đ -> ${nextPrice.toLocaleString('vi-VN')}đ`;
          storeState.auditLogs.unshift({
            id: `aud_wf_${Date.now()}`,
            actor: `${actor} (via ${prop.createdByAgentName})`,
            action: 'AI_WORKFORCE_PRICE_UPDATE',
            entity: prod.sku,
            timestamp: nowIso,
            result: 'success',
            detail: appliedSummary,
          });
        } else if (prop.actionType === 'RESTOCK_PURCHASE_EXPENSE' && finalPayload.sku) {
          const skuKey = String(finalPayload.sku).trim().toUpperCase();
          const prod = storeState.products.find((p) => p.sku.toUpperCase() === skuKey);
          if (!prod) {
            res.status(404).json({error: `Không tìm thấy SKU ${skuKey} trong kho trung tâm.`});
            return;
          }
          const addQty = Math.max(1, Math.round(Number(finalPayload.addQty || 10)));
          const unitCost = Math.max(0, Number(finalPayload.unitCostVnd ?? prod.cost_price));
          const totalExpense = Math.max(0, Math.round(Number(finalPayload.totalExpenseVnd ?? addQty * unitCost)));
          prod.stock = Number(prod.stock || 0) + addQty;
          prod.updatedAt = nowIso;
          updatedProductRecord = prod;

          if (totalExpense > 0) {
            createdFinanceRecord = {
              id: `fin_wf_${Date.now()}`,
              type: 'EXPENSE',
              category: 'Nhập hàng NCC (AI đề xuất)',
              amount: totalExpense,
              transaction_date: nowIso.slice(0, 10),
              note: `Nhập +${addQty} ${prod.sku} (${finalPayload.supplier || prod.supplier}) · Duyệt bởi ${actor}`,
            };
            storeState.finance.unshift(createdFinanceRecord);
          }
          appliedSummary = `Nhập thêm +${addQty} bộ ${prod.sku} (Tồn mới: ${prod.stock}) & ghi nhận chi ${totalExpense.toLocaleString('vi-VN')}đ`;
          storeState.auditLogs.unshift({
            id: `aud_wf_${Date.now()}`,
            actor: `${actor} (via ${prop.createdByAgentName})`,
            action: 'AI_WORKFORCE_RESTOCK',
            entity: prod.sku,
            timestamp: nowIso,
            result: 'success',
            detail: appliedSummary,
          });
        } else if (prop.actionType === 'UPDATE_ORDER_STATUS' && finalPayload.orderCode) {
          const codeKey = String(finalPayload.orderCode).trim().toUpperCase();
          const ord = storeState.orders.find((o) => o.order_code.toUpperCase() === codeKey);
          if (!ord) {
            res.status(404).json({error: `Không tìm thấy đơn ${codeKey} trong hệ thống.`});
            return;
          }
          const nextStatus = String(finalPayload.nextStatus || ord.status);
          ord.status = nextStatus;
          if (finalPayload.nextPaymentStatus) {
            ord.payment_status = finalPayload.nextPaymentStatus;
          }
          ord.status_history = ord.status_history || [];
          ord.status_history.push({
            status: nextStatus,
            at: nowIso,
            actor: `${actor} (AI Workforce)`,
            note: finalPayload.trackingNote || prop.title,
          });
          if (['cancelled', 'rejected', 'returned', 'refunded'].includes(nextStatus)) {
            storeState.reservations.forEach((r) => {
              if (r.order_code === ord.order_code && r.status === 'active') r.status = 'released';
            });
          } else if (['shipped', 'shipping', 'delivered', 'completed'].includes(nextStatus)) {
            storeState.reservations.forEach((r) => {
              if (r.order_code === ord.order_code && r.status === 'active') {
                r.status = 'committed';
                const prod = storeState.products.find((p) => p.sku.toUpperCase() === r.sku.toUpperCase());
                if (prod) prod.stock = Math.max(0, Number(prod.stock || 0) - Number(r.quantity || 0));
              }
            });
          }
          ord.updated_at = nowIso;
          updatedOrderRecord = ord;
          appliedSummary = `Chuyển đơn ${ord.order_code} -> ${nextStatus}`;
          storeState.auditLogs.unshift({
            id: `aud_wf_${Date.now()}`,
            actor: `${actor} (via ${prop.createdByAgentName})`,
            action: 'AI_WORKFORCE_ORDER_ACTION',
            entity: ord.order_code,
            timestamp: nowIso,
            result: 'success',
            detail: appliedSummary,
          });
        } else if (prop.actionType === 'CUSTOMER_CARE_RESOLUTION') {
          const compVnd = Math.max(0, Math.round(Number(finalPayload.compensationVnd || 0)));
          if (compVnd > 0) {
            createdFinanceRecord = {
              id: `fin_wf_${Date.now()}`,
              type: 'EXPENSE',
              category: 'CSKH & Bảo hành (AI đề xuất)',
              amount: compVnd,
              transaction_date: nowIso.slice(0, 10),
              note: `Hỗ trợ khách ${finalPayload.customerLabel || ''} · ${finalPayload.issueSummary || prop.title}`,
            };
            storeState.finance.unshift(createdFinanceRecord);
          }
          appliedSummary = `Duyệt phản hồi CSKH cho ${finalPayload.customerLabel || 'khách hàng'}${compVnd > 0 ? ` (Chi hỗ trợ ${compVnd.toLocaleString('vi-VN')}đ)` : ''}`;
          storeState.auditLogs.unshift({
            id: `aud_wf_${Date.now()}`,
            actor: `${actor} (via ${prop.createdByAgentName})`,
            action: 'AI_WORKFORCE_CSKH_RESOLVED',
            entity: finalPayload.orderCode || finalPayload.customerLabel || 'CSKH',
            timestamp: nowIso,
            result: 'success',
            detail: appliedSummary,
          });
        } else if (prop.actionType === 'MARKETING_CAMPAIGN_ACTION') {
          const budgetVnd = Math.max(0, Math.round(Number(finalPayload.budgetVnd || 0)));
          if (budgetVnd > 0) {
            createdFinanceRecord = {
              id: `fin_wf_${Date.now()}`,
              type: 'EXPENSE',
              category: `Marketing ${finalPayload.channel || 'TikTok'}`,
              amount: budgetVnd,
              transaction_date: nowIso.slice(0, 10),
              note: `Ngân sách chiến dịch: ${finalPayload.campaignTitle || prop.title} (${finalPayload.sku || 'Toàn shop'})`,
            };
            storeState.finance.unshift(createdFinanceRecord);
          }
          appliedSummary = `Phê duyệt chiến dịch "${finalPayload.campaignTitle || prop.title}" (${finalPayload.channel || 'TikTok'})${budgetVnd > 0 ? ` · Ngân sách ${budgetVnd.toLocaleString('vi-VN')}đ` : ''}`;
          storeState.auditLogs.unshift({
            id: `aud_wf_${Date.now()}`,
            actor: `${actor} (via ${prop.createdByAgentName})`,
            action: 'AI_WORKFORCE_CAMPAIGN_APPROVED',
            entity: finalPayload.sku || finalPayload.campaignTitle || 'Marketing',
            timestamp: nowIso,
            result: 'success',
            detail: appliedSummary,
          });
        }

        if (storeState.auditLogs.length > 250) storeState.auditLogs.length = 250;
        storeState.lastSyncedAt = nowIso;
        writeStoreState(storeState);
      }

      wfState.proposals[propIndex] = updatedProp;
      const decisionLog: WorkforceEventLog = {
        id: `evt_rev_${Date.now()}`,
        cycleId: prop.cycleId,
        eventType: decision === 'approve' ? 'HUMAN_APPROVED' : 'HUMAN_REJECTED',
        fromAgentId: 'human-owner',
        fromAgentName: actor,
        toAgentId: prop.createdByAgentId,
        toAgentName: prop.createdByAgentName,
        department: prop.department,
        summary:
          decision === 'approve'
            ? `Chủ shop ĐÃ DUYỆT: ${prop.title}`
            : `Chủ shop TỪ CHỐI: ${prop.title}`,
        detail:
          decision === 'approve'
            ? `${appliedSummary}${humanNote ? ` · Ghi chú: ${humanNote}` : ''}`
            : humanNote || 'Chủ shop giữ nguyên trạng thái hiện tại.',
        timestamp: nowIso,
      };
      wfState.eventLogs = [decisionLog, ...wfState.eventLogs].slice(0, 120);

      // Update agent idle status if no remaining pending proposal for its department
      wfState.agents = wfState.agents.map((a) => {
        if (a.department !== prop.department) return a;
        const stillPending = wfState.proposals.some((p) => p.department === a.department && p.status === 'pending');
        return {
          ...a,
          status: stillPending ? 'waiting_approval' : a.isSpawned ? 'active_subagent' : 'idle',
        };
      });

      writeWorkforceStateFile(workforceStatePath, wfState);

      res.json({
        ok: true,
        state: wfState,
        liveSnapshot: buildLiveSnapshotFromCentral(),
        appliedSummary,
        storeMutation: {
          updatedProduct: updatedProductRecord,
          updatedOrder: updatedOrderRecord,
          createdFinance: createdFinanceRecord,
        },
      });
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Lỗi xử lý phê duyệt đề xuất.'});
    }
  });

  // Ensure any unknown /api/* route returns JSON instead of falling through to HTML
  app.all('/api/*', (req, res) => {
    res.status(404).json({error: `Không tìm thấy API endpoint: ${req.method} ${req.path}`});
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'mpa',
    });

    app.get('/shop-manager', (_req, res) => {
      res.redirect('/shop-manager.html');
    });

    app.get('/storefront', (_req, res) => {
      res.redirect('/storefront.html');
    });

    app.get('/growth-os', (_req, res) => {
      res.redirect('/growth-os.html');
    });

    app.get('/timeline', (_req, res) => {
      res.redirect('/timeline.html');
    });

    app.get('/product-report', (_req, res) => {
      res.redirect('/product-report.html');
    });

    app.get('/technical-manual', (_req, res) => {
      res.redirect('/technical-manual.html');
    });

    app.get('/supplier-rfq', (_req, res) => {
      res.redirect('/supplier-rfq.html');
    });

    app.get('/dashboard-guide', (_req, res) => {
      res.redirect('/dashboard-guide.html');
    });

    app.get('/ai-workforce', (_req, res) => {
      res.redirect('/ai-workforce.html');
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));

    app.get(['/shop-manager', '/shop-manager.html'], (_req, res) => {
      const file = path.join(distDir, 'shop-manager.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/storefront', '/storefront.html'], (_req, res) => {
      const file = path.join(distDir, 'storefront.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/growth-os', '/growth-os.html'], (_req, res) => {
      const file = path.join(distDir, 'growth-os.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/timeline', '/timeline.html'], (_req, res) => {
      const file = path.join(distDir, 'timeline.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/product-report', '/product-report.html'], (_req, res) => {
      const file = path.join(distDir, 'product-report.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/technical-manual', '/technical-manual.html'], (_req, res) => {
      const file = path.join(distDir, 'technical-manual.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/supplier-rfq', '/supplier-rfq.html'], (_req, res) => {
      const file = path.join(distDir, 'supplier-rfq.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/dashboard-guide', '/dashboard-guide.html'], (_req, res) => {
      const file = path.join(distDir, 'dashboard-guide.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get(['/ai-workforce', '/ai-workforce.html'], (_req, res) => {
      const file = path.join(distDir, 'ai-workforce.html');
      if (fs.existsSync(file)) {
        res.sendFile(file);
        return;
      }
      res.status(404).send('Not found');
    });

    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THE DAIKY MIX server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
