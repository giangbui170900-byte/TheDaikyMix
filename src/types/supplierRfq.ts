export interface SupplierRfqLineItem {
  id: string;
  sku: string;
  variantName: string;
  dimensions: string;
  imageSrc: string;
  moq: number;
  techSpecs: string;
  unitPriceCny: string;
  supplierNote: string;
}

export interface SupplierRfqDocument {
  id: string;
  rfqCode: string;
  titleBilingual: string;
  instructionBilingual: string;
  supplierName: string;
  supplierContact: string;
  shippingTerms: string;
  packagingStandard: string;
  quoteDeadline: string;
  fxRateCnyToVnd: number;
  createdAt: string;
  updatedAt: string;
  items: SupplierRfqLineItem[];
}

export interface SupplierRfqWorkspaceState {
  activeDocId: string;
  documents: SupplierRfqDocument[];
  updatedAt: string;
}

export interface RfqCatalogPreset {
  presetId: string;
  group: 'canonical' | 'packaging' | 'component';
  sku: string;
  label: string;
  variantName: string;
  dimensions: string;
  imageSrc: string;
  defaultMoq: number;
  techSpecs: string;
  referenceUnitPriceCny: string;
}

export interface TechGlossaryChip {
  id: string;
  labelVi: string;
  snippetBilingual: string;
}

export interface DashboardGuideFormulaItem {
  cellOrRange: string;
  purpose: string;
  formula: string;
  sourceTabs: string;
}

export interface DashboardGuideStep {
  stepNumber: string;
  title: string;
  targetRange: string;
  summary: string;
  actions: string[];
  formulas: DashboardGuideFormulaItem[];
}
