import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {onAuthStateChanged, type User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  OperationType,
  resolveWorkspaceIdForUser,
  signInWithGoogle,
  signOutFirebase,
  testFirestoreConnection,
} from '../firebase';
import {getJsonSafe} from '../utils/apiClient';
import {callGas, isRunningInGas} from '../utils/gasBridge';
import {broadcastRealtimeSync, subscribeRealtimeSync} from '../utils/realtimeSync';
import {
  createSeedDiscoveries,
  createSeedImprovements,
  createSeedMockups,
  createSeedProducts,
  createSeedRisks,
  createSeedSuppliers,
  DEFAULT_AUTO_ENGINE_CONFIG,
  DEFAULT_BRAND_DNA,
  DEFAULT_RED_THRESHOLDS,
} from '../data/systemDefaults';
import {
  calculateProductUnitEconomics,
  compressImageForFirestore,
  generateSafeId,
  sanitizeFirestoreId,
} from '../utils/mediaUtils';
import type {
  AutoEngineConfig,
  BrandDna,
  ContentLibraryItem,
  DiscoveryIdea,
  ImprovementItem,
  ProductStatus,
  ProductWorkspace,
  RedThresholdConfig,
  RedThresholdEvaluation,
  RiskItem,
  ShopFinanceRecord,
  ShopOrderRecord,
  ShopProductRecord,
  StoreMockup,
  SupplierEntry,
  SystemLogItem,
  WorkspaceDoc,
} from '../types/system';

type SyncStatus = 'connecting' | 'synced' | 'offline' | 'error' | 'signed_out';
type SyncBackend = 'firebase' | 'gas_sheet' | 'local';

interface WorkspaceSnapshotPayload {
  updatedAt: number;
  workspaceDoc: WorkspaceDoc | null;
  products: ProductWorkspace[];
  suppliers: SupplierEntry[];
  discoveries: DiscoveryIdea[];
  contentItems: ContentLibraryItem[];
  storeMockups: StoreMockup[];
  risks: RiskItem[];
  improvements: ImprovementItem[];
  systemLogs: SystemLogItem[];
}

const SHEET_URL_KEY = 'tdm_sheet_sync_url_v1';
const LOCAL_SNAPSHOT_KEY = 'tdm_workspace_snapshot_v2';

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  workspaceId: string;
  syncStatus: SyncStatus;
  syncBackend: SyncBackend;
  syncError: string | null;
  lastSyncedAt: string | null;
  sheetSyncUrl: string;
  setSheetSyncUrl: (url: string) => void;
  refreshSync: () => Promise<void>;
  activeProductScope: string; // 'global' or productId
  setActiveProductScope: (scope: string) => void;
  activeProduct: ProductWorkspace;
  brandDna: BrandDna;
  redThresholds: RedThresholdConfig;
  autoEngineConfig: AutoEngineConfig;
  products: ProductWorkspace[];
  suppliers: SupplierEntry[];
  discoveries: DiscoveryIdea[];
  contentItems: ContentLibraryItem[];
  storeMockups: StoreMockup[];
  risks: RiskItem[];
  improvements: ImprovementItem[];
  shopProducts: ShopProductRecord[];
  shopOrders: ShopOrderRecord[];
  shopFinance: ShopFinanceRecord[];
  shopSettings: Record<string, Record<string, unknown>>;
  systemLogs: SystemLogItem[];
  redEvaluations: RedThresholdEvaluation[];
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  updateWorkspaceConfig: (patch: Partial<Pick<WorkspaceDoc, 'brandDna' | 'redThresholds' | 'autoEngineConfig' | 'activeProductId'>>) => Promise<void>;
  createProductWorkspace: (input: Omit<ProductWorkspace, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  updateProductWorkspace: (productId: string, patch: Partial<ProductWorkspace>) => Promise<void>;
  duplicateProductWorkspace: (sourceId: string) => Promise<string>;
  deleteProductWorkspace: (productId: string) => Promise<void>;
  saveSupplier: (entry: Omit<SupplierEntry, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteSupplier: (id: string) => Promise<void>;
  saveDiscovery: (idea: Omit<DiscoveryIdea, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteDiscovery: (id: string) => Promise<void>;
  saveContentItem: (item: Omit<ContentLibraryItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteContentItem: (id: string) => Promise<void>;
  saveStoreMockup: (mockup: Omit<StoreMockup, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteStoreMockup: (id: string) => Promise<void>;
  saveRisk: (risk: Omit<RiskItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteRisk: (id: string) => Promise<void>;
  saveImprovement: (item: Omit<ImprovementItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string}) => Promise<string>;
  deleteImprovement: (id: string) => Promise<void>;
  saveShopProduct: (prod: ShopProductRecord) => Promise<void>;
  deleteShopProduct: (id: string) => Promise<void>;
  saveShopOrder: (ord: ShopOrderRecord) => Promise<void>;
  deleteShopOrder: (id: string) => Promise<void>;
  saveShopFinance: (fin: ShopFinanceRecord) => Promise<void>;
  deleteShopFinance: (id: string) => Promise<void>;
  saveShopSetting: (settingKey: string, value: Record<string, unknown>) => Promise<void>;
  appendSystemLog: (level: 'info' | 'warn' | 'error', module: string, message: string, estimatedCostVnd?: number) => Promise<void>;
  syncProductFinanceToShop: (
    product: ProductWorkspace,
    overridePublishStatus?: 'published' | 'hidden' | 'discontinued',
  ) => Promise<void>;
  syncAllWorkspaceProductsToShop: (targetProducts?: ProductWorkspace[]) => Promise<number>;
  exportBackupJson: () => string;
  restoreBackupJson: (rawJson: string) => Promise<{restoredCount: number}>;
}

const FALLBACK_PRODUCTS = createSeedProducts('local', 'local');

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out;
}

const DISMISSED_SEEDS_KEY = 'tdm_dismissed_seeds_v1';

function readDismissedSeeds(): {suppliers: string[]; discoveries: string[]} {
  const raw = readLocalJson<{suppliers?: string[]; discoveries?: string[]}>(DISMISSED_SEEDS_KEY, {});
  return {
    suppliers: Array.isArray(raw.suppliers) ? raw.suppliers : [],
    discoveries: Array.isArray(raw.discoveries) ? raw.discoveries : [],
  };
}

function markDismissedSeed(kind: 'suppliers' | 'discoveries', id: string) {
  try {
    const cur = readDismissedSeeds();
    if (!cur[kind].includes(id)) {
      cur[kind] = [...cur[kind], id];
      localStorage.setItem(DISMISSED_SEEDS_KEY, JSON.stringify(cur));
    }
  } catch {
    // ignore storage errors
  }
}

const LEGACY_SEED_TARGET_IMAGES = new Set([
  '/src/assets/images/daiky_closeup_details_1795877900827.jpg',
  '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
  '/src/assets/images/tdm_night_glow_desk_1795875794364.jpg',
  '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
  '/src/assets/images/daiky_unboxing_hero_1795877876686.jpg',
  '/src/assets/images/daiky_shipping_packing_1795877878296.jpg',
  '/src/assets/images/sup_empty_navy_epe_1796040174427.jpg',
]);

const LEGACY_SPLIT_SUPPLIER_IDS = new Set(['sup-pack', 'sup-shipping-tote']);

function mergeEnrichedSuppliers(
  list: SupplierEntry[],
  ownerId: string,
  workspaceId: string,
): SupplierEntry[] {
  const seeds = createSeedSuppliers(ownerId || 'local', workspaceId || 'local');
  const seedMap = new Map(seeds.map((s) => [s.id, s]));
  const dismissed = new Set(readDismissedSeeds().suppliers);
  const existingIds = new Set<string>();

  const enriched = list
    .filter((item) => !LEGACY_SPLIT_SUPPLIER_IDS.has(item.id))
    .map((item) => {
      existingIds.add(item.id);
      const seed = seedMap.get(item.id);
      if (!seed) {
        return {
          ...item,
          targetImageUrl:
            item.targetImageUrl === '/src/assets/images/sup_empty_navy_epe_1796040174427.jpg'
              ? '/src/assets/images/sup_navy_epe_daiky_1796104138018.jpg'
              : item.targetImageUrl,
        };
      }
      const isLegacySeedImg = !item.targetImageUrl || LEGACY_SEED_TARGET_IMAGES.has(item.targetImageUrl);
      const needsVariantUpgrade = !Array.isArray(item.variants) || item.variants.length === 0;
      const needsDimUpgrade =
        needsVariantUpgrade ||
        !item.techSpecs ||
        item.techSpecs.includes('Khay giấy Ivory/Kraft 350–400gsm cắt bế chia 5–6 ngăn vừa hộp') ||
        item.techSpecs.includes('Kích thước lọt lòng: 100×100×100mm (Standard/DIY)') ||
        item.techSpecs.includes('Đế gỗ dưới: Gỗ tần bì/cao su CNC') ||
        item.techSpecs.includes('Túi giấy mỹ thuật màu kem 250–300gsm kích thước 22×19×15cm, quai dệt') ||
        item.techSpecs.includes('Hộp cứng nắp âm dương: Carton lạnh 2.0mm bồi giấy');
      return {
        ...item,
        material: needsVariantUpgrade ? seed.material : item.material,
        productSkus:
          Array.isArray(item.productSkus) && item.productSkus.length > 0 ? item.productSkus : seed.productSkus,
        targetImageUrl: isLegacySeedImg ? seed.targetImageUrl : item.targetImageUrl,
        techSpecs: needsDimUpgrade ? seed.techSpecs : item.techSpecs,
        variants: Array.isArray(item.variants) && item.variants.length > 0 ? item.variants : seed.variants,
      };
    });

  const missingSeeds = seeds.filter((s) => !existingIds.has(s.id) && !dismissed.has(s.id));
  return [...enriched, ...missingSeeds];
}

function mergeEnrichedDiscoveries(
  list: DiscoveryIdea[],
  ownerId: string,
  workspaceId: string,
): DiscoveryIdea[] {
  const seeds = createSeedDiscoveries(ownerId || 'local', workspaceId || 'local');
  const dismissed = new Set(readDismissedSeeds().discoveries);
  const existingIds = new Set(list.map((d) => d.id));
  const missingSeeds = seeds.filter((d) => !existingIds.has(d.id) && !dismissed.has(d.id));
  return [...list, ...missingSeeds];
}

const BROKEN_PRODUCT_IMAGE_TOKENS = [
  'sandflow_lamp_hero_1796274011919',
  'sandflow_lamp_hero_1796274013819',
  'ref_crystal_led_ball_1796273986431',
  'IMG_5286_883dc7d8',
  'crystal_b2b_hero.jpg',
];

function mergeCanonicalProducts(
  list: ProductWorkspace[],
  ownerId: string,
  workspaceId: string,
): ProductWorkspace[] {
  const seeds = createSeedProducts(ownerId || 'local', workspaceId || 'local');
  const seedBySku = new Map(seeds.map((p) => [p.sku.toUpperCase(), p]));
  const seenSkus = new Set<string>();

  const upgraded = list.map((item) => {
    const skuKey = String(item.sku || '').trim().toUpperCase();
    if (skuKey) seenSkus.add(skuKey);
    const canonical = seedBySku.get(skuKey);
    if (!canonical) return item;

    const img = String(item.coverImage || '');
    const needsImgRepair = !img || BROKEN_PRODUCT_IMAGE_TOKENS.some((tok) => img.includes(tok));
    const isLegacyCrystal =
      skuKey === 'REF-CRYSTAL-B2B' &&
      (String(item.name || '').includes('Quả Cầu') || Number(item.costPrice) === 148000);

    if (!needsImgRepair && !isLegacyCrystal) {
      return item;
    }

    return {
      ...item,
      name: isLegacyCrystal ? canonical.name : item.name,
      category: isLegacyCrystal ? canonical.category : item.category,
      dimensions: isLegacyCrystal ? canonical.dimensions : item.dimensions || canonical.dimensions,
      costPrice: isLegacyCrystal ? canonical.costPrice : item.costPrice,
      sellingPrice: isLegacyCrystal ? canonical.sellingPrice : item.sellingPrice,
      supplierSummary: isLegacyCrystal ? canonical.supplierSummary : item.supplierSummary,
      highlights: isLegacyCrystal ? canonical.highlights : item.highlights,
      bomItems: isLegacyCrystal ? canonical.bomItems : item.bomItems,
      productDna: isLegacyCrystal ? canonical.productDna : item.productDna,
      coverImage: needsImgRepair ? canonical.coverImage : item.coverImage,
    };
  });

  const missingCanonical = seeds.filter((s) => !seenSkus.has(s.sku.toUpperCase()));
  return [...upgraded, ...missingCanonical];
}

export function WorkspaceProvider({children}: {children: React.ReactNode}) {
  const inGas = isRunningInGas();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('connecting');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [sheetSyncUrl, setSheetSyncUrlState] = useState<string>(() => {
    try {
      return localStorage.getItem(SHEET_URL_KEY) || '';
    } catch {
      return '';
    }
  });

  const cachedSnap = useMemo(
    () => readLocalJson<WorkspaceSnapshotPayload | null>(LOCAL_SNAPSHOT_KEY, null),
    [],
  );

  const [workspaceDoc, setWorkspaceDoc] = useState<WorkspaceDoc | null>(cachedSnap?.workspaceDoc || null);
  const [activeProductScope, setActiveProductScopeState] = useState<string>(() => {
    try {
      return localStorage.getItem('tdm_active_scope_v2') || 'bp-10';
    } catch {
      return 'bp-10';
    }
  });

  const [products, setProducts] = useState<ProductWorkspace[]>(() =>
    cachedSnap?.products?.length
      ? mergeCanonicalProducts(cachedSnap.products, 'local', 'local')
      : FALLBACK_PRODUCTS,
  );
  const [suppliers, setSuppliers] = useState<SupplierEntry[]>(() =>
    cachedSnap?.suppliers?.length
      ? mergeEnrichedSuppliers(cachedSnap.suppliers, 'local', 'local')
      : createSeedSuppliers('local', 'local'),
  );
  const [discoveries, setDiscoveries] = useState<DiscoveryIdea[]>(() =>
    cachedSnap?.discoveries?.length
      ? mergeEnrichedDiscoveries(cachedSnap.discoveries, 'local', 'local')
      : createSeedDiscoveries('local', 'local'),
  );
  const [contentItems, setContentItems] = useState<ContentLibraryItem[]>(cachedSnap?.contentItems || []);
  const [storeMockups, setStoreMockups] = useState<StoreMockup[]>(
    () =>
      cachedSnap?.storeMockups?.length
        ? cachedSnap.storeMockups
        : FALLBACK_PRODUCTS.flatMap((p) => createSeedMockups('local', 'local', p)),
  );
  const [risks, setRisks] = useState<RiskItem[]>(
    () => (cachedSnap?.risks?.length ? cachedSnap.risks : createSeedRisks('local', 'local')),
  );
  const [improvements, setImprovements] = useState<ImprovementItem[]>(
    () => (cachedSnap?.improvements?.length ? cachedSnap.improvements : createSeedImprovements('local', 'local')),
  );
  const [shopProducts, setShopProducts] = useState<ShopProductRecord[]>([]);
  const [shopOrders, setShopOrders] = useState<ShopOrderRecord[]>([]);
  const [shopFinance, setShopFinance] = useState<ShopFinanceRecord[]>([]);
  const [shopSettings, setShopSettings] = useState<Record<string, Record<string, unknown>>>({});
  const [systemLogs, setSystemLogs] = useState<SystemLogItem[]>(cachedSnap?.systemLogs || []);

  const seededRef = useRef<string>('');
  const localUpdatedAtRef = useRef<number>(Number(cachedSnap?.updatedAt || 0));
  const sheetDirtyRef = useRef<boolean>(false);
  const sheetPushTimerRef = useRef<number | null>(null);
  const productsRef = useRef<ProductWorkspace[]>(products);
  productsRef.current = products;
  const workspaceId = resolveWorkspaceIdForUser(user);

  const syncBackend: SyncBackend = inGas
    ? 'gas_sheet'
    : user && user.emailVerified
      ? 'firebase'
      : sheetSyncUrl
        ? 'gas_sheet'
        : 'local';

  const setSheetSyncUrl = (url: string) => {
    const clean = url.trim();
    setSheetSyncUrlState(clean);
    try {
      if (clean) localStorage.setItem(SHEET_URL_KEY, clean);
      else localStorage.removeItem(SHEET_URL_KEY);
    } catch {
      // ignore
    }
  };

  // Persist lightweight local cache whenever state updates so refreshes stay instant
  useEffect(() => {
    try {
      const payload: WorkspaceSnapshotPayload = {
        updatedAt: localUpdatedAtRef.current,
        workspaceDoc,
        products,
        suppliers,
        discoveries,
        contentItems: contentItems.slice(0, 60),
        storeMockups,
        risks,
        improvements,
        systemLogs: systemLogs.slice(0, 40),
      };
      localStorage.setItem(LOCAL_SNAPSHOT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [workspaceDoc, products, suppliers, discoveries, contentItems, storeMockups, risks, improvements, systemLogs]);

  const setActiveProductScope = (scope: string) => {
    setActiveProductScopeState(scope);
    try {
      localStorage.setItem('tdm_active_scope_v2', scope);
    } catch {
      // ignore
    }
    if (user && workspaceId && scope !== 'global') {
      updateDoc(doc(db, 'workspaces', workspaceId), {
        activeProductId: sanitizeFirestoreId(scope, 'bp-10'),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const applyRemoteSnapshot = useCallback((snap: WorkspaceSnapshotPayload, remoteUpdatedAt: number) => {
    localUpdatedAtRef.current = Math.max(localUpdatedAtRef.current, remoteUpdatedAt);
    if (snap.workspaceDoc) setWorkspaceDoc(snap.workspaceDoc);
    if (Array.isArray(snap.products) && snap.products.length > 0) {
      setProducts(mergeCanonicalProducts(snap.products, 'local', 'local'));
    }
    if (Array.isArray(snap.suppliers)) setSuppliers(mergeEnrichedSuppliers(snap.suppliers, 'local', 'local'));
    if (Array.isArray(snap.discoveries)) setDiscoveries(mergeEnrichedDiscoveries(snap.discoveries, 'local', 'local'));
    if (Array.isArray(snap.contentItems)) setContentItems(snap.contentItems);
    if (Array.isArray(snap.storeMockups)) setStoreMockups(snap.storeMockups);
    if (Array.isArray(snap.risks)) setRisks(snap.risks);
    if (Array.isArray(snap.improvements)) setImprovements(snap.improvements);
    if (Array.isArray(snap.systemLogs)) setSystemLogs(snap.systemLogs);
    setSyncStatus('synced');
    setSyncError(null);
    setLastSyncedAt(new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}));
  }, []);

  const latestStateRef = useRef<WorkspaceSnapshotPayload>({
    updatedAt: 0,
    workspaceDoc: null,
    products: FALLBACK_PRODUCTS,
    suppliers: [],
    discoveries: [],
    contentItems: [],
    storeMockups: [],
    risks: [],
    improvements: [],
    systemLogs: [],
  });

  latestStateRef.current = {
    updatedAt: localUpdatedAtRef.current,
    workspaceDoc,
    products,
    suppliers,
    discoveries,
    contentItems: contentItems.slice(0, 60),
    storeMockups,
    risks,
    improvements,
    systemLogs: systemLogs.slice(0, 40),
  };

  const pushSnapshotToSheet = useCallback(
    async (explicitTs?: number) => {
      const canUseSheet = inGas || Boolean(sheetSyncUrl);
      if (!canUseSheet) return;
      const ts = explicitTs || localUpdatedAtRef.current || Date.now();
      const snapshotToPush: WorkspaceSnapshotPayload = {
        ...latestStateRef.current,
        updatedAt: ts,
      };
      try {
        if (inGas) {
          await callGas('saveWorkspaceSnapshot', {updatedAt: ts, snapshot: snapshotToPush});
        } else if (sheetSyncUrl) {
          await fetch(sheetSyncUrl, {
            method: 'POST',
            headers: {'Content-Type': 'text/plain;charset=utf-8'},
            body: JSON.stringify({
              action: 'saveWorkspaceSnapshot',
              payload: {updatedAt: ts, snapshot: snapshotToPush},
            }),
          });
        }
        sheetDirtyRef.current = false;
        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncedAt(
          new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setSyncError(`Đồng bộ Google Sheet: ${msg}`);
      }
    },
    [inGas, sheetSyncUrl],
  );

  const scheduleSheetSync = useCallback(() => {
    const nextTs = Date.now();
    localUpdatedAtRef.current = nextTs;
    sheetDirtyRef.current = true;
    if (!inGas && !sheetSyncUrl) return;
    if (sheetPushTimerRef.current) window.clearTimeout(sheetPushTimerRef.current);
    sheetPushTimerRef.current = window.setTimeout(() => {
      pushSnapshotToSheet(nextTs);
    }, 350);
  }, [inGas, sheetSyncUrl, pushSnapshotToSheet]);

  const pullSnapshotFromSheet = useCallback(
    async (forceApply = false) => {
      if (!inGas && !sheetSyncUrl) return;
      try {
        let remote: {updatedAt?: number; snapshot?: WorkspaceSnapshotPayload | null} | null = null;
        if (inGas) {
          remote = await callGas<{updatedAt?: number; snapshot?: WorkspaceSnapshotPayload | null}>(
            'getWorkspaceSnapshot',
          );
        } else if (sheetSyncUrl) {
          const sep = sheetSyncUrl.includes('?') ? '&' : '?';
          const res = await getJsonSafe<{
            ok?: boolean;
            data?: {updatedAt?: number; snapshot?: WorkspaceSnapshotPayload | null};
          }>(`${sheetSyncUrl}${sep}action=getWorkspaceSnapshot&_t=${Date.now()}`, 'Google Sheet Workspace');
          remote = res.data || null;
        }

        if (remote?.snapshot && Number(remote.updatedAt || 0) > 0) {
          const remoteTs = Number(remote.updatedAt || 0);
          if (forceApply || (!sheetDirtyRef.current && remoteTs > localUpdatedAtRef.current)) {
            applyRemoteSnapshot(remote.snapshot, remoteTs);
          } else {
            setSyncStatus('synced');
            setLastSyncedAt(
              new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
            );
          }
        } else if (inGas || sheetSyncUrl) {
          // Initialize empty Sheet with current workspace snapshot so first open syncs across devices
          const seedTs = Date.now();
          localUpdatedAtRef.current = seedTs;
          await pushSnapshotToSheet(seedTs);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setSyncError(`Không kéo được dữ liệu từ Google Sheet: ${msg}`);
        if (!user) setSyncStatus('error');
      }
    },
    [inGas, sheetSyncUrl, applyRemoteSnapshot, pushSnapshotToSheet, user],
  );

  const refreshSync = useCallback(async () => {
    setSyncStatus('connecting');
    if (user && user.emailVerified && workspaceId && !inGas) {
      try {
        const isVerifiedAdmin = user.email?.toLowerCase() === ADMIN_EMAIL;
        const qFor = (subCol: string) => {
          const colRef = collection(db, 'workspaces', workspaceId, subCol);
          return isVerifiedAdmin ? colRef : query(colRef, where('ownerId', '==', user.uid));
        };
        const [
          wsSnap,
          prodSnap,
          supSnap,
          discSnap,
          cntSnap,
          mockSnap,
          riskSnap,
          impSnap,
          spSnap,
          soSnap,
          sfSnap,
        ] = await Promise.all([
          getDocFromServer(doc(db, 'workspaces', workspaceId)),
          getDocsFromServer(qFor('products')),
          getDocsFromServer(qFor('suppliers')),
          getDocsFromServer(qFor('discoveries')),
          getDocsFromServer(qFor('contentItems')),
          getDocsFromServer(qFor('storeMockups')),
          getDocsFromServer(qFor('risks')),
          getDocsFromServer(qFor('improvements')),
          getDocsFromServer(qFor('shopProducts')),
          getDocsFromServer(qFor('shopOrders')),
          getDocsFromServer(qFor('shopFinance')),
        ]);
        if (wsSnap.exists()) {
          setWorkspaceDoc(wsSnap.data() as WorkspaceDoc);
        }
        const prodList = prodSnap.docs.map((d) => ({...(d.data() as ProductWorkspace), id: d.id}));
        if (prodList.length > 0) {
          setProducts(mergeCanonicalProducts(prodList, user.uid, workspaceId));
        }
        setSuppliers(
          mergeEnrichedSuppliers(
            supSnap.docs.map((d) => ({...(d.data() as SupplierEntry), id: d.id})),
            user.uid,
            workspaceId,
          ),
        );
        setDiscoveries(
          mergeEnrichedDiscoveries(
            discSnap.docs.map((d) => ({...(d.data() as DiscoveryIdea), id: d.id})),
            user.uid,
            workspaceId,
          ),
        );
        setContentItems(cntSnap.docs.map((d) => ({...(d.data() as ContentLibraryItem), id: d.id})));
        setStoreMockups(mockSnap.docs.map((d) => ({...(d.data() as StoreMockup), id: d.id})));
        setRisks(riskSnap.docs.map((d) => ({...(d.data() as RiskItem), id: d.id})));
        setImprovements(impSnap.docs.map((d) => ({...(d.data() as ImprovementItem), id: d.id})));
        setShopProducts(spSnap.docs.map((d) => ({...(d.data() as ShopProductRecord), id: d.id})));
        setShopOrders(soSnap.docs.map((d) => ({...(d.data() as ShopOrderRecord), id: d.id})));
        setShopFinance(sfSnap.docs.map((d) => ({...(d.data() as ShopFinanceRecord), id: d.id})));
        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncedAt(
          new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
        );
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Không làm mới được Firestore.');
      }
    }
    if (inGas || sheetSyncUrl) {
      await pullSnapshotFromSheet(true);
    }
  }, [user, workspaceId, inGas, sheetSyncUrl, pullSnapshotFromSheet]);

  useEffect(() => {
    if (inGas) {
      setAuthReady(true);
      pullSnapshotFromSheet(true);
      const timer = window.setInterval(() => {
        pullSnapshotFromSheet(false);
      }, 12000);
      const onFocusOrVisible = () => {
        if (document.visibilityState !== 'hidden') {
          pullSnapshotFromSheet(false);
        }
      };
      window.addEventListener('focus', onFocusOrVisible);
      document.addEventListener('visibilitychange', onFocusOrVisible);
      return () => {
        window.clearInterval(timer);
        window.removeEventListener('focus', onFocusOrVisible);
        document.removeEventListener('visibilitychange', onFocusOrVisible);
      };
    }

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        if (sheetSyncUrl) {
          await pullSnapshotFromSheet(true);
        } else {
          setSyncStatus('signed_out');
        }
        return;
      }
      setSyncStatus('connecting');
      const conn = await testFirestoreConnection();
      if (conn.offline) {
        setSyncStatus('offline');
        setSyncError(conn.message || 'Firestore đang ngoại tuyến.');
      } else {
        // Pull freshest server copy right after sign-in/page open
        await refreshSync();
      }
    });
    return () => unsub();
  }, [inGas, sheetSyncUrl, pullSnapshotFromSheet, refreshSync]);

  // Auto-refresh latest data when switching back to tab/app on mobile or desktop, plus Sheet polling when using GAS URL on Web
  useEffect(() => {
    if (inGas) return;
    const onWake = () => {
      if (document.visibilityState === 'visible') {
        refreshSync();
      }
    };
    window.addEventListener('focus', onWake);
    document.addEventListener('visibilitychange', onWake);
    const sheetPollTimer =
      !user && sheetSyncUrl
        ? window.setInterval(() => {
            pullSnapshotFromSheet(false);
          }, 15000)
        : null;
    return () => {
      window.removeEventListener('focus', onWake);
      document.removeEventListener('visibilitychange', onWake);
      if (sheetPollTimer) window.clearInterval(sheetPollTimer);
    };
  }, [inGas, user, sheetSyncUrl, pullSnapshotFromSheet, refreshSync]);

  // Listen to cross-tab sync events from Shop Manager / Storefront / R&D Lab
  useEffect(() => {
    return subscribeRealtimeSync((msg) => {
      if (msg.source !== 'studio' && (inGas || sheetSyncUrl)) {
        pullSnapshotFromSheet(false);
      }
    });
  }, [inGas, sheetSyncUrl, pullSnapshotFromSheet]);

  // Bootstrap admin doc, workspace doc, seed data & migrate legacy localStorage safely
  useEffect(() => {
    if (!user || !user.emailVerified || !workspaceId) return;
    if (seededRef.current === `${user.uid}:${workspaceId}`) return;
    seededRef.current = `${user.uid}:${workspaceId}`;

    const bootstrap = async () => {
      try {
        if (user.email?.toLowerCase() === ADMIN_EMAIL) {
          const adminRef = doc(db, 'admins', user.uid);
          const adminSnap = await getDoc(adminRef);
          if (!adminSnap.exists()) {
            await setDoc(adminRef, {
              uid: user.uid,
              email: user.email,
              role: 'admin',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }

        const wsRef = doc(db, 'workspaces', workspaceId);
        const wsSnap = await getDoc(wsRef);
        if (!wsSnap.exists()) {
          await setDoc(wsRef, {
            ownerId: user.uid,
            name: 'THE DAIKY MIX Workspace',
            activeProductId: 'bp-10',
            brandDna: DEFAULT_BRAND_DNA,
            redThresholds: DEFAULT_RED_THRESHOLDS,
            autoEngineConfig: DEFAULT_AUTO_ENGINE_CONFIG,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // Check existing products in Firestore before seeding
        const existingProdSnap = await getDocs(
          user.email?.toLowerCase() === ADMIN_EMAIL
            ? collection(db, 'workspaces', workspaceId, 'products')
            : query(collection(db, 'workspaces', workspaceId, 'products'), where('ownerId', '==', user.uid)),
        );

        if (existingProdSnap.empty) {
          const batch = writeBatch(db);
          const legacyQc = readLocalJson<Record<string, boolean>>('tdm_qc_checked_v1', {});
          const legacyRmDone = readLocalJson<Record<string, boolean>>('tdm_roadmap_done_v1', {});
          const legacyRmNotes = readLocalJson<Record<string, string>>('tdm_roadmap_notes_v1', {});
          const legacyRmCustom = readLocalJson<ProductWorkspace['roadmapCustomTasks']>('tdm_roadmap_custom_v1', []);

          const seedProds = createSeedProducts(user.uid, workspaceId);
          seedProds.forEach((p) => {
            const enriched =
              p.id === 'bp-10'
                ? {
                    ...p,
                    qcState: legacyQc,
                    roadmapDone: legacyRmDone,
                    roadmapNotes: legacyRmNotes,
                    roadmapCustomTasks: legacyRmCustom,
                  }
                : p;
            batch.set(doc(db, 'workspaces', workspaceId, 'products', p.id), {
              ...enriched,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          createSeedSuppliers(user.uid, workspaceId).forEach((s) => {
            batch.set(doc(db, 'workspaces', workspaceId, 'suppliers', s.id), {
              ...s,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          createSeedDiscoveries(user.uid, workspaceId).forEach((d) => {
            batch.set(doc(db, 'workspaces', workspaceId, 'discoveries', d.id), {
              ...d,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          createSeedRisks(user.uid, workspaceId).forEach((r) => {
            batch.set(doc(db, 'workspaces', workspaceId, 'risks', r.id), {
              ...r,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          createSeedImprovements(user.uid, workspaceId).forEach((imp) => {
            batch.set(doc(db, 'workspaces', workspaceId, 'improvements', imp.id), {
              ...imp,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          seedProds.slice(0, 2).forEach((p) => {
            createSeedMockups(user.uid, workspaceId, p).forEach((m) => {
              batch.set(doc(db, 'workspaces', workspaceId, 'storeMockups', m.id), {
                ...m,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            });
          });

          // Migrate existing Shop Manager localStorage data without loss
          const localShopProds = readLocalJson<ShopProductRecord[]>('tdm_products_v1', []);
          const localShopOrders = readLocalJson<ShopOrderRecord[]>('tdm_orders_v1', []);
          const localShopFinance = readLocalJson<ShopFinanceRecord[]>('tdm_finance_v1', []);

          localShopProds.forEach((sp) => {
            const safeId = sanitizeFirestoreId(sp.id, 'sp');
            batch.set(doc(db, 'workspaces', workspaceId, 'shopProducts', safeId), {
              ownerId: user.uid,
              workspaceId,
              productId: '',
              sku: String(sp.sku || 'SKU').slice(0, 64),
              name: String(sp.name || 'Sản phẩm').slice(0, 200),
              category: String(sp.category || 'Khác').slice(0, 120),
              supplier: String(sp.supplier || '').slice(0, 160),
              cost_price: Math.max(0, Number(sp.cost_price || 0)),
              selling_price: Math.max(0, Number(sp.selling_price || 0)),
              min_stock: Math.max(0, Number(sp.min_stock || 0)),
              stock: Math.max(0, Number(sp.stock || 0)),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          localShopOrders.forEach((so) => {
            const safeId = sanitizeFirestoreId(so.id, 'ord');
            batch.set(doc(db, 'workspaces', workspaceId, 'shopOrders', safeId), {
              ownerId: user.uid,
              workspaceId,
              order_code: String(so.order_code || safeId).slice(0, 64),
              order_date: String(so.order_date || new Date().toISOString().slice(0, 10)).slice(0, 32),
              customer: String(so.customer || 'Khách lẻ').slice(0, 160),
              sku: String(so.sku || 'SKU').slice(0, 64),
              product_name: String(so.product_name || '').slice(0, 200),
              quantity: Math.max(1, Number(so.quantity || 1)),
              unit_price: Math.max(0, Number(so.unit_price || 0)),
              total_amount: Math.max(0, Number(so.total_amount || 0)),
              status: so.status || 'new',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          localShopFinance.forEach((sf) => {
            const safeId = sanitizeFirestoreId(sf.id, 'fin');
            batch.set(doc(db, 'workspaces', workspaceId, 'shopFinance', safeId), {
              ownerId: user.uid,
              workspaceId,
              type: sf.type === 'EXPENSE' ? 'EXPENSE' : 'INCOME',
              category: String(sf.category || 'Khác').slice(0, 120),
              amount: Math.max(0, Number(sf.amount || 0)),
              transaction_date: String(sf.transaction_date || new Date().toISOString().slice(0, 10)).slice(0, 32),
              note: String(sf.note || '').slice(0, 400),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });

          batch.set(doc(db, 'workspaces', workspaceId, 'systemLogs', generateSafeId('log')), {
            ownerId: user.uid,
            workspaceId,
            level: 'info',
            module: 'Sync',
            message: `Khởi tạo & đồng bộ dữ liệu tập trung thành công (${seedProds.length} sản phẩm, ${localShopProds.length} SKU shop).`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setSyncStatus('error');
        setSyncError(`Lỗi khởi tạo đồng bộ Cloud: ${msg}`);
      }
    };

    bootstrap();
  }, [user, workspaceId]);

  // Real-time listeners across all collections
  useEffect(() => {
    if (!user || !user.emailVerified || !workspaceId) return;
    const isVerifiedAdmin = user.email?.toLowerCase() === ADMIN_EMAIL;

    const buildQuery = (subCol: string) => {
      const colRef = collection(db, 'workspaces', workspaceId, subCol);
      return isVerifiedAdmin ? colRef : query(colRef, where('ownerId', '==', user.uid));
    };

    const onSubError = (pathLabel: string) => (err: Error) => {
      setSyncStatus('error');
      setSyncError(`Lỗi đồng bộ ${pathLabel}: ${err.message}`);
    };

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'workspaces', workspaceId),
        (snap) => {
          if (snap.exists()) {
            setWorkspaceDoc(snap.data() as WorkspaceDoc);
            setSyncStatus('synced');
            setSyncError(null);
            setLastSyncedAt(
              new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
            );
          }
        },
        onSubError('workspace'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('products'),
        (snap) => {
          const list = snap.docs.map((d) => ({...(d.data() as ProductWorkspace), id: d.id}));
          if (list.length > 0) {
            setProducts(mergeCanonicalProducts(list, user.uid, workspaceId));
          }
          setSyncStatus('synced');
          setLastSyncedAt(
            new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
          );
        },
        onSubError(OperationType.LIST + ':products'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('suppliers'),
        (snap) => {
          setSuppliers(
            mergeEnrichedSuppliers(
              snap.docs.map((d) => ({...(d.data() as SupplierEntry), id: d.id})),
              user.uid,
              workspaceId,
            ),
          );
        },
        onSubError('suppliers'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('discoveries'),
        (snap) => {
          setDiscoveries(
            mergeEnrichedDiscoveries(
              snap.docs.map((d) => ({...(d.data() as DiscoveryIdea), id: d.id})),
              user.uid,
              workspaceId,
            ),
          );
        },
        onSubError('discoveries'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('contentItems'),
        (snap) => {
          const items = snap.docs.map((d) => ({...(d.data() as ContentLibraryItem), id: d.id}));
          items.sort((a, b) => String(b.id).localeCompare(String(a.id)));
          setContentItems(items);
        },
        onSubError('contentItems'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('storeMockups'),
        (snap) => {
          setStoreMockups(snap.docs.map((d) => ({...(d.data() as StoreMockup), id: d.id})));
        },
        onSubError('storeMockups'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('risks'),
        (snap) => {
          const list = snap.docs.map((d) => ({...(d.data() as RiskItem), id: d.id}));
          list.sort((a, b) => b.priorityScore - a.priorityScore);
          setRisks(list);
        },
        onSubError('risks'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('improvements'),
        (snap) => {
          setImprovements(snap.docs.map((d) => ({...(d.data() as ImprovementItem), id: d.id})));
        },
        onSubError('improvements'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('shopProducts'),
        (snap) => {
          setShopProducts(snap.docs.map((d) => ({...(d.data() as ShopProductRecord), id: d.id})));
        },
        onSubError('shopProducts'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('shopOrders'),
        (snap) => {
          setShopOrders(snap.docs.map((d) => ({...(d.data() as ShopOrderRecord), id: d.id})));
        },
        onSubError('shopOrders'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('shopFinance'),
        (snap) => {
          setShopFinance(snap.docs.map((d) => ({...(d.data() as ShopFinanceRecord), id: d.id})));
        },
        onSubError('shopFinance'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('shopSettings'),
        (snap) => {
          const map: Record<string, Record<string, unknown>> = {};
          snap.docs.forEach((d) => {
            const raw = d.data() as {settingKey?: string; value?: Record<string, unknown>};
            const key = raw.settingKey || d.id;
            if (raw.value && typeof raw.value === 'object') {
              map[key] = raw.value;
            }
          });
          setShopSettings(map);
        },
        onSubError('shopSettings'),
      ),
    );

    unsubs.push(
      onSnapshot(
        buildQuery('systemLogs'),
        (snap) => {
          const logs = snap.docs.map((d) => ({...(d.data() as SystemLogItem), id: d.id}));
          logs.sort((a, b) => String(b.id).localeCompare(String(a.id)));
          setSystemLogs(logs.slice(0, 60));
        },
        onSubError('systemLogs'),
      ),
    );

    return () => unsubs.forEach((u) => u());
  }, [user, workspaceId]);

  const brandDna = workspaceDoc?.brandDna || DEFAULT_BRAND_DNA;
  const redThresholds = workspaceDoc?.redThresholds || DEFAULT_RED_THRESHOLDS;
  const autoEngineConfig = workspaceDoc?.autoEngineConfig || DEFAULT_AUTO_ENGINE_CONFIG;

  const activeProduct = useMemo(() => {
    if (activeProductScope !== 'global') {
      const found = products.find((p) => p.id === activeProductScope);
      if (found) return found;
    }
    return products.find((p) => p.status === 'active') || products[0] || FALLBACK_PRODUCTS[0];
  }, [products, activeProductScope]);

  const appendSystemLog = async (
    level: 'info' | 'warn' | 'error',
    module: string,
    message: string,
    estimatedCostVnd?: number,
  ) => {
    const id = generateSafeId('log');
    if (!user || !workspaceId) {
      setSystemLogs((prev) => [{id, ownerId: 'local', workspaceId: 'local', level, module, message, estimatedCostVnd}, ...prev].slice(0, 60));
      return;
    }
    await setDoc(doc(db, 'workspaces', workspaceId, 'systemLogs', id), {
      ownerId: user.uid,
      workspaceId,
      level,
      module: module.slice(0, 80),
      message: message.slice(0, 600),
      ...(typeof estimatedCostVnd === 'number' ? {estimatedCostVnd: Math.max(0, estimatedCostVnd)} : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const updateWorkspaceConfig = async (
    patch: Partial<Pick<WorkspaceDoc, 'brandDna' | 'redThresholds' | 'autoEngineConfig' | 'activeProductId'>>,
  ) => {
    setWorkspaceDoc((prev) =>
      prev
        ? {...prev, ...patch}
        : {
            ownerId: user?.uid || 'local',
            name: 'THE DAIKY MIX Workspace',
            activeProductId: activeProduct.id,
            brandDna,
            redThresholds,
            autoEngineConfig,
            ...patch,
          },
    );
    scheduleSheetSync();
    if (!user || !workspaceId) return;
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  };

  const createProductWorkspace = async (
    input: Omit<ProductWorkspace, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(input.id || generateSafeId('prod'), 'prod');
    const coverImage = input.coverImage ? await compressImageForFirestore(input.coverImage) : '';
    const record: ProductWorkspace = {
      ...input,
      id,
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
      ...(coverImage ? {coverImage} : {}),
    };

    const nextCreatedList = [record, ...productsRef.current.filter((p) => p.id !== id)];
    productsRef.current = nextCreatedList;
    setProducts(nextCreatedList);
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _omit, ...payload} = record;
      await setDoc(doc(db, 'workspaces', workspaceId, 'products', id), {
        ...stripUndefined(payload as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await appendSystemLog('info', 'MultiProduct', `Tạo không gian sản phẩm mới: ${record.sku} — ${record.name}`);
    }
    await syncProductFinanceToShop(record).catch(() => {});
    return id;
  };

  const updateProductWorkspace = async (productId: string, patch: Partial<ProductWorkspace>) => {
    const cleanPatch = {...patch};
    if (cleanPatch.coverImage) {
      cleanPatch.coverImage = await compressImageForFirestore(cleanPatch.coverImage);
    }
    delete cleanPatch.id;
    delete cleanPatch.ownerId;
    delete cleanPatch.workspaceId;
    delete cleanPatch.createdAt;

    const currentTarget = productsRef.current.find((p) => p.id === productId);
    const nextProduct: ProductWorkspace | null = currentTarget ? {...currentTarget, ...cleanPatch} : null;

    const nextUpdatedList = productsRef.current.map((p) => (p.id === productId ? {...p, ...cleanPatch} : p));
    productsRef.current = nextUpdatedList;
    setProducts(nextUpdatedList);
    scheduleSheetSync();
    if (user && workspaceId) {
      await updateDoc(doc(db, 'workspaces', workspaceId, 'products', productId), {
        ...stripUndefined(cleanPatch as unknown as Record<string, unknown>),
        updatedAt: serverTimestamp(),
      });
    }

    const syncTriggerFields: Array<keyof ProductWorkspace> = [
      'status',
      'sellingPrice',
      'costPrice',
      'bomItems',
      'financeConfig',
      'name',
      'category',
      'dimensions',
      'coverImage',
      'highlights',
      'initialStock',
      'minStock',
      'supplierSummary',
      'sku',
    ];
    const shouldPushToShopAndStore = syncTriggerFields.some((k) => cleanPatch[k] !== undefined);
    if (nextProduct && shouldPushToShopAndStore) {
      await syncProductFinanceToShop(nextProduct).catch(() => {});
    }
  };

  const duplicateProductWorkspace = async (sourceId: string): Promise<string> => {
    const src = productsRef.current.find((p) => p.id === sourceId);
    if (!src) throw new Error('Không tìm thấy sản phẩm nguồn.');
    const copyId = generateSafeId('prod');
    return createProductWorkspace({
      ...src,
      id: copyId,
      sku: `${src.sku}-COPY`,
      name: `${src.name} (Bản sao)`,
      status: 'research' as ProductStatus,
      qcState: {},
      roadmapDone: {},
    });
  };

  const deleteProductWorkspace = async (productId: string) => {
    if (productsRef.current.length <= 1) {
      throw new Error('Cần giữ lại ít nhất 1 sản phẩm trong hệ thống.');
    }
    const deletedProd = productsRef.current.find((p) => p.id === productId);
    const nextList = productsRef.current.filter((p) => p.id !== productId);
    productsRef.current = nextList;
    setProducts(nextList);
    if (activeProductScope === productId) setActiveProductScope('global');
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'products', productId));
      await appendSystemLog('warn', 'MultiProduct', `Đã xóa sản phẩm ID ${productId}`);
    }
    if (deletedProd) {
      await syncProductFinanceToShop(deletedProd, 'hidden').catch(() => {});
    }
  };

  const saveSupplier = async (
    entry: Omit<SupplierEntry, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(entry.id || generateSafeId('sup'), 'sup');
    const exists = suppliers.some((s) => s.id === id);
    const targetImageUrl = entry.targetImageUrl
      ? await compressImageForFirestore(entry.targetImageUrl, 190000)
      : undefined;
    const productSkus =
      Array.isArray(entry.productSkus) && entry.productSkus.length > 0
        ? entry.productSkus.map((s) => String(s).slice(0, 64)).slice(0, 30)
        : ['ALL'];
    const techSpecs = entry.techSpecs ? String(entry.techSpecs).slice(0, 1950) : undefined;
    const variants = Array.isArray(entry.variants)
      ? await Promise.all(
          entry.variants.slice(0, 20).map(async (v) => ({
            id: String(v.id || generateSafeId('var')).slice(0, 80),
            name: String(v.name || '').slice(0, 160),
            sku: String(v.sku || 'ALL').slice(0, 80),
            dimensions: String(v.dimensions || '').slice(0, 160),
            targetImageUrl: v.targetImageUrl
              ? await compressImageForFirestore(v.targetImageUrl, 120000)
              : '',
            techSpecs: String(v.techSpecs || '').slice(0, 400),
            moq: String(v.moq || '').slice(0, 80),
            leadTime: String(v.leadTime || '').slice(0, 80),
            unitPriceRange: String(v.unitPriceRange || '').slice(0, 120),
          })),
        )
      : undefined;
    const full: SupplierEntry = {
      ...entry,
      id,
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
      productSkus,
      ...(targetImageUrl ? {targetImageUrl} : {}),
      ...(techSpecs ? {techSpecs} : {}),
      ...(variants ? {variants} : {}),
    };
    setSuppliers((prev) => (exists ? prev.map((s) => (s.id === id ? full : s)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      const docRef = doc(db, 'workspaces', workspaceId, 'suppliers', id);
      const snap = exists ? await getDoc(docRef) : null;
      if (snap?.exists()) {
        await updateDoc(docRef, {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteSupplier = async (id: string) => {
    markDismissedSeed('suppliers', id);
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'suppliers', id));
    }
  };

  const saveDiscovery = async (
    idea: Omit<DiscoveryIdea, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(idea.id || generateSafeId('disc'), 'disc');
    const exists = discoveries.some((d) => d.id === id);
    const full: DiscoveryIdea = {
      ...idea,
      id,
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
    };
    setDiscoveries((prev) => (exists ? prev.map((d) => (d.id === id ? full : d)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      const docRef = doc(db, 'workspaces', workspaceId, 'discoveries', id);
      const snap = exists ? await getDoc(docRef) : null;
      if (snap?.exists()) {
        await updateDoc(docRef, {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(docRef, {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteDiscovery = async (id: string) => {
    markDismissedSeed('discoveries', id);
    setDiscoveries((prev) => prev.filter((d) => d.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'discoveries', id));
    }
  };

  const saveContentItem = async (
    item: Omit<ContentLibraryItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(item.id || generateSafeId('cnt'), 'cnt');
    const exists = contentItems.some((c) => c.id === id);
    const previewDataUrl = item.previewDataUrl ? await compressImageForFirestore(item.previewDataUrl) : undefined;
    const full: ContentLibraryItem = {
      ...item,
      id,
      productId: sanitizeFirestoreId(item.productId || activeProduct.id, 'bp-10'),
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
      ...(previewDataUrl ? {previewDataUrl} : {}),
    };
    setContentItems((prev) => (exists ? prev.map((c) => (c.id === id ? full : c)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      if (exists) {
        delete clean.sourceModule;
        delete clean.mediaType;
        await updateDoc(doc(db, 'workspaces', workspaceId, 'contentItems', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'contentItems', id), {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteContentItem = async (id: string) => {
    setContentItems((prev) => prev.filter((c) => c.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'contentItems', id));
    }
  };

  const saveStoreMockup = async (
    mockup: Omit<StoreMockup, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(mockup.id || generateSafeId('mock'), 'mock');
    const exists = storeMockups.some((m) => m.id === id);
    const full: StoreMockup = {
      ...mockup,
      id,
      productId: sanitizeFirestoreId(mockup.productId || activeProduct.id, 'bp-10'),
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
    };
    setStoreMockups((prev) => (exists ? prev.map((m) => (m.id === id ? full : m)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'storeMockups', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'storeMockups', id), {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteStoreMockup = async (id: string) => {
    setStoreMockups((prev) => prev.filter((m) => m.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'storeMockups', id));
    }
  };

  const saveRisk = async (
    risk: Omit<RiskItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(risk.id || generateSafeId('risk'), 'risk');
    const exists = risks.some((r) => r.id === id);
    const full: RiskItem = {
      ...risk,
      id,
      priorityScore: Math.max(1, Math.min(25, Number(risk.probability || 1) * Number(risk.impact || 1))),
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
    };
    setRisks((prev) => (exists ? prev.map((r) => (r.id === id ? full : r)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'risks', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'risks', id), {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteRisk = async (id: string) => {
    setRisks((prev) => prev.filter((r) => r.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'risks', id));
    }
  };

  const saveImprovement = async (
    item: Omit<ImprovementItem, 'id' | 'ownerId' | 'workspaceId' | 'createdAt' | 'updatedAt'> & {id?: string},
  ): Promise<string> => {
    const id = sanitizeFirestoreId(item.id || generateSafeId('imp'), 'imp');
    const exists = improvements.some((i) => i.id === id);
    const full: ImprovementItem = {
      ...item,
      id,
      ownerId: user?.uid || 'local',
      workspaceId: workspaceId || 'local',
    };
    setImprovements((prev) => (exists ? prev.map((i) => (i.id === id ? full : i)) : [full, ...prev]));
    scheduleSheetSync();
    if (user && workspaceId) {
      const {id: _id, ownerId: _o, workspaceId: _w, createdAt: _c, updatedAt: _u, ...fields} = full;
      const clean = stripUndefined(fields as unknown as Record<string, unknown>);
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'improvements', id), {
          ...clean,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'improvements', id), {
          ...clean,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    return id;
  };

  const deleteImprovement = async (id: string) => {
    setImprovements((prev) => prev.filter((i) => i.id !== id));
    scheduleSheetSync();
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'improvements', id));
    }
  };

  const saveShopProduct = async (prod: ShopProductRecord) => {
    const id = sanitizeFirestoreId(prod.id, 'sp');
    const exists = shopProducts.some((p) => p.id === id);
    const clean = {...prod, id};
    setShopProducts((prev) => (exists ? prev.map((p) => (p.id === id ? clean : p)) : [clean, ...prev]));
    if (user && workspaceId) {
      const payload = {
        productId: prod.productId || '',
        sku: String(prod.sku || 'SKU').slice(0, 64),
        name: String(prod.name || 'Sản phẩm').slice(0, 200),
        category: String(prod.category || 'Khác').slice(0, 120),
        supplier: String(prod.supplier || '').slice(0, 160),
        cost_price: Math.max(0, Number(prod.cost_price || 0)),
        selling_price: Math.max(0, Number(prod.selling_price || 0)),
        min_stock: Math.max(0, Number(prod.min_stock || 0)),
        stock: Math.max(0, Number(prod.stock || 0)),
      };
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'shopProducts', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'shopProducts', id), {
          ...payload,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  };

  const deleteShopProduct = async (id: string) => {
    setShopProducts((prev) => prev.filter((p) => p.id !== id));
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'shopProducts', sanitizeFirestoreId(id, 'sp')));
    }
  };

  const saveShopOrder = async (ord: ShopOrderRecord) => {
    const id = sanitizeFirestoreId(ord.id, 'ord');
    const exists = shopOrders.some((o) => o.id === id);
    const clean = {...ord, id};
    setShopOrders((prev) => (exists ? prev.map((o) => (o.id === id ? clean : o)) : [clean, ...prev]));
    if (user && workspaceId) {
      const payload = {
        order_code: String(ord.order_code || id).slice(0, 64),
        order_date: String(ord.order_date || new Date().toISOString().slice(0, 10)).slice(0, 32),
        customer: String(ord.customer || 'Khách lẻ').slice(0, 160),
        sku: String(ord.sku || 'SKU').slice(0, 64),
        product_name: String(ord.product_name || '').slice(0, 200),
        quantity: Math.max(1, Number(ord.quantity || 1)),
        unit_price: Math.max(0, Number(ord.unit_price || 0)),
        total_amount: Math.max(0, Number(ord.total_amount || 0)),
        status: ord.status,
      };
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'shopOrders', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'shopOrders', id), {
          ...payload,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  };

  const deleteShopOrder = async (id: string) => {
    setShopOrders((prev) => prev.filter((o) => o.id !== id));
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'shopOrders', sanitizeFirestoreId(id, 'ord')));
    }
  };

  const saveShopFinance = async (fin: ShopFinanceRecord) => {
    const id = sanitizeFirestoreId(fin.id, 'fin');
    const exists = shopFinance.some((f) => f.id === id);
    const clean = {...fin, id};
    setShopFinance((prev) => (exists ? prev.map((f) => (f.id === id ? clean : f)) : [clean, ...prev]));
    if (user && workspaceId) {
      const payload = {
        type: fin.type,
        category: String(fin.category || 'Khác').slice(0, 120),
        amount: Math.max(0, Number(fin.amount || 0)),
        transaction_date: String(fin.transaction_date || new Date().toISOString().slice(0, 10)).slice(0, 32),
        note: String(fin.note || '').slice(0, 400),
      };
      if (exists) {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'shopFinance', id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'workspaces', workspaceId, 'shopFinance', id), {
          ...payload,
          ownerId: user.uid,
          workspaceId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  };

  const deleteShopFinance = async (id: string) => {
    setShopFinance((prev) => prev.filter((f) => f.id !== id));
    if (user && workspaceId) {
      await deleteDoc(doc(db, 'workspaces', workspaceId, 'shopFinance', sanitizeFirestoreId(id, 'fin')));
    }
  };

  const saveShopSetting = async (settingKey: string, value: Record<string, unknown>) => {
    const safeKey = sanitizeFirestoreId(settingKey, 'setting');
    setShopSettings((prev) => ({...prev, [safeKey]: value}));
    if (user && workspaceId) {
      const ref = doc(db, 'workspaces', workspaceId, 'shopSettings', safeKey);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          settingKey: safeKey,
          value,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: user.uid,
          workspaceId,
          settingKey: safeKey,
          value,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  };

  const buildShopSyncEntry = useCallback(
    (
      product: ProductWorkspace,
      existingSp: ShopProductRecord | undefined,
      existingLocal: Record<string, unknown> | undefined,
      overridePublishStatus?: 'published' | 'hidden' | 'discontinued',
    ) => {
      const econ = calculateProductUnitEconomics(product);
      const localStock =
        existingLocal && typeof existingLocal.stock === 'number' ? Number(existingLocal.stock) : undefined;
      const resolvedStock = existingSp
        ? Number(existingSp.stock)
        : localStock !== undefined
          ? localStock
          : Math.max(0, Number(product.initialStock || 0));

      const shopProdPayload: ShopProductRecord = {
        id:
          existingSp?.id ||
          (typeof existingLocal?.id === 'string' && existingLocal.id) ||
          sanitizeFirestoreId(`sp-${product.sku}`, 'sp'),
        productId: product.id,
        sku: String(product.sku || '').trim().toUpperCase(),
        name: product.name,
        category: product.category,
        supplier: product.supplierSummary || '1688 + VN',
        cost_price: econ.totalCogs,
        selling_price: product.sellingPrice,
        min_stock: product.minStock,
        stock: resolvedStock,
      };

      const publishStatus: 'published' | 'hidden' | 'discontinued' =
        overridePublishStatus ||
        (product.status === 'active'
          ? 'published'
          : product.status === 'discontinued'
            ? 'discontinued'
            : 'hidden');

      const descriptionText =
        (Array.isArray(product.highlights) && product.highlights.length > 0
          ? product.highlights.join(' · ')
          : product.productDna?.usp) || '';

      const extendedDto = {
        ...shopProdPayload,
        publishStatus,
        image: product.coverImage || '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
        dimensions: product.dimensions || '',
        description: descriptionText,
        highlights: Array.isArray(product.highlights) ? product.highlights : [],
        preserveExistingStock: !existingSp,
      };

      return {econ, shopProdPayload, publishStatus, extendedDto};
    },
    [],
  );

  const syncProductFinanceToShop = async (
    product: ProductWorkspace,
    overridePublishStatus?: 'published' | 'hidden' | 'discontinued',
  ) => {
    const skuUpper = String(product.sku || '').trim().toUpperCase();
    const existingSp = shopProducts.find((s) => s.sku.toUpperCase() === skuUpper);
    let existingLocalItem: Record<string, unknown> | undefined;
    try {
      const existingLocal = readLocalJson<Array<Record<string, unknown>>>('tdm_products_v1', []);
      const idx = existingLocal.findIndex((p) => String(p.sku || '').toUpperCase() === skuUpper);
      existingLocalItem = idx >= 0 ? existingLocal[idx] : undefined;
      const {extendedDto} = buildShopSyncEntry(product, existingSp, existingLocalItem, overridePublishStatus);
      const localRecord = {
        ...(existingLocalItem || {}),
        ...extendedDto,
      };
      const nextLocal =
        idx >= 0
          ? existingLocal.map((p, i) => (i === idx ? localRecord : p))
          : [localRecord, ...existingLocal];
      localStorage.setItem('tdm_products_v1', JSON.stringify(nextLocal));
    } catch {
      // ignore storage quota errors
    }

    const {econ, shopProdPayload, publishStatus, extendedDto} = buildShopSyncEntry(
      product,
      existingSp,
      existingLocalItem,
      overridePublishStatus,
    );

    await saveShopProduct(shopProdPayload).catch(() => {});
    if (inGas) {
      await callGas('saveProduct', {...extendedDto, opening_stock: extendedDto.stock}).catch(() => {});
    } else {
      await fetch('/api/shop/sync-products', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode: 'upsert',
          products: [extendedDto],
          gasBridgeUrl: sheetSyncUrl.trim() || undefined,
          actor: user?.email || 'StudioWorkspace',
        }),
      }).catch(() => {});
      if (sheetSyncUrl) {
        fetch(sheetSyncUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: {'Content-Type': 'text/plain;charset=utf-8'},
          body: JSON.stringify({
            action: 'saveProduct',
            payload: {...extendedDto, opening_stock: extendedDto.stock},
          }),
        }).catch(() => {});
      }
    }
    broadcastRealtimeSync('studio', product.sku);
    await appendSystemLog(
      'info',
      'FinanceSync',
      `Đồng bộ SKU ${product.sku} (${publishStatus === 'published' ? 'Mở bán Store' : 'Ẩn khỏi Store'} · Vốn ${econ.totalCogs.toLocaleString('vi-VN')}đ / Bán ${product.sellingPrice.toLocaleString('vi-VN')}đ) sang Shop Manager & Storefront.`,
    );
  };

  const syncAllWorkspaceProductsToShop = useCallback(
    async (targetProducts?: ProductWorkspace[]): Promise<number> => {
      const sourceList = (targetProducts && targetProducts.length > 0 ? targetProducts : productsRef.current).filter(
        (p) => Boolean(String(p.sku || '').trim() && String(p.name || '').trim()),
      );
      if (sourceList.length === 0) return 0;

      const spBySku = new Map(shopProducts.map((s) => [String(s.sku || '').trim().toUpperCase(), s]));
      let existingLocal: Array<Record<string, unknown>> = [];
      try {
        existingLocal = readLocalJson<Array<Record<string, unknown>>>('tdm_products_v1', []);
      } catch {
        existingLocal = [];
      }
      const localBySku = new Map(
        existingLocal.map((item) => [String(item.sku || '').trim().toUpperCase(), item]),
      );

      const dtos: Array<Record<string, unknown>> = [];
      const mergedLocalMap = new Map<string, Record<string, unknown>>(localBySku);

      sourceList.forEach((prod) => {
        const skuUpper = String(prod.sku || '').trim().toUpperCase();
        const existingSp = spBySku.get(skuUpper);
        const existingLocalItem = localBySku.get(skuUpper);
        const {extendedDto} = buildShopSyncEntry(prod, existingSp, existingLocalItem);
        dtos.push(extendedDto);
        mergedLocalMap.set(skuUpper, {
          ...(existingLocalItem || {}),
          ...extendedDto,
        });
      });

      try {
        localStorage.setItem('tdm_products_v1', JSON.stringify(Array.from(mergedLocalMap.values())));
      } catch {
        // ignore storage quota errors
      }

      if (inGas) {
        await callGas('handleApiAction', {
          action: 'syncProductsUpsert',
          payload: {products: dtos},
        }).catch(() => {});
      } else {
        await fetch('/api/shop/sync-products', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            mode: 'upsert',
            products: dtos,
            gasBridgeUrl: sheetSyncUrl.trim() || undefined,
            actor: user?.email || 'StudioWorkspaceSync',
          }),
        }).catch(() => {});
        if (sheetSyncUrl) {
          fetch(sheetSyncUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: {'Content-Type': 'text/plain;charset=utf-8'},
            body: JSON.stringify({
              action: 'syncProductsUpsert',
              payload: {products: dtos},
            }),
          }).catch(() => {});
        }
      }

      broadcastRealtimeSync('studio', `${dtos.length}-skus`);
      return dtos.length;
    },
    [buildShopSyncEntry, inGas, sheetSyncUrl, shopProducts, user?.email],
  );

  // Real-time Project Red Threshold Evaluation
  const redEvaluations = useMemo<RedThresholdEvaluation[]>(() => {
    const evals: RedThresholdEvaluation[] = [];

    // 1. Margin check per active product
    products
      .filter((p) => p.status === 'active' || p.status === 'research')
      .forEach((p) => {
        const econ = calculateProductUnitEconomics(p);
        const grossSev =
          econ.grossMarginPct < redThresholds.minGrossMarginPct - 5
            ? 'red'
            : econ.grossMarginPct < redThresholds.minGrossMarginPct
              ? 'yellow'
              : 'green';
        evals.push({
          id: `rt-margin-${p.id}`,
          scope: `${p.sku}`,
          metricLabel: 'Biên lợi nhuận gộp trước Ads',
          currentValue: `${econ.grossMarginPct.toFixed(1)}%`,
          thresholdRule: `>= ${redThresholds.minGrossMarginPct}%`,
          severity: grossSev,
          cause:
            grossSev === 'green'
              ? 'Giá vốn BOM và biểu phí sàn đang nằm trong vùng an toàn.'
              : `Giá vốn (${econ.totalCogs.toLocaleString('vi-VN')}đ) hoặc phí sàn (${econ.feeRate.toFixed(1)}%) đang kéo biên gộp xuống dưới ngưỡng.`,
          impact: 'Ảnh hưởng trực tiếp khả năng chịu chi phí Ads và hoàn vốn lô hàng.',
          recommendedAction:
            grossSev === 'green'
              ? 'Tiếp tục duy trì và theo dõi giá nhập xưởng.'
              : 'Tối ưu BOM / đàm phán xưởng hoặc điều chỉnh giá bán / combo upsell.',
        });

        const netSev =
          econ.netAfterAdsPct < redThresholds.minNetMarginAfterAdsPct - 4
            ? 'red'
            : econ.netAfterAdsPct < redThresholds.minNetMarginAfterAdsPct
              ? 'yellow'
              : 'green';
        evals.push({
          id: `rt-net-${p.id}`,
          scope: `${p.sku}`,
          metricLabel: 'Lãi ròng sau Ads (%)',
          currentValue: `${econ.netAfterAdsPct.toFixed(1)}%`,
          thresholdRule: `>= ${redThresholds.minNetMarginAfterAdsPct}%`,
          severity: netSev,
          cause: `Ngân sách Ads ${p.financeConfig.adsPct}% (ROAS hòa vốn ${econ.breakEvenRoas.toFixed(2)}x).`,
          impact: 'Nếu rớt dưới ngưỡng đỏ, chạy Ads quy mô lớn sẽ gây âm dòng tiền.',
          recommendedAction:
            netSev === 'green'
              ? 'An toàn để scale ngân sách Ads.'
              : 'Tắt từ khóa Ads kém hiệu quả, đẩy traffic tự nhiên qua TikTok Video.',
        });
      });

    // 2. Budget overrun check (Shop Finance Expense vs Planned Budget)
    const totalPlannedBudget = products
      .filter((p) => p.status === 'active')
      .reduce((sum, p) => sum + p.budgetLines.reduce((bSum, b) => bSum + Number(b.amount || 0), 0), 0);
    const totalActualExpense = shopFinance
      .filter((f) => f.type === 'EXPENSE')
      .reduce((sum, f) => sum + Number(f.amount || 0), 0);
    const overrunPct = totalPlannedBudget > 0 ? ((totalActualExpense - totalPlannedBudget) / totalPlannedBudget) * 100 : 0;
    const budgetSev =
      overrunPct > redThresholds.maxBudgetOverrunPct
        ? 'red'
        : overrunPct > redThresholds.maxBudgetOverrunPct * 0.6
          ? 'yellow'
          : 'green';
    evals.push({
      id: 'rt-budget-overrun',
      scope: 'Global Finance',
      metricLabel: 'Vượt ngân sách thực chi so với dự toán',
      currentValue: `${overrunPct > 0 ? '+' : ''}${overrunPct.toFixed(1)}% (${totalActualExpense.toLocaleString('vi-VN')}đ)`,
      thresholdRule: `<= +${redThresholds.maxBudgetOverrunPct}%`,
      severity: budgetSev,
      cause:
        budgetSev === 'green'
          ? 'Tổng chi thực tế đang nằm trong giới hạn dự toán.'
          : 'Chi phí nhập hàng / quảng cáo thực tế vượt mức kế hoạch.',
      impact: 'Kéo dài thời gian hoàn vốn và làm giảm tiền mặt khả dụng.',
      recommendedAction:
        budgetSev === 'green'
          ? 'Tiếp tục ghi nhận thu chi đầy đủ bên Shop Manager.'
          : 'Rà soát ngay các khoản chi phát sinh trong tab Tài chính và cắt khoản không thiết yếu.',
    });

    // 3. Stock alert check
    const lowStockSkus = shopProducts.filter((sp) => sp.stock <= sp.min_stock);
    const outStockSkus = shopProducts.filter((sp) => sp.stock <= 0);
    const stockSev = outStockSkus.length > 0 ? 'red' : lowStockSkus.length > 0 ? 'yellow' : 'green';
    evals.push({
      id: 'rt-inventory',
      scope: 'Kho hàng Shop',
      metricLabel: 'SKU chạm ngưỡng tồn kho tối thiểu / hết hàng',
      currentValue: `${outStockSkus.length} hết hàng · ${lowStockSkus.length} cảnh báo`,
      thresholdRule: '0 SKU hết hàng',
      severity: stockSev,
      cause:
        stockSev === 'green'
          ? 'Tất cả SKU đều có tồn kho cao hơn ngưỡng tối thiểu.'
          : `Các mã ${lowStockSkus.map((s) => s.sku).slice(0, 4).join(', ')} sắp cạn tồn kho.`,
      impact: 'Hết hàng đột ngột làm tụt thứ hạng SEO Shopee và gián đoạn đơn hàng.',
      recommendedAction:
        stockSev === 'green'
          ? 'Duy trì kiểm kho cuối ngày.'
          : 'Đặt bổ sung phôi từ danh bạ Nhà cung cấp ngay (chú ý lead time 7–12 ngày với 1688).',
    });

    // 4. Product DNA & Studio Assets Readiness check
    const activeProds = products.filter((p) => p.status === 'active');
    const readyProdsCount = activeProds.filter((p) => {
      const hasDna = Boolean(p.productDna?.usp?.trim() && p.productDna?.materials?.trim());
      const hasHighlightsOrContent =
        (Array.isArray(p.highlights) && p.highlights.length > 0) ||
        contentItems.some((c) => c.productId === p.id);
      return hasDna && hasHighlightsOrContent;
    }).length;
    const designSev =
      activeProds.length === 0 || readyProdsCount >= activeProds.length
        ? 'green'
        : readyProdsCount > 0
          ? 'yellow'
          : 'red';
    evals.push({
      id: 'rt-studio-readiness',
      scope: 'Product DNA & Studio',
      metricLabel: 'Sản phẩm đang bán đã chuẩn hóa DNA & Bộ nội dung bán hàng',
      currentValue: `${readyProdsCount}/${activeProds.length} sản phẩm`,
      thresholdRule: '100% sản phẩm active đủ Product DNA & điểm nổi bật',
      severity: designSev,
      cause:
        designSev === 'green'
          ? 'Các sản phẩm đang bán đều đã đủ Product DNA và nội dung mô tả bán hàng.'
          : 'Một số sản phẩm đang kinh doanh chưa điền đủ Product DNA (USP, chất liệu) hoặc điểm nổi bật.',
      impact: 'Thiếu Product DNA chuẩn khiến mô phỏng 3D và hồ sơ gửi xưởng thiếu nhất quán.',
      recommendedAction:
        designSev === 'green'
          ? 'Tiếp tục xuất ảnh Mockup 3D và kiểm tra bộ ảnh bao bì trong Mockup Studio 3D.'
          : 'Cập nhật Product DNA hoặc xuất ảnh Mockup 3D trong Mockup Studio 3D – Sản phẩm & Cửa hàng.',
    });

    // 5. Severe Risks check
    const severeRisks = risks.filter((r) => r.status !== 'resolved' && r.priorityScore >= redThresholds.maxHighRiskScore);
    const riskSev = severeRisks.length >= 2 ? 'red' : severeRisks.length === 1 ? 'yellow' : 'green';
    evals.push({
      id: 'rt-severe-risks',
      scope: 'Quản trị Rủi ro',
      metricLabel: 'Rủi ro mức độ nghiêm trọng chưa xử lý xong',
      currentValue: `${severeRisks.length} rủi ro (Điểm >= ${redThresholds.maxHighRiskScore})`,
      thresholdRule: '0 rủi ro mở vượt ngưỡng',
      severity: riskSev,
      cause: severeRisks.length > 0 ? severeRisks.map((r) => r.title).join('; ') : 'Không có rủi ro nghiêm trọng nào bị bỏ ngỏ.',
      impact: 'Rủi ro nghiêm trọng có thể gây vỡ hàng loạt hoặc lỗ vốn.',
      recommendedAction:
        riskSev === 'green'
          ? 'Duy trì rà soát rủi ro định kỳ hàng tuần.'
          : 'Cập nhật biện pháp giảm thiểu và phân công người chịu trách nhiệm ngay.',
    });

    return evals;
  }, [products, shopFinance, shopProducts, contentItems, storeMockups, risks, redThresholds]);

  const exportBackupJson = (): string => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        workspaceId,
        workspaceDoc,
        products,
        suppliers,
        discoveries,
        contentItems: contentItems.map((c) => ({...c, previewDataUrl: undefined})),
        storeMockups,
        risks,
        improvements,
        shopProducts,
        shopOrders,
        shopFinance,
      },
      null,
      2,
    );
  };

  const restoreBackupJson = async (rawJson: string): Promise<{restoredCount: number}> => {
    const parsed = JSON.parse(rawJson) as {
      products?: ProductWorkspace[];
      suppliers?: SupplierEntry[];
      discoveries?: DiscoveryIdea[];
      risks?: RiskItem[];
      improvements?: ImprovementItem[];
      shopProducts?: ShopProductRecord[];
      shopOrders?: ShopOrderRecord[];
      shopFinance?: ShopFinanceRecord[];
    };
    let count = 0;
    if (Array.isArray(parsed.products)) {
      for (const p of parsed.products) {
        await createProductWorkspace(p);
        count++;
      }
    }
    if (Array.isArray(parsed.suppliers)) {
      for (const s of parsed.suppliers) {
        await saveSupplier(s);
        count++;
      }
    }
    if (Array.isArray(parsed.discoveries)) {
      for (const d of parsed.discoveries) {
        await saveDiscovery(d);
        count++;
      }
    }
    if (Array.isArray(parsed.risks)) {
      for (const r of parsed.risks) {
        await saveRisk(r);
        count++;
      }
    }
    if (Array.isArray(parsed.improvements)) {
      for (const i of parsed.improvements) {
        await saveImprovement(i);
        count++;
      }
    }
    if (Array.isArray(parsed.shopProducts)) {
      for (const sp of parsed.shopProducts) {
        await saveShopProduct(sp);
        count++;
      }
    }
    if (Array.isArray(parsed.shopOrders)) {
      for (const so of parsed.shopOrders) {
        await saveShopOrder(so);
        count++;
      }
    }
    if (Array.isArray(parsed.shopFinance)) {
      for (const sf of parsed.shopFinance) {
        await saveShopFinance(sf);
        count++;
      }
    }
    await appendSystemLog('info', 'BackupRestore', `Đã khôi phục ${count} bản ghi từ file JSON backup.`);
    return {restoredCount: count};
  };

  const value: WorkspaceContextValue = {
    user,
    authReady,
    workspaceId,
    syncStatus,
    syncBackend,
    syncError,
    lastSyncedAt,
    sheetSyncUrl,
    setSheetSyncUrl,
    refreshSync,
    activeProductScope,
    setActiveProductScope,
    activeProduct,
    brandDna,
    redThresholds,
    autoEngineConfig,
    products,
    suppliers,
    discoveries,
    contentItems,
    storeMockups,
    risks,
    improvements,
    shopProducts,
    shopOrders,
    shopFinance,
    shopSettings,
    systemLogs,
    redEvaluations,
    signIn: async () => {
      if (inGas) {
        await refreshSync();
        return;
      }
      await signInWithGoogle();
    },
    signOut: async () => {
      seededRef.current = '';
      await signOutFirebase();
    },
    updateWorkspaceConfig,
    createProductWorkspace,
    updateProductWorkspace,
    duplicateProductWorkspace,
    deleteProductWorkspace,
    saveSupplier,
    deleteSupplier,
    saveDiscovery,
    deleteDiscovery,
    saveContentItem,
    deleteContentItem,
    saveStoreMockup,
    deleteStoreMockup,
    saveRisk,
    deleteRisk,
    saveImprovement,
    deleteImprovement,
    saveShopProduct,
    deleteShopProduct,
    saveShopOrder,
    deleteShopOrder,
    saveShopFinance,
    deleteShopFinance,
    saveShopSetting,
    appendSystemLog,
    syncProductFinanceToShop,
    syncAllWorkspaceProductsToShop,
    exportBackupJson,
    restoreBackupJson,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
