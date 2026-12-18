export function sanitizeFirestoreId(raw: string, prefix = 'id'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 96);
  return cleaned || `${prefix}_${Date.now()}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return sanitizeFirestoreId(`${prefix}_${Date.now()}_${rand}`, prefix);
}

/**
 * Compresses an image URL/DataURL into a compact JPEG DataURL <= ~140KB
 * so Firestore previews stay well below the 200KB field cap and 1MB doc limit.
 */
export function compressImageForFirestore(src: string, maxChars = 140000): Promise<string> {
  return new Promise((resolve) => {
    if (!src) {
      resolve('');
      return;
    }
    if (!src.startsWith('data:image/') && src.length <= maxChars) {
      resolve(src);
      return;
    }
    if (src.length <= maxChars && src.startsWith('data:image/')) {
      resolve(src);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => resolve(src.slice(0, maxChars));
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || 400) * scale));
      const h = Math.max(1, Math.round((img.height || 400) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      let q = 0.78;
      let out = canvas.toDataURL('image/jpeg', q);
      while (out.length > maxChars && q > 0.3) {
        q -= 0.12;
        out = canvas.toDataURL('image/jpeg', q);
      }
      resolve(out.length <= maxChars ? out : '');
    };
    img.src = src;
  });
}

export function computeConceptHash(input: string): string {
  const norm = input.toLowerCase().replace(/\s+/g, ' ').trim();
  let hash = 2166136261;
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ch_${(hash >>> 0).toString(16)}`;
}

export function calculateProductUnitEconomics(product: {
  costPrice: number;
  sellingPrice: number;
  bomItems: Array<{cost: number}>;
  financeConfig: {
    fixedFeePct: number;
    paymentFeePct: number;
    voucherXtra: boolean;
    voucherXtraPct: number;
    infraFeeVnd: number;
    reserveTaxPct: number;
    packagingExtraVnd: number;
    shippingSubsidyVnd: number;
    adsPct: number;
    selfAssemble: boolean;
  };
}) {
  const bomSum = product.bomItems.reduce((s, b) => s + Number(b.cost || 0), 0);
  const laborDeduct =
    product.financeConfig.selfAssemble && product.bomItems.length > 0
      ? Number(product.bomItems[product.bomItems.length - 1]?.cost || 0)
      : 0;
  const effectiveBom = product.bomItems.length > 0 ? Math.max(0, bomSum - laborDeduct) : product.costPrice;
  const totalCogs =
    effectiveBom +
    Number(product.financeConfig.packagingExtraVnd || 0) +
    Number(product.financeConfig.shippingSubsidyVnd || 0);
  const sellingPrice = Math.max(1000, Number(product.sellingPrice || 0));
  const feeRate =
    Number(product.financeConfig.fixedFeePct || 0) +
    Number(product.financeConfig.paymentFeePct || 0) +
    (product.financeConfig.voucherXtra ? Number(product.financeConfig.voucherXtraPct || 5.5) : 0) +
    Number(product.financeConfig.reserveTaxPct || 0);
  const platformAndReserve = Math.round((sellingPrice * feeRate) / 100) + Number(product.financeConfig.infraFeeVnd || 0);
  const payout = sellingPrice - platformAndReserve;
  const grossProfit = payout - totalCogs;
  const grossMarginPct = (grossProfit / sellingPrice) * 100;
  const adsCost = Math.round((sellingPrice * Number(product.financeConfig.adsPct || 0)) / 100);
  const netAfterAds = grossProfit - adsCost;
  const netAfterAdsPct = (netAfterAds / sellingPrice) * 100;
  const breakEvenRoas = grossProfit > 0 ? sellingPrice / grossProfit : 0;

  return {
    totalCogs,
    sellingPrice,
    feeRate,
    platformAndReserve,
    payout,
    grossProfit,
    grossMarginPct,
    adsCost,
    netAfterAds,
    netAfterAdsPct,
    breakEvenRoas,
  };
}

function wrapPosterText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRectPath(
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

export async function renderFreeMarketingPosterDataUrl(params: {
  imageSrc: string;
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  sku: string;
  productName: string;
  hook: string;
  cta: string;
  priceVnd: number;
  variantIndex?: number;
}): Promise<string> {
  const W = 800;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const variant = Math.abs(params.variantIndex || 0) % 3;
  const primary = params.primaryColor || '#0F172A';
  const secondary = params.secondaryColor || '#F8FAFC';
  const accent = params.accentColor || '#D97706';

  const loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
    if (!params.imageSrc) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = params.imageSrc;
  });

  if (variant === 1) {
    // Dark Luxury Glow layout
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 30, W * 0.5, H * 0.42, 340);
    glow.addColorStop(0, `${accent}44`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Brand header
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(params.brandName.toUpperCase(), 48, 56);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(params.sku, W - 48, 56);
    ctx.textAlign = 'left';

    // Product image card
    ctx.save();
    drawRoundedRectPath(ctx, 88, 86, W - 176, 430, 22);
    ctx.clip();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(88, 86, W - 176, 430);
    if (loadedImg) {
      const scale = Math.max((W - 176) / loadedImg.width, 430 / loadedImg.height);
      const dw = loadedImg.width * scale;
      const dh = loadedImg.height * scale;
      ctx.drawImage(loadedImg, 88 + (W - 176 - dw) / 2, 86 + (430 - dh) / 2, dw, dh);
    }
    ctx.restore();

    // Hook
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    const hookLines = wrapPosterText(ctx, params.hook || params.productName, W - 96).slice(0, 2);
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, 48, 574 + idx * 42);
    });

    // Price & CTA bar
    const priceLabel = `${Math.round(params.priceVnd || 0).toLocaleString('vi-VN')}đ`;
    drawRoundedRectPath(ctx, 48, 678, 220, 66, 12);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(priceLabel, 158, 721);

    drawRoundedRectPath(ctx, 286, 678, W - 334, 66, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((params.cta || 'Đặt ngay hôm nay').slice(0, 34), 286 + (W - 334) / 2, 718);
    ctx.textAlign = 'left';
  } else if (variant === 2) {
    // Split Showcase Card
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = primary;
    ctx.fillRect(0, 0, W, 112);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(params.brandName.toUpperCase(), 44, 54);
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText(params.productName.slice(0, 48), 44, 84);

    // Main framed photo
    ctx.save();
    drawRoundedRectPath(ctx, 44, 136, W - 88, 430, 18);
    ctx.clip();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(44, 136, W - 88, 430);
    if (loadedImg) {
      const scale = Math.max((W - 88) / loadedImg.width, 430 / loadedImg.height);
      const dw = loadedImg.width * scale;
      const dh = loadedImg.height * scale;
      ctx.drawImage(loadedImg, 44 + (W - 88 - dw) / 2, 136 + (430 - dh) / 2, dw, dh);
    }
    ctx.restore();

    // Price badge on photo
    drawRoundedRectPath(ctx, W - 248, 158, 184, 52, 10);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(params.priceVnd || 0).toLocaleString('vi-VN')}đ`, W - 156, 192);
    ctx.textAlign = 'left';

    // Bottom copy
    ctx.fillStyle = primary;
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    const hookLines = wrapPosterText(ctx, params.hook || params.productName, W - 88).slice(0, 2);
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, 44, 622 + idx * 40);
    });

    drawRoundedRectPath(ctx, 44, 704, W - 88, 56, 12);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((params.cta || 'Xem giỏ hàng ngay').slice(0, 48), W / 2, 739);
    ctx.textAlign = 'left';
  } else {
    // Editorial Clean Studio (Variant 0)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Soft top photo hero
    ctx.save();
    drawRoundedRectPath(ctx, 36, 36, W - 72, 490, 20);
    ctx.clip();
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(36, 36, W - 72, 490);
    if (loadedImg) {
      const scale = Math.max((W - 72) / loadedImg.width, 490 / loadedImg.height);
      const dw = loadedImg.width * scale;
      const dh = loadedImg.height * scale;
      ctx.drawImage(loadedImg, 36 + (W - 72 - dw) / 2, 36 + (490 - dh) / 2, dw, dh);
    }
    ctx.restore();

    // Subtle top-left brand badge
    drawRoundedRectPath(ctx, 56, 56, 230, 40, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText(`${params.brandName} · ${params.sku}`.slice(0, 24), 72, 81);

    // Hook headline
    ctx.fillStyle = primary;
    ctx.font = '800 31px "Plus Jakarta Sans", sans-serif';
    const hookLines = wrapPosterText(ctx, params.hook || params.productName, W - 72).slice(0, 2);
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, 36, 580 + idx * 42);
    });

    // Bottom split row: Price + CTA
    ctx.fillStyle = accent;
    ctx.font = '800 34px "JetBrains Mono", monospace';
    ctx.fillText(`${Math.round(params.priceVnd || 0).toLocaleString('vi-VN')}đ`, 36, 720);

    drawRoundedRectPath(ctx, 300, 672, W - 336, 68, 12);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((params.cta || 'Đặt hàng ngay').slice(0, 34), 300 + (W - 336) / 2, 713);
    ctx.textAlign = 'left';
  }

  let q = 0.84;
  let dataUrl = canvas.toDataURL('image/jpeg', q);
  while (dataUrl.length > 135000 && q > 0.35) {
    q -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', q);
  }
  return dataUrl;
}

