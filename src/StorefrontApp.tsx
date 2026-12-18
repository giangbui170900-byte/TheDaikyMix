import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  MaskedOrderLookupResult,
  PaymentMethod,
  PublicStoreProduct,
  ShopOrderStatus,
  StoreCartItem,
  StoreOrderCreatePayload,
  StoreOrderReceipt,
} from './types/system';
import {
  callGas,
  isRunningInGas,
  resolveAssetSrc,
  useGasAssetsReady,
} from './utils/gasBridge';
import {subscribeRealtimeSync} from './utils/realtimeSync';

const CART_STORAGE_KEY = 'tdm_storefront_cart_v1';

const HERO_IMAGES = [
  {
    src: '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    alt: 'Đèn ngủ tiểu cảnh rêu bất tử LumiCube Pro nắp gỗ óc chó ánh sáng vàng 3000K',
  },
  {
    src: '/src/assets/images/daiky_giftbox_packaging_1795877901091.jpg',
    alt: 'Bộ hộp quà Midnight Navy THE DAIKY MIX kèm khay chống sốc và túi giấy kem',
  },
];

const ORDER_STATUS_VI: Record<string, string> = {
  new: 'Đã tiếp nhận',
  confirmed: 'Đã xác nhận',
  design: 'Đang khắc tên / chuẩn bị mẫu',
  production: 'Đang hoàn thiện tiểu cảnh',
  processing: 'Đang chuẩn bị tại xưởng',
  received: 'Đã hoàn tất kiểm tra QC',
  packing: 'Đang đóng gói chống sốc',
  ready_to_ship: 'Sẵn sàng bàn giao ĐVVC',
  shipped: 'Đã bàn giao vận chuyển',
  shipping: 'Đang giao hàng',
  delivered: 'Giao hàng thành công',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  rejected: 'Từ chối xử lý',
  delivery_failed: 'Giao hàng chưa thành công',
  return_requested: 'Yêu cầu đổi trả',
  refund_pending: 'Đang xử lý hoàn tiền',
  refunded: 'Đã hoàn tiền',
  returned: 'Đã hoàn trả',
};

const PAYMENT_STATUS_VI: Record<string, string> = {
  unpaid: 'Chưa thanh toán (COD)',
  pending_verification: 'Chờ xác nhận chuyển khoản',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
};

const formatVnd = (amount: number): string =>
  `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')}đ`;

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tdm_${crypto.randomUUID()}`;
  }
  return `tdm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function loadStoredCart(): StoreCartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoreCartItem[]) : [];
  } catch {
    return [];
  }
}

export default function StorefrontApp() {
  useGasAssetsReady();

  const [products, setProducts] = useState<PublicStoreProduct[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<StoreCartItem[]>(loadStoredCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [detailProduct, setDetailProduct] = useState<PublicStoreProduct | null>(null);
  const [detailGalleryIdx, setDetailGalleryIdx] = useState(0);
  const [detailVariant, setDetailVariant] = useState('');
  const [detailQty, setDetailQty] = useState(1);
  const [detailEngraving, setDetailEngraving] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('TP. Hồ Chí Minh');
  const [ward, setWard] = useState('');
  const [address, setAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<StoreOrderReceipt | null>(null);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<MaskedOrderLookupResult | null>(null);

  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const trackEvent = (event: 'page_view' | 'product_view' | 'add_to_cart' | 'checkout_started') => {
    if (isRunningInGas()) {
      callGas('handleApiAction', {action: 'trackStoreEvent', payload: {event}}).catch(() => {});
      return;
    }
    fetch('/api/store/events', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({event}),
    }).catch(() => {});
  };

  const fetchCatalog = async (silent = false) => {
    if (!silent) {
      setLoadingCatalog(true);
      setCatalogError(null);
    }
    try {
      if (isRunningInGas()) {
        const list = await callGas<PublicStoreProduct[]>('handleApiAction', {
          action: 'getStorefrontCatalog',
          payload: {},
        });
        setProducts(Array.isArray(list) ? list : []);
      } else {
        const res = await fetch('/api/store/products', {cache: 'no-store'});
        const json = (await res.json()) as {
          ok?: boolean;
          products?: PublicStoreProduct[];
          error?: string;
        };
        if (!res.ok) throw new Error(json.error || 'Không thể tải danh mục sản phẩm.');
        setProducts(Array.isArray(json.products) ? json.products : []);
      }
      if (silent) setCatalogError(null);
    } catch (err) {
      if (!silent) {
        setCatalogError(
          err instanceof Error ? err.message : 'Không thể kết nối danh mục cửa hàng.',
        );
      }
    } finally {
      if (!silent) setLoadingCatalog(false);
    }
  };

  useEffect(() => {
    fetchCatalog(false);
    trackEvent('page_view');

    const onWake = () => {
      if (document.visibilityState !== 'hidden') {
        fetchCatalog(true);
      }
    };
    const unsubSync = subscribeRealtimeSync(() => {
      fetchCatalog(true);
    });
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    const pollTimer = window.setInterval(() => {
      fetchCatalog(true);
    }, 15000);

    return () => {
      unsubSync();
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
      window.clearInterval(pollTimer);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
    idempotencyKeyRef.current = createIdempotencyKey();
  }, [cart]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailProduct(null);
        setCartOpen(false);
        setCheckoutOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['all', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0),
    [cart],
  );

  const shippingFee = cartSubtotal === 0 ? 0 : cartSubtotal >= 500_000 ? 0 : 30_000;
  const orderTotal = cartSubtotal + shippingFee;

  const openProductDetail = (prod: PublicStoreProduct) => {
    setDetailProduct(prod);
    setDetailGalleryIdx(0);
    setDetailVariant(prod.variants?.[0]?.label || '');
    setDetailQty(1);
    setDetailEngraving('');
    trackEvent('product_view');
  };

  const getProductVariantPrice = (prod: PublicStoreProduct, variantLabel: string): number => {
    const base = Number(prod.selling_price || 0);
    if (!variantLabel || !Array.isArray(prod.variants)) return base;
    const matched = prod.variants.find((v) => v.label === variantLabel || v.id === variantLabel);
    if (matched && Number.isFinite(Number(matched.priceDelta))) {
      return Math.max(0, base + Number(matched.priceDelta));
    }
    return base;
  };

  const handleAddToCart = (
    prod: PublicStoreProduct,
    variantLabel?: string,
    qty = 1,
    engravingNote = '',
    openDrawer = true,
  ) => {
    if (prod.stockStatus === 'out_of_stock' && !prod.dropshipMode) {
      showToast('Sản phẩm tạm hết hàng, vui lòng chọn phiên bản khác.');
      return;
    }

    const chosenVariant = variantLabel || prod.variants?.[0]?.label || '';
    const unitPrice = getProductVariantPrice(prod, chosenVariant);
    const cleanEngraving = engravingNote.trim().slice(0, 80);

    setCart((prev) => {
      const idx = prev.findIndex(
        (it) =>
          it.sku === prod.sku &&
          (it.variant || '') === chosenVariant &&
          (it.engraving_note || '') === cleanEngraving,
      );
      if (idx >= 0) {
        const next = [...prev];
        const nextQty = prod.dropshipMode
          ? Math.min(50, next[idx].quantity + qty)
          : Math.min(Math.max(1, prod.availableQty), next[idx].quantity + qty);
        next[idx] = {...next[idx], quantity: nextQty, unit_price: unitPrice};
        return next;
      }
      return [
        ...prev,
        {
          sku: prod.sku,
          name: prod.name,
          variant: chosenVariant || undefined,
          quantity: qty,
          unit_price: unitPrice,
          image: prod.image,
          engraving_note: cleanEngraving || undefined,
        },
      ];
    });

    trackEvent('add_to_cart');
    showToast(`Đã thêm "${prod.name}" vào giỏ hàng.`);
    if (openDrawer) {
      setDetailProduct(null);
      setCartOpen(true);
    }
  };

  const updateCartItemQty = (index: number, delta: number) => {
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      const prod = products.find((p) => p.sku === target.sku);
      const maxAvail = prod && !prod.dropshipMode ? Math.max(1, prod.availableQty) : 50;
      const nextQty = target.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      const clamped = Math.min(maxAvail, nextQty);
      return prev.map((it, i) => (i === index ? {...it, quantity: clamped} : it));
    });
  };

  const handleOpenCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutError(null);
    setReceipt(null);
    setCartOpen(false);
    setCheckoutOpen(true);
    trackEvent('checkout_started');
  };

  const handleSubmitOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingOrder) return;
    setCheckoutError(null);

    const cleanPhone = phone.replace(/\s+/g, '');
    if (customerName.trim().length < 2) {
      setCheckoutError('Vui lòng nhập họ tên người nhận (tối thiểu 2 ký tự).');
      return;
    }
    if (!/^0\d{8,10}$/.test(cleanPhone)) {
      setCheckoutError('Số điện thoại phải bắt đầu bằng số 0 và có 9–11 chữ số.');
      return;
    }
    if (!province.trim() || address.trim().length < 5) {
      setCheckoutError('Vui lòng nhập đầy đủ Tỉnh/Thành phố và địa chỉ nhận hàng.');
      return;
    }
    if (cart.length === 0) {
      setCheckoutError('Giỏ hàng đang trống.');
      return;
    }

    const payload: StoreOrderCreatePayload = {
      idempotencyKey: idempotencyKeyRef.current,
      customerName: customerName.trim(),
      phone: cleanPhone,
      address: address.trim(),
      province: province.trim(),
      ward: ward.trim(),
      note: orderNote.trim(),
      paymentMethod,
      items: cart.map((it) => ({
        sku: it.sku,
        variant: it.variant,
        quantity: it.quantity,
        engraving_note: it.engraving_note,
      })),
    };

    setSubmittingOrder(true);
    try {
      let createdReceipt: StoreOrderReceipt | null = null;
      if (isRunningInGas()) {
        createdReceipt = await callGas<StoreOrderReceipt>('handleApiAction', {
          action: 'createStoreOrder',
          payload,
        });
      } else {
        const res = await fetch('/api/store/orders', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(payload),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          receipt?: StoreOrderReceipt;
          error?: string;
        };
        if (!res.ok || !json.receipt) {
          throw new Error(json.error || 'Không thể hoàn tất đặt hàng. Vui lòng thử lại.');
        }
        createdReceipt = json.receipt;
      }

      setReceipt(createdReceipt);
      setCart([]);
      setLookupCode(createdReceipt.orderCode);
      setLookupPhone(cleanPhone);
      fetchCatalog();
      showToast(`Đặt hàng thành công: ${createdReceipt.orderCode}`);
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Có lỗi xảy ra khi gửi đơn hàng.',
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleLookupOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = lookupCode.trim().toUpperCase();
    const phoneInput = lookupPhone.replace(/\s+/g, '');
    if (!code || phoneInput.length < 4) {
      setLookupError('Vui lòng nhập Mã đơn hàng và Số điện thoại (hoặc 4 số cuối).');
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      if (isRunningInGas()) {
        const res = await callGas<MaskedOrderLookupResult>('handleApiAction', {
          action: 'lookupStoreOrder',
          payload: {orderCode: code, phone: phoneInput},
        });
        setLookupResult(res);
      } else {
        const qs = new URLSearchParams({orderCode: code, phone: phoneInput});
        const res = await fetch(`/api/store/orders/lookup?${qs.toString()}`, {
          cache: 'no-store',
        });
        const json = (await res.json()) as {
          ok?: boolean;
          order?: MaskedOrderLookupResult;
          error?: string;
        };
        if (!res.ok || !json.order) {
          throw new Error(json.error || 'Không tìm thấy đơn hàng phù hợp.');
        }
        setLookupResult(json.order);
      }
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Không thể tra cứu đơn hàng.');
    } finally {
      setLookupLoading(false);
    }
  };

  const renderProductImage = (src: string, alt: string, className: string) => {
    const resolved = resolveAssetSrc(src);
    if (!resolved || brokenImages[src]) {
      return (
        <div
          className={`${className} bg-gradient-to-br from-[#0F172A]/8 via-[#C8A24A]/10 to-[#0F172A]/5 flex flex-col items-center justify-center p-6 text-center`}
        >
          <Sparkles className="w-7 h-7 text-[#C8A24A] mb-2" />
          <span className="text-xs font-semibold text-[#0F172A]/75 max-w-[200px]">{alt}</span>
        </div>
      );
    }
    return (
      <img
        src={resolved}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setBrokenImages((prev) => ({...prev, [src]: true}))}
        className={className}
      />
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#0F172A] flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 border-b border-[#0F172A]/12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            style={{fontFamily: '"Cormorant Garamond", Georgia, serif'}}
            className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            THE DAIKY MIX
          </a>

          <nav
            aria-label="Điều hướng cửa hàng"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0F172A]/75"
          >
            <a
              href="#collection"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Bộ sưu tập
            </a>
            <a
              href="#craftsmanship"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Nghệ thuật Rêu
            </a>
            <a
              href="#order-lookup"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Tra cứu đơn
            </a>
            <a
              href="#policies"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Bảo hành
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-4 h-4 text-[#C8A24A]" />
            <span className="tabular-nums">Giỏ hàng ({cartItemCount})</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Editorial Hero Split */}
        <section className="border-b border-[#0F172A]/10 bg-[#FFFFFF]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#9A7A2C]">
                  LumiCube Terrarium Studio · Thủ công tại Việt Nam
                </p>
                <h1
                  style={{
                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                    textWrap: 'balance',
                  }}
                  className="text-4xl sm:text-5xl lg:text-[56px] font-bold leading-[1.06] tracking-tight text-[#0F172A]"
                >
                  Ánh sáng bình yên từ khu vườn rêu thu nhỏ
                </h1>
                <p className="text-[15px] sm:text-base leading-relaxed text-[#0F172A]/75 max-w-xl">
                  Đèn ngủ tiểu cảnh rêu bảo tồn LumiCube kết hợp gỗ óc chó LED âm 3000K, lũa linh sam và bảng đồng khắc tên cá nhân hóa. Không cần tưới nước, xanh bền bỉ 3–5 năm trên bàn làm việc hoặc góc phòng ngủ.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#collection"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs sm:text-sm font-semibold hover:bg-[#1E293B] transition-colors whitespace-nowrap"
                  >
                    <span>Khám phá Bộ sưu tập</span>
                    <ArrowRight className="w-4 h-4 text-[#C8A24A]" />
                  </a>
                  <a
                    href="#order-lookup"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#0F172A]/20 bg-[#F8F7F4] text-[#0F172A] text-xs sm:text-sm font-semibold hover:border-[#0F172A] transition-colors whitespace-nowrap"
                  >
                    <span>Tra cứu đơn hàng</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-[#0F172A]/10">
                <div>
                  <div className="text-xs font-medium text-[#0F172A]/55">Khắc tên riêng</div>
                  <div className="mt-1 text-sm font-bold text-[#0F172A] tabular-nums">
                    Miễn phí bảng đồng
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#0F172A]/55">Đóng gói quà tặng</div>
                  <div className="mt-1 text-sm font-bold text-[#0F172A] tabular-nums">
                    Hộp cứng + xốp CNC
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[#0F172A]/55">Miễn phí vận chuyển</div>
                  <div className="mt-1 text-sm font-bold text-[#0F172A] tabular-nums">
                    Đơn từ 500.000đ
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch min-h-[340px]">
              <div className="col-span-8 rounded-xl overflow-hidden border border-[#0F172A]/10 bg-[#F8F7F4]">
                {renderProductImage(
                  HERO_IMAGES[0].src,
                  HERO_IMAGES[0].alt,
                  'w-full h-full min-h-[320px] lg:min-h-[440px] object-cover',
                )}
              </div>
              <div className="col-span-4 flex flex-col gap-4">
                <div className="flex-1 rounded-xl overflow-hidden border border-[#0F172A]/10 bg-[#F8F7F4]">
                  {renderProductImage(
                    HERO_IMAGES[1].src,
                    HERO_IMAGES[1].alt,
                    'w-full h-full object-cover',
                  )}
                </div>
                <div className="rounded-xl bg-[#0F172A] text-[#FFFFFF] p-4 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-[#C8A24A]">
                    Bảo hành 1 đổi 1 · 24h
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#FFFFFF]/85">
                    Đổi mới ngay nếu có nứt vỡ kính trong quá trình vận chuyển toàn quốc.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Product Collection */}
        <section id="collection" className="py-12 lg:py-16">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-[#0F172A]/10">
              <div className="space-y-2">
                <h2
                  style={{fontFamily: '"Cormorant Garamond", Georgia, serif'}}
                  className="text-3xl sm:text-4xl font-bold text-[#0F172A]"
                >
                  Bộ sưu tập Đèn ngủ &amp; Quà tặng LumiCube
                </h2>
                <p className="text-sm text-[#0F172A]/65">
                  Tất cả phiên bản đang mở bán đều đồng bộ tồn kho thực tế từ xưởng THE DAIKY MIX.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#0F172A]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm LumiCube, DIY Kit..."
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#FFFFFF] border border-[#0F172A]/18 rounded-lg text-[#0F172A] placeholder:text-[#0F172A]/40 focus:outline-none focus:border-[#0F172A]"
                  />
                </div>
              </div>
            </div>

            {categories.length > 2 && (
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0F172A]/5 rounded-lg w-fit">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategory === cat
                        ? 'bg-[#0F172A] text-[#FFFFFF]'
                        : 'text-[#0F172A]/70 hover:text-[#0F172A]'
                    }`}
                  >
                    {cat === 'all' ? 'Tất cả sản phẩm' : cat}
                  </button>
                ))}
              </div>
            )}

            {loadingCatalog ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="rounded-xl bg-[#FFFFFF] border border-[#0F172A]/10 overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-[#0F172A]/8" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-28 bg-[#0F172A]/10 rounded" />
                      <div className="h-5 w-4/5 bg-[#0F172A]/12 rounded" />
                      <div className="h-4 w-24 bg-[#0F172A]/10 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : catalogError ? (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#DC2626]/25 p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#DC2626]">{catalogError}</p>
                <button
                  type="button"
                  onClick={() => void fetchCatalog(false)}
                  className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold"
                >
                  Thử tải lại danh mục
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#0F172A]/12 p-10 text-center text-sm text-[#0F172A]/65">
                Không tìm thấy sản phẩm phù hợp với từ khóa hiện tại.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredProducts.map((prod) => {
                  const unavailable = prod.stockStatus === 'out_of_stock' && !prod.dropshipMode;
                  return (
                    <article
                      key={prod.id}
                      className="group rounded-xl bg-[#FFFFFF] border border-[#0F172A]/12 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => openProductDetail(prod)}
                        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F8F7F4] text-left focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                      >
                        {renderProductImage(
                          prod.image,
                          prod.name,
                          'w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]',
                        )}
                      </button>

                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#0F172A]/60">
                            <span>{prod.category}</span>
                            {prod.dimensions && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{prod.dimensions}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                prod.stockStatus === 'out_of_stock'
                                  ? 'text-[#DC2626] font-semibold'
                                  : prod.stockStatus === 'low_stock'
                                    ? 'text-[#B45309] font-semibold'
                                    : 'text-[#15803D] font-semibold'
                              }
                            >
                              {prod.stockLabel}
                            </span>
                          </div>

                          <h3 className="text-base font-bold leading-snug text-[#0F172A]">
                            <button
                              type="button"
                              onClick={() => openProductDetail(prod)}
                              className="text-left hover:underline focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                            >
                              {prod.name}
                            </button>
                          </h3>

                          <p className="text-xs leading-relaxed text-[#0F172A]/65 line-clamp-2">
                            {prod.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-[#0F172A]/10 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-base font-extrabold text-[#0F172A] font-mono tabular-nums">
                              {formatVnd(prod.selling_price)}
                            </div>
                            <div className="text-[11px] text-[#0F172A]/55 font-mono tabular-nums">
                              {prod.dropshipMode
                                ? 'Chế tác theo yêu cầu'
                                : `Khả dụng: ${prod.availableQty} bộ`}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => openProductDetail(prod)}
                              className="px-3 py-2 rounded-lg border border-[#0F172A]/18 bg-[#FFFFFF] text-[#0F172A] text-xs font-semibold hover:border-[#0F172A] whitespace-nowrap"
                            >
                              Chi tiết
                            </button>
                            <button
                              type="button"
                              disabled={unavailable}
                              onClick={() => handleAddToCart(prod)}
                              className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                              {unavailable ? 'Hết hàng' : 'Thêm giỏ'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Craftsmanship & Real Materials Section */}
        <section id="craftsmanship" className="py-12 border-t border-[#0F172A]/10 bg-[#FFFFFF]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#0F172A]/10">
              {renderProductImage(
                '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
                'Chi tiết rêu bảo tồn và bảng đồng khắc tên trên LumiCube',
                'w-full h-full min-h-[280px] object-cover',
              )}
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5 py-2">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#9A7A2C]">
                Quy chuẩn chế tác THE DAIKY MIX
              </p>
              <h2
                style={{fontFamily: '"Cormorant Garamond", Georgia, serif'}}
                className="text-3xl sm:text-4xl font-bold text-[#0F172A]"
              >
                Chân thực trong từng lớp rêu, nắp gỗ óc chó và bảng đồng khắc tên
              </h2>
              <p className="text-sm leading-relaxed text-[#0F172A]/75">
                Mỗi khối LumiCube được sắp đặt thủ công từ rêu tuần lộc &amp; rêu thảm bảo tồn sinh học, gỗ lũa linh sam tự nhiên và kính viền đen 3mm sắc nét. Khi đặt hàng trực tuyến, bạn có thể nhập lời chúc riêng để xưởng khắc laser lên bảng đồng mặt trước hoàn toàn miễn phí.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-lg bg-[#F8F7F4] border border-[#0F172A]/10">
                  <div className="text-xs font-bold text-[#0F172A]">Ánh sáng 3000K dịu mắt</div>
                  <p className="mt-1 text-xs text-[#0F172A]/65 leading-relaxed">
                    Thanh LED âm dưới nắp gỗ óc chó, nguồn USB 5V an toàn và tiết kiệm điện.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F7F4] border border-[#0F172A]/10">
                  <div className="text-xs font-bold text-[#0F172A]">Không cần chăm sóc</div>
                  <p className="mt-1 text-xs text-[#0F172A]/65 leading-relaxed">
                    Rêu bảo tồn giữ nguyên màu xanh tự nhiên trong nhà suốt 3–5 năm.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#F8F7F4] border border-[#0F172A]/10">
                  <div className="text-xs font-bold text-[#0F172A]">Sẵn sàng trao tặng</div>
                  <p className="mt-1 text-xs text-[#0F172A]/65 leading-relaxed">
                    Đi kèm hộp cứng Midnight Navy, túi quai dệt và bộ thiệp chúc mừng.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Masked Order Lookup Section */}
        <section id="order-lookup" className="py-12 border-t border-[#0F172A]/10 bg-[#F8F7F4]">
          <div className="max-w-[920px] mx-auto px-4 sm:px-6 space-y-6">
            <div className="text-center space-y-2">
              <h2
                style={{fontFamily: '"Cormorant Garamond", Georgia, serif'}}
                className="text-3xl font-bold text-[#0F172A]"
              >
                Tra cứu trạng thái đơn hàng
              </h2>
              <p className="text-sm text-[#0F172A]/65">
                Nhập Mã đơn hàng và Số điện thoại đặt hàng để kiểm tra tiến độ chế tác và mã vận đơn. Thông tin cá nhân được che giấu bảo mật tự động.
              </p>
            </div>

            <form
              onSubmit={handleLookupOrder}
              className="rounded-xl bg-[#FFFFFF] border border-[#0F172A]/12 p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <label className="sm:col-span-5 block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Mã đơn hàng *</span>
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="VD: TDM-261130-..."
                  className="w-full px-3 py-2 text-sm font-mono border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
              <label className="sm:col-span-4 block space-y-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">Số điện thoại / 4 số cuối *</span>
                <input
                  type="tel"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="VD: 0901234567"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                />
              </label>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
                >
                  {lookupLoading ? 'Đang kiểm tra...' : 'Tra cứu đơn'}
                </button>
              </div>
            </form>

            {lookupError && (
              <div className="rounded-lg border border-[#DC2626]/30 bg-[#FFFFFF] px-4 py-3 text-xs font-semibold text-[#DC2626]">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="rounded-xl bg-[#FFFFFF] border border-[#0F172A]/14 p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#0F172A]/10">
                  <div>
                    <div className="text-xs text-[#0F172A]/55 font-mono">
                      Đơn hàng · {lookupResult.orderDate}
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold font-mono text-[#0F172A]">
                      {lookupResult.orderCode}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-[#0F172A]">
                      {ORDER_STATUS_VI[lookupResult.status] || lookupResult.status}
                    </div>
                    <div className="mt-0.5 text-xs text-[#0F172A]/60">
                      {PAYMENT_STATUS_VI[lookupResult.paymentStatus] || lookupResult.paymentStatus}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[#0F172A]/55 block">Người nhận (đã che bảo mật)</span>
                    <strong className="text-[#0F172A] mt-0.5 block">
                      {lookupResult.maskedCustomer} · {lookupResult.maskedPhone}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#0F172A]/55 block">Khu vực giao hàng</span>
                    <strong className="text-[#0F172A] mt-0.5 block">
                      {lookupResult.maskedAddress}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#0F172A]/55 block">Vận chuyển</span>
                    <strong className="text-[#0F172A] mt-0.5 block font-mono">
                      {lookupResult.trackingNo
                        ? `${lookupResult.carrier || 'ĐVVC'} · ${lookupResult.trackingNo}`
                        : 'Đang chuẩn bị bàn giao ĐVVC'}
                    </strong>
                  </div>
                </div>

                <div className="border-t border-[#0F172A]/10 pt-4 space-y-2">
                  {lookupResult.items.map((it, idx) => (
                    <div
                      key={`${it.sku}-${idx}`}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="font-medium text-[#0F172A]">
                        {it.product_name} × {it.quantity}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatVnd(it.line_total)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2 border-t border-[#0F172A]/10 text-sm font-extrabold">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono tabular-nums">
                      {formatVnd(lookupResult.totalAmount)}
                    </span>
                  </div>
                </div>

                {lookupResult.statusHistory?.length > 0 && (
                  <div className="border-t border-[#0F172A]/10 pt-4 space-y-2">
                    <div className="text-xs font-bold text-[#0F172A]">Lịch sử xử lý</div>
                    <div className="space-y-1.5">
                      {lookupResult.statusHistory.map((h, i) => (
                        <div
                          key={`${h.at}-${i}`}
                          className="flex items-center justify-between gap-3 text-xs text-[#0F172A]/75"
                        >
                          <span>
                            {ORDER_STATUS_VI[h.status as ShopOrderStatus] || h.status}
                            {h.note ? ` — ${h.note}` : ''}
                          </span>
                          <span className="font-mono text-[11px] text-[#0F172A]/50">
                            {String(h.at || '').slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Policies Section */}
        <section id="policies" className="py-12 border-t border-[#0F172A]/10 bg-[#FFFFFF]">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#0F172A]/10 space-y-2">
              <Truck className="w-5 h-5 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Giao hàng toàn quốc 2–4 ngày</h3>
              <p className="text-xs leading-relaxed text-[#0F172A]/70">
                Bọc khay EPE CNC ôm khít + góc xốp + thùng carton 5 lớp. Miễn phí vận chuyển cho đơn từ 500.000đ, đồng kiểm trước khi nhận.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#0F172A]/10 space-y-2">
              <ShieldCheck className="w-5 h-5 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Bảo hành vỡ kính 1 đổi 1 (24h)</h3>
              <p className="text-xs leading-relaxed text-[#0F172A]/70">
                Quay video mở hộp trong vòng 24 giờ kể từ lúc nhận hàng: nếu phát sinh nứt kính hoặc lỗi LED, THE DAIKY MIX gửi đổi bộ mới miễn phí.
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#F8F7F4] border border-[#0F172A]/10 space-y-2">
              <PackageCheck className="w-5 h-5 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-[#0F172A]">Cam kết bảo mật &amp; đúng mẫu</h3>
              <p className="text-xs leading-relaxed text-[#0F172A]/70">
                Mọi thông tin giao nhận chỉ dùng để xử lý đơn hàng, tra cứu luôn che số điện thoại &amp; địa chỉ chi tiết nhằm bảo vệ quyền riêng tư khách hàng.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#0F172A]/12 bg-[#0F172A] text-[#FFFFFF]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div>
            <div className="font-bold tracking-tight text-sm">THE DAIKY MIX</div>
            <p className="text-[#FFFFFF]/65 mt-1">
              Studio Tiểu cảnh Rêu Bất Tử &amp; Quà tặng Thủ công · Hotline hỗ trợ: 0909 888 686
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[#FFFFFF]/75">
            <a href="#collection" className="hover:text-[#FFFFFF]">
              Bộ sưu tập
            </a>
            <a href="#order-lookup" className="hover:text-[#FFFFFF]">
              Tra cứu đơn
            </a>
            <a href="#policies" className="hover:text-[#FFFFFF]">
              Chính sách bảo hành
            </a>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {detailProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailProduct(null);
          }}
        >
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] rounded-xl border border-[#0F172A]/15 shadow-2xl grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-6 bg-[#F8F7F4] p-5 flex flex-col gap-3">
              <div className="relative aspect-square rounded-lg overflow-hidden border border-[#0F172A]/10 bg-[#FFFFFF]">
                {renderProductImage(
                  detailProduct.gallery[detailGalleryIdx] || detailProduct.image,
                  detailProduct.name,
                  'w-full h-full object-cover',
                )}
                {detailProduct.gallery.length > 1 && (
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
                    <button
                      type="button"
                      aria-label="Ảnh trước"
                      onClick={() =>
                        setDetailGalleryIdx((i) =>
                          i === 0 ? detailProduct.gallery.length - 1 : i - 1,
                        )
                      }
                      className="w-8 h-8 rounded-full bg-[#FFFFFF]/90 border border-[#0F172A]/15 grid place-items-center text-[#0F172A]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Ảnh sau"
                      onClick={() =>
                        setDetailGalleryIdx((i) => (i + 1) % detailProduct.gallery.length)
                      }
                      className="w-8 h-8 rounded-full bg-[#FFFFFF]/90 border border-[#0F172A]/15 grid place-items-center text-[#0F172A]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {detailProduct.gallery.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {detailProduct.gallery.map((imgSrc, idx) => (
                    <button
                      key={`${imgSrc}-${idx}`}
                      type="button"
                      onClick={() => setDetailGalleryIdx(idx)}
                      className={`aspect-square rounded-md overflow-hidden border ${
                        detailGalleryIdx === idx ? 'border-[#0F172A]' : 'border-[#0F172A]/15 opacity-70'
                      }`}
                    >
                      {renderProductImage(imgSrc, detailProduct.name, 'w-full h-full object-cover')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-6 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#0F172A]/55">
                      {detailProduct.category} · {detailProduct.sku}
                      {detailProduct.dimensions ? ` · ${detailProduct.dimensions}` : ''}
                    </div>
                    <h2 className="mt-1 text-xl font-extrabold text-[#0F172A]">
                      {detailProduct.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Đóng chi tiết sản phẩm"
                    onClick={() => setDetailProduct(null)}
                    className="w-8 h-8 rounded-lg grid place-items-center text-[#0F172A]/60 hover:bg-[#0F172A]/5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold font-mono text-[#0F172A] tabular-nums">
                    {formatVnd(getProductVariantPrice(detailProduct, detailVariant))}
                  </span>
                  <span className="text-xs font-semibold text-[#15803D]">
                    {detailProduct.stockLabel}
                  </span>
                </div>

                <p className="text-xs sm:text-[13px] leading-relaxed text-[#0F172A]/75">
                  {detailProduct.description}
                </p>

                {detailProduct.highlights?.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-[#0F172A]/80">
                    {detailProduct.highlights.map((hl, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#9A7A2C] shrink-0 mt-0.5" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {detailProduct.variants?.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#0F172A]">Chọn chủ đề / phiên bản</div>
                    <div className="flex flex-wrap gap-2">
                      {detailProduct.variants.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setDetailVariant(v.label)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                            detailVariant === v.label
                              ? 'border-[#0F172A] bg-[#0F172A] text-[#FFFFFF]'
                              : 'border-[#0F172A]/20 bg-[#FFFFFF] text-[#0F172A] hover:border-[#0F172A]'
                          }`}
                        >
                          {v.label}
                          {v.priceDelta ? ` (+${formatVnd(v.priceDelta)})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#0F172A]">
                    Khắc tên bảng đồng miễn phí (tùy chọn)
                  </span>
                  <input
                    type="text"
                    maxLength={80}
                    value={detailEngraving}
                    onChange={(e) => setDetailEngraving(e.target.value)}
                    placeholder="VD: Happy Birthday Minh · 17/09"
                    className="w-full px-3 py-2 text-xs border border-[#0F172A]/20 rounded-lg bg-[#FFFFFF] text-[#0F172A] focus:outline-none focus:border-[#0F172A]"
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-[#0F172A]/10 flex items-center gap-3">
                <div className="inline-flex items-center border border-[#0F172A]/20 rounded-lg">
                  <button
                    type="button"
                    aria-label="Giảm số lượng"
                    onClick={() => setDetailQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 grid place-items-center text-[#0F172A]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-xs font-bold font-mono tabular-nums">
                    {detailQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Tăng số lượng"
                    onClick={() =>
                      setDetailQty((q) =>
                        detailProduct.dropshipMode
                          ? Math.min(50, q + 1)
                          : Math.min(Math.max(1, detailProduct.availableQty), q + 1),
                      )
                    }
                    className="w-9 h-9 grid place-items-center text-[#0F172A]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={detailProduct.stockStatus === 'out_of_stock' && !detailProduct.dropshipMode}
                  onClick={() =>
                    handleAddToCart(detailProduct, detailVariant, detailQty, detailEngraving, true)
                  }
                  className="flex-1 py-2.5 px-4 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-45"
                >
                  Thêm vào giỏ ·{' '}
                  {formatVnd(getProductVariantPrice(detailProduct, detailVariant) * detailQty)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/45 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-[#FFFFFF] h-full flex flex-col shadow-2xl border-l border-[#0F172A]/12">
            <div className="px-5 py-4 border-b border-[#0F172A]/10 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Giỏ hàng của bạn ({cartItemCount})
              </h2>
              <button
                type="button"
                aria-label="Đóng giỏ hàng"
                onClick={() => setCartOpen(false)}
                className="w-8 h-8 rounded-lg grid place-items-center text-[#0F172A]/60 hover:bg-[#0F172A]/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-8 h-8 mx-auto text-[#0F172A]/30" />
                  <p className="text-sm text-[#0F172A]/60">Giỏ hàng đang trống.</p>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div
                    key={`${item.sku}-${item.variant || ''}-${idx}`}
                    className="flex gap-3 pb-4 border-b border-[#0F172A]/10"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#0F172A]/10 shrink-0 bg-[#F8F7F4]">
                      {renderProductImage(item.image, item.name, 'w-full h-full object-cover')}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-[#0F172A] leading-snug">
                          {item.name}
                        </div>
                        <button
                          type="button"
                          aria-label={`Xóa ${item.name}`}
                          onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[#0F172A]/45 hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {item.variant && (
                        <div className="text-[11px] text-[#0F172A]/60">{item.variant}</div>
                      )}
                      {item.engraving_note && (
                        <div className="text-[11px] text-[#9A7A2C]">
                          Khắc đồng: &ldquo;{item.engraving_note}&rdquo;
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center border border-[#0F172A]/18 rounded-md">
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(idx, -1)}
                            className="w-7 h-7 grid place-items-center text-[#0F172A]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-mono font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(idx, 1)}
                            className="w-7 h-7 grid place-items-center text-[#0F172A]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-xs font-extrabold font-mono tabular-nums text-[#0F172A]">
                          {formatVnd(item.unit_price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#0F172A]/12 bg-[#F8F7F4] space-y-3">
                <div className="flex items-center justify-between text-xs text-[#0F172A]/70">
                  <span>Tạm tính</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatVnd(cartSubtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#0F172A]/70">
                  <span>Phí giao hàng dự kiến</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm font-extrabold text-[#0F172A] pt-2 border-t border-[#0F172A]/10">
                  <span>Tổng cộng</span>
                  <span className="font-mono tabular-nums">{formatVnd(orderTotal)}</span>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCheckout}
                  className="w-full py-3 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B]"
                >
                  Tiến hành đặt hàng
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout & Order Receipt Modal */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/55 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingOrder) setCheckoutOpen(false);
          }}
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#FFFFFF] rounded-xl border border-[#0F172A]/15 shadow-2xl p-6">
            {receipt ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#0F172A]/10">
                  <div>
                    <div className="text-xs font-bold text-[#15803D]">
                      Đặt hàng thành công · Đã giữ hàng tại xưởng
                    </div>
                    <h2 className="mt-1 text-xl font-extrabold font-mono text-[#0F172A]">
                      Mã đơn: {receipt.orderCode}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="w-8 h-8 rounded-lg grid place-items-center text-[#0F172A]/60 hover:bg-[#0F172A]/5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  {receipt.items.map((it, idx) => (
                    <div key={`${it.sku}-${idx}`} className="flex items-center justify-between">
                      <span>
                        {it.product_name} × {it.quantity}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatVnd(it.line_total)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2 border-t border-[#0F172A]/10 text-[#0F172A]/70">
                    <span>Phí vận chuyển</span>
                    <span className="font-mono tabular-nums">
                      {receipt.shippingFee === 0 ? 'Miễn phí' : formatVnd(receipt.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-extrabold text-[#0F172A]">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono tabular-nums">{formatVnd(receipt.totalAmount)}</span>
                  </div>
                </div>

                {receipt.paymentMethod === 'BANK_TRANSFER' && (
                  <div className="rounded-lg bg-[#F8F7F4] border border-[#0F172A]/14 p-4 space-y-1.5 text-xs">
                    <div className="font-bold text-[#0F172A]">
                      Thông tin chuyển khoản ngân hàng
                    </div>
                    <div>
                      Ngân hàng:{' '}
                      <strong>
                        {receipt.bankTransferInfo?.bankName || 'MB Bank (Ngân hàng Quân Đội)'}
                      </strong>
                    </div>
                    <div>
                      Số tài khoản:{' '}
                      <strong className="font-mono">
                        {receipt.bankTransferInfo?.accountNo || '0909888686'}
                      </strong>{' '}
                      · Chủ TK: <strong>{receipt.bankTransferInfo?.accountName || 'THE DAIKY MIX STUDIO'}</strong>
                    </div>
                    <div>
                      Nội dung CK:{' '}
                      <strong className="font-mono text-[#9A7A2C]">
                        {receipt.bankTransferInfo?.transferContent || `TDM ${receipt.orderCode}`}
                      </strong>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#0F172A]/10">
                  <a
                    href="#order-lookup"
                    onClick={() => setCheckoutOpen(false)}
                    className="px-4 py-2 rounded-lg border border-[#0F172A]/20 text-xs font-semibold text-[#0F172A]"
                  >
                    Theo dõi đơn hàng
                  </a>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold"
                  >
                    Tiếp tục mua sắm
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#0F172A]/10">
                  <h2 className="text-base font-extrabold text-[#0F172A]">
                    Thông tin nhận hàng &amp; Thanh toán
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCheckoutOpen(false)}
                    className="w-8 h-8 rounded-lg grid place-items-center text-[#0F172A]/60 hover:bg-[#0F172A]/5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {checkoutError && (
                  <div className="rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/5 px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                    {checkoutError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F172A]">Họ tên người nhận *</span>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="VD: Nguyễn Minh Anh"
                      className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Số điện thoại (VN) *
                    </span>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-[#0F172A]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0901234567"
                        className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-[#0F172A]/20 rounded-lg"
                      />
                    </div>
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F172A]">Tỉnh / Thành phố *</span>
                    <input
                      type="text"
                      required
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#0F172A]">Phường / Xã</span>
                    <input
                      type="text"
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      placeholder="VD: Phường Bến Nghé, Quận 1"
                      className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="text-xs font-semibold text-[#0F172A]">
                      Địa chỉ nhận hàng chi tiết *
                    </span>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-[#0F172A]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Số nhà, tên đường, tòa nhà..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg"
                      />
                    </div>
                  </label>
                  <label className="block space-y-1.5 sm:col-span-2">
                    <span className="text-xs font-semibold text-[#0F172A]">Ghi chú cho xưởng</span>
                    <input
                      type="text"
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="VD: Gói quà sinh nhật, giao giờ hành chính..."
                      className="w-full px-3 py-2 text-sm border border-[#0F172A]/20 rounded-lg"
                    />
                  </label>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold text-[#0F172A]">Phương thức thanh toán</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        paymentMethod === 'COD'
                          ? 'border-[#0F172A] bg-[#0F172A] text-[#FFFFFF]'
                          : 'border-[#0F172A]/18 bg-[#FFFFFF] text-[#0F172A]'
                      }`}
                    >
                      <div className="text-xs font-bold">Thanh toán khi nhận (COD)</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          paymentMethod === 'COD' ? 'text-[#FFFFFF]/75' : 'text-[#0F172A]/60'
                        }`}
                      >
                        Đồng kiểm sản phẩm trước khi trả tiền
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('BANK_TRANSFER')}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        paymentMethod === 'BANK_TRANSFER'
                          ? 'border-[#0F172A] bg-[#0F172A] text-[#FFFFFF]'
                          : 'border-[#0F172A]/18 bg-[#FFFFFF] text-[#0F172A]'
                      }`}
                    >
                      <div className="text-xs font-bold">Chuyển khoản ngân hàng</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          paymentMethod === 'BANK_TRANSFER'
                            ? 'text-[#FFFFFF]/75'
                            : 'text-[#0F172A]/60'
                        }`}
                      >
                        Nhận số tài khoản &amp; nội dung đối soát tự động
                      </div>
                    </button>
                  </div>
                </div>

                <div className="rounded-lg bg-[#F8F7F4] border border-[#0F172A]/10 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Tạm tính ({cartItemCount} sản phẩm)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatVnd(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Phí vận chuyển</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[#0F172A]/10 text-sm font-extrabold">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono tabular-nums">{formatVnd(orderTotal)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={() => setCheckoutOpen(false)}
                    className="px-4 py-2.5 rounded-lg border border-[#0F172A]/20 text-xs font-semibold text-[#0F172A]"
                  >
                    Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-bold hover:bg-[#1E293B] disabled:opacity-50"
                  >
                    {submittingOrder
                      ? 'Đang xác nhận đơn...'
                      : `Xác nhận đặt hàng · ${formatVnd(orderTotal)}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#FFFFFF] text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
