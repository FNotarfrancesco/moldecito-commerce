import type { CartItem, ShippingZone, VolumeDiscountTier, CartTotals } from '../types';
import { DEFAULT_SETTINGS } from './api';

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

export function getEffectiveUnitPrice(unitPrice: number, totalQty: number): number {
  // Exact real Moldecito unit price tiers for standard cortante+sello ($2.899 base)
  if (unitPrice === 2899) {
    if (totalQty >= 80) return 1699;
    if (totalQty >= 50) return 1999;
    if (totalQty >= 20) return 2199;
    return 2899;
  }
  const pct = calculateVolumeDiscount(totalQty);
  return Math.round(unitPrice * (1 - pct / 100));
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

