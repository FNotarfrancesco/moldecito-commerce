import type { Order, OrderStatus } from '../types';
import { formatCurrency } from './orderUtils';

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Pendiente de pago',
  paid: 'Pago confirmado',
  in_production: 'En producción',
  shipped: 'Enviado / Listo',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openOrderReceipt(order: Order): void {
  const win = window.open('', '_blank', 'width=860,height=920');
  if (!win) {
    alert('Habilitá las ventanas emergentes para ver o imprimir el comprobante.');
    return;
  }

  const origin = window.location.origin;
  const totalUnits = order.items.reduce((acc, i) => acc + i.qty, 0);
  const formattedDate = new Date(order.createdAt).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const statusLabel = STATUS_LABELS[order.status] || order.status;

  const itemsRowsHtml = order.items
    .map((item) => {
      const effectiveUnit = Math.round(item.lineTotal / item.qty);
      return `
        <tr>
          <td class="check-col"><span class="check-box"></span></td>
          <td class="qty-col"><strong>${item.qty} u.</strong></td>
          <td class="name-col">${escapeHtml(item.name)}</td>
          <td class="price-col">${formatCurrency(effectiveUnit)}</td>
          <td class="total-col"><strong>${formatCurrency(item.lineTotal)}</strong></td>
        </tr>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Comprobante ${escapeHtml(order.shortId)} — Moldecito</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #262124;
      background: #f6f4f5;
    }
    .toolbar {
      max-width: 780px;
      margin: 0 auto 16px auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #262124;
      color: #fff;
      padding: 12px 18px;
      border-radius: 16px;
    }
    .toolbar-title {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .toolbar-actions {
      display: flex;
      gap: 10px;
    }
    .btn {
      border: none;
      padding: 9px 18px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      cursor: pointer;
    }
    .btn-primary {
      background: #F49BC2;
      color: #fff;
    }
    .btn-primary:hover {
      background: #d84e85;
    }
    .btn-secondary {
      background: rgba(255,255,255,0.14);
      color: #fff;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #fff;
      border-radius: 20px;
      padding: 36px 40px;
      border: 1px solid #e5e7eb;
      box-shadow: 0 4px 20px rgba(0,0,0,0.04);
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #FBE4EE;
      padding-bottom: 20px;
      margin-bottom: 22px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand img.logo-icon {
      height: 44px;
      width: auto;
    }
    .brand img.logo-text {
      height: 26px;
      width: auto;
    }
    .brand-sub {
      font-size: 12px;
      color: #6b7280;
      margin-top: 6px;
      line-height: 1.4;
    }
    .doc-meta {
      text-align: right;
    }
    .doc-type {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.16em;
      color: #d84e85;
    }
    .doc-id {
      font-size: 24px;
      font-weight: 900;
      margin: 2px 0 4px 0;
      color: #262124;
    }
    .doc-date {
      font-size: 12px;
      color: #6b7280;
    }
    .status-badge {
      display: inline-block;
      margin-top: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      background: #FBE4EE;
      color: #d84e85;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 22px;
    }
    .info-box {
      background: #fbf8f9;
      border: 1px solid #f3e8ee;
      border-radius: 14px;
      padding: 14px 16px;
    }
    .info-box h4 {
      margin: 0 0 8px 0;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #d84e85;
    }
    .info-box p {
      margin: 3px 0;
      font-size: 13px;
      color: #374151;
      line-height: 1.4;
    }
    .notes-box {
      margin-bottom: 22px;
      padding: 12px 16px;
      border-radius: 12px;
      background: #FBE4EE;
      border: 1px solid #F49BC2;
      font-size: 13px;
      color: #262124;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 22px;
    }
    th {
      background: #fbf8f9;
      border-top: 1px solid #e5e7eb;
      border-bottom: 1px solid #e5e7eb;
      padding: 10px 12px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #6b7280;
      text-align: left;
    }
    td {
      padding: 11px 12px;
      border-bottom: 1px solid #f3f4f6;
      font-size: 13px;
      color: #1f2937;
      vertical-align: middle;
    }
    .check-col { width: 34px; text-align: center; }
    .check-box {
      display: inline-block;
      width: 15px;
      height: 15px;
      border: 1.5px solid #9ca3af;
      border-radius: 4px;
    }
    .qty-col { width: 70px; white-space: nowrap; }
    .price-col { width: 110px; text-align: right; white-space: nowrap; }
    .total-col { width: 115px; text-align: right; white-space: nowrap; }
    th.price-col, th.total-col { text-align: right; }
    .footer-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
      padding-top: 8px;
    }
    .footer-note {
      font-size: 12px;
      color: #6b7280;
      max-width: 360px;
      line-height: 1.5;
    }
    .totals-box {
      width: 270px;
      background: #fbf8f9;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      padding: 14px 16px;
    }
    .totals-line {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      color: #4b5563;
      margin-bottom: 6px;
    }
    .totals-line.discount {
      color: #d84e85;
      font-weight: 700;
    }
    .totals-line.grand {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1.5px solid #e5e7eb;
      font-size: 17px;
      font-weight: 900;
      color: #262124;
      margin-bottom: 0;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .no-print { display: none !important; }
      .sheet { border: none; box-shadow: none; padding: 12px 16px; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="toolbar no-print">
    <div class="toolbar-title">Comprobante / Remito de Pedido #${escapeHtml(order.shortId)}</div>
    <div class="toolbar-actions">
      <button class="btn btn-secondary" onclick="window.close()">Cerrar</button>
      <button class="btn btn-primary" onclick="window.print()">Imprimir / Guardar PDF</button>
    </div>
  </div>

  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">
          <img src="${origin}/assets/logo-moldecito.webp" alt="Moldecito" class="logo-icon" />
          <img src="${origin}/assets/logo-text-moldecito.png" alt="moldecito" class="logo-text" />
        </div>
        <div class="brand-sub">
          Cortantes y sellos impresos en 3D con agarre trasero<br />
          Lomas de Zamora, Buenos Aires • WhatsApp: 11 3154-9457
        </div>
      </div>

      <div class="doc-meta">
        <div class="doc-type">Comprobante de Pedido / Remito</div>
        <div class="doc-id">#${escapeHtml(order.shortId)}</div>
        <div class="doc-date">Fecha: ${escapeHtml(formattedDate)}</div>
        <div class="status-badge">${escapeHtml(statusLabel)}</div>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-box">
        <h4>Datos del Cliente</h4>
        <p><strong>${escapeHtml(order.customer.name)}</strong></p>
        <p>WhatsApp: ${escapeHtml(order.customer.phone)}</p>
        <p>Email: ${escapeHtml(order.customer.email)}</p>
      </div>

      <div class="info-box">
        <h4>Entrega / Envío</h4>
        <p><strong>${escapeHtml(order.shipping.address)}</strong></p>
        <p>${escapeHtml(order.shipping.city)} (CP ${escapeHtml(order.shipping.zip)})</p>
        <p>Zona: ${escapeHtml(order.shipping.zone)}</p>
      </div>
    </div>

    ${
      order.notes
        ? `<div class="notes-box"><strong>Notas del pedido:</strong> ${escapeHtml(order.notes)}</div>`
        : ''
    }

    <table>
      <thead>
        <tr>
          <th class="check-col">OK</th>
          <th class="qty-col">Cant.</th>
          <th>Descripción del Producto</th>
          <th class="price-col">Precio Unit.</th>
          <th class="total-col">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        ${itemsRowsHtml}
      </tbody>
    </table>

    <div class="footer-row">
      <div class="footer-note">
        <strong>Total de unidades a preparar: ${totalUnits} moldes.</strong><br />
        Comprobante interno de pedido y control de empaque.<br />
        Seguimiento online: ${origin}/pedido/${escapeHtml(order.shortId)}
      </div>

      <div class="totals-box">
        <div class="totals-line">
          <span>Subtotal (${totalUnits} u.)</span>
          <span>${formatCurrency(order.totals.subtotal)}</span>
        </div>
        ${
          order.totals.discount > 0
            ? `<div class="totals-line discount">
                <span>Descuento aplicado</span>
                <span>-${formatCurrency(order.totals.discount)}</span>
              </div>`
            : ''
        }
        <div class="totals-line">
          <span>Costo de envío</span>
          <span>${
            order.totals.shipping === 0 ? 'Gratis' : formatCurrency(order.totals.shipping)
          }</span>
        </div>
        <div class="totals-line grand">
          <span>TOTAL</span>
          <span>${formatCurrency(order.totals.total)}</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
