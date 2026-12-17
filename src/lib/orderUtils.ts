import type { CartItem, ShippingZone, VolumeDiscountTier, CartTotals } from '../types';
import { DEFAULT_SETTINGS } from './api';

export interface StandardPriceScale {
  tier1: number;
  tier20: number;
  tier50: number;
  tier80: number;
}

const PRICE_SCALE_KEY = 'moldecito_price_scale';

export const DEFAULT_PRICE_SCALE: StandardPriceScale = {
  tier1: 2899,
  tier20: 2199,
  tier50: 1999,
  tier80: 1699,
};

export function getStandardPriceScale(): StandardPriceScale {
  try {
    const raw = localStorage.getItem(PRICE_SCALE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.tier1 && parsed.tier20 && parsed.tier50 && parsed.tier80) {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_PRICE_SCALE;
}

export function saveStandardPriceScale(scale: StandardPriceScale): void {
  try {
    localStorage.setItem(PRICE_SCALE_KEY, JSON.stringify(scale));
  } catch {}
}

export function applyCommercialRounding(
  price: number,
  mode: '99' | '50' | '100' | 'exact'
): number {
  if (mode === 'exact') return Math.max(1, Math.round(price));
  if (mode === '50') return Math.max(50, Math.round(price / 50) * 50);
  if (mode === '100') return Math.max(100, Math.round(price / 100) * 100);
  // mode === '99': round to nearest hundred minus 1 (e.g. 3314 -> 3299)
  const nearestHundred = Math.max(100, Math.round((price + 1) / 100) * 100);
  return nearestHundred - 1;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function calculateVolumeDiscount(
  qty: number,
  tiers: VolumeDiscountTier[] = DEFAULT_SETTINGS.volumeDiscounts
): number {
  const applicable = tiers.filter((t) => qty >= t.minQty).sort((a, b) => b.pct - a.pct);
  return applicable[0]?.pct ?? 0;
}

export function getProductOffer(product: { basePrice: number; salePrice?: number }): {
  hasOffer: boolean;
  effectiveBasePrice: number;
  originalPrice: number;
  discountPct: number;
} {
  if (
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < product.basePrice
  ) {
    const discountPct = Math.max(
      1,
      Math.round(((product.basePrice - product.salePrice) / product.basePrice) * 100)
    );
    return {
      hasOffer: true,
      effectiveBasePrice: product.salePrice,
      originalPrice: product.basePrice,
      discountPct,
    };
  }
  return {
    hasOffer: false,
    effectiveBasePrice: product.basePrice,
    originalPrice: product.basePrice,
    discountPct: 0,
  };
}

export function getEffectiveUnitPrice(unitPrice: number, totalQty: number): number {
  const scale = getStandardPriceScale();
  // Exact Moldecito unit price tiers for standard cortante+sello
  if (unitPrice === scale.tier1) {
    if (totalQty >= 80) return scale.tier80;
    if (totalQty >= 50) return scale.tier50;
    if (totalQty >= 20) return scale.tier20;
    return scale.tier1;
  }
  // If product is on promotional sale below scale.tier1, give the customer the best price between the offer price and the combo tier
  if (unitPrice < scale.tier1) {
    if (totalQty >= 80) return Math.min(unitPrice, scale.tier80);
    if (totalQty >= 50) return Math.min(unitPrice, scale.tier50);
    if (totalQty >= 20) return Math.min(unitPrice, scale.tier20);
    return unitPrice;
  }
  // Proportional scaling for custom-priced items above scale.tier1
  if (totalQty >= 80) return Math.round(unitPrice * (scale.tier80 / scale.tier1));
  if (totalQty >= 50) return Math.round(unitPrice * (scale.tier50 / scale.tier1));
  if (totalQty >= 20) return Math.round(unitPrice * (scale.tier20 / scale.tier1));
  return unitPrice;
}

export function getNextDiscountTier(
  qty: number,
  tiers: VolumeDiscountTier[] = DEFAULT_SETTINGS.volumeDiscounts
): { needed: number; pct: number; targetQty: number } | null {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty);
  for (const tier of sorted) {
    if (qty < tier.minQty) {
      return {
        needed: tier.minQty - qty,
        pct: tier.pct,
        targetQty: tier.minQty,
      };
    }
  }
  return null;
}

export function calculateCartTotals(
  items: CartItem[],
  zone?: ShippingZone,
  tiers: VolumeDiscountTier[] = DEFAULT_SETTINGS.volumeDiscounts
): CartTotals {
  let subtotal = 0;
  let totalDiscount = 0;
  // In Moldecito, you can combine any models across the cart to reach the quantity tier!
  const totalCartQty = items.reduce((acc, i) => acc + i.qty, 0);

  const breakdown = items.map((item) => {
    const discountPct = calculateVolumeDiscount(totalCartQty, tiers);
    const effectiveUnit = getEffectiveUnitPrice(item.unitPrice, totalCartQty);
    const lineSubtotal = item.unitPrice * item.qty;
    const lineTotal = effectiveUnit * item.qty;
    const lineDiscount = lineSubtotal - lineTotal;

    subtotal += lineSubtotal;
    totalDiscount += lineDiscount;

    return {
      productId: item.productId,
      qty: item.qty,
      unitPrice: item.unitPrice,
      discountPct,
      lineTotal,
    };
  });

  const netSubtotal = subtotal - totalDiscount;
  let shippingCost = 0;

  if (zone) {
    shippingCost = netSubtotal >= zone.freeFrom ? 0 : zone.cost;
  }

  const total = netSubtotal + shippingCost;

  return {
    subtotal,
    discount: totalDiscount,
    shipping: shippingCost,
    total,
    zone,
    breakdown,
  };
}

