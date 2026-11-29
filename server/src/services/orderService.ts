import type { IOrderItem } from '../models/interfaces.js';
import {
  calculateVolumeDiscount,
  getEffectiveUnitPrice,
  formatCurrency,
  formatPhoneForWhatsApp,
} from '../utils/helpers.js';

export interface DiscountBreakdown {
  itemId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  discountPct: number;
  lineSubtotal: number;
  lineDiscount: number;
  lineTotal: number;
}

export interface TotalsCalculation {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  breakdown: DiscountBreakdown[];
}

export function calculateTotals(
  items: Array<{ productId: string; name: string; qty: number; unitPrice: number }>,
  shippingZone: { cost: number; freeFrom: number },
  volumeDiscountTiers: Array<{ minQty: number; pct: number }>
): TotalsCalculation {
  const breakdown: DiscountBreakdown[] = [];

  let subtotal = 0;
  let totalDiscount = 0;
  // Combine quantity across all models in the order to determine the volume tier
  const totalOrderQty = items.reduce((acc, item) => acc + item.qty, 0);

  for (const item of items) {
    const discountPct = calculateVolumeDiscount(totalOrderQty, volumeDiscountTiers);
    const effectiveUnit = getEffectiveUnitPrice(item.unitPrice, totalOrderQty, volumeDiscountTiers);
    const lineSubtotal = item.unitPrice * item.qty;
    const lineTotal = effectiveUnit * item.qty;
    const lineDiscount = lineSubtotal - lineTotal;

    subtotal += lineSubtotal;
    totalDiscount += lineDiscount;

    breakdown.push({
      itemId: item.productId,
      productName: item.name,
      qty: item.qty,
      unitPrice: item.unitPrice,
      discountPct,
      lineSubtotal,
      lineDiscount,
      lineTotal,
    });
  }

  const netSubtotal = subtotal - totalDiscount;
  const shipping = netSubtotal >= shippingZone.freeFrom ? 0 : shippingZone.cost;
  const total = netSubtotal + shipping;

  return { subtotal, discount: totalDiscount, shipping, total, breakdown };
}

export function buildWhatsAppMessage(
  orderId: string,
  items: IOrderItem[],
  totals: TotalsCalculation,
  customer: { name: string; phone: string; email: string },
  shipping: { address: string; city: string; zip: string; zone: string },
  notes: string
): string {
  const totalQty = items.reduce((acc, i) => acc + i.qty, 0);
  const lines = [
    `Hola! Quiero encargar el pedido #${orderId} (${totalQty} u. en total).`,
    '',
    '📦 *Productos:*',
  ];

  for (const item of items) {
    const effectiveUnit = Math.round(item.lineTotal / item.qty);
    const priceNote =
      effectiveUnit < item.unitPrice
        ? `${formatCurrency(effectiveUnit)} c/u (precio lista ${formatCurrency(item.unitPrice)})`
        : `${formatCurrency(item.unitPrice)} c/u`;
    lines.push(`- ${item.name} ×${item.qty} @ ${priceNote} = ${formatCurrency(item.lineTotal)}`);
  }

  lines.push(
    '',
    `💰 *Subtotal:* ${formatCurrency(totals.subtotal)}`,
    `🎁 *Descuento vol.:* -${formatCurrency(totals.discount)}`,
    `🚚 *Envío:* ${formatCurrency(totals.shipping)}`,
    `✅ *TOTAL: ${formatCurrency(totals.total)}*`,
    '',
    `👤 *Cliente:* ${customer.name}`,
    `📱 *Tel:* ${formatPhoneForWhatsApp(customer.phone)}`,
    `📧 *Email:* ${customer.email}`,
    '',
    `📍 *Envío a:* ${shipping.address}, ${shipping.city} (CP ${shipping.zip})`,
    `🗺️ *Zona:* ${shipping.zone}`,
  );

  if (notes.trim()) {
    lines.push('', `📝 *Notas:* ${notes}`);
  }

  lines.push('', '— Moldecito 🍪');

  return lines.join('\n');
}

export function getWhatsAppUrl(phoneNumber: string, message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${phoneNumber}?text=${encoded}`;
}