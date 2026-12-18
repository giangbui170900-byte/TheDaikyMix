export type BrandOverlayPosition = 'top-left' | 'top-right' | 'top-left-outro';

export interface BrandedVideoExportOptions {
  videoUrl: string;
  sku: string;
  productTitle: string;
  sellingPriceVnd: number;
  hookOverlay?: string;
  ctaLine?: string;
  brandName?: string;
  brandTagline?: string;
  customLogoDataUrl?: string;
  position?: BrandOverlayPosition;
  showSkuFooter?: boolean;
  onProgress?: (pct: number) => void;
}

export interface BrandedVideoExportResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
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

function drawCubeMonogram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  strokeColor: string,
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.8, size * 0.09);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const r = size * 0.44;
  const dx = r * Math.cos(Math.PI / 6);
  const dy = r * Math.sin(Math.PI / 6);

  // Outer hexagon
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.lineTo(cx + dx, cy + dy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - dx, cy + dy);
  ctx.lineTo(cx - dx, cy - dy);
  ctx.closePath();
  ctx.stroke();

  // Inner cube edges
  ctx.beginPath();
  ctx.moveTo(cx - dx, cy - dy);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx + dx, cy - dy);
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();

  ctx.restore();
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

function pickSupportedRecorderMime(): {mimeType: string; extension: 'mp4' | 'webm'} {
  const candidates: Array<{mimeType: string; extension: 'mp4' | 'webm'}> = [
    {mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extension: 'mp4'},
    {mimeType: 'video/mp4', extension: 'mp4'},
    {mimeType: 'video/webm;codecs=vp9,opus', extension: 'webm'},
    {mimeType: 'video/webm;codecs=vp8,opus', extension: 'webm'},
    {mimeType: 'video/webm', extension: 'webm'},
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return {mimeType: 'video/webm', extension: 'webm'};
}

function drawBrandOverlayFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  currentTime: number,
  duration: number,
  opts: BrandedVideoExportOptions,
  logoImg: HTMLImageElement | null,
) {
  const brandName = (opts.brandName || 'THE DAIKY MIX').toUpperCase();
  const brandTagline = (opts.brandTagline || 'HANDCRAFTED CALM').toUpperCase();
  const pos = opts.position || 'top-left-outro';

  const padX = Math.round(width * 0.045);
  const padY = Math.round(height * 0.036);
  const badgeH = Math.max(48, Math.round(width * 0.088));
  const iconSize = Math.round(badgeH * 0.62);

  ctx.save();
  ctx.font = `700 ${Math.max(15, Math.round(badgeH * 0.34))}px "Plus Jakarta Sans", "Inter", sans-serif`;
  const titleW = ctx.measureText(brandName).width;
  ctx.font = `600 ${Math.max(10, Math.round(badgeH * 0.2))}px "JetBrains Mono", monospace`;
  const subW = ctx.measureText(brandTagline).width;

  const badgeW = Math.round(iconSize + 20 + Math.max(titleW, subW) + 28);
  const badgeX = pos === 'top-right' ? width - padX - badgeW : padX;
  const badgeY = padY;

  // Midnight Navy crisp corner badge (no round pill, clean 8px architectural bevel)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 8);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 183, 49, 0.72)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 8);
  ctx.stroke();

  const iconCx = badgeX + 14 + iconSize / 2;
  const iconCy = badgeY + badgeH / 2;
  if (logoImg) {
    ctx.save();
    drawRoundedRectPath(
      ctx,
      badgeX + 12,
      badgeY + (badgeH - iconSize) / 2,
      iconSize,
      iconSize,
      6,
    );
    ctx.clip();
    ctx.drawImage(logoImg, badgeX + 12, badgeY + (badgeH - iconSize) / 2, iconSize, iconSize);
    ctx.restore();
  } else {
    drawCubeMonogram(ctx, iconCx, iconCy, iconSize, '#F5B731');
  }

  const textX = badgeX + 14 + iconSize + 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${Math.max(15, Math.round(badgeH * 0.34))}px "Plus Jakarta Sans", "Inter", sans-serif`;
  ctx.fillText(brandName, textX, badgeY + Math.round(badgeH * 0.2));

  ctx.fillStyle = '#F5B731';
  ctx.font = `600 ${Math.max(10, Math.round(badgeH * 0.2))}px "JetBrains Mono", monospace`;
  ctx.fillText(brandTagline, textX, badgeY + Math.round(badgeH * 0.59));

  // Optional Opening Hook Subtitle (first 3.2 seconds)
  if (opts.hookOverlay && currentTime <= 3.2) {
    const alpha = currentTime > 2.7 ? Math.max(0, (3.2 - currentTime) / 0.5) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    const hookFontSize = Math.max(18, Math.round(width * 0.036));
    ctx.font = `700 ${hookFontSize}px "Plus Jakarta Sans", "Inter", sans-serif`;
    const hookText = opts.hookOverlay;
    const textWidth = Math.min(width - padX * 2 - 28, ctx.measureText(hookText).width);
    const boxW = textWidth + 32;
    const boxH = Math.round(hookFontSize * 1.9);
    const boxX = (width - boxW) / 2;
    const boxY = Math.round(height * 0.145);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 183, 49, 0.45)';
    ctx.lineWidth = 1;
    drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hookText, width / 2, boxY + boxH / 2, width - padX * 2 - 36);
    ctx.restore();
  }

  // Optional SKU & Price lower-third tag
  if (opts.showSkuFooter !== false) {
    const footerW = Math.min(width - padX * 2, Math.round(width * 0.72));
    const footerH = Math.max(54, Math.round(width * 0.105));
    const footerX = padX;
    const footerY = height - padY - footerH;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundedRectPath(ctx, footerX, footerY, footerW, footerH, 8);
    ctx.fill();
    ctx.fillStyle = '#F5B731';
    ctx.fillRect(footerX, footerY, 4, footerH);

    const skuFont = Math.max(11, Math.round(width * 0.022));
    const titleFont = Math.max(14, Math.round(width * 0.027));
    const priceStr = `${Number(opts.sellingPriceVnd || 0).toLocaleString('vi-VN')}đ`;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#F5B731';
    ctx.font = `700 ${skuFont}px "JetBrains Mono", monospace`;
    ctx.fillText(`${opts.sku}  ·  ${priceStr}`, footerX + 14, footerY + Math.round(footerH * 0.17));

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `600 ${titleFont}px "Plus Jakarta Sans", "Inter", sans-serif`;
    ctx.fillText(
      opts.productTitle,
      footerX + 14,
      footerY + Math.round(footerH * 0.5),
      footerW - 24,
    );
  }

  // Subtle Brand Outro Card on last 1.8s when enabled
  if (pos === 'top-left-outro' && duration > 4 && currentTime >= duration - 1.8) {
    const fadeIn = Math.min(1, (currentTime - (duration - 1.8)) / 0.35);
    ctx.save();
    ctx.globalAlpha = fadeIn * 0.92;
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, width, height);

    const centerIconSize = Math.round(width * 0.16);
    if (logoImg) {
      ctx.drawImage(
        logoImg,
        (width - centerIconSize) / 2,
        height * 0.34 - centerIconSize / 2,
        centerIconSize,
        centerIconSize,
      );
    } else {
      drawCubeMonogram(ctx, width / 2, height * 0.34, centerIconSize, '#F5B731');
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(width * 0.062)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(brandName, width / 2, height * 0.45);

    ctx.fillStyle = '#F5B731';
    ctx.font = `600 ${Math.round(width * 0.028)}px "JetBrains Mono", monospace`;
    ctx.fillText(brandTagline, width / 2, height * 0.505);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${Math.round(width * 0.03)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(opts.productTitle, width / 2, height * 0.58, width - padX * 2);

    ctx.fillStyle = '#F5B731';
    ctx.font = `700 ${Math.round(width * 0.044)}px "JetBrains Mono", monospace`;
    ctx.fillText(
      `${opts.sku} · ${Number(opts.sellingPriceVnd || 0).toLocaleString('vi-VN')}đ`,
      width / 2,
      height * 0.64,
    );

    if (opts.ctaLine) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.round(width * 0.03)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(opts.ctaLine, width / 2, height * 0.72, width - padX * 2);
    }
    ctx.restore();
  }

  ctx.restore();
}

export async function exportBrandedVideo(
  options: BrandedVideoExportOptions,
): Promise<BrandedVideoExportResult> {
  const logoImg = await loadOptionalImage(options.customLogoDataUrl);

  const video = document.createElement('video');
  video.crossOrigin = 'anonymous';
  video.playsInline = true;
  video.muted = false;
  video.volume = 1;
  video.src = options.videoUrl;

  await new Promise<void>((resolve, reject) => {
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new Error('Không tải được dữ liệu video để đóng dấu logo thương hiệu.'));
    };
    const cleanup = () => {
      video.removeEventListener('loadedmetadata', onLoaded);
      video.removeEventListener('error', onErr);
    };
    video.addEventListener('loadedmetadata', onLoaded);
    video.addEventListener('error', onErr);
  });

  const width = Math.max(480, video.videoWidth || 720);
  const height = Math.max(480, video.videoHeight || 1280);
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ Canvas 2D để xuất video.');
  }

  const canvasStream = canvas.captureStream(30);
  try {
    const extendedVideo = video as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    };
    const captured =
      typeof extendedVideo.captureStream === 'function'
        ? extendedVideo.captureStream()
        : typeof extendedVideo.mozCaptureStream === 'function'
          ? extendedVideo.mozCaptureStream()
          : null;
    if (captured) {
      for (const track of captured.getAudioTracks()) {
        canvasStream.addTrack(track);
      }
    }
  } catch {
    // Silent fallback if browser restricts audio track capture
  }

  const {mimeType, extension} = pickSupportedRecorderMime();
  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(canvasStream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Lỗi MediaRecorder khi xuất video có logo.'));
    recorder.onstop = () => {
      resolve(new Blob(chunks, {type: mimeType}));
    };
  });

  video.currentTime = 0;
  recorder.start(250);

  let rafId = 0;
  let finished = false;

  const renderLoop = () => {
    if (finished) return;
    ctx.drawImage(video, 0, 0, width, height);
    drawBrandOverlayFrame(ctx, width, height, video.currentTime, duration, options, logoImg);
    const pct = Math.min(99, Math.round((video.currentTime / duration) * 100));
    options.onProgress?.(pct);

    if (!video.ended && !video.paused) {
      rafId = window.requestAnimationFrame(renderLoop);
    }
  };

  await new Promise<void>((resolve, reject) => {
    const onEnded = () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      // Draw final outro frame cleanly
      ctx.drawImage(video, 0, 0, width, height);
      drawBrandOverlayFrame(ctx, width, height, duration, duration, options, logoImg);
      options.onProgress?.(100);
      window.setTimeout(() => {
        if (recorder.state !== 'inactive') recorder.stop();
        resolve();
      }, 150);
    };
    video.addEventListener('ended', onEnded, {once: true});
    video.play().then(() => {
      rafId = window.requestAnimationFrame(renderLoop);
    }).catch((err) => {
      // Retry muted if autoplay policy blocks unmuted playback
      video.muted = true;
      video.play().then(() => {
        rafId = window.requestAnimationFrame(renderLoop);
      }).catch(() => {
        finished = true;
        if (recorder.state !== 'inactive') recorder.stop();
        reject(err instanceof Error ? err : new Error('Không thể phát video để kết xuất logo.'));
      });
    });
  });

  const blob = await stopPromise;
  const url = URL.createObjectURL(blob);
  return {blob, url, mimeType, extension};
}
