import type {BrandOverlayPosition} from './brandedVideoExporter';

export interface StudioReelRenderOptions {
  productImageUrl: string;
  sku: string;
  productTitle: string;
  sellingPriceVnd: number;
  dimensions?: string;
  highlights?: string[];
  hookOverlay: string;
  ctaLine: string;
  brandName?: string;
  brandTagline?: string;
  customLogoDataUrl?: string;
  aspectRatio?: '9:16' | '16:9';
  durationSec?: number;
  logoPosition?: BrandOverlayPosition;
  showSkuFooter?: boolean;
  onProgress?: (pct: number) => void;
}

export interface StudioReelRenderResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  durationSec: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCubeMonogram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string,
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(2, size * 0.085);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const r = size * 0.44;
  const dx = r * Math.cos(Math.PI / 6);
  const dy = r * Math.sin(Math.PI / 6);

  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - dx, cy + dy);
  ctx.lineTo(cx - dx, cy - dy);
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được ảnh sản phẩm gốc: ${src}`));
    img.src = src;
  });
}

function loadOptionalImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickRecorderMime(): {mimeType: string; extension: 'mp4' | 'webm'} {
  const candidates: Array<{mimeType: string; extension: 'mp4' | 'webm'}> = [
    {mimeType: 'video/mp4;codecs=avc1.42E01E', extension: 'mp4'},
    {mimeType: 'video/mp4', extension: 'mp4'},
    {mimeType: 'video/webm;codecs=vp9', extension: 'webm'},
    {mimeType: 'video/webm;codecs=vp8', extension: 'webm'},
    {mimeType: 'video/webm', extension: 'webm'},
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return {mimeType: 'video/webm', extension: 'webm'};
}

function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  return lines;
}

export async function renderStudioProductVideo(
  opts: StudioReelRenderOptions,
): Promise<StudioReelRenderResult> {
  const productImg = await loadImage(opts.productImageUrl);
  const logoImg = await loadOptionalImage(opts.customLogoDataUrl);

  const isVertical = (opts.aspectRatio || '9:16') === '9:16';
  const width = isVertical ? 720 : 1280;
  const height = isVertical ? 1280 : 720;
  const durationSec = Math.max(8, Math.min(20, opts.durationSec || 12));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ Canvas 2D để kết xuất video.');
  }

  const stream = canvas.captureStream(30);
  const {mimeType, extension} = pickRecorderMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Lỗi MediaRecorder khi kết xuất video thành phẩm.'));
    recorder.onstop = () => resolve(new Blob(chunks, {type: mimeType}));
  });

  const brandName = (opts.brandName || 'THE DAIKY MIX').toUpperCase();
  const brandTagline = (opts.brandTagline || 'HANDCRAFTED CALM').toUpperCase();
  const pos = opts.logoPosition || 'top-left-outro';
  const uspLine =
    (opts.highlights && opts.highlights[0]) ||
    `Chất liệu hoàn thiện thủ công · ${opts.dimensions || 'Chuẩn THE DAIKY MIX'}`;

  const renderFrame = (elapsedSec: number) => {
    const p = Math.max(0, Math.min(1, elapsedSec / durationSec));
    const padX = Math.round(width * 0.055);
    const padY = Math.round(height * 0.04);

    // 1. Studio Midnight Navy background + subtle 3000K warm ambient radial glow
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#0B1324');
    bgGrad.addColorStop(0.5, '#0F172A');
    bgGrad.addColorStop(1, '#090F1D');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 1.4);
    const glow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.05,
      width * 0.5,
      height * 0.48,
      width * 0.72,
    );
    glow.addColorStop(0, `rgba(245, 183, 49, ${0.14 + pulse * 0.06})`);
    glow.addColorStop(0.6, 'rgba(245, 183, 49, 0.03)');
    glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // 2. Product Showcase Viewport Frame (keeps isolated product crystal-clear, 0 distortion)
    const stageMarginX = isVertical ? Math.round(width * 0.06) : Math.round(width * 0.24);
    const stageTop = isVertical ? Math.round(height * 0.165) : Math.round(height * 0.13);
    const stageW = width - stageMarginX * 2;
    const stageH = isVertical ? Math.round(height * 0.575) : Math.round(height * 0.67);

    // Outer subtle gold hairline frame
    ctx.save();
    drawRoundedRect(ctx, stageMarginX, stageTop, stageW, stageH, 14);
    ctx.fillStyle = '#070C17';
    ctx.fill();
    ctx.clip();

    // Smooth 3-beat Ken Burns camera movement across the real product photo
    const imgRatio = (productImg.naturalWidth || 1) / (productImg.naturalHeight || 1);
    const boxRatio = stageW / stageH;
    let baseDrawW: number;
    let baseDrawH: number;
    if (imgRatio > boxRatio) {
      baseDrawH = stageH;
      baseDrawW = stageH * imgRatio;
    } else {
      baseDrawW = stageW;
      baseDrawH = stageW / imgRatio;
    }

    let zoom = 1.02;
    let panX = 0;
    let panY = 0;
    if (p < 0.3) {
      const k = easeInOutSine(p / 0.3);
      zoom = 1.02 + k * 0.14;
      panY = -k * stageH * 0.025;
    } else if (p < 0.72) {
      const k = easeInOutSine((p - 0.3) / 0.42);
      zoom = 1.16 - k * 0.04;
      panX = (k - 0.5) * stageW * 0.07;
      panY = (-0.025 + k * 0.04) * stageH;
    } else {
      const k = easeInOutSine((p - 0.72) / 0.28);
      zoom = 1.12 - k * 0.1;
      panX = (0.5 - k * 0.5) * stageW * 0.035;
      panY = (0.015 - k * 0.015) * stageH;
    }

    const drawW = baseDrawW * zoom;
    const drawH = baseDrawH * zoom;
    const drawX = stageMarginX + (stageW - drawW) / 2 + panX;
    const drawY = stageTop + (stageH - drawH) / 2 + panY;
    ctx.drawImage(productImg, drawX, drawY, drawW, drawH);

    // Subtle bottom warm shadow vignette inside product frame
    const vig = ctx.createLinearGradient(0, stageTop + stageH * 0.65, 0, stageTop + stageH);
    vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
    vig.addColorStop(1, 'rgba(15, 23, 42, 0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(stageMarginX, stageTop, stageW, stageH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(245, 183, 49, 0.52)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, stageMarginX, stageTop, stageW, stageH, 14);
    ctx.stroke();

    // 3. Official Brand Logo Lockup (Top Corner)
    const badgeH = isVertical ? 58 : 54;
    const iconSize = 36;
    ctx.font = '700 18px "Plus Jakarta Sans", "Inter", sans-serif';
    const titleW = ctx.measureText(brandName).width;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const subW = ctx.measureText(brandTagline).width;
    const badgeW = Math.round(iconSize + 24 + Math.max(titleW, subW) + 24);
    const badgeX = pos === 'top-right' ? width - padX - badgeW : padX;
    const badgeY = padY;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 183, 49, 0.85)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 8);
    ctx.stroke();

    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, badgeX + 12, badgeY + (badgeH - iconSize) / 2, iconSize, iconSize, 6);
      ctx.clip();
      ctx.drawImage(logoImg, badgeX + 12, badgeY + (badgeH - iconSize) / 2, iconSize, iconSize);
      ctx.restore();
    } else {
      drawCubeMonogram(ctx, badgeX + 12 + iconSize / 2, badgeY + badgeH / 2, iconSize, '#F5B731');
    }

    const textX = badgeX + 12 + iconSize + 12;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "Plus Jakarta Sans", "Inter", sans-serif';
    ctx.fillText(brandName, textX, badgeY + 12);
    ctx.fillStyle = '#F5B731';
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.fillText(brandTagline, textX, badgeY + 35);

    // SKU status chip opposite corner
    const chipText = `${opts.sku} · ${opts.dimensions || 'STUDIO'}`;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const chipW = ctx.measureText(chipText).width + 24;
    const chipX = pos === 'top-right' ? padX : width - padX - chipW;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    drawRoundedRect(ctx, chipX, badgeY + 11, chipW, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(chipText, chipX + chipW / 2, badgeY + 28);

    // 4. Hook Title & Dynamic USP Subtitles (Vertical layout bottom or Horizontal right)
    if (isVertical) {
      const infoTop = stageTop + stageH + 22;
      const hookAlpha = elapsedSec <= 4.2 ? 1 : Math.max(0.25, 1 - (elapsedSec - 4.2) * 0.25);

      // Hook headline bar
      ctx.save();
      ctx.globalAlpha = hookAlpha;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#F5B731';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText('ĐIỂM NỔI BẬT THỰC TẾ', stageMarginX, infoTop);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 24px "Plus Jakarta Sans", "Inter", sans-serif';
      const activeCopy = elapsedSec < 4.5 ? opts.hookOverlay : uspLine;
      const copyLines = wrapTextLines(ctx, activeCopy, stageW, 2);
      copyLines.forEach((line, idx) => {
        ctx.fillText(line, stageMarginX, infoTop + 22 + idx * 30);
      });
      ctx.restore();
    }

    // 5. Lower-third SKU & Selling Price Card
    if (opts.showSkuFooter !== false) {
      const cardH = isVertical ? 88 : 74;
      const cardY = height - padY - cardH;
      const cardW = width - padX * 2;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      drawRoundedRect(ctx, padX, cardY, cardW, cardH, 10);
      ctx.fill();
      ctx.fillStyle = '#F5B731';
      ctx.fillRect(padX, cardY, 5, cardH);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#F5B731';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(
        `${opts.sku}  ·  ${Number(opts.sellingPriceVnd || 0).toLocaleString('vi-VN')}đ`,
        padX + 18,
        cardY + 14,
      );

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 19px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillText(opts.productTitle, padX + 18, cardY + 42, cardW - 36);
    }

    // 6. Official Brand Outro Lockup on final 1.8s
    if (pos === 'top-left-outro' && elapsedSec >= durationSec - 1.8) {
      const fade = Math.min(1, (elapsedSec - (durationSec - 1.8)) / 0.35);
      ctx.save();
      ctx.globalAlpha = fade * 0.96;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      const centerIconSize = isVertical ? 112 : 84;
      if (logoImg) {
        ctx.drawImage(
          logoImg,
          (width - centerIconSize) / 2,
          height * 0.33 - centerIconSize / 2,
          centerIconSize,
          centerIconSize,
        );
      } else {
        drawCubeMonogram(ctx, width / 2, height * 0.33, centerIconSize, '#F5B731');
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${isVertical ? 44 : 40}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(brandName, width / 2, height * 0.45);

      ctx.fillStyle = '#F5B731';
      ctx.font = `600 ${isVertical ? 19 : 17}px "JetBrains Mono", monospace`;
      ctx.fillText(brandTagline, width / 2, height * 0.505);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = `600 ${isVertical ? 21 : 19}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(opts.productTitle, width / 2, height * 0.585, width - padX * 2);

      ctx.fillStyle = '#F5B731';
      ctx.font = `700 ${isVertical ? 30 : 26}px "JetBrains Mono", monospace`;
      ctx.fillText(
        `${opts.sku} · ${Number(opts.sellingPriceVnd || 0).toLocaleString('vi-VN')}đ`,
        width / 2,
        height * 0.645,
      );

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${isVertical ? 20 : 18}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(opts.ctaLine, width / 2, height * 0.72, width - padX * 2);
      ctx.restore();
    }
  };

  recorder.start(250);
  const startMs = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      if (elapsedSec >= durationSec) {
        renderFrame(durationSec);
        opts.onProgress?.(100);
        window.setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
          resolve();
        }, 140);
        return;
      }
      renderFrame(elapsedSec);
      opts.onProgress?.(Math.min(99, Math.round((elapsedSec / durationSec) * 100)));
      window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  });

  const blob = await stopPromise;
  const url = URL.createObjectURL(blob);
  return {blob, url, mimeType, extension, durationSec};
}
