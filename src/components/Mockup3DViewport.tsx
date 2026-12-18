import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Package,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
} from 'lucide-react';
import {COMMERCIAL_ASSETS} from '../data/dailyMixBlueprint';
import type {BrandDna, ProductWorkspace} from '../types/system';
import {resolveAssetSrc, useGasAssetsReady} from '../utils/gasBridge';

type SceneMode = 'product' | 'packaging' | 'store' | 'ecommerce';
type BackdropMode = 'studio' | 'lifestyle' | 'night';
type EcomPlatform = 'shopee' | 'tiktok' | '1688' | 'amazon';
type ProductVersion = 1 | 2 | 3;
type CameraPresetKey = 'hero' | 'front' | 'top' | 'detail';
type ProductGeometryKind = 'moss_cube' | 'diy_kit' | 'aroma_crystal' | 'sandflow_lamp' | 'crystal_b2b';
type PackagingVariant = 'option_a_navy' | 'option_b_kraft';

interface Mockup3DViewportProps {
  activeProduct: ProductWorkspace;
  brandDna: BrandDna;
  onToast: (msg: string) => void;
  selectedPhotoSrc?: string | null;
  selectedPhotoTitle?: string | null;
  onClearSelectedPhoto?: () => void;
  onSelectPhotoSrc?: (src: string, title: string) => void;
}

const MODE_OPTIONS: Array<{
  key: SceneMode;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {key: 'product', label: 'Sản phẩm 3D', subtitle: '3 Version Ảnh Thực Tế · Xoay 360°', icon: Box},
  {key: 'packaging', label: 'Bao bì 3D', subtitle: 'Hộp Navy, EPE, Túi & Carton', icon: Package},
  {key: 'store', label: 'Cửa hàng 3D', subtitle: 'Mặt tiền, Quầy kệ & Gallery', icon: Store},
  {key: 'ecommerce', label: 'E-commerce 3D', subtitle: 'Shopee · TikTok · 1688 · Amazon', icon: ShoppingBag},
];

const PRODUCT_VERSIONS: Array<{
  ver: ProductVersion;
  label: string;
  desc: string;
  defaultBackdrop: BackdropMode;
  photoSrc: string;
  photoTitle: string;
}> = [
  {
    ver: 1,
    label: 'Ver 1: Studio Chủ lực',
    desc: 'Khối Ảnh Studio Chủ lực + Bàn xoay Gỗ Óc Chó + LumiCube LED',
    defaultBackdrop: 'lifestyle',
    photoSrc: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    photoTitle: 'LumiCube 12 Pro — Ảnh chủ lực Studio',
  },
  {
    ver: 2,
    label: 'Ver 2: Đêm Chill 3000K',
    desc: 'Góc Bàn Làm Việc Đêm 3000K + Màn Hình Lifestyle + Cốc & Sổ Navy',
    defaultBackdrop: 'night',
    photoSrc: '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
    photoTitle: 'Ánh sáng thực tế bàn làm việc ban đêm',
  },
  {
    ver: 3,
    label: 'Ver 3: Cận Gỗ & DIY Kit',
    desc: 'Giá vẽ Lookbook Cận cảnh Gỗ & Rêu + Nắp Nâng Exploded + Phụ kiện DIY',
    defaultBackdrop: 'studio',
    photoSrc: '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
    photoTitle: 'Cận cảnh chi tiết gỗ óc chó & rêu thật',
  },
];

const ECOM_PLATFORM_META: Record<
  EcomPlatform,
  {
    label: string;
    short: string;
    badge: string;
    accent: string;
    headerBg: string;
    ctaText: string;
  }
> = {
  shopee: {
    label: 'Shopee Mall',
    short: 'Shopee',
    badge: 'SHOPEE MALL',
    accent: '#EE4D2D',
    headerBg: '#EE4D2D',
    ctaText: 'MUA NGAY SHOPEE',
  },
  tiktok: {
    label: 'TikTok Shop',
    short: 'TikTok',
    badge: 'TIKTOK SHOP',
    accent: '#FE2C55',
    headerBg: '#0F172A',
    ctaText: 'THÊM VÀO GIỎ',
  },
  '1688': {
    label: '1688 Wholesale',
    short: '1688',
    badge: '1688.COM · 实力商家',
    accent: '#FF6A00',
    headerBg: '#FF5000',
    ctaText: 'ĐẶT SỈ XƯỞNG (MOQ 30)',
  },
  amazon: {
    label: 'Amazon Global',
    short: 'Amazon',
    badge: 'AMAZON PRIME',
    accent: '#FF9900',
    headerBg: '#232F3E',
    ctaText: 'ADD TO CART · PRIME',
  },
};

const QUICK_PRODUCT_PHOTOS = COMMERCIAL_ASSETS.filter((a) =>
  [
    'asset-main-cube',
    'asset-aroma-hero',
    'asset-sandflow-hero',
    'asset-crystal-b2b-hero',
    'asset-diy-flatlay',
    'asset-gift-set',
    'asset-pkg-alt-kraft',
  ].includes(a.id),
);

const BACKDROP_META: Record<BackdropMode, {label: string; next: BackdropMode}> = {
  studio: {label: 'Nền Studio Chuẩn', next: 'lifestyle'},
  lifestyle: {label: 'Bàn gỗ Đời thực', next: 'night'},
  night: {label: 'Đêm Chill 3000K', next: 'studio'},
};

const CAMERA_PRESETS: Record<
  SceneMode,
  Record<CameraPresetKey, {label: string; pos: [number, number, number]; target: [number, number, number]}>
> = {
  product: {
    hero: {label: 'Góc 3/4', pos: [3.1, 2.15, 3.6], target: [-0.15, 0.78, -0.15]},
    front: {label: 'Chính diện', pos: [0, 1.15, 4.0], target: [-0.1, 0.75, -0.15]},
    top: {label: 'Từ trên cao', pos: [0.05, 4.35, 1.5], target: [0, 0.55, 0]},
    detail: {label: 'Cận ảnh & LumiCube', pos: [1.5, 1.18, 2.05], target: [-0.15, 0.75, -0.1]},
  },
  packaging: {
    hero: {label: 'Góc 3/4', pos: [4.35, 3.0, 4.7], target: [0.1, 0.68, 0]},
    front: {label: 'Chính diện', pos: [0, 1.5, 5.55], target: [0.1, 0.65, 0]},
    top: {label: 'Nhìn khay CNC', pos: [0.2, 5.2, 1.75], target: [0, 0.45, 0]},
    detail: {label: 'Cận hộp & túi', pos: [2.25, 1.65, 2.8], target: [0.2, 0.72, 0]},
  },
  store: {
    hero: {label: 'Toàn cảnh Store', pos: [6.4, 4.2, 7.2], target: [0, 1.1, 0]},
    front: {label: 'Mặt tiền & Bảng hiệu', pos: [0, 2.2, 7.8], target: [0, 1.35, -0.5]},
    top: {label: 'Sơ đồ Quầy kệ', pos: [0.1, 8.6, 3.2], target: [0, 0.5, 0]},
    detail: {label: 'Góc Check-in & Gallery', pos: [-3.0, 2.05, 3.85], target: [-0.8, 1.25, -0.9]},
  },
  ecommerce: {
    hero: {label: 'Toàn cảnh Sàn TMĐT', pos: [4.65, 2.6, 5.65], target: [0.1, 1.0, 0]},
    front: {label: 'Chính diện Web & App', pos: [-0.35, 1.45, 5.35], target: [-0.35, 1.08, 0]},
    top: {label: 'Mặt bằng Studio', pos: [0.1, 6.4, 2.2], target: [0, 0.55, 0]},
    detail: {label: 'Cận Màn hình Sàn', pos: [-1.15, 1.38, 2.85], target: [-1.15, 1.12, 0.12]},
  },
};

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      probeCanvas.getContext('webgl') ||
      probeCanvas.getContext('experimental-webgl');
    if (!gl) return true;
    const ext = (gl as WebGLRenderingContext).getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(
      (gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL) || '',
    );
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return false;
  }
}

function getProductGeometryKind(sku: string): ProductGeometryKind {
  const upper = String(sku || '').toUpperCase();
  if (upper.includes('AROMA')) return 'aroma_crystal';
  if (upper.includes('SANDFLOW')) return 'sandflow_lamp';
  if (upper.includes('CRYSTAL') || upper.includes('B2B')) return 'crystal_b2b';
  if (upper.includes('DIY')) return 'diy_kit';
  return 'moss_cube';
}

function getCanonicalSkuPhoto(sku: string, coverImage?: string): string {
  if (coverImage && coverImage.trim()) return coverImage.trim();
  const kind = getProductGeometryKind(sku);
  if (kind === 'aroma_crystal') return '/src/assets/images/aroma_crystal_hero_1796274013009.jpg';
  if (kind === 'sandflow_lamp') return '/src/assets/images/sandflow_daiky_hero_1796403489059.jpg';
  if (kind === 'crystal_b2b') return '/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg';
  if (kind === 'diy_kit') return '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg';
  if (String(sku || '').toUpperCase().includes('10')) {
    return '/src/assets/images/daiky_closeup_details_1795877900827.jpg';
  }
  return '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg';
}

function getPackagingLookbookAsset(sku: string, pkgVariant: PackagingVariant): string {
  if (pkgVariant === 'option_b_kraft') {
    return '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg';
  }
  const kind = getProductGeometryKind(sku);
  if (kind === 'aroma_crystal') return '/src/assets/images/pkg_epe_aroma_crystal_1796403490765.jpg';
  if (kind === 'sandflow_lamp') return '/src/assets/images/pkg_epe_sandflow_flat_1796403491931.jpg';
  if (kind === 'crystal_b2b') return '/src/assets/images/pkg_epe_crystal_b2b_1796403491900.jpg';
  if (kind === 'diy_kit') return '/src/assets/images/pkg_diy_tray_1795877437206.jpg';
  return '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg';
}

function pickHeroStudioAsset(
  sku: string,
  coverImage?: string,
  selectedPhotoSrc?: string | null,
  productVersion?: ProductVersion,
): string {
  if (selectedPhotoSrc && selectedPhotoSrc.trim()) return selectedPhotoSrc.trim();
  const skuHero = getCanonicalSkuPhoto(sku, coverImage);
  if (productVersion === 1) {
    return skuHero;
  }
  if (productVersion === 2) {
    const kind = getProductGeometryKind(sku);
    return kind === 'moss_cube' || kind === 'diy_kit'
      ? '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg'
      : skuHero;
  }
  if (productVersion === 3) {
    const kind = getProductGeometryKind(sku);
    if (kind === 'diy_kit') return '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg';
    if (kind === 'aroma_crystal') return '/src/assets/images/pkg_epe_aroma_crystal_1796403490765.jpg';
    if (kind === 'sandflow_lamp') return '/src/assets/images/pkg_epe_sandflow_flat_1796403491931.jpg';
    if (kind === 'crystal_b2b') return '/src/assets/images/pkg_epe_crystal_b2b_1796403491900.jpg';
    return '/src/assets/images/daiky_closeup_details_1795877900827.jpg';
  }
  return skuHero;
}

function makeMossFoliageTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4B7B2B';
    ctx.fillRect(0, 0, 256, 256);
    const palette = ['#2E571B', '#3E6F24', '#5A9234', '#72AA44', '#86BD54', '#264517'];
    for (let i = 0; i < 1800; i++) {
      const px = (i * 97 + (i % 13) * 19) % 256;
      const py = (i * 53 + (i % 17) * 23) % 256;
      const r = 1.4 + (i % 5) * 0.65;
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeWalnutTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5B3A24';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.06) * 8 + Math.cos(y * 0.19) * 4;
      const shade = Math.round(62 + Math.sin(y * 0.09) * 18 + (y % 7 === 0 ? -12 : 0));
      ctx.fillStyle = `rgb(${shade + 28}, ${Math.max(24, shade - 4)}, ${Math.max(14, shade - 18)})`;
      ctx.fillRect(0, y, 512, 2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(160, y + wave, 340, y - wave, 512, y);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(28, 16, 8, 0.16)';
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeOakFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#C6A37E';
    ctx.fillRect(0, 0, 512, 512);
    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      const tone = (row % 3) * 7 - 7;
      ctx.fillStyle = `rgb(${194 + tone}, ${158 + tone}, ${122 + tone})`;
      ctx.fillRect(0, y, 512, plankH - 2);
      ctx.fillStyle = 'rgba(92, 62, 36, 0.25)';
      ctx.fillRect(0, y + plankH - 2, 512, 2);
      const seamX = ((row * 173 + 90) % 440) + 32;
      ctx.fillRect(seamX, y, 2, plankH);
      for (let g = 0; g < 6; g++) {
        ctx.strokeStyle = 'rgba(110, 74, 42, 0.12)';
        ctx.beginPath();
        ctx.moveTo(0, y + 8 + g * 9);
        ctx.lineTo(512, y + 10 + g * 9);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeNavyBrandTexture(
  brandName: string,
  subtitle: string,
  navyHex: string,
  anisotropy: number,
  w = 512,
  h = 512,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = navyHex || '#0F172A';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 600; i++) {
      ctx.fillRect((i * 73) % w, (i * 137) % h, 2, 2);
    }

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.lineWidth = Math.max(2, Math.round(w * 0.006));
    ctx.strokeRect(w * 0.07, h * 0.07, w * 0.86, h * 0.86);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 ${Math.round(w * 0.088)}px Georgia, serif`;
    ctx.fillText(brandName.toUpperCase(), w / 2, h * 0.45);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `600 ${Math.round(w * 0.038)}px "Segoe UI", sans-serif`;
    ctx.fillText(subtitle.toUpperCase(), w / 2, h * 0.58);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makePlaqueTexture(
  sku: string,
  brandName: string,
  dimensions: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 176;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 176);
    grad.addColorStop(0, '#DFBE6F');
    grad.addColorStop(0.45, '#F4DC9C');
    grad.addColorStop(1, '#BA8E38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 176);

    // Subtle brushed brass hairline streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 4; y < 176; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(72, 50, 12, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, 624, 160);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#241705';
    ctx.font = '600 32px Georgia, "Times New Roman", serif';
    ctx.fillText('Happy Birthday - Wishing You Calm', 320, 72);

    ctx.fillStyle = 'rgba(36, 23, 5, 0.72)';
    ctx.font = '600 18px "Segoe UI", monospace';
    ctx.fillText(`${brandName.toUpperCase()} · ${sku} · ${dimensions}`, 320, 124);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makePlinthSideMarkTexture(
  brandName: string,
  navyHex: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = navyHex || '#0F172A';
    ctx.fillRect(0, 0, 512, 160);
    // Subtle matte grain
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    for (let i = 0; i < 360; i++) {
      ctx.fillRect((i * 89) % 512, (i * 53) % 160, 2, 2);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.font = '700 34px "Segoe UI", sans-serif';
    ctx.fillText(brandName.toUpperCase(), 256, 82);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillText(brandName.toUpperCase(), 255, 80);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeDriftwoodTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8B6644';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 2) {
      const n = Math.sin(x * 0.23) * 14 + Math.cos(x * 0.61) * 8;
      const r = Math.min(200, Math.max(70, Math.round(138 + n)));
      const g = Math.min(165, Math.max(52, Math.round(104 + n * 0.8)));
      const b = Math.min(130, Math.max(36, Math.round(72 + n * 0.6)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, 2, 256);
    }
    ctx.strokeStyle = 'rgba(38, 22, 10, 0.24)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 42; i++) {
      const sx = (i * 41) % 256;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.bezierCurveTo(sx + 6, 85, sx - 6, 170, sx + 2, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCardTexture(
  title: string,
  lines: string[],
  bgColor: string,
  inkColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 384, 512);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 344, 472);

    ctx.textAlign = 'center';
    ctx.fillStyle = inkColor;
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText(title, 192, 140);

    ctx.font = '500 18px "Segoe UI", sans-serif';
    lines.forEach((l, idx) => {
      ctx.fillText(l, 192, 220 + idx * 36);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeShippingCartonTexture(sku: string, anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#C99F6D';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = 'rgba(72, 45, 18, 0.08)';
    for (let y = 0; y < 384; y += 6) {
      ctx.fillRect(0, y, 512, 2);
    }
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 22, 468, 340);

    // Red fragile box
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(48, 56, 220, 62);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px "Segoe UI", sans-serif';
    ctx.fillText('HÀNG DỄ VỠ', 74, 96);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText('THE DAIKY MIX', 48, 178);
    ctx.font = '600 20px "Segoe UI", monospace';
    ctx.fillText(`SKU: ${sku} · CARTON 5 LỚP`, 48, 224);
    ctx.font = '500 17px "Segoe UI", sans-serif';
    ctx.fillText('KHAY EPE CNC + BỌC XỐP CHỐNG SỐC 4 GÓC', 48, 266);
    ctx.fillText('BẢO HÀNH VỠ KÍNH 1 ĐỔI 1 TOÀN QUỐC', 48, 302);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    g.addColorStop(0.55, 'rgba(15, 23, 42, 0.16)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const scale = Math.max(dw / img.width, dh / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, dx + (dw - w) / 2, dy + (dh - h) / 2, w, h);
  ctx.restore();
}

function makeEcommerceScreenTexture(params: {
  platform: EcomPlatform;
  brandName: string;
  product: ProductWorkspace;
  photoSrc: string;
  anisotropy: number;
  isDisposed: () => boolean;
  onAsyncUpdate: () => void;
}): THREE.CanvasTexture {
  const {platform, brandName, product, photoSrc, anisotropy, isDisposed, onAsyncUpdate} = params;
  const W = 540;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;

  const meta = ECOM_PLATFORM_META[platform];
  const isDark = platform === 'tiktok';
  const vnd = Math.round(product.sellingPrice || 269000);
  const usdPrice = `$${(vnd / 11000).toFixed(2)}`;
  const cnyPrice = `¥${Math.round((product.costPrice || 135000) / 3450)} – ¥${Math.round((vnd * 0.42) / 3450)}`;

  const drawFrame = (loadedImg?: HTMLImageElement | null) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#0B0F19' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Top platform header
    ctx.fillStyle = meta.headerBg;
    ctx.fillRect(0, 0, W, 88);

    ctx.fillStyle = platform === 'amazon' ? '#FF9900' : '#0F172A';
    ctx.fillRect(20, 22, 188, 42);
    ctx.fillStyle = platform === 'amazon' ? '#0F172A' : '#FFFFFF';
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.fillText(meta.badge, 30, 49);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText(brandName.toUpperCase(), 224, 50);

    // Hero studio photo
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 88, W, 438);
    if (loadedImg && loadedImg.width > 0 && loadedImg.height > 0) {
      drawCoverImage(ctx, loadedImg, 0, 88, W, 438);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 28px Georgia, serif';
      ctx.fillText(brandName.toUpperCase(), 48, 300);
      ctx.font = '600 18px "Segoe UI", monospace';
      ctx.fillText(`${product.sku} · STUDIO PHOTO`, 48, 338);
    }

    // Floating corner badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(20, 472, 260, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 14px "Segoe UI", sans-serif';
    ctx.fillText(
      platform === '1688'
        ? 'XƯỞNG GỐC · GIA CÔNG OEM/ODM'
        : platform === 'amazon'
          ? 'HANDCRAFTED · GIFT READY'
          : 'KHẮC TÊN LASER MIỄN PHÍ',
      32,
      495,
    );

    // Price band
    ctx.fillStyle = isDark ? '#161B2E' : '#FFF7F2';
    ctx.fillRect(0, 526, W, 94);
    ctx.fillStyle = meta.accent;
    ctx.font = '800 36px "Segoe UI", monospace';
    const priceLabel =
      platform === '1688'
        ? `${cnyPrice} / bộ`
        : platform === 'amazon'
          ? usdPrice
          : `${vnd.toLocaleString('vi-VN')}đ`;
    ctx.fillText(priceLabel, 24, 576);

    ctx.fillStyle = isDark ? '#4ADE80' : '#15803D';
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText(
      platform === '1688'
        ? 'MOQ 30 bộ · Giao hàng 5–7 ngày · Có đóng khung gỗ'
        : platform === 'amazon'
          ? '★★★★★ 4.9 (1.4k ratings) · FREE Prime Delivery'
          : '★ 4.9/5 · Đã bán 1.2k · Bảo hành vỡ 1-1',
      24,
      606,
    );

    // Product Title & Specs
    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = '700 22px "Segoe UI", sans-serif';
    ctx.fillText(`[${brandName}] ${product.name}`.slice(0, 40), 24, 656);

    const specLine1 = (product.highlights?.[0] || product.productDna?.materials || 'Thiết kế tối giản chuẩn THE DAIKY MIX').slice(0, 46);
    const specLine2 = (product.highlights?.[1] || 'Ánh sáng LED vàng ấm 3000K + Dây USB bọc dù').slice(0, 46);

    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.font = '500 17px "Segoe UI", sans-serif';
    ctx.fillText(`SKU: ${product.sku} · ${product.dimensions}`, 24, 694);
    ctx.fillText(`• ${specLine1}`, 24, 732);
    ctx.fillText(`• ${specLine2}`, 24, 766);
    ctx.fillText('• Hộp cứng Navy Option A / Kraft Option B + EPE CNC', 24, 800);

    // Bottom CTA buttons
    ctx.fillStyle = isDark ? '#1E293B' : '#0F172A';
    ctx.fillRect(24, 858, 160, 68);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px "Segoe UI", sans-serif';
    ctx.fillText(platform === 'amazon' ? 'Save Item' : 'Chat Shop', 56, 898);

    ctx.fillStyle = meta.accent;
    ctx.fillRect(198, 858, 318, 68);
    ctx.fillStyle = platform === 'amazon' ? '#0F172A' : '#FFFFFF';
    ctx.font = '800 19px "Segoe UI", sans-serif';
    ctx.fillText(meta.ctaText, 224, 898);
  };

  drawFrame(null);
  tex.needsUpdate = true;

  const resolved = resolveAssetSrc(photoSrc);
  if (resolved) {
    const img = new Image();
    if (!resolved.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (isDisposed()) return;
      drawFrame(img);
      tex.needsUpdate = true;
      onAsyncUpdate();
    };
    img.src = resolved;
  }

  return tex;
}

function makeEcommerceDesktopTexture(params: {
  platform: EcomPlatform;
  brandName: string;
  product: ProductWorkspace;
  photoSrc: string;
  secondaryPhotoSrc: string;
  anisotropy: number;
  isDisposed: () => boolean;
  onAsyncUpdate: () => void;
}): THREE.CanvasTexture {
  const {
    platform,
    brandName,
    product,
    photoSrc,
    secondaryPhotoSrc,
    anisotropy,
    isDisposed,
    onAsyncUpdate,
  } = params;
  const W = 1280;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;

  const meta = ECOM_PLATFORM_META[platform];
  const isDark = platform === 'tiktok';
  const vnd = Math.round(product.sellingPrice || 269000);
  const usdPrice = `$${(vnd / 11000).toFixed(2)}`;
  const cnyTier1 = `¥${Math.round((product.costPrice || 135000) / 3200)}`;
  const cnyTier2 = `¥${Math.round((product.costPrice || 135000) / 3650)}`;

  let heroImg: HTMLImageElement | null = null;
  let thumbImg: HTMLImageElement | null = null;

  const redraw = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Browser Chrome
    ctx.fillStyle = isDark ? '#0B0F19' : '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    // Top Browser Bar + Platform Nav
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, 38);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(24, 19, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(44, 19, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(64, 19, 6, 0, Math.PI * 2);
    ctx.fill();

    const urlMap: Record<EcomPlatform, string> = {
      shopee: `https://shopee.vn/thedaikymix/${product.sku.toLowerCase()}`,
      tiktok: `https://shop.tiktok.com/@thedaikymix/${product.sku.toLowerCase()}`,
      '1688': `https://detail.1688.com/offer/lumicube-${product.sku.toLowerCase()}.html`,
      amazon: `https://www.amazon.com/dp/${product.sku.replace(/-/g, '')}`,
    };
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(96, 7, 680, 24);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 13px "Segoe UI", monospace';
    ctx.fillText(urlMap[platform], 112, 24);

    // Platform Header
    ctx.fillStyle = meta.headerBg;
    ctx.fillRect(0, 38, W, 74);

    ctx.fillStyle = platform === 'amazon' ? '#FF9900' : '#FFFFFF';
    ctx.font = '800 28px "Segoe UI", sans-serif';
    ctx.fillText(meta.label.toUpperCase(), 38, 84);

    // Search bar
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(320, 54, 560, 42);
    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px "Segoe UI", sans-serif';
    ctx.fillText(`${brandName} — ${product.name} (${product.sku})`, 340, 81);

    ctx.fillStyle = meta.accent === '#FF9900' ? '#FF9900' : '#0F172A';
    ctx.fillRect(884, 54, 118, 42);
    ctx.fillStyle = meta.accent === '#FF9900' ? '#0F172A' : '#FFFFFF';
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText('TÌM KIẾM', 908, 81);

    // Right badge
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(1030, 54, 212, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText(
      platform === '1688'
        ? 'XƯỞNG ĐÃ XÁC MINH ✓'
        : platform === 'amazon'
          ? 'GLOBAL PRIME STORE ✓'
          : 'MALL CHÍNH HÃNG ✓',
      1048,
      81,
    );

    // Left Card: Main Real Product Image Gallery
    ctx.fillStyle = isDark ? '#141B2D' : '#FFFFFF';
    ctx.fillRect(36, 134, 480, 550);
    ctx.strokeStyle = isDark ? '#293548' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 134, 480, 550);

    if (heroImg && heroImg.width > 0) {
      drawCoverImage(ctx, heroImg, 54, 152, 444, 396);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(54, 152, 444, 396);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 26px Georgia, serif';
      ctx.fillText(brandName, 175, 350);
    }

    // Sub-thumbnail strip
    for (let i = 0; i < 4; i++) {
      const tx = 54 + i * 114;
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(tx, 564, 102, 102);
      const srcImg = i % 2 === 0 ? heroImg : thumbImg || heroImg;
      if (srcImg && srcImg.width > 0) {
        drawCoverImage(ctx, srcImg, tx, 564, 102, 102);
      }
      if (i === 0) {
        ctx.strokeStyle = meta.accent;
        ctx.lineWidth = 4;
        ctx.strokeRect(tx, 564, 102, 102);
      }
    }

    // Right Column: PDP Details
    ctx.fillStyle = isDark ? '#141B2D' : '#FFFFFF';
    ctx.fillRect(540, 134, 704, 550);
    ctx.strokeStyle = isDark ? '#293548' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.strokeRect(540, 134, 704, 550);

    // Platform Tag
    ctx.fillStyle = meta.accent;
    ctx.fillRect(572, 164, 200, 32);
    ctx.fillStyle = platform === 'amazon' ? '#0F172A' : '#FFFFFF';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillText(meta.badge, 588, 185);

    ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
    ctx.font = '600 15px "Segoe UI", monospace';
    ctx.fillText(`SKU: ${product.sku}  |  ${product.dimensions}`, 790, 185);

    // Product Title
    ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
    ctx.font = '700 27px "Segoe UI", sans-serif';
    ctx.fillText(`[${brandName}] ${product.name}`.slice(0, 46), 572, 236);

    // Rating / Sales row
    ctx.fillStyle = '#F59E0B';
    ctx.font = '700 18px "Segoe UI", sans-serif';
    ctx.fillText('★★★★★ 4.9', 572, 272);
    ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
    ctx.font = '500 17px "Segoe UI", sans-serif';
    ctx.fillText('  ·  1,280 Đánh giá  ·  3.4k Đã bán  ·  Tỷ lệ vỡ < 0.3%', 680, 272);

    // Price Panel
    ctx.fillStyle = isDark ? '#1E293B' : '#FFF4EE';
    ctx.fillRect(572, 298, 640, 108);

    if (platform === '1688') {
      ctx.fillStyle = meta.accent;
      ctx.font = '800 34px "Segoe UI", monospace';
      ctx.fillText(`${cnyTier1} (30–99 bộ)`, 598, 346);
      ctx.fillText(`${cnyTier2} (≥100 bộ)`, 910, 346);
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.fillText('Giá xuất xưởng Quảng Đông · Đóng kiện gỗ + OEM Logo THE DAIKY MIX', 598, 384);
    } else if (platform === 'amazon') {
      ctx.fillStyle = meta.accent;
      ctx.font = '800 40px "Segoe UI", monospace';
      ctx.fillText(usdPrice, 598, 354);
      ctx.fillStyle = '#0EA5E9';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.fillText('✓ Prime One-Day · Ships from THE DAIKY MIX Official', 770, 350);
      ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
      ctx.font = '500 16px "Segoe UI", sans-serif';
      ctx.fillText('Includes Navy Rigid Gift Box, EPE CNC Foam & Care Card', 598, 386);
    } else {
      ctx.fillStyle = meta.accent;
      ctx.font = '800 42px "Segoe UI", monospace';
      ctx.fillText(`${vnd.toLocaleString('vi-VN')}đ`, 598, 354);
      ctx.fillStyle = '#16A34A';
      ctx.font = '700 17px "Segoe UI", sans-serif';
      ctx.fillText('FREESHIP XTRA · VOUCHER GIẢM 30K · BẢO HÀNH VỠ KÍNH 1-1', 598, 388);
    }

    // Spec & Variant Chips
    ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
    ctx.font = '700 17px "Segoe UI", sans-serif';
    ctx.fillText('Quy cách & Điểm nổi bật thực tế:', 572, 444);

    const hl1 = (product.highlights?.[0] || `${product.category} · ${product.dimensions}`).slice(0, 56);
    const hl2 = (product.highlights?.[1] || product.productDna?.materials || 'LED 3000K + Khắc bảng đồng THE DAIKY MIX').slice(0, 56);

    ctx.fillStyle = isDark ? '#94A3B8' : '#334155';
    ctx.font = '500 16px "Segoe UI", sans-serif';
    ctx.fillText(`1. ${hl1}`, 572, 478);
    ctx.fillText(`2. ${hl2}`, 572, 510);
    ctx.fillText('3. Dùng chung Hộp Navy (Option A) hoặc Kraft (Option B) + Khay EPE CNC', 572, 542);

    // Bottom Action Buttons
    ctx.fillStyle = isDark ? '#1E293B' : '#0F172A';
    ctx.fillRect(572, 586, 260, 64);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 19px "Segoe UI", sans-serif';
    ctx.fillText(platform === '1688' ? 'NHẮN XƯỞNG WANGWANG' : 'THÊM VÀO GIỎ HÀNG', 602, 625);

    ctx.fillStyle = meta.accent;
    ctx.fillRect(852, 586, 360, 64);
    ctx.fillStyle = platform === 'amazon' ? '#0F172A' : '#FFFFFF';
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.fillText(meta.ctaText, 895, 625);
  };

  redraw();
  tex.needsUpdate = true;

  const loadIntoSlot = (src: string, onLoaded: (img: HTMLImageElement) => void) => {
    const resolved = resolveAssetSrc(src);
    if (!resolved) return;
    const img = new Image();
    if (!resolved.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (isDisposed()) return;
      onLoaded(img);
      redraw();
      tex.needsUpdate = true;
      onAsyncUpdate();
    };
    img.src = resolved;
  };

  loadIntoSlot(photoSrc, (img) => {
    heroImg = img;
  });
  loadIntoSlot(secondaryPhotoSrc, (img) => {
    thumbImg = img;
  });

  return tex;
}

function createRealPhotoMaterial(params: {
  src: string;
  fallbackColor: string;
  anisotropy: number;
  roughness?: number;
  emissiveIntensity?: number;
  aspectRatio?: number;
  texturesBag: THREE.Texture[];
  isDisposed: () => boolean;
  requestRender: () => void;
}): THREE.MeshStandardMaterial {
  const {
    src,
    fallbackColor,
    anisotropy,
    roughness = 0.42,
    emissiveIntensity = 0,
    aspectRatio = 1,
    texturesBag,
    isDisposed,
    requestRender,
  } = params;
  const mat = new THREE.MeshStandardMaterial({
    color: fallbackColor,
    roughness,
    metalness: 0.04,
  });

  const resolved = resolveAssetSrc(src);
  if (resolved) {
    const img = new Image();
    if (!resolved.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (isDisposed()) return;
      // Draw cleanly cropped to plane aspect ratio so 4:3 and 1:1 photos never stretch
      const cw = 1024;
      const ch = Math.max(512, Math.round(cw / Math.max(0.5, aspectRatio)));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      let tex: THREE.Texture;
      if (ctx && img.width > 0 && img.height > 0) {
        drawCoverImage(ctx, img, 0, 0, cw, ch);
        tex = new THREE.CanvasTexture(canvas);
      } else {
        tex = new THREE.Texture(img);
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = anisotropy;
      tex.needsUpdate = true;
      texturesBag.push(tex);
      mat.color.set('#FFFFFF');
      mat.map = tex;
      if (emissiveIntensity > 0) {
        mat.emissive.set('#FFFFFF');
        mat.emissiveMap = tex;
        mat.emissiveIntensity = emissiveIntensity;
      }
      mat.needsUpdate = true;
      requestRender();
    };
    img.src = resolved;
  }
  return mat;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        Object.values(m).forEach((v) => {
          if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose();
        });
        m.dispose();
      });
    } else if (mat) {
      Object.values(mat).forEach((v) => {
        if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose();
      });
      mat.dispose();
    }
  });
}

function buildLumiCubeAssembly(params: {
  size: number;
  isPro: boolean;
  ledOn: boolean;
  sku: string;
  brandName: string;
  dimensions: string;
  navyColor: string;
  walnutTex: THREE.CanvasTexture;
  mossTex: THREE.CanvasTexture;
  plaqueTex: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): {group: THREE.Group; lidGroup: THREE.Group; ledLight?: THREE.PointLight} {
  const {size, isPro, ledOn, brandName, navyColor, walnutTex, mossTex, plaqueTex, isSoftwareGl} = params;

  const group = new THREE.Group();
  const baseH = size * 0.22;
  const cubeH = size * 0.98;
  const wallT = size * 0.024;
  const anisotropy = walnutTex.anisotropy || 4;
  const sideMarkTex = makePlinthSideMarkTexture(brandName, navyColor, anisotropy);
  const driftwoodTex = makeDriftwoodTexture(anisotropy);

  // 1. Matte Midnight Navy Wooden Plinth with Right-Face Debossed Brand Mark
  const baseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(navyColor || '#0F172A'),
    roughness: 0.62,
    metalness: 0.08,
  });
  const baseRightMat = new THREE.MeshStandardMaterial({
    map: sideMarkTex,
    roughness: 0.64,
    metalness: 0.08,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(size * 1.11, baseH, size * 1.11), [
    baseRightMat, // +X right face shows debossed brand mark like reference
    baseMat,
    baseMat,
    baseMat,
    baseMat,
    baseMat,
  ]);
  base.position.y = baseH / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  // Sleek recessed seat ledge under glass cube
  const plinthLipMat = new THREE.MeshStandardMaterial({
    color: '#0B1120',
    roughness: 0.45,
    metalness: 0.3,
  });
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(size * 1.02, baseH * 0.07, size * 1.02),
    plinthLipMat,
  );
  collar.position.y = baseH + baseH * 0.03;
  group.add(collar);

  // Front Brushed-Brass Engraved Plaque
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.28,
    metalness: 0.85,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.3,
    metalness: 0.72,
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.74, baseH * 0.46, size * 0.018),
    [brassMat, brassMat, brassMat, brassMat, plaqueMat, brassMat],
  );
  plaque.position.set(0, baseH * 0.5, size * 0.558);
  group.add(plaque);

  if (isPro) {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.038, size * 0.04, size * 0.022, 20),
      brassMat,
    );
    knob.rotation.z = Math.PI / 2;
    knob.position.set(size * 0.562, baseH * 0.5, size * 0.34);
    group.add(knob);
  }

  // 2. Sculpted Sloped Soil Substrate + Back Terrarium Moss Backdrop Wall
  const cubeBottomY = baseH + baseH * 0.055;
  const innerSpan = size * 0.91;

  const soilMat = new THREE.MeshStandardMaterial({
    color: '#2B2118',
    roughness: 0.96,
    metalness: 0.0,
  });
  const soilBase = new THREE.Mesh(
    new THREE.BoxGeometry(innerSpan, size * 0.08, innerSpan),
    soilMat,
  );
  soilBase.position.y = cubeBottomY + size * 0.04;
  group.add(soilBase);

  // Rising diagonal earth slope toward back-left / back-right (matching reference elevation)
  const slopeGeo = new THREE.SphereGeometry(size * 0.46, 18, 12);
  slopeGeo.scale(1.12, 0.85, 0.86);
  const slopeEarth = new THREE.Mesh(slopeGeo, soilMat);
  slopeEarth.position.set(size * 0.02, cubeBottomY + size * 0.2, -size * 0.22);
  group.add(slopeEarth);

  const leftBankGeo = new THREE.SphereGeometry(size * 0.32, 16, 12);
  leftBankGeo.scale(0.92, 1.05, 1.05);
  const leftBank = new THREE.Mesh(leftBankGeo, soilMat);
  leftBank.position.set(-size * 0.24, cubeBottomY + size * 0.22, -size * 0.12);
  group.add(leftBank);

  // Multi-tone organic cushion moss base hills (smoothly hugging slope & sides)
  const mossShades = ['#2F5219', '#4B7F2C', '#6CA638', '#8DC64B', '#A8DB68'];
  const mossHillMats = mossShades.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        map: mossTex,
        color: hex,
        roughness: 0.95,
        metalness: 0.0,
      }),
  );

  const hillConfigs: Array<[number, number, number, number, number, number, number]> = [
    // [nx, ny, nz, rx, ry, rz, shadeIdx]
    [-0.14, 0.56, -0.32, 0.26, 0.28, 0.16, 3], // Upper-left glowing moss crown
    [0.18, 0.58, -0.33, 0.25, 0.27, 0.15, 2],  // Upper-right back forest moss
    [0.33, 0.38, -0.18, 0.17, 0.26, 0.24, 1],  // Right side wall moss
    [-0.31, 0.34, -0.1, 0.18, 0.22, 0.24, 1],  // Left side cliff moss
    [-0.28, 0.17, 0.22, 0.19, 0.12, 0.19, 3],  // Front-left cushion pillow moss
    [0.24, 0.16, 0.24, 0.22, 0.11, 0.18, 2],   // Front-right cushion moss
    [-0.04, 0.15, 0.08, 0.24, 0.09, 0.22, 2],  // Center grassy clearing
    [0.28, 0.24, 0.02, 0.17, 0.14, 0.18, 3],   // Mid-right pillow beside bear
    [-0.24, 0.24, 0.02, 0.16, 0.13, 0.18, 0],  // Dark shaded under-wood moss
  ];
  hillConfigs.forEach(([nx, ny, nz, rx, ry, rz, sIdx], idx) => {
    const mound = new THREE.Mesh(
      new THREE.IcosahedronGeometry(size, 2),
      mossHillMats[sIdx],
    );
    mound.scale.set(rx, ry, rz);
    mound.rotation.set(idx * 0.4, idx * 0.9, idx * 0.3);
    mound.position.set(size * nx, cubeBottomY + size * ny, size * nz);
    mound.castShadow = !isSoftwareGl;
    mound.receiveShadow = !isSoftwareGl;
    group.add(mound);
  });

  // Instanced Reindeer & Cushion Moss Micro-Tufts for rich velvety texture
  const tuftGeo = new THREE.DodecahedronGeometry(size * 0.036, 1);
  const tuftMat = new THREE.MeshStandardMaterial({
    map: mossTex,
    color: '#FFFFFF',
    roughness: 0.95,
    metalness: 0.0,
  });
  const tuftCount = isSoftwareGl ? 88 : 290;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  tufts.castShadow = !isSoftwareGl;
  tufts.receiveShadow = !isSoftwareGl;
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  const clampInCube = (v: number) => Math.max(-size * 0.4, Math.min(size * 0.4, v));

  for (let i = 0; i < tuftCount; i++) {
    // Deterministic Fibonacci-style distribution weighted onto back wall + front banks
    const t = i / tuftCount;
    const h1 = Math.sin(i * 12.9898) * 43758.5453;
    const r1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 78.233 + 1.7) * 28411.123;
    const r2 = h2 - Math.floor(h2);
    const h3 = Math.sin(i * 39.425 + 4.1) * 19531.771;
    const r3 = h3 - Math.floor(h3);

    let tx = (r1 - 0.5) * size * 0.8;
    let tz: number;
    let ty: number;

    if (t < 0.48) {
      // Back & side ascending forest wall
      tz = -size * (0.14 + r2 * 0.27);
      const backClimb = Math.max(0, (-tz - size * 0.05) / (size * 0.38));
      ty = cubeBottomY + size * (0.18 + backClimb * 0.58 + r3 * 0.14);
      if (Math.abs(tx) > size * 0.25) ty += size * 0.05;
    } else if (t < 0.78) {
      // Front-left & front-right foreground moss cushions
      const side = i % 2 === 0 ? -1 : 1;
      tx = clampInCube(side * size * (0.14 + r1 * 0.27));
      tz = size * (0.04 + r2 * 0.34);
      ty = cubeBottomY + size * (0.11 + r3 * 0.12);
    } else {
      // Mid-ground moss carpet around driftwood & bear
      tx = clampInCube((r1 - 0.5) * size * 0.68);
      tz = (r2 - 0.35) * size * 0.5;
      const climb = Math.max(0, -tz / (size * 0.45));
      ty = cubeBottomY + size * (0.1 + climb * 0.24 + r3 * 0.08);
    }

    dummy.position.set(clampInCube(tx), Math.min(cubeBottomY + cubeH * 0.86, ty), clampInCube(tz));
    const s = 0.65 + r3 * 0.95;
    dummy.scale.set(s * (0.85 + r1 * 0.4), s * (0.68 + r2 * 0.5), s * (0.85 + r2 * 0.35));
    dummy.rotation.set(r1 * Math.PI, r2 * Math.PI * 2, r3 * Math.PI);
    dummy.updateMatrix();
    tufts.setMatrixAt(i, dummy.matrix);

    const shadeIdx =
      ty > cubeBottomY + size * 0.55
        ? r3 > 0.4
          ? 4
          : 3
        : Math.floor(r1 * mossShades.length);
    colorTmp.set(mossShades[Math.min(mossShades.length - 1, shadeIdx)]);
    tufts.setColorAt(i, colorTmp);
  }
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  group.add(tufts);

  // 3. Sculpted Gnarled Multi-Branch Driftwood (CatmullRomCurve3 + TubeGeometry)
  const driftwoodMat = new THREE.MeshStandardMaterial({
    map: driftwoodTex,
    color: '#AE865E',
    roughness: 0.84,
    metalness: 0.02,
  });

  const branches: Array<{pts: Array<[number, number, number]>; r: number}> = [
    // Low sweeping foreground arch (left -> center-right)
    {
      pts: [
        [-0.31, 0.16, 0.15],
        [-0.14, 0.26, 0.04],
        [0.06, 0.25, -0.02],
        [0.29, 0.18, 0.05],
      ],
      r: 0.036,
    },
    // Main ascending dramatic trunk (center-left -> upper middle)
    {
      pts: [
        [-0.17, 0.24, 0.01],
        [-0.1, 0.44, -0.08],
        [-0.03, 0.62, -0.14],
        [0.02, 0.74, -0.16],
      ],
      r: 0.038,
    },
    // Sweeping upper-right limb
    {
      pts: [
        [0.02, 0.31, -0.03],
        [0.14, 0.47, -0.11],
        [0.28, 0.64, -0.18],
        [0.37, 0.73, -0.22],
      ],
      r: 0.026,
    },
    // Short gnarled snag spur on left
    {
      pts: [
        [-0.12, 0.4, -0.06],
        [-0.22, 0.49, -0.02],
      ],
      r: 0.017,
    },
  ];

  branches.forEach(({pts, r}) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([px, py, pz]) => new THREE.Vector3(size * px, cubeBottomY + size * py, size * pz)),
    );
    const tubeGeo = new THREE.TubeGeometry(curve, 18, size * r, 9, false);
    const branchMesh = new THREE.Mesh(tubeGeo, driftwoodMat);
    branchMesh.castShadow = !isSoftwareGl;
    branchMesh.receiveShadow = !isSoftwareGl;
    group.add(branchMesh);

    const endPt = curve.getPoint(1);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(size * r * 0.92, size * r * 2.2, 8),
      driftwoodMat,
    );
    const tangent = curve.getTangent(1).normalize();
    cap.position.copy(endPt);
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    group.add(cap);
  });

  // 4. River Pebble Trail in Front-Center Foreground
  const pebblePalette = ['#A3927F', '#C7B8A5', '#746656', '#8D7D6D'];
  const pebbleMats = pebblePalette.map(
    (c) => new THREE.MeshStandardMaterial({color: c, roughness: 0.72, metalness: 0.03}),
  );
  const pebbleCoords: Array<[number, number, number, number, number]> = [
    [-0.1, 0.095, 0.27, 0.034, 0],
    [-0.04, 0.1, 0.31, 0.028, 1],
    [0.02, 0.095, 0.25, 0.024, 2],
    [-0.08, 0.105, 0.21, 0.026, 3],
    [0.05, 0.1, 0.33, 0.022, 0],
    [-0.14, 0.11, 0.18, 0.025, 1],
    [-0.01, 0.105, 0.17, 0.021, 2],
    [0.11, 0.115, 0.24, 0.023, 3],
  ];
  pebbleCoords.forEach(([px, py, pz, pr, mIdx], idx) => {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(size * pr, 1), pebbleMats[mIdx]);
    stone.scale.set(1.25, 0.62, 0.95);
    stone.rotation.set(0.2, idx * 1.1, 0.15);
    stone.position.set(size * px, cubeBottomY + size * py, size * pz);
    stone.castShadow = !isSoftwareGl;
    group.add(stone);
  });

  // 5. Clusters of Tiny Cream/White Dried Wildflowers
  const petalMat = new THREE.MeshStandardMaterial({
    color: '#FAF6EC',
    roughness: 0.68,
    metalness: 0.0,
  });
  const stamenMat = new THREE.MeshStandardMaterial({
    color: '#E5B24C',
    roughness: 0.55,
  });
  const flowerCoords: Array<[number, number, number, number]> = [
    [-0.22, 0.35, 0.05, 0.018],
    [-0.26, 0.31, 0.11, 0.016],
    [-0.18, 0.39, 0.02, 0.017],
    [-0.28, 0.25, 0.16, 0.015],
    [0.04, 0.37, 0.01, 0.015],
    [0.08, 0.39, 0.03, 0.016],
    [0.24, 0.22, 0.19, 0.016],
  ];
  flowerCoords.forEach(([fx, fy, fz, fr], idx) => {
    const fGroup = new THREE.Group();
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(size * fr * 0.52, 6, 5), petalMat);
      petal.scale.set(1.3, 0.45, 0.85);
      petal.position.set(Math.cos(ang) * size * fr * 0.72, 0, Math.sin(ang) * size * fr * 0.72);
      petal.rotation.y = -ang;
      fGroup.add(petal);
    }
    const center = new THREE.Mesh(new THREE.SphereGeometry(size * fr * 0.42, 6, 6), stamenMat);
    center.position.y = size * fr * 0.15;
    fGroup.add(center);
    fGroup.position.set(size * fx, cubeBottomY + size * fy, size * fz);
    fGroup.rotation.set(0.35 + (idx % 2) * 0.25, idx * 0.7, -0.2);
    group.add(fGroup);
  });

  // 6. Sculpted Matte Resin Bear + Miniature Birthday Cake with 3 Lit Candles
  const bearBrownMat = new THREE.MeshStandardMaterial({
    color: '#432B20',
    roughness: 0.56,
    metalness: 0.02,
  });
  const snoutTanMat = new THREE.MeshStandardMaterial({
    color: '#A58367',
    roughness: 0.62,
  });
  const darkEyeMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.25,
  });

  const bearGroup = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.SphereGeometry(size * 0.072, 14, 12), bearBrownMat);
  torso.scale.set(1.0, 1.12, 0.94);
  torso.castShadow = !isSoftwareGl;
  bearGroup.add(torso);

  const legL = new THREE.Mesh(new THREE.SphereGeometry(size * 0.028, 10, 8), bearBrownMat);
  legL.scale.set(0.95, 0.85, 1.35);
  legL.position.set(-size * 0.044, -size * 0.048, size * 0.056);
  const legR = legL.clone();
  legR.position.x = size * 0.044;
  bearGroup.add(legL, legR);

  const armL = new THREE.Mesh(new THREE.SphereGeometry(size * 0.024, 10, 8), bearBrownMat);
  armL.scale.set(0.82, 1.25, 0.92);
  armL.position.set(-size * 0.062, size * 0.014, size * 0.042);
  armL.rotation.set(0.55, 0, -0.35);
  const armR = armL.clone();
  armR.position.x = size * 0.062;
  armR.rotation.z = 0.35;
  bearGroup.add(armL, armR);

  const head = new THREE.Mesh(new THREE.SphereGeometry(size * 0.062, 14, 12), bearBrownMat);
  head.position.set(0, size * 0.095, size * 0.008);
  head.castShadow = !isSoftwareGl;
  bearGroup.add(head);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(size * 0.026, 10, 8), snoutTanMat);
  snout.scale.set(1.1, 0.85, 0.92);
  snout.position.set(0, size * 0.084, size * 0.058);
  bearGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(size * 0.009, 8, 6), darkEyeMat);
  nose.position.set(0, size * 0.091, size * 0.078);
  bearGroup.add(nose);

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(size * 0.007, 8, 6), darkEyeMat);
  eyeL.position.set(-size * 0.024, size * 0.105, size * 0.059);
  const eyeR = eyeL.clone();
  eyeR.position.x = size * 0.024;
  bearGroup.add(eyeL, eyeR);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(size * 0.021, 10, 8), bearBrownMat);
  earL.position.set(-size * 0.046, size * 0.145, size * 0.004);
  const earR = earL.clone();
  earR.position.x = size * 0.046;
  bearGroup.add(earL, earR);

  bearGroup.position.set(size * 0.135, cubeBottomY + size * 0.225, size * 0.125);
  bearGroup.rotation.y = -0.58;
  group.add(bearGroup);

  // Miniature Layered Birthday Cake with 3 Candles beside Bear
  const cakeGroup = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.062, size * 0.054, size * 0.01, 18),
    new THREE.MeshStandardMaterial({color: '#4A3628', roughness: 0.6}),
  );
  const cakeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.048, size * 0.048, size * 0.036, 18),
    new THREE.MeshStandardMaterial({color: '#FCE7F3', roughness: 0.65}),
  );
  cakeBase.position.y = size * 0.023;
  const frosting = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.05, size * 0.047, size * 0.014, 18),
    new THREE.MeshStandardMaterial({color: '#F9A8D4', roughness: 0.52}),
  );
  frosting.position.y = size * 0.042;
  cakeGroup.add(plate, cakeBase, frosting);

  const candleMat = new THREE.MeshStandardMaterial({color: '#FFFBEB', roughness: 0.4});
  const flameMat = new THREE.MeshStandardMaterial({
    color: '#FFE082',
    emissive: new THREE.Color('#FF9F1C'),
    emissiveIntensity: ledOn ? 2.4 : 0.8,
  });
  [-0.018, 0, 0.018].forEach((cx, idx) => {
    const cz = idx === 1 ? -0.014 : 0.008;
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.0045, size * 0.0045, size * 0.026, 8),
      candleMat,
    );
    candle.position.set(size * cx, size * 0.058, size * cz);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(size * 0.0055, size * 0.014, 6), flameMat);
    flame.position.set(size * cx, size * 0.076, size * cz);
    cakeGroup.add(candle, flame);
  });
  cakeGroup.position.set(size * 0.018, cubeBottomY + size * 0.165, size * 0.145);
  group.add(cakeGroup);

  // 7. Black Anodized Aluminum Frame + Crisp Low-Iron Glass Cube
  const frameMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.36,
    metalness: 0.55,
  });
  const glassMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: '#E8F4FA',
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.08,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#F4FAFF',
        transparent: true,
        opacity: 0.18,
        roughness: 0.04,
        metalness: 0.02,
        ior: 1.5,
        reflectivity: 0.9,
        depthWrite: false,
      });

  const cubeCenterY = cubeBottomY + cubeH / 2;
  const glassBox = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.955, cubeH * 0.985, size * 0.955),
    glassMat,
  );
  glassBox.position.y = cubeCenterY;
  group.add(glassBox);

  const half = size * 0.484;
  const cornerOffsets: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  cornerOffsets.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(wallT, cubeH, wallT), frameMat);
    post.position.set(cx, cubeCenterY, cz);
    post.castShadow = !isSoftwareGl;
    group.add(post);
  });

  [cubeBottomY + wallT * 0.5, cubeBottomY + cubeH - wallT * 0.5].forEach((ry) => {
    const barF = new THREE.Mesh(new THREE.BoxGeometry(size * 0.99, wallT, wallT), frameMat);
    barF.position.set(0, ry, half);
    const barB = barF.clone();
    barB.position.z = -half;
    const barL = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallT, size * 0.99), frameMat);
    barL.position.set(-half, ry, 0);
    const barR = barL.clone();
    barR.position.x = half;
    group.add(barF, barB, barL, barR);
  });

  // 8. Overhanging Beveled Walnut Lid + Recessed Linear 3000K Warm LED Strip
  const lidGroup = new THREE.Group();
  const lidY = cubeBottomY + cubeH;
  const lidH = size * 0.072;
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.46,
    metalness: 0.05,
  });
  const lidCap = new THREE.Mesh(new THREE.BoxGeometry(size * 1.005, lidH, size * 1.005), walnutMat);
  lidCap.position.y = lidH / 2;
  lidCap.castShadow = !isSoftwareGl;
  lidGroup.add(lidCap);

  const diffuserMat = new THREE.MeshStandardMaterial({
    color: ledOn ? '#FFF8E2' : '#D6D3C9',
    emissive: new THREE.Color(ledOn ? '#FFD894' : '#000000'),
    emissiveIntensity: ledOn ? 2.25 : 0,
    roughness: 0.2,
  });
  // Recessed linear warm LED perimeter bar tucked cleanly inside upper rim (visible through front/side glass like photo)
  const ledFrameF = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.88, size * 0.018, size * 0.03),
    diffuserMat,
  );
  ledFrameF.position.set(0, -size * 0.012, size * 0.43);
  const ledFrameB = ledFrameF.clone();
  ledFrameB.position.z = -size * 0.43;
  const ledFrameL = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.03, size * 0.018, size * 0.86),
    diffuserMat,
  );
  ledFrameL.position.set(-size * 0.43, -size * 0.012, 0);
  const ledFrameR = ledFrameL.clone();
  ledFrameR.position.x = size * 0.43;
  const centerPanel = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.46, size * 0.012, size * 0.46),
    diffuserMat,
  );
  centerPanel.position.y = -size * 0.008;
  lidGroup.add(ledFrameF, ledFrameB, ledFrameL, ledFrameR, centerPanel);

  let ledLight: THREE.PointLight | undefined;
  if (ledOn) {
    ledLight = new THREE.PointLight('#FFCC7D', 3.1, size * 4.6, 1.35);
    ledLight.position.set(0, -size * 0.1, 0.04 * size);
    lidGroup.add(ledLight);
  }

  lidGroup.position.y = lidY;
  group.add(lidGroup);

  return {group, lidGroup, ledLight};
}

function buildAromaCrystalAssembly(params: {
  size: number;
  ledOn: boolean;
  navyColor: string;
  walnutTex: THREE.CanvasTexture;
  plaqueTex: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): {group: THREE.Group; lidGroup: THREE.Group; ledLight?: THREE.PointLight} {
  const {size, ledOn, walnutTex, plaqueTex, isSoftwareGl} = params;
  const group = new THREE.Group();
  const baseH = size * 0.24;

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.44,
    metalness: 0.06,
  });
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.54, size * 0.58, baseH, 36),
    walnutMat,
  );
  base.position.y = baseH / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.26,
    metalness: 0.85,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.3,
    metalness: 0.7,
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.56, baseH * 0.46, size * 0.025),
    [brassMat, brassMat, brassMat, brassMat, plaqueMat, brassMat],
  );
  plaque.position.set(0, baseH * 0.5, size * 0.555);
  group.add(plaque);

  // Recessed warm LED diffuser ring inside wooden base
  const glowRing = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.41, size * 0.41, size * 0.03, 32),
    new THREE.MeshStandardMaterial({
      color: ledOn ? '#FFF4D4' : '#E2E8F0',
      emissive: new THREE.Color(ledOn ? '#FFBE73' : '#000000'),
      emissiveIntensity: ledOn ? 2.1 : 0,
      roughness: 0.25,
    }),
  );
  glowRing.position.y = baseH + size * 0.012;
  group.add(glowRing);

  // Borosilicate glass cup
  const cupH = size * 0.86;
  const cupRadius = size * 0.44;
  const cupCenterY = baseH + cupH / 2 + size * 0.02;
  const glassMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: '#F1F5F9',
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.26,
        roughness: 0.04,
        ior: 1.5,
        depthWrite: false,
      });
  const glassCup = new THREE.Mesh(
    new THREE.CylinderGeometry(cupRadius, cupRadius * 0.94, cupH, 32, 1, true),
    glassMat,
  );
  glassCup.position.y = cupCenterY;
  group.add(glassCup);

  const cupRim = new THREE.Mesh(
    new THREE.TorusGeometry(cupRadius, size * 0.018, 12, 36),
    glassMat,
  );
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = baseH + cupH + size * 0.02;
  group.add(cupRim);

  // Himalayan Pink Salt & Clear Quartz Crystal Chunks inside glass vessel
  const crystalPalette = ['#F4B6B6', '#F8D7DA', '#F8FAFC', '#E9C4BA'];
  const crystalMats = crystalPalette.map(
    (hex, idx) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(ledOn ? (idx % 2 === 0 ? '#FF8F70' : '#FFD3A8') : '#000000'),
        emissiveIntensity: ledOn ? 0.85 : 0,
        roughness: 0.32,
        metalness: 0.08,
      }),
  );

  for (let i = 0; i < 26; i++) {
    const layer = Math.floor(i / 7);
    const angle = (i * 2.39996) % (Math.PI * 2);
    const rad = (0.08 + ((i * 37) % 100) / 360) * size * 0.72;
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(size * (0.095 + (i % 3) * 0.025), 0),
      crystalMats[i % crystalMats.length],
    );
    chunk.scale.set(1.15, 0.88 + (i % 3) * 0.14, 0.95);
    chunk.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    chunk.position.set(
      Math.cos(angle) * rad,
      baseH + size * (0.1 + layer * 0.145),
      Math.sin(angle) * rad,
    );
    chunk.castShadow = !isSoftwareGl;
    group.add(chunk);
  }

  // LidGroup holds essential oil 30ml amber dropper bottle placed next to/on top
  const lidGroup = new THREE.Group();
  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: '#7C3E12',
    roughness: 0.22,
    metalness: 0.1,
  });
  const bottleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.13, size * 0.13, size * 0.34, 20),
    amberGlassMat,
  );
  bottleBody.position.set(size * 0.68, size * 0.17, size * 0.18);
  bottleBody.castShadow = !isSoftwareGl;

  const dropperCap = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.065, size * 0.085, size * 0.14, 16),
    new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.45}),
  );
  dropperCap.position.set(size * 0.68, size * 0.4, size * 0.18);
  lidGroup.add(bottleBody, dropperCap);

  let ledLight: THREE.PointLight | undefined;
  if (ledOn) {
    ledLight = new THREE.PointLight('#FFAE6D', 3.4, size * 4.5, 1.4);
    ledLight.position.set(0, baseH + size * 0.35, 0);
    group.add(ledLight);
  }

  group.add(lidGroup);
  return {group, lidGroup, ledLight};
}

function buildSandflowLampAssembly(params: {
  size: number;
  ledOn: boolean;
  navyColor: string;
  walnutTex: THREE.CanvasTexture;
  plaqueTex: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): {group: THREE.Group; lidGroup: THREE.Group; ledLight?: THREE.PointLight} {
  const {size, ledOn, navyColor, walnutTex, plaqueTex, isSoftwareGl} = params;
  const group = new THREE.Group();

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.46,
    metalness: 0.05,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: navyColor || '#0F172A',
    roughness: 0.45,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.26,
    metalness: 0.85,
  });

  // Elongated walnut lamp base (19×5.5×4.5cm ratio)
  const baseW = size * 1.38;
  const baseH = size * 0.22;
  const baseD = size * 0.44;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), walnutMat);
  base.position.y = baseH / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  // Brass nameplate
  const plaqueMat = new THREE.MeshStandardMaterial({map: plaqueTex, roughness: 0.3, metalness: 0.72});
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.62, baseH * 0.48, size * 0.018),
    [brassMat, brassMat, brassMat, brassMat, plaqueMat, brassMat],
  );
  plaque.position.set(0, baseH * 0.5, baseD / 2 + size * 0.01);
  group.add(plaque);

  // Warm slot LED bar under circular glass disc
  const slotLed = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.96, size * 0.025, size * 0.09),
    new THREE.MeshStandardMaterial({
      color: ledOn ? '#FFF4D6' : '#CBD5E1',
      emissive: new THREE.Color(ledOn ? '#FFC875' : '#000000'),
      emissiveIntensity: ledOn ? 2.2 : 0,
    }),
  );
  slotLed.position.set(0, baseH + size * 0.01, 0);
  group.add(slotLed);

  // Disc + ring frame inside lidGroup (so Exploded view elevates the circular disc cleanly)
  const lidGroup = new THREE.Group();
  const discR = size * 0.64;
  const discCenterY = baseH + discR * 0.96;

  const outerFrame = new THREE.Mesh(new THREE.TorusGeometry(discR, size * 0.036, 16, 48), navyMat);
  outerFrame.position.y = discCenterY;
  outerFrame.castShadow = !isSoftwareGl;
  lidGroup.add(outerFrame);

  // Layered 3D Midnight Navy / Gold / Cream sand dunes inside circle
  const sandBackPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(discR * 0.96, discR * 0.96, size * 0.02, 40),
    new THREE.MeshStandardMaterial({
      color: '#1E3A5F',
      emissive: new THREE.Color(ledOn ? '#0F172A' : '#000000'),
      roughness: 0.7,
    }),
  );
  sandBackPlate.rotation.x = Math.PI / 2;
  sandBackPlate.position.set(0, discCenterY, -size * 0.02);
  lidGroup.add(sandBackPlate);

  const duneConfigs: Array<{x: number; y: number; r: number; sx: number; sy: number; color: string}> = [
    {x: -0.22, y: -0.34, r: 0.34, sx: 1.25, sy: 0.68, color: '#0F172A'},
    {x: 0.24, y: -0.38, r: 0.3, sx: 1.15, sy: 0.56, color: '#1E293B'},
    {x: -0.05, y: -0.28, r: 0.26, sx: 1.4, sy: 0.52, color: '#C8A24A'},
    {x: 0.14, y: -0.18, r: 0.21, sx: 1.1, sy: 0.45, color: '#E2D4B7'},
  ];
  duneConfigs.forEach((d, idx) => {
    const dune = new THREE.Mesh(
      new THREE.SphereGeometry(size * d.r, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({
        color: d.color,
        roughness: 0.88,
        emissive: new THREE.Color(ledOn && idx >= 2 ? '#8A6920' : '#000000'),
        emissiveIntensity: ledOn && idx >= 2 ? 0.35 : 0,
      }),
    );
    dune.scale.set(d.sx, d.sy, 0.14);
    dune.position.set(size * d.x, discCenterY + size * d.y, size * (0.002 + idx * 0.004));
    lidGroup.add(dune);
  });

  // Outer transparent clear glass discs
  const sandGlassMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.2,
        roughness: 0.08,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.22,
        roughness: 0.04,
        ior: 1.5,
        depthWrite: false,
      });
  const frontDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(discR * 0.96, discR * 0.96, size * 0.018, 40),
    sandGlassMat,
  );
  frontDisc.rotation.x = Math.PI / 2;
  frontDisc.position.set(0, discCenterY, size * 0.032);
  lidGroup.add(frontDisc);

  let ledLight: THREE.PointLight | undefined;
  if (ledOn) {
    ledLight = new THREE.PointLight('#FFCC80', 2.8, size * 4.5, 1.35);
    ledLight.position.set(0, discCenterY * 0.6, size * 0.3);
    lidGroup.add(ledLight);
  }

  group.add(lidGroup);
  return {group, lidGroup, ledLight};
}

function buildCrystalB2BAssembly(params: {
  size: number;
  ledOn: boolean;
  navyColor: string;
  walnutTex: THREE.CanvasTexture;
  plaqueTex: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): {group: THREE.Group; lidGroup: THREE.Group; ledLight?: THREE.PointLight} {
  const {size, ledOn, navyColor, walnutTex, plaqueTex, isSoftwareGl} = params;
  const group = new THREE.Group();

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.45,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#D4AF37',
    roughness: 0.24,
    metalness: 0.88,
  });

  // Wide wooden B2B base (21×7×11cm ratio)
  const baseW = size * 1.56;
  const baseH = size * 0.18;
  const baseD = size * 0.56;
  const base = new THREE.Mesh(new THREE.BoxGeometry(baseW, baseH, baseD), walnutMat);
  base.position.y = baseH / 2;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  group.add(base);

  const plaqueMat = new THREE.MeshStandardMaterial({map: plaqueTex, roughness: 0.3, metalness: 0.72});
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.7, baseH * 0.5, size * 0.02),
    [brassMat, brassMat, brassMat, brassMat, plaqueMat, brassMat],
  );
  plaque.position.set(-size * 0.18, baseH * 0.5, baseD / 2 + size * 0.01);
  group.add(plaque);

  // Touch brass switch on base
  const touchBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.045, size * 0.045, size * 0.018, 20),
    brassMat,
  );
  touchBtn.position.set(size * 0.16, baseH + size * 0.008, size * 0.16);
  group.add(touchBtn);

  // Integrated wooden cylindrical pen holder cup on right side
  const cupR = size * 0.22;
  const cupH = size * 0.62;
  const cupX = size * 0.48;
  const penCupOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(cupR, cupR, cupH, 28, 1, true),
    walnutMat,
  );
  penCupOuter.position.set(cupX, baseH + cupH / 2, 0);
  penCupOuter.castShadow = !isSoftwareGl;
  group.add(penCupOuter);

  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(cupR * 0.96, size * 0.018, 10, 28), walnutMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.set(cupX, baseH + cupH, 0);
  group.add(cupRim);

  // Two executive pens sticking cleanly inside pen holder cup
  const penBodyMat = new THREE.MeshStandardMaterial({
    color: navyColor || '#0F172A',
    roughness: 0.28,
    metalness: 0.45,
  });
  [
    {dx: -0.05, rotZ: 0.18, rotX: 0.1},
    {dx: 0.06, rotZ: -0.14, rotX: -0.12},
  ].forEach((p) => {
    const penGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.022, size * 0.02, size * 0.72, 12), penBodyMat);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(size * 0.014, size * 0.22, size * 0.016), brassMat);
    clip.position.set(0, size * 0.2, size * 0.024);
    penGroup.add(shaft, clip);
    penGroup.position.set(cupX + size * p.dx, baseH + cupH * 0.78, 0);
    penGroup.rotation.set(p.rotX, 0, p.rotZ);
    group.add(penGroup);
  });

  // LED Strip beneath Rectangular K9 Crystal Block (left side)
  const k9X = -size * 0.24;
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(size * 0.72, size * 0.024, size * 0.36),
    new THREE.MeshStandardMaterial({
      color: ledOn ? '#FFF4D6' : '#CBD5E1',
      emissive: new THREE.Color(ledOn ? '#FFD584' : '#000000'),
      emissiveIntensity: ledOn ? 2.4 : 0,
    }),
  );
  ledStrip.position.set(k9X, baseH + size * 0.01, 0);
  group.add(ledStrip);

  // Rectangular K9 Optical Crystal Block + 3D internal Milky Way laser-engraved galaxy
  const lidGroup = new THREE.Group();
  const k9W = size * 0.78;
  const k9H = size * 0.52;
  const k9D = size * 0.44;
  const k9CenterY = baseH + k9H / 2 + size * 0.022;

  const k9Mat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: '#EFF6FF',
        transparent: true,
        opacity: 0.28,
        roughness: 0.04,
        metalness: 0.1,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: '#F8FAFC',
        transparent: true,
        opacity: 0.3,
        roughness: 0.02,
        ior: 1.54,
        reflectivity: 0.95,
        depthWrite: false,
      });

  const k9Block = new THREE.Mesh(new THREE.BoxGeometry(k9W, k9H, k9D), k9Mat);
  k9Block.position.set(k9X, k9CenterY, 0);
  lidGroup.add(k9Block);

  // Internal 3D laser-etched Milky Way nebula + golden galaxy core
  const starGeo = new THREE.SphereGeometry(size * 0.014, 6, 6);
  const starMat = new THREE.MeshStandardMaterial({
    color: '#FFFBEB',
    emissive: new THREE.Color(ledOn ? '#FFD882' : '#94A3B8'),
    emissiveIntensity: ledOn ? 2.1 : 0.3,
  });
  const starCount = 42;
  const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
  const sDummy = new THREE.Object3D();
  for (let i = 0; i < starCount; i++) {
    const spiral = i * 0.42;
    const rad = (i / starCount) * k9W * 0.36;
    sDummy.position.set(
      k9X + Math.cos(spiral) * rad,
      k9CenterY + Math.sin(i * 1.7) * k9H * 0.28,
      Math.sin(spiral) * rad * 0.45,
    );
    const sc = 0.55 + ((i * 13) % 7) * 0.14;
    sDummy.scale.set(sc, sc, sc);
    sDummy.updateMatrix();
    stars.setMatrixAt(i, sDummy.matrix);
  }
  stars.instanceMatrix.needsUpdate = true;
  lidGroup.add(stars);

  const coreOrbit = new THREE.Mesh(
    new THREE.TorusKnotGeometry(size * 0.11, size * 0.014, 48, 8),
    new THREE.MeshStandardMaterial({
      color: '#FFF8E1',
      emissive: new THREE.Color(ledOn ? '#F5B731' : '#94A3B8'),
      emissiveIntensity: ledOn ? 1.8 : 0.2,
    }),
  );
  coreOrbit.position.set(k9X, k9CenterY, 0);
  lidGroup.add(coreOrbit);

  let ledLight: THREE.PointLight | undefined;
  if (ledOn) {
    ledLight = new THREE.PointLight('#FFD782', 3.1, size * 4.5, 1.35);
    ledLight.position.set(k9X, k9CenterY, size * 0.28);
    lidGroup.add(ledLight);
  }

  group.add(lidGroup);
  return {group, lidGroup, ledLight};
}

function buildProductAssemblyForSku(params: {
  size: number;
  isPro: boolean;
  ledOn: boolean;
  sku: string;
  brandName: string;
  dimensions: string;
  navyColor: string;
  walnutTex: THREE.CanvasTexture;
  mossTex: THREE.CanvasTexture;
  plaqueTex: THREE.CanvasTexture;
  isSoftwareGl: boolean;
}): {group: THREE.Group; lidGroup: THREE.Group; ledLight?: THREE.PointLight} {
  const kind = getProductGeometryKind(params.sku);
  if (kind === 'aroma_crystal') return buildAromaCrystalAssembly(params);
  if (kind === 'sandflow_lamp') return buildSandflowLampAssembly(params);
  if (kind === 'crystal_b2b') return buildCrystalB2BAssembly(params);
  return buildLumiCubeAssembly(params);
}

function buildFramedGalleryPanel(params: {
  width: number;
  height: number;
  frameColor: string;
  photoMat: THREE.MeshStandardMaterial;
  isSoftwareGl: boolean;
}): THREE.Group {
  const {width, height, frameColor, photoMat, isSoftwareGl} = params;
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({color: frameColor, roughness: 0.42, metalness: 0.2});
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.06), frameMat);
  frame.castShadow = !isSoftwareGl;
  g.add(frame);

  const matte = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.02, height + 0.02, 0.068),
    new THREE.MeshStandardMaterial({color: '#F8FAFC', roughness: 0.78}),
  );
  g.add(matte);

  const photo = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.06, height - 0.06), photoMat);
  photo.position.z = 0.037;
  g.add(photo);
  return g;
}

export default function Mockup3DViewport({
  activeProduct,
  brandDna,
  onToast,
  selectedPhotoSrc,
  selectedPhotoTitle,
  onClearSelectedPhoto,
  onSelectPhotoSrc,
}: Mockup3DViewportProps) {
  const gasAssetsTick = useGasAssetsReady();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const heroGroupRef = useRef<THREE.Group | null>(null);
  const lidGroupRef = useRef<THREE.Group | null>(null);
  const needsRenderRef = useRef<boolean>(true);
  const rafRef = useRef<number | null>(null);

  const [mode, setMode] = useState<SceneMode>('product');
  const [productVersion, setProductVersion] = useState<ProductVersion>(1);
  const [packagingVariant, setPackagingVariant] = useState<PackagingVariant>('option_a_navy');
  const [backdrop, setBackdrop] = useState<BackdropMode>('lifestyle');
  const [ecomPlatform, setEcomPlatform] = useState<EcomPlatform>('shopee');
  const [ledOrOpen, setLedOrOpen] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('hero');
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);

  const handleSelectProductVersion = useCallback((ver: ProductVersion) => {
    setProductVersion(ver);
    const meta = PRODUCT_VERSIONS.find((v) => v.ver === ver);
    if (meta) {
      setBackdrop(meta.defaultBackdrop);
    }
    onClearSelectedPhoto?.();
  }, [onClearSelectedPhoto]);

  const requestRender = useCallback(() => {
    needsRenderRef.current = true;
  }, []);

  const applyCameraPreset = useCallback(
    (presetKey: CameraPresetKey, targetMode: SceneMode) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;
      const preset = CAMERA_PRESETS[targetMode][presetKey];
      camera.position.set(...preset.pos);
      controls.target.set(...preset.target);
      controls.update();
      setActivePreset(presetKey);
      requestRender();
    },
    [requestRender],
  );

  // Initialize WebGLRenderer, Scene, RoomEnvironment PMREM, Lights & OrbitControls
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglError('Trình duyệt hiện tại không hỗ trợ WebGL để hiển thị Mockup 3D.');
      return;
    }

    setWebglError(null);
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    const rect = container.getBoundingClientRect();
    const initW = Math.max(320, Math.round(rect.width || 800));
    const initH = Math.max(320, Math.round(rect.height || 480));
    renderer.setSize(initW, initH);

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 80);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.35;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.addEventListener('change', () => {
      needsRenderRef.current = true;
    });

    const hemi = new THREE.HemisphereLight('#FFFDF9', '#1E293B', 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E4', 1.85);
    keyLight.position.set(4.8, 7.5, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93C5FD', 0.75);
    rimLight.position.set(-5.5, 4.2, -4.5);
    scene.add(rimLight);

    const heroRoot = new THREE.Group();
    heroGroupRef.current = heroRoot;
    scene.add(heroRoot);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.round(entry.contentRect.width));
        const h = Math.max(240, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        needsRenderRef.current = true;
      }
    });
    resizeObserver.observe(container);

    const tick = () => {
      rafRef.current = requestAnimationFrame(tick);
      if (controls.autoRotate && !isSoftwareGl) {
        controls.update();
        needsRenderRef.current = true;
      } else if (controls.enableDamping) {
        if (controls.update()) {
          needsRenderRef.current = true;
        }
      }
      if (needsRenderRef.current) {
        needsRenderRef.current = false;
        renderer.render(scene, camera);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      resizeObserver.disconnect();
      controls.dispose();
      if (heroGroupRef.current) disposeObject3D(heroGroupRef.current);
      envTarget.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
    };
  }, [isSoftwareGl]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.autoRotate = autoRotate && !isSoftwareGl;
    controls.autoRotateSpeed = 1.4;
    requestRender();
  }, [autoRotate, isSoftwareGl, requestRender]);

  // Rebuild 3D geometry & realistic studio photo textures
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const heroRoot = heroGroupRef.current;
    if (!scene || !renderer || !heroRoot) return;

    let disposed = false;
    const isDisposed = () => disposed;
    const asyncTextures: THREE.Texture[] = [];

    disposeObject3D(heroRoot);
    while (heroRoot.children.length > 0) {
      heroRoot.remove(heroRoot.children[0]);
    }
    lidGroupRef.current = null;

    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const navyColor = brandDna.primaryColor || '#0F172A';
    const brandName = brandDna.brandName || 'THE DAIKY MIX';
    const heroPhotoSrc = pickHeroStudioAsset(
      activeProduct.sku,
      activeProduct.coverImage,
      selectedPhotoSrc,
      productVersion,
    );

    // Atmospheric backdrop color
    const bgHex =
      backdrop === 'night' ? '#0B1120' : backdrop === 'studio' ? '#EDF2F7' : '#E7DFD5';
    scene.background = new THREE.Color(bgHex);

    const walnutTex = makeWalnutTexture(anisotropy);
    const mossTex = makeMossFoliageTexture(anisotropy);
    const oakTex = makeOakFloorTexture(anisotropy);
    const plaqueTex = makePlaqueTexture(
      activeProduct.sku,
      brandName,
      activeProduct.dimensions || '10×10cm',
      anisotropy,
    );
    const shadowTex = makeContactShadowTexture();

    if (backdrop === 'night') {
      const nightGlow = new THREE.PointLight('#FFB76B', 2.2, 10, 1.4);
      nightGlow.position.set(0, 2.2, 1.2);
      heroRoot.add(nightGlow);
    }

    // Ground plane / architectural studio wall
    if (mode !== 'store') {
      const groundMat =
        backdrop === 'studio'
          ? new THREE.MeshStandardMaterial({
              color: '#F8FAFC',
              roughness: 0.78,
              metalness: 0.02,
            })
          : backdrop === 'night'
            ? new THREE.MeshStandardMaterial({
                map: walnutTex,
                color: '#785840',
                roughness: 0.56,
                metalness: 0.05,
              })
            : new THREE.MeshStandardMaterial({
                map: oakTex,
                roughness: 0.62,
                metalness: 0.04,
              });
      const ground = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 0.14, 48), groundMat);
      ground.position.y = -0.07;
      ground.receiveShadow = !isSoftwareGl;
      heroRoot.add(ground);

      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(
          mode === 'packaging' || mode === 'ecommerce' ? 6.4 : 3.6,
          mode === 'packaging' || mode === 'ecommerce' ? 4.6 : 3.2,
        ),
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: backdrop === 'night' ? 0.55 : 0.75,
          depthWrite: false,
        }),
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.002;
      contactShadow.renderOrder = 1;
      heroRoot.add(contactShadow);

      if (backdrop !== 'studio') {
        const wallColor = backdrop === 'night' ? '#131C31' : '#DDD2C5';
        const wallMat = new THREE.MeshStandardMaterial({color: wallColor, roughness: 0.88});
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 7.6, 0.2), wallMat);
        backWall.position.set(0, 3.6, -4.4);
        heroRoot.add(backWall);
      }
    }

    const is12Pro =
      activeProduct.sku.includes('12') || activeProduct.dimensions.includes('12');
    const isDiyKit = activeProduct.sku.includes('DIY');
    const cubeSize = is12Pro ? 1.32 : 1.12;

    if (mode === 'product') {
      const {group: cubeGroup, lidGroup} = buildProductAssemblyForSku({
        size: cubeSize,
        isPro: is12Pro,
        ledOn: ledOrOpen,
        sku: activeProduct.sku,
        brandName,
        dimensions: activeProduct.dimensions,
        navyColor,
        walnutTex,
        mossTex,
        plaqueTex,
        isSoftwareGl,
      });
      heroRoot.add(cubeGroup);
      lidGroupRef.current = lidGroup;

      // Real Studio Photo Display (Version 1, 2, or 3 OR selected bottom asset)
      const photoMat = createRealPhotoMaterial({
        src: heroPhotoSrc,
        fallbackColor: '#1E293B',
        anisotropy,
        roughness: 0.36,
        emissiveIntensity: productVersion === 2 || backdrop === 'night' ? 0.28 : 0.06,
        aspectRatio: productVersion === 3 ? 4 / 3 : 1,
        texturesBag: asyncTextures,
        isDisposed,
        requestRender,
      });

      if (productVersion === 1) {
        // Ver 1: Studio Chủ lực — Thick Acrylic Photo Block + Walnut Pedestal + LumiCube
        const tray = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.16, 0.065, 44),
          new THREE.MeshStandardMaterial({map: walnutTex, roughness: 0.45}),
        );
        tray.position.set(0.45, 0.032, 0.18);
        tray.receiveShadow = !isSoftwareGl;
        heroRoot.add(tray);

        cubeGroup.position.set(0.45, 0.065, 0.18);

        // Acrylic Crystal Photo Stand displaying the crisp real studio photo beside the product
        const acrylicBase = new THREE.Mesh(
          new THREE.BoxGeometry(1.62, 0.08, 0.32),
          new THREE.MeshStandardMaterial({color: navyColor, roughness: 0.35, metalness: 0.2}),
        );
        acrylicBase.position.set(-1.12, 0.04, -0.52);
        acrylicBase.rotation.y = 0.24;
        heroRoot.add(acrylicBase);

        const photoStand = buildFramedGalleryPanel({
          width: 1.56,
          height: 1.56,
          frameColor: '#111827',
          photoMat,
          isSoftwareGl,
        });
        photoStand.position.set(-1.12, 0.9, -0.52);
        photoStand.rotation.y = 0.24;
        heroRoot.add(photoStand);

        // Brass Spec Card next to turntable
        const specCardTex = makeCardTexture(
          activeProduct.sku,
          [brandName, activeProduct.dimensions, 'LED 3000K · Walnut'],
          '#F8FAFC',
          navyColor,
          anisotropy,
        );
        const specCard = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.66, 0.025),
          new THREE.MeshStandardMaterial({map: specCardTex, roughness: 0.52}),
        );
        specCard.position.set(1.58, 0.34, 0.56);
        specCard.rotation.set(-0.22, -0.45, 0);
        specCard.castShadow = !isSoftwareGl;
        heroRoot.add(specCard);
      } else if (productVersion === 2) {
        // Ver 2: Đêm Chill 3000K — Desk Laptop Display showing Real Night Glow Photo + Mug + Notebook
        cubeGroup.position.set(0.68, 0.0, 0.34);
        cubeGroup.rotation.y = -0.22;

        // Warm 3000K rim lamp arc
        const deskLampLight = new THREE.PointLight('#FFB35C', 2.8, 6.5, 1.5);
        deskLampLight.position.set(-0.6, 1.9, 0.9);
        heroRoot.add(deskLampLight);

        // Minimal Desk Monitor / Display Frame tilted back slightly showing Real Night Photo
        const monitorFoot = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.05, 0.48),
          new THREE.MeshStandardMaterial({color: '#1E293B', metalness: 0.72, roughness: 0.26}),
        );
        monitorFoot.position.set(-0.98, 0.025, -0.46);
        monitorFoot.rotation.y = 0.28;
        heroRoot.add(monitorFoot);

        const monitorNeck = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.55, 0.08),
          new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.72, roughness: 0.28}),
        );
        monitorNeck.position.set(-1.02, 0.3, -0.54);
        monitorNeck.rotation.y = 0.28;
        heroRoot.add(monitorNeck);

        const monitorDisplay = buildFramedGalleryPanel({
          width: 1.72,
          height: 1.48,
          frameColor: '#0F172A',
          photoMat,
          isSoftwareGl,
        });
        monitorDisplay.position.set(-0.95, 1.08, -0.42);
        monitorDisplay.rotation.set(-0.08, 0.28, 0);
        heroRoot.add(monitorDisplay);

        // Ceramic mug + coaster + navy journal
        const mugMat = new THREE.MeshStandardMaterial({color: '#F5EFE6', roughness: 0.32});
        const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.36, 24), mugMat);
        mug.position.set(1.62, 0.18, 0.42);
        mug.castShadow = !isSoftwareGl;
        heroRoot.add(mug);

        const notebook = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.05, 0.94),
          new THREE.MeshStandardMaterial({color: navyColor, roughness: 0.54}),
        );
        notebook.position.set(-1.12, 0.025, 0.78);
        notebook.rotation.y = 0.18;
        heroRoot.add(notebook);
      } else {
        // Ver 3: Cận Gỗ & DIY Lookbook — Studio Easel with Real 4:3 Close-up/DIY Photo + Exploded Lid + DIY Jars
        cubeGroup.position.set(-0.52, 0.0, 0.24);
        if (ledOrOpen) {
          lidGroup.position.y += 0.22; // Slightly floated exploded preview of walnut LED lid
        }

        // Real 4:3 Studio Lookbook Easel
        const easelFrame = buildFramedGalleryPanel({
          width: 2.0,
          height: 1.5,
          frameColor: '#3E2723',
          photoMat,
          isSoftwareGl,
        });
        easelFrame.position.set(-0.95, 1.15, -1.15);
        easelFrame.rotation.set(-0.1, 0.22, 0);
        heroRoot.add(easelFrame);

        const easelLegL = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.035, 1.75, 10),
          new THREE.MeshStandardMaterial({map: walnutTex, roughness: 0.55}),
        );
        easelLegL.position.set(-1.5, 0.75, -1.3);
        easelLegL.rotation.set(0.18, 0, -0.1);
        heroRoot.add(easelLegL);

        const easelLegR = easelLegL.clone();
        easelLegR.position.set(-0.4, 0.75, -1.05);
        easelLegR.rotation.set(0.18, 0, 0.1);
        heroRoot.add(easelLegR);

        // Craft Mat & DIY Tools / Component Jars on right
        const matBoard = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.04, 1.38),
          new THREE.MeshStandardMaterial({color: navyColor, roughness: 0.58}),
        );
        matBoard.position.set(1.02, 0.02, 0.22);
        matBoard.receiveShadow = !isSoftwareGl;
        heroRoot.add(matBoard);

        const mossJar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.19, 0.36, 20),
          new THREE.MeshStandardMaterial({map: mossTex, color: '#8CC45B', roughness: 0.9}),
        );
        mossJar.position.set(0.82, 0.22, -0.12);
        mossJar.castShadow = !isSoftwareGl;
        heroRoot.add(mossJar);

        const stoneJar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.28, 20),
          new THREE.MeshStandardMaterial({color: '#94A3B8', roughness: 0.52}),
        );
        stoneJar.position.set(1.25, 0.18, -0.1);
        stoneJar.castShadow = !isSoftwareGl;
        heroRoot.add(stoneJar);

        const steelMat = new THREE.MeshStandardMaterial({
          color: '#CBD5E1',
          metalness: 0.88,
          roughness: 0.22,
        });
        const tweezer = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.74), steelMat);
        tweezer.position.set(1.06, 0.055, 0.45);
        tweezer.rotation.y = 0.28;
        heroRoot.add(tweezer);

        const glueBottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.25, 16),
          new THREE.MeshStandardMaterial({color: '#F8FAFC', roughness: 0.35}),
        );
        glueBottle.position.set(0.76, 0.165, 0.46);
        heroRoot.add(glueBottle);
      }

      if (isDiyKit && productVersion !== 3) {
        const tweezer = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.018, 0.66),
          new THREE.MeshStandardMaterial({color: '#CBD5E1', metalness: 0.88, roughness: 0.22}),
        );
        tweezer.position.set(1.38, 0.015, 0.65);
        tweezer.rotation.y = 0.45;
        heroRoot.add(tweezer);
      }
    } else if (mode === 'packaging') {
      const isKraftB = packagingVariant === 'option_b_kraft';
      const navyBoxTex = makeNavyBrandTexture(
        brandName,
        isKraftB ? `${activeProduct.sku} · OPTION B KRAFT` : `${activeProduct.sku} · OPTION A NAVY`,
        isKraftB ? '#B98E5C' : navyColor,
        anisotropy,
      );
      const boxMat = new THREE.MeshStandardMaterial({
        map: navyBoxTex,
        roughness: isKraftB ? 0.82 : 0.46,
        metalness: isKraftB ? 0.02 : 0.1,
      });
      const boxShellMat = new THREE.MeshStandardMaterial({
        color: isKraftB ? '#C69C6D' : navyColor,
        roughness: isKraftB ? 0.84 : 0.48,
        metalness: isKraftB ? 0.02 : 0.08,
      });
      const trayInsertMat = new THREE.MeshStandardMaterial({
        color: isKraftB ? '#9A7248' : '#1E293B',
        roughness: 0.92,
        metalness: 0.02,
      });

      const baseBoxW = 2.05;
      const baseBoxD = 1.65;
      const baseBoxH = 0.85;
      const boxBase = new THREE.Mesh(new THREE.BoxGeometry(baseBoxW, baseBoxH, baseBoxD), boxShellMat);
      boxBase.position.set(-0.45, baseBoxH / 2, 0.22);
      boxBase.castShadow = !isSoftwareGl;
      boxBase.receiveShadow = !isSoftwareGl;
      heroRoot.add(boxBase);

      if (isKraftB) {
        // Transparent front mica display window + Navy satin ribbon band for Option B
        const windowCut = new THREE.Mesh(
          new THREE.PlaneGeometry(baseBoxW * 0.68, baseBoxH * 0.64),
          new THREE.MeshStandardMaterial({
            color: '#E2E8F0',
            transparent: true,
            opacity: 0.34,
            roughness: 0.08,
          }),
        );
        windowCut.position.set(-0.45, baseBoxH * 0.5, 0.22 + baseBoxD / 2 + 0.008);
        heroRoot.add(windowCut);

        const navyBand = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, baseBoxH + 0.03, baseBoxD + 0.03),
          new THREE.MeshStandardMaterial({color: navyColor, roughness: 0.42}),
        );
        navyBand.position.set(-0.45, baseBoxH / 2, 0.22);
        heroRoot.add(navyBand);
      } else {
        const boxFrontPlate = new THREE.Mesh(
          new THREE.PlaneGeometry(baseBoxW * 0.92, baseBoxH * 0.72),
          boxMat,
        );
        boxFrontPlate.position.set(-0.45, baseBoxH * 0.48, 0.22 + baseBoxD / 2 + 0.005);
        heroRoot.add(boxFrontPlate);
      }

      const foam = new THREE.Mesh(
        new THREE.BoxGeometry(baseBoxW * 0.9, 0.14, baseBoxD * 0.88),
        trayInsertMat,
      );
      foam.position.set(-0.45, baseBoxH + 0.04, 0.22);
      heroRoot.add(foam);

      const {group: packedProduct} = buildProductAssemblyForSku({
        size: 0.82,
        isPro: is12Pro,
        ledOn: true,
        sku: activeProduct.sku,
        brandName,
        dimensions: activeProduct.dimensions,
        navyColor,
        walnutTex,
        mossTex,
        plaqueTex,
        isSoftwareGl,
      });
      packedProduct.position.set(-0.64, baseBoxH + 0.09, 0.22);
      heroRoot.add(packedProduct);

      const cableCoil = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.032, 10, 24),
        new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.5}),
      );
      cableCoil.rotation.x = Math.PI / 2;
      cableCoil.position.set(0.2, baseBoxH + 0.13, 0.22);
      heroRoot.add(cableCoil);

      const lidBox = new THREE.Mesh(
        new THREE.BoxGeometry(baseBoxW + 0.08, 0.28, baseBoxD + 0.08),
        [boxShellMat, boxShellMat, boxMat, boxShellMat, boxMat, boxShellMat],
      );
      lidBox.castShadow = !isSoftwareGl;
      if (ledOrOpen) {
        lidBox.position.set(-2.02, 0.85, -0.42);
        lidBox.rotation.set(0.32, 0.35, 1.25);
      } else {
        lidBox.position.set(-0.45, baseBoxH + 1.05, 0.22);
      }
      heroRoot.add(lidBox);

      // Cream Gift Tote Bag with Navy Woven Handles
      const bagCanvas = document.createElement('canvas');
      bagCanvas.width = 512;
      bagCanvas.height = 512;
      const bctx = bagCanvas.getContext('2d');
      if (bctx) {
        bctx.fillStyle = '#F5F0E6';
        bctx.fillRect(0, 0, 512, 512);
        bctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
        bctx.lineWidth = 4;
        bctx.strokeRect(36, 36, 440, 440);
        bctx.textAlign = 'center';
        bctx.fillStyle = navyColor;
        bctx.font = '700 44px Georgia, serif';
        bctx.fillText(brandName.toUpperCase(), 256, 230);
        bctx.font = '600 20px "Segoe UI", sans-serif';
        bctx.fillText(`${activeProduct.sku} · GIFT STUDIO`, 256, 286);
      }
      const creamBagTex = new THREE.CanvasTexture(bagCanvas);
      creamBagTex.colorSpace = THREE.SRGBColorSpace;
      creamBagTex.anisotropy = anisotropy;

      const creamSideMat = new THREE.MeshStandardMaterial({color: '#F5F0E6', roughness: 0.78});
      const creamFrontMat = new THREE.MeshStandardMaterial({map: creamBagTex, roughness: 0.76});
      const giftBag = new THREE.Mesh(
        new THREE.BoxGeometry(1.34, 1.78, 0.66),
        [creamSideMat, creamSideMat, creamSideMat, creamSideMat, creamFrontMat, creamFrontMat],
      );
      giftBag.position.set(1.25, 0.89, -0.22);
      giftBag.rotation.y = -0.32;
      giftBag.castShadow = !isSoftwareGl;
      giftBag.receiveShadow = !isSoftwareGl;
      heroRoot.add(giftBag);

      const ribbonMat = new THREE.MeshStandardMaterial({color: navyColor, roughness: 0.65});
      [-0.2, 0.2].forEach((offsetZ) => {
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 10, 24, Math.PI), ribbonMat);
        handle.position.set(1.25 + Math.sin(-0.32) * offsetZ, 1.78, -0.22 + Math.cos(-0.32) * offsetZ);
        handle.rotation.y = -0.32;
        heroRoot.add(handle);
      });

      // 5-Layer Fragile Shipping Carton Box at back right
      const cartonTex = makeShippingCartonTexture(activeProduct.sku, anisotropy);
      const cartonKraftMat = new THREE.MeshStandardMaterial({color: '#C69C6D', roughness: 0.85});
      const cartonLabelMat = new THREE.MeshStandardMaterial({map: cartonTex, roughness: 0.82});
      const cartonBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 1.12, 1.18),
        [cartonKraftMat, cartonKraftMat, cartonKraftMat, cartonKraftMat, cartonLabelMat, cartonKraftMat],
      );
      cartonBox.position.set(2.45, 0.56, -1.25);
      cartonBox.rotation.y = -0.52;
      cartonBox.castShadow = !isSoftwareGl;
      cartonBox.receiveShadow = !isSoftwareGl;
      heroRoot.add(cartonBox);

      // Framed real SKU EPE CNC or Kraft Window Lookbook Print at rear left
      const pkgLookbookMat = createRealPhotoMaterial({
        src: getPackagingLookbookAsset(activeProduct.sku, packagingVariant),
        fallbackColor: '#0F172A',
        anisotropy,
        roughness: 0.45,
        texturesBag: asyncTextures,
        isDisposed,
        requestRender,
      });
      const pkgPoster = buildFramedGalleryPanel({
        width: 2.0,
        height: 1.5,
        frameColor: '#1E293B',
        photoMat: pkgLookbookMat,
        isSoftwareGl,
      });
      pkgPoster.position.set(-0.25, 1.85, -1.85);
      heroRoot.add(pkgPoster);

      // Greeting Card ("FOR YOU") & Care Card
      const forYouTex = makeCardTexture(
        'FOR YOU',
        ['Cảm ơn bạn đã chọn', brandName, 'Quà tặng ánh sáng chữa lành'],
        '#FFFFFF',
        navyColor,
        anisotropy,
      );
      const careCardTex = makeCardTexture(
        'HƯỚNG DẪN',
        ['Rêu bảo tồn không cần tưới', 'Sạc USB-C 5V an toàn', 'Bảo hành vỡ 1 đổi 1'],
        navyColor,
        '#F8FAFC',
        anisotropy,
      );

      const card1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.78, 0.02),
        new THREE.MeshStandardMaterial({map: forYouTex, roughness: 0.6}),
      );
      card1.position.set(0.95, 0.36, 0.86);
      card1.rotation.set(-0.26, -0.18, 0);
      card1.castShadow = !isSoftwareGl;
      heroRoot.add(card1);

      const card2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.78, 0.02),
        new THREE.MeshStandardMaterial({map: careCardTex, roughness: 0.6}),
      );
      card2.position.set(1.5, 0.36, 0.76);
      card2.rotation.set(-0.24, -0.34, 0.04);
      card2.castShadow = !isSoftwareGl;
      heroRoot.add(card2);
    } else if (mode === 'store') {
      // STORE 3D: Flagship Retail Interior + Real THE DAIKY MIX Lookbook Posters
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(10.5, 0.16, 8.2),
        new THREE.MeshStandardMaterial({map: oakTex, roughness: 0.58}),
      );
      floor.position.y = -0.08;
      floor.receiveShadow = !isSoftwareGl;
      heroRoot.add(floor);

      const backWallMat = new THREE.MeshStandardMaterial({
        color: backdrop === 'night' ? '#1E293B' : backdrop === 'studio' ? '#F8FAFC' : '#F3ECE1',
        roughness: 0.85,
      });
      const navyAccentMat = new THREE.MeshStandardMaterial({
        color: navyColor,
        roughness: 0.45,
        metalness: 0.12,
      });

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 0.22), backWallMat);
      backWall.position.set(0, 2.1, -3.9);
      backWall.receiveShadow = !isSoftwareGl;
      heroRoot.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 8.2), backWallMat);
      leftWall.position.set(-5.14, 2.1, 0);
      leftWall.receiveShadow = !isSoftwareGl;
      heroRoot.add(leftWall);

      const fasciaBeam = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.88, 0.36), navyAccentMat);
      fasciaBeam.position.set(0, 3.75, 3.85);
      fasciaBeam.castShadow = !isSoftwareGl;
      heroRoot.add(fasciaBeam);

      [-4.95, 4.95].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.42), navyAccentMat);
        pillar.position.set(px, 1.8, 3.85);
        pillar.castShadow = !isSoftwareGl;
        heroRoot.add(pillar);
      });

      const storeSignTex = makeNavyBrandTexture(
        brandName,
        'LUMICUBE MOSS STUDIO · FLAGSHIP',
        navyColor,
        anisotropy,
        1024,
        256,
      );
      const signFront = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 0.72),
        new THREE.MeshStandardMaterial({
          map: storeSignTex,
          emissive: new THREE.Color('#1E293B'),
          emissiveIntensity: ledOrOpen ? 0.55 : 0.1,
          roughness: 0.3,
        }),
      );
      signFront.position.set(0, 3.76, 4.04);
      heroRoot.add(signFront);

      const backLogoBoard = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.05, 0.08),
        new THREE.MeshStandardMaterial({map: storeSignTex, roughness: 0.32}),
      );
      backLogoBoard.position.set(-0.6, 2.95, -3.75);
      heroRoot.add(backLogoBoard);

      // 4 Real Studio Photography Posters mounted inside Flagship Boutique
      const galleryConfigs: Array<{
        src: string;
        w: number;
        h: number;
        pos: [number, number, number];
        rotY: number;
      }> = [
        {
          src: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
          w: 1.45,
          h: 1.45,
          pos: [2.7, 2.55, -3.74],
          rotY: 0,
        },
        {
          src: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
          w: 1.65,
          h: 1.25,
          pos: [4.35, 2.55, -3.74],
          rotY: 0,
        },
        {
          src: '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
          w: 1.35,
          h: 1.35,
          pos: [-4.96, 2.15, -1.8],
          rotY: Math.PI / 2,
        },
        {
          src: '/src/assets/images/daiky_unboxing_hero_1795877876686.jpg',
          w: 1.5,
          h: 1.15,
          pos: [-4.96, 2.15, -0.1],
          rotY: Math.PI / 2,
        },
      ];

      galleryConfigs.forEach((cfg) => {
        const pMat = createRealPhotoMaterial({
          src: cfg.src,
          fallbackColor: '#1E293B',
          anisotropy,
          roughness: 0.42,
          emissiveIntensity: ledOrOpen ? 0.12 : 0,
          texturesBag: asyncTextures,
          isDisposed,
          requestRender,
        });
        const panel = buildFramedGalleryPanel({
          width: cfg.w,
          height: cfg.h,
          frameColor: '#111827',
          photoMat: pMat,
          isSoftwareGl,
        });
        panel.position.set(...cfg.pos);
        panel.rotation.y = cfg.rotY;
        heroRoot.add(panel);
      });

      const walnutShelfMat = new THREE.MeshStandardMaterial({map: walnutTex, roughness: 0.5});
      const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.55), navyAccentMat);
      shelfFrame.position.set(-2.9, 1.1, -3.52);
      heroRoot.add(shelfFrame);

      [0.75, 1.38, 2.0].forEach((sy, rIdx) => {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.07, 0.52), walnutShelfMat);
        plank.position.set(-2.9, sy, -3.45);
        heroRoot.add(plank);

        for (let c = 0; c < 4; c++) {
          const cx = -4.05 + c * 0.78;
          if ((rIdx + c) % 2 === 0) {
            const miniCube = new THREE.Mesh(
              new THREE.BoxGeometry(0.32, 0.34, 0.32),
              new THREE.MeshStandardMaterial({
                color: '#5B8C38',
                emissive: new THREE.Color(ledOrOpen ? '#FFE2A8' : '#000000'),
                emissiveIntensity: ledOrOpen ? 0.55 : 0,
                roughness: 0.25,
              }),
            );
            miniCube.position.set(cx, sy + 0.2, -3.42);
            heroRoot.add(miniCube);
          } else {
            const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.34), navyAccentMat);
            giftBox.position.set(cx, sy + 0.15, -3.42);
            heroRoot.add(giftBox);
          }
        }
      });

      const displayTableBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.82, 1.35), navyAccentMat);
      displayTableBase.position.set(-1.3, 0.41, 0.45);
      displayTableBase.castShadow = !isSoftwareGl;
      displayTableBase.receiveShadow = !isSoftwareGl;
      heroRoot.add(displayTableBase);

      const displayTableTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.48), walnutShelfMat);
      displayTableTop.position.set(-1.3, 0.86, 0.45);
      displayTableTop.castShadow = !isSoftwareGl;
      heroRoot.add(displayTableTop);

      const {group: centerCube} = buildProductAssemblyForSku({
        size: 0.58,
        isPro: is12Pro,
        ledOn: ledOrOpen,
        sku: activeProduct.sku,
        brandName,
        dimensions: activeProduct.dimensions,
        navyColor,
        walnutTex,
        mossTex,
        plaqueTex,
        isSoftwareGl,
      });
      centerCube.position.set(-1.3, 0.9, 0.45);
      heroRoot.add(centerCube);

      const archBack = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 2.8, 2.2),
        new THREE.MeshStandardMaterial({color: '#E9DFD3', roughness: 0.8}),
      );
      archBack.position.set(-4.95, 1.4, 1.6);
      heroRoot.add(archBack);

      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.045, 12, 36),
        new THREE.MeshStandardMaterial({
          color: '#FFF4D6',
          emissive: new THREE.Color(ledOrOpen ? '#FFC978' : '#000000'),
          emissiveIntensity: ledOrOpen ? 1.3 : 0,
        }),
      );
      haloRing.rotation.y = Math.PI / 2;
      haloRing.position.set(-4.84, 1.85, 1.6);
      heroRoot.add(haloRing);

      const checkInBench = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 1.6), walnutShelfMat);
      checkInBench.position.set(-4.52, 0.225, 1.6);
      checkInBench.castShadow = !isSoftwareGl;
      heroRoot.add(checkInBench);

      const counterBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.02, 0.95), navyAccentMat);
      counterBody.position.set(2.35, 0.51, -1.5);
      counterBody.castShadow = !isSoftwareGl;
      counterBody.receiveShadow = !isSoftwareGl;
      heroRoot.add(counterBody);

      const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.08, 1.05), walnutShelfMat);
      counterTop.position.set(2.35, 1.06, -1.5);
      heroRoot.add(counterTop);

      const posScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.38, 0.05),
        new THREE.MeshStandardMaterial({
          color: '#0F172A',
          emissive: new THREE.Color('#38BDF8'),
          emissiveIntensity: 0.25,
        }),
      );
      posScreen.position.set(1.55, 1.36, -1.5);
      heroRoot.add(posScreen);

      const laserUnit = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.48, 0.54),
        new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.45, roughness: 0.38}),
      );
      laserUnit.position.set(3.1, 1.34, -1.5);
      heroRoot.add(laserUnit);

      if (ledOrOpen) {
        const shopLight = new THREE.PointLight('#FFD79B', 3.4, 12, 1.4);
        shopLight.position.set(-0.5, 3.2, 0.2);
        heroRoot.add(shopLight);
      }
    } else {
      // E-COMMERCE 3D: Shopee / TikTok / 1688 / Amazon Desktop Web Storefront + Mobile App + Stage + Softbox Studio
      const navyPlainMat = new THREE.MeshStandardMaterial({
        color: navyColor,
        roughness: 0.42,
        metalness: 0.14,
      });
      const walnutMat = new THREE.MeshStandardMaterial({map: walnutTex, roughness: 0.48});

      // 1. Central Walnut & Navy Turntable Stage (right side)
      const stageBase = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.75, 0.18, 48), navyPlainMat);
      stageBase.position.set(1.38, 0.09, 0.25);
      stageBase.castShadow = !isSoftwareGl;
      stageBase.receiveShadow = !isSoftwareGl;
      heroRoot.add(stageBase);

      const stageTop = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.56, 0.05, 48), walnutMat);
      stageTop.position.set(1.38, 0.2, 0.25);
      stageTop.receiveShadow = !isSoftwareGl;
      heroRoot.add(stageTop);

      // Hero SKU Assembly on turntable
      const {group: ecomCube} = buildProductAssemblyForSku({
        size: cubeSize * 0.82,
        isPro: is12Pro,
        ledOn: ledOrOpen,
        sku: activeProduct.sku,
        brandName,
        dimensions: activeProduct.dimensions,
        navyColor,
        walnutTex,
        mossTex,
        plaqueTex,
        isSoftwareGl,
      });
      ecomCube.position.set(1.08, 0.225, 0.48);
      ecomCube.rotation.y = -0.25;
      heroRoot.add(ecomCube);

      // Navy Gift Box next to product on stage
      const boxLogoTex = makeNavyBrandTexture(
        brandName,
        `${activeProduct.sku} · ${ECOM_PLATFORM_META[ecomPlatform].short.toUpperCase()}`,
        navyColor,
        anisotropy,
      );
      const boxFaceMat = new THREE.MeshStandardMaterial({map: boxLogoTex, roughness: 0.44});
      const stageGiftBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.58, 0.82),
        [navyPlainMat, navyPlainMat, boxFaceMat, navyPlainMat, boxFaceMat, navyPlainMat],
      );
      stageGiftBox.position.set(2.12, 0.51, 0.02);
      stageGiftBox.rotation.y = -0.45;
      stageGiftBox.castShadow = !isSoftwareGl;
      heroRoot.add(stageGiftBox);

      // Cream Tote Bag behind box on stage
      const bagMat = new THREE.MeshStandardMaterial({color: '#F5F0E6', roughness: 0.74});
      const stageBag = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.34), bagMat);
      stageBag.position.set(1.62, 0.72, -0.68);
      stageBag.rotation.y = -0.22;
      stageBag.castShadow = !isSoftwareGl;
      heroRoot.add(stageBag);

      // 2. 3D Desktop Web Storefront Monitor (16:9) for Shopee / TikTok / 1688 / Amazon
      const desktopTex = makeEcommerceDesktopTexture({
        platform: ecomPlatform,
        brandName,
        product: activeProduct,
        photoSrc: heroPhotoSrc,
        secondaryPhotoSrc: getPackagingLookbookAsset(activeProduct.sku, packagingVariant),
        anisotropy,
        isDisposed,
        onAsyncUpdate: requestRender,
      });
      asyncTextures.push(desktopTex);

      const monitorStandBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.045, 0.65),
        new THREE.MeshStandardMaterial({color: '#334155', metalness: 0.65, roughness: 0.25}),
      );
      monitorStandBase.position.set(-1.35, 0.022, -0.28);
      heroRoot.add(monitorStandBase);

      const monitorColumn = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.68, 0.08),
        new THREE.MeshStandardMaterial({color: '#475569', metalness: 0.65, roughness: 0.28}),
      );
      monitorColumn.position.set(-1.35, 0.36, -0.35);
      heroRoot.add(monitorColumn);

      const monitorGroup = new THREE.Group();
      const monitorBezel = new THREE.Mesh(
        new THREE.BoxGeometry(2.74, 1.62, 0.08),
        new THREE.MeshStandardMaterial({color: '#0F172A', metalness: 0.55, roughness: 0.28}),
      );
      monitorBezel.castShadow = !isSoftwareGl;
      monitorGroup.add(monitorBezel);

      const desktopScreenPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 1.46),
        new THREE.MeshStandardMaterial({
          map: desktopTex,
          emissive: new THREE.Color('#FFFFFF'),
          emissiveMap: desktopTex,
          emissiveIntensity: ledOrOpen ? 0.36 : 0.14,
          roughness: 0.2,
        }),
      );
      desktopScreenPlane.position.z = 0.043;
      monitorGroup.add(desktopScreenPlane);
      monitorGroup.position.set(-1.35, 1.24, -0.22);
      monitorGroup.rotation.set(-0.04, 0.22, 0);
      heroRoot.add(monitorGroup);

      // 3. Mobile App Flagship Smartphone Stand beside Desktop Monitor
      const screenTex = makeEcommerceScreenTexture({
        platform: ecomPlatform,
        brandName,
        product: activeProduct,
        photoSrc: heroPhotoSrc,
        anisotropy,
        isDisposed,
        onAsyncUpdate: requestRender,
      });
      asyncTextures.push(screenTex);

      const phoneStandBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.44, 0.055, 28),
        new THREE.MeshStandardMaterial({color: '#1E293B', metalness: 0.5, roughness: 0.3}),
      );
      phoneStandBase.position.set(-0.22, 0.028, 0.85);
      heroRoot.add(phoneStandBase);

      const phoneGroup = new THREE.Group();
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 1.64, 0.068),
        new THREE.MeshStandardMaterial({color: '#0F172A', metalness: 0.6, roughness: 0.25}),
      );
      chassis.castShadow = !isSoftwareGl;
      phoneGroup.add(chassis);

      const screenPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 1.52),
        new THREE.MeshStandardMaterial({
          map: screenTex,
          emissive: new THREE.Color('#FFFFFF'),
          emissiveMap: screenTex,
          emissiveIntensity: ledOrOpen ? 0.4 : 0.14,
          roughness: 0.22,
        }),
      );
      screenPlane.position.z = 0.037;
      phoneGroup.add(screenPlane);

      phoneGroup.position.set(-0.22, 0.92, 0.85);
      phoneGroup.rotation.set(-0.14, 0.14, 0);
      heroRoot.add(phoneGroup);

      // 4. Large Studio Lookbook Backdrop behind stage
      const rearPhotoMat = createRealPhotoMaterial({
        src: '/src/assets/images/daiky_gift_lineup_1795877878642.jpg',
        fallbackColor: navyColor,
        anisotropy,
        roughness: 0.45,
        emissiveIntensity: ledOrOpen ? 0.14 : 0.02,
        aspectRatio: 4 / 3,
        texturesBag: asyncTextures,
        isDisposed,
        requestRender,
      });
      const rearBanner = buildFramedGalleryPanel({
        width: 3.1,
        height: 2.15,
        frameColor: '#0F172A',
        photoMat: rearPhotoMat,
        isSoftwareGl,
      });
      rearBanner.position.set(0.4, 1.85, -2.25);
      heroRoot.add(rearBanner);

      // 5. Dual Physical 3D Studio Softboxes + Livestream Ring Light on Tripods
      const metalStandMat = new THREE.MeshStandardMaterial({
        color: '#334155',
        metalness: 0.75,
        roughness: 0.32,
      });
      const diffuserMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: new THREE.Color(ledOrOpen ? '#FFF7E8' : '#334155'),
        emissiveIntensity: ledOrOpen ? 1.5 : 0.05,
        roughness: 0.35,
      });

      [
        {x: -3.15, z: -1.1, rotY: 0.58},
        {x: 3.4, z: -1.0, rotY: -0.62},
      ].forEach((sb) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.35, 12), metalStandMat);
        pole.position.set(sb.x, 1.175, sb.z);
        heroRoot.add(pole);

        const sbGroup = new THREE.Group();
        const hood = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.25, 0.42),
          new THREE.MeshStandardMaterial({color: '#0F172A', roughness: 0.65}),
        );
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.18), diffuserMat);
        face.position.z = 0.215;
        sbGroup.add(hood, face);
        sbGroup.position.set(sb.x, 2.15, sb.z);
        sbGroup.rotation.set(0.24, sb.rotY, 0);
        heroRoot.add(sbGroup);
      });

      const ringPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 2.05, 12), metalStandMat);
      ringPole.position.set(-2.35, 1.025, 0.4);
      heroRoot.add(ringPole);

      const ringLightMesh = new THREE.Mesh(
        new THREE.TorusGeometry(0.44, 0.035, 12, 36),
        diffuserMat,
      );
      ringLightMesh.position.set(-2.35, 2.15, 0.43);
      ringLightMesh.rotation.set(0.18, 0.52, 0);
      heroRoot.add(ringLightMesh);

      if (ledOrOpen) {
        const ecomStudioLight = new THREE.PointLight('#FFF2DA', 2.8, 11, 1.4);
        ecomStudioLight.position.set(0.2, 2.8, 1.6);
        heroRoot.add(ecomStudioLight);
      }
    }

    const preset = CAMERA_PRESETS[mode][activePreset];
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(...preset.pos);
      controlsRef.current.target.set(...preset.target);
      controlsRef.current.update();
    }

    requestRender();

    return () => {
      disposed = true;
      walnutTex.dispose();
      mossTex.dispose();
      oakTex.dispose();
      plaqueTex.dispose();
      shadowTex.dispose();
      asyncTextures.forEach((t) => t.dispose());
    };
  }, [
    activeProduct.id,
    activeProduct.sku,
    activeProduct.name,
    activeProduct.dimensions,
    activeProduct.sellingPrice,
    activeProduct.costPrice,
    activeProduct.coverImage,
    brandDna.brandName,
    brandDna.primaryColor,
    mode,
    productVersion,
    packagingVariant,
    selectedPhotoSrc,
    backdrop,
    ecomPlatform,
    ledOrOpen,
    isSoftwareGl,
    gasAssetsTick,
    requestRender,
  ]);

  const handleModeChange = (nextMode: SceneMode) => {
    setMode(nextMode);
    setActivePreset('hero');
    window.setTimeout(() => applyCameraPreset('hero', nextMode), 20);
  };

  const handleExportSnapshot = (format: 'png' | 'jpeg') => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) {
      onToast('Khung 3D chưa sẵn sàng để xuất ảnh.');
      return;
    }
    try {
      renderer.render(scene, camera);
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const dataUrl = renderer.domElement.toDataURL(mime, 0.95);
      const a = document.createElement('a');
      a.href = dataUrl;
      const suffix =
        mode === 'product'
          ? `v${productVersion}`
          : mode === 'ecommerce'
            ? ecomPlatform
            : mode;
      a.download = `THE_DAIKY_MIX_Mockup3D_${mode}_${suffix}_${activeProduct.sku}.${format === 'png' ? 'png' : 'jpg'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onToast(`Đã xuất ảnh Mockup 3D (${format.toUpperCase()}) cho ${activeProduct.sku}.`);
    } catch {
      onToast('Không thể chụp ảnh Mockup 3D trên trình duyệt này.');
    }
  };

  const toggleLabel =
    mode === 'product'
      ? ledOrOpen
        ? 'Đèn LED 3000K: Bật'
        : 'Đèn LED 3000K: Tắt'
      : mode === 'packaging'
        ? ledOrOpen
          ? 'Nắp hộp: Mở bày'
          : 'Nắp hộp: Đóng kín'
        : mode === 'ecommerce'
          ? ledOrOpen
            ? 'Softbox & Ring: Bật'
            : 'Softbox & Ring: Tắt'
          : ledOrOpen
            ? 'Đèn Showroom: Bật'
            : 'Đèn Showroom: Tắt';

  const activePhotoForChip = pickHeroStudioAsset(
    activeProduct.sku,
    activeProduct.coverImage,
    selectedPhotoSrc,
    productVersion,
  );

  return (
    <section id="mockup-3d-section" className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden">
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Mockup Studio 3D — {activeProduct.sku} ({activeProduct.name})
          </h2>
          <p className="text-xs text-[#0F172A]/65 mt-0.5">
            3 Version ảnh sản phẩm thực tế, Bao bì Giftset, Cửa hàng 3D & Giao diện Sàn TMĐT (Shopee · TikTok · 1688 · Amazon).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleExportSnapshot('png')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F172A]/25 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Xuất ảnh 3D (.png)</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportSnapshot('jpeg')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Xuất ảnh 3D (.jpg)</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Bar */}
      <div className="px-5 py-2.5 bg-[#0F172A]/[0.03] border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((item) => {
            const Icon = item.icon;
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleModeChange(item.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F172A] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#0F172A]/75 border border-[#0F172A]/15 hover:border-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-[11px] font-medium text-[#0F172A]/65 tabular-nums">
          SKU đang mô phỏng: <strong className="text-[#0F172A]">{activeProduct.sku}</strong> ·{' '}
          {activeProduct.dimensions} · {activeProduct.sellingPrice.toLocaleString('vi-VN')}đ
        </div>
      </div>

      {/* Sub-bar: Version / Packaging Option / Platform Selector + Real Photo Picker */}
      {(mode === 'product' || mode === 'packaging' || mode === 'ecommerce') && (
        <div className="px-5 py-2.5 bg-[#FFFFFF] border-b border-[#0F172A]/10 flex flex-wrap items-center justify-between gap-3">
          {mode === 'product' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F172A]/70 mr-1">
                <Layers className="w-3.5 h-3.5" />
                Phiên bản Mockup:
              </span>
              {PRODUCT_VERSIONS.map((v) => {
                const active = productVersion === v.ver;
                return (
                  <button
                    key={v.ver}
                    type="button"
                    onClick={() => handleSelectProductVersion(v.ver)}
                    title={v.desc}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/18 hover:border-[#0F172A]'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          ) : mode === 'packaging' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F172A]/70 mr-1">
                <Package className="w-3.5 h-3.5" />
                Quy cách Bao bì 3D:
              </span>
              {[
                {
                  key: 'option_a_navy' as PackagingVariant,
                  label: 'Option A · Hộp Cứng Navy + EPE CNC',
                },
                {
                  key: 'option_b_kraft' as PackagingVariant,
                  label: 'Option B · Kraft Cửa Sổ + Nơ Navy',
                },
              ].map((opt) => {
                const active = packagingVariant === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPackagingVariant(opt.key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/18 hover:border-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F172A]/70 mr-1">
                <ShoppingBag className="w-3.5 h-3.5" />
                Chọn Sàn TMĐT 3D:
              </span>
              {(['shopee', 'tiktok', '1688', 'amazon'] as EcomPlatform[]).map((pKey) => {
                const pMeta = ECOM_PLATFORM_META[pKey];
                const active = ecomPlatform === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => setEcomPlatform(pKey)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/18 hover:border-[#0F172A]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full inline-block"
                      style={{backgroundColor: pMeta.accent}}
                    />
                    <span>{pMeta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Real Photo Strip (syncs with bottom gallery) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A]/65">
              <ImageIcon className="w-3.5 h-3.5" />
              Ảnh thực tế trên 3D:
            </span>
            {QUICK_PRODUCT_PHOTOS.map((asset) => {
              const isSelected = activePhotoForChip === asset.src;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => onSelectPhotoSrc?.(asset.src, asset.title)}
                  title={asset.title}
                  className={`w-8 h-8 rounded overflow-hidden border-2 transition-all shrink-0 ${
                    isSelected
                      ? 'border-[#0F172A] ring-2 ring-[#0F172A]/25'
                      : 'border-[#0F172A]/15 opacity-80 hover:opacity-100'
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
            {selectedPhotoTitle && (
              <span className="text-[11px] font-semibold text-[#0F172A] max-w-[170px] truncate ml-1">
                {selectedPhotoTitle}
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3D Viewport Area */}
      <div className="relative w-full h-[440px] sm:h-[500px] lg:h-[540px] bg-[#E7DFD5]">
        {webglError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2 bg-[#F8FAFC]">
            <Box className="w-9 h-9 text-[#0F172A]/40" />
            <p className="text-sm font-bold text-[#0F172A]">{webglError}</p>
            <p className="text-xs text-[#0F172A]/65 max-w-md">
              Bạn vẫn có thể xem và tải bộ ảnh studio thực tế cùng hồ sơ thông số gửi xưởng ở bên dưới.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Solid opaque corner label (no backdrop-blur over WebGL) */}
        <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0F172A] text-[#FFFFFF] text-[11px] font-semibold">
          {mode === 'product'
            ? `${PRODUCT_VERSIONS.find((v) => v.ver === productVersion)?.label} · Xoay 360°`
            : mode === 'ecommerce'
              ? `E-commerce 3D · ${ECOM_PLATFORM_META[ecomPlatform].label} (Web + Mobile App)`
              : `${MODE_OPTIONS.find((m) => m.key === mode)?.label} · ${MODE_OPTIONS.find((m) => m.key === mode)?.subtitle}`}
        </div>

        {/* Bottom Collapsible Control Dock (solid surface, zero backdrop-blur) */}
        <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
          <div className="pointer-events-auto bg-[#FFFFFF] border border-[#0F172A]/18 rounded-lg shadow-sm max-w-full">
            <div className="px-3 py-1.5 flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold text-[#0F172A] whitespace-nowrap">
                Góc nhìn & Bối cảnh Thực tế 3D
              </span>
              <button
                type="button"
                onClick={() => setControlsOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A]/75 hover:text-[#0F172A] whitespace-nowrap"
              >
                <span>{controlsOpen ? 'Thu gọn' : 'Mở điều khiển'}</span>
                {controlsOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>

            {controlsOpen && (
              <div className="px-3 pb-2.5 pt-1.5 border-t border-[#0F172A]/10 flex flex-wrap items-center justify-center gap-1.5">
                {(Object.keys(CAMERA_PRESETS[mode]) as CameraPresetKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyCameraPreset(key, mode)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      activePreset === key
                        ? 'bg-[#0F172A] text-[#FFFFFF]'
                        : 'bg-[#0F172A]/5 text-[#0F172A]/80 hover:bg-[#0F172A]/10'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>{CAMERA_PRESETS[mode][key].label}</span>
                  </button>
                ))}

                <span className="h-4 w-px bg-[#0F172A]/15 mx-0.5 hidden sm:inline-block" />

                <button
                  type="button"
                  onClick={() => setBackdrop((prev) => BACKDROP_META[prev].next)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-[11px] font-semibold hover:border-[#0F172A] whitespace-nowrap"
                >
                  <Sun className="w-3 h-3" />
                  <span>Bối cảnh: {BACKDROP_META[backdrop].label}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLedOrOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                    ledOrOpen
                      ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                      : 'bg-[#FFFFFF] text-[#0F172A] border-[#0F172A]/20 hover:border-[#0F172A]'
                  }`}
                >
                  <Lightbulb className="w-3 h-3" />
                  <span>{toggleLabel}</span>
                </button>

                {!isSoftwareGl && (
                  <button
                    type="button"
                    onClick={() => setAutoRotate((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                      autoRotate
                        ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#0F172A] border-[#0F172A]/20 hover:border-[#0F172A]'
                    }`}
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{autoRotate ? 'Đang tự xoay' : 'Tự xoay 360°'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => applyCameraPreset('hero', mode)}
                  title="Đặt lại góc nhìn mặc định"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-[11px] font-semibold hover:border-[#0F172A] whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Đặt lại</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
