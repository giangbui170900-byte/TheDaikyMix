import {DEFAULT_RMB_TO_VND} from '../data/productReportData';
import type {
  ReportProductSpec,
  ScoringWeights,
  SourcingBuildMode,
} from '../types/productReport';

export function formatVnd(amount: number): string {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')}đ`;
}

/**
 * Compute FX-adjusted COGS for Turnkey vs Hybrid sourcing modes.
 * Base factory RMB component shifts proportionally when user adjusts RMB/VND rate.
 */
export function getProductModeCogsVnd(
  product: ReportProductSpec,
  mode: SourcingBuildMode,
  rmbToVnd: number = DEFAULT_RMB_TO_VND
): number {
  const baseCogs =
    mode === 'turnkey' ? product.turnkeyVsHybrid.turnkeyCogsVnd : product.turnkeyVsHybrid.hybridCogsVnd;
  const avgRmb =
    mode === 'turnkey'
      ? (product.turnkeyVsHybrid.turnkeyRmbMin + product.turnkeyVsHybrid.turnkeyRmbMax) / 2
      : (product.rmbMin + product.rmbMax) / 2;
  const fxDeltaVnd = Math.round(avgRmb * (rmbToVnd - DEFAULT_RMB_TO_VND));
  return Math.max(10000, baseCogs + fxDeltaVnd);
}

/**
 * Dimensional weight in grams using standard China-VN air/road cargo divisor (L*W*H cm / 6000 * 1000)
 */
export function getDimensionalWeightGram(product: ReportProductSpec): number {
  const {l, w, h} = product.packageBoxCm;
  return Math.round(((l * w * h) / 6000) * 1000);
}

export function getBillableWeightKg(product: ReportProductSpec): number {
  const dim = getDimensionalWeightGram(product);
  return Math.round((Math.max(product.weightGram, dim) / 1000) * 100) / 100;
}

export function computeWeightedScore(
  product: ReportProductSpec,
  weights: ScoringWeights
): number {
  const totalWeight =
    weights.margin + weights.copyright + weights.shipping + weights.ltv + weights.dna;
  if (totalWeight <= 0) return 0;
  const b = product.scoringBaseline;
  const raw =
    b.marginScore * weights.margin +
    b.copyrightScore * weights.copyright +
    b.shippingScore * weights.shipping +
    b.ltvScore * weights.ltv +
    b.dnaScore * weights.dna;
  return Math.round((raw / totalWeight) * 10) / 10;
}

export function getMoqDiscountForQty(product: ReportProductSpec, qty: number): number {
  if (qty >= 200) return product.moqTierDiscountPct.moq200;
  if (qty >= 50) return product.moqTierDiscountPct.moq50;
  return product.moqTierDiscountPct.moq10;
}
