import React, {useMemo, useRef, useState} from 'react';
import {Box, Check, Download, Trash2, Upload} from 'lucide-react';
import {COMMERCIAL_ASSETS, PACKAGING_OPTIONS, SKU_BLUEPRINTS} from '../data/dailyMixBlueprint';
import {useWorkspace} from '../context/WorkspaceContext';
import {resolveAssetSrc, useGasAssetsReady} from '../utils/gasBridge';
import Mockup3DViewport from './Mockup3DViewport';

interface ProductContentStudioProps {
  onToast: (msg: string) => void;
}

interface CustomStudioAsset {
  id: string;
  title: string;
  group: 'packaging' | 'product';
  role: string;
  channel: string;
  ratio: string;
  src: string;
  notes: string;
  isCustom: true;
}

type StudioFilterKey = 'all' | 'product' | 'packaging_navy' | 'packaging_kraft' | 'custom';

const CUSTOM_STUDIO_ASSETS_KEY = 'tdm_studio_custom_assets_v1';

function loadCustomAssets(): CustomStudioAsset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STUDIO_ASSETS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CustomStudioAsset[]) : [];
  } catch {
    return [];
  }
}

function compressUploadedFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 800) * scale));
        const h = Math.max(1, Math.round((img.height || 600) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function ProductContentStudio({onToast}: ProductContentStudioProps) {
  const {activeProduct, brandDna} = useWorkspace();
  useGasAssetsReady();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [assetFilter, setAssetFilter] = useState<StudioFilterKey>('all');
  const [uploadGroup, setUploadGroup] = useState<'product' | 'packaging'>('product');
  const [customAssets, setCustomAssets] = useState<CustomStudioAsset[]>(() => loadCustomAssets());
  const [selectedPhotoSrc, setSelectedPhotoSrc] = useState<string | null>(null);
  const [selectedPhotoTitle, setSelectedPhotoTitle] = useState<string | null>(null);

  const persistCustomAssets = (next: CustomStudioAsset[]) => {
    setCustomAssets(next);
    try {
      localStorage.setItem(CUSTOM_STUDIO_ASSETS_KEY, JSON.stringify(next));
    } catch {
      onToast('Bộ nhớ trình duyệt gần đầy, vui lòng xóa bớt ảnh cũ nếu cần.');
    }
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const added: CustomStudioAsset[] = [];
      for (const file of files) {
        const compressedSrc = await compressUploadedFile(file);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        added.push({
          id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: `${cleanTitle} (${activeProduct.sku})`,
          group: uploadGroup,
          role: `Ảnh tải lên cho ${activeProduct.sku}`,
          channel: 'Studio Upload · Storefront',
          ratio: '4:3',
          src: compressedSrc,
          notes: `Ảnh thực tế tải lên cho mã ${activeProduct.sku} (${uploadGroup === 'packaging' ? 'Bao bì & Đóng gói' : 'Sản phẩm Studio'}).`,
          isCustom: true,
        });
      }
      persistCustomAssets([...added, ...customAssets]);
      onToast(`Đã thêm ${added.length} ảnh Studio mới vào bộ thiết kế THE DAIKY MIX.`);
    } catch {
      onToast('Không thể xử lý file ảnh vừa chọn.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDeleteCustomAsset = (id: string) => {
    const next = customAssets.filter((a) => a.id !== id);
    persistCustomAssets(next);
    onToast('Đã xóa ảnh tự tải lên khỏi bộ sưu tập.');
  };

  const handleSelectPhotoFor3D = (src: string, title: string, scrollIntoView = false) => {
    setSelectedPhotoSrc(src);
    setSelectedPhotoTitle(title);
    onToast(`Đã đưa ảnh thực tế "${title}" lên Mockup 3D.`);
    if (scrollIntoView) {
      document.getElementById('mockup-3d-section')?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const downloadImageDirect = (src: string, filename: string) => {
    const a = document.createElement('a');
    a.href = resolveAssetSrc(src);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onToast(`Đã tải ảnh ${filename}.`);
  };

  const downloadAllPackagingImages = () => {
    const packagingAssets = COMMERCIAL_ASSETS.filter((a) => a.group === 'packaging');
    packagingAssets.forEach((asset, idx) => {
      window.setTimeout(() => {
        const a = document.createElement('a');
        a.href = resolveAssetSrc(asset.src);
        a.download = `${asset.id}_the_daiky_mix.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, idx * 220);
    });
    onToast(`Đang tải trọn bộ ${packagingAssets.length} ảnh thiết kế bao bì (.jpg).`);
  };

  const downloadSpecBrief = () => {
    const lines: string[] = [
      'HO SO THONG SO SAN XUAT & BAO BI 6 SKU CHUAN — THE DAIKY MIX',
      '===============================================================',
      '',
      ...SKU_BLUEPRINTS.flatMap((bp) => [
        `[${bp.sku}] ${bp.name}`,
        `- Kich thuoc: ${bp.dimensions} | Gia von muc tieu: ${bp.cost_price.toLocaleString('vi-VN')}d | Gia ban: ${bp.selling_price.toLocaleString('vi-VN')}d`,
        `- Diem nhan: ${bp.highlights.join(' / ')}`,
        `- Thanh phan BOM:`,
        ...bp.bomItems.map((b) => `  + ${b.part} (${b.source}): ${b.cost.toLocaleString('vi-VN')}d`),
        '',
      ]),
      '2 QUY CACH BAO BI CHUAN DUNG CHUNG TOAN HE THONG:',
      ...PACKAGING_OPTIONS.flatMap((opt) => [
        `* ${opt.code} — ${opt.name} (${opt.costRangeVnd})`,
        `  Ap dung: ${opt.applicableSkus.join(', ')}`,
        ...opt.components.map((c) => `  - ${c}`),
        '',
      ]),
    ];
    const blob = new Blob([lines.join('\n')], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'THE_DAIKY_MIX_HoSoThietKeXuong_6SKU.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast('Đã tải hồ sơ thiết kế 6 SKU & 2 quy cách bao bì gửi xưởng (.txt).');
  };

  const allCombinedAssets = useMemo(
    () => [
      ...customAssets,
      ...COMMERCIAL_ASSETS.map((a) => ({...a, isCustom: false as const})),
    ],
    [customAssets],
  );

  const navyPackagingAssets = useMemo(
    () =>
      COMMERCIAL_ASSETS.filter(
        (a) => a.group === 'packaging' && a.id !== 'asset-pkg-alt-kraft',
      ),
    [],
  );
  const kraftPackagingAssets = useMemo(
    () => COMMERCIAL_ASSETS.filter((a) => a.id === 'asset-pkg-alt-kraft'),
    [],
  );
  const productAssets = useMemo(
    () => allCombinedAssets.filter((a) => a.group === 'product'),
    [allCombinedAssets],
  );

  const visibleAssets = useMemo(() => {
    if (assetFilter === 'all') return allCombinedAssets;
    if (assetFilter === 'product') return productAssets;
    if (assetFilter === 'packaging_navy') return navyPackagingAssets.map((a) => ({...a, isCustom: false as const}));
    if (assetFilter === 'packaging_kraft') return kraftPackagingAssets.map((a) => ({...a, isCustom: false as const}));
    return customAssets;
  }, [assetFilter, allCombinedAssets, productAssets, navyPackagingAssets, kraftPackagingAssets, customAssets]);

  return (
    <div className="space-y-6">
      {/* Interactive 3D Product, Packaging & Store Mockup Studio */}
      <Mockup3DViewport
        activeProduct={activeProduct}
        brandDna={brandDna}
        onToast={onToast}
        selectedPhotoSrc={selectedPhotoSrc}
        selectedPhotoTitle={selectedPhotoTitle}
        onClearSelectedPhoto={() => {
          setSelectedPhotoSrc(null);
          setSelectedPhotoTitle(null);
        }}
        onSelectPhotoSrc={(src, title) => handleSelectPhotoFor3D(src, title, false)}
      />

      {/* Shared Packaging Options A vs B Reference Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {PACKAGING_OPTIONS.map((opt) => (
          <div
            key={opt.id}
            className="bg-[#FFFFFF]/95 border border-[#0F172A]/14 rounded-lg overflow-hidden grid grid-cols-1 sm:grid-cols-[170px_minmax(0,1fr)] items-stretch"
          >
            <div className="bg-[#0F172A]/5 aspect-[4/3] sm:aspect-auto">
              <img
                src={resolveAssetSrc(opt.image)}
                alt={opt.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 flex flex-col justify-between gap-2.5">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[#0F172A]/60 flex items-center justify-between gap-2">
                  <span>{opt.code}</span>
                  <span className="font-mono tabular-nums text-[#0F172A]">{opt.costRangeVnd}</span>
                </div>
                <h3 className="text-sm font-bold text-[#0F172A]">{opt.name}</h3>
                <p className="text-xs text-[#0F172A]/70 leading-relaxed">{opt.tagline}</p>
              </div>
              <ul className="text-[11.5px] text-[#0F172A]/80 space-y-1">
                {opt.components.map((comp) => (
                  <li key={comp} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                    <span>{comp}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-[#0F172A]/10 text-[11px] text-[#0F172A]/65">
                <strong className="text-[#0F172A]">Áp dụng:</strong> {opt.applicableSkus.join(' · ')}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Studio Asset Gallery, Upload & Spec Downloads */}
      <div className="bg-[#FFFFFF]/92 border border-[#0F172A]/14 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Bộ thiết kế Sản phẩm &amp; Bao bì độc quyền THE DAIKY MIX
            </h2>
            <p className="text-xs text-[#0F172A]/65 mt-0.5">
              {allCombinedAssets.length} ảnh studio thực tế cho đủ 6 SKU chuẩn — gồm khay CNC EPE cho từng dòng (LumiCube, LumiAroma, LumiSand, Pha lê B2B), hộp cứng Navy Option A, hộp Kraft Option B &amp; ảnh tự tải lên.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Phân loại ảnh tải lên"
              value={uploadGroup}
              onChange={(e) => setUploadGroup(e.target.value as 'product' | 'packaging')}
              className="px-2.5 py-2 rounded-lg border border-[#0F172A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#0F172A]"
            >
              <option value="product">Upload vào: Sản phẩm</option>
              <option value="packaging">Upload vào: Bao bì</option>
            </select>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleUploadPhotos}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A] bg-[#0F172A]/5 text-[#0F172A] text-xs font-bold hover:bg-[#0F172A]/10 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Tải thêm ảnh Studio lên</span>
            </button>
            <button
              type="button"
              onClick={downloadAllPackagingImages}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#0F172A]/25 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải bộ {navyPackagingAssets.length + kraftPackagingAssets.length} ảnh Bao bì</span>
            </button>
            <button
              type="button"
              onClick={downloadSpecBrief}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải Hồ sơ 6 SKU gửi Xưởng (.txt)</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#0F172A]/10">
          {[
            {key: 'all', label: `Tất cả (${allCombinedAssets.length})`},
            {key: 'product', label: `6 SKU & Ánh sáng (${productAssets.length})`},
            {key: 'packaging_navy', label: `Bao bì Option A Navy (${navyPackagingAssets.length})`},
            {key: 'packaging_kraft', label: `Option B Kraft Window (${kraftPackagingAssets.length})`},
            {key: 'custom', label: `Ảnh tự tải lên (${customAssets.length})`},
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setAssetFilter(f.key as StudioFilterKey)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border whitespace-nowrap transition-colors ${
                assetFilter === f.key
                  ? 'bg-[#0F172A] text-[#FFFFFF] border-[#0F172A]'
                  : 'bg-[#FFFFFF] text-[#0F172A]/75 border-[#0F172A]/16 hover:border-[#0F172A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Asset Grid */}
      {visibleAssets.length === 0 ? (
        <div className="bg-[#FFFFFF]/92 border border-[#0F172A]/14 rounded-lg p-8 text-center text-xs text-[#0F172A]/60 space-y-2">
          <p>Chưa có ảnh nào trong mục lọc này.</p>
          {assetFilter === 'custom' && (
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] font-semibold"
            >
              Tải ảnh Studio đầu tiên lên
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleAssets.map((asset) => {
            const isActiveOn3D = selectedPhotoSrc === asset.src;
            return (
              <div
                key={asset.id}
                className={`bg-[#FFFFFF]/92 border rounded-lg overflow-hidden flex flex-col ${
                  isActiveOn3D ? 'border-[#0F172A] ring-2 ring-[#0F172A]/15' : 'border-[#0F172A]/14'
                }`}
              >
                <div className="aspect-[4/3] bg-[#0F172A]/5 overflow-hidden">
                  <img
                    src={resolveAssetSrc(asset.src)}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-[#0F172A]/60 flex items-center justify-between gap-2">
                      <span className="truncate">
                        {asset.group === 'packaging' ? 'Bao bì & Đóng gói' : 'Sản phẩm & Ánh sáng'} · {asset.channel} · {asset.ratio}
                      </span>
                      {asset.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomAsset(asset.id)}
                          title="Xóa ảnh tự tải lên"
                          className="text-[#DC2626] hover:underline shrink-0 inline-flex items-center gap-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] mt-0.5">{asset.title}</h3>
                    <p className="text-xs text-[#0F172A]/70 mt-1 leading-relaxed">{asset.notes}</p>
                  </div>
                  <div className="pt-2 border-t border-[#0F172A]/10 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectPhotoFor3D(asset.src, asset.title, true)}
                      className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                        isActiveOn3D
                          ? 'bg-[#0F172A] text-[#FFFFFF]'
                          : 'bg-[#0F172A]/5 text-[#0F172A] hover:bg-[#0F172A]/10'
                      }`}
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>{isActiveOn3D ? 'Đang dùng 3D' : 'Đưa lên 3D'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadImageDirect(asset.src, `${asset.id}_the_daiky_mix.jpg`)
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải ảnh (.jpg)</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* All 6 Canonical SKU Blueprint Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A]">
            Chuẩn Thông số Sản xuất &amp; Giá 6 SKU Đồng nhất ({SKU_BLUEPRINTS.length} SKU)
          </h3>
          <span className="text-xs text-[#0F172A]/60">
            Đồng bộ dùng chung Hộp cứng Navy (Option A) &amp; Kraft Window (Option B)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SKU_BLUEPRINTS.map((bp) => (
            <div
              key={bp.id}
              className="bg-[#FFFFFF]/92 border border-[#0F172A]/14 rounded-lg overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#0F172A]/5 overflow-hidden">
                <img
                  src={resolveAssetSrc(bp.image)}
                  alt={bp.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 space-y-2.5 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0F172A]">{bp.sku}</span>
                  <span className="text-[#0F172A]/60 tabular-nums">{bp.dimensions}</span>
                </div>
                <h3 className="text-sm font-bold text-[#0F172A]">{bp.name}</h3>
                <div className="text-xs text-[#0F172A]/75 font-mono tabular-nums">
                  Giá vốn: <strong>{bp.cost_price.toLocaleString('vi-VN')}đ</strong> · Giá bán:{' '}
                  <strong>{bp.selling_price.toLocaleString('vi-VN')}đ</strong>
                </div>
                <ul className="text-xs text-[#0F172A]/75 space-y-1 list-disc pl-4">
                  {bp.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
